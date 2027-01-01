import * as THREE from 'three';
import { PLANCIA_PLACES } from '../EmpireCatalog.js';

/**
 * 🏙️ Attico del Padrone (v5.118.0, Impero del Maffucci): secondo piano sopra la stanza del 1° piano degli uffici.
 * Ascensore d'oro privato sul muro Ovest del 1° piano (z −5), Plancia dell'Impero sul muro Nord (mappa della Versilia
 * su canvas, ridisegnata solo quando cambia qualcosa; il battito del punto in corso è un anello 3D, niente invii della tela),
 * scrivania del Padrone, trofei degli acquisti. Solo emissivi: nessuna luce nuova. Collider con `floor: 2`.
 * Coordinate locali della zona del Maffucci (come MaffucciLife).
 */
export const ATTIC = { floorY: 7.95, doorX: 30.5, doorZ: -5.0, minX: 30.4, maxX: 39.8, minZ: -13.5, maxZ: -3.1, h: 3.2 };

const PW = 1024;
const PH = 512;

function mat(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...extra });
}

export function buildEmpireAttic(zone, root) {
  const goldM = mat(0xfacc15, { metalness: 0.9, roughness: 0.22, emissive: 0x8a5a00, emissiveIntensity: 0.5 });
  const darkM = mat(0x1e1b16, { roughness: 0.5 });
  const woodM = mat(0x3b2313, { roughness: 0.55 });
  const label = (text, sub) => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = '#1c1405';
    g.fillRect(0, 0, 256, 64);
    g.fillStyle = '#facc15';
    g.font = 'bold 24px sans-serif';
    g.textAlign = 'center';
    g.fillText(text, 128, 29);
    g.fillStyle = '#fde68a';
    g.font = '16px sans-serif';
    g.fillText(sub, 128, 53);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.55 });
  };
  /** Porta d'oro sul muro Ovest (guarda +X) all'altezza y0. */
  const goldDoor = (parent, y0, interactable, text, sub) => {
    const x = ATTIC.doorX;
    const z = ATTIC.doorZ;
    const meshes = [];
    const fr = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.55, 2.25), darkM);
    fr.position.set(x + 0.03, y0 + 1.27, z);
    parent.add(fr);
    for (const s of [-1, 1]) {
      const d = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.3, 0.94), goldM);
      d.position.set(x + 0.07, y0 + 1.15, z + s * 0.48);
      parent.add(d);
      meshes.push(d);
    }
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.4, 1.6), label(text, sub));
    sign.position.set(x + 0.06, y0 + 2.8, z);
    parent.add(sign);
    meshes.push(sign);
    zone._interact(meshes, interactable);
    return meshes;
  };

  // --- Porta al 1° piano (sale all'Attico) ---
  const Y1 = 4.55; // UPSTAIRS.floorY
  const lower = new THREE.Group();
  root.add(lower);
  goldDoor(
    lower,
    Y1,
    {
      stationType: 'empire_elevator',
      name: 'Ascensore del Padrone',
      getPrompt: (gs, isTouch = false) => (isTouch ? '🏙️ Sali all’Attico' : '[E] o [Click] 🏙️ Ascensore d’oro: sali all’Attico del Padrone'),
      interact: () => zone.callbacks.onEmpireElevator?.('up'),
    },
    'ATTICO',
    'DEL PADRONE'
  );

  // --- L'Attico ---
  const Y = ATTIC.floorY;
  const { minX, maxX, minZ, maxZ, h: H } = ATTIC;
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;
  const up = new THREE.Group();
  root.add(up);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(maxX - minX, 0.1, maxZ - minZ), mat(0x111827, { roughness: 0.35, metalness: 0.2 }));
  floor.position.set(cx, Y - 0.05, cz);
  up.add(floor);
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(maxX - minX - 1.6, maxZ - minZ - 1.6), mat(0x7f1d1d, { roughness: 1 }));
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.set(cx, Y + 0.012, cz);
  up.add(carpet);
  const trim = new THREE.Mesh(new THREE.PlaneGeometry(maxX - minX - 1.3, maxZ - minZ - 1.3), goldM);
  trim.rotation.x = -Math.PI / 2;
  trim.position.set(cx, Y + 0.006, cz);
  up.add(trim);
  // Pareti di vetro con i montanti d'oro (vista sulla serra)
  const glassM = new THREE.MeshStandardMaterial({ color: 0xbfe3f5, transparent: true, opacity: 0.2, roughness: 0.05, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false });
  const glass = (w, x, z, rotY) => {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(w, H), glassM);
    g.position.set(x, Y + H / 2, z);
    g.rotation.y = rotY;
    up.add(g);
  };
  glass(maxX - minX, cx, maxZ, 0);
  glass(maxZ - minZ, maxX, cz, Math.PI / 2);
  // Muro Nord pieno (Plancia) e muro Ovest pieno (ascensore)
  const wallM = mat(0x6b5536, { roughness: 0.7 });
  const north = new THREE.Mesh(new THREE.BoxGeometry(maxX - minX, H, 0.2), wallM);
  north.position.set(cx, Y + H / 2, minZ);
  up.add(north);
  const west = new THREE.Mesh(new THREE.BoxGeometry(0.2, H, maxZ - minZ), wallM);
  west.position.set(minX, Y + H / 2, cz);
  up.add(west);
  for (let x = minX; x <= maxX + 0.01; x += (maxX - minX) / 5) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.09, H, 0.09), goldM);
    p.position.set(x, Y + H / 2, maxZ);
    up.add(p);
  }
  for (let z = minZ; z <= maxZ + 0.01; z += (maxZ - minZ) / 5) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.09, H, 0.09), goldM);
    p.position.set(maxX, Y + H / 2, z);
    up.add(p);
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(maxX - minX + 0.5, 0.22, maxZ - minZ + 0.5), darkM);
  roof.position.set(cx, Y + H + 0.11, cz);
  up.add(roof);
  const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(maxX - minX + 0.56, 0.08, maxZ - minZ + 0.56), goldM);
  roofTrim.position.set(cx, Y + H, cz);
  up.add(roofTrim);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(maxX - minX - 0.3, maxZ - minZ - 0.3), new THREE.MeshStandardMaterial({ color: 0xfff7e0, emissive: 0xffe9b0, emissiveIntensity: 0.6 }));
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(cx, Y + H - 0.02, cz);
  up.add(ceil);
  // Insegna sul tetto, visibile dal parcheggio
  const signC = document.createElement('canvas');
  signC.width = 512;
  signC.height = 96;
  const sg = signC.getContext('2d');
  sg.fillStyle = '#140d02';
  sg.fillRect(0, 0, 512, 96);
  sg.strokeStyle = '#facc15';
  sg.lineWidth = 6;
  sg.strokeRect(6, 6, 500, 84);
  sg.fillStyle = '#facc15';
  sg.font = 'bold 44px serif';
  sg.textAlign = 'center';
  sg.textBaseline = 'middle';
  sg.fillText('MAFFUCCI · IMPERO', 256, 50);
  const signT = new THREE.CanvasTexture(signC);
  signT.colorSpace = THREE.SRGBColorSpace;
  const roofSign = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 0.98), new THREE.MeshStandardMaterial({ map: signT, emissive: 0xffffff, emissiveMap: signT, emissiveIntensity: 0.8, side: THREE.DoubleSide }));
  roofSign.position.set(cx, Y + H + 0.75, maxZ + 0.1);
  up.add(roofSign);

  // Plancia dell'Impero (muro Nord, guarda +Z)
  const canvas = document.createElement('canvas');
  canvas.width = PW;
  canvas.height = PH;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const planciaFrame = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.95, 0.08), goldM);
  planciaFrame.position.set(cx, Y + 1.75, minZ + 0.14);
  up.add(planciaFrame);
  const plancia = new THREE.Mesh(new THREE.PlaneGeometry(5.36, 2.68), new THREE.MeshStandardMaterial({ map: texture, emissive: 0xffffff, emissiveMap: texture, emissiveIntensity: 0.85, roughness: 0.4 }));
  plancia.position.set(cx, Y + 1.75, minZ + 0.19);
  up.add(plancia);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xfb923c, transparent: true, opacity: 0.8, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.15, 0.2, 32), ringMat);
  ring.visible = false;
  up.add(ring);
  const placeOnPlancia = (p) => {
    const u = (24 + p.x * 700) / PW - 0.5;
    const v = 0.5 - (64 + p.y * 420) / PH;
    ring.position.set(cx + u * 5.36, Y + 1.75 + v * 2.68, minZ + 0.2);
  };
  let ringT = 0;
  zone._interact([plancia, planciaFrame], {
    stationType: 'empire_plancia',
    name: 'Plancia dell’Impero',
    getPrompt: (gs, isTouch = false) => (isTouch ? '🗺️ Plancia dell’Impero' : '[E] o [Click] 🗺️ Apri la Plancia dell’Impero'),
    interact: () => zone.callbacks.onPlancia?.(),
  });

  // Scrivania del Padrone (a Ovest, così la poltrona non copre la Plancia)
  const DX = minX + 2.3;
  const desk = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.1, 1.1), woodM);
  desk.position.set(DX, Y + 0.8, -9.6);
  up.add(desk);
  const deskBody = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.72, 0.9), woodM);
  deskBody.position.set(DX, Y + 0.38, -9.6);
  up.add(deskBody);
  const deskTrim = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.03, 1.12), goldM);
  deskTrim.position.set(DX, Y + 0.86, -9.6);
  up.add(deskTrim);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), new THREE.MeshStandardMaterial({ color: 0xfff1c1, emissive: 0xffd166, emissiveIntensity: 1.4 }));
  lamp.position.set(DX + 0.95, Y + 1.15, -9.75);
  up.add(lamp);
  const lampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.05, 0.3, 8), goldM);
  lampStem.position.set(DX + 0.95, Y + 0.98, -9.75);
  up.add(lampStem);
  const chairSeat = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.12, 0.7), mat(0x7f1d1d, { roughness: 0.8 }));
  chairSeat.position.set(DX, Y + 0.5, -10.7);
  up.add(chairSeat);
  const chairBack = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.15, 0.12), mat(0x7f1d1d, { roughness: 0.8 }));
  chairBack.position.set(DX, Y + 1.05, -11.05);
  up.add(chairBack);
  const chairTop = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.08, 0.16), goldM);
  chairTop.position.set(DX, Y + 1.66, -11.05);
  up.add(chairTop);

  // Trofeo dell'acquisto del Maffucci: una serra d'oro in miniatura
  const trophies = {};
  const maffTrophy = new THREE.Group();
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.9, 10), mat(0xf1f5f9, { roughness: 0.35 }));
  ped.position.y = 0.45;
  maffTrophy.add(ped);
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.05, 0.45), goldM);
  base.position.y = 0.93;
  maffTrophy.add(base);
  const shape = new THREE.Shape([new THREE.Vector2(-0.32, 0), new THREE.Vector2(0.32, 0), new THREE.Vector2(0.32, 0.22), new THREE.Vector2(0, 0.38), new THREE.Vector2(-0.32, 0.22)]);
  const house = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.36, bevelEnabled: false }), goldM);
  house.position.set(0, 0.955, -0.18);
  maffTrophy.add(house);
  maffTrophy.position.set(maxX - 1.4, Y, maxZ - 1.5);
  up.add(maffTrophy);
  trophies.maffucci = maffTrophy;
  // Piedistalli vuoti per gli acquisti che verranno
  const emptyPeds = [];
  for (let i = 0; i < 4; i += 1) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.9, 10), mat(0xcbd5e1, { roughness: 0.4 }));
    p.position.set(maxX - 1.4, Y + 0.45, maxZ - 3.3 - i * 1.8);
    up.add(p);
    emptyPeds.push(p);
  }
  // Pompa d'oro dell'IP (v5.119.0) sul primo piedistallo libero
  const ipTrophy = new THREE.Group();
  const redM = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x7f1d1d, emissiveIntensity: 0.6, roughness: 0.4 });
  const pumpBody = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.46, 0.2), goldM);
  pumpBody.position.y = 0.23;
  ipTrophy.add(pumpBody);
  const pumpTop = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.24), redM);
  pumpTop.position.y = 0.51;
  ipTrophy.add(pumpTop);
  const pumpScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.1), new THREE.MeshStandardMaterial({ color: 0x111827, emissive: 0xfacc15, emissiveIntensity: 0.5 }));
  pumpScreen.position.set(0, 0.34, 0.101);
  ipTrophy.add(pumpScreen);
  const hose = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 8, 20, Math.PI * 1.3), darkM);
  hose.position.set(0.17, 0.22, 0);
  hose.rotation.y = Math.PI / 2;
  ipTrophy.add(hose);
  const nozzle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.05), goldM);
  nozzle.position.set(0.18, 0.36, 0.05);
  ipTrophy.add(nozzle);
  ipTrophy.position.set(maxX - 1.4, Y + 0.9, maxZ - 3.3);
  up.add(ipTrophy);
  trophies.ip = ipTrophy;
  // Padella d'oro delle Friggitorie (v5.120.0) sul secondo piedistallo
  const frTrophy = new THREE.Group();
  const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.06, 20), goldM);
  pan.position.y = 0.2;
  frTrophy.add(pan);
  const panHandle = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.05), darkM);
  panHandle.position.set(0.32, 0.22, 0);
  frTrophy.add(panHandle);
  const egg = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.015, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }));
  egg.position.y = 0.235;
  frTrophy.add(egg);
  const yolk = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 8), new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.5 }));
  yolk.position.y = 0.25;
  yolk.scale.y = 0.5;
  frTrophy.add(yolk);
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.08, 0.17, 10), goldM);
  stand.position.y = 0.085;
  frTrophy.add(stand);
  frTrophy.position.set(maxX - 1.4, Y + 0.9, maxZ - 5.1);
  up.add(frTrophy);
  trophies.friggitoria = frTrophy;
  // Coppa d'oro della Champions (v5.121.0) sul terzo piedistallo
  const juTrophy = new THREE.Group();
  const cupBase = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.08, 16), darkM);
  cupBase.position.y = 0.04;
  juTrophy.add(cupBase);
  const cupStem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.16, 12), goldM);
  cupStem.position.y = 0.16;
  juTrophy.add(cupStem);
  const cupBowl = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(0.03, 0), new THREE.Vector2(0.12, 0.06), new THREE.Vector2(0.15, 0.2), new THREE.Vector2(0.14, 0.26)], 20), goldM);
  cupBowl.position.y = 0.24;
  juTrophy.add(cupBowl);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.014, 8, 16), goldM);
    ear.position.set(s * 0.17, 0.38, 0);
    juTrophy.add(ear);
  }
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.131, 0.131, 0.03, 16), new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.5 }));
  stripe.position.y = 0.05;
  juTrophy.add(stripe);
  juTrophy.position.set(maxX - 1.4, Y + 0.9, maxZ - 6.9);
  up.add(juTrophy);
  trophies.juve = juTrophy;
  // Ombrellone d'oro della Versilia (v5.122.0) sul quarto piedistallo
  const vsTrophy = new THREE.Group();
  const sand = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.05, 20), new THREE.MeshStandardMaterial({ color: 0xe8c98a, roughness: 0.9 }));
  sand.position.y = 0.025;
  vsTrophy.add(sand);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.5, 8), goldM);
  pole.position.y = 0.3;
  vsTrophy.add(pole);
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.12, 12, 1, true), goldM);
  canopy.position.y = 0.58;
  vsTrophy.add(canopy);
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshStandardMaterial({ color: 0xfb7185, emissive: 0xf97316, emissiveIntensity: 0.9 }));
  sun.position.set(0.12, 0.1, 0.08);
  vsTrophy.add(sun);
  vsTrophy.position.set(maxX - 1.4, Y + 0.9, maxZ - 8.7);
  up.add(vsTrophy);
  trophies.versilia = vsTrophy;

  // Porta d'oro per scendere
  goldDoor(
    up,
    Y,
    {
      stationType: 'empire_elevator',
      name: 'Ascensore del Padrone',
      getPrompt: (gs, isTouch = false) => (isTouch ? '🛗 Scendi' : '[E] o [Click] 🛗 Scendi al 1° piano'),
      interact: () => zone.callbacks.onEmpireElevator?.('down'),
    },
    'ASCENSORE',
    '1° PIANO'
  );

  // Collisioni dell'Attico (floor: 2), attive solo con l'Attico aperto
  let open = false;
  const c2 = (a, b, c, d) => zone._col(a, b, c, d, { floor: 2, isActive: () => open });
  c2(minX - 0.1, maxX + 0.1, minZ - 0.1, minZ + 0.25);
  c2(minX - 0.1, maxX + 0.1, maxZ - 0.1, maxZ + 0.1);
  c2(minX - 0.1, minX + 0.15, minZ, maxZ);
  c2(maxX - 0.1, maxX + 0.1, minZ, maxZ);
  c2(DX - 1.35, DX + 1.35, -10.2, -9.0); // scrivania
  c2(maxX - 1.8, maxX - 1.0, maxZ - 9.0, maxZ - 1.1); // fila dei trofei

  // --- Disegno della Plancia ---
  let lastKey = '';
  let status = null;
  const coast = [
    [0.08, 0.0], [0.12, 0.14], [0.17, 0.3], [0.22, 0.46], [0.27, 0.62], [0.31, 0.78], [0.34, 1.0],
  ];
  const towns = [
    { name: 'Forte dei Marmi', x: 0.2, y: 0.22 },
    { name: 'Pietrasanta', x: 0.34, y: 0.2 },
    { name: 'Camaiore', x: 0.48, y: 0.3 },
    { name: 'Viareggio', x: 0.3, y: 0.78 },
    { name: 'Massarosa', x: 0.52, y: 0.72 },
  ];
  const draw = () => {
    const s = status;
    const g = ctx;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#0b1220';
    g.fillRect(0, 0, PW, PH);
    const mapX = 24;
    const mapY = 64;
    const mapW = 700;
    const mapH = 420;
    const px = (x) => mapX + x * mapW;
    const py = (y) => mapY + y * mapH;
    // mare
    const sea = g.createLinearGradient(mapX, 0, px(0.35), 0);
    sea.addColorStop(0, '#0c3b5e');
    sea.addColorStop(1, '#125d86');
    g.fillStyle = sea;
    g.fillRect(mapX, mapY, mapW, mapH);
    // terra
    g.beginPath();
    g.moveTo(px(coast[0][0]), py(coast[0][1]));
    for (const [x, y] of coast) g.lineTo(px(x), py(y));
    g.lineTo(px(1), py(1));
    g.lineTo(px(1), py(0));
    g.closePath();
    g.fillStyle = '#16351f';
    g.fill();
    g.strokeStyle = '#facc15';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(px(coast[0][0]), py(coast[0][1]));
    for (const [x, y] of coast) g.lineTo(px(x), py(y));
    g.stroke();
    // Apuane
    g.fillStyle = '#3f4b3a';
    for (const [x, y, w] of [[0.55, 0.12, 0.12], [0.68, 0.08, 0.14], [0.82, 0.14, 0.12], [0.62, 0.22, 0.1]]) {
      g.beginPath();
      g.moveTo(px(x - w / 2), py(y + 0.1));
      g.lineTo(px(x), py(y - 0.06));
      g.lineTo(px(x + w / 2), py(y + 0.1));
      g.closePath();
      g.fill();
    }
    g.strokeStyle = 'rgba(250,204,21,0.35)';
    g.lineWidth = 2;
    g.strokeRect(mapX, mapY, mapW, mapH);
    // paesi
    g.font = '18px sans-serif';
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    for (const t of towns) {
      g.fillStyle = '#94a3b8';
      g.beginPath();
      g.arc(px(t.x), py(t.y), 4, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#cbd5e1';
      g.fillText(t.name, px(t.x) + 9, py(t.y));
    }
    // acquisti
    const places = s?.places || PLANCIA_PLACES.map((p) => ({ ...p, lit: false, now: false }));
    g.textAlign = 'center';
    for (const p of places) {
      const x = px(p.x);
      const y = py(p.y);
      if (p.lit) {
        const glow = g.createRadialGradient(x, y, 4, x, y, 44);
        glow.addColorStop(0, 'rgba(250,204,21,0.75)');
        glow.addColorStop(1, 'rgba(250,204,21,0)');
        g.fillStyle = glow;
        g.fillRect(x - 44, y - 44, 88, 88);
      }
      if (p.now) {
        g.strokeStyle = 'rgba(251,146,60,0.7)';
        g.lineWidth = 4;
        g.beginPath();
        g.arc(x, y, 28, 0, Math.PI * 2);
        g.stroke();
      }
      g.fillStyle = p.lit ? '#facc15' : p.now ? '#fb923c' : '#334155';
      g.beginPath();
      g.arc(x, y, 20, 0, Math.PI * 2);
      g.fill();
      g.font = '22px sans-serif';
      g.fillStyle = '#111';
      g.fillText(p.lit || p.now ? p.icon : '🔒', x, y + 1);
      g.font = 'bold 17px sans-serif';
      g.fillStyle = p.lit ? '#fde68a' : p.now ? '#fed7aa' : '#64748b';
      g.fillText(p.name, x, y + 36);
    }
    // titolo e colonna destra
    g.textAlign = 'left';
    g.fillStyle = '#facc15';
    g.font = 'bold 34px serif';
    g.fillText('PLANCIA DELL’IMPERO', 24, 34);
    const rx = 748;
    g.fillStyle = 'rgba(250,204,21,0.08)';
    g.fillRect(rx - 8, 64, PW - rx - 16, 420);
    g.strokeStyle = 'rgba(250,204,21,0.4)';
    g.strokeRect(rx - 8, 64, PW - rx - 16, 420);
    g.fillStyle = '#fde68a';
    g.font = 'bold 24px sans-serif';
    g.fillText(`👔 Influenza: ${s ? s.influence : 0}`, rx + 6, 98);
    g.fillText(`🏛️ Acquisti: ${s ? s.owned.length : 0}/${PLANCIA_PLACES.length}`, rx + 6, 136);
    const cur = s?.current;
    g.font = '19px sans-serif';
    g.fillStyle = '#e2e8f0';
    if (cur && !cur.done) {
      g.fillText(`In corso: ${cur.acq.icon} ${cur.acq.name}`, rx + 6, 182);
      g.fillText(`Cap.${cur.chapter.num}/${cur.total} · ${cur.chapter.name}`, rx + 6, 210);
      let y = 250;
      for (const r of cur.reqs) {
        g.fillStyle = r.done ? '#86efac' : '#cbd5e1';
        const text = `${r.done ? '✅' : '⬜'} ${r.progress}`;
        g.fillText(text, rx + 6, y);
        y += 30;
      }
    } else if (cur?.done) {
      g.fillStyle = '#86efac';
      g.fillText(`${cur.acq.icon} ${cur.acq.owned || `${cur.acq.name} è tuo`}!`, rx + 6, 182);
      g.fillStyle = '#cbd5e1';
      g.fillText('Il prossimo acquisto', rx + 6, 222);
      g.fillText('arriva col grado dopo.', rx + 6, 248);
    } else {
      g.fillStyle = '#cbd5e1';
      g.fillText('Nessun acquisto', rx + 6, 182);
      g.fillText('a questo grado.', rx + 6, 208);
    }
    for (const b of s?.branches || []) {
      g.fillStyle = '#fde68a';
      g.fillText(`${b.icon} ${b.name} Lv.${b.level}/${b.max}`, rx + 6, 430);
      g.fillStyle = 'rgba(250,204,21,0.25)';
      g.fillRect(rx + 6, 446, 230, 12);
      g.fillStyle = '#facc15';
      g.fillRect(rx + 6, 446, (230 * b.level) / b.max, 12);
    }
    texture.needsUpdate = true;
  };
  draw();

  const handle = {
    up,
    lower,
    plancia,
    /** Da World.syncCapo a ogni stateChange: visibilità, trofei, Plancia. */
    sync(gs) {
      const st = gs?.getEmpireStatus?.() || null;
      open = Boolean(st);
      up.visible = open;
      lower.visible = open;
      status = st;
      const now = st?.places?.find((p) => p.now);
      ring.visible = Boolean(now);
      if (now) placeOnPlancia(now);
      for (const [id, t] of Object.entries(trophies)) t.visible = Boolean(st?.owned?.includes(id));
      emptyPeds.forEach((p) => (p.visible = open));
      const key = st ? JSON.stringify([st.influence, st.owned, st.current?.chapter?.num, st.current?.done, st.current?.reqs?.map((r) => r.progress), st.branches.map((b) => b.level)]) : '';
      if (key !== lastKey) {
        lastKey = key;
        draw();
      }
    },
    /** Battito del punto in corso (anello 3D): solo col giocatore nell'Attico. */
    update(dt, playerPos) {
      if (!ring.visible || !playerPos || playerPos.y < ATTIC.floorY - 1) return;
      ringT += dt;
      const k = 0.5 + 0.5 * Math.sin(ringT * 2.6);
      ring.scale.setScalar(1 + 0.45 * k);
      ringMat.opacity = 0.95 - 0.6 * k;
    },
  };
  up.visible = false;
  lower.visible = false;
  return handle;
}
