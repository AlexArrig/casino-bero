import * as THREE from 'three';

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

export function buildMaffucciLife(zone, { buildPerson }) {
  const root = new THREE.Group();
  root.name = 'MaffucciLife';
  zone.group.add(root);
  const anim = { flags: [], fans: [], walkers: [], birds: [], typists: [], blinks: [], clock: null, steam: [] };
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
  for (const [x, z] of [[-10, 21], [14.5, 21], [24, 9], [13.5, 10.2], [-26, 12]]) {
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
  carpet.position.set(49, 0.035, -9);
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
