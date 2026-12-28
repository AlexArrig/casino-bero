import * as THREE from 'three';
import { buildDudu, animateDudu, setDuduTag, faceDuduTag } from './DuduBuilder.js';
import { DUDU_TRAITS, duduName, ALIBI_DESK } from '../CapoCatalog.js';
import { formatNum } from '../utils/MoneyFormat.js';
import { toRoman } from '../AscensionCatalog.js';

// === LA REGGIA DEL BERÒ (v5.46.0, contenuto DEV) ===
// 1) Arredo da Re nelle 4 stanze di sempre: solo decorazioni senza collisioni, così chi non è
//    Capo vede la casa normale e gli avatar restano negli stessi punti.
// 2) Ala Reale nello spazio vuoto a Est della Camera (uguale per tutti, collisioni uguali):
//    Fase 1 = Sala del Trono (x 5,5 → 14,5 · z 6,5 → 14,5). Portone d'oro sul muro Sud della
//    Cucina (x 7,2 → 8,8): aperto solo per il Capo della Serra.
// Niente luci che si accendono o spengono: una sola PointLight sempre presente nella Sala.

export const THRONE_ROOM = { minX: 5.5, maxX: 14.5, minZ: 6.5, maxZ: 14.5 };
export const ROYAL_DOOR = { minX: 7.2, maxX: 8.8, z: 6.5 };
/** Sala dei Banchetti (v5.47.0) e varco dalla Sala del Trono. */
export const BANQUET_ROOM = { minX: 14.5, maxX: 22.5, minZ: 6.5, maxZ: 14.5 };
export const BANQUET_DOOR = { minZ: 7.1, maxZ: 8.7 };
/** Giardino d'Inverno (v5.48.0): tra Garage e Sala dei Banchetti. Porta verso il Garage e varco verso i Banchetti. */
export const GARDEN_ROOM = { minX: 11.5, maxX: 22.5, minZ: 1.2, maxZ: 6.5 };
export const GARDEN_GARAGE_DOOR = { minX: 12.4, maxX: 13.6 };
export const GARDEN_GATE = { minX: 17.7, maxX: 19.3 };
const H = 6.2;

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, flatShading: true, ...extra });

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.userData = { canvas: c };
  return t;
}

function crestTex(title = 'BERÒ', sub = 'REX VERSILIAE') {
  return canvasTex(256, 384, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#7f1d1d');
    g.addColorStop(1, '#450a0a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.fillStyle = '#facc15';
    ctx.textAlign = 'center';
    ctx.font = '120px serif';
    ctx.fillText('👑', w / 2, 170);
    ctx.font = 'bold 44px Georgia, serif';
    ctx.fillText(title, w / 2, 250);
    ctx.font = '22px Georgia, serif';
    ctx.fillStyle = '#fde68a';
    ctx.fillText(sub, w / 2, 290);
    // frange
    for (let x = 20; x < w - 10; x += 18) ctx.fillRect(x, h - 26, 8, 22);
  });
}

function marbleTex() {
  return canvasTex(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#efe7da';
    ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < 4; y += 1)
      for (let x = 0; x < 4; x += 1) {
        ctx.fillStyle = (x + y) % 2 ? '#e3d6c2' : '#f6f0e6';
        ctx.fillRect(x * 128, y * 128, 128, 128);
      }
    ctx.strokeStyle = 'rgba(120, 100, 80, 0.25)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 14; i += 1) {
      ctx.beginPath();
      let x = Math.random() * w;
      let y = 0;
      ctx.moveTo(x, y);
      while (y < h) {
        x += (Math.random() - 0.5) * 40;
        y += 30;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  });
}

/** Cartello giallo e nero da cantiere (o cartello semplice con warn: false). */
function constructionSign(title, sub, { warn = true } = {}) {
  const tex = canvasTex(512, 150, (ctx, cw, ch) => {
    ctx.fillStyle = warn ? '#facc15' : '#3b0a12';
    ctx.fillRect(0, 0, cw, ch);
    if (warn) {
      ctx.fillStyle = '#111';
      for (let x = -40; x < cw; x += 60) {
        ctx.beginPath();
        ctx.moveTo(x, ch);
        ctx.lineTo(x + 30, ch);
        ctx.lineTo(x + 70, 0);
        ctx.lineTo(x + 40, 0);
        ctx.fill();
      }
    }
    ctx.fillStyle = warn ? '#fff' : '#3b0a12';
    ctx.fillRect(24, 26, cw - 48, ch - 52);
    ctx.fillStyle = warn ? '#111' : '#facc15';
    ctx.textAlign = 'center';
    ctx.font = 'bold 34px Arial';
    ctx.fillText(title, cw / 2, 72);
    ctx.font = '24px Arial';
    ctx.fillText(sub, cw / 2, 104);
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.56), new THREE.MeshBasicMaterial({ map: tex }));
}

