import * as THREE from 'three';
import { buildEmpireAttic } from './EmpireAttic.js';
import { buildDuduHouse } from './DuduHouse.js';
import { buildSpaHQ } from './SpaHQ.js';
import { buildLunarBase } from './LunarBase.js';
import { SLEEVE_TALK } from '../LifeCatalog.js';

/** Piano di sopra degli uffici (v5.59.0): quota del pavimento e posto dell'ascensore. */
export const UPSTAIRS = { floorY: 4.55, elevatorZ: -8.3, downX: 39.2, upX: 38.9 };

// === LA VITA AL MAFFUCCI (v5.58.0) ===
// Arredo e movimento della zona del Maffucci: cortile (furgone, carrelli, cisterne, lampioni,
// bandiere, distributore), dentro la serra (capriate, irrigazione, cesti appesi, ventilatori),
// uffici (finestre, plafoniere, impiegati, angolo caffè, Ufficio del Capo vero) e la Sala del
// Consiglio (schermo, lampade, bicchieri). Niente luci nuove: solo emissivi. Coordinate locali
// della zona (MaffucciZone.group), collider con zone._col.

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, flatShading: true, ...extra });
const glow = (color, intensity = 0.8) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 0.5 });

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Scatola appoggiata a terra (o a quota y) in coordinate locali. */
function block(parent, w, h, d, x, y, z, m) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y + h / 2, z);
  parent.add(b);
  return b;
}

/** Carrello da vivaio a 4 ripiani pieno di vasi fioriti. */
function buildPlantTrolley(seed = 0) {
  const g = new THREE.Group();
  const metal = mat(0x9ca3af, { metalness: 0.5, roughness: 0.4 });
  const potM = mat(0x111827);
  const leafM = mat(0x2f7d32);
  const flowers = [0xef4444, 0xf472b6, 0xfacc15, 0xffffff, 0xa855f7].map((c) => mat(c, { roughness: 0.6 }));
  for (const [x, z] of [[-0.3, -0.62], [0.3, -0.62], [-0.3, 0.62], [0.3, 0.62]]) {
    block(g, 0.04, 1.9, 0.04, x, 0.1, z, metal);
  }
  const base = block(g, 0.7, 0.06, 1.35, 0, 0.12, 0, metal);
  base.userData.isBase = true;
  for (const [x, z] of [[-0.28, -0.55], [0.28, -0.55], [-0.28, 0.55], [0.28, 0.55]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 8), potM);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, 0.06, z);
    g.add(w);
  }
  let k = seed;
  for (const y of [0.18, 0.62, 1.06, 1.5]) {
    if (y > 0.2) block(g, 0.66, 0.03, 1.3, 0, y, 0, metal);
    for (const z of [-0.45, -0.15, 0.15, 0.45]) {
      for (const x of [-0.16, 0.16]) {
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.13, 6), potM);
        pot.position.set(x, y + 0.1, z);
        g.add(pot);
        const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 0), leafM);
        leaf.position.set(x, y + 0.24, z);
        g.add(leaf);
        const fl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 0), flowers[k % flowers.length]);
        fl.position.set(x, y + 0.33, z);
        g.add(fl);
        k += 1;
      }
    }
  }
  return g;
}

/** Pianta in vaso da interni. */
function buildPottedPlant(size = 1) {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * size, 0.22 * size, 0.5 * size, 8), mat(0xe7e5e4));
  pot.position.y = 0.25 * size;
  g.add(pot);
  const leafM = mat(0x2f7d32);
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3 * size, 0), leafM);
    leaf.position.set(Math.cos(a) * 0.18 * size, (0.75 + (i % 2) * 0.3) * size, Math.sin(a) * 0.18 * size);
    g.add(leaf);
  }
  const top = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32 * size, 0), mat(0x3f8f3a));
  top.position.y = 1.25 * size;
  g.add(top);
  return g;
}

/** Sedia semplice: lo schienale sta a -z. */
function buildChair(color = 0x1f2937) {
  const g = new THREE.Group();
  const m = mat(color);
  block(g, 0.5, 0.07, 0.5, 0, 0.45, 0, m);
  block(g, 0.5, 0.55, 0.06, 0, 0.52, -0.22, m);
  for (const [x, z] of [[-0.21, -0.21], [0.21, -0.21], [-0.21, 0.21], [0.21, 0.21]]) block(g, 0.04, 0.45, 0.04, x, 0, z, mat(0x6b7280));
  return g;
}

