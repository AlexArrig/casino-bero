import * as THREE from 'three';

/**
 * 📈 Sede di Maffucci S.p.A. (v5.128.0, gradi XXI–XXV): palazzo di vetro dove c'era l'ufficio vendite di
 * Serre Globali, davanti al parcheggio verso gli uffici. Dentro il tabellone di MAFF su canvas (ridisegnato solo
 * quando cambia il prezzo: nessun ciclo, niente shadowBlur) e un pezzo per grado. Solo emissivi, nessuna luce nuova,
 * collider attivi solo quando la Sede si vede. Coordinate locali della zona del Maffucci.
 */
export const SPA_HQ = { minX: 37, maxX: 51, minZ: 19, maxZ: 31, h: 7, doorZ: 25, doorW: 2.6 };

const BW = 512;
const BH = 256;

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

export function buildSpaHQ(zone, root, originX = 500) {
  const D = SPA_HQ;
  const group = new THREE.Group();
  root.add(group);
  const cx = (D.minX + D.maxX) / 2;
  const cz = (D.minZ + D.maxZ) / 2;
  const W = D.maxX - D.minX;
  const L = D.maxZ - D.minZ;
  const visible = () => group.visible;
  const col = (a, b, c, d) => zone._col(a, b, c, d, { isActive: visible });

  const glassM = new THREE.MeshPhysicalMaterial({ color: 0x7dd3fc, roughness: 0.08, metalness: 0.3, clearcoat: 1, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide, emissive: 0x0c4a6e, emissiveIntensity: 0.25 });
  const frameM = mat(0x1e293b, { metalness: 0.7, roughness: 0.3 });
  const slabM = mat(0xe2e8f0, { roughness: 0.5 });

  // Pavimento (moquette blu) e piazzale davanti
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, L), mat(0x1e3a8a, { roughness: 1 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(cx, 0.03, cz);
  group.add(floor);
  const plaza = new THREE.Mesh(new THREE.PlaneGeometry(3, 6), mat(0xcbd5e1, { roughness: 0.9 }));
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.set(D.minX - 1.5, 0.028, D.doorZ);
  group.add(plaza);

  // Vetrate: una lastra per lato (porta sul lato Ovest, verso il parcheggio)
  const pane = (w, x, z, rotY, y = D.h / 2, h = D.h) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glassM);
    p.position.set(x, y, z);
    p.rotation.y = rotY;
    group.add(p);
  };
  pane(W, cx, D.minZ, 0);
  pane(W, cx, D.maxZ, 0);
  pane(L, D.maxX, cz, Math.PI / 2);
  const sideL = (L - D.doorW) / 2;
  pane(sideL, D.minX, D.minZ + sideL / 2, Math.PI / 2);
  pane(sideL, D.minX, D.maxZ - sideL / 2, Math.PI / 2);
  pane(D.doorW, D.minX, D.doorZ, Math.PI / 2, 2.8 + (D.h - 2.8) / 2, D.h - 2.8);
  // Montanti, solaio del primo piano (solo da vedere) e tetto
  for (let x = D.minX; x <= D.maxX + 0.01; x += W / 4) {
    box(group, 0.14, D.h, 0.14, x, 0, D.minZ, frameM);
    box(group, 0.14, D.h, 0.14, x, 0, D.maxZ, frameM);
  }
  for (let z = D.minZ + L / 4; z < D.maxZ - 0.01; z += L / 4) {
    box(group, 0.14, D.h, 0.14, D.maxX, 0, z, frameM);
    if (Math.abs(z - D.doorZ) > D.doorW / 2 + 0.1) box(group, 0.14, D.h, 0.14, D.minX, 0, z, frameM);
  }
  box(group, W + 0.2, 0.18, L + 0.2, cx, 3.5, cz, slabM).material = mat(0xcbd5e1, { transparent: true, opacity: 0.85 });
  box(group, W + 0.4, 0.3, L + 0.4, cx, D.h, cz, frameM);
  box(group, 0.2, 0.2, D.doorW + 0.4, D.minX, 2.8, D.doorZ, frameM);

  // Insegna sopra la porta
  const signTex = flatTex(1024, 192, (g) => {
    g.fillStyle = '#0f172a';
    g.fillRect(0, 0, 1024, 192);
    g.fillStyle = '#facc15';
    g.fillRect(0, 160, 1024, 8);
    g.fillStyle = '#f8fafc';
    g.textAlign = 'center';
    g.font = 'bold 92px sans-serif';
    g.fillText('MAFFUCCI S.p.A.', 512, 108);
    g.font = '30px sans-serif';
    g.fillStyle = '#7dd3fc';
    g.fillText('MAFF · Wall Street, New York · Versilia', 512, 150);
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.35), new THREE.MeshStandardMaterial({ map: signTex, emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: 0.6 }));
  sign.position.set(D.minX - 0.12, 5.6, D.doorZ);
  sign.rotation.y = -Math.PI / 2;
  group.add(sign);

  // Arredo: reception, scrivanie, piante dei Dudu
  box(group, 0.8, 1.05, 3.2, D.minX + 3.2, 0, D.doorZ, mat(0xf8fafc));
  box(group, 0.82, 0.06, 3.3, D.minX + 3.2, 1.05, D.doorZ, mat(0xfacc15, { metalness: 0.6, roughness: 0.3 }));
  col(D.minX + 2.8, D.minX + 3.6, D.doorZ - 1.6, D.doorZ + 1.6);
  const deskM = mat(0x334155);
  const screenM = mat(0x0f172a, { emissive: 0x22c55e, emissiveIntensity: 0.6 });
  for (const [x, z] of [[43.5, 21.6], [46.5, 21.6], [43.5, 28.4], [46.5, 28.4]]) {
    box(group, 1.8, 0.76, 0.9, x, 0, z, deskM);
    box(group, 0.9, 0.5, 0.05, x, 0.76, z + (z < cz ? -0.3 : 0.3), screenM);
    col(x - 0.9, x + 0.9, z - 0.45, z + 0.45);
  }
  const potM = mat(0x92400e);
  const leafM = mat(0x16a34a, { emissive: 0x052e16, emissiveIntensity: 0.3 });
  for (const [x, z] of [[D.minX + 0.6, D.minZ + 0.6], [D.minX + 0.6, D.maxZ - 0.6], [D.maxX - 0.6, D.minZ + 0.6], [D.maxX - 0.6, D.maxZ - 0.6]]) {
    box(group, 0.5, 0.45, 0.5, x, 0, z, potM);
    const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 0), leafM);
    leaf.position.set(x, 0.95, z);
    group.add(leaf);
  }

  // Tabellone di MAFF sul muro Est, dentro (guarda −X)
  const boardCanvas = document.createElement('canvas');
  boardCanvas.width = BW;
  boardCanvas.height = BH;
  const boardTex = new THREE.CanvasTexture(boardCanvas);
  boardTex.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), new THREE.MeshStandardMaterial({ map: boardTex, emissive: 0xffffff, emissiveMap: boardTex, emissiveIntensity: 0.85 }));
  board.position.set(D.maxX - 0.15, 2.9, cz);
  board.rotation.y = -Math.PI / 2;
  group.add(board);
  box(group, 0.1, 3.3, 6.3, D.maxX - 0.1, 1.25, cz, frameM);
  zone._interact([board], {
    stationType: 'spa_board',
    name: 'Tabellone di MAFF',
    getPrompt: (gs, isTouch = false) => (isTouch ? '📈 Borsa di MAFF' : '[E] o [Click] 📈 Apri la Borsa di MAFF'),
    interact: () => zone.callbacks.onSpaBoard?.(),
  });
  let lastKey = '';
  const drawBoard = (s) => {
    const key = s ? `${s.listed}|${s.price}|${s.history.length}|${s.shares}` : 'off';
    if (key === lastKey) return;
    lastKey = key;
    const g = boardCanvas.getContext('2d');
    g.fillStyle = '#020617';
    g.fillRect(0, 0, BW, BH);
    g.fillStyle = '#f8fafc';
    g.textAlign = 'left';
    g.font = 'bold 34px monospace';
    g.fillText('MAFF', 22, 48);
    g.font = '18px monospace';
    g.fillStyle = '#94a3b8';
    g.fillText('MAFFUCCI S.p.A. · WALL STREET', 118, 46);
    if (!s?.listed) {
      g.fillStyle = '#facc15';
      g.textAlign = 'center';
      g.font = 'bold 30px sans-serif';
      g.fillText('IN ATTESA DELLA QUOTAZIONE', BW / 2, 140);
      g.font = '20px sans-serif';
      g.fillStyle = '#cbd5e1';
      g.fillText('🔔 Suona la campanella di Wall Street', BW / 2, 180);
    } else {
      const h = s.history.length > 1 ? s.history : [s.price, s.price];
      const up = s.change >= 0;
      const colr = up ? '#22c55e' : '#ef4444';
      g.textAlign = 'right';
      g.font = 'bold 52px monospace';
      g.fillStyle = colr;
      g.fillText(s.price.toFixed(1).replace('.', ','), BW - 22, 58);
      g.font = 'bold 20px monospace';
      g.fillText(`${up ? '▲' : '▼'} ${Math.abs(s.change).toFixed(1).replace('.', ',')}%`, BW - 22, 84);
      const min = Math.min(...h);
      const max = Math.max(...h);
      const span = Math.max(4, max - min);
      const x0 = 24;
      const x1 = BW - 24;
      const y0 = 110;
      const y1 = 216;
      const px = (i) => x0 + (i * (x1 - x0)) / (h.length - 1);
      const py = (v) => y1 - ((v - (min - span * 0.1)) / (span * 1.2)) * (y1 - y0);
      g.strokeStyle = '#1e293b';
      g.lineWidth = 1;
      for (let i = 0; i <= 3; i += 1) {
        g.beginPath();
        g.moveTo(x0, y0 + (i * (y1 - y0)) / 3);
        g.lineTo(x1, y0 + (i * (y1 - y0)) / 3);
        g.stroke();
      }
      g.strokeStyle = colr;
      g.lineWidth = 4;
      g.beginPath();
      h.forEach((v, i) => (i ? g.lineTo(px(i), py(v)) : g.moveTo(px(i), py(v))));
      g.stroke();
      g.textAlign = 'left';
      g.font = '17px sans-serif';
      g.fillStyle = '#e2e8f0';
      g.fillText(`Il Berò ${s.shares}% · Cooperativa dei Dudu ${s.coop}%`, 24, 244);
    }
    boardTex.needsUpdate = true;
  };

  // Pezzi per grado (visibili a Prova finita)
  const pieces = {};
  // 🔔 XXI: la campanella d'oro, copia di quella di Wall Street, su un piedistallo accanto alla reception
  const bell = new THREE.Group();
  box(bell, 0.6, 1.0, 0.6, 0, 0, 0, mat(0x0f172a, { metalness: 0.5 }));
  const cup = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xfacc15, { metalness: 0.9, roughness: 0.2, emissive: 0x854d0e, emissiveIntensity: 0.5, side: THREE.DoubleSide }));
  cup.position.y = 1.35;
  bell.add(cup);
  box(bell, 0.06, 0.3, 0.06, 0, 1.6, 0, mat(0xfacc15, { metalness: 0.9, roughness: 0.2 }));
  bell.position.set(D.minX + 3.2, 0, D.doorZ - 3.2);
  group.add(bell);
  col(D.minX + 2.9, D.minX + 3.5, D.doorZ - 3.5, D.doorZ - 2.9);
  pieces.quotazione = bell;

  // 🪑 XXII: la sala dei soci, un tavolo lungo al centro con 21 posti (visibile dal XXII, dopo la quotazione)
  const sala = new THREE.Group();
  const tableM = mat(0x78350f, { roughness: 0.5 });
  box(sala, 3.2, 0.78, 1.4, 45, 0, 25, tableM);
  box(sala, 3.26, 0.05, 1.46, 45, 0.78, 25, mat(0x14532d, { roughness: 0.9 }));
  const chairM = mat(0x0f766e);
  for (let i = 0; i < 4; i += 1) {
    const x = 43.8 + i * 0.8;
    for (const z of [23.9, 26.1]) {
      box(sala, 0.46, 0.45, 0.46, x, 0, z, chairM);
      box(sala, 0.46, 0.55, 0.08, x, 0.45, z + (z < 25 ? -0.22 : 0.22), chairM);
    }
  }
  const salaTex = flatTex(256, 64, (g) => {
    g.fillStyle = '#064e3b';
    g.fillRect(0, 0, 256, 64);
    g.fillStyle = '#ecfdf5';
    g.font = 'bold 28px sans-serif';
    g.textAlign = 'center';
    g.fillText('SALA DEI SOCI', 128, 42);
  });
  // due facce, così si legge dritto da tutti e due i lati
  const salaSignM = new THREE.MeshStandardMaterial({ map: salaTex, emissive: 0xffffff, emissiveMap: salaTex, emissiveIntensity: 0.5 });
  const salaSign = new THREE.Group();
  for (const turn of [Math.PI / 2, -Math.PI / 2]) {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.3), salaSignM);
    face.rotation.y = turn;
    face.position.x = turn > 0 ? 0.005 : -0.005;
    salaSign.add(face);
  }
  salaSign.position.set(45, 1.05, 25);
  sala.add(salaSign);
  const salaHit = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.2, 1.6), new THREE.MeshBasicMaterial({ visible: false }));
  salaHit.position.set(45, 0.6, 25);
  sala.add(salaHit);
  group.add(sala);
  zone._interact([salaHit, ...salaSign.children], {
    stationType: 'spa_assembly',
    name: 'Sala dei soci',
    getPrompt: (gs, isTouch = false) => (isTouch ? '🪑 Assemblea dei soci' : '[E] o [Click] 🪑 Apri l’assemblea dei soci'),
    interact: () => zone.callbacks.onSpaAssembly?.(),
  });
  zone._col(43.4, 46.6, 24.3, 25.7, { isActive: () => group.visible && sala.visible });
  sala.visible = false;

  // 💶 Pezzo del XXII: l’assegno gigante del primo dividendo, sulla vetrata Nord (guarda +Z)
  const chequeTex = flatTex(512, 192, (g) => {
    g.fillStyle = '#fefce8';
    g.fillRect(0, 0, 512, 192);
    g.strokeStyle = '#15803d';
    g.lineWidth = 8;
    g.strokeRect(8, 8, 496, 176);
    g.fillStyle = '#14532d';
    g.font = 'bold 30px serif';
    g.fillText('MAFFUCCI S.p.A.', 28, 52);
    g.font = '22px serif';
    g.fillText('Ai soci della Cooperativa dei Dudu', 28, 92);
    g.font = 'bold 40px serif';
    g.fillText('IL PRIMO DIVIDENDO', 28, 146);
    g.font = 'italic 20px serif';
    g.textAlign = 'right';
    g.fillText('firmato: il Berò · Dudu Uno', 484, 174);
  });
  const cheque = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.125), new THREE.MeshStandardMaterial({ map: chequeTex, emissive: 0xffffff, emissiveMap: chequeTex, emissiveIntensity: 0.45 }));
  cheque.position.set(45, 2.5, D.minZ + 0.12);
  group.add(cheque);
  pieces.dividendo = cheque;

  // 🗺️ XXIII: mappa del mercato della Versilia sulla vetrata Sud (guarda −Z), ridisegnata solo quando cambia la quota
  const MW = 512;
  const MH = 320;
  const mapCanvas = document.createElement('canvas');
  mapCanvas.width = MW;
  mapCanvas.height = MH;
  const mapTex = new THREE.CanvasTexture(mapCanvas);
  mapTex.colorSpace = THREE.SRGBColorSpace;
  const mapMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.25), new THREE.MeshStandardMaterial({ map: mapTex, emissive: 0xffffff, emissiveMap: mapTex, emissiveIntensity: 0.55 }));
  mapMesh.position.set(45, 2.3, D.maxZ - 0.12);
  mapMesh.rotation.y = Math.PI;
  mapMesh.visible = false;
  group.add(mapMesh);
  // vivai della Versilia: posti fissi lungo la costa, in un ordine fisso (i primi N sono del Maffucci)
  const spots = [];
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 60; i += 1) {
    const t = rnd();
    const coast = 90 + t * 330;
    spots.push({ x: coast + rnd() * 70 - 20, y: 60 + t * 190 + rnd() * 20 - 10, o: rnd() });
  }
  spots.sort((a, b) => a.o - b.o);
  let mapKey = '';
  const drawMap = (market, president = false) => {
    const key = `${market}|${president}`;
    if (key === mapKey) return;
    mapKey = key;
    const g = mapCanvas.getContext('2d');
    g.fillStyle = '#0c4a6e';
    g.fillRect(0, 0, MW, MH);
    g.fillStyle = '#1e293b';
    g.beginPath();
    g.moveTo(MW, 0);
    g.lineTo(150, 0);
    g.lineTo(60, MH);
    g.lineTo(MW, MH);
    g.closePath();
    g.fill();
    g.fillStyle = '#f8fafc';
    g.font = 'bold 24px sans-serif';
    g.textAlign = 'left';
    g.fillText("MERCATO DELLA VERSILIA", 16, 34);
    const mine = Math.round((market / 100) * spots.length);
    spots.forEach((p, i) => {
      g.fillStyle = i < mine ? '#22c55e' : '#94a3b8';
      g.beginPath();
      g.arc(p.x + 40, p.y, 7, 0, Math.PI * 2);
      g.fill();
    });
    g.font = 'bold 22px sans-serif';
    g.fillStyle = '#22c55e';
    g.fillText(`MAFFUCCI ${market}`, 16, MH - 20);
    g.fillStyle = '#cbd5e1';
    g.textAlign = 'right';
    g.fillText(`${president ? 'ALTRI' : 'SERRE GLOBALI'} ${100 - market}`, MW - 16, MH - 20);
    mapTex.needsUpdate = true;
  };
  // 🏆 Pezzo del XXIII: cornice d’oro intorno alla mappa
  const mapFrame = new THREE.Group();
  const goldM = mat(0xd4a017, { metalness: 0.7, roughness: 0.3, emissive: 0x3b2a00 });
  for (const [w, h, x, y] of [[3.8, 0.1, 0, 1.17], [3.8, 0.1, 0, -1.17], [0.1, 2.44, 1.85, 0], [0.1, 2.44, -1.85, 0]]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.06), goldM);
    bar.position.set(x, y, 0);
    mapFrame.add(bar);
  }
  mapFrame.position.copy(mapMesh.position);
  mapFrame.position.z -= 0.02;
  group.add(mapFrame);
  pieces.prezzi = mapFrame;

  // 🔐 Pezzo del XXIV: la cassaforte delle azioni, accanto alla reception (dall’altra parte della campanella)
  const safe = new THREE.Group();
  const steelM = mat(0x475569, { metalness: 0.75, roughness: 0.35 });
  const safeGold = mat(0xd4a017, { metalness: 0.8, roughness: 0.25, emissive: 0x3b2a00 });
  box(safe, 1.1, 1.3, 1.0, 0, 0, 0, steelM);
  const door = box(safe, 0.9, 1.05, 0.05, 0, 0.12, 0.51, mat(0x334155, { metalness: 0.8, roughness: 0.3 }));
  door.castShadow = false;
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.035, 8, 20), safeGold);
  wheel.position.set(0, 0.68, 0.56);
  safe.add(wheel);
  for (let i = 0; i < 3; i += 1) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.03), safeGold);
    spoke.position.copy(wheel.position);
    spoke.rotation.z = (i * Math.PI) / 3;
    safe.add(spoke);
  }
  const plateTex = flatTex(256, 64, (g) => {
    g.fillStyle = '#d4a017';
    g.fillRect(0, 0, 256, 64);
    g.fillStyle = '#1c1917';
    g.font = 'bold 26px serif';
    g.textAlign = 'center';
    g.fillText('51% · VERSILIA', 128, 42);
  });
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.15), new THREE.MeshStandardMaterial({ map: plateTex, emissive: 0xffffff, emissiveMap: plateTex, emissiveIntensity: 0.35 }));
  plate.position.set(0, 1.08, 0.54);
  safe.add(plate);
  safe.position.set(D.minX + 3.2, 0, D.doorZ + 3.5);
  safe.rotation.y = Math.PI / 2; // porta verso l’interno (+X)
  group.add(safe);
  pieces.scalata = safe;
  zone._col(D.minX + 2.65, D.minX + 3.75, D.doorZ + 2.95, D.doorZ + 4.05, { isActive: () => group.visible && safe.visible });

  // 📺 Pezzo del XXV (finale): il maxischermo di Times Square sul tetto, verso l’ingresso (−X); disegnato una volta, solo emissivo
  const tsTex = flatTex(1024, 384, (g) => {
    const grad = g.createLinearGradient(0, 0, 1024, 0);
    grad.addColorStop(0, '#052e16');
    grad.addColorStop(1, '#0c4a6e');
    g.fillStyle = grad;
    g.fillRect(0, 0, 1024, 384);
    g.strokeStyle = '#facc15';
    g.lineWidth = 10;
    g.strokeRect(10, 10, 1004, 364);
    g.fillStyle = '#facc15';
    g.textAlign = 'center';
    g.font = 'bold 54px sans-serif';
    g.fillText('TIMES SQUARE · NEW YORK', 512, 80);
    g.fillStyle = '#f8fafc';
    g.font = 'bold 118px sans-serif';
    g.fillText('MAFFUCCI S.p.A.', 512, 210);
    g.fillStyle = '#4ade80';
    g.font = 'bold 66px sans-serif';
    g.fillText('MAFF ▲  ·  S&P 500', 512, 310);
  });
  const screenGroup = new THREE.Group();
  const ts = new THREE.Mesh(new THREE.PlaneGeometry(9, 3.375), new THREE.MeshStandardMaterial({ map: tsTex, emissive: 0xffffff, emissiveMap: tsTex, emissiveIntensity: 0.75 }));
  ts.rotation.y = -Math.PI / 2;
  screenGroup.add(ts);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.6, 9.3), mat(0x0f172a, { metalness: 0.6, roughness: 0.4 }));
  back.position.x = 0.15;
  screenGroup.add(back);
  for (const z of [-3.6, 3.6]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.4, 0.2), mat(0x1e293b, { metalness: 0.7 }));
    leg.position.set(0.15, -2.4, z);
    screenGroup.add(leg);
  }
  screenGroup.position.set(D.minX + 2.2, D.h + 2.5, D.doorZ);
  group.add(screenGroup);
  pieces.gruppo = screenGroup;

  // 📰 Pezzo del XXVI (Maffucci Lunare, v6.4.0): la copertina della classifica dei più ricchi, incorniciata sul muro Est accanto al tabellone
  const coverTex = flatTex(256, 352, (g) => {
    g.fillStyle = '#fef3c7';
    g.fillRect(0, 0, 256, 352);
    g.fillStyle = '#b45309';
    g.fillRect(0, 0, 256, 58);
    g.fillStyle = '#fff7ed';
    g.textAlign = 'center';
    g.font = 'bold 26px serif';
    g.fillText('I PIÙ RICCHI', 128, 28);
    g.font = '15px serif';
    g.fillText('DEL MONDO', 128, 48);
    // il Berò in giacca, stilizzato
    g.fillStyle = '#1e293b';
    g.fillRect(78, 190, 100, 120);
    g.fillStyle = '#f1c27d';
    g.beginPath();
    g.arc(128, 150, 40, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#16a34a';
    g.fillRect(120, 200, 16, 70);
    g.fillStyle = '#7c2d12';
    g.font = 'bold 30px serif';
    g.fillText('IL BERÒ', 128, 92);
    g.font = 'italic 15px serif';
    g.fillText('«Tutto merito dei Dudu»', 128, 336);
  });
  const coverGroup = new THREE.Group();
  const cover = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.06), new THREE.MeshStandardMaterial({ map: coverTex, emissive: 0xffffff, emissiveMap: coverTex, emissiveIntensity: 0.45 }));
  coverGroup.add(cover);
  const coverFrame = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.26, 0.06), mat(0xd4a017, { metalness: 0.8, roughness: 0.3, emissive: 0x3f2a00, emissiveIntensity: 0.4 }));
  coverFrame.position.z = -0.04;
  coverGroup.add(coverFrame);
  coverGroup.position.set(D.maxX - 0.14, 2.7, 29.6);
  coverGroup.rotation.y = -Math.PI / 2;
  group.add(coverGroup);
  pieces.classifica = coverGroup;

  // Collider dei muri (porta a Ovest)
  col(D.minX - 0.15, D.minX + 0.15, D.minZ, D.doorZ - D.doorW / 2);
  col(D.minX - 0.15, D.minX + 0.15, D.doorZ + D.doorW / 2, D.maxZ);
  col(D.maxX - 0.15, D.maxX + 0.15, D.minZ, D.maxZ);
  col(D.minX, D.maxX, D.minZ - 0.15, D.minZ + 0.15);
  col(D.minX, D.maxX, D.maxZ - 0.15, D.maxZ + 0.15);

  let inside = false;
  let open = false;
  const handle = {
    group,
    /** Stato dalla partita (da MaffucciZone.syncCapo). */
    sync(gs) {
      const s = gs?.getSpaStatus?.() || null;
      open = Boolean(s);
      group.visible = open;
      if (open) drawBoard(s);
      sala.visible = (gs?.ascensionLevel || 0) >= 22 && Boolean(s?.listed);
      mapMesh.visible = s?.market != null;
      if (mapMesh.visible) drawMap(s.market, Boolean(s.president));
      const done = gs?.empire?.acq || {};
      for (const [id, p] of Object.entries(pieces)) p.visible = Boolean(done[id]?.done);
      return s;
    },
    update(dt, playerPos) {
      if (!open || !playerPos) return;
      const x = playerPos.x - originX;
      const z = playerPos.z;
      const now = x > D.minX && x < D.maxX && z > D.minZ && z < D.maxZ && (playerPos.y || 0) < 4;
      if (now && !inside) zone.callbacks.onSpaHq?.();
      inside = now;
    },
  };
  group.visible = false;
  return handle;
}
