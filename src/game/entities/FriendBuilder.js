// 🤝 Modelli 3D degli amici del Berò (v5.75.0): più curati dei passanti del Maffucci.
// Corpo arrotondato, mani, scarpe, collo, viso (occhi, sopracciglia, naso, orecchie, bocca),
// capelli a forma, e dettagli dal look (barba, occhiali, cappellino) o scelti dall'id.
// Stessa interfaccia di buildPerson: userData.arms / legs (perni) e head.
import * as THREE from 'three';

const M = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0.02, ...extra });

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function shade(hex, f) {
  const c = new THREE.Color(hex);
  c.multiplyScalar(f);
  return c;
}

function capsule(r, len, mat, radial = 10) {
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 4, radial), mat);
  mesh.castShadow = true;
  return mesh;
}

/**
 * @param {object} look { shirt, pants, skin, hair, longHair, beard, glasses, cap, shoes }
 * @param {string} seed id dell'amico: decide i dettagli non scritti nel look
 */
export function buildFriend(look = {}, seed = '') {
  const h = hashStr(seed || JSON.stringify(look));
  const shirt = look.shirt ?? 0x3b82f6;
  const pants = look.pants ?? 0x1f2937;
  const skin = look.skin ?? [0xf1c7a0, 0xe8b48c, 0xd9a27a, 0xf5d2b3][h % 4];
  const hair = look.hair ?? 0x3f2a1d;
  const longHair = Boolean(look.longHair);
  const beard = look.beard ?? (!longHair && (h >>> 3) % 3 === 0);
  const glasses = look.glasses ?? (h >>> 5) % 4 === 0;
  const cap = look.cap ?? (!longHair && (h >>> 7) % 6 === 0);
  const shoes = look.shoes ?? [0x111827, 0xf8fafc, 0x7c2d12, 0x1e3a8a][(h >>> 9) % 4];

  const shirtM = M(shirt, { roughness: 0.8 });
  const shirtDarkM = M(shade(shirt, 0.72), { roughness: 0.8 });
  const pantsM = M(pants, { roughness: 0.85 });
  const skinM = M(skin, { roughness: 0.55 });
  const hairM = M(hair, { roughness: 0.9 });
  const shoeM = M(shoes, { roughness: 0.5 });
  const darkM = M(0x0b0b10, { roughness: 0.4 });
  const whiteM = M(0xffffff, { roughness: 0.3 });
  const lipM = M(shade(skin, 0.7), { roughness: 0.6 });

  const g = new THREE.Group();

  // --- Gambe (perno all'anca) con scarpe ---
  const legs = [];
  for (const sx of [-0.11, 0.11]) {
    const hip = new THREE.Group();
    hip.position.set(sx, 0.86, 0);
    const thigh = capsule(0.085, 0.62, pantsM);
    thigh.position.y = -0.4;
    hip.add(thigh);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.09, 0.27), shoeM);
    shoe.geometry.translate(0, 0, 0.04);
    shoe.position.set(0, -0.82, 0.02);
    shoe.castShadow = true;
    hip.add(shoe);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.025, 0.28), M(0xe5e7eb, { roughness: 0.6 }));
    sole.position.set(0, -0.86, 0.06);
    hip.add(sole);
    g.add(hip);
    legs.push(hip);
  }
  // Bacino e cintura
  const pelvis = capsule(0.17, 0.12, pantsM, 12);
  pelvis.rotation.z = Math.PI / 2;
  pelvis.scale.set(1, 1, 0.75);
  pelvis.position.y = 0.9;
  g.add(pelvis);
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.185, 0.05, 16), M(0x1c1917, { roughness: 0.4 }));
  belt.scale.z = 0.72;
  belt.position.y = 0.98;
  g.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.02), M(0xd4af37, { metalness: 0.8, roughness: 0.3 }));
  buckle.position.set(0, 0.98, 0.135);
  g.add(buckle);

  // --- Busto arrotondato ---
  const torso = capsule(0.2, 0.36, shirtM, 14);
  torso.scale.set(1.15, 1, 0.72);
  torso.position.y = 1.26;
  g.add(torso);
  // Colletto e orlo più scuri
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.025, 6, 16), shirtDarkM);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.53;
  g.add(collar);
  const hem = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 16), shirtDarkM);
  hem.scale.z = 0.74;
  hem.position.y = 1.04;
  g.add(hem);

  // --- Braccia (perno alla spalla) con mani ---
  const arms = [];
  for (const sx of [-0.28, 0.28]) {
    const pivot = new THREE.Group();
    pivot.position.set(sx, 1.47, 0);
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 8), shirtM);
    pivot.add(shoulder);
    const upper = capsule(0.068, 0.24, shirtM);
    upper.position.y = -0.17;
    pivot.add(upper);
    const fore = capsule(0.058, 0.22, skinM);
    fore.position.y = -0.43;
    pivot.add(fore);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), skinM);
    hand.scale.set(0.9, 1.15, 0.7);
    hand.position.y = -0.6;
    pivot.add(hand);
    pivot.rotation.z = sx < 0 ? 0.06 : -0.06;
    g.add(pivot);
    arms.push(pivot);
  }

  // --- Collo e testa ---
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.1, 10), skinM);
  neck.position.y = 1.58;
  g.add(neck);
  const headPivot = new THREE.Group();
  headPivot.position.y = 1.62;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 16), skinM);
  head.scale.set(0.92, 1.08, 0.98);
  head.position.y = 0.15;
  head.castShadow = true;
  headPivot.add(head);
  // Orecchie
  for (const sx of [-0.14, 0.14]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), skinM);
    ear.scale.set(0.5, 1, 0.8);
    ear.position.set(sx, 0.14, 0);
    headPivot.add(ear);
  }
  // Occhi (bianco + pupilla) e sopracciglia
  for (const sx of [-0.05, 0.05]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 10, 8), whiteM);
    eye.scale.set(1, 0.85, 0.5);
    eye.position.set(sx, 0.17, 0.133);
    headPivot.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 6), darkM);
    pupil.position.set(sx, 0.168, 0.145);
    headPivot.add(pupil);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.012), hairM);
    brow.position.set(sx, 0.205, 0.14);
    brow.rotation.z = sx < 0 ? 0.12 : -0.12;
    headPivot.add(brow);
  }
  // Naso e bocca
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.05, 6), skinM);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.135, 0.16);
  headPivot.add(nose);
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.007, 4, 10, Math.PI), lipM);
  mouth.rotation.z = Math.PI;
  mouth.position.set(0, 0.09, 0.138);
  headPivot.add(mouth);

  // Capelli: calotta + ciuffo, lunghi dietro e ai lati
  if (!cap && !look.bald) {
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.158, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), hairM);
    top.scale.set(0.95, 1.05, 1.02);
    top.position.set(0, 0.16, -0.005);
    top.rotation.x = -0.18;
    headPivot.add(top);
    const fringe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.045, 0.06), hairM);
    fringe.position.set(0.015, 0.265, 0.1);
    fringe.rotation.set(-0.5, 0, -0.12);
    headPivot.add(fringe);
  }
  if (longHair) {
    const back = new THREE.Mesh(new THREE.CapsuleGeometry(0.13, 0.22, 4, 12), hairM);
    back.scale.set(1.1, 1, 0.55);
    back.position.set(0, 0.03, -0.08);
    headPivot.add(back);
    for (const sx of [-0.12, 0.12]) {
      const side = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.2, 4, 8), hairM);
      side.position.set(sx, 0.05, 0.02);
      headPivot.add(side);
    }
  }
  if (beard) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 10, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45), hairM);
    b.position.set(0, 0.13, 0.012);
    b.scale.set(0.95, 1.05, 1.02);
    headPivot.add(b);
    const moust = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.018, 0.02), hairM);
    moust.position.set(0, 0.112, 0.148);
    headPivot.add(moust);
  }
  if (glasses) {
    const frameM = M(0x111111, { roughness: 0.3, metalness: 0.4 });
    const lensM = new THREE.MeshStandardMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.35, roughness: 0.1 });
    for (const sx of [-0.05, 0.05]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.033, 0.006, 6, 16), frameM);
      rim.position.set(sx, 0.17, 0.152);
      headPivot.add(rim);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.031, 14), lensM);
      lens.position.set(sx, 0.17, 0.153);
      headPivot.add(lens);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.008, 0.008), frameM);
    bridge.position.set(0, 0.172, 0.155);
    headPivot.add(bridge);
  }
  if (cap) {
    const capM = M(look.capColor ?? shade(shirt, 0.85), { roughness: 0.75 });
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.162, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), capM);
    crown.position.y = 0.19;
    headPivot.add(crown);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.015, 16, 1, false, -Math.PI / 2, Math.PI), capM);
    brim.scale.set(1, 1, 1.15);
    brim.position.set(0, 0.2, 0.12);
    headPivot.add(brim);
  }
  g.add(headPivot);

  g.traverse((o) => {
    if (o.isMesh) o.castShadow = true;
  });
  g.userData.arms = arms;
  g.userData.legs = legs;
  g.userData.head = headPivot;
  return g;
}