export function buildMaffucciLife(zone, { buildPerson, friggitoraTemplate = null }) {
  const root = new THREE.Group();
  root.name = 'MaffucciLife';
  zone.group.add(root);
  const anim = { flags: [], fans: [], walkers: [], birds: [], typists: [], blinks: [], clock: null, steam: [], bubble: null };
  const col = (...a) => zone._col(...a);

  // ===================== SERRA: struttura =====================
  const H = 5.5;
  const frameM = mat(0xe5e7eb, { metalness: 0.4, roughness: 0.4, emissive: 0x4b5563, emissiveIntensity: 0.35 });
  const glassM = new THREE.MeshStandardMaterial({ color: 0xd6f5ff, transparent: true, opacity: 0.22, roughness: 0.1, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false });
  // Timpani di vetro davanti e dietro (prima il triangolo sotto il tetto era aperto)
  const gable = new THREE.Shape([new THREE.Vector2(-22, 0), new THREE.Vector2(22, 0), new THREE.Vector2(0, 3.2)]);
  for (const z of [8, -24]) {
    const m = new THREE.Mesh(new THREE.ShapeGeometry(gable), glassM);
    m.position.set(0, H, z);
    root.add(m);
  }
  // Capriate: catena orizzontale e puntoni sotto il tetto a ogni campata
  const slopeLen = Math.hypot(22, 3.2);
  const slopeAng = Math.atan2(3.2, 22);
  for (let z = -24; z <= 8; z += 4) {
    block(root, 44, 0.1, 0.1, 0, H - 0.05, z, frameM);
    for (const side of [-1, 1]) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.1, 0.1), frameM);
      r.position.set(side * 11, H + 1.6, z);
      r.rotation.z = side * -slopeAng;
      root.add(r);
    }
    // Montante centrale
    block(root, 0.08, 3.2, 0.08, 0, H, z, frameM);
  }
  // Arcarecci lungo le falde
  for (let x = 4; x <= 20; x += 4) {
    for (const side of [-1, 1]) {
      block(root, 0.08, 0.08, 32, side * x, H + 3.2 * (1 - x / 22) + 0.02, -8, frameM);
    }
  }

  // ===================== SERRA: dentro =====================
  const pipeM = mat(0x6b7280, { metalness: 0.5, roughness: 0.4 });
  const nozzleM = mat(0x16a34a);
  // Irrigazione sopra ogni bancale, con gli ugelli
  for (const bx of [-16, -8.5, 8.5, 16]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 22, 6), pipeM);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(bx, 2.8, -9);
    root.add(pipe);
    for (let z = -19; z <= 1; z += 2.5) {
      block(root, 0.08, 0.14, 0.08, bx, 2.62, z, nozzleM);
    }
    // Calate dalla catena
    for (const z of [-20, -12, -4, 0]) block(root, 0.02, H - 0.1 - 2.8, 0.02, bx, 2.8, z, pipeM);
  }
  // Cesti appesi nel corridoio centrale (lontani dal tavolo dell'invasatura)
  const basketM = mat(0x7c4a1e);
  const trailM = mat(0x3f8f3a);
  const petal = [0xf472b6, 0xa855f7, 0xef4444, 0xffffff].map((c) => mat(c, { roughness: 0.6 }));
  let pk = 0;
  for (const z of [4, 0, -4, -12, -16]) {
    for (const x of [-3.5, 3.5]) {
      block(root, 0.015, H - 3.3, 0.015, x, 3.3, z, pipeM);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 5, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), basketM);
      b.position.set(x, 3.3, z);
      root.add(b);
      const t = new THREE.Mesh(new THREE.IcosahedronGeometry(0.36, 0), trailM);
      t.position.set(x, 3.15, z);
      t.scale.y = 1.3;
      root.add(t);
      for (let i = 0; i < 4; i += 1) {
        const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.09, 0), petal[pk++ % petal.length]);
        const a = (i / 4) * Math.PI * 2;
        f.position.set(x + Math.cos(a) * 0.3, 3.05 - (i % 2) * 0.25, z + Math.sin(a) * 0.3);
        root.add(f);
      }
    }
  }
  // Ventilatori sul vetro di fondo
  for (const fx of [-10, 10]) {
    const fan = new THREE.Group();
    fan.position.set(fx, 4.1, -23.7);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.06, 6, 20), mat(0x374151));
    fan.add(ring);
    const hub = new THREE.Group();
    for (let i = 0; i < 3; i += 1) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.68, 0.03), mat(0x9ca3af, { metalness: 0.4 }));
      blade.position.y = 0.34;
      const p = new THREE.Group();
      p.rotation.z = (i / 3) * Math.PI * 2;
      p.add(blade);
      hub.add(p);
    }
    hub.add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.1, 8).rotateX(Math.PI / 2), mat(0x111827)));
    fan.add(hub);
    root.add(fan);
    anim.fans.push(hub);
  }
  // Carrelli fioriti nel corridoio centrale, sacchi di terriccio, carriola
  for (const [x, z, ry, s] of [[5.2, 3.6, 0, 1], [5.2, -13.6, 0, 5], [-5.4, -2.5, 0, 9]]) {
    const t = buildPlantTrolley(s);
    t.position.set(x, 0, z);
    t.rotation.y = ry;
    root.add(t);
    col(x - 0.4, x + 0.4, z - 0.72, z + 0.72);
  }
  const sackM = mat(0x3f3f46);
  const sackLabel = mat(0x16a34a);
  for (let i = 0; i < 7; i += 1) {
    const row = i < 4 ? 0 : 1;
    const sx = 5.4 + (row ? (i - 4) * 0.55 + 0.27 : i * 0.55);
    const s = block(root, 0.5, 0.22, 0.8, sx, 0.04 + row * 0.22, -22.9, sackM);
    s.rotation.y = (i % 3) * 0.06;
    block(root, 0.3, 0.005, 0.3, sx, 0.26 + row * 0.22, -22.9, sackLabel);
  }
  block(root, 2.3, 0.04, 1.0, 6.2, 0, -22.9, mat(0xa16207));
  col(5.0, 7.4, -23.5, -22.3);
  const barrow = new THREE.Group();
  barrow.position.set(-5.2, 0, -14.5);
  barrow.rotation.y = 0.4;
  const tub = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.3, 0.35, 8, 1, true), mat(0x15803d, { side: THREE.DoubleSide }));
  tub.scale.z = 1.5;
  tub.position.y = 0.62;
  barrow.add(tub);
  const dirt = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.05, 8), mat(0x3f2a1d));
  dirt.scale.z = 1.5;
  dirt.position.y = 0.74;
  barrow.add(dirt);
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.08, 10), mat(0x111827));
  wheel.rotation.z = Math.PI / 2;
  wheel.position.set(0, 0.2, 0.75);
  barrow.add(wheel);
  for (const x of [-0.25, 0.25]) block(barrow, 0.05, 0.05, 1.3, x, 0.42, -0.2, mat(0x6b7280));
  root.add(barrow);
  col(-5.75, -4.65, -15.3, -13.7);

  // ===================== CORTILE =====================
  // Furgone delle consegne, portellone verso la serra
  const van = new THREE.Group();
  van.position.set(-14, 0, 15.2);
  const vanM = mat(0xf8fafc, { roughness: 0.5 });
  block(van, 2.0, 1.9, 3.4, 0, 0.45, 0.4, vanM);
  block(van, 2.0, 1.2, 1.3, 0, 0.45, 2.75, vanM);
  const windM = mat(0x1e3a5f, { roughness: 0.2, metalness: 0.3 });
  const ws = block(van, 1.84, 0.62, 0.05, 0, 1.3, 3.25, windM);
  ws.rotation.x = -0.5;
  for (const x of [-1.01, 1.01]) block(van, 0.03, 0.55, 0.8, x, 1.2, 2.7, windM);
  const vanTex = canvasTex(512, 160, (c, w, h) => {
    c.fillStyle = '#f8fafc';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#16a34a';
    c.fillRect(0, h - 26, w, 26);
    c.font = 'bold 64px sans-serif';
    c.fillStyle = '#166534';
    c.textAlign = 'center';
    c.fillText('🌱 MAFFUCCI', w / 2, 76);
    c.font = 'bold 30px sans-serif';
    c.fillStyle = '#374151';
    c.fillText('PIANTE · FIORI · CONSEGNE', w / 2, 116);
  });
  for (const x of [-1.011, 1.011]) {
    const side = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.0), new THREE.MeshStandardMaterial({ map: vanTex, roughness: 0.6 }));
    side.position.set(x, 1.3, 0.4);
    side.rotation.y = x > 0 ? Math.PI / 2 : -Math.PI / 2;
    van.add(side);
  }
  // Portelloni aperti
  for (const s of [-1, 1]) {
    const hinge = new THREE.Group();
    hinge.position.set(s * 1.0, 0.5, -1.3);
    hinge.rotation.y = -s * 2.0;
    block(hinge, 1.0, 1.8, 0.05, -s * 0.5, 0, 0, vanM);
    van.add(hinge);
  }
  const inside = block(van, 1.85, 0.02, 3.2, 0, 0.47, 0.4, mat(0x4b5563));
  inside.userData.floor = true;
  const vanTrolley = buildPlantTrolley(3);
  vanTrolley.position.set(0, 0.47, 0.1);
  van.add(vanTrolley);
  for (const [x, z] of [[-0.85, 2.6], [0.85, 2.6], [-0.85, -0.7], [0.85, -0.7]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 12), mat(0x111827));
    w.rotation.z = Math.PI / 2;
    w.position.set(x, 0.36, z);
    van.add(w);
  }
  block(van, 0.5, 0.12, 0.04, -0.6, 0.75, 3.41, glow(0xfef3c7, 0.5));
  block(van, 0.5, 0.12, 0.04, 0.6, 0.75, 3.41, glow(0xfef3c7, 0.5));
  root.add(van);
  col(-15.05, -12.95, 13.8, 18.7);
  // Carrelli in attesa di essere caricati
  for (const [x, z, s] of [[-16.7, 11.4, 2], [-17.6, 11.4, 6], [-12.2, 12.2, 8]]) {
    const t = buildPlantTrolley(s);
    t.position.set(x, 0, z);
    root.add(t);
    col(x - 0.4, x + 0.4, z - 0.72, z + 0.72);
  }
  // Bancali di terriccio e vasi impilati
  const palM = mat(0xa16207);
  for (const [x, z, n] of [[17, 12, 4], [19.4, 12, 3], [17, 14.4, 2]]) {
    block(root, 1.2, 0.15, 1.0, x, 0, z, palM);
    for (let i = 0; i < n; i += 1) {
      block(root, 1.1, 0.2, 0.9, x, 0.15 + i * 0.2, z, i % 2 ? mat(0x52525b) : sackM);
    }
    col(x - 0.62, x + 0.62, z - 0.52, z + 0.52);
  }
  const stackM = mat(0xb45309);
  for (let i = 0; i < 6; i += 1) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.26, 7), stackM);
    s.position.set(21.2, 0.13 + i * 0.12, 12.6);
    root.add(s);
    const s2 = s.clone();
    s2.position.set(21.7, 0.13 + Math.min(i, 3) * 0.12, 12.1);
    root.add(s2);
  }
  col(20.9, 22.0, 11.8, 12.9);
  // Cisterne dell'acqua piovana fuori dal vetro Ovest
  const ibcM = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, transparent: true, opacity: 0.85, roughness: 0.4 });
  const cageM = mat(0x9ca3af, { metalness: 0.6 });
  for (const z of [-3, -5.4]) {
    block(root, 1.1, 0.15, 1.1, -24, 0, z, palM);
    block(root, 1.0, 1.0, 1.0, -24, 0.15, z, ibcM);
    const water = block(root, 0.96, 0.6, 0.96, -24, 0.17, z, mat(0x7dd3fc, { roughness: 0.2 }));
    water.material.transparent = true;
    water.material.opacity = 0.5;
    for (const y of [0.15, 0.65, 1.15]) block(root, 1.06, 0.03, 1.06, -24, y, z, cageM);
    for (const [dx, dz] of [[-0.52, -0.52], [0.52, -0.52], [-0.52, 0.52], [0.52, 0.52]]) block(root, 0.03, 1.0, 0.03, -24 + dx, 0.15, z + dz, cageM);
  }
  col(-24.6, -23.4, -6.0, -2.4);
  // Lampioni (testa luminosa, nessuna luce vera)
  const poleM = mat(0x374151, { metalness: 0.5 });
  for (const [x, z] of [[-10, 21], [14.5, 21], [24, 9], [13.5, 10.2], [-20.6, 10.4]]) {
    block(root, 0.12, 4.2, 0.12, x, 0, z, poleM);
    block(root, 0.9, 0.08, 0.1, x + 0.4, 4.2, z, poleM);
    block(root, 0.5, 0.12, 0.3, x + 0.8, 4.08, z, glow(0xfff7d6, 0.9));
    col(x - 0.12, x + 0.12, z - 0.12, z + 0.12);
  }
  // Bandiere davanti agli uffici, mosse dal vento
  const flagTex = [
    canvasTex(96, 64, (c, w, h) => {
      ['#16a34a', '#f8fafc', '#dc2626'].forEach((col2, i) => { c.fillStyle = col2; c.fillRect((i * w) / 3, 0, w / 3 + 1, h); });
    }),
    canvasTex(96, 64, (c, w, h) => {
      c.fillStyle = '#166534';
      c.fillRect(0, 0, w, h);
      c.font = '38px sans-serif';
      c.textAlign = 'center';
      c.fillText('🌱', w / 2, 46);
    }),
  ];
  [[25.6, -4.2], [25.6, -6.4]].forEach(([x, z], i) => {
    block(root, 0.07, 6, 0.07, x, 0, z, mat(0xe5e7eb, { metalness: 0.6 }));
    const geo = new THREE.PlaneGeometry(1.5, 1.0, 8, 1);
    geo.translate(0.75, 0, 0);
    const flag = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: flagTex[i], side: THREE.DoubleSide, roughness: 0.8 }));
    flag.position.set(x, 5.4, z);
    flag.rotation.y = Math.PI * 0.6;
    flag.userData.base = Float32Array.from(geo.attributes.position.array);
    root.add(flag);
    anim.flags.push(flag);
    col(x - 0.1, x + 0.1, z - 0.1, z + 0.1);
  });
  // Rastrelliera con due bici
  block(root, 0.05, 0.05, 2.4, 26.2, 0.6, -11.5, poleM);
  for (const [z, c] of [[-12.2, 0xdc2626], [-10.9, 0x2563eb]]) {
    const bike = new THREE.Group();
    bike.position.set(26.2, 0, z);
    const fm = mat(c, { metalness: 0.4 });
    for (const x of [-0.5, 0.5]) {
      const w = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.03, 5, 14), mat(0x111827));
      w.position.set(x, 0.34, 0);
      bike.add(w);
    }
    block(bike, 1.0, 0.05, 0.05, 0, 0.55, 0, fm);
    block(bike, 0.05, 0.4, 0.05, -0.15, 0.55, 0, fm);
    block(bike, 0.25, 0.05, 0.12, -0.15, 0.95, 0, mat(0x111827));
    block(bike, 0.05, 0.05, 0.45, 0.45, 0.95, 0, mat(0x111827));
    bike.rotation.y = Math.PI / 2;
    root.add(bike);
  }
  col(25.8, 26.6, -12.8, -10.2);

  // ===================== UFFICI: fuori =====================
  const winM = glow(0xbfe3f5, 0.45);
  const winFrameM = mat(0x166534);
  const windowAt = (x, z, rotY) => {
    const g = new THREE.Group();
    g.position.set(x, 2.0, z);
    g.rotation.y = rotY;
    for (const off of [0.18, -0.18]) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.15, 0.03), winM);
      w.position.z = off;
      g.add(w);
      const f = new THREE.Mesh(new THREE.BoxGeometry(1.76, 1.3, 0.02), winFrameM);
      f.position.z = off * 0.94;
      g.add(f);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.15, 0.035), winFrameM);
      bar.position.z = off * 1.02;
      g.add(bar);
    }
    root.add(g);
  };
  for (const x of [37, 43.5, 54.5]) windowAt(x, -24, 0);
  for (const x of [34, 44, 53]) windowAt(x, 8, 0);
  for (const z of [-19, 3]) windowAt(58, z, Math.PI / 2);
  for (const z of [-16, -9]) windowAt(30, z, Math.PI / 2);
  // Pensilina sopra l'ingresso
  block(root, 1.6, 0.12, 5.4, 29.15, 3.05, 0, mat(0x166534));
  for (const z of [-2.55, 2.55]) {
    block(root, 0.08, 3.05, 0.08, 28.45, 0, z, poleM);
    col(28.35, 28.55, z - 0.1, z + 0.1);
  }
  // Zerbino
  block(root, 1.1, 0.02, 2.4, 29.2, 0.03, 0, mat(0x44403c));
  // Distributore di bibite (pannello acceso) e panchina
  const vend = new THREE.Group();
  vend.position.set(29.35, 0, 4.8);
  block(vend, 0.8, 1.9, 1.0, 0, 0, 0, mat(0xb91c1c, { roughness: 0.5 }));
  const vendTex = canvasTex(128, 192, (c, w, h) => {
    c.fillStyle = '#0f172a';
    c.fillRect(0, 0, w, h);
    const cols = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7', '#f8fafc'];
    for (let r = 0; r < 5; r += 1) for (let k = 0; k < 4; k += 1) {
      c.fillStyle = cols[(r * 4 + k) % cols.length];
      c.fillRect(10 + k * 28, 12 + r * 34, 18, 26);
    }
  });
  const vendFront = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 1.1), new THREE.MeshStandardMaterial({ map: vendTex, emissive: 0xffffff, emissiveMap: vendTex, emissiveIntensity: 0.6 }));
  vendFront.position.set(-0.41, 1.25, -0.08);
  vendFront.rotation.y = -Math.PI / 2;
  vend.add(vendFront);
  block(vend, 0.02, 0.3, 0.2, -0.41, 0.95, 0.32, glow(0x22c55e, 0.8));
  root.add(vend);
  col(28.9, 29.85, 4.25, 5.35);
  const bench = new THREE.Group();
  bench.position.set(29.2, 0, -5.4);
  const woodM = mat(0x92400e);
  block(bench, 0.5, 0.06, 2.0, 0, 0.45, 0, woodM);
  block(bench, 0.06, 0.45, 2.0, 0.24, 0.55, 0, woodM);
  for (const z of [-0.85, 0.85]) block(bench, 0.45, 0.45, 0.06, 0, 0, z, poleM);
  root.add(bench);
  col(28.9, 29.5, -6.45, -4.35);
  // Fioriera lungo il muro Ovest
  block(root, 0.7, 0.55, 11, 29.4, 0, -15.5, mat(0x78716c));
  for (let z = -20.5; z <= -10.5; z += 1.1) {
    const sh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38, 0), mat(z % 2.2 < 1.1 ? 0x2f7d32 : 0x3f8f3a));
    sh.position.set(29.4, 0.8, z);
    root.add(sh);
    if (Math.round(z * 10) % 3 === 0) {
      const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 0), mat(0xf472b6));
      f.position.set(29.2, 1.1, z + 0.2);
      root.add(f);
    }
  }
  col(29.05, 29.75, -21, -10);

  // ===================== UFFICI: dentro =====================
  // Plafoniere (sotto il soffitto, che ora sta a 4,17)
  const lampM = glow(0xfffbeb, 0.9);
  for (const x of [33, 37, 43.5, 49, 54.5]) {
    for (const z of [-20, -14, -8, -2, 4]) {
      if (x > 40 && z === -8) continue; // sopra il tavolo vanno le lampade a sospensione
      block(root, 1.2, 0.04, 0.6, x, 4.12, z, lampM);
    }
  }
  // Sala d'attesa: sedie, tavolino con le riviste
  for (const x of [32.2, 33.0, 33.8]) {
    const ch = buildChair(0x166534);
    ch.position.set(x, 0, 7.45);
    ch.rotation.y = Math.PI;
    root.add(ch);
  }
  block(root, 0.8, 0.45, 0.5, 35.0, 0, 7.45, mat(0x78350f));
  for (const [dx, c] of [[-0.18, 0xdc2626], [0.15, 0x2563eb]]) {
    const mag = block(root, 0.25, 0.02, 0.32, 35.0 + dx, 0.45, 7.45, mat(c));
    mag.rotation.y = dx;
  }
  col(31.8, 35.45, 7.1, 7.85);
  // Angolo caffè: boccione dell'acqua e macchinetta
  const cooler = new THREE.Group();
  cooler.position.set(39.45, 0, 6.95);
  block(cooler, 0.4, 1.0, 0.4, 0, 0, 0, mat(0xf1f5f9));
  const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.48, 10), new THREE.MeshStandardMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.6, roughness: 0.1 }));
  bottle.position.y = 1.24;
  cooler.add(bottle);
  root.add(cooler);
  const coffee = new THREE.Group();
  coffee.position.set(39.4, 0, 5.75);
  block(coffee, 0.55, 1.75, 0.7, 0, 0, 0, mat(0x1f2937, { roughness: 0.4 }));
  const coffeeTex = canvasTex(128, 160, (c, w, h) => {
    c.fillStyle = '#78350f';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#fef3c7';
    c.font = 'bold 22px sans-serif';
    c.textAlign = 'center';
    c.fillText('CAFFÈ', w / 2, 34);
    c.font = '54px sans-serif';
    c.fillText('☕', w / 2, 104);
    c.font = 'bold 18px sans-serif';
    c.fillText('0,50 €', w / 2, 146);
  });
  const coffeeFront = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.62), new THREE.MeshStandardMaterial({ map: coffeeTex, emissive: 0xffffff, emissiveMap: coffeeTex, emissiveIntensity: 0.5 }));
  coffeeFront.position.set(-0.28, 1.25, 0);
  coffeeFront.rotation.y = -Math.PI / 2;
  coffee.add(coffeeFront);
  block(coffee, 0.02, 0.06, 0.06, -0.28, 0.86, 0.2, glow(0x22c55e, 1));
  root.add(coffee);
  col(39.1, 39.75, 5.35, 7.2);
  // Bacheca sul muro Ovest
  const boardTex = canvasTex(256, 160, (c, w, h) => {
    c.fillStyle = '#b45309';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#d6a76a';
    c.fillRect(8, 8, w - 16, h - 16);
    const notes = [['#fef08a', 'TURNI'], ['#bbf7d0', 'FERIE'], ['#fbcfe8', 'MENSA'], ['#bfdbfe', 'SERRA 3'], ['#fef08a', 'RIUNIONE']];
    notes.forEach(([cl, t], i) => {
      c.save();
      c.translate(30 + (i % 3) * 78, 26 + Math.floor(i / 3) * 66);
      c.rotate((i % 2 ? 1 : -1) * 0.06);
      c.fillStyle = cl;
      c.fillRect(0, 0, 62, 52);
      c.fillStyle = '#dc2626';
      c.beginPath();
      c.arc(31, 6, 4, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#1f2937';
      c.font = 'bold 11px sans-serif';
      c.fillText(t, 6, 30);
      c.restore();
    });
  });
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.0, 1.6), new THREE.MeshStandardMaterial({ map: boardTex }));
  board.position.set(30.19, 1.8, 4.3);
  root.add(board);
  // Orologio sopra la reception (segna l'ora del gioco)
  const clock = new THREE.Group();
  clock.position.set(39.85, 3.1, -4.8);
  clock.rotation.y = -Math.PI / 2;
  const face = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 20).rotateX(Math.PI / 2), mat(0xf8fafc, { emissive: 0xffffff, emissiveIntensity: 0.2 }));
  face.position.z = 0.03;
  clock.add(face);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.03, 6, 20), mat(0x111827));
  rim.position.z = 0.05;
  clock.add(rim);
  const hand = (len, w) => {
    const p = new THREE.Group();
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.01), mat(0x111827));
    m.position.y = len / 2;
    p.add(m);
    p.position.z = 0.065;
    clock.add(p);
    return p;
  };
  anim.clock = { hour: hand(0.18, 0.04), minute: hand(0.27, 0.025) };
  root.add(clock);
  // Scrivanie degli impiegati
  for (const z of [-11.3, -14.8]) {
    block(root, 0.8, 0.06, 1.6, 33.2, 0.72, z, mat(0xd6b88a));
    for (const [dx, dz] of [[-0.35, -0.72], [0.35, -0.72], [-0.35, 0.72], [0.35, 0.72]]) block(root, 0.05, 0.72, 0.05, 33.2 + dx, 0, z + dz, mat(0x6b7280));
    const monTex = canvasTex(128, 80, (c, w, h) => {
      c.fillStyle = '#e2e8f0';
      c.fillRect(0, 0, w, h);
      c.fillStyle = '#217346';
      c.fillRect(0, 0, w, 12);
      c.strokeStyle = '#94a3b8';
      for (let y = 18; y < h; y += 8) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
      for (let x = 20; x < w; x += 22) { c.beginPath(); c.moveTo(x, 12); c.lineTo(x, h); c.stroke(); }
    });
    const mon = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.38, 0.6), new THREE.MeshStandardMaterial({ color: 0x111827 }));
    mon.position.set(33.0, 1.0, z);
    root.add(mon);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.34), new THREE.MeshStandardMaterial({ map: monTex, emissive: 0xffffff, emissiveMap: monTex, emissiveIntensity: 0.7 }));
    scr.position.set(33.03, 1.0, z);
    scr.rotation.y = Math.PI / 2;
    root.add(scr);
    block(root, 0.18, 0.02, 0.45, 33.4, 0.78, z, mat(0x374151));
    const clerk = buildPerson({ shirt: z < -12 ? 0x0ea5e9 : 0xf8fafc, pants: 0x1f2937, hair: z < -12 ? 0x111827 : 0xa16207, longHair: z > -12, seated: true });
    clerk.position.set(34.05, 0, z);
    clerk.rotation.y = -Math.PI / 2;
    root.add(clerk);
    anim.typists.push(clerk);
    col(32.75, 34.4, z - 0.85, z + 0.85);
  }
  // Schedari e stampante
  for (let i = 0; i < 3; i += 1) {
    const cab = block(root, 0.5, 1.3, 0.6, 30.45, 0, -12.3 - i * 0.62, mat(0x9ca3af, { metalness: 0.4 }));
    for (let d = 0; d < 3; d += 1) block(root, 0.02, 0.05, 0.2, 30.71, 0.3 + d * 0.4, cab.position.z, mat(0x374151));
  }
  col(30.15, 30.75, -13.9, -11.95);
  block(root, 0.6, 0.75, 0.7, 39.45, 0, -12, mat(0x78350f));
  block(root, 0.55, 0.35, 0.6, 39.45, 0.75, -12, mat(0xe5e7eb));
  const led = block(root, 0.02, 0.04, 0.04, 39.16, 1.0, -11.8, glow(0x22c55e, 1));
  anim.blinks.push(led);
  col(39.1, 39.8, -12.4, -11.6);
  // Ufficio del Capo: vetrata, tappeto, libreria, pianta, targa sulla scrivania
  const partM = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.3, roughness: 0.1, depthWrite: false });
  block(root, 3.6, 2.4, 0.05, 32.0, 0, -18.2, partM);
  for (const x of [30.25, 31.4, 32.6, 33.8]) block(root, 0.06, 2.4, 0.08, x, 0, -18.2, mat(0x374151));
  block(root, 3.6, 0.06, 0.08, 32.0, 2.4, -18.2, mat(0x374151));
  col(30.15, 33.85, -18.3, -18.1);
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 4.6), mat(0x7f1d1d, { roughness: 1 }));
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(32.6, 0.04, -21.1);
  root.add(rug);
  const shelf = new THREE.Group();
  shelf.position.set(36.0, 0, -23.62);
  block(shelf, 2.0, 2.2, 0.4, 0, 0, 0, mat(0x5b3714));
  const bookCols = [0x991b1b, 0x1e3a8a, 0x166534, 0xa16207, 0x581c87, 0x0f766e];
  for (let r = 0; r < 4; r += 1) {
    let x = -0.88;
    let k = r * 3;
    while (x < 0.8) {
      const w = 0.08 + ((k * 37) % 5) * 0.015;
      block(shelf, w, 0.36 + ((k * 13) % 3) * 0.04, 0.28, x + w / 2, 0.12 + r * 0.52, 0.08, mat(bookCols[k % bookCols.length]));
      x += w + 0.01;
      k += 1;
    }
  }
  root.add(shelf);
  col(34.95, 37.05, -23.9, -23.35);
  const capoPlant = buildPottedPlant(1);
  capoPlant.position.set(30.75, 0, -23.35);
  root.add(capoPlant);
  col(30.4, 31.1, -23.7, -23.0);
  const plateTex = canvasTex(256, 64, (c, w, h) => {
    c.fillStyle = '#78350f';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#fbbf24';
    c.font = 'bold 34px serif';
    c.textAlign = 'center';
    c.fillText('IL CAPO', w / 2, 44);
  });
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.06), new THREE.MeshStandardMaterial({ map: plateTex }));
  plate.position.set(32.15, 0.86, -21.25);
  root.add(plate);
  block(root, 0.3, 0.06, 0.22, 33.0, 0.8, -21.5, mat(0xf8fafc));
  block(root, 0.3, 0.04, 0.22, 33.02, 0.86, -21.48, mat(0xf1f5f9));

  // ===================== SALA DEL CONSIGLIO =====================
  // Il quadro: le Apuane sopra le serre (prima era un rettangolo verde)
  const paintTex = canvasTex(360, 160, (c, w, h) => {
    const sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#7dd3fc');
    sky.addColorStop(1, '#fde68a');
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#64748b';
    c.beginPath();
    c.moveTo(0, 100);
    [[40, 50], [90, 80], [140, 30], [200, 75], [250, 40], [310, 70], [360, 45], [360, 110], [0, 110]].forEach(([x, y]) => c.lineTo(x, y));
    c.fill();
    c.fillStyle = '#f8fafc';
    [[140, 30], [250, 40], [40, 50]].forEach(([x, y]) => { c.beginPath(); c.moveTo(x - 14, y + 12); c.lineTo(x, y); c.lineTo(x + 14, y + 12); c.fill(); });
    c.fillStyle = '#4d7c0f';
    c.fillRect(0, 105, w, h);
    c.fillStyle = '#e0f2fe';
    for (let i = 0; i < 5; i += 1) c.fillRect(20 + i * 68, 118, 52, 22);
    c.fillStyle = '#f472b6';
    for (let i = 0; i < 40; i += 1) c.fillRect((i * 53) % w, 146 + (i % 3) * 4, 4, 4);
  });
  const painting = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.6), new THREE.MeshStandardMaterial({ map: paintTex, roughness: 0.8 }));
  painting.position.set(49, 2.5, -24 + 0.3);
  root.add(painting);
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(17, 6.2), mat(0x14532d, { roughness: 1 }));
  carpet.rotation.x = -Math.PI / 2;
  // v5.78.1: +12 mm sopra il pavimento del Consiglio (0.030) per evitare z-fighting da lontano
  carpet.position.set(49, 0.042, -9);
  root.add(carpet);
  // Fogli, bicchieri e bottiglie sul tavolo
  const paperM = mat(0xf8fafc);
  const glassCupM = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.55, roughness: 0.1 });
  for (const side of [-1, 1]) {
    for (let i = 0; i < 10; i += 1) {
      const x = 42.9 + i * 1.35;
      const pz = -9 + side * 0.75;
      const p = block(root, 0.3, 0.01, 0.42, x, 0.88, pz, paperM);
      p.rotation.y = ((i * 7) % 5 - 2) * 0.05;
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.12, 8), glassCupM);
      cup.position.set(x + 0.3, 0.94, pz);
      root.add(cup);
    }
  }
  for (const x of [45, 49, 53]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 8), new THREE.MeshStandardMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.7, roughness: 0.1 }));
    b.position.set(x, 1.03, -9);
    root.add(b);
  }
  // Lampade a sospensione
  for (const x of [44.5, 49, 53.5]) {
    block(root, 0.015, 1.4, 0.015, x, 2.75, -9, mat(0x111827));
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.45, 0.32, 12, 1, true), mat(0x166534, { side: THREE.DoubleSide }));
    shade.position.set(x, 2.6, -9);
    root.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), glow(0xfff3c4, 1.2));
    bulb.position.set(x, 2.5, -9);
    root.add(bulb);
  }
  // Schermo sul muro Est: la produzione della serra
  const chartTex = canvasTex(512, 288, (c, w, h) => {
    c.fillStyle = '#0f172a';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#4ade80';
    c.font = 'bold 30px sans-serif';
    c.fillText('PRODUZIONE SERRA', 24, 44);
    c.fillStyle = '#94a3b8';
    c.font = '18px sans-serif';
    c.fillText('piante a settimana', 24, 70);
    const vals = [38, 52, 47, 66, 71, 64, 88, 95];
    vals.forEach((v, i) => {
      const bh = v * 1.9;
      c.fillStyle = i === vals.length - 1 ? '#fbbf24' : '#22c55e';
      c.fillRect(34 + i * 58, h - 24 - bh, 38, bh);
    });
    c.strokeStyle = '#475569';
    c.beginPath();
    c.moveTo(24, h - 24);
    c.lineTo(w - 20, h - 24);
    c.stroke();
  });
  const screen = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.9, 3.3), mat(0x111827));
  screen.position.set(57.8, 2.2, -9);
  root.add(screen);
  const screenFace = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 1.74), new THREE.MeshStandardMaterial({ map: chartTex, emissive: 0xffffff, emissiveMap: chartTex, emissiveIntensity: 0.75 }));
  screenFace.position.set(57.76, 2.2, -9);
  screenFace.rotation.y = -Math.PI / 2;
  root.add(screenFace);
  // Credenza con thermos e tazzine
  block(root, 5, 0.9, 0.5, 49.5, 0, 7.5, mat(0x3b2416, { roughness: 0.5 }));
  for (const x of [47.6, 48.2]) {
    const th = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.35, 10), mat(0x9ca3af, { metalness: 0.6, roughness: 0.3 }));
    th.position.set(x, 1.08, 7.5);
    root.add(th);
  }
  for (let i = 0; i < 6; i += 1) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.07, 8), mat(0xf8fafc));
    cup.position.set(49.2 + i * 0.3, 0.94, 7.45);
    root.add(cup);
  }
  col(47, 52, 7.2, 7.85);
  // Piante negli angoli della sala
  for (const [x, z] of [[41, -23.2], [57.1, -23.2], [57.1, 7.1], [41.1, 7.1]]) {
    const p = buildPottedPlant(1.1);
    p.position.set(x, 0, z);
    root.add(p);
    col(x - 0.35, x + 0.35, z - 0.35, z + 0.35);
  }

  buildSleevesAndTalk(root, anim, col, buildPerson);
  buildElevatorAndUpstairs(zone, root, friggitoraTemplate);
  zone._attic = buildEmpireAttic(zone, root); // 🏙️ Attico del Padrone (v5.118.0)
  zone._duduHouse = buildDuduHouse(zone, root); // ✊ Casa dei Dudu (v5.123.0)
  zone._spaHq = buildSpaHQ(zone, root); // 📈 Sede di Maffucci S.p.A. (v5.128.0)
  zone._lunarBase = buildLunarBase(zone, root); // 🚀 base di lancio di Maffucci Lunare (v6.5.0)
  // v5.101.0: invasatrice nel corridoio Est, pollaio in campagna, lampeggiante del muletto
  buildPottingMachine(root, anim, col);
  buildHenYard(root, anim, col);
  if (zone._traigoBeacon) anim.blinks.push(zone._traigoBeacon);

  // ===================== CHI SI MUOVE =====================
  // Operai che spingono i carrelli tra la serra e il furgone, impiegata che va al distributore.
  const walkerDefs = [
    { pts: [[-2.4, 10.4], [-11.4, 10.6]], shirt: 0x16a34a, pants: 0x1f2937, trolley: true, speed: 1.1 },
    { pts: [[2.6, 11.2], [12.5, 16.5], [16.2, 15.8]], shirt: 0xf97316, pants: 0x1e3a8a, trolley: true, speed: 1.0 },
    { pts: [[27.6, 1.4], [28.2, 4.0]], shirt: 0xf8fafc, pants: 0x111827, longHair: true, hair: 0x7c2d12, speed: 0.9, pause: 6 },
    { pts: [[-19.5, 16], [-19.5, 4.5], [-20.5, -6]], shirt: 0x0ea5e9, pants: 0x374151, hair: 0x9ca3af, speed: 0.8, pause: 4 },
  ];
  walkerDefs.forEach((def, i) => {
    const npc = buildPerson({ shirt: def.shirt, pants: def.pants, hair: def.hair ?? 0x3f2a1d, longHair: def.longHair });
    const holder = new THREE.Group();
    holder.add(npc);
    if (def.trolley) {
      const t = buildPlantTrolley(i * 3);
      t.position.set(0, 0, 1.15);
      holder.add(t);
      for (const arm of npc.userData.arms) arm.rotation.x = -1.1;
    }
    holder.position.set(def.pts[0][0], 0, def.pts[0][1]);
    root.add(holder);
    anim.walkers.push({ g: holder, npc, def, seg: 0, dir: 1, t: 0, wait: i * 1.7, phase: i });
  });
  // Rondini che girano sopra la serra
  const birdM = mat(0x1f2937);
  for (let i = 0; i < 6; i += 1) {
    const bird = new THREE.Group();
    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.18), birdM);
      wing.position.x = s * 0.25;
      const p = new THREE.Group();
      p.add(wing);
      p.userData.side = s;
      bird.add(p);
    }
    bird.add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.32), birdM));
    root.add(bird);
    anim.birds.push({ g: bird, r: 10 + (i % 3) * 5, h: 13 + (i % 4) * 1.6, sp: 0.35 + (i % 3) * 0.08, a: i * 1.05, cx: (i % 2 ? 8 : -6), cz: -6 + (i % 3) * 4 });
  }

  return anim;
}

