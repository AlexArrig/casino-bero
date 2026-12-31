import * as THREE from 'three';
import { screenReady } from './ScreenCulling.js';
import { CanvasGlow } from './CanvasGlow.js';

/**
 * Insegna animata "Ristorante della Friggitora" (v5.44.1): una per livello della cucina.
 * Disegnata su canvas e ridisegnata ~10 volte al secondo solo per il livello visibile:
 * lampadine a rincorsa, fiamme sotto la padella, riflesso che scorre sul nome, stelle che brillano.
 */
export const LOGO_TIERS = [
  { kind: 'TRATTORIA', name: 'La Friggitora', sub: 'CUCINA DI CASA · PARLA CON LEI', accent: '#ff7b47', glow: '#ffb38a', stars: 0 },
  { kind: 'OSTERIA', name: 'La Friggitora', sub: 'CUCINA NUOVA · PARLA CON LEI', accent: '#ff9f43', glow: '#ffd29a', stars: 0 },
  { kind: 'BISTROT', name: 'La Friggitora', sub: 'PIATTI RICCHI · PARLA CON LEI', accent: '#f4c44e', glow: '#ffe7a3', stars: 1 },
  { kind: 'RISTORANTE', name: 'La Friggitora', sub: 'TUTTI GLI UTENSILI · PARLA CON LEI', accent: '#38bdf8', glow: '#a5e3ff', stars: 2 },
  { kind: 'STELLATO', name: 'La Friggitora', sub: 'SCEGLI IL PIATTO DAL BANCONE', accent: '#f4c44e', glow: '#fff1b8', stars: 3 },
  { kind: 'REGINA', name: 'La Friggitora', sub: 'IL MIGLIOR BANCONE DEL MONDO', accent: '#7dd3fc', glow: '#e0f7ff', stars: 3, crown: true },
];

const W = 1024;
const H = 512;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function star(ctx, cx, cy, r, color) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.45;
    ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

export class FriggitoraLogo {
  constructor(level) {
    this.tier = LOGO_TIERS[Math.max(0, Math.min(LOGO_TIERS.length - 1, level))];
    this.canvas = document.createElement('canvas');
    this.canvas.width = W;
    this.canvas.height = H;
    this.ctx = this.canvas.getContext('2d');
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 4;
    this._acc = 1;
    this._glow = new CanvasGlow(W, H); // v5.116.1: bagliori pronti una volta (prima shadowBlur a ogni ridisegno: micro-scatti)
    this._glow.enabled = false; // v5.116.2: niente maschere per le insegne mai viste (si ridisegna appena è in vista)
    this.draw(0);
    this._glow.enabled = true;
  }

