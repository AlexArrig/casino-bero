import * as THREE from 'three';
import { screenReady } from './ScreenCulling.js';
import { CanvasGlow } from './CanvasGlow.js';

/**
 * Insegna animata e texture disco 3D della Ruota "Crazy Time" (v5.84.0) — 6 livelli P0–P5
 * sullo stile di FriggitoraLogo.js e ShopLogo.js:
 *
 * P0 = cartone & pennarello, ruota che sta in piedi con la fortuna
 * P1 = ruota da bar di paese in legno e ottone
 * P2 = ruota da casinò classico con lampadine calde e 1 stella
 * P3 = ruota neon show ciano/magenta con 2 stelle
 * P4 = ruota imperiale d'oro con 3 stelle
 * P5 = SUPER RUOTA RGB DI LUSSO con cornice arcobaleno animata, corona e 3 stelle!
 */
export const CRAZY_WHEEL_TIERS = [
  { kind: 'FATTACASA', name: 'CRAZY TIME', sub: 'STA IN PIEDI PER MIRACOLO', accent: '#9c7c5b', glow: '#cbb08e', stars: 0, cheap: true },
  { kind: 'BAR DI PAESE', name: 'CRAZY TIME', sub: '1 GIRO AL GIORNO · ×2 – ×100', accent: '#f59e0b', glow: '#fde68a', stars: 0 },
  { kind: 'CASINÒ CLASSICO', name: 'CRAZY TIME', sub: '1 GIRO AL GIORNO · ×2 – ×100', accent: '#f4c44e', glow: '#fff3b0', stars: 1 },
  { kind: 'NEON SHOW', name: 'CRAZY TIME', sub: 'SHOW LUMINOSO · ×2 – ×100', accent: '#38bdf8', glow: '#f472b6', stars: 2, neon: true },
  { kind: 'EDIZIONE D’ORO', name: 'CRAZY TIME', sub: 'RUOTA IMPERIALE · ×2 – ×100', accent: '#facc15', glow: '#fffbeb', stars: 3 },
  { kind: 'SUPER LUSSO RGB', name: 'CRAZY TIME', sub: 'RUOTA LEGGENDARIA RGB · ×2 – ×100', accent: '#38f2ff', glow: '#ffffff', stars: 3, crown: true, rgb: true },
];

const W = 1024;
const H = 320;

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