/** Anima la vita del Maffucci. `time` in secondi, `minutes` = ora del gioco. */
export function updateMaffucciLife(anim, dt, time, minutes) {
  if (!anim) return;
  for (const f of anim.flags) {
    const pos = f.geometry.attributes.position;
    const base = f.userData.base;
    for (let i = 0; i < pos.count; i += 1) {
      const x = base[i * 3];
      pos.setZ(i, Math.sin(time * 3 + x * 2.6 + f.position.z) * 0.12 * (x / 1.5));
    }
    pos.needsUpdate = true;
  }
  for (const hub of anim.fans) hub.rotation.z -= dt * 9;
  updateFarm(anim, dt, time);
  if (anim.bubble) {
    const b = anim.bubble;
    b.t += dt;
    if (b.t > 4.5) {
      b.t = 0;
      b.idx = (b.idx + 1) % SLEEVE_TALK.length;
      b.draw(b.idx);
    }
    b.sprite.position.x = b.idx % 2 ? b.ax : b.bx;
  }
  for (const typist of anim.typists) {
    const arms = typist.userData.arms;
    if (!arms) continue;
    arms[0].rotation.x = -1.2 + Math.sin(time * 14 + typist.position.z) * 0.08;
    arms[1].rotation.x = -1.2 + Math.cos(time * 13 + typist.position.z) * 0.08;
  }
  for (const led of anim.blinks) led.visible = Math.sin(time * 4) > -0.3;
  if (anim.clock && Number.isFinite(minutes)) {
    anim.clock.minute.rotation.z = -((minutes % 60) / 60) * Math.PI * 2;
    anim.clock.hour.rotation.z = -(((minutes / 60) % 12) / 12) * Math.PI * 2;
  }
  for (const w of anim.walkers) {
    const { def } = w;
    const legs = w.npc.userData.legs;
    if (w.wait > 0) {
      w.wait -= dt;
      if (legs) for (const l of legs) l.rotation.x *= 0.8;
      continue;
    }
    const pts = def.pts;
    const a = pts[w.seg];
    const b = pts[w.seg + w.dir] || pts[w.seg];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    w.t += (dt * def.speed) / len;
    const k = Math.min(1, w.t);
    w.g.position.set(a[0] + (b[0] - a[0]) * k, 0, a[1] + (b[1] - a[1]) * k);
    const target = Math.atan2(b[0] - a[0], b[1] - a[1]);
    let diff = target - w.g.rotation.y;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    w.g.rotation.y += diff * Math.min(1, dt * 6);
    const swing = Math.sin(time * def.speed * 5.5 + w.phase) * 0.5;
    if (legs) { legs[0].rotation.x = swing; legs[1].rotation.x = -swing; }
    if (!def.trolley) {
      const arms = w.npc.userData.arms;
      if (arms) { arms[0].rotation.x = -swing * 0.6; arms[1].rotation.x = swing * 0.6; }
    }
    if (w.t >= 1) {
      w.t = 0;
      w.seg += w.dir;
      if (w.seg + w.dir < 0 || w.seg + w.dir >= pts.length) {
        w.dir *= -1;
        w.wait = def.pause ?? 2.5;
      }
    }
  }
  for (const b of anim.birds) {
    b.a += dt * b.sp;
    const x = b.cx + Math.cos(b.a) * b.r;
    const z = b.cz + Math.sin(b.a) * b.r;
    b.g.position.set(x, b.h + Math.sin(b.a * 3) * 0.6, z);
    b.g.rotation.y = -b.a;
    const flap = Math.sin(time * 9 + b.r) * 0.6;
    for (const p of b.g.children) if (p.userData.side) p.rotation.z = p.userData.side * flap;
  }
}