  /** Mesh dell'insegna (larghezza in metri, altezza = metà). */
  createMesh(width) {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(width, width / 2, 0.06),
      new THREE.MeshStandardMaterial({
        map: this.texture,
        emissive: 0xffffff,
        emissiveMap: this.texture,
        emissiveIntensity: 0.55,
        roughness: 0.4,
      })
    );
    return m;
  }

  update(dt, time) {
    this._acc += dt;
    if (this._acc < 0.1) return;
    if (!screenReady(this.texture)) return; // v5.100.0: solo se si vede
    this._acc = 0;
    this.draw(time);
  }

  draw(t) {
    const ctx = this.ctx;
    const T = this.tier;
    ctx.clearRect(0, 0, W, H);

    // Fondo scuro con sfumatura
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#2a1122');
    bg.addColorStop(1, '#0f0710');
    roundRect(ctx, 6, 6, W - 12, H - 12, 60);
    ctx.fillStyle = bg;
    ctx.fill();

    // Doppia cornice
    const glow = this._glow;
    glow.paint(ctx, 'frame', 24, (c) => { c.lineWidth = 10; roundRect(c, 22, 22, W - 44, H - 44, 48); c.stroke(); }, T.accent);
    ctx.lineWidth = 10;
    ctx.strokeStyle = T.accent;
    roundRect(ctx, 22, 22, W - 44, H - 44, 48);
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    roundRect(ctx, 44, 44, W - 88, H - 88, 36);
    ctx.stroke();

    // Lampadine a rincorsa lungo il bordo
    const bulbs = 34;
    const phase = Math.floor(t * 8);
    const spots = [];
    for (let i = 0; i < bulbs; i += 1) {
      const p = i / bulbs;
      let x;
      let y;
      const per = 2 * (W - 120) + 2 * (H - 120);
      let d = p * per;
      if (d < W - 120) { x = 60 + d; y = 33; }
      else if ((d -= W - 120) < H - 120) { x = W - 33; y = 60 + d; }
      else if ((d -= H - 120) < W - 120) { x = W - 60 - d; y = H - 33; }
      else { d -= W - 120; x = 33; y = H - 60 - d; }
      spots.push([x, y, (i + phase) % 3 === 0]);
    }
    glow.paint(ctx, `bulbs${phase % 3}`, 14, (c) => {
      for (const [x, y, lit] of spots) if (lit) { c.beginPath(); c.arc(x, y, 7, 0, Math.PI * 2); c.fill(); }
    }, T.glow);
    for (const [x, y, lit] of spots) {
      ctx.beginPath();
      ctx.arc(x, y, 7, 0, Math.PI * 2);
      ctx.fillStyle = lit ? T.glow : 'rgba(255,255,255,0.18)';
      ctx.fill();
    }

    // Emblema: padella con fiamme che tremano
    const ex = 190;
    const ey = 270;
    ctx.save();
    ctx.translate(ex, ey);
    for (let i = 0; i < 3; i += 1) {
      const fx = (i - 1) * 34;
      const fh = 46 + Math.sin(t * 9 + i * 2.1) * 12;
      const g = ctx.createLinearGradient(0, 60, 0, 60 - fh);
      g.addColorStop(0, '#ff4500');
      g.addColorStop(0.6, '#ffb703');
      g.addColorStop(1, 'rgba(255,240,180,0.2)');
      ctx.beginPath();
      ctx.moveTo(fx - 16, 78);
      ctx.quadraticCurveTo(fx - 18, 78 - fh * 0.6, fx, 78 - fh);
      ctx.quadraticCurveTo(fx + 18, 78 - fh * 0.6, fx + 16, 78);
      ctx.closePath();
      ctx.fillStyle = g;
      ctx.fill();
    }
    ctx.beginPath();
    ctx.ellipse(0, 18, 78, 26, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#1c1c24';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = T.accent;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 12, 62, 17, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#f4c430';
    ctx.fill();
    ctx.fillStyle = '#3a2a1c';
    ctx.fillRect(70, 10, 80, 14);
    // Bollicine dell'olio
    for (let i = 0; i < 4; i += 1) {
      const bx = -38 + i * 26;
      const by = 8 + Math.sin(t * 6 + i) * 5;
      ctx.beginPath();
      ctx.arc(bx, by, 5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,255,230,0.85)';
      ctx.fill();
    }
    // Cappello da chef / corona sopra la padella
    if (T.crown) {
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.moveTo(-60, -50);
      for (let i = 0; i <= 4; i += 1) {
        ctx.lineTo(-60 + i * 30, i % 2 === 0 ? -105 : -70);
      }
      ctx.lineTo(60, -50);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#7dd3fc';
      for (let i = 0; i < 3; i += 1) { ctx.beginPath(); ctx.arc(-30 + i * 30, -60, 7, 0, Math.PI * 2); ctx.fill(); }
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-28, -72, 26, 0, Math.PI * 2);
      ctx.arc(0, -86, 30, 0, Math.PI * 2);
      ctx.arc(28, -72, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-36, -64, 72, 30);
    }
    ctx.restore();

    // Testi
    const tx = 630;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 46px "Trebuchet MS", Arial, sans-serif';
    ctx.fillStyle = T.accent;
    ctx.fillText(`· ${T.kind} ·`, tx, 130);

    ctx.font = 'italic 900 96px Georgia, "Times New Roman", serif';
    const nameGrad = ctx.createLinearGradient(tx - 330, 0, tx + 330, 0);
    // Riflesso che scorre sul nome
    const s = ((t * 0.35) % 1.6) - 0.3;
    nameGrad.addColorStop(0, '#e8b84a');
    nameGrad.addColorStop(Math.max(0, Math.min(1, s - 0.08)), '#e8b84a');
    nameGrad.addColorStop(Math.max(0, Math.min(1, s)), '#fffbe8');
    nameGrad.addColorStop(Math.max(0, Math.min(1, s + 0.08)), '#e8b84a');
    nameGrad.addColorStop(1, '#c98a1e');
    const nameFont = ctx.font;
    glow.paint(ctx, 'name', 10, (c) => { c.font = nameFont; c.fillText(T.name, tx, 250); }, 'rgba(0,0,0,0.7)');
    ctx.fillStyle = nameGrad;
    ctx.fillText(T.name, tx, 250);

    ctx.font = '800 34px "Trebuchet MS", Arial, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillText(T.sub, tx, 362);

    // Stelle che brillano
    for (let i = 0; i < T.stars; i += 1) {
      const sx = tx - (T.stars - 1) * 34 + i * 68;
      const tw = 0.75 + 0.25 * Math.sin(t * 4 + i * 1.7);
      star(ctx, sx, 425, 24 * tw, T.crown ? '#bfefff' : '#ffd166');
    }
    this.texture.needsUpdate = true;
  }
}
