import * as THREE from 'three';
import { buildDudu, setDuduTag } from './DuduBuilder.js';
import { duduName } from '../CapoCatalog.js';

/**
 * ✊ Casa dei Dudu (v5.123.0, Ribellione dei Dudu): la vecchia rimessa a Ovest della serra, oltre il furgone,
 * che i Dudu hanno preso per le assemblee. Panche, tavolo, bacheca del Morale su canvas (ridisegnata solo quando
 * cambia il Morale o lo sciopero) e un pezzo per grado sui muri. Solo emissivi, nessuna luce nuova, collider attivi
 * solo quando la casa si vede (dal XVI, da Il Maffucci).
 * Picchetto: durante lo sciopero Dudu Uno col megafono davanti alla serra (`leader`), gli altri Dudu li mette
 * MaffucciZone.syncCapo nei posti di `PICKET_SPOTS` con il cartello in mano.
 * Coordinate locali della zona del Maffucci.
 */
export const DUDU_HOUSE = { minX: -29.6, maxX: -22, minZ: 11, maxZ: 19, h: 3.2, doorZ: 15, doorW: 1.8 };

/** Posti del picchetto davanti all'ingresso della serra (porta a x −3…3, z 8): due file, varco al centro. */
export const PICKET_SPOTS = (() => {
  const out = [];
  for (const z of [10.4, 11.5]) for (let i = 0; i < 12; i += 1) {
    const x = -7.6 + i * 1.38;
    if (Math.abs(x) < 1.3) continue;
    out.push({ x: x + (z > 11 ? 0.69 : 0), z });
  }
  return out;
})();
export const PICKET_LEADER = { x: 0, z: 13.4 };
/** Ufficio vendite di Serre Globali (XIX), coordinate locali del Maffucci. */
export const GIANT_OFFICE = { minX: 40, maxX: 48, minZ: 24, maxZ: 30 };

const BW = 512;
const BH = 256;

function mat(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...extra });
}

function box(parent, w, h, d, x, y, z, m) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y + h / 2, z);
  parent.add(b);
  return b;
}

/** Cartello del picchetto (una geometria e un materiale per tutti). */
let picketSign = null;
function flatTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function buildPicketSign() {
  if (!picketSign) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 96;
    const g = c.getContext('2d');
    g.fillStyle = '#fef3c7';
    g.fillRect(0, 0, 128, 96);
    g.strokeStyle = '#b91c1c';
    g.lineWidth = 6;
    g.strokeRect(3, 3, 122, 90);
    g.fillStyle = '#b91c1c';
    g.font = 'bold 30px sans-serif';
    g.textAlign = 'center';
    g.fillText('DUDU', 64, 40);
    g.font = 'bold 22px sans-serif';
    g.fillText('UNITI ✊', 64, 74);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    picketSign = {
      board: new THREE.BoxGeometry(0.62, 0.46, 0.03),
      stick: new THREE.BoxGeometry(0.04, 0.9, 0.04),
      face: new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.35 }),
      wood: mat(0x8b5a2b),
    };
  }
  const g = new THREE.Group();
  const stick = new THREE.Mesh(picketSign.stick, picketSign.wood);
  stick.position.y = 1.5;
  g.add(stick);
  const board = new THREE.Mesh(picketSign.board, picketSign.face);
  board.position.set(0, 2.05, 0.02);
  g.add(board);
  g.position.set(0.32, 0, 0.18);
  return g;
}