// ===================== CARTE DI PLASTICA DEI FIORI (v5.59.0) =====================
// Le carte trasparenti che avvolgono i vasi, buttate per terra in qualche corridoio della serra,
// con due operai che ne parlano (fumetto che cambia frase) e un cartello giallo.
function buildSleevesAndTalk(root, anim, col, buildPerson) {
  const sleeveM = new THREE.MeshStandardMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.55, roughness: 0.15, side: THREE.DoubleSide, depthWrite: false });
  const printM = new THREE.MeshStandardMaterial({ color: 0xf9a8d4, transparent: true, opacity: 0.6, roughness: 0.2, side: THREE.DoubleSide, depthWrite: false });
  const spots = [[12.2, -6.5, 5], [-12.3, -10, 4], [3.2, -2.5, 3], [-19.6, 2.5, 3], [19.6, -12, 4]];
  let seed = 3;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (const [x, z, n] of spots) {
    for (let i = 0; i < n; i += 1) {
      const geo = new THREE.CircleGeometry(0.32 + rnd() * 0.12, 3 + Math.floor(rnd() * 3));
      const s = new THREE.Mesh(geo, i % 3 ? sleeveM : printM);
      s.rotation.x = -Math.PI / 2 + (rnd() - 0.5) * 0.25;
      s.rotation.z = rnd() * Math.PI * 2;
      s.position.set(x + (rnd() - 0.5) * 1.6, 0.05 + i * 0.004, z + (rnd() - 0.5) * 1.6);
      root.add(s);
      // Una carta ancora arrotolata a cono
      if (i === 0) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 7, 1, true), sleeveM);
        cone.rotation.z = Math.PI / 2;
        cone.position.set(x + 0.4, 0.12, z - 0.3);
        root.add(cone);
      }
    }
  }
  // Cartello giallo
  const signTex = (() => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 160;
    const g = c.getContext('2d');
    g.fillStyle = '#facc15';
    g.fillRect(0, 0, 128, 160);
    g.fillStyle = '#111827';
    g.font = 'bold 54px sans-serif';
    g.textAlign = 'center';
    g.fillText('⚠', 64, 64);
    g.font = 'bold 17px sans-serif';
    g.fillText('ATTENZIONE', 64, 100);
    g.fillText('CARTE A TERRA', 64, 124);
    g.font = '13px sans-serif';
    g.fillText('si scivola!', 64, 146);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const signM = new THREE.MeshStandardMaterial({ map: signTex, side: THREE.DoubleSide });
  const sign = new THREE.Group();
  sign.position.set(11.0, 0, -4.6);
  for (const s of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.65), signM);
    p.position.set(0, 0.36, s * 0.12);
    p.rotation.x = s * 0.18;
    sign.add(p);
  }
  root.add(sign);
  col(10.7, 11.3, -4.85, -4.35);
  // Due operai che ne parlano
  const a = buildPerson({ shirt: 0x65a30d, pants: 0x292524, hair: 0xd1d5db });
  a.position.set(11.6, 0, -7.6);
  a.rotation.y = Math.PI / 2;
  const b = buildPerson({ shirt: 0x0ea5e9, pants: 0x374151, hair: 0x9ca3af });
  b.position.set(13.1, 0, -7.6);
  b.rotation.y = -Math.PI / 2;
  root.add(a, b);
  col(11.3, 11.9, -7.9, -7.3);
  col(12.8, 13.4, -7.9, -7.3);
  // Fumetto
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const draw = (i) => {
    const [who, line] = SLEEVE_TALK[i];
    ctx.clearRect(0, 0, 512, 160);
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(6, 6, 500, 118, 22);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(240, 122);
    ctx.lineTo(256, 154);
    ctx.lineTo(276, 122);
    ctx.fill();
    ctx.fillStyle = '#166534';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(who, 24, 42);
    ctx.fillStyle = '#111827';
    ctx.font = '24px sans-serif';
    const words = line.split(' ');
    let row = '';
    let y = 76;
    for (const w of words) {
      if (ctx.measureText(row + w).width > 460) {
        ctx.fillText(row, 24, y);
        row = '';
        y += 30;
      }
      row += w + ' ';
    }
    ctx.fillText(row, 24, y);
    tex.needsUpdate = true;
  };
  draw(0);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false }));
  sprite.scale.set(2.4, 0.75, 1);
  sprite.position.set(11.6, 2.75, -7.6);
  root.add(sprite);
  anim.bubble = { sprite, draw, idx: 0, t: 0, ax: 13.1, bx: 11.6 };
}

