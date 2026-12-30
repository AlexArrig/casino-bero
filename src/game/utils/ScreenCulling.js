import * as THREE from 'three';

/**
 * Schermi e insegne animati su canvas (v5.100.0).
 * Ogni ridisegno manda tutta l'immagine alla scheda video (fino a 2 MB): fatto a 10 Hz da 7–10 schermi
 * anche quando non si vedono faceva scattare i fotogrammi. Qui si ridisegna solo ciò che è in vista e vicino,
 * con un tetto di pixel inviati per fotogramma (gli altri aspettano il fotogramma dopo).
 */
const MAX_DIST = 18;
const PIXEL_BUDGET = 600000; // circa un 1024×512 o quattro 512×288 a fotogramma
const RESCAN_SEC = 2;

const frustum = new THREE.Frustum();
const projView = new THREE.Matrix4();
const camPos = new THREE.Vector3();
const sphere = new THREE.Sphere();

let scene = null;
let ready = false;
let pixelsThisFrame = 0;
let clock = 0;
/** texture → { meshes, scannedAt } */
const anchors = new Map();

/** Stanze della casa (coordinate del mondo) e da quali altre si vedono attraverso porte e varchi: i muri non li sa il frustum. */
const ROOMS = [
  { id: 'bedroom', x0: -5.5, x1: 5.5, z0: 6.5, z1: 14.5, sees: ['kitchen'] },
  { id: 'throne', x0: 5.5, x1: 14.5, z0: 6.5, z1: 14.5, sees: ['kitchen', 'banquet'] },
  { id: 'banquet', x0: 14.5, x1: 22.5, z0: 6.5, z1: 14.5, sees: ['throne', 'garden'] },
  { id: 'garden', x0: 11.5, x1: 22.5, z0: 1.2, z1: 6.5, sees: ['garage', 'banquet'] },
  { id: 'garage', x0: 11.5, x1: 19.2, z0: -5.8, z1: 1.2, sees: ['kitchen', 'garden'] },
  { id: 'kitchen', x0: -8.5, x1: 11.5, z0: -9.5, z1: 6.5, sees: ['bedroom', 'arcade', 'garage', 'throne'] },
  { id: 'arcade', x0: -26.5, x1: -8.5, z0: -9.5, z1: 14.5, sees: ['kitchen'] },
];
function roomAt(x, z) {
  for (const r of ROOMS) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return r;
  return null;
}

/** Da chiamare una volta a fotogramma, prima degli update del mondo. */
export function setScreenViewer(camera, sceneRef, dt = 0) {
  if (!camera) return;
  scene = sceneRef || scene;
  clock += dt;
  camera.updateMatrixWorld();
  projView.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  frustum.setFromProjectionMatrix(projView);
  camera.getWorldPosition(camPos);
  pixelsThisFrame = 0;
  ready = true;
}

function findMeshes(texture) {
  const meshes = [];
  scene?.traverse((o) => {
    if (!o.isMesh && !o.isSprite) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    if (mats.some((m) => m && (m.map === texture || m.emissiveMap === texture))) meshes.push(o);
  });
  return meshes;
}

function shownInScene(o) {
  for (let p = o; p; p = p.parent) if (!p.visible) return false;
  return true;
}

function meshInView(mesh) {
  if (!shownInScene(mesh)) return false;
  mesh.updateWorldMatrix(true, false);
  const geo = mesh.geometry;
  if (geo && !geo.boundingSphere) geo.computeBoundingSphere();
  if (geo?.boundingSphere) sphere.copy(geo.boundingSphere).applyMatrix4(mesh.matrixWorld);
  else sphere.set(new THREE.Vector3().setFromMatrixPosition(mesh.matrixWorld), 1);
  if (sphere.center.distanceTo(camPos) - sphere.radius > MAX_DIST) return false;
  const camRoom = roomAt(camPos.x, camPos.z);
  const scrRoom = roomAt(sphere.center.x, sphere.center.z);
  if (camRoom && scrRoom && camRoom !== scrRoom && !camRoom.sees.includes(scrRoom.id)) return false;
  return frustum.intersectsSphere(sphere);
}

/** Lo schermo con questa texture si vede adesso? (senza scena o mesh non trovata: sì) */
export function isScreenInView(texture) {
  if (!ready || !scene || !texture) return true;
  let a = anchors.get(texture);
  if (!a || (!a.meshes.length && clock - a.scannedAt > RESCAN_SEC)) {
    a = { meshes: findMeshes(texture), scannedAt: clock };
    anchors.set(texture, a);
  }
  if (!a.meshes.length) return false;
  if (a.meshes.some((m) => !m.parent)) a.meshes = a.meshes.filter((m) => m.parent); // tolte dalla scena
  return a.meshes.some(meshInView);
}

/**
 * Si può ridisegnare ora? Vero se lo schermo è in vista e c'è ancora posto nel tetto di pixel di questo fotogramma
 * (il primo invio del fotogramma passa sempre). Chi riceve falso tiene il suo accumulatore e riprova dopo.
 */
export function screenReady(texture) {
  if (!isScreenInView(texture)) return false;
  const img = texture?.image;
  const px = (img?.width || 512) * (img?.height || 256);
  if (pixelsThisFrame > 0 && pixelsThisFrame + px > PIXEL_BUDGET) return false;
  pixelsThisFrame += px;
  return true;
}
