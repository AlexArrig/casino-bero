import * as THREE from 'three';
import { buildDudu, setDuduTag, faceDuduTag, animateDudu } from './DuduBuilder.js';
import { duduName } from '../CapoCatalog.js';

/**
 * 🚀 Base di lancio di Maffucci Lunare (v6.5.0, gradi XXVII–XXX): sul prato a Est del parcheggio del Maffucci.
 * Piazzale, cartello, baracca del cantiere (interagibile: costruisce il pezzo della settimana), rampa, torre e il
 * Missile Maffucci che cresce un pezzo alla volta (`pieces` in fila come `MISSILE_PARTS`). Solo emissivi, nessuna luce
 * nuova, tele disegnate una volta, collider attivi solo quando la base si vede. Coordinate locali della zona.
 */
export const LUNAR_BASE = { minX: 18, maxX: 34, minZ: 22, maxZ: 38, padX: 27, padZ: 31 };
/** 🧑‍🚀 Centro di addestramento (v6.7.0, dal XXIX): sul prato a Sud della base. */
export const ASTRO_CENTER = { minX: 18, maxX: 34, minZ: 40, maxZ: 52, cfX: 23.5, cfZ: 46 };

function mat(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...extra });
}

function box(parent, w, h, d, x, y, z, m) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y + h / 2, z);
  parent.add(b);
  return b;
}

function flatTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildLunarBase(zone, root, originX = 500) {
  const D = LUNAR_BASE;
  const group = new THREE.Group();
  root.add(group);
  const visible = () => group.visible;
  const PX = D.padX;
  const PZ = D.padZ;

  const concreteM = mat(0x9ca3af, { roughness: 0.95 });
  const steelM = mat(0x475569, { metalness: 0.6, roughness: 0.4 });
  const whiteM = mat(0xf8fafc, { roughness: 0.35, metalness: 0.2 });
  const redM = mat(0xdc2626, { roughness: 0.5 });
  const greenM = mat(0x16a34a, { roughness: 0.45, emissive: 0x052e16, emissiveIntensity: 0.4 });
  const darkM = mat(0x1f2937, { roughness: 0.5, metalness: 0.5 });
  const lampM = new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xfbbf24, emissiveIntensity: 1.4 });

  // Piazzale di cemento (sopra il prato, sotto il parcheggio: quote diverse, niente sfarfallio)
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(D.maxX - D.minX, D.maxZ - D.minZ), concreteM);
  pad.rotation.x = -Math.PI / 2;
  pad.position.set((D.minX + D.maxX) / 2, 0.024, (D.minZ + D.maxZ) / 2);
  group.add(pad);
  // luci a terra lungo il bordo (emissive)
  for (let i = 0; i <= 8; i++) {
    for (const z of [D.minZ + 0.3, D.maxZ - 0.3]) box(group, 0.18, 0.08, 0.18, D.minX + (i * (D.maxX - D.minX)) / 8, 0.02, z, lampM);
  }

  // Cartello all'ingresso del piazzale (verso il parcheggio, guarda −X)
  const signTex = flatTex(512, 160, (g) => {
    g.fillStyle = '#0f172a';
    g.fillRect(0, 0, 512, 160);
    g.strokeStyle = '#facc15';
    g.lineWidth = 6;
    g.strokeRect(6, 6, 500, 148);
    g.fillStyle = '#f8fafc';
    g.textAlign = 'center';
    g.font = 'bold 46px sans-serif';
    g.fillText('🌕 MAFFUCCI LUNARE', 256, 70);
    g.fillStyle = '#facc15';
    g.font = 'bold 28px sans-serif';
    g.fillText('BASE DI LANCIO · VERSILIA', 256, 118);
  });
  const sign = new THREE.Group();
  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1), new THREE.MeshStandardMaterial({ map: signTex, emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: 0.6 }));
  signFace.rotation.y = -Math.PI / 2;
  signFace.position.set(-0.06, 0, 0);
  sign.add(signFace);
  box(sign, 0.1, 1.15, 3.35, 0, -0.58, 0, darkM);
  box(sign, 0.12, 1.9, 0.12, 0, -2.3, -1.4, steelM);
  box(sign, 0.12, 1.9, 0.12, 0, -2.3, 1.4, steelM);
  sign.position.set(D.minX + 0.3, 2.3, D.minZ + 3);
  group.add(sign);
  zone._col(D.minX + 0.2, D.minX + 0.4, D.minZ + 1.5, D.minZ + 4.5, { isActive: visible });

  // Baracca del cantiere: tavolo con il progetto (interagibile)
  const hut = new THREE.Group();
  box(hut, 3, 2.6, 2.2, 0, 0, 0, mat(0xf59e0b, { roughness: 0.7 }));
  box(hut, 3.2, 0.12, 2.4, 0, 2.6, 0, darkM);
  const planTex = flatTex(256, 160, (g) => {
    g.fillStyle = '#1e3a8a';
    g.fillRect(0, 0, 256, 160);
    g.strokeStyle = '#bfdbfe';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(128, 18);
    g.lineTo(150, 60);
    g.lineTo(150, 128);
    g.lineTo(106, 128);
    g.lineTo(106, 60);
    g.closePath();
    g.stroke();
    g.strokeRect(96, 128, 64, 14);
    g.fillStyle = '#bfdbfe';
    g.font = '14px monospace';
    g.fillText('MISSILE MAFFUCCI', 10, 154);
  });
  const plan = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.8), new THREE.MeshStandardMaterial({ map: planTex, emissive: 0xffffff, emissiveMap: planTex, emissiveIntensity: 0.5 }));
  plan.rotation.y = -Math.PI / 2;
  plan.position.set(-1.52, 1.5, 0);
  hut.add(plan);
  box(hut, 0.8, 0.9, 1.4, -2, 0, 0, darkM); // tavolo
  hut.position.set(D.minX + 3.5, 0, D.maxZ - 3);
  group.add(hut);
  const hutHit = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.6, 2.2), new THREE.MeshBasicMaterial({ visible: false }));
  hutHit.position.set(D.minX + 1.5, 0.8, D.maxZ - 3);
  group.add(hutHit);
  zone._interact([hutHit, plan], {
    stationType: 'lunar_site',
    name: 'Cantiere del Missile Maffucci',
    getPrompt: (gs, isTouch = false) => (isTouch ? '🚀 Cantiere del missile' : '[E] o [Click] 🚀 Costruisci il pezzo del Missile Maffucci'),
    interact: () => zone.callbacks.onLunarSite?.(),
  });
  zone._col(D.minX + 1.1, D.minX + 5.1, D.maxZ - 4.2, D.maxZ - 1.8, { isActive: visible });

  // I pezzi, in fila come MISSILE_PARTS
  const pieces = [];
  // 1 · rampa
  const rampa = new THREE.Group();
  box(rampa, 7, 1.4, 7, PX, 0, PZ, concreteM);
  box(rampa, 7.2, 0.15, 7.2, PX, 1.4, PZ, steelM);
  box(rampa, 2.6, 1.5, 2.6, PX, 0, PZ, darkM); // fossa dei fumi
  for (const [dx, dz] of [[-3.2, -3.2], [3.2, -3.2], [-3.2, 3.2], [3.2, 3.2]]) box(rampa, 0.3, 0.2, 0.3, PX + dx, 1.55, PZ + dz, lampM);
  group.add(rampa);
  pieces.push(rampa);
  zone._col(PX - 3.5, PX + 3.5, PZ - 3.5, PZ + 3.5, { isActive: () => visible() && rampa.visible });
  // 🚀 Rampa interagibile (v6.8.0): dopo il finale, la gita sulla Luna di oggi
  const padHit = new THREE.Mesh(new THREE.BoxGeometry(7.4, 2, 7.4), new THREE.MeshBasicMaterial({ visible: false }));
  padHit.position.set(PX, 1, PZ);
  group.add(padHit);
  zone._interact(padHit, {
    stationType: 'lunar_pad',
    name: 'Rampa del Missile Maffucci',
    getPrompt: (gs, isTouch = false) =>
      gs?.isMoonFinaleDone?.()
        ? isTouch ? '🌕 Gita sulla Luna' : '[E] o [Click] 🌕 Parti per la Luna col Missile Maffucci'
        : isTouch ? '🚀 Rampa di lancio' : '[E] o [Click] 🚀 Rampa: il Missile Maffucci parte con la Prova del grado XXX',
    interact: () => zone.callbacks.onLaunchPad?.(),
  });
  // 2 · torre di servizio (bianca e rossa), lampeggiante in cima
  const torre = new THREE.Group();
  const TX = PX + 5.2;
  const TH = 22;
  for (const [dx, dz] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) box(torre, 0.22, TH, 0.22, TX + dx, 0, PZ + dz, whiteM);
  for (let y = 1; y < TH; y += 2) box(torre, 2.05, 0.18, 2.05, TX, y, PZ, Math.round(y / 2) % 2 ? redM : whiteM);
  box(torre, 3.3, 0.2, 0.5, TX - 2.1, 14, PZ, steelM); // braccio verso il missile
  box(torre, 3.3, 0.2, 0.5, TX - 2.1, 19, PZ, steelM);
  const beacon = box(torre, 0.5, 0.5, 0.5, TX, TH, PZ, new THREE.MeshStandardMaterial({ color: 0xfecaca, emissive: 0xef4444, emissiveIntensity: 2 }));
  group.add(torre);
  pieces.push(torre);
  zone._col(TX - 1.1, TX + 1.1, PZ - 1.1, PZ + 1.1, { isActive: () => visible() && torre.visible });
  // 3 · motori del primo stadio: quattro ugelli
  const motori = new THREE.Group();
  const bellGeo = new THREE.CylinderGeometry(0.35, 0.6, 1.2, 14, 1, true);
  for (const [dx, dz] of [[-0.65, -0.65], [0.65, -0.65], [-0.65, 0.65], [0.65, 0.65]]) {
    const b = new THREE.Mesh(bellGeo, darkM);
    b.position.set(PX + dx, 2.15, PZ + dz);
    motori.add(b);
  }
  box(motori, 2.6, 0.5, 2.6, PX, 2.75, PZ, steelM);
  group.add(motori);
  pieces.push(motori);
  // 4–6 · serbatoi, primo e secondo stadio (corpo bianco con la scritta)
  const bodyTex = flatTex(512, 128, (g) => {
    g.fillStyle = '#f8fafc';
    g.fillRect(0, 0, 512, 128);
    g.fillStyle = '#15803d';
    g.font = 'bold 70px sans-serif';
    g.textAlign = 'center';
    g.fillText('MAFFUCCI', 256, 90);
  });
  bodyTex.wrapS = THREE.RepeatWrapping;
  const bodyM = new THREE.MeshStandardMaterial({ color: 0xffffff, map: bodyTex, roughness: 0.35, emissive: 0x111111 });
  const cyl = (parent, r, h, y, m) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20), m);
    c.position.set(PX, y + h / 2, PZ);
    parent.add(c);
    return c;
  };
  const serbatoi = new THREE.Group();
  cyl(serbatoi, 1.35, 3, 3, whiteM);
  cyl(serbatoi, 1.37, 0.25, 5.8, greenM);
  group.add(serbatoi);
  pieces.push(serbatoi);
  const stadio1 = new THREE.Group();
  cyl(stadio1, 1.35, 5, 6.05, bodyM);
  cyl(stadio1, 1.37, 0.2, 11, darkM);
  group.add(stadio1);
  pieces.push(stadio1);
  const stadio2 = new THREE.Group();
  cyl(stadio2, 1.1, 4.2, 11.2, whiteM);
  cyl(stadio2, 1.12, 0.3, 13.4, greenM);
  group.add(stadio2);
  pieces.push(stadio2);
  // 7 · computer di bordo (anello con le lucine)
  const computer = new THREE.Group();
  cyl(computer, 1.15, 0.6, 15.4, darkM);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    box(computer, 0.14, 0.14, 0.14, PX + Math.cos(a) * 1.16, 15.62, PZ + Math.sin(a) * 1.16, lampM);
  }
  group.add(computer);
  pieces.push(computer);
  // 8 · capsula (cono)
  const capsula = new THREE.Group();
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.6, 20), whiteM);
  cone.position.set(PX, 17.6, PZ);
  capsula.add(cone);
  box(capsula, 0.5, 0.5, 0.05, PX - 0.3, 16.9, PZ - 0.86, new THREE.MeshStandardMaterial({ color: 0x93c5fd, emissive: 0x3b82f6, emissiveIntensity: 0.8 }));
  group.add(capsula);
  pieces.push(capsula);
  // 9 · scudo termico (fascia scura sotto la capsula)
  const scudo = new THREE.Group();
  cyl(scudo, 1.18, 0.35, 16.0, mat(0x44403c, { roughness: 0.9 }));
  group.add(scudo);
  pieces.push(scudo);
  // 10 · paracadute (cappuccio arancione in cima)
  const paracadute = new THREE.Group();
  const chute = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.32, 0.6, 12), mat(0xf97316, { emissive: 0x7c2d12, emissiveIntensity: 0.4 }));
  chute.position.set(PX, 19.2, PZ);
  paracadute.add(chute);
  group.add(paracadute);
  pieces.push(paracadute);
  // 🚀 Lancio (v6.8.0): dal motore in su il missile sta in un gruppo che si alza; fiamma e fumo solo durante il lancio
  const lift = new THREE.Group();
  group.add(lift);
  for (const p of pieces.slice(2)) lift.add(p);
  const flameM = new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
  const flameCoreM = new THREE.MeshBasicMaterial({ color: 0xfff7cc, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
  const flame = new THREE.Group();
  const f1 = new THREE.Mesh(new THREE.ConeGeometry(1.2, 6, 16, 1, true), flameM);
  f1.rotation.x = Math.PI;
  f1.position.y = -1.4;
  flame.add(f1);
  const f2 = new THREE.Mesh(new THREE.ConeGeometry(0.6, 3.5, 12, 1, true), flameCoreM);
  f2.rotation.x = Math.PI;
  f2.position.y = -0.2;
  flame.add(f2);
  flame.position.set(PX, 1.6, PZ);
  flame.visible = false;
  lift.add(flame);
  const smokeGeo = new THREE.SphereGeometry(1, 10, 8);
  const smoke = [];
  for (let i = 0; i < 26; i++) {
    const m = new THREE.Mesh(smokeGeo, new THREE.MeshBasicMaterial({ color: 0xe5e7eb, transparent: true, opacity: 0, depthWrite: false }));
    m.visible = false;
    m.userData = { age: 99, vx: 0, vz: 0 };
    group.add(m);
    smoke.push(m);
  }
  let smokeAcc = 0;
  let smokeNext = 0;
  /** t = secondi dalla partenza (null = fermo sulla rampa). Restituisce la quota del missile. */
  const setLaunch = (t, dt = 0) => {
    if (t == null) {
      lift.position.y = 0;
      flame.visible = false;
      for (const m of smoke) m.visible = false;
      return 0;
    }
    const ignite = t > -1.2;
    const rise = Math.max(0, t);
    lift.position.y = 0.5 * 3.4 * rise * rise;
    flame.visible = ignite;
    if (ignite) {
      const k = 0.85 + Math.random() * 0.3;
      flame.scale.set(k, (rise > 0 ? 1.4 : 0.7) * k + Math.min(1.5, rise * 0.4), k);
      smokeAcc += dt;
      while (smokeAcc > 0.05 && lift.position.y < 40) {
        smokeAcc -= 0.05;
        const m = smoke[smokeNext++ % smoke.length];
        const a = Math.random() * Math.PI * 2;
        m.userData = { age: 0, vx: Math.cos(a) * (2 + Math.random() * 3), vz: Math.sin(a) * (2 + Math.random() * 3) };
        m.position.set(PX, 0.8 + Math.min(lift.position.y, 6), PZ);
        m.visible = true;
      }
    }
    for (const m of smoke) {
      if (!m.visible) continue;
      const u = m.userData;
      u.age += dt;
      if (u.age > 3.2) {
        m.visible = false;
        continue;
      }
      m.position.x += u.vx * dt;
      m.position.z += u.vz * dt;
      m.position.y += dt * 0.6;
      const sc = 1 + u.age * 1.6;
      m.scale.set(sc, sc * 0.75, sc);
      m.material.opacity = 0.55 * (1 - u.age / 3.2);
    }
    return lift.position.y;
  };

  // 🥇 Cartellone d'oro (v6.6.0, Prova 'primo' firmata): sul lato Est del piazzale, guarda il parcheggio (−X)
  const trophy = new THREE.Group();
  const goldM = mat(0xfacc15, { metalness: 0.8, roughness: 0.3, emissive: 0x854d0e, emissiveIntensity: 0.5 });
  const boardTex = flatTex(512, 256, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, '#1c1917');
    gr.addColorStop(1, '#0c0a09');
    g.fillStyle = gr;
    g.fillRect(0, 0, 512, 256);
    g.strokeStyle = '#facc15';
    g.lineWidth = 8;
    g.strokeRect(8, 8, 496, 240);
    g.textAlign = 'center';
    g.fillStyle = '#facc15';
    g.font = 'bold 64px sans-serif';
    g.fillText('🥇 IL BERÒ', 256, 100);
    g.fillStyle = '#f8fafc';
    g.font = 'bold 34px sans-serif';
    g.fillText('L’UOMO PIÙ RICCO', 256, 158);
    g.fillText('DEL MONDO', 256, 202);
  });
  const boardFace = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 2.2), new THREE.MeshStandardMaterial({ map: boardTex, emissive: 0xffffff, emissiveMap: boardTex, emissiveIntensity: 0.7 }));
  boardFace.rotation.y = -Math.PI / 2;
  boardFace.position.set(-0.08, 0, 0);
  trophy.add(boardFace);
  box(trophy, 0.12, 2.45, 4.65, 0, -1.22, 0, goldM);
  box(trophy, 0.16, 3.2, 0.16, 0, -4.4, -1.8, goldM);
  box(trophy, 0.16, 3.2, 0.16, 0, -4.4, 1.8, goldM);
  trophy.position.set(D.maxX - 0.4, 4.4, D.minZ + 3.2);
  group.add(trophy);
  trophy.visible = false;
  zone._col(D.maxX - 0.5, D.maxX - 0.3, D.minZ + 1.3, D.minZ + 5.1, { isActive: () => visible() && trophy.visible });

  // 🧑‍🚀 Centro di addestramento (v6.7.0): piazzola, centrifuga che gira, hangar con l'insegna, banco dell'istruttore, 3 astronauti
  const C = ASTRO_CENTER;
  const astro = new THREE.Group();
  group.add(astro);
  const astroVisible = () => visible() && astro.visible;
  const cPad = new THREE.Mesh(new THREE.PlaneGeometry(C.maxX - C.minX, C.maxZ - C.minZ), concreteM);
  cPad.rotation.x = -Math.PI / 2;
  cPad.position.set((C.minX + C.maxX) / 2, 0.024, (C.minZ + C.maxZ) / 2);
  astro.add(cPad);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(4.1, 4.1, 0.2, 32), mat(0x1e3a8a, { roughness: 0.5 }));
  ring.position.set(C.cfX, 0.1, C.cfZ);
  astro.add(ring);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 2.4, 16), steelM);
  hub.position.set(C.cfX, 1.3, C.cfZ);
  astro.add(hub);
  const arm = new THREE.Group();
  arm.position.set(C.cfX, 2.3, C.cfZ);
  box(arm, 6.6, 0.28, 0.4, 0, -0.14, 0, whiteM);
  const gondola = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 12), mat(0xf8fafc, { metalness: 0.3, roughness: 0.3 }));
  gondola.position.set(3.2, -0.2, 0);
  arm.add(gondola);
  const gWin = new THREE.Mesh(new THREE.CircleGeometry(0.32, 14), new THREE.MeshStandardMaterial({ color: 0x93c5fd, emissive: 0x3b82f6, emissiveIntensity: 0.9 }));
  gWin.position.set(3.2, -0.2, 0.76);
  arm.add(gWin);
  box(arm, 0.9, 0.9, 0.9, -3.2, -0.6, 0, redM); // contrappeso
  astro.add(arm);
  zone._col(C.cfX - 0.8, C.cfX + 0.8, C.cfZ - 0.8, C.cfZ + 0.8, { isActive: astroVisible });
  // hangar sul lato Est, aperto verso Ovest
  const hangarM = mat(0xe2e8f0, { roughness: 0.7 });
  box(astro, 5, 4.2, 0.25, 31.5, 0, C.minZ + 1.2, hangarM);
  box(astro, 5, 4.2, 0.25, 31.5, 0, C.maxZ - 1.2, hangarM);
  box(astro, 0.25, 4.2, C.maxZ - C.minZ - 2.4, C.maxX - 0.5, 0, (C.minZ + C.maxZ) / 2, hangarM);
  box(astro, 5.4, 0.25, C.maxZ - C.minZ - 2, 31.5, 4.2, (C.minZ + C.maxZ) / 2, darkM);
  zone._col(29, 34, C.minZ + 1, C.minZ + 1.4, { isActive: astroVisible });
  zone._col(29, 34, C.maxZ - 1.4, C.maxZ - 1, { isActive: astroVisible });
  zone._col(C.maxX - 0.7, C.maxX - 0.3, C.minZ + 1, C.maxZ - 1, { isActive: astroVisible });
  const cSignTex = flatTex(512, 128, (g) => {
    g.fillStyle = '#0f172a';
    g.fillRect(0, 0, 512, 128);
    g.strokeStyle = '#60a5fa';
    g.lineWidth = 6;
    g.strokeRect(6, 6, 500, 116);
    g.fillStyle = '#f8fafc';
    g.textAlign = 'center';
    g.font = 'bold 31px sans-serif';
    g.fillText('🧑‍🚀 CENTRO DI ADDESTRAMENTO', 256, 58);
    g.fillStyle = '#93c5fd';
    g.font = 'bold 26px sans-serif';
    g.fillText('MAFFUCCI LUNARE', 256, 102);
  });
  const cSign = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.15), new THREE.MeshStandardMaterial({ map: cSignTex, emissive: 0xffffff, emissiveMap: cSignTex, emissiveIntensity: 0.6 }));
  cSign.rotation.y = -Math.PI / 2;
  cSign.position.set(28.95, 4.9, (C.minZ + C.maxZ) / 2);
  astro.add(cSign);
  // banco dell'istruttore (interagibile): addestra l'astronauta più indietro
  const desk = new THREE.Group();
  box(desk, 1.6, 0.95, 0.8, 0, 0, 0, darkM);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.6), new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x22d3ee, emissiveIntensity: 0.6 }));
  scr.position.set(0, 1.35, -0.2);
  scr.rotation.x = -0.25;
  desk.add(scr);
  desk.position.set(27.2, 0, C.maxZ - 3);
  desk.rotation.y = Math.PI;
  astro.add(desk);
  const deskHit = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.6, 1.2), new THREE.MeshBasicMaterial({ visible: false }));
  deskHit.position.set(27.2, 0.8, C.maxZ - 3);
  astro.add(deskHit);
  zone._interact([deskHit, scr], {
    stationType: 'astro_train',
    name: 'Banco dell’istruttore',
    getPrompt: (gs, isTouch = false) => (isTouch ? '🧑‍🚀 Addestramento' : '[E] o [Click] 🧑‍🚀 Addestra un Dudu astronauta'),
    interact: () => zone.callbacks.onAstroTrain?.(),
  });
  zone._col(26.3, 28.1, C.maxZ - 3.45, C.maxZ - 2.55, { isActive: astroVisible });
  // i 3 astronauti in fila davanti all'hangar, col casco a bolla (rifatti solo quando cambia l'equipaggio)
  const crewGroup = new THREE.Group();
  astro.add(crewGroup);
  const helmetM = new THREE.MeshStandardMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0.1, depthWrite: false });
  const collarM = mat(0xf8fafc, { roughness: 0.4 });
  let crewKey = '';
  let crewModels = [];
  const disposeCrew = () => {
    for (const d of crewModels) {
      crewGroup.remove(d);
      d.traverse((o) => {
        if (o.isMesh) {
          o.geometry?.dispose?.();
          if (o.material !== helmetM && o.material !== collarM) (Array.isArray(o.material) ? o.material : [o.material]).forEach((mm) => { mm.map?.dispose?.(); mm.dispose?.(); });
        }
      });
    }
    crewModels = [];
  };
  const syncCrew = (a) => {
    const key = a ? a.crew.map((x) => x.n + ':' + x.level).join(',') : '';
    if (key === crewKey) return;
    crewKey = key;
    disposeCrew();
    if (!a) return;
    a.crew.forEach((x, i) => {
      const d = buildDudu(x.n, { look: 0 });
      const head = d.userData.head;
      if (head) {
        const bubble = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), helmetM);
        head.add(bubble);
      }
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 8, 16), collarM);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 1.5;
      d.add(collar);
      d.position.set(27.4, 0, C.minZ + 3 + i * 1.5);
      d.rotation.y = -Math.PI / 2;
      setDuduTag(d, duduName(x.n).toUpperCase(), '🧑‍🚀 Astronauta · Lv.' + x.level);
      crewGroup.add(d);
      crewModels.push(d);
    });
  };
  astro.visible = false;
  let inCenter = false;
  let astroT = 0;

  let inside = false;
  let open = false;
  let blinkT = 0;
  const handle = {
    group,
    pieces,
    trophy,
    setLaunch,
    pad: { x: PX, z: PZ },
    astro,
    /** Stato dalla partita (da MaffucciZone.syncCapo). */
    sync(gs) {
      const st = gs?.getMoonStatus?.() || null;
      open = Boolean(st?.missile);
      group.visible = open;
      const built = st?.missile?.built || 0;
      pieces.forEach((p, i) => {
        p.visible = i < built;
      });
      trophy.visible = Boolean(gs?.empire?.acq?.primo?.done);
      astro.visible = open && Boolean(st?.astro);
      syncCrew(astro.visible ? st.astro : null);
      return st;
    },
    update(dt, playerPos) {
      if (!open || !playerPos) return;
      if (pieces[1].visible) {
        blinkT += dt;
        beacon.visible = blinkT % 1.4 < 0.7;
      }
      const x = playerPos.x - originX;
      const z = playerPos.z;
      if (astro.visible) {
        astroT += dt;
        arm.rotation.y += dt * 1.6;
        for (const d of crewModels) {
          animateDudu(d, astroT, 'cards');
          faceDuduTag(d, playerPos);
        }
        const inC = x > C.minX && x < C.maxX && z > C.minZ && z < C.maxZ;
        if (inC && !inCenter) zone.callbacks.onAstroCenter?.();
        inCenter = inC;
      }
      const now = x > D.minX && x < D.maxX && z > D.minZ && z < D.maxZ;
      if (now && !inside) zone.callbacks.onLunarBase?.();
      inside = now;
    },
  };
  group.visible = false;
  return handle;
}