// ===================== ASCENSORE E PIANO DI SOPRA (v5.59.0) =====================
function buildElevatorAndUpstairs(zone, root, friggitoraTemplate) {
  const steelM = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 });
  const frameM = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.4 });
  const btnM = new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xfbbf24, emissiveIntensity: 0.9 });
  const ez = UPSTAIRS.elevatorZ;
  const label = (text, sub) => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = '#0f172a';
    g.fillRect(0, 0, 256, 64);
    g.fillStyle = '#fbbf24';
    g.font = 'bold 26px sans-serif';
    g.textAlign = 'center';
    g.fillText(text, 128, 30);
    g.fillStyle = '#e2e8f0';
    g.font = '16px sans-serif';
    g.fillText(sub, 128, 54);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.5 });
  };
  /** Porte d'acciaio sul muro (faceX = la faccia del muro, dir = verso dove guardano). */
  const doors = (faceX, y0, dir, interactable, text, sub) => {
    const meshes = [];
    const fr = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.5, 2.2), frameM);
    fr.position.set(faceX + dir * 0.03, y0 + 1.25, ez);
    root.add(fr);
    for (const s of [-1, 1]) {
      const d = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.25, 0.92), steelM);
      d.position.set(faceX + dir * 0.07, y0 + 1.13, ez + s * 0.47);
      root.add(d);
      meshes.push(d);
    }
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.3, 0.16), frameM);
    panel.position.set(faceX + dir * 0.06, y0 + 1.2, ez + 1.35);
    root.add(panel);
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), btnM);
    btn.position.set(faceX + dir * 0.09, y0 + 1.22, ez + 1.35);
    root.add(btn);
    meshes.push(panel, btn);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.4, 1.6), label(text, sub));
    sign.position.set(faceX + dir * 0.06, y0 + 2.8, ez);
    sign.rotation.y = 0;
    // Il cartello è una scatola: la faccia giusta guarda verso dir
    root.add(sign);
    meshes.push(sign);
    zone._interact(meshes, interactable);
  };
  doors(
    39.87,
    0,
    -1,
    {
      stationType: 'maffucci_elevator',
      name: 'Ascensore',
      getPrompt: (gs, isTouch = false) => (isTouch ? '🛗 Sali al 1° piano' : '[E] o [Click] 🛗 Prendi l’ascensore per il 1° piano'),
      interact: () => zone.callbacks.onElevator?.('up'),
    },
    'ASCENSORE',
    '1° PIANO'
  );

  // --- Il piano di sopra: una stanza sul tetto degli uffici, sopra la reception ---
  const Y = UPSTAIRS.floorY;
  const minX = 30.4;
  const maxX = 39.8;
  const minZ = -13.5;
  const maxZ = -3.1;
  const H = 3.1;
  const wallM = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85, flatShading: true });
  const up = new THREE.Group();
  root.add(up);
  const floor = new THREE.Mesh(new THREE.BoxGeometry(maxX - minX, 0.1, maxZ - minZ), new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.6 }));
  floor.position.set((minX + maxX) / 2, Y - 0.05, (minZ + maxZ) / 2);
  up.add(floor);
  const wall = (w, d, x, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, H, d), wallM);
    m.position.set(x, Y + H / 2, z);
    up.add(m);
  };
  wall(maxX - minX, 0.2, (minX + maxX) / 2, minZ);
  wall(maxX - minX, 0.2, (minX + maxX) / 2, maxZ);
  wall(0.2, maxZ - minZ, minX, (minZ + maxZ) / 2);
  wall(0.2, maxZ - minZ, maxX, (minZ + maxZ) / 2);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(maxX - minX + 0.4, 0.25, maxZ - minZ + 0.4), new THREE.MeshStandardMaterial({ color: 0x166534 }));
  roof.position.set((minX + maxX) / 2, Y + H + 0.12, (minZ + maxZ) / 2);
  up.add(roof);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(maxX - minX - 0.2, maxZ - minZ - 0.2), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff7e0, emissiveIntensity: 0.55 }));
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set((minX + maxX) / 2, Y + H - 0.02, (minZ + maxZ) / 2);
  up.add(ceil);
  // Finestre (dentro e fuori)
  const winM = new THREE.MeshStandardMaterial({ color: 0xbfe3f5, emissive: 0xbfe3f5, emissiveIntensity: 0.45 });
  for (const x of [32.5, 37.5]) {
    for (const z of [minZ, maxZ]) {
      for (const off of [-0.11, 0.11]) {
        const w = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 0.02), winM);
        w.position.set(x, Y + 1.7, z + off);
        up.add(w);
      }
    }
  }
  // Collisioni del piano di sopra (floor: 1)
  const c1 = (a, b, cc, d) => zone._col(a, b, cc, d, { floor: 1 });
  c1(minX - 0.1, maxX + 0.1, minZ - 0.1, minZ + 0.1);
  c1(minX - 0.1, maxX + 0.1, maxZ - 0.1, maxZ + 0.1);
  c1(minX - 0.1, minX + 0.1, minZ, maxZ);
  c1(maxX - 0.1, maxX + 0.1, minZ, maxZ);
  // Tappeto rosso dall'ascensore alla statua
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 1.4), new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 1 }));
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.set(35.6, Y + 0.01, ez);
  up.add(carpet);
  // Ascensore di sopra (scende)
  doors(
    maxX - 0.1,
    Y,
    -1,
    {
      stationType: 'maffucci_elevator',
      name: 'Ascensore',
      getPrompt: (gs, isTouch = false) => (isTouch ? '🛗 Scendi' : '[E] o [Click] 🛗 Scendi al piano terra'),
      interact: () => zone.callbacks.onElevator?.('down'),
    },
    'ASCENSORE',
    'PIANO TERRA'
  );
  // Statua d'oro della Friggitora
  const goldM = new THREE.MeshStandardMaterial({ color: 0xffd54f, emissive: 0x8a5a00, emissiveIntensity: 0.45, roughness: 0.18, metalness: 0.92, flatShading: true });
  const marbleM = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35, flatShading: true });
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.95, 1.0, 10), marbleM);
  pedestal.position.set(32.0, Y + 0.5, ez);
  up.add(pedestal);
  const statueHit = [pedestal];
  if (friggitoraTemplate) {
    const statue = friggitoraTemplate.clone(true);
    statue.position.set(32.0, Y + 1.0, ez);
    statue.rotation.set(0, Math.PI / 2, 0);
    statue.scale.setScalar(1.15);
    statue.visible = true;
    statue.traverse((o) => {
      o.visible = true;
      if (o.isMesh) {
        o.material = goldM;
        o.userData.interactable = undefined;
        statueHit.push(o);
      }
    });
    up.add(statue);
  } else {
    const fig = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 1.1, 4, 8), goldM);
    fig.position.set(32.0, Y + 1.9, ez);
    up.add(fig);
    statueHit.push(fig);
  }
  // Targa e cordoni
  const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.28, 0.9), label('LA FRIGGITORA', 'a chi ha sfamato la serra'));
  plaque.position.set(32.83, Y + 0.62, ez);
  up.add(plaque);
  statueHit.push(plaque);
  const postM = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.3 });
  const ropeM = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.7 });
  const posts = [[33.6, ez - 1.4], [33.6, ez + 1.4], [31.0, ez - 1.6], [31.0, ez + 1.6]];
  for (const [x, z] of posts) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.95, 8), postM);
    p.position.set(x, Y + 0.48, z);
    up.add(p);
  }
  for (const [[ax, az], [bx, bz]] of [[posts[0], posts[2]], [posts[1], posts[3]]]) {
    const len = Math.hypot(bx - ax, bz - az);
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, len, 6), ropeM);
    r.rotation.z = Math.PI / 2;
    r.rotation.y = -Math.atan2(bz - az, bx - ax);
    r.position.set((ax + bx) / 2, Y + 0.85, (az + bz) / 2);
    up.add(r);
  }
  c1(30.6, 33.65, ez - 1.65, ez + 1.65);
  zone._interact(statueHit, {
    stationType: 'maffucci_statue',
    name: 'Statua della Friggitora',
    getPrompt: (gs, isTouch = false) => (isTouch ? '🗿 Guarda la statua' : '[E] o [Click] 🗿 Guarda la statua d’oro della Friggitora'),
    interact: () => zone.callbacks.onStatue?.(),
  });
  // Piante e luci d'oro
  for (const [x, z] of [[30.9, minZ + 0.6], [30.9, maxZ - 0.6], [39.2, minZ + 0.6], [39.2, maxZ - 0.6]]) {
    const plant = buildPottedPlant(1.0);
    plant.position.set(x, Y, z);
    up.add(plant);
    c1(x - 0.35, x + 0.35, z - 0.35, z + 0.35);
  }
  const spotM = new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xfff3c4, emissiveIntensity: 1.2 });
  for (const z of [ez - 1.1, ez + 1.1]) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), spotM);
    s.position.set(33.2, Y + H - 0.25, z);
    up.add(s);
  }
}

