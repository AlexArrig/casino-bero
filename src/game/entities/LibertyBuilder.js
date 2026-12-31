import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { withVehicleEnv, createTreadTexture } from '../utils/VehicleEnvMap.js';

/**
 * 🛵 Liberty 150S (v5.107.0): scooter a ruote alte rifatto con forme morbide (estrusi con smusso,
 * box arrotondati, gomme a toro con battistrada), vernice con trasparente e riflessi del garage.
 * Davanti = +Z, larghezza = X, ruote a z ±0,62. Sella a ~0,84 m (il Berò del viaggio ci si siede sopra).
 *
 * I pezzi da accendere/spegnere sono segnati in userData, così applyLibertyLook vale anche sui cloni
 * (viaggio al Maffucci e parcheggio): userData.libertyPart = id del tuning, userData.libertyRole =
 * 'tread' | 'slick' | 'slickStripe' | 'stockExhaust'.
 */
export function buildLiberty150S({ headlightMat = null } = {}) {
  const group = new THREE.Group();

  // === Materiali ===
  const bodyMat = withVehicleEnv(
    new THREE.MeshPhysicalMaterial({ color: 0x454c59, metalness: 0.45, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.07 }),
    0.9
  );
  const trimMat = withVehicleEnv(new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: 0.55, metalness: 0.15 }), 0.4);
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x24262c, roughness: 0.95 });
  const chromeMat = withVehicleEnv(new THREE.MeshStandardMaterial({ color: 0xe8ecf2, metalness: 1, roughness: 0.12 }), 1.2);
  const alloyMat = withVehicleEnv(new THREE.MeshStandardMaterial({ color: 0x9aa3b2, metalness: 0.85, roughness: 0.28 }), 1);
  const engineMat = withVehicleEnv(new THREE.MeshStandardMaterial({ color: 0x3a3f49, metalness: 0.6, roughness: 0.45 }), 0.6);
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x1a1b20, roughness: 0.62, metalness: 0.05 });
  const stitchMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.8 });
  const redMat = withVehicleEnv(new THREE.MeshPhysicalMaterial({ color: 0xe63946, metalness: 0.3, roughness: 0.3, clearcoat: 1 }), 0.7);
  const lampMat =
    headlightMat || new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff8e6, emissiveIntensity: 1.5 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, emissive: 0xff2a2a, emissiveIntensity: 1.1, roughness: 0.2 });
  const amberMat = new THREE.MeshStandardMaterial({ color: 0x92400e, emissive: 0xffa31a, emissiveIntensity: 0.8, roughness: 0.2 });
  const glassMat = withVehicleEnv(
    new THREE.MeshStandardMaterial({ color: 0xdfe8f5, metalness: 0.2, roughness: 0.05, transparent: true, opacity: 0.55 }),
    1.2
  );
  const mirrorMat = withVehicleEnv(new THREE.MeshStandardMaterial({ color: 0xbfd3e6, metalness: 1, roughness: 0.03 }), 1.4);

  const add = (mesh, x, y, z, parent = group) => {
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const rb = (w, h, d, r, mat) => new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, r), mat);
  const cyl = (rt, rbm, h, mat, seg = 16) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rbm, h, seg), mat);
  /** Tubo dritto da a → b. */
  const rod = (a, b, r, mat) => {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...b);
    const len = va.distanceTo(vb);
    const m = cyl(r, r, len, mat, 10);
    m.position.copy(va).add(vb).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
    m.castShadow = true;
    group.add(m);
    return m;
  };
  /** Profilo laterale (z, y) estruso sulla larghezza e centrato su x. */
  const sideExtrude = (pts, width, bevel, mat) => {
    const shape = new THREE.Shape();
    shape.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i += 1) {
      const p = pts[i];
      if (p.length === 4) shape.quadraticCurveTo(p[0], p[1], p[2], p[3]);
      else shape.lineTo(p[0], p[1]);
    }
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: width,
      bevelEnabled: true,
      bevelSegments: 4,
      bevelSize: bevel,
      bevelThickness: bevel,
      curveSegments: 14,
    });
    geo.rotateY(-Math.PI / 2);
    geo.translate(width / 2, 0, 0);
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    return m;
  };

  // === Ruote (gomme a toro con battistrada, cerchi a 5 razze) ===
  const tread = createTreadTexture({ band: [0.3, 0.7], repeat: 30 });
  if (tread) {
    tread.wrapT = THREE.RepeatWrapping;
    tread.offset.y = 0.5; // sul toro il battistrada sta a v = 0 (fuori)
  }
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.9, bumpMap: tread, bumpScale: 2.2 });
  const slickMat = withVehicleEnv(new THREE.MeshStandardMaterial({ color: 0x101114, roughness: 0.42, metalness: 0.05 }), 0.5);
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xff1a1a, emissive: 0xe00000, emissiveIntensity: 0.45, roughness: 0.4 });
  const tireGeo = new THREE.TorusGeometry(0.19, 0.06, 14, 40).rotateY(Math.PI / 2);
  const stripeGeo = new THREE.TorusGeometry(0.2, 0.0075, 6, 48).rotateY(Math.PI / 2);
  const SLICK_WIDTH = 1.45;

  const makeWheel = (z, front) => {
    const w = new THREE.Group();
    w.position.set(0, 0.25, z);
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = true;
    tire.userData.libertyRole = 'tread';
    const slick = new THREE.Mesh(tireGeo, slickMat);
    slick.scale.set(SLICK_WIDTH, 0.98, 0.98);
    slick.castShadow = true;
    slick.visible = false;
    slick.userData.libertyRole = 'slick';
    w.add(tire, slick);
    // Riga rossa delle Slick soft, su tutti e due i fianchi
    for (const sx of [-1, 1]) {
      const st = new THREE.Mesh(stripeGeo, stripeMat);
      st.position.x = sx * 0.088;
      st.visible = false;
      st.userData.libertyRole = 'slickStripe';
      w.add(st);
    }
    // Cerchio
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.162, 0.017, 8, 40).rotateY(Math.PI / 2), alloyMat);
    const barrel = cyl(0.158, 0.158, 0.085, trimMat, 32);
    barrel.rotation.z = Math.PI / 2;
    barrel.material = trimMat;
    const hub = cyl(0.045, 0.045, 0.1, alloyMat, 16);
    hub.rotation.z = Math.PI / 2;
    const cap = cyl(0.022, 0.022, 0.11, chromeMat, 12);
    cap.rotation.z = Math.PI / 2;
    w.add(rim, barrel, hub, cap);
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      const spoke = rb(0.026, 0.13, 0.03, 0.01, alloyMat);
      spoke.position.set(0, Math.cos(a) * 0.1, Math.sin(a) * 0.1);
      spoke.rotation.x = a;
      w.add(spoke);
    }
    if (front) {
      const disc = cyl(0.11, 0.11, 0.006, chromeMat, 28);
      disc.rotation.z = Math.PI / 2;
      disc.position.x = 0.058;
      const caliper = rb(0.04, 0.07, 0.09, 0.012, redMat);
      caliper.position.set(0.066, 0.06, -0.07);
      w.add(disc, caliper);
    } else {
      const drum = cyl(0.085, 0.085, 0.04, engineMat, 20);
      drum.rotation.z = Math.PI / 2;
      drum.position.x = -0.06;
      w.add(drum);
    }
    group.add(w);
    return w;
  };
  makeWheel(0.62, true);
  makeWheel(-0.62, false);

  // === Forcella, parafango anteriore e cavalletto ===
  for (const sx of [-1, 1]) rod([sx * 0.075, 0.25, 0.62], [sx * 0.06, 0.74, 0.5], 0.022, chromeMat);
  const fenderArc = new THREE.TorusGeometry(0.285, 0.035, 8, 26, Math.PI * 0.62).rotateY(Math.PI / 2);
  const fender = new THREE.Mesh(fenderArc, bodyMat);
  fender.scale.x = 2.1;
  fender.rotation.x = Math.PI * 0.34;
  add(fender, 0, 0.25, 0.62);
  const hugger = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.03, 8, 20, Math.PI * 0.42).rotateY(Math.PI / 2), trimMat);
  hugger.scale.x = 2.2;
  hugger.rotation.x = Math.PI * 0.08;
  add(hugger, 0, 0.25, -0.62);
  for (const sx of [-1, 1]) rod([sx * 0.11, 0.3, -0.12], [sx * 0.13, 0.02, -0.2], 0.014, trimMat);
  add(rb(0.3, 0.02, 0.04, 0.008, trimMat), 0, 0.02, -0.2);

  // === Pedana e scudo ===
  add(rb(0.36, 0.07, 0.52, 0.025, trimMat), 0, 0.36, 0.1);
  for (let i = 0; i < 5; i += 1) add(rb(0.3, 0.012, 0.03, 0.005, rubberMat), 0, 0.4, -0.08 + i * 0.09);
  // Scudo frontale: forma estrusa con smusso, inclinata all'indietro
  const shield = new THREE.Shape();
  shield.moveTo(-0.2, 0);
  shield.lineTo(0.2, 0);
  shield.quadraticCurveTo(0.22, 0.32, 0.17, 0.56);
  shield.quadraticCurveTo(0.0, 0.66, -0.17, 0.56);
  shield.quadraticCurveTo(-0.22, 0.32, -0.2, 0);
  const shieldGeo = new THREE.ExtrudeGeometry(shield, { depth: 0.05, bevelEnabled: true, bevelSegments: 4, bevelSize: 0.025, bevelThickness: 0.025, curveSegments: 16 });
  const shieldMesh = new THREE.Mesh(shieldGeo, bodyMat);
  shieldMesh.rotation.x = -0.2;
  add(shieldMesh, 0, 0.36, 0.44);
  const inner = new THREE.Mesh(shieldGeo, trimMat);
  inner.scale.set(0.9, 0.92, 0.6);
  inner.rotation.x = -0.2;
  add(inner, 0, 0.38, 0.4);
  // Muso con griglia cromata e frecce
  add(rb(0.17, 0.2, 0.07, 0.03, bodyMat), 0, 0.84, 0.53);
  for (let i = 0; i < 4; i += 1) add(rb(0.11, 0.012, 0.012, 0.004, chromeMat), 0, 0.78 + i * 0.03, 0.57);
  for (const sx of [-1, 1]) {
    const ind = rb(0.06, 0.035, 0.03, 0.012, amberMat);
    ind.rotation.y = sx * 0.4;
    add(ind, sx * 0.15, 0.9, 0.51);
  }

  // === Carrozzeria posteriore e sella ===
  const rear = sideExtrude(
    [
      [0.06, 0.4],
      [0.0, 0.72],
      [-0.06, 0.76, -0.16, 0.76],
      [-0.74, 0.77],
      [-0.9, 0.76, -0.94, 0.66],
      [-0.9, 0.55],
      [-0.62, 0.44],
      [-0.12, 0.42],
    ],
    0.24,
    0.075,
    bodyMat
  );
  rear.userData.libertyBody = true;
  for (const sx of [-1, 1]) {
    // Filetto rosso sulla fiancata
    const stripe = rb(0.012, 0.018, 0.66, 0.006, redMat);
    stripe.rotation.x = -0.03;
    add(stripe, sx * 0.2, 0.63, -0.45);
    // Fianchetto nero in basso
    add(rb(0.02, 0.06, 0.46, 0.01, trimMat), sx * 0.197, 0.49, -0.32);
  }
  sideExtrude(
    [
      [0.03, 0.76],
      [-0.86, 0.76],
      [-0.9, 0.8],
      [-0.89, 0.87, -0.8, 0.87],
      [-0.54, 0.87],
      [-0.47, 0.87, -0.43, 0.82],
      [-0.06, 0.82],
      [0.03, 0.82, 0.03, 0.76],
    ],
    0.3,
    0.03,
    seatMat
  );
  // Cuciture della sella
  add(rb(0.34, 0.006, 0.006, 0.002, stitchMat), 0, 0.855, -0.06);
  add(rb(0.34, 0.006, 0.006, 0.002, stitchMat), 0, 0.855, -0.42);
  // Maniglione cromato
  const railCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.17, 0.82, -0.5),
    new THREE.Vector3(0.2, 0.86, -0.8),
    new THREE.Vector3(0, 0.88, -0.95),
    new THREE.Vector3(-0.2, 0.86, -0.8),
    new THREE.Vector3(-0.17, 0.82, -0.5),
  ]);
  add(new THREE.Mesh(new THREE.TubeGeometry(railCurve, 28, 0.016, 8, false), trimMat), 0, 0, 0);
  // Fanale posteriore, frecce e targa
  const tail = rb(0.2, 0.06, 0.05, 0.02, tailMat);
  tail.rotation.x = 0.5;
  add(tail, 0, 0.7, -0.95);
  for (const sx of [-1, 1]) add(rb(0.05, 0.03, 0.03, 0.01, amberMat), sx * 0.14, 0.66, -0.93);
  const plateHolder = rb(0.2, 0.03, 0.16, 0.01, trimMat);
  plateHolder.rotation.x = 0.35;
  add(plateHolder, 0, 0.5, -0.97);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.12), new THREE.MeshStandardMaterial({ map: createPlateTexture(), roughness: 0.4 }));
  plate.rotation.set(0.35, Math.PI, 0);
  add(plate, 0, 0.44, -1.0);

  // === Motore, ammortizzatore e marmitta di serie ===
  add(rb(0.12, 0.17, 0.52, 0.04, engineMat), -0.12, 0.34, -0.42);
  for (let i = 0; i < 5; i += 1) add(rb(0.012, 0.12, 0.012, 0.004, alloyMat), -0.185, 0.34, -0.6 + i * 0.07);
  add(rb(0.1, 0.12, 0.2, 0.04, engineMat), -0.1, 0.5, -0.28);
  rod([-0.13, 0.32, -0.64], [-0.15, 0.62, -0.58], 0.026, redMat);
  rod([-0.13, 0.32, -0.64], [-0.15, 0.62, -0.58], 0.012, chromeMat);
  const stockExhaust = new THREE.Group();
  const muffler = cyl(0.055, 0.06, 0.36, engineMat, 16);
  muffler.rotation.x = Math.PI / 2;
  const shieldPlate = cyl(0.062, 0.062, 0.2, chromeMat, 16);
  shieldPlate.rotation.x = Math.PI / 2;
  shieldPlate.scale.set(1, 1, 0.7);
  stockExhaust.add(muffler, shieldPlate);
  const tip = cyl(0.03, 0.03, 0.06, trimMat, 12);
  tip.rotation.x = Math.PI / 2;
  tip.position.z = -0.2;
  stockExhaust.add(tip);
  stockExhaust.position.set(0.17, 0.34, -0.6);
  stockExhaust.rotation.x = -0.12;
  stockExhaust.userData.libertyRole = 'stockExhaust';
  group.add(stockExhaust);

  // === Manubrio con faro tondo, cruscotto e specchietti ===
  add(rb(0.44, 0.12, 0.2, 0.05, bodyMat), 0, 1.03, 0.43);
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.012, 8, 24), chromeMat);
  add(bezel, 0, 1.03, 0.535);
  const lens = cyl(0.066, 0.066, 0.02, lampMat, 24);
  lens.rotation.x = Math.PI / 2;
  add(lens, 0, 1.03, 0.53);
  const dial = new THREE.Mesh(
    new THREE.CircleGeometry(0.055, 28),
    new THREE.MeshStandardMaterial({ map: createDialTexture(), emissive: 0xffffff, emissiveMap: createDialTexture(), emissiveIntensity: 0.55 })
  );
  dial.rotation.set(1.0, Math.PI, 0);
  add(dial, 0, 1.1, 0.4);
  for (const sx of [-1, 1]) {
    rod([sx * 0.18, 1.05, 0.42], [sx * 0.34, 1.07, 0.38], 0.014, chromeMat);
    const grip = cyl(0.021, 0.021, 0.11, rubberMat, 12);
    grip.rotation.z = Math.PI / 2;
    add(grip, sx * 0.37, 1.07, 0.38);
    rod([sx * 0.3, 1.09, 0.42], [sx * 0.36, 1.04, 0.47], 0.006, chromeMat); // leva del freno
    rod([sx * 0.2, 1.08, 0.42], [sx * 0.3, 1.2, 0.41], 0.008, chromeMat);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 10), trimMat);
    head.scale.set(1.25, 0.8, 0.35);
    head.rotation.z = sx * -0.25;
    add(head, sx * 0.31, 1.23, 0.41);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.05, 20), mirrorMat);
    glass.scale.set(1.25, 0.8, 1);
    glass.rotation.y = Math.PI;
    glass.rotation.z = sx * 0.25;
    add(glass, sx * 0.31, 1.23, 0.388);
  }

  // === Tuning (nascosti finché non li compri) ===
  const parts = {};
  const topcase = new THREE.Group();
  topcase.add(add(rb(0.4, 0.28, 0.36, 0.06, trimMat), 0, 1.03, -0.74, topcase));
  topcase.add(add(rb(0.42, 0.05, 0.38, 0.02, redMat), 0, 1.17, -0.74, topcase));
  topcase.add(add(rb(0.16, 0.04, 0.01, 0.01, tailMat), 0, 1.0, -0.925, topcase));
  parts.sc_topcase = topcase;
  const windshield = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.42, 0.015, 3, 0.006), glassMat);
  windshield.position.set(0, 1.32, 0.5);
  windshield.rotation.x = -0.35;
  parts.sc_windshield = windshield;
  const exhaust = new THREE.Group();
  const can = cyl(0.065, 0.075, 0.5, chromeMat, 20);
  can.rotation.x = Math.PI / 2;
  const carbon = cyl(0.068, 0.068, 0.08, trimMat, 20);
  carbon.rotation.x = Math.PI / 2;
  carbon.position.z = -0.24;
  exhaust.add(can, carbon);
  exhaust.position.set(0.2, 0.36, -0.62);
  exhaust.rotation.x = -0.18;
  parts.sc_exhaust = exhaust;
  const neonMat = new THREE.MeshBasicMaterial({ color: 0xff00ff, transparent: true, opacity: 0.85 });
  const neon = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.02, 1.0, 2, 0.008), neonMat);
  neon.position.set(0, 0.3, 0.02);
  parts.sc_neon = neon;
  for (const [id, p] of Object.entries(parts)) {
    p.visible = false;
    p.userData.libertyPart = id;
    group.add(p);
  }

  // Bersaglio per [E]/Click (invisibile): apre il Garage
  const hit = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.3, 1.95), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  hit.position.set(0, 0.65, 0);
  hit.userData.libertyHit = true;
  group.add(hit);

  return { group, bodyMat, neonMat, parts, hit };
}

