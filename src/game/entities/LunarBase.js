import * as THREE from 'three';

/**
 * 🚀 Base di lancio di Maffucci Lunare (v6.5.0, gradi XXVII–XXX): sul prato a Est del parcheggio del Maffucci.
 * Piazzale, cartello, baracca del cantiere (interagibile: costruisce il pezzo della settimana), rampa, torre e il
 * Missile Maffucci che cresce un pezzo alla volta (`pieces` in fila come `MISSILE_PARTS`). Solo emissivi, nessuna luce
 * nuova, tele disegnate una volta, collider attivi solo quando la base si vede. Coordinate locali della zona.
 */
export const LUNAR_BASE = { minX: 18, maxX: 34, minZ: 22, maxZ: 38, padX: 27, padZ: 31 };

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

  let inside = false;
  let open = false;
  let blinkT = 0;
  const handle = {
    group,
    pieces,
    trophy,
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
      const now = x > D.minX && x < D.maxX && z > D.minZ && z < D.maxZ;
      if (now && !inside) zone.callbacks.onLunarBase?.();
      inside = now;
    },
  };
  group.visible = false;
  return handle;
}