// ===================== MULETTO, INVASATRICE E GALLINE (v5.101.0) =====================

/** Targa "TRAIGO 48 15" per il muletto. */
function traigoLabelTex() {
  return canvasTex(256, 64, (g, w, h) => {
    g.fillStyle = '#111827';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#f59e0b';
    g.font = 'bold 34px Arial';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('TRAIGO 48 15', w / 2, h / 2 + 1);
  });
}

/**
 * Muletto elettrico a 3 ruote Traigo 48 15, quello che usa il Berò. Forche verso −Z, alto ~2,1 m.
 * Restituisce { group, target, beacon } (target = carrozzeria per l'interazione, beacon = lampeggiante).
 */
export function buildTraigoForklift() {
  const g = new THREE.Group();
  const bodyM = mat(0xf59e0b, { roughness: 0.55, metalness: 0.15 });
  const darkM = mat(0x1f2937, { roughness: 0.6, metalness: 0.3 });
  const steelM = mat(0x6b7280, { metalness: 0.6, roughness: 0.35 });
  const tyreM = mat(0x111827, { roughness: 0.9 });
  const hubM = mat(0xd1d5db, { metalness: 0.5 });
  // Telaio e contrappeso (dietro, arrotondato)
  const body = block(g, 1.06, 0.62, 1.25, 0, 0.18, 0.15, bodyM);
  // Contrappeso: cilindro coricato lungo X che sporge dietro
  const cw = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 1.04, 16), darkM);
  cw.rotation.z = Math.PI / 2;
  cw.position.set(0, 0.5, 0.62);
  g.add(cw);
  block(g, 1.06, 0.12, 0.3, 0, 0.8, 0.78, darkM);
  // Cofano batteria e sedile
  block(g, 0.96, 0.06, 0.9, 0, 0.8, 0.2, darkM);
  const seat = block(g, 0.5, 0.1, 0.45, 0, 0.86, 0.38, mat(0x111827));
  block(g, 0.5, 0.45, 0.08, 0, 0.92, 0.6, mat(0x111827));
  seat.userData.part = 'seat';
  // Cruscotto, piantone e volante
  block(g, 0.9, 0.32, 0.22, 0, 0.8, -0.38, bodyM);
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 6), darkM);
  column.position.set(0, 1.25, -0.28);
  column.rotation.x = 0.55;
  g.add(column);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 6, 16), darkM);
  wheel.position.set(0, 1.45, -0.16);
  wheel.rotation.x = -1.0;
  g.add(wheel);
  for (const x of [-0.22, 0.22]) block(g, 0.05, 0.12, 0.05, x, 1.12, -0.42, glow(x < 0 ? 0x22c55e : 0xef4444, 0.9));
  // Tettuccio di protezione: 4 montanti e griglia
  for (const [x, z] of [[-0.48, -0.42], [0.48, -0.42], [-0.48, 0.66], [0.48, 0.66]]) block(g, 0.06, 1.35, 0.06, x, 0.8, z, darkM);
  block(g, 1.02, 0.05, 1.16, 0, 2.15, 0.12, darkM);
  for (let i = -2; i <= 2; i += 1) block(g, 0.03, 0.04, 1.1, i * 0.2, 2.2, 0.12, steelM);
  // Lampeggiante arancione sul tetto
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.13, 10), glow(0xfb923c, 1.4));
  beacon.position.set(0.32, 2.3, 0.5);
  g.add(beacon);
  // Targhe TRAIGO 48 15 sui fianchi e dietro
  const tex = traigoLabelTex();
  const labelM = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.35 });
  for (const s of [-1, 1]) {
    const l = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.2), labelM);
    l.position.set(s * 0.535, 0.55, 0.12);
    l.rotation.y = s * Math.PI / 2;
    g.add(l);
  }
  const back = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.18), labelM);
  back.position.set(0, 0.86, 0.94);
  g.add(back);
  // Ruote: 2 motrici davanti, 1 gemellata dietro (3 ruote)
  for (const x of [-0.5, 0.5]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.2, 14), tyreM);
    t.rotation.z = Math.PI / 2;
    t.position.set(x, 0.27, -0.4);
    g.add(t);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.21, 10), hubM);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(x, 0.27, -0.4);
    g.add(hub);
  }
  for (const x of [-0.11, 0.11]) {
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.14, 12), tyreM);
    t.rotation.z = Math.PI / 2;
    t.position.set(x, 0.17, 0.72);
    g.add(t);
  }
  // Montante: esterno, interno, catene, piastra porta forche con griglia, forche
  for (const x of [-0.36, 0.36]) {
    block(g, 0.09, 2.05, 0.12, x, 0.1, -0.68, steelM);
    block(g, 0.07, 1.8, 0.08, x * 0.78, 0.5, -0.74, steelM);
    block(g, 0.025, 1.6, 0.025, x * 0.5, 0.6, -0.7, darkM);
  }
  block(g, 0.82, 0.08, 0.12, 0, 2.05, -0.68, steelM);
  block(g, 0.86, 0.16, 0.08, 0, 0.42, -0.8, darkM);
  block(g, 0.86, 0.14, 0.08, 0, 0.78, -0.8, darkM);
  for (let i = -3; i <= 3; i += 1) block(g, 0.025, 0.7, 0.025, i * 0.13, 0.62, -0.8, darkM);
  for (const x of [-0.26, 0.26]) {
    block(g, 0.1, 0.45, 0.05, x, 0.4, -0.85, steelM);
    block(g, 0.1, 0.045, 1.05, x, 0.4, -1.38, steelM);
  }
  // Bancale di vasi sulle forche
  const pal = block(g, 1.0, 0.13, 1.0, 0, 0.445, -1.4, mat(0xa16207));
  pal.userData.part = 'pallet';
  const potM = mat(0x111827);
  const leafM = mat(0x2f7d32);
  const flM = [0xef4444, 0xfacc15, 0xf472b6].map((c) => mat(c, { roughness: 0.6 }));
  let k = 0;
  for (const x of [-0.3, 0, 0.3]) {
    for (const z of [-1.7, -1.4, -1.1]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.15, 6), potM);
      p.position.set(x, 0.65, z);
      g.add(p);
      const lf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 0), leafM);
      lf.position.set(x, 0.8, z);
      g.add(lf);
      const fl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07, 0), flM[k++ % 3]);
      fl.position.set(x, 0.9, z);
      g.add(fl);
    }
  }
  return { group: g, target: body, beacon };
}

