import * as THREE from 'three';
import { buildDudu, animateDudu, setDuduTag, faceDuduTag } from './DuduBuilder.js';
import { DUDU_TRAITS, duduName, ALIBI_DESK } from '../CapoCatalog.js';
import { formatNum } from '../utils/MoneyFormat.js';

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
        getPrompt: (gs) => (gs.isCapoActive?.() ? '👑 Ala Reale del Berò' : '🔒 Ala Reale del Berò · solo per il Capo della Serra'),
        interact: (gs) => {
          if (!gs.isCapoActive?.()) gs.notify('🔒 L’Ala Reale è del Capo della Serra. Un giorno, forse…', 'info');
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
    this.group.add(g);
    this.colliders.push({ minX: 12.0, maxX: 14.3, minZ: 9.3, maxZ: 11.7 });
    const hit = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.2, 2.6), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(13.1, 1.6, 10.5);
    this.group.add(hit);
    this._interact(hit, {
      stationType: 'royal_throne',
      name: 'Trono del Berò',
      getPrompt: (gs, isTouch = false) => (isTouch ? '👑 Siediti sul trono' : '[E] o [Click] 👑 Siediti sul trono del Berò'),
      interact: (gs) => {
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
    ctx.fillText(st.chapter ? `👑 ${st.season.name} · Cap.${st.chapter.num}: ${st.chapter.name}` : `🌷 ${st.season.name} completata!`, 36, 450);
    this._boardTex.needsUpdate = true;
  }

  /** Galleria dei Ritratti (si riempie nella Fase 4): per ora i ritratti del Berò. */
  _buildGallery() {
    const tex = crestTex('BERÒ', 'CAPO DELLA SERRA');
    const gold = mat(0xd4a62a, { metalness: 0.8, roughness: 0.3 });
    for (let i = 0; i < 3; i += 1) {
      const x = 7.6 + i * 2.2;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.8, 0.08), gold);
      frame.position.set(x, 2.6, THRONE_ROOM.maxZ - 0.24);
      this.group.add(frame);
      const pic = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.6), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }));
      pic.position.set(x, 2.6, THRONE_ROOM.maxZ - 0.29);
      pic.rotation.y = Math.PI;
      this.group.add(pic);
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
      getPrompt: (gs) => (gs.capoInspectorAlert?.active ? '📊 Sei alla Scrivania dell’Alibi!' : '📊 Scrivania dell’Alibi · qui ti fai trovare quando arriva l’Ispettore'),
      interact: (gs) => gs.notify('📊 Un foglio Excel pieno di numeri. Quando arriva l’Ispettore, fatti trovare qui.', 'info'),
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
    box(w, H, 0.2, cx, H / 2, minZ + 0.1);
    box(0.2, H, d, maxX - 0.1, H / 2, cz);
    box(w, H, 0.2, cx, H / 2, maxZ - 0.1);
    box(w - 0.4, 0.12, 0.05, cx, H - 0.3, maxZ - 0.22, gold);
    box(w - 0.4, 0.12, 0.05, cx, H - 0.3, minZ + 0.22, gold);
    this.colliders.push(
      { minX: minX, maxX: maxX + 0.3, minZ: minZ - 0.3, maxZ: minZ + 0.25 },
      { minX: maxX - 0.25, maxX: maxX + 0.3, minZ, maxZ },
      { minX, maxX, minZ: maxZ - 0.25, maxZ: maxZ + 0.3 }
    );
    const giardino = constructionSign('🚧 GIARDINO D’INVERNO', 'in costruzione (Autunno)');
    giardino.position.set(18.5, 2.0, minZ + 0.22);
    this.group.add(giardino);
    const games = constructionSign('🎰 GIOCHI REALI · BANCO DEL RE', 'in arrivo (Autunno)');
    games.position.set(maxX - 0.22, 2.4, 9.0);
    games.rotation.y = -Math.PI / 2;
    this.group.add(games);
    // Tavola imbandita lungo x
    const tableM = mat(0x5b2a12, { roughness: 0.45 });
    const table = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.1, 1.5), tableM);
    table.position.set(18.6, 0.82, 11.2);
    this.group.add(table);
    const cloth = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.02, 1.0), mat(0xfef3c7));
    cloth.position.set(18.6, 0.88, 11.2);
    this.group.add(cloth);
    for (const lx of [16.6, 20.6]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.8, 1.1), tableM);
      leg.position.set(lx, 0.4, 11.2);
      this.group.add(leg);
    }
    const dishM = [mat(0xf97316), mat(0x84cc16), mat(0xef4444), mat(0xfacc15)];
    for (let i = 0; i < 8; i += 1) {
      const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.04, 12), mat(0xffffff));
      plate.position.set(16.9 + (i % 4) * 1.15, 0.9, 11.2 + (i < 4 ? -0.45 : 0.45));
      this.group.add(plate);
      const food = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), dishM[i % 4]);
      food.position.set(plate.position.x, 0.97, plate.position.z);
      this.group.add(food);
    }
    for (const fx of [17.4, 19.8]) {
      const cand = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.4, 8), mat(0xfef9c3, { emissive: 0xfde68a, emissiveIntensity: 0.9 }));
      cand.position.set(fx, 1.08, 11.2);
      this.group.add(cand);
    }
    this.colliders.push({ minX: 16.2, maxX: 21.0, minZ: 10.35, maxZ: 12.05 });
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
    for (const lx of [17.2, 20.0]) {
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
      const sx = 17.2 + (i % 3) * 1.4;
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
    this._open = capo;
    this.decor.visible = capo;
    const st = capo ? gameState.getCapoStatus() : null;
    this._drawBoard(st);
    // Ospiti: i Dudu dal Due in su, i più recenti nella Sala del Trono (3), gli altri a tavola nei Banchetti (6).
    const list = capo ? (gameState.capo?.dudus || []).filter((d) => d.n >= 2).slice(-9).reverse() : [];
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
    }
    const target = this._open ? 1 : 0;
    for (const { pivot, side } of this._doorPanels || []) {
      const want = target * side * -1.45;
      pivot.rotation.y += (want - pivot.rotation.y) * Math.min(1, dt * 3);
    }
    for (const g of this._guests) {
      if (!g.holder.visible || !g.dudu) continue;
      animateDudu(g.dudu, this._time, g.mode);
      faceDuduTag(g.dudu, playerPos);
    }
  }
}