/** Vernice, tuning e Slick su un Liberty o su una sua copia (stessi materiali, pezzi propri). */
export function applyLibertyLook(group, { parts = [], slick = false } = {}) {
  if (!group) return;
  const owned = new Set(parts);
  group.traverse((o) => {
    const part = o.userData?.libertyPart;
    if (part) o.visible = owned.has(part);
    switch (o.userData?.libertyRole) {
      case 'tread':
        o.visible = !slick;
        break;
      case 'slick':
      case 'slickStripe':
        o.visible = slick;
        break;
      case 'stockExhaust':
        o.visible = !owned.has('sc_exhaust');
        break;
      default:
    }
  });
}

function createPlateTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 160;
  c.height = 120;
  const g = c.getContext('2d');
  g.fillStyle = '#f8fafc';
  g.fillRect(0, 0, 160, 120);
  g.strokeStyle = '#111827';
  g.lineWidth = 6;
  g.strokeRect(3, 3, 154, 114);
  g.fillStyle = '#111827';
  g.font = 'bold 44px Arial, sans-serif';
  g.textAlign = 'center';
  g.fillText('BE', 80, 54);
  g.fillText('150', 80, 102);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function createDialTexture() {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#0b0f17';
  g.beginPath();
  g.arc(64, 64, 62, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#38bdf8';
  g.lineWidth = 4;
  g.beginPath();
  g.arc(64, 64, 50, Math.PI * 0.8, Math.PI * 2.2);
  g.stroke();
  g.strokeStyle = '#e2e8f0';
  g.lineWidth = 3;
  for (let i = 0; i <= 8; i += 1) {
    const a = Math.PI * 0.8 + (i / 8) * Math.PI * 1.4;
    g.beginPath();
    g.moveTo(64 + Math.cos(a) * 40, 64 + Math.sin(a) * 40);
    g.lineTo(64 + Math.cos(a) * 50, 64 + Math.sin(a) * 50);
    g.stroke();
  }
  g.strokeStyle = '#ef4444';
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(64, 64);
  g.lineTo(64 + Math.cos(Math.PI * 1.3) * 42, 64 + Math.sin(Math.PI * 1.3) * 42);
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