/** Invasatrice: tramoggia del terriccio, colonna dei vasi vuoti, nastro che porta i vasi pieni al banco. */
function buildPottingMachine(root, anim, col) {
  const g = new THREE.Group();
  g.position.set(12.25, 0, -12);
  root.add(g);
  const greenM = mat(0x15803d, { roughness: 0.5, metalness: 0.2 });
  const steelM = mat(0x9ca3af, { metalness: 0.6, roughness: 0.35 });
  const darkM = mat(0x1f2937);
  const soilM = mat(0x3f2a1d, { roughness: 1 });
  const potM = mat(0x111827);
  // Gambe e telaio
  for (const [x, z] of [[-0.62, -1.7], [0.62, -1.7], [-0.62, 1.7], [0.62, 1.7], [-0.62, 0], [0.62, 0]]) block(g, 0.08, 0.78, 0.08, x, 0, z, steelM);
  block(g, 1.36, 0.14, 3.6, 0, 0.72, 0, greenM);
  // Nastro trasportatore con i rulli alle estremità
  block(g, 0.62, 0.03, 3.5, 0, 0.86, 0, darkM);
  for (const z of [-1.72, 1.72]) {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.66, 8), steelM);
    r.rotation.z = Math.PI / 2;
    r.position.set(0, 0.86, z);
    g.add(r);
  }
  for (const x of [-0.34, 0.34]) block(g, 0.04, 0.12, 3.5, x, 0.86, 0, steelM);
  // Colonna dei vasi vuoti (inizio nastro)
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.9, 10, 1, true), new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
  tube.position.set(0, 1.55, -1.4);
  g.add(tube);
  for (let i = 0; i < 6; i += 1) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.16, 8, 1, true), potM);
    p.position.set(0, 1.18 + i * 0.12, -1.4);
    g.add(p);
  }
  for (const x of [-0.25, 0.25]) block(g, 0.05, 0.75, 0.05, x, 0.88, -1.4, steelM);
  // Tramoggia del terriccio (tronco di piramide) sopra il nastro
  const hopper = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.25, 0.8, 4, 1, true), new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.5, metalness: 0.2, side: THREE.DoubleSide, flatShading: true }));
  hopper.rotation.y = Math.PI / 4;
  hopper.position.set(0, 1.75, -0.55);
  g.add(hopper);
  const fill = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.05, 4), soilM);
  fill.rotation.y = Math.PI / 4;
  fill.position.set(0, 2.08, -0.55);
  g.add(fill);
  for (const x of [-0.5, 0.5]) block(g, 0.06, 1.3, 0.06, x, 0.88, -0.55, steelM);
  // Spazzola che pareggia la terra
  const brush = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.6, 10), mat(0xfacc15));
  brush.rotation.z = Math.PI / 2;
  brush.position.set(0, 1.12, 0.25);
  g.add(brush);
  // Quadro comandi con le spie e il fungo rosso
  const panel = block(g, 0.08, 0.5, 0.55, 0.72, 0.95, 0.9, mat(0xe5e7eb));
  panel.userData.part = 'panel';
  const leds = [];
  for (const [i, c] of [[0, 0x22c55e], [1, 0xfacc15], [2, 0x3b82f6]]) {
    const led = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 4), glow(c, 1.3));
    led.position.set(0.77, 1.35, 0.72 + i * 0.12);
    g.add(led);
    leds.push(led);
  }
  const stop = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 10), glow(0xdc2626, 0.6));
  stop.rotation.z = Math.PI / 2;
  stop.position.set(0.78, 1.12, 1.05);
  g.add(stop);
  anim.blinks.push(leds[0]);
  // Cartello INVASATRICE
  const tex = canvasTex(256, 64, (c, w, h) => {
    c.fillStyle = '#14532d';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#4ade80';
    c.lineWidth = 4;
    c.strokeRect(3, 3, w - 6, h - 6);
    c.fillStyle = '#f0fdf4';
    c.font = 'bold 30px Arial';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('🪴 INVASATRICE', w / 2, h / 2 + 1);
  });
  const signM = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.35, side: THREE.DoubleSide });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.3), signM);
  sign.position.set(0, 2.4, -0.2);
  g.add(sign);
  // Banco d'arrivo con i vasi già pronti
  block(g, 1.1, 0.06, 0.7, 0, 0.82, 2.15, mat(0xa16207));
  for (const x of [-0.6, 0.6]) block(g, 0.06, 0.82, 0.06, x * 0.85, 0, 2.15, steelM);
  const leafM = mat(0x2f7d32);
  for (let i = 0; i < 6; i += 1) {
    const x = -0.36 + (i % 3) * 0.36;
    const z = 2.0 + Math.floor(i / 3) * 0.3;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.16, 8), potM);
    p.position.set(x, 0.96, z);
    g.add(p);
    const lf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 0), leafM);
    lf.position.set(x, 1.12, z);
    g.add(lf);
  }
  // Vasi che scorrono sul nastro: vuoti all'inizio, con la terra dopo la tramoggia
  const moving = [];
  for (let i = 0; i < 6; i += 1) {
    const holder = new THREE.Group();
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.16, 8), potM);
    holder.add(p);
    const dirt = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 8), soilM);
    dirt.position.y = 0.065;
    holder.add(dirt);
    holder.position.set(0, 0.96, 0);
    g.add(holder);
    moving.push({ g: holder, dirt, off: i / 6 });
  }
  anim.potter = { moving, brush, t: 0 };
  col(11.4, 13.1, -14.0, -9.65);
}