/** Genera la texture 512×512 del disco della ruota su misura per il livello Prestigio (0–5). */
export function createCrazyWheelDiscTexture(level = 0) {
  const lv = Math.max(0, Math.min(5, Math.floor(level) || 0));
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const labels = ['×2', '×50', '×5', '×10', '×3', '×100', '×7', '×20', '×4', '×75', '×6', '×15', '×8', '×40', '×9', '×25'];
  const n = labels.length;

  const palettes = [
    // P0: cartone / compensato e tempere sbiadite
    ['#8b6d4f', '#9b7b56', '#7a5d42', '#a06a52', '#7e7352', '#b08f4a', '#6d7a5b', '#8d6548'],
    // P1: bar di paese
    ['#2563eb', '#d97706', '#0d9488', '#dc2626', '#7c3aed', '#eab308', '#16a34a', '#ea580c'],
    // P2: casinò classico
    ['#1d4ed8', '#d97706', '#0e7490', '#be123c', '#7c3aed', '#facc15', '#15803d', '#b45309'],
    // P3: neon show
    ['#0284c7', '#db2777', '#6d28d9', '#0891b2', '#c026d3', '#fde047', '#059669', '#4f46e5'],
    // P4: imperiale oro & rubino
    ['#1e1b2e', '#b45309', '#7f1d1d', '#ca8a04', '#14532d', '#fde047', '#312e81', '#991b1b'],
    // P5: RGB super lusso vibrante
    ['#ff2e88', '#ff9900', '#ffee00', '#00e676', '#00e5ff', '#3d5afe', '#b388ff', '#ff4081'],
  ];
  const colors = palettes[lv];

  ctx.clearRect(0, 0, 512, 512);
  for (let i = 0; i < n; i += 1) {
    const a0 = (i / n) * Math.PI * 2 - Math.PI / 2;
    const a1 = ((i + 1) / n) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(256, 256);
    ctx.arc(256, 256, 248, a0, a1);
    ctx.closePath();
    ctx.fillStyle = colors[i % colors.length];
    ctx.fill();

    ctx.strokeStyle = lv === 0 ? '#3b2817' : lv === 3 ? '#67e8f9' : lv === 5 ? '#ffffff' : '#f4c44e';
    ctx.lineWidth = lv === 0 ? 3 : lv >= 4 ? 5 : 4;
    ctx.stroke();

    ctx.save();
    ctx.translate(256, 256);
    ctx.rotate(((i + 0.5) / n) * Math.PI * 2);
    if (lv === 0) {
      // Scritte a mano un po' storte
      ctx.rotate((i % 2 === 0 ? 1 : -1) * 0.05);
      ctx.fillStyle = '#24150a';
      ctx.font = 'bold 31px "Comic Sans MS", cursive, sans-serif';
    } else {
      ctx.fillStyle = labels[i] === '×100' ? '#160d20' : '#ffffff';
      ctx.font = lv >= 4 ? '900 36px system-ui, sans-serif' : 'bold 34px sans-serif';
      if (lv >= 3) {
        ctx.shadowColor = lv === 5 ? 'rgba(0,0,0,0.8)' : 'rgba(0,0,0,0.55)';
        ctx.shadowBlur = 6;
      }
    }
    ctx.textAlign = 'center';
    ctx.fillText(labels[i], 0, -172);
    ctx.restore();
  }

  if (lv === 0) {
    // Crepa disegnata e due strisce di scotch grigio che tengono insieme il compensato!
    ctx.strokeStyle = '#2c1c0f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(140, 120);
    ctx.lineTo(225, 220);
    ctx.lineTo(310, 355);
    ctx.lineTo(370, 410);
    ctx.stroke();

    ctx.fillStyle = 'rgba(205, 200, 185, 0.78)';
    for (const [tx, ty, ang] of [[182, 170, -0.65], [335, 378, -0.58]]) {
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(ang);
      ctx.fillRect(-44, -14, 88, 28);
      ctx.restore();
    }
  } else if (lv >= 4) {
    // Anello decorativo interno dorato / diamantato
    ctx.beginPath();
    ctx.arc(256, 256, 120, 0, Math.PI * 2);
    ctx.strokeStyle = lv === 5 ? 'rgba(255,255,255,0.85)' : 'rgba(250,204,21,0.85)';
    ctx.lineWidth = 6;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export class CrazyWheelLogo {
  constructor(level) {
    this.level = Math.max(0, Math.min(CRAZY_WHEEL_TIERS.length - 1, level));
    this.tier = CRAZY_WHEEL_TIERS[this.level];
    this.canvas = document.createElement('canvas');
    this.canvas.width = W;
    this.canvas.height = H;
    this.ctx = this.canvas.getContext('2d');
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 4;
    this._acc = 1;
    this._glow = new CanvasGlow(W, H); // v5.116.1: bagliore del titolo pronto una volta (prima shadowBlur a ogni ridisegno: micro-scatti)
    // v5.116.2: niente maschere per le insegne mai viste (si ridisegna appena è in vista); il P1 è fermo, disegnato solo qui
    this._glow.enabled = this.level === 1;
    this.draw(0);
    this._glow.enabled = true;
  }

  createMesh(width, height = width * (H / W)) {
    const T = this.tier;
    return new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      new THREE.MeshStandardMaterial({
        map: this.texture,
        emissive: 0xffffff,
        emissiveMap: this.texture,
        emissiveIntensity: T.cheap ? 0.22 : T.rgb ? 0.88 : 0.6,
        roughness: T.cheap ? 0.9 : 0.35,
      })
    );
  }

  update(dt, time) {
    if (this.tier.cheap || this.level === 1) return;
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

    if (T.cheap) {
      // P0: cartone con scotch e scritta a pennarello storta
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#7c5d3d');
      bg.addColorStop(1, '#593f27');
      roundRect(ctx, 10, 12, W - 20, H - 24, 14);
      ctx.fillStyle = bg;
      ctx.fill();
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#3b2817';
      ctx.stroke();

      ctx.fillStyle = 'rgba(205, 200, 185, 0.78)';
      for (const [tx, ty, ang] of [[52, 42, -0.5], [W - 52, 42, 0.5], [52, H - 42, 0.5], [W - 52, H - 42, -0.5]]) {
        ctx.save();
        ctx.translate(tx, ty);
        ctx.rotate(ang);
        ctx.fillRect(-44, -13, 88, 26);
        ctx.restore();
      }
      ctx.save();
      ctx.translate(W / 2, H / 2 - 14);
      ctx.rotate(-0.025);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#241409';
      ctx.font = 'bold 84px "Comic Sans MS", cursive, sans-serif';
      ctx.fillText('CRAZY TIME', 0, 0);
      ctx.font = 'bold 34px "Comic Sans MS", cursive, sans-serif';
      ctx.fillStyle = '#3b2412';
      ctx.fillText(T.sub, 0, 74);
      ctx.restore();
      this.texture.needsUpdate = true;
      return;
    }

    // P1–P5: insegna luminosa con bordo oro / neon / RGB animato
    const bg = ctx.createLinearGradient(0, 0, W, H);
    if (T.rgb) {
      const h1 = Math.floor((t * 70) % 360);
      const h2 = (h1 + 120) % 360;
      bg.addColorStop(0, `hsl(${h1}, 58%, 13%)`);
      bg.addColorStop(0.5, '#130924');
      bg.addColorStop(1, `hsl(${h2}, 58%, 13%)`);
    } else if (T.neon) {
      bg.addColorStop(0, '#0a1930');
      bg.addColorStop(1, '#2a0b38');
    } else {
      bg.addColorStop(0, '#1e0d24');
      bg.addColorStop(1, '#0f0716');
    }
    roundRect(ctx, 12, 12, W - 24, H - 24, 24);
    ctx.fillStyle = bg;
    ctx.fill();

    // Cornice esterna (arcobaleno animato su P5!)
    if (T.rgb) {
      const borderGrad = ctx.createLinearGradient(0, 0, W, 0);
      for (let i = 0; i <= 6; i += 1) {
        const hue = Math.floor((t * 110 + i * 60) % 360);
        borderGrad.addColorStop(i / 6, `hsl(${hue}, 96%, 62%)`);
      }
      ctx.strokeStyle = borderGrad;
      ctx.lineWidth = 14;
    } else {
      ctx.strokeStyle = T.accent;
      ctx.lineWidth = 10;
    }
    roundRect(ctx, 18, 18, W - 36, H - 36, 20);
    ctx.stroke();

    // Lampadine lungo i bordi (P2+)
    if (this.level >= 2) {
      const phase = Math.floor(t * (T.rgb ? 10 : 6));
      const countX = 16;
      for (let i = 0; i < countX; i += 1) {
        const x = 52 + (i / (countX - 1)) * (W - 104);
        for (const y of [36, H - 36]) {
          const lit = (i + phase) % 3 === 0;
          ctx.beginPath();
          ctx.arc(x, y, lit ? 7 : 4.5, 0, Math.PI * 2);
          if (T.rgb) {
            const hue = Math.floor((t * 140 + i * 24) % 360);
            ctx.fillStyle = `hsl(${hue}, 100%, ${lit ? 72 : 45}%)`;
          } else {
            ctx.fillStyle = lit ? T.glow : T.accent;
          }
          ctx.fill();
        }
      }
    }

    // Badge categoria + stelle in alto
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 28px system-ui, sans-serif';
    ctx.fillStyle = T.rgb ? `hsl(${Math.floor((t * 90 + 180) % 360)}, 95%, 72%)` : T.accent;
    ctx.fillText(T.crown ? `👑 ${T.kind} 👑` : T.kind, W / 2, 74);

    if (T.stars > 0) {
      for (let i = 0; i < T.stars; i += 1) {
        const sx = 128 + i * 38;
        const rx = W - 128 - i * 38;
        const col = T.rgb ? `hsl(${Math.floor((t * 120 + i * 50) % 360)}, 100%, 68%)` : '#fde047';
        star(ctx, sx, 74, 15, col);
        star(ctx, rx, 74, 15, col);
      }
    }

    // Titolo principale
    ctx.save();
    ctx.font = '900 94px system-ui, sans-serif';
    if (T.rgb) {
      const titleGrad = ctx.createLinearGradient(160, 0, W - 160, 0);
      for (let i = 0; i <= 5; i += 1) {
        const hue = Math.floor((t * 120 + i * 72) % 360);
        titleGrad.addColorStop(i / 5, `hsl(${hue}, 100%, 72%)`);
      }
      ctx.fillStyle = titleGrad;
    } else {
      ctx.fillStyle = '#ffffff';
    }
    const titleFont = ctx.font;
    const align = ctx.textAlign;
    const base = ctx.textBaseline;
    this._glow.paint(ctx, 'title', T.rgb ? 22 : 16, (c) => {
      c.font = titleFont;
      c.textAlign = align;
      c.textBaseline = base;
      c.fillText(`🎡 ${T.name}`, W / 2, 168);
    }, T.rgb ? `hsl(${Math.floor((t * 120) % 360)}, 100%, 60%)` : T.accent);
    ctx.fillText(`🎡 ${T.name}`, W / 2, 168);
    ctx.restore();

    // Sottotitolo
    ctx.font = '700 32px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.fillText(T.sub, W / 2, 246);

    this.texture.needsUpdate = true;
  }

  dispose() {
    this.texture?.dispose?.();
  }
}