export function buildDuduHouse(zone, root, originX = 500) {
  const D = DUDU_HOUSE;
  const group = new THREE.Group();
  root.add(group);
  const wallM = mat(0xb91c1c, { roughness: 0.9, emissive: 0x3b0a0a, emissiveIntensity: 0.25 });
  const innerM = mat(0xfef3c7, { roughness: 0.9, emissive: 0x7c6a3a, emissiveIntensity: 0.35 });
  const woodM = mat(0x7c4a23);
  const roofM = mat(0x44403c, { roughness: 0.9 });
  const cx = (D.minX + D.maxX) / 2;
  const cz = (D.minZ + D.maxZ) / 2;
  const W = D.maxX - D.minX;
  const L = D.maxZ - D.minZ;
  const visible = () => group.visible;
  const col = (a, b, c, d) => zone._col(a, b, c, d, { isActive: visible });

  // Pavimento
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, L), mat(0x9a7b55, { roughness: 1 }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(cx, 0.03, cz);
  group.add(floor);
  // Muri: fuori rossi, dentro crema (due facce sottili per non sfarfallare)
  const wall = (w, x, z, rotY) => {
    for (const [m, off, turn] of [[wallM, 0.06, 0], [innerM, -0.06, Math.PI]]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(w, D.h), m);
      p.position.set(x + Math.sin(rotY) * off, D.h / 2, z + Math.cos(rotY) * off);
      p.rotation.y = rotY + turn;
      group.add(p);
    }
  };
  wall(L, D.minX, cz, -Math.PI / 2);
  wall(W, cx, D.minZ, Math.PI);
  wall(W, cx, D.maxZ, 0);
  // Muro Est con la porta (guarda la serra)
  const sideL = (L - D.doorW) / 2;
  wall(sideL, D.maxX, D.minZ + sideL / 2, Math.PI / 2);
  wall(sideL, D.maxX, D.maxZ - sideL / 2, Math.PI / 2);
  const lintel = new THREE.Mesh(new THREE.PlaneGeometry(D.doorW, D.h - 2.4), wallM);
  lintel.position.set(D.maxX + 0.06, 2.4 + (D.h - 2.4) / 2, D.doorZ);
  lintel.rotation.y = Math.PI / 2;
  group.add(lintel);
  col(D.minX - 0.15, D.minX + 0.15, D.minZ, D.maxZ);
  col(D.minX, D.maxX, D.minZ - 0.15, D.minZ + 0.15);
  col(D.minX, D.maxX, D.maxZ - 0.15, D.maxZ + 0.15);
  col(D.maxX - 0.15, D.maxX + 0.15, D.minZ, D.doorZ - D.doorW / 2);
  col(D.maxX - 0.15, D.maxX + 0.15, D.doorZ + D.doorW / 2, D.maxZ);
  // Tetto a due falde e soffitto chiaro
  const slope = 0.42;
  const rise = (W / 2) * Math.tan(slope);
  for (const s of [-1, 1]) {
    const r = new THREE.Mesh(new THREE.BoxGeometry(W / 2 / Math.cos(slope) + 0.5, 0.12, L + 0.6), roofM);
    r.rotation.z = -s * slope;
    r.position.set(cx + s * (W / 4), D.h + rise / 2 + 0.06, cz);
    group.add(r);
  }
  // Timpani (triangoli rossi sotto il tetto, davanti e dietro)
  const tri = new THREE.Shape();
  tri.moveTo(-W / 2, 0);
  tri.lineTo(W / 2, 0);
  tri.lineTo(0, rise);
  tri.closePath();
  const gableG = new THREE.ShapeGeometry(tri);
  for (const z of [D.minZ, D.maxZ]) {
    const gm = new THREE.Mesh(gableG, new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.9, side: THREE.DoubleSide, emissive: 0x3b0a0a, emissiveIntensity: 0.25 }));
    gm.position.set(cx, D.h, z);
    group.add(gm);
  }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, L), mat(0xffffff, { emissive: 0xe8dcc0, emissiveIntensity: 0.6 }));
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(cx, D.h - 0.02, cz);
  group.add(ceil);
  // Insegna sopra la porta
  const signC = document.createElement('canvas');
  signC.width = 256;
  signC.height = 64;
  const sg = signC.getContext('2d');
  sg.fillStyle = '#fef3c7';
  sg.fillRect(0, 0, 256, 64);
  sg.fillStyle = '#7f1d1d';
  sg.font = 'bold 30px sans-serif';
  sg.textAlign = 'center';
  sg.fillText('CASA DEI DUDU', 128, 43);
  const signT = new THREE.CanvasTexture(signC);
  signT.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 2.0), new THREE.MeshStandardMaterial({ map: signT, emissive: 0xffffff, emissiveMap: signT, emissiveIntensity: 0.5 }));
  sign.position.set(D.maxX + 0.1, 2.85, D.doorZ);
  group.add(sign);

  // Panche dell'assemblea e tavolo (guardano la bacheca sul muro Ovest)
  for (const z of [12.6, 14.2, 15.8, 17.4]) {
    box(group, 0.4, 0.45, 2.2, -25.2, 0, z, woodM);
    col(-25.4, -25.0, z - 1.1, z + 1.1);
  }
  box(group, 1.2, 0.78, 3.0, -27.6, 0, 15, woodM);
  col(-28.2, -27.0, 13.5, 16.5);
  // Macchinetta del caffè nuova (promessa dell'accordo) nell'angolo
  box(group, 0.6, 1.5, 0.5, -29.0, 0, 18.4, mat(0x1f2937, { emissive: 0x22c55e, emissiveIntensity: 0.15 }));
  col(-29.4, -28.6, 18.0, 18.8);

  // Bacheca del Morale: muro Ovest, dentro
  const bc = document.createElement('canvas');
  bc.width = BW;
  bc.height = BH;
  const bg = bc.getContext('2d');
  const bt = new THREE.CanvasTexture(bc);
  bt.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.6), new THREE.MeshStandardMaterial({ map: bt, emissive: 0xffffff, emissiveMap: bt, emissiveIntensity: 0.55 }));
  board.position.set(D.minX + 0.08, 1.75, 15);
  board.rotation.y = Math.PI / 2;
  group.add(board);
  let boardKey = '';
  const drawBoard = (s) => {
    const key = s ? `${s.morale}|${s.strike ? 1 : 0}|${s.raise}` : '-';
    if (key === boardKey) return;
    boardKey = key;
    bg.fillStyle = '#3f2a14';
    bg.fillRect(0, 0, BW, BH);
    bg.fillStyle = '#c8a46a';
    bg.fillRect(10, 10, BW - 20, BH - 20);
    bg.fillStyle = '#3f2a14';
    bg.font = 'bold 34px sans-serif';
    bg.textAlign = 'center';
    bg.fillText('MORALE DEI DUDU', BW / 2, 56);
    if (!s) return;
    const m = s.morale / 100;
    bg.fillStyle = '#5b3f1d';
    bg.fillRect(40, 92, BW - 80, 40);
    bg.fillStyle = s.morale >= 70 ? '#16a34a' : s.morale >= 30 ? '#eab308' : '#dc2626';
    bg.fillRect(44, 96, (BW - 88) * m, 32);
    bg.fillStyle = '#1c1206';
    bg.font = 'bold 40px sans-serif';
    bg.fillText(`${s.mood.icon} ${s.mood.label}`, BW / 2, 180);
    bg.font = 'bold 24px sans-serif';
    bg.fillText(s.strike ? '✊ SCIOPERO IN CORSO' : s.raise ? `💶 Aumento Lv.${s.raise}` : 'Tutti al lavoro', BW / 2, 222);
    bt.needsUpdate = true;
  };
  drawBoard(null);
  bt.needsUpdate = true;

  // Pezzi per grado (dal XVI): 📌 bacheca sindacale vicino alla porta, dentro
  const pieces = {};
  const pin = new THREE.Group();
  box(pin, 0.05, 1.0, 1.4, 0, 1.2, 0, mat(0xa16207));
  for (let i = 0; i < 6; i += 1) {
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.28), mat([0xfef3c7, 0xfecaca, 0xbbf7d0][i % 3], { emissive: 0x554433, emissiveIntensity: 0.3 }));
    paper.position.set(-0.03, 1.45 + Math.floor(i / 3) * -0.36, -0.42 + (i % 3) * 0.42);
    paper.rotation.y = -Math.PI / 2;
    paper.rotation.z = ((i * 37) % 9 - 4) * 0.03;
    pin.add(paper);
  }
  pin.position.set(D.maxX - 0.1, 0, 12.4);
  group.add(pin);
  pieces.sciopero = pin;
  // 🖼️ Il contratto incorniciato (XVII): muro Nord, dentro, guarda −Z. Tela disegnata una volta sola.
  const kc = document.createElement('canvas');
  kc.width = 256;
  kc.height = 320;
  const kg = kc.getContext('2d');
  kg.fillStyle = '#fdf6e3';
  kg.fillRect(0, 0, 256, 320);
  kg.fillStyle = '#7c2d12';
  kg.font = 'bold 22px serif';
  kg.textAlign = 'center';
  kg.fillText('CONTRATTO', 128, 38);
  kg.font = 'bold 16px serif';
  kg.fillText('DEI DUDU DEL MAFFUCCI', 128, 62);
  kg.fillStyle = '#a8a29e';
  for (let i = 0; i < 7; i += 1) kg.fillRect(28, 84 + i * 16, 200, 3);
  kg.strokeStyle = '#1e3a8a';
  kg.lineWidth = 1.5;
  for (let i = 0; i < 20; i += 1) {
    const x = 26 + (i % 5) * 44;
    const y = 212 + Math.floor(i / 5) * 24;
    kg.beginPath();
    kg.moveTo(x, y);
    kg.bezierCurveTo(x + 10, y - 10, x + 20, y + 8, x + 34, y - 4);
    kg.stroke();
  }
  const kt = new THREE.CanvasTexture(kc);
  kt.colorSpace = THREE.SRGBColorSpace;
  const frame = new THREE.Group();
  box(frame, 1.16, 1.44, 0.06, 0, 1.08, 0, mat(0x78350f, { metalness: 0.2, emissive: 0x2a1205, emissiveIntensity: 0.3 }));
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.25), new THREE.MeshStandardMaterial({ map: kt, emissive: 0xffffff, emissiveMap: kt, emissiveIntensity: 0.5 }));
  paper.position.set(0, 1.8, -0.035);
  paper.rotation.y = Math.PI;
  frame.add(paper);
  frame.position.set(-25.8, 0, D.maxZ - 0.12);
  group.add(frame);
  pieces.contratto = frame;
  // 🖼️ Il volantino strappato (XVIII): muro Nord, accanto al contratto. Tela disegnata una volta sola.
  const lc = document.createElement('canvas');
  lc.width = 256;
  lc.height = 320;
  const lg = lc.getContext('2d');
  lg.fillStyle = '#1f2937';
  lg.fillRect(0, 0, 256, 320);
  lg.fillStyle = '#e5e7eb';
  lg.beginPath();
  lg.moveTo(18, 18);
  lg.lineTo(238, 18);
  lg.lineTo(238, 150);
  for (let i = 0; i <= 10; i += 1) lg.lineTo(238 - i * 22, 150 + (i % 2 ? 14 : -6));
  lg.closePath();
  lg.fill();
  lg.beginPath();
  lg.moveTo(30, 178);
  for (let i = 0; i <= 10; i += 1) lg.lineTo(30 + i * 20, 178 + (i % 2 ? -12 : 6));
  lg.lineTo(226, 300);
  lg.lineTo(30, 300);
  lg.closePath();
  lg.fill();
  lg.fillStyle = '#0f172a';
  lg.font = 'bold 22px sans-serif';
  lg.textAlign = 'center';
  lg.fillText('SERRE GLOBALI', 128, 60);
  lg.font = 'bold 16px sans-serif';
  lg.fillText('S.p.A.', 128, 84);
  lg.font = '14px sans-serif';
  lg.fillText('Pensate in grande.', 128, 118);
  lg.fillStyle = '#b91c1c';
  lg.font = 'bold 26px sans-serif';
  lg.fillText('NO, GRAZIE', 128, 232);
  lg.font = 'bold 15px sans-serif';
  lg.fillText('I Dudu del Maffucci', 128, 262);
  const lt = new THREE.CanvasTexture(lc);
  lt.colorSpace = THREE.SRGBColorSpace;
  const frame2 = new THREE.Group();
  box(frame2, 1.16, 1.44, 0.06, 0, 1.08, 0, mat(0x111827, { metalness: 0.3, emissive: 0x0b1220, emissiveIntensity: 0.3 }));
  const lp = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.25), new THREE.MeshStandardMaterial({ map: lt, emissive: 0xffffff, emissiveMap: lt, emissiveIntensity: 0.5 }));
  lp.position.set(0, 1.8, -0.035);
  lp.rotation.y = Math.PI;
  frame2.add(lp);
  frame2.position.set(-23.6, 0, D.maxZ - 0.12);
  group.add(frame2);
  pieces.gigante = frame2;

  // 🚩 Lo striscione della serra unita (XIX): muro Sud, dentro, guarda +Z. Tela disegnata una volta sola.
  const unitedTex = flatTex(512, 128, (g) => {
    g.fillStyle = '#b91c1c';
    g.fillRect(0, 0, 512, 128);
    g.fillStyle = '#fef3c7';
    g.font = 'bold 46px sans-serif';
    g.textAlign = 'center';
    g.fillText('LA SERRA UNITA ✊', 256, 62);
    g.font = 'bold 22px sans-serif';
    g.fillText('20 DUDU + 1 BERÒ', 256, 102);
  });
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.1), new THREE.MeshStandardMaterial({ map: unitedTex, emissive: 0xffffff, emissiveMap: unitedTex, emissiveIntensity: 0.45, side: THREE.DoubleSide }));
  banner.position.set(-25.8, 2.2, D.minZ + 0.14);
  group.add(banner);
  pieces.unita = banner;

  // 🪧 La targa della Cooperativa (XX): fuori, accanto alla porta, guarda +X. Tela disegnata una volta sola.
  const coopTex = flatTex(256, 128, (g) => {
    g.fillStyle = '#14532d';
    g.fillRect(0, 0, 256, 128);
    g.strokeStyle = '#facc15';
    g.lineWidth = 6;
    g.strokeRect(6, 6, 244, 116);
    g.fillStyle = '#fef9c3';
    g.textAlign = 'center';
    g.font = 'bold 24px serif';
    g.fillText('COOPERATIVA', 128, 46);
    g.fillText('DEI DUDU', 128, 76);
    g.font = '15px serif';
    g.fillText('21 soci alla pari', 128, 104);
  });
  const coop = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.7, 1.4), new THREE.MeshStandardMaterial({ map: coopTex, emissive: 0xffffff, emissiveMap: coopTex, emissiveIntensity: 0.5 }));
  coop.position.set(D.maxX + 0.1, 1.9, D.doorZ + 2.0);
  group.add(coop);
  pieces.cooperativa = coop;

  // 🏢 Ufficio vendite di Serre Globali (XIX): davanti al parcheggio, verso gli uffici. Porta verso −X.
  const G = GIANT_OFFICE;
  const office = new THREE.Group();
  const officeWallM = mat(0x9ca3af, { roughness: 0.6, metalness: 0.2 });
  box(office, G.maxX - G.minX, 3.2, G.maxZ - G.minZ, (G.minX + G.maxX) / 2, 0, (G.minZ + G.maxZ) / 2, officeWallM);
  box(office, G.maxX - G.minX + 0.3, 0.2, G.maxZ - G.minZ + 0.3, (G.minX + G.maxX) / 2, 3.2, (G.minZ + G.maxZ) / 2, mat(0x374151));
  box(office, 0.06, 2.2, 3.6, G.minX - 0.04, 0.2, (G.minZ + G.maxZ) / 2, mat(0x1e293b, { metalness: 0.6, roughness: 0.15, emissive: 0x0ea5e9, emissiveIntensity: 0.15 }));
  const officeTex = flatTex(512, 96, (g) => {
    g.fillStyle = '#0f172a';
    g.fillRect(0, 0, 512, 96);
    g.fillStyle = '#e2e8f0';
    g.font = 'bold 40px sans-serif';
    g.textAlign = 'center';
    g.fillText('SERRE GLOBALI S.p.A.', 256, 48);
    g.font = '20px sans-serif';
    g.fillText('Ufficio vendite · Pensate in grande', 256, 80);
  });
  const officeSign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.8), new THREE.MeshStandardMaterial({ map: officeTex, emissive: 0xffffff, emissiveMap: officeTex, emissiveIntensity: 0.55 }));
  officeSign.position.set(G.minX - 0.08, 2.75, (G.minZ + G.maxZ) / 2);
  officeSign.rotation.y = -Math.PI / 2;
  office.add(officeSign);
  // cartelli piantati davanti (i Dudu del picchetto)
  for (let i = 0; i < 6; i += 1) {
    const s = buildPicketSign();
    s.position.set(G.minX - 2.2 - (i % 2) * 0.9, 0, G.minZ + 0.4 + i * 0.85);
    s.rotation.y = -Math.PI / 2;
    office.add(s);
  }
  root.add(office);
  const officeHit = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.2, 3.6), new THREE.MeshBasicMaterial({ visible: false }));
  officeHit.position.set(G.minX - 0.7, 1.1, (G.minZ + G.maxZ) / 2);
  office.add(officeHit);
  zone._interact([officeHit, officeSign], {
    stationType: 'giant_office',
    name: 'Serre Globali',
    getPrompt: (gs, isTouch = false) => (isTouch ? '🪧 Picchetto con i Dudu' : '[E] o [Click] 🪧 Mettiti in fila con i Dudu davanti a Serre Globali'),
    interact: () => zone.callbacks.onGiantOffice?.(),
  });
  zone._col(G.minX, G.maxX, G.minZ, G.maxZ, { isActive: () => office.visible });
  office.visible = false;

  // Dudu Uno al megafono (solo durante lo sciopero)
  const leader = buildDudu(1, { look: 0 });
  leader.position.set(PICKET_LEADER.x, 0, PICKET_LEADER.z);
  const mega = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 10, 1, true), mat(0xf8fafc, { emissive: 0xef4444, emissiveIntensity: 0.3, side: THREE.DoubleSide }));
  mega.rotation.x = -Math.PI / 2;
  mega.position.set(0.18, 1.55, 0.35);
  leader.add(mega);
  leader.add(buildPicketSign()).position.x = -0.32;
  setDuduTag(leader, duduName(1).toUpperCase(), '📣 Al megafono');
  root.add(leader);
  const hit = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.9, 0.8), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 0.95;
  leader.add(hit);
  zone._interact([hit, leader.userData.tag].filter(Boolean), {
    stationType: 'dudu_picket',
    name: duduName(1),
    getPrompt: (gs, isTouch = false) => (isTouch ? `📣 Tratta con ${duduName(1)}` : `[E] o [Click] 📣 Tratta con ${duduName(1)} al picchetto`),
    interact: () => zone.callbacks.onPicket?.(),
  });
  zone._col(PICKET_LEADER.x - 0.3, PICKET_LEADER.x + 0.3, PICKET_LEADER.z - 0.3, PICKET_LEADER.z + 0.3, { isActive: () => leader.visible });
  leader.visible = false;

  let inside = false;
  let open = false;
  const handle = {
    group,
    leader,
    /** Stato dalla partita (da MaffucciZone.syncCapo). Restituisce lo stato della Ribellione (o null). */
    sync(gs) {
      const s = gs?.getRebellionStatus?.() || null;
      open = Boolean(s);
      group.visible = open;
      leader.visible = Boolean(s?.strike);
      office.visible = Boolean(s?.united);
      drawBoard(s);
      const doneTrials = gs?.empire?.acq || {};
      for (const [id, p] of Object.entries(pieces)) p.visible = Boolean(doneTrials[id]?.done);
      return s;
    },
    update(dt, playerPos) {
      if (!open || !playerPos) return;
      const x = playerPos.x - originX;
      const z = playerPos.z;
      const now = x > D.minX && x < D.maxX && z > D.minZ && z < D.maxZ && (playerPos.y || 0) < 4;
      if (now && !inside) zone.callbacks.onDuduHouse?.();
      inside = now;
      if (leader.visible) leader.rotation.y = Math.sin((this._t = (this._t || 0) + dt) * 1.3) * 0.25;
    },
  };
  group.visible = false;
  return handle;
}