export class RoyalWing {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.group = new THREE.Group();
    this.decor = new THREE.Group(); // arredo da Re nelle stanze di sempre (solo per il Capo)
    this.decor.visible = false;
    this.colliders = [];
    this.interactableMeshes = [];
    this._open = false;
    this._time = 0;
    this._guests = [];
    this._boardKey = '';
  }

  init() {
    this._buildRoom();
    this._buildDoor();
    this._buildThrone();
    this._buildBoard();
    this._buildGallery();
    this._buildGuests();
    this._buildAlibiDesk();
    this._buildBanquet();
    this._buildRoyalGames();
    this._buildGarden();
    this._buildDecor();
  }

  _interact(meshes, interactable) {
    for (const m of [].concat(meshes)) {
      m.userData.interactable = interactable;
      this.interactableMeshes.push(m);
    }
  }

  _buildRoom() {
    const { minX, maxX, minZ, maxZ } = THRONE_ROOM;
    const w = maxX - minX;
    const d = maxZ - minZ;
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;
    const floorTex = marbleTex();
    floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
    floorTex.repeat.set(3, 3);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.35, metalness: 0.05 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(cx, 0.003, cz);
    floor.receiveShadow = true;
    this.group.add(floor);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(0x2a1208));
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(cx, H, cz);
    this.group.add(ceil);
    const wallM = mat(0x5b1020, { roughness: 0.8 });
    const box = (sx, sy, sz, x, y, z, m = wallM) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m);
      b.position.set(x, y, z);
      this.group.add(b);
      return b;
    };
    // Muri (Ovest verso la Camera, Sud, Est verso la futura Sala dei Banchetti)
    box(0.2, H, d, minX + 0.16, H / 2, cz);
    box(w, H, 0.2, cx, H / 2, maxZ - 0.1);
    for (const [a, b] of [
      [minZ, BANQUET_DOOR.minZ],
      [BANQUET_DOOR.maxZ, maxZ],
    ]) box(0.2, H, b - a, maxX - 0.1, H / 2, (a + b) / 2);
    box(0.2, H - 3.2, BANQUET_DOOR.maxZ - BANQUET_DOOR.minZ, maxX - 0.1, 3.2 + (H - 3.2) / 2, (BANQUET_DOOR.minZ + BANQUET_DOOR.maxZ) / 2);
    // Zoccolo e cornice d'oro
    const gold = mat(0xd4a62a, { metalness: 0.8, roughness: 0.3 });
    box(w - 0.4, 0.12, 0.05, cx, 0.9, maxZ - 0.22, gold);
    box(w - 0.4, 0.12, 0.05, cx, H - 0.3, maxZ - 0.22, gold);
    box(0.05, 0.12, d - 0.4, minX + 0.28, H - 0.3, cz, gold);
    box(0.05, 0.12, d - 0.4, maxX - 0.22, H - 0.3, cz, gold);
    // Lato cucina del muro (il divisorio esiste già): cornice dorata sopra la porta
    // Varco verso la Sala dei Banchetti (v5.47.0) sul muro Est, lontano dal trono (BANQUET_DOOR)
    const archGold = mat(0xd4a62a, { metalness: 0.8, roughness: 0.3 });
    box(0.3, 0.35, BANQUET_DOOR.maxZ - BANQUET_DOOR.minZ + 0.5, maxX - 0.1, 3.3, (BANQUET_DOOR.minZ + BANQUET_DOOR.maxZ) / 2, archGold);
    // Tappeto rosso: dal portone verso Sud, poi verso il trono a Est
    const red = mat(0xb91c1c, { roughness: 0.9 });
    box(1.4, 0.02, 4.0, 8, 0.012, 8.5, red);
    box(5.4, 0.02, 1.4, 10.4, 0.013, 10.5, red);
    // Colonne d'oro agli angoli
    for (const [x, z] of [
      [minX + 0.6, minZ + 0.6],
      [maxX - 0.6, minZ + 0.6],
      [minX + 0.6, maxZ - 0.6],
      [maxX - 0.6, maxZ - 0.6],
    ]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, H, 10), mat(0xefe7da, { roughness: 0.4 }));
      col.position.set(x, H / 2, z);
      this.group.add(col);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.25, 0.8), gold);
      cap.position.set(x, H - 0.15, z);
      this.group.add(cap);
      this.colliders.push({ minX: x - 0.34, maxX: x + 0.34, minZ: z - 0.34, maxZ: z + 0.34 });
    }
    // Lampadario di cristallo (emissivo) + una sola luce sempre accesa
    const ch = new THREE.Group();
    ch.position.set(cx, H - 1.1, cz);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.07, 6, 14), gold);
    ring.rotation.x = Math.PI / 2;
    ch.add(ring);
    const crystalM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff1c1, emissiveIntensity: 1.3, roughness: 0.1 });
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * Math.PI * 2;
      const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), crystalM);
      c.position.set(Math.cos(a) * 1.0, -0.15, Math.sin(a) * 1.0);
      ch.add(c);
    }
    this.group.add(ch);
    const light = new THREE.PointLight(0xffe2a8, 34, 16, 1.4);
    light.position.set(cx, H - 1.6, cz);
    this.group.add(light);
    // Muri come collider (la Camera resta chiusa: il muro Est della Camera è il muro Ovest della Sala)
    this.colliders.push(
      { minX: minX - 0.05, maxX: minX + 0.3, minZ, maxZ },
      { minX, maxX, minZ: maxZ - 0.25, maxZ: maxZ + 0.3 },
      { minX: maxX - 0.25, maxX: maxX + 0.1, minZ, maxZ: BANQUET_DOOR.minZ },
      { minX: maxX - 0.25, maxX: maxX + 0.1, minZ: BANQUET_DOOR.maxZ, maxZ }
    );
  }

  _buildDoor() {
    const { minX, maxX, z } = ROYAL_DOOR;
    const w = maxX - minX;
    const gold = mat(0xe0b02e, { metalness: 0.85, roughness: 0.28, emissive: 0x3a2500, emissiveIntensity: 0.4 });
    this._doorPanels = [];
    for (const side of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(side < 0 ? minX : maxX, 0, z);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(w / 2, 3.2, 0.12), gold);
      panel.position.set((-side * w) / 4, 1.6, 0);
      pivot.add(panel);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), mat(0x7c2d12));
      knob.position.set((-side * w) / 2 + side * 0.12, 1.4, -0.08);
      pivot.add(knob);
      this.group.add(pivot);
      this._doorPanels.push({ pivot, side });
      this._interact(panel, {
        stationType: 'royal_door',
        name: 'Ala Reale del Berò',
        getPrompt: (gs) => (gs.isCapoActive?.() ? '👑 Ala Reale del Berò' : gs.isCourtGuest?.() ? `🎩 Ala Reale · Corte aperta da ${gs.getCourtHost()?.name || 'un Re'}` : '🔒 Ala Reale del Berò · solo per il Capo della Serra'),
        interact: (gs) => {
          if (!gs.canEnterRoyalWing?.()) gs.notify('🔒 L’Ala Reale è del Capo della Serra. Si entra da ospiti quando un Re online apre la Corte.', 'info');
        },
      });
    }
    // Architrave e insegna verso la Cucina
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.3, 0.32), gold);
    lintel.position.set((minX + maxX) / 2, 3.35, z);
    this.group.add(lintel);
    const signTex = canvasTex(768, 192, (ctx, cw, ch) => {
      ctx.fillStyle = '#3b0a12';
      ctx.fillRect(0, 0, cw, ch);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 8;
      ctx.strokeRect(8, 8, cw - 16, ch - 16);
      ctx.fillStyle = '#facc15';
      ctx.textAlign = 'center';
      ctx.font = 'bold 64px Georgia, serif';
      ctx.fillText('👑 ALA REALE', cw / 2, 92);
      ctx.font = '36px Georgia, serif';
      ctx.fillStyle = '#fde68a';
      ctx.fillText('DEL BERÒ', cw / 2, 148);
    });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshStandardMaterial({ map: signTex, emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: 0.5 }));
    sign.position.set((minX + maxX) / 2, 3.95, z - 0.17);
    sign.rotation.y = Math.PI;
    this.group.add(sign);
    this._doorCollider = { minX, maxX, minZ: z - 0.2, maxZ: z + 0.2, isActive: () => !this._open };
    this.colliders.push(this._doorCollider);
  }

  _buildThrone() {
    const g = new THREE.Group();
    g.position.set(13.1, 0, 10.5);
    g.rotation.y = -Math.PI / 2; // guarda verso Ovest (il portone)
    const gold = mat(0xe8b923, { metalness: 0.85, roughness: 0.25 });
    const velvet = mat(0x991b1b, { roughness: 0.95 });
    const step = (wd, h, dp, y) => {
      const s = new THREE.Mesh(new THREE.BoxGeometry(wd, h, dp), mat(0xefe7da, { roughness: 0.4 }));
      s.position.set(0, y, 0);
      g.add(s);
    };
    step(3.0, 0.2, 2.4, 0.1);
    step(2.4, 0.2, 1.8, 0.3);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.25, 1.0), velvet);
    seat.position.set(0, 0.85, -0.1);
    g.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.4, 0.25), gold);
    back.position.set(0, 1.9, -0.6);
    g.add(back);
    const backV = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.7, 0.05), velvet);
    backV.position.set(0, 1.85, -0.46);
    g.add(backV);
    for (const sx of [-0.65, 0.65]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.5, 1.0), gold);
      arm.position.set(sx, 1.1, -0.1);
      g.add(arm);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), gold);
      ball.position.set(sx, 1.42, 0.38);
      g.add(ball);
    }
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.5, 5), gold);
    crown.position.set(0, 3.35, -0.6);
    g.add(crown);
    // Trono massimo del Re della Serra (v5.50.0): corona grande con le gemme, baldacchino e
    // tappeto d'oro. Solo emissivi, niente luci nuove.
    const max = new THREE.Group();
    max.visible = false;
    const glow = (c, i = 0.6) => mat(c, { emissive: c, emissiveIntensity: i, roughness: 0.3, metalness: 0.4 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.07, 8, 20), gold);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 3.55, -0.6);
    max.add(ring);
    const gems = [0xef4444, 0x22c55e, 0x3b82f6, 0xa855f7, 0xf59e0b];
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.32, 4), gold);
      tip.position.set(Math.cos(a) * 0.42, 3.75, -0.6 + Math.sin(a) * 0.42);
      max.add(tip);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.07), glow(gems[i], 0.9));
      gem.position.set(Math.cos(a) * 0.46, 3.55, -0.6 + Math.sin(a) * 0.46);
      max.add(gem);
    }
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), glow(0xfde68a, 1.1));
    orb.position.set(0, 4.05, -0.6);
    max.add(orb);
    for (const sx of [-1.25, 1.25]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.6, 10), gold);
      pole.position.set(sx, 2.2, -0.9);
      max.add(pole);
    }
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.14, 1.3), velvet);
    canopy.position.set(0, 4.05, -0.45);
    max.add(canopy);
    const fringe = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.12, 0.04), gold);
    fringe.position.set(0, 3.94, 0.21);
    max.add(fringe);
    const rug = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.02, 3.0), glow(0xd4a017, 0.35));
    rug.position.set(0, 0.035, 2.7);
    max.add(rug);
    g.add(max);
    this._throneMax = max;
    this.group.add(g);
    this.colliders.push({ minX: 12.0, maxX: 14.3, minZ: 9.3, maxZ: 11.7 });
    const hit = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.2, 2.6), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(13.1, 1.6, 10.5);
    this.group.add(hit);
    this._interact(hit, {
      stationType: 'royal_throne',
      name: 'Trono del Berò',
      getPrompt: (gs, isTouch = false) => (gs.isCourtGuest?.() ? (isTouch ? '📸 Foto sul trono' : '[E] o [Click] 📸 Fatti la foto sul trono') : isTouch ? '👑 Siediti sul trono' : '[E] o [Click] 👑 Siediti sul trono del Berò'),
      interact: (gs) => {
        if (gs.isCourtGuest?.()) return this.callbacks.onThronePhoto?.();
        const r = gs.sitOnCapoThrone?.();
        if (r?.message) gs.notify(r.message, r.ok && !r.already ? 'win' : 'info');
      },
    });
  }

  /** Lavagna della Serra sul muro Ovest: quota, Sospetto e Dudu (ridisegnata quando cambia). */
  _buildBoard() {
    this._boardTex = canvasTex(768, 512, () => {});
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.2, 3.2), mat(0x6b3f1d));
    frame.position.set(THRONE_ROOM.minX + 0.3, 2.4, 10.5);
    this.group.add(frame);
    const board = new THREE.Mesh(
      new THREE.PlaneGeometry(3.0, 2.0),
      new THREE.MeshStandardMaterial({ map: this._boardTex, emissive: 0xffffff, emissiveMap: this._boardTex, emissiveIntensity: 0.35 })
    );
    board.position.set(THRONE_ROOM.minX + 0.36, 2.4, 10.5);
    board.rotation.y = Math.PI / 2;
    this.group.add(board);
  }

  _drawBoard(st) {
    const key = st ? `${st.weekProd}|${st.quota}|${st.eye.icon}|${st.dudus.length}|${st.week}|${st.chapterNum}` : 'none';
    if (key === this._boardKey) return;
    this._boardKey = key;
    const c = this._boardTex.userData.canvas;
    const ctx = c.getContext('2d');
    const w = c.width;
    const h = c.height;
    ctx.fillStyle = '#123524';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#c8a165';
    ctx.lineWidth = 12;
    ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.fillStyle = '#f0fdf4';
    ctx.textAlign = 'left';
    ctx.font = 'bold 44px "Comic Sans MS", Arial';
    ctx.fillText('🌿 LAVAGNA DELLA SERRA', 36, 70);
    if (!st) return void (this._boardTex.needsUpdate = true);
    ctx.font = '36px "Comic Sans MS", Arial';
    ctx.fillText(`Settimana ${st.week}: ${formatNum(st.weekProd)} / ${formatNum(st.quota)} piante`, 36, 140);
    const pct = Math.min(1, st.weekProd / Math.max(1, st.quota));
    ctx.strokeStyle = '#f0fdf4';
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 165, w - 72, 36);
    ctx.fillStyle = pct >= 1 ? '#4ade80' : '#facc15';
    ctx.fillRect(40, 169, (w - 80) * pct, 28);
    ctx.fillStyle = '#f0fdf4';
    ctx.fillText(`${st.eye.icon} ${st.eye.label}`, 36, 260);
    ctx.fillText(`🧑‍🌾 Dudu in serra: ${st.dudus.length}`, 36, 320);
    ctx.font = '30px "Comic Sans MS", Arial';
    ctx.fillStyle = '#bbf7d0';
    ctx.fillText(`💬 ${st.messenger}: "il Consiglio passa ${st.windowHint}"`, 36, 390);
    ctx.fillText(st.chapter ? `👑 ${st.season.name} · Cap.${st.chapter.num}: ${st.chapter.name}` : st.mandateDone ? '👑 La Serra dei Dudu: sei il Re della Serra!' : `🌷 ${st.season.name} completata!`, 36, 450);
    this._boardTex.needsUpdate = true;
  }

  /** Galleria dei Ritratti (si riempie nella Fase 4): per ora i ritratti del Berò. */
  /**
   * Galleria dei Ritratti vivi (v5.49.0): 8 cornici sul muro Sud. In ognuna un amico offline
   * (ultimo stato salvato dal server) come mini-avatar che rifà la sua ultima attività.
   */
  _buildGallery() {
    const gold = mat(0xd4a62a, { metalness: 0.8, roughness: 0.3 });
    const velvet = mat(0x3b0a12, { roughness: 0.95 });
    const empty = crestTex('BERÒ', 'CAPO DELLA SERRA');
    const z = THRONE_ROOM.maxZ - 0.2; // faccia del muro Sud (il muro è spesso 0,2)
    this._portraitSlots = [];
    for (let i = 0; i < 8; i += 1) {
      const x = 6.35 + i * 1.08;
      const cy = 2.3;
      const back = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 1.12), velvet);
      back.position.set(x, cy, z - 0.02);
      back.rotation.y = Math.PI;
      this.group.add(back);
      const crest = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.95), new THREE.MeshStandardMaterial({ map: empty, roughness: 0.6 }));
      crest.position.set(x, cy, z - 0.035);
      crest.rotation.y = Math.PI;
      this.group.add(crest);
      for (const [sx, sy, px, py] of [
        [1.04, 0.07, 0, 0.6],
        [1.04, 0.07, 0, -0.6],
        [0.07, 1.27, 0.5, 0],
        [0.07, 1.27, -0.5, 0],
      ]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, 0.26), gold);
        bar.position.set(x + px, cy + py, z - 0.13);
        this.group.add(bar);
      }
      const holder = new THREE.Group();
      holder.position.set(x, cy - 0.5, z - 0.16);
      this.group.add(holder);
      const tex = canvasTex(320, 112, () => {});
      const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 0.33), new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.35 }));
      plaque.position.set(x, cy - 0.82, z - 0.03);
      plaque.rotation.y = Math.PI;
      this.group.add(plaque);
      const slot = { x, holder, crest, tex, av: null, data: null, phase: i * 0.9 };
      this._portraitSlots.push(slot);
      this._drawPlaque(slot);
      this._interact([back, crest, plaque], {
        stationType: 'royal_portrait',
        name: 'Galleria dei Ritratti',
        getPrompt: (gs, isTouch = false) => {
          const who = slot.data ? `Ritratto di ${slot.data.username}` : 'Cornice vuota';
          return isTouch ? `🖼️ ${who}` : `[E] o [Click] 🖼️ ${who}`;
        },
        interact: (gs) => {
          gs.trackCapo?.('gallery');
          const d = slot.data;
          gs.notify(d ? `🖼️ ${d.username}${d.activity ? ` · l’ultima volta: ${d.activity}` : ''} · ${this._agoText(d.ts)}.` : '🖼️ Cornice vuota: qui finisce il ritratto del prossimo amico che passa dalla Casa.', 'info');
        },
      });
    }
  }

  _agoText(ts) {
    const min = Math.max(0, Math.round((Date.now() - (ts || 0)) / 60000));
    if (min < 60) return `visto ${min <= 1 ? 'un minuto' : `${min} minuti`} fa`;
    const h = Math.round(min / 60);
    if (h < 24) return `visto ${h === 1 ? 'un’ora' : `${h} ore`} fa`;
    const d = Math.round(h / 24);
    return d === 1 ? 'visto ieri' : `visto ${d} giorni fa`;
  }

  _drawPlaque(slot) {
    const c = slot.tex.image;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#2a1208';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = '#d4a62a';
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, c.width - 8, c.height - 8);
    ctx.textAlign = 'center';
    const d = slot.data;
    if (!d) {
      ctx.fillStyle = '#fde68a';
      ctx.font = 'italic 24px Georgia, serif';
      ctx.fillText('in attesa di un ritratto', c.width / 2, 64);
    } else {
      ctx.fillStyle = '#facc15';
      ctx.font = 'bold 28px Georgia, serif';
      ctx.fillText(String(d.username).slice(0, 18), c.width / 2, 38);
      const grade = [d.isCapo ? '👑 Re' : '', d.ascension > 0 ? `🔱 ${toRoman(d.ascension)}` : '', d.prestige > 0 ? `⭐${d.prestige}` : ''].filter(Boolean).join(' · ');
      ctx.fillStyle = '#fde68a';
      ctx.font = '20px Georgia, serif';
      ctx.fillText(`${grade ? `${grade} · ` : ''}${formatNum(d.money || 0)} €`, c.width / 2, 68);
      ctx.font = 'italic 17px Georgia, serif';
      ctx.fillText(this._agoText(d.ts), c.width / 2, 94);
    }
    slot.tex.needsUpdate = true;
  }

  /** Ritratti dal server (già senza chi è online e senza di te): i più recenti per primi. */
  setPortraits(list, buildAvatar) {
    if (!this._portraitSlots) return;
    const sorted = (Array.isArray(list) ? list : []).slice().sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, this._portraitSlots.length);
    this._portraitSlots.forEach((slot, i) => {
      const p = sorted[i] || null;
      const same = slot.data && p && slot.data.id === p.id && slot.data.ts === p.ts;
      if (same) return;
      if (slot.av) {
        slot.holder.remove(slot.av.group);
        slot.av = null;
      }
      slot.data = p;
      slot.crest.visible = !p;
      if (p && buildAvatar) {
        const av = buildAvatar(p);
        if (av) {
          av.group.position.set(0, 0, 0);
          av.group.scale.setScalar(0.4);
          slot.holder.add(av.group);
          slot.av = av;
          slot.mode = /dorm|letto|pisolin|nottata|sonno/i.test(p.activity || '') ? 'sleep' : p.activity ? 'play' : 'idle';
        }
      }
      this._drawPlaque(slot);
    });
  }

  _animatePortraits(t) {
    for (const s of this._portraitSlots || []) {
      const av = s.av;
      if (!av) continue;
      const k = t + s.phase;
      if (s.mode === 'sleep') {
        av.headGroup.rotation.z = 0.35;
        av.bodyRoot.position.y = Math.sin(k * 1.2) * 0.02;
        av.leftArm.rotation.x = 0;
        av.rightArm.rotation.x = 0;
      } else if (s.mode === 'play') {
        av.rightArm.rotation.x = -1.2 + Math.sin(k * 5) * 0.5;
        av.leftArm.rotation.x = -0.6;
        av.headGroup.rotation.y = Math.sin(k * 0.7) * 0.25;
      } else {
        av.leftArm.rotation.z = Math.max(0, Math.sin(k * 0.8)) * -2.2;
        av.bodyRoot.position.y = Math.abs(Math.sin(k * 1.6)) * 0.03;
      }
    }
  }

  /** Dudu "in trasferta" alla Reggia: due giocano a carte, uno sonnecchia. */
  _buildGuests() {
    const table = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.08, 16), mat(0x7c4a1e));
    table.position.set(7.4, 0.85, 12.6);
    this.group.add(table);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.85, 8), mat(0x5b3714));
    leg.position.set(7.4, 0.42, 12.6);
    this.group.add(leg);
    const cardsM = mat(0xffffff);
    for (let i = 0; i < 5; i += 1) {
      const card = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.01, 0.18), cardsM);
      card.position.set(7.2 + i * 0.1, 0.9, 12.55 + (i % 2) * 0.08);
      card.rotation.y = i * 0.4;
      this.group.add(card);
    }
    this.colliders.push({ minX: 6.75, maxX: 8.05, minZ: 11.95, maxZ: 13.25 });
    this._guestTable = table;
    this._guestTable.visible = true;
    const spots = [
      { x: 6.5, z: 12.6, ry: Math.PI / 2, mode: 'cards' },
      { x: 8.3, z: 12.6, ry: -Math.PI / 2, mode: 'cards' },
      { x: 12.6, z: 13.3, ry: Math.PI, mode: 'sleep' },
    ];
    for (const s of spots) {
      const holder = new THREE.Group();
      holder.position.set(s.x, 0, s.z);
      holder.rotation.y = s.ry;
      holder.visible = false;
      this.group.add(holder);
      const col = { minX: s.x - 0.3, maxX: s.x + 0.3, minZ: s.z - 0.3, maxZ: s.z + 0.3, isActive: () => holder.visible };
      this.colliders.push(col);
      this._guests.push({ holder, mode: s.mode, n: 0, dudu: null });
    }
  }

  /** Scrivania dell'Alibi (v5.47.0): finto ufficio con un PC pieno di fogli Excel. */
  _buildAlibiDesk() {
    const { x, z } = ALIBI_DESK;
    const wood = mat(0x5b3714, { roughness: 0.5 });
    const desk = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.9), wood);
    desk.position.set(x, 0.78, z + 0.15);
    this.group.add(desk);
    for (const [dx, dz] of [
      [-0.8, -0.3],
      [0.8, -0.3],
      [-0.8, 0.6],
      [0.8, 0.6],
    ]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.78, 0.07), wood);
      leg.position.set(x + dx, 0.39, z + dz);
      this.group.add(leg);
    }
    const excel = canvasTex(512, 320, (ctx, w, h) => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#217346';
      ctx.fillRect(0, 0, w, 34);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 20px Arial';
      ctx.fillText('Produzione_Serra_DEFINITIVO_v7.xlsx', 12, 24);
      ctx.strokeStyle = '#d1d5db';
      for (let r = 0; r < 12; r += 1) {
        ctx.beginPath();
        ctx.moveTo(0, 50 + r * 22);
        ctx.lineTo(w, 50 + r * 22);
        ctx.stroke();
      }
      for (let c = 0; c < 6; c += 1) {
        ctx.beginPath();
        ctx.moveTo(c * 85, 34);
        ctx.lineTo(c * 85, h);
        ctx.stroke();
      }
      ctx.fillStyle = '#111';
      ctx.font = '15px Arial';
      for (let r = 0; r < 11; r += 1) for (let c = 0; c < 6; c += 1) ctx.fillText(String(((r * 37 + c * 91) % 900) + 100), c * 85 + 10, 66 + r * 22);
    });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.56), new THREE.MeshStandardMaterial({ map: excel, emissive: 0xffffff, emissiveMap: excel, emissiveIntensity: 0.7 }));
    screen.position.set(x, 1.22, z - 0.18);
    this.group.add(screen);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.64, 0.05), mat(0x111827));
    frame.position.set(x, 1.22, z - 0.22);
    this.group.add(frame);
    const chair = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.9, 0.6), mat(0x111827));
    chair.position.set(x, 0.45, z + 0.95);
    this.group.add(chair);
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(1.2, 0.3),
      new THREE.MeshBasicMaterial({
        map: canvasTex(400, 100, (ctx, w, h) => {
          ctx.fillStyle = '#1f2937';
          ctx.fillRect(0, 0, w, h);
          ctx.fillStyle = '#facc15';
          ctx.font = 'bold 34px Arial';
          ctx.textAlign = 'center';
          ctx.fillText('📊 SCRIVANIA DELL’ALIBI', w / 2, 62);
        }),
      })
    );
    plate.position.set(x, 0.62, z + 0.61);
    this.group.add(plate);
    this.colliders.push({ minX: x - 0.95, maxX: x + 0.95, minZ: z - 0.35, maxZ: z + 0.65 });
    this._interact([desk, screen], {
      stationType: 'royal_desk',
      name: 'Scrivania dell’Alibi',
      getPrompt: (gs, isTouch = false) =>
        gs.capoInspectorAlert?.active ? '📊 Sei alla Scrivania dell’Alibi!' : isTouch ? '🕵️ Fingi di Lavorare' : '[E] o [Click] 🕵️ Fingi di Lavorare · qui ti fai trovare quando arriva l’Ispettore',
      interact: (gs) => {
        if (gs.capoInspectorAlert?.active) return;
        if (gs.isCapoActive?.()) this.callbacks.onFakeWork?.('home');
        else gs.notify('📊 Un foglio Excel pieno di numeri. Quando arriva l’Ispettore, fatti trovare qui.', 'info');
      },
    });
  }

  /** Sala dei Banchetti (v5.47.0): tavola imbandita, Dudu in trasferta, chaise longue del Pisolino. */
  _buildBanquet() {
    const { minX, maxX, minZ, maxZ } = BANQUET_ROOM;
    const w = maxX - minX;
    const d = maxZ - minZ;
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;
    const floorTex = marbleTex();
    floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
    floorTex.repeat.set(3, 3);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.35 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(cx, 0.003, cz);
    floor.receiveShadow = true;
    this.group.add(floor);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat(0x2a1208));
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(cx, H, cz);
    this.group.add(ceil);
    const wallM = mat(0x1e3a2b, { roughness: 0.8 });
    const gold = mat(0xd4a62a, { metalness: 0.8, roughness: 0.3 });
    const box = (sx, sy, sz, x, y, z, m = wallM) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m);
      b.position.set(x, y, z);
      this.group.add(b);
      return b;
    };
    // Muri: Nord (con il futuro varco verso il Giardino d'Inverno), Est, Sud. A Ovest c'è il muro della Sala del Trono.
    // Muro Nord con il varco verso il Giardino d'Inverno (v5.48.0)
    const gg = GARDEN_GATE;
    box(gg.minX - minX, H, 0.2, (minX + gg.minX) / 2, H / 2, minZ + 0.1);
    box(maxX - gg.maxX, H, 0.2, (gg.maxX + maxX) / 2, H / 2, minZ + 0.1);
    box(gg.maxX - gg.minX, H - 3.2, 0.2, (gg.minX + gg.maxX) / 2, 3.2 + (H - 3.2) / 2, minZ + 0.1);
    box(gg.maxX - gg.minX + 0.5, 0.35, 0.3, (gg.minX + gg.maxX) / 2, 3.3, minZ + 0.1, gold);
    box(0.2, H, d, maxX - 0.1, H / 2, cz);
    box(w, H, 0.2, cx, H / 2, maxZ - 0.1);
    box(w - 0.4, 0.12, 0.05, cx, H - 0.3, maxZ - 0.22, gold);
    box(w - 0.4, 0.12, 0.05, cx, H - 0.3, minZ + 0.22, gold);
    this.colliders.push(
      { minX: minX, maxX: GARDEN_GATE.minX, minZ: minZ - 0.3, maxZ: minZ + 0.25 },
      { minX: GARDEN_GATE.maxX, maxX: maxX + 0.3, minZ: minZ - 0.3, maxZ: minZ + 0.25 },
      { minX: maxX - 0.25, maxX: maxX + 0.3, minZ, maxZ },
      { minX, maxX, minZ: maxZ - 0.25, maxZ: maxZ + 0.3 }
    );
    // Tavola imbandita lungo x
    const tableM = mat(0x5b2a12, { roughness: 0.45 });
    const table = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.1, 1.5), tableM);
    table.position.set(18.2, 0.82, 11.2);
    this.group.add(table);
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.02, 1.0), mat(0xfef3c7));
    cloth.position.set(18.2, 0.88, 11.2);
    this.group.add(cloth);
    // Il Bugiardo del Consiglio (v5.49.0): 4 bicchieri da dadi sulla tavola
    for (const [cx2, cz2] of [[17.0, 10.75], [17.0, 11.65], [19.4, 10.75], [19.4, 11.65]]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.07, 0.18, 10), mat(0x7c2d12, { roughness: 0.6 }));
      cup.position.set(cx2, 0.98, cz2);
      this.group.add(cup);
    }
    this._interact([table, cloth], {
      stationType: 'capo_liar',
      name: 'Il Bugiardo del Consiglio',
      getPrompt: (gs, isTouch = false) => (gs.isCapoActive?.() ? (isTouch ? '🎲 Il Bugiardo del Consiglio' : '[E] o [Click] 🎲 Il Bugiardo del Consiglio') : '🔒 Il Bugiardo del Consiglio · solo per il Capo della Serra'),
      interact: (gs) => (gs.isCapoActive?.() ? this.callbacks.onWinterGame?.('liar') : null),
    });
    for (const lx of [16.5, 19.9]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.8, 1.1), tableM);
      leg.position.set(lx, 0.4, 11.2);
      this.group.add(leg);
    }
    const dishM = [mat(0xf97316), mat(0x84cc16), mat(0xef4444), mat(0xfacc15)];
    for (let i = 0; i < 8; i += 1) {
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.04, 12), mat(0xffffff));
      plate.position.set(16.65 + (i % 4) * 1.05, 0.9, 11.2 + (i < 4 ? -0.45 : 0.45));
      this.group.add(plate);
      const food = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), dishM[i % 4]);
      food.position.set(plate.position.x, 0.97, plate.position.z);
      this.group.add(food);
    }
    for (const fx of [17.2, 19.2]) {
      const cand = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.4, 8), mat(0xfef9c3, { emissive: 0xfde68a, emissiveIntensity: 0.9 }));
      cand.position.set(fx, 1.08, 11.2);
      this.group.add(cand);
    }
    this.colliders.push({ minX: 16.1, maxX: 20.3, minZ: 10.35, maxZ: 12.05 });
    // Chaise longue del Pisolino Furtivo (angolo Sud-Est)
    const napG = new THREE.Group();
    napG.position.set(21.2, 0, 13.0);
    napG.rotation.y = Math.PI;
    const velvet = mat(0x7c3aed, { roughness: 0.9 });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.35, 2.0), velvet);
    seat.position.y = 0.4;
    napG.add(seat);
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.7, 0.3), velvet);
    back.position.set(0, 0.75, -0.85);
    back.rotation.x = -0.35;
    napG.add(back);
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.15, 0.35), mat(0xfde68a));
    pillow.position.set(0, 0.66, -0.6);
    napG.add(pillow);
    for (const [lx, lz] of [
      [-0.35, -0.9],
      [0.35, -0.9],
      [-0.35, 0.9],
      [0.35, 0.9],
    ]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.24, 6), gold);
      leg.position.set(lx, 0.12, lz);
      napG.add(leg);
    }
    this.group.add(napG);
    this.colliders.push({ minX: 20.75, maxX: 21.65, minZ: 11.95, maxZ: 14.05 });
    const zzz = constructionSign('😴 PISOLINO FURTIVO', 'il Capo è “in riunione”', { warn: false });
    zzz.scale.setScalar(0.7);
    zzz.position.set(maxX - 0.22, 2.3, 13.0);
    zzz.rotation.y = -Math.PI / 2;
    this.group.add(zzz);
    this._interact([seat, back, pillow], {
      stationType: 'capo_nap',
      name: 'Pisolino Furtivo',
      getPrompt: (gs, isTouch = false) =>
        gs.isCapoActive?.() ? (isTouch ? '😴 Pisolino Furtivo' : '[E] o [Click] 😴 Fai un Pisolino Furtivo') : '🔒 Pisolino Furtivo · solo per il Capo della Serra',
      interact: (gs) => (gs.isCapoActive?.() ? this.callbacks.onNap?.('home') : null),
    });
    // Lampadario e una sola luce sempre accesa
    const crystalM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff1c1, emissiveIntensity: 1.3, roughness: 0.1 });
    for (const lx of [17.0, 19.5]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.06, 6, 12), gold);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(lx, H - 1.1, 11.2);
      this.group.add(ring);
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), crystalM);
        c.position.set(lx + Math.cos(a) * 0.7, H - 1.25, 11.2 + Math.sin(a) * 0.7);
        this.group.add(c);
      }
    }
    const light = new THREE.PointLight(0xffe2a8, 30, 15, 1.4);
    light.position.set(cx, H - 1.6, cz);
    this.group.add(light);
    // Posti a tavola per i Dudu in trasferta (fino a 6)
    this._banquetSpots = [];
    for (let i = 0; i < 6; i += 1) {
      const side = i < 3 ? -1 : 1;
      const sx = 16.9 + (i % 3) * 1.3;
      const sz = 11.2 + side * 1.2;
      const holder = new THREE.Group();
      holder.position.set(sx, 0, sz);
      holder.rotation.y = side < 0 ? 0 : Math.PI;
      holder.visible = false;
      this.group.add(holder);
      this.colliders.push({ minX: sx - 0.3, maxX: sx + 0.3, minZ: sz - 0.3, maxZ: sz + 0.3, isActive: () => holder.visible });
      this._guests.push({ holder, mode: 'cards', n: 0, dudu: null, banquet: true });
    }
  }

  /** Giochi Reali (v5.48.0): 3 cabinati d'oro sul muro Est, Tavolo del Re e Banco del Re. */
  _buildRoyalGames() {
    const gold = mat(0xd4a62a, { metalness: 0.8, roughness: 0.3 });
    const capoOnly = (id, icon, name) => ({
      stationType: `royal_${id}`,
      name,
      getPrompt: (gs, isTouch = false) => (gs.isCapoActive?.() ? (isTouch ? `${icon} ${name}` : `[E] o [Click] ${icon} ${name}`) : `🔒 ${name} · solo per il Capo della Serra`),
      interact: (gs) => (gs.isCapoActive?.() ? this.callbacks.onRoyalGame?.(id) : null),
    });
    const screenTex = (icon, title, sub, c1, c2) =>
      canvasTex(256, 320, (ctx, w, h) => {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, c1);
        g.addColorStop(1, c2);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 8;
        ctx.strokeRect(8, 8, w - 16, h - 16);
        ctx.textAlign = 'center';
        ctx.font = '110px serif';
        ctx.fillText(icon, w / 2, 150);
        ctx.fillStyle = '#facc15';
        ctx.font = 'bold 30px Georgia, serif';
        ctx.fillText(title, w / 2, 220);
        ctx.fillStyle = '#fde68a';
        ctx.font = '22px Georgia, serif';
        ctx.fillText(sub, w / 2, 262);
      });
    const cabinets = [
      { id: 'slot', z: 7.7, icon: '🎰', name: 'Slot del Re', sub: '5 rulli · 9 linee', c1: '#7f1d1d', c2: '#2a0610' },
      { id: 'roulette', z: 9.3, icon: '🎡', name: 'Roulette Imperiale', sub: 'due ruote', c1: '#14532d', c2: '#052e16' },
      { id: 'aviator', z: 10.9, icon: '✈️', name: 'Aviator Reale', sub: 'fino a 6 aerei', c1: '#1e3a8a', c2: '#0b1435' },
    ];
    const x = BANQUET_ROOM.maxX - 0.55;
    for (const c of cabinets) {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.1, 1.0), mat(0x1c0a12, { roughness: 0.4 }));
      body.position.set(x, 1.05, c.z);
      this.group.add(body);
      const tex = screenTex(c.icon, c.name.split(' ')[0].toUpperCase(), c.sub, c.c1, c.c2);
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 1.0), new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.65 }));
      screen.position.set(x - 0.36, 1.35, c.z);
      screen.rotation.y = -Math.PI / 2;
      this.group.add(screen);
      const crown = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.3, 5), gold);
      crown.position.set(x, 2.28, c.z);
      this.group.add(crown);
      const ledge = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.06, 0.9), gold);
      ledge.position.set(x - 0.45, 0.85, c.z);
      this.group.add(ledge);
      this.colliders.push({ minX: x - 0.55, maxX: x + 0.4, minZ: c.z - 0.52, maxZ: c.z + 0.52 });
      this._interact([body, screen], capoOnly(c.id, c.icon, c.name));
    }
    // Tavolo del Re (Poker a 9 posti): tondo, panno rosso e bordo d'oro
    const px = 16.6;
    const pz = 9.0;
    const felt = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.08, 24), mat(0x7f1d1d, { roughness: 0.9 }));
    felt.position.set(px, 0.84, pz);
    this.group.add(felt);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.06, 6, 24), gold);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(px, 0.88, pz);
    this.group.add(rim);
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.3, 0.8, 10), gold);
    foot.position.set(px, 0.4, pz);
    this.group.add(foot);
    for (let i = 0; i < 9; i += 1) {
      const a = (i / 9) * Math.PI * 2;
      const chip = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 10), mat(i % 3 ? 0xfacc15 : 0x111827));
      chip.position.set(px + Math.cos(a) * 0.55, 0.9, pz + Math.sin(a) * 0.55);
      this.group.add(chip);
    }
    const pokerSign = constructionSign('👑 TAVOLO DEL RE', 'Poker a 9 posti', { warn: false });
    pokerSign.scale.setScalar(0.6);
    pokerSign.position.set(px, 2.3, pz);
    pokerSign.rotation.y = -Math.PI / 2;
    this.group.add(pokerSign);
    this.colliders.push({ minX: px - 0.82, maxX: px + 0.82, minZ: pz - 0.82, maxZ: pz + 0.82 });
    this._interact([felt, rim], capoOnly('poker', '♠️', 'Tavolo del Re'));
    // Banco del Re (Blackjack, il Berò fa il banco): mezzaluna verde contro il muro Sud-Ovest
    const bx = 15.5;
    const bz = 13.55;
    const half = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.08, 20, 1, false, Math.PI / 2, Math.PI), mat(0x166534, { roughness: 0.9 }));
    half.position.set(bx, 0.86, bz);
    this.group.add(half);
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.82, 0.5), mat(0x3b1a0a));
    base.position.set(bx, 0.41, bz + 0.2);
    this.group.add(base);
    const bankSign = constructionSign('♠️ BANCO DEL RE', 'il banco è il Berò', { warn: false });
    bankSign.scale.setScalar(0.65);
    bankSign.position.set(bx, 2.2, BANQUET_ROOM.maxZ - 0.22);
    bankSign.rotation.y = Math.PI;
    this.group.add(bankSign);
    this.colliders.push({ minX: bx - 0.88, maxX: bx + 0.88, minZ: bz - 0.88, maxZ: BANQUET_ROOM.maxZ });
    this._interact([half, base], {
      stationType: 'royal_bank',
      name: 'Banco del Re',
      getPrompt: (gs, isTouch = false) => {
        if (gs.isCapoActive?.()) return isTouch ? '♠️ Banco del Re' : '[E] o [Click] ♠️ Fai il Banco del Re';
        if (gs.isCourtGuest?.()) return isTouch ? '♠️ Gioca al Banco del Re' : `[E] o [Click] ♠️ Gioca contro il banco di ${gs.getCourtHost()?.name || 'un Re'}`;
        return '🔒 Banco del Re · solo per il Capo della Serra';
      },
      interact: (gs) => (gs.isCapoActive?.() ? this.callbacks.onRoyalGame?.('bank') : gs.isCourtGuest?.() ? this.callbacks.onWinterGame?.('guestBank') : null),
    });
  }

  /** Giardino d'Inverno (v5.48.0): serra di vetro tra Garage e Sala dei Banchetti. */
  _buildGarden() {
    const { minX, maxX, minZ, maxZ } = GARDEN_ROOM;
    const w = maxX - minX;
    const d = maxZ - minZ;
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;
    const GH = 4.4;
    const floorTex = canvasTex(256, 256, (ctx, cw, chh) => {
      ctx.fillStyle = '#b45f3c';
      ctx.fillRect(0, 0, cw, chh);
      ctx.strokeStyle = 'rgba(60, 25, 10, 0.5)';
      ctx.lineWidth = 3;
      for (let i = 0; i <= 4; i += 1) {
        ctx.beginPath();
        ctx.moveTo(i * 64, 0);
        ctx.lineTo(i * 64, chh);
        ctx.moveTo(0, i * 64);
        ctx.lineTo(cw, i * 64);
        ctx.stroke();
      }
    });
    floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
    floorTex.repeat.set(w / 2, d / 2);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.85 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(cx, 0.004, cz);
    floor.receiveShadow = true;
    this.group.add(floor);
    // Tetto di vetro con i montanti
    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshStandardMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.22, roughness: 0.1, metalness: 0.1, depthWrite: false, side: THREE.DoubleSide })
    );
    glass.rotation.x = Math.PI / 2;
    glass.position.set(cx, GH, cz);
    this.group.add(glass);
    const frameM = mat(0xf8fafc, { roughness: 0.4 });
    for (let fx = minX + 1.1; fx < maxX; fx += 1.1) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, d), frameM);
      bar.position.set(fx, GH - 0.04, cz);
      this.group.add(bar);
    }
    const wallG = mat(0x2f4f3a, { roughness: 0.85 });
    const wallT = mat(0x5b1020, { roughness: 0.8 });
    const box = (sx, sy, sz, x, y, z, m = wallG) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m);
      b.position.set(x, y, z);
      this.group.add(b);
      return b;
    };
    const DOOR_H = 3.0;
    // Muro Nord (verso il Garage) con la porta di vetro
    const gd = GARDEN_GARAGE_DOOR;
    box(gd.minX - minX, GH, 0.2, (minX + gd.minX) / 2, GH / 2, minZ);
    box(maxX - gd.maxX, GH, 0.2, (gd.maxX + maxX) / 2, GH / 2, minZ);
    box(gd.maxX - gd.minX, GH - DOOR_H, 0.2, (gd.minX + gd.maxX) / 2, DOOR_H + (GH - DOOR_H) / 2, minZ);
    // Muro Est, muro Ovest (lato giardino del muro della Cucina) e muro Sud verso la Sala del Trono
    box(0.2, GH, d, maxX - 0.1, GH / 2, cz);
    box(0.18, GH, d, minX + 0.11, GH / 2, cz);
    box(BANQUET_ROOM.minX - minX, H, 0.1, (minX + BANQUET_ROOM.minX) / 2, H / 2, maxZ - 0.05);
    box(BANQUET_ROOM.minX - minX, H, 0.1, (minX + BANQUET_ROOM.minX) / 2, H / 2, maxZ + 0.05, wallT);
    this.colliders.push(
      { minX, maxX: gd.minX, minZ: minZ - 0.25, maxZ: minZ + 0.25 },
      { minX: gd.maxX, maxX: maxX + 0.3, minZ: minZ - 0.25, maxZ: minZ + 0.25 },
      { minX: maxX - 0.25, maxX: maxX + 0.3, minZ, maxZ },
      { minX: minX - 0.2, maxX: minX + 0.25, minZ, maxZ }
    );
    // Porta di vetro verso il Garage: si apre solo per il Capo della Serra
    const doorM = new THREE.MeshStandardMaterial({ color: 0xa7f3d0, transparent: true, opacity: 0.45, roughness: 0.1, metalness: 0.2 });
    const doorW = gd.maxX - gd.minX;
    this._gardenDoor = [];
    for (const side of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(side < 0 ? gd.minX : gd.maxX, 0, minZ);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(doorW / 2, DOOR_H, 0.06), doorM);
      panel.position.set((-side * doorW) / 4, DOOR_H / 2, 0);
      pivot.add(panel);
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.05, DOOR_H, 0.08), mat(0xd4a62a, { metalness: 0.8, roughness: 0.3 }));
      edge.position.set(-side * (doorW / 2 - 0.03), DOOR_H / 2, 0);
      pivot.add(edge);
      this.group.add(pivot);
      this._gardenDoor.push({ pivot, side });
      this._interact(panel, {
        stationType: 'garden_door',
        name: 'Giardino d’Inverno',
        getPrompt: (gs) => (gs.isCapoActive?.() ? '🌿 Giardino d’Inverno del Berò' : gs.isCourtGuest?.() ? '🎩 Giardino d’Inverno · ospite della Corte' : '🔒 Giardino d’Inverno · solo per il Capo della Serra'),
        interact: (gs) => {
          if (!gs.canEnterRoyalWing?.()) gs.notify('🔒 Il Giardino d’Inverno è del Capo della Serra.', 'info');
        },
      });
    }
    this.colliders.push({ minX: gd.minX, maxX: gd.maxX, minZ: minZ - 0.2, maxZ: minZ + 0.2, isActive: () => !this._open });
    const gardenSign = constructionSign('🌿 GIARDINO D’INVERNO', 'del Berò', { warn: false });
    gardenSign.scale.setScalar(0.6);
    gardenSign.position.set((gd.minX + gd.maxX) / 2, DOOR_H + 0.45, minZ - 0.12);
    gardenSign.rotation.y = Math.PI;
    this.group.add(gardenSign);
    // Fontana
    const stone = mat(0xe7e5e4, { roughness: 0.5 });
    const fx = 16.6;
    const fz = 3.9;
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.0, 0.5, 18), stone);
    basin.position.set(fx, 0.25, fz);
    this.group.add(basin);
    const water = new THREE.Mesh(new THREE.CircleGeometry(0.85, 18), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 0.35, roughness: 0.1 }));
    water.rotation.x = -Math.PI / 2;
    water.position.set(fx, 0.505, fz);
    this.group.add(water);
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.1, 10), stone);
    column.position.set(fx, 0.8, fz);
    this.group.add(column);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.2, 0.18, 14), stone);
    bowl.position.set(fx, 1.38, fz);
    this.group.add(bowl);
    this._fountainJet = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshStandardMaterial({ color: 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 0.6, transparent: true, opacity: 0.8 }));
    this._fountainJet.position.set(fx, 1.6, fz);
    this.group.add(this._fountainJet);
    this.colliders.push({ minX: fx - 1.0, maxX: fx + 1.0, minZ: fz - 1.0, maxZ: fz + 1.0 });
    // Aiuole e vasi lungo i muri
    const leafM = [mat(0x15803d), mat(0x16a34a), mat(0x65a30d)];
    const flowerM = [mat(0xf472b6), mat(0xfacc15), mat(0xf97316), mat(0xa78bfa)];
    const potM = mat(0xc2410c, { roughness: 0.9 });
    const plant = (x, z, s = 1, i = 0) => {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * s, 0.16 * s, 0.35 * s, 10), potM);
      pot.position.set(x, 0.175 * s, z);
      this.group.add(pot);
      const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32 * s, 0), leafM[i % 3]);
      bush.position.set(x, 0.55 * s, z);
      this.group.add(bush);
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.08 * s, 6, 5), flowerM[i % 4]);
      fl.position.set(x + 0.12 * s, 0.78 * s, z - 0.08 * s);
      this.group.add(fl);
    };
    let k = 0;
    for (let px = 14.2; px < 20.6; px += 1.15) plant(px, minZ + 0.45, 1, k++);
    for (let pz = 2.2; pz < 6.2; pz += 1.05) plant(minX + 0.45, pz, 1.1, k++);
    for (const px of [14.6, 16.4, 20.8]) plant(px, maxZ - 0.45, 1.2, k++);
    this.colliders.push(
      { minX: 13.9, maxX: 20.9, minZ: minZ, maxZ: minZ + 0.75 },
      { minX: minX, maxX: minX + 0.8, minZ: 1.9, maxZ: maxZ }
    );
    // Amaca del Pisolino Furtivo (angolo Nord-Est)
    const wood = mat(0x7c4a21);
    const hx = 21.35;
    for (const hz of [1.95, 5.05]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.9, 8), wood);
      post.position.set(hx, 0.95, hz);
      this.group.add(post);
    }
    const cloth = mat(0xf59e0b, { roughness: 0.95 });
    const hammock = [];
    for (let i = 0; i < 9; i += 1) {
      const t = i / 8;
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.07, 0.36), cloth);
      seg.position.set(hx, 1.3 - Math.sin(t * Math.PI) * 0.5, 2.25 + t * 2.5);
      seg.rotation.x = Math.cos(t * Math.PI) * 0.55;
      this.group.add(seg);
      hammock.push(seg);
    }
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.32), mat(0xfde68a));
    pillow.position.set(hx, 1.1, 2.55);
    this.group.add(pillow);
    hammock.push(pillow);
    this.colliders.push({ minX: hx - 0.5, maxX: maxX, minZ: 1.8, maxZ: 5.2 });
    this._interact(hammock, {
      stationType: 'capo_nap',
      name: 'Pisolino Furtivo',
      getPrompt: (gs, isTouch = false) =>
        gs.isCapoActive?.() ? (isTouch ? '😴 Amaca del Pisolino' : '[E] o [Click] 😴 Pisolino sull’amaca') : '🔒 Pisolino Furtivo · solo per il Capo della Serra',
      interact: (gs) => (gs.isCapoActive?.() ? this.callbacks.onNap?.('home') : null),
    });
    // Torre di Bancali (v5.49.0): bancali impilati, si gioca da qui
    const palletM = mat(0xc69c6d);
    const pallets = [];
    for (let i = 0; i < 4; i += 1) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.14, 0.8), palletM);
      p.position.set(12.75, 0.07 + i * 0.16, 5.6);
      p.rotation.y = (i % 2 ? 0.08 : -0.06) * (i + 1);
      this.group.add(p);
      pallets.push(p);
    }
    this._interact(pallets, {
      stationType: 'capo_tower',
      name: 'Torre di Bancali',
      getPrompt: (gs, isTouch = false) => (gs.isCapoActive?.() ? (isTouch ? '🚜 Torre di Bancali' : '[E] o [Click] 🚜 Torre di Bancali') : '🔒 Torre di Bancali · solo per il Capo della Serra'),
      interact: (gs) => (gs.isCapoActive?.() ? this.callbacks.onWinterGame?.('tower') : null),
    });
    this.colliders.push({ minX: 12.2, maxX: 13.3, minZ: 5.15, maxZ: maxZ });
    const torre = constructionSign('🚜 TORRE DI BANCALI', 'il mini-muletto ti aspetta', { warn: false });
    torre.scale.setScalar(0.6);
    torre.position.set(12.75, 1.5, maxZ - 0.12);
    torre.rotation.y = Math.PI;
    this.group.add(torre);
    // Dudu che annaffiano (fino a 2)
    for (const [sx, sz, ry] of [
      [14.6, 2.5, Math.PI],
      [19.6, 5.5, 0.4],
    ]) {
      const holder = new THREE.Group();
      holder.position.set(sx, 0, sz);
      holder.rotation.y = ry;
      holder.visible = false;
      this.group.add(holder);
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.22, 8), mat(0x22c55e));
      can.position.set(0.28, 0.75, 0.2);
      holder.add(can);
      this.colliders.push({ minX: sx - 0.3, maxX: sx + 0.3, minZ: sz - 0.3, maxZ: sz + 0.3, isActive: () => holder.visible });
      this._guests.push({ holder, mode: 'work', n: 0, dudu: null, garden: true });
    }
    // Una sola luce sempre accesa
    const light = new THREE.PointLight(0xe8ffe8, 26, 14, 1.4);
    light.position.set(cx, GH - 0.8, cz);
    this.group.add(light);
  }

  /** Arredo da Re nelle stanze di sempre (solo decorazioni, nessuna collisione). */
  _buildDecor() {
    const tex = crestTex();
    const banner = (x, y, z, ry) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.1), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8, side: THREE.DoubleSide }));
      m.position.set(x, y, z);
      m.rotation.y = ry;
      this.decor.add(m);
    };
    // Arazzi del Berò: Cucina (muro Est, ai lati della porta del Garage) e Sala Giochi (alti, sopra i giochi)
    banner(11.34, 4.2, -6.8, -Math.PI / 2);
    banner(11.34, 4.2, 4.6, -Math.PI / 2);
    banner(-26.34, 5.0, -7.6, Math.PI / 2);
    banner(-26.34, 5.0, 13.0, Math.PI / 2);
    banner(-8.7, 4.6, -7.6, -Math.PI / 2);
    // Tappeto rosso dalla porta della Camera al portone dell'Ala Reale
    const red = mat(0xb91c1c, { roughness: 0.9 });
    const carpet = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.02, 1.2), red);
    carpet.position.set(4.0, 0.022, 5.6);
    this.decor.add(carpet);
    const trim = mat(0xd4a62a, { metalness: 0.8, roughness: 0.3 });
    for (const dz of [-0.62, 0.62]) {
      const t = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.025, 0.06), trim);
      t.position.set(4.0, 0.024, 5.6 + dz);
      this.decor.add(t);
    }
    // Corone d'oro sopra le porte
    const crownM = mat(0xe8b923, { metalness: 0.85, roughness: 0.25, emissive: 0x3a2500, emissiveIntensity: 0.5 });
    for (const [x, y, z] of [
      [0, 3.75, 6.3],
      [11.3, 4.2, -2.4],
    ]) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.45, 5), crownM);
      c.position.set(x, y, z);
      this.decor.add(c);
    }
  }

  /** Porta, arredo e Dudu in trasferta secondo lo stato del Capo. */
  sync(gameState) {
    const capo = Boolean(gameState?.isCapoActive?.());
    this._open = capo || Boolean(gameState?.canEnterRoyalWing?.());
    const guest = !capo && this._open;
    this.decor.visible = capo;
    if (this._throneMax) this._throneMax.visible = Boolean(gameState?.isCapoKing?.());
    const st = capo ? gameState.getCapoStatus() : null;
    this._drawBoard(st);
    // Ospiti: i Dudu dal Due in su, i più recenti nella Sala del Trono (3), gli altri a tavola nei Banchetti (6).
    const list = capo
      ? (gameState.capo?.dudus || []).filter((d) => d.n >= 2).slice(-this._guests.length).reverse()
      : guest
        ? [2, 3, 4].map((n) => ({ n, look: n % 3, trait: 'chatty' })) // l'ospite vede i Dudu del Re che lo ha fatto entrare
        : [];
    this._guests.forEach((g, i) => {
      const info = list[i];
      g.holder.visible = Boolean(info);
      if (!info) return;
      if (g.n !== info.n) {
        if (g.dudu) g.holder.remove(g.dudu);
        g.dudu = buildDudu(info.n, { look: info.look });
        if (g.mode === 'sleep') g.dudu.rotation.x = -0.25;
        g.holder.add(g.dudu);
        g.n = info.n;
      }
      const trait = DUDU_TRAITS[info.trait];
      setDuduTag(g.dudu, duduName(info.n).toUpperCase(), g.mode === 'sleep' ? '💤 in trasferta' : trait ? `${trait.icon} ${trait.name}` : '');
    });
  }

  update(dt, playerPos) {
    this._time += dt;
    if (this._open && playerPos) {
      const b = BANQUET_ROOM;
      const inside = playerPos.x > b.minX + 0.3 && playerPos.x < b.maxX && playerPos.z > b.minZ && playerPos.z < b.maxZ;
      if (inside && !this._inBanquet) this.callbacks.onEnterBanquet?.();
      this._inBanquet = inside;
      const gr = GARDEN_ROOM;
      const inGarden = playerPos.x > gr.minX + 0.3 && playerPos.x < gr.maxX && playerPos.z > gr.minZ + 0.3 && playerPos.z < gr.maxZ;
      if (inGarden && !this._inGarden) this.callbacks.onEnterGarden?.();
      this._inGarden = inGarden;
    }
    for (const { pivot, side } of this._gardenDoor || []) {
      const want = (this._open ? 1 : 0) * side * 1.45;
      pivot.rotation.y += (want - pivot.rotation.y) * Math.min(1, dt * 3);
    }
    if (this._fountainJet) {
      const t = this._time * 3;
      this._fountainJet.position.y = 1.6 + Math.abs(Math.sin(t)) * 0.25;
      this._fountainJet.scale.setScalar(0.8 + Math.abs(Math.cos(t)) * 0.4);
    }
    const target = this._open ? 1 : 0;
    for (const { pivot, side } of this._doorPanels || []) {
      const want = target * side * -1.45;
      pivot.rotation.y += (want - pivot.rotation.y) * Math.min(1, dt * 3);
    }
    this._animatePortraits(this._time);
    for (const g of this._guests) {
      if (!g.holder.visible || !g.dudu) continue;
      animateDudu(g.dudu, this._time, g.mode);
      faceDuduTag(g.dudu, playerPos);
    }
  }
}