/** Gallina low-poly (`rooster` = gallo più grande con la coda colorata). */
function buildHen(color, rooster = false) {
  const g = new THREE.Group();
  const s = rooster ? 1.25 : 1;
  const featherM = mat(color, { roughness: 0.9 });
  const combM = mat(0xdc2626, { roughness: 0.7 });
  const beakM = mat(0xf59e0b);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.16 * s, 8, 6), featherM);
  body.scale.set(0.85, 0.85, 1.15);
  body.position.y = 0.24 * s;
  g.add(body);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.08 * s, 0.2 * s, 5), rooster ? mat(0x065f46, { roughness: 0.5 }) : featherM);
  tail.position.set(0, 0.34 * s, 0.16 * s);
  tail.rotation.x = -0.6;
  g.add(tail);
  if (rooster) {
    for (const [dx, c] of [[-0.05, 0x1e3a8a], [0.05, 0x7c2d12]]) {
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.26, 4), mat(c, { roughness: 0.5 }));
      f.position.set(dx, 0.42, 0.22);
      f.rotation.x = -0.9;
      g.add(f);
    }
  }
  const head = new THREE.Group();
  head.position.set(0, 0.36 * s, -0.13 * s);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.075 * s, 7, 5), featherM);
  head.add(skull);
  const comb = new THREE.Mesh(new THREE.BoxGeometry(0.025 * s, 0.07 * s * (rooster ? 1.6 : 1), 0.09 * s), combM);
  comb.position.set(0, 0.075 * s, 0);
  head.add(comb);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.025 * s, 0.07 * s, 4), beakM);
  beak.rotation.x = -Math.PI / 2;
  beak.position.set(0, -0.005, -0.08 * s);
  head.add(beak);
  const wattle = new THREE.Mesh(new THREE.SphereGeometry(0.022 * s, 5, 4), combM);
  wattle.position.set(0, -0.05 * s, -0.055 * s);
  head.add(wattle);
  for (const x of [-0.05, 0.05]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.012 * s, 4, 3), mat(0x111827));
    eye.position.set(x * s, 0.015, -0.045 * s);
    head.add(eye);
  }
  g.add(head);
  const legM = mat(0xf59e0b);
  for (const x of [-0.05, 0.05]) block(g, 0.02 * s, 0.12 * s, 0.02 * s, x * s, 0, 0, legM);
  return { g, head };
}

/** Pollaio in campagna fuori dalla serra (lato Ovest): recinto, casetta, mangiatoia, galline che razzolano. */
function buildHenYard(root0, anim, col0) {
  // Sul prato, oltre la ghiaia del cortile (che arriva a x −32)
  const OX = -12;
  const root = new THREE.Group();
  root.position.x = OX;
  root0.add(root);
  const col = (a, b, c, d) => col0(a + OX, b + OX, c, d);
  const R = { minX: -40, maxX: -27, minZ: -20, maxZ: -6 };
  const woodM = mat(0x8b5a2b, { roughness: 0.95 });
  const netM = new THREE.MeshStandardMaterial({ color: 0xd1d5db, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false });
  // Terra battuta dentro il recinto
  const dirt = new THREE.Mesh(new THREE.PlaneGeometry(R.maxX - R.minX, R.maxZ - R.minZ), mat(0x8a6a44, { roughness: 1 }));
  dirt.rotation.x = -Math.PI / 2;
  dirt.position.set((R.minX + R.maxX) / 2, 0.012, (R.minZ + R.maxZ) / 2);
  root.add(dirt);
  // Recinto: pali ogni 1,6 m, due traverse e la rete
  const side = (x1, z1, x2, z2) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const n = Math.max(1, Math.round(len / 1.6));
    for (let i = 0; i <= n; i += 1) {
      const t = i / n;
      block(root, 0.1, 1.15, 0.1, x1 + (x2 - x1) * t, 0, z1 + (z2 - z1) * t, woodM);
    }
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;
    const ang = Math.atan2(x2 - x1, z2 - z1);
    for (const y of [0.45, 1.0]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, len), woodM);
      rail.position.set(cx, y, cz);
      rail.rotation.y = ang;
      root.add(rail);
    }
    const net = new THREE.Mesh(new THREE.PlaneGeometry(len, 1.0), netM);
    net.position.set(cx, 0.55, cz);
    net.rotation.y = ang + Math.PI / 2;
    root.add(net);
  };
  side(R.minX, R.minZ, R.maxX, R.minZ);
  side(R.minX, R.maxZ, R.maxX, R.maxZ);
  side(R.minX, R.minZ, R.minX, R.maxZ);
  side(R.maxX, R.minZ, R.maxX, R.maxZ);
  col(R.minX - 0.1, R.maxX + 0.1, R.minZ - 0.1, R.minZ + 0.1);
  col(R.minX - 0.1, R.maxX + 0.1, R.maxZ - 0.1, R.maxZ + 0.1);
  col(R.minX - 0.1, R.minX + 0.1, R.minZ, R.maxZ);
  col(R.maxX - 0.1, R.maxX + 0.1, R.minZ, R.maxZ);
  // Casetta delle galline su palafitte con la rampa
  const hx = -37.2;
  const hz = -17.4;
  for (const [dx, dz] of [[-0.9, -0.7], [0.9, -0.7], [-0.9, 0.7], [0.9, 0.7]]) block(root, 0.1, 0.5, 0.1, hx + dx, 0, hz + dz, woodM);
  block(root, 2.0, 1.1, 1.6, hx, 0.5, hz, mat(0xc2410c, { roughness: 0.9 }));
  block(root, 0.4, 0.45, 0.02, hx + 0.4, 0.55, hz + 0.81, mat(0x1f2937));
  for (const s of [-1, 1]) {
    const roof = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.07, 1.05), mat(0x7f1d1d));
    roof.position.set(hx, 1.82, hz + s * 0.42);
    roof.rotation.x = s * 0.55;
    root.add(roof);
  }
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 1.1), woodM);
  ramp.position.set(hx + 0.4, 0.3, hz + 1.25);
  ramp.rotation.x = 0.5;
  root.add(ramp);
  col(hx - 1.05, hx + 1.05, hz - 0.85, hz + 0.85);
  // Mangiatoia e abbeveratoio
  block(root, 1.6, 0.18, 0.35, -31, 0, -9, woodM);
  block(root, 1.5, 0.04, 0.28, -31, 0.16, -9, mat(0xeab308, { roughness: 1 }));
  const water = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.12, 10), mat(0x9ca3af, { metalness: 0.5 }));
  water.position.set(-29, 0.06, -12);
  root.add(water);
  // Balle di fieno e cartello fuori dal recinto
  const hayM = mat(0xd4a72c, { roughness: 1 });
  for (const [x, z, ry] of [[-25.8, -18.6, 0.2], [-25.6, -16.9, -0.1], [-25.7, -17.8, 0.05]]) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.0, 12), hayM);
    b.rotation.z = Math.PI / 2;
    b.rotation.y = ry;
    b.position.set(x, z === -17.8 ? 1.65 : 0.6, z);
    root.add(b);
  }
  col(-26.4, -25.0, -19.3, -16.2);
  const tex = canvasTex(256, 96, (c, w, h) => {
    c.fillStyle = '#7c4a1e';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#fef3c7';
    c.font = 'bold 34px Arial';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('🐔 LE GALLINE', w / 2, 34);
    c.font = 'bold 22px Arial';
    c.fillText('DEL MAFFUCCI · UOVA FRESCHE', w / 2, 72);
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.6), new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.3, side: THREE.DoubleSide }));
  sign.position.set(-26.6, 1.5, -6.5);
  sign.rotation.y = Math.PI / 2;
  root.add(sign);
  block(root, 0.08, 1.2, 0.08, -26.6, 0, -6.5, woodM);
  // Orto in file accanto al recinto, per la campagna
  const rowM = mat(0x5b4026, { roughness: 1 });
  const cropM = mat(0x4d7c0f);
  for (let i = 0; i < 6; i += 1) {
    const z = -3.6 + i * 1.1;
    block(root, 11, 0.12, 0.5, -34, 0, z, rowM);
    for (let x = -39; x <= -29; x += 0.8) {
      const c = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 0), cropM);
      c.position.set(x + (i % 2) * 0.4, 0.22, z);
      root.add(c);
    }
  }
  // Galline (bianche, rosse, nere) e il gallo
  const colors = [0xf8fafc, 0xb45309, 0xf8fafc, 0x92400e, 0x1f2937, 0xfef3c7, 0xb45309, 0xf8fafc, 0x78350f];
  anim.hens = [];
  let seed = 11;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const inset = 0.7;
  const bounds = { minX: R.minX + inset, maxX: R.maxX - inset, minZ: R.minZ + inset, maxZ: R.maxZ - inset };
  const pick = () => ({ x: bounds.minX + rnd() * (bounds.maxX - bounds.minX), z: bounds.minZ + rnd() * (bounds.maxZ - bounds.minZ) });
  for (let i = 0; i <= colors.length; i += 1) {
    const rooster = i === colors.length;
    const hen = buildHen(rooster ? 0xb91c1c : colors[i], rooster);
    const p = pick();
    hen.g.position.set(p.x, 0, p.z);
    hen.g.rotation.y = rnd() * Math.PI * 2;
    root.add(hen.g);
    anim.hens.push({ ...hen, target: pick(), wait: rnd() * 3, peck: 0, speed: rooster ? 0.55 : 0.4 + rnd() * 0.3, rnd, pick, bounds });
  }
}

/** Anima nastro dell'invasatrice e galline. */
function updateFarm(anim, dt, time) {
  const pt = anim.potter;
  if (pt) {
    pt.t = (pt.t + dt * 0.12) % 1;
    for (const m of pt.moving) {
      const f = (pt.t + m.off) % 1;
      const z = -1.5 + f * 3.1;
      m.g.position.z = z;
      m.dirt.visible = z > -0.45;
    }
    pt.brush.rotation.x += dt * 6;
  }
  if (!anim.hens) return;
  for (const h of anim.hens) {
    if (h.wait > 0) {
      h.wait -= dt;
      // Becca per terra a scatti
      h.peck += dt;
      h.head.rotation.x = Math.sin(h.peck * 9) > 0.3 ? 0.9 : 0.1;
      continue;
    }
    h.head.rotation.x = Math.sin(time * 8 + h.speed * 10) * 0.12;
    const dx = h.target.x - h.g.position.x;
    const dz = h.target.z - h.g.position.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.12) {
      h.target = h.pick();
      h.wait = 1.2 + h.rnd() * 4;
      h.peck = 0;
      continue;
    }
    const step = Math.min(d, dt * h.speed);
    h.g.position.x += (dx / d) * step;
    h.g.position.z += (dz / d) * step;
    h.g.position.y = Math.abs(Math.sin(time * 14 + h.speed * 7)) * 0.025;
    // Testa avanti dove guarda: rotazione verso −Z del modello
    const target = Math.atan2(-dx, -dz);
    let diff = target - h.g.rotation.y;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    h.g.rotation.y += diff * Math.min(1, dt * 5);
  }
}
