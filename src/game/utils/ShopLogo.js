import * as THREE from 'three';
import { screenReady } from './ScreenCulling.js';
import { CanvasGlow } from './CanvasGlow.js';

/**
 * Insegna animata "Negozio del Berò" (v5.80.0): segue la stessa logica a 6 livelli (P0–P5)
 * di FriggitoraLogo.js.
 *
 * P0 = cartello scarso in cartone/legno grezzo ("MERCATINO · DIVANO USATO")
 * P1 = bottega ordinata in legno e ottone
 * P2 = showroom casinò con lampadine e 1 stella
 * P3 = boutique VIP neon azzurro/viola con 2 stelle
 * P4 = galleria d'oro di lusso con 3 stelle
 * P5 = SUPER CARTELLO RGB con cornice arcobaleno animata, lampadine RGB, corona e 3 stelle diamante!
 */
export const SHOP_LOGO_TIERS = [
  { kind: 'MERCATINO', name: 'Negozio del Berò', sub: 'DIVANO USATO · ROBA DA BAR', accent: '#9c7c5b', glow: '#cbb08e', stars: 0, cheap: true },
  { kind: 'BOTTEGA', name: 'Negozio del Berò', sub: 'POWER-UP & OCCASIONI', accent: '#f59e0b', glow: '#fde68a', stars: 0 },
  { kind: 'SHOWROOM', name: 'Negozio del Berò', sub: 'DIVANO IN PELLE & CONSOLE', accent: '#a855f7', glow: '#e9d5ff', stars: 1 },
  { kind: 'BOUTIQUE VIP', name: 'Negozio del Berò', sub: 'SALOTTINO NEON & JEEP', accent: '#38bdf8', glow: '#bae6fd', stars: 2 },
  { kind: 'GALLERIA D’ORO', name: 'Negozio del Berò', sub: 'LOUNGE PREMIUM DEL BERÒ', accent: '#f4c44e', glow: '#fff3b0', stars: 3 },
  { kind: 'EMPORIO RGB', name: 'Negozio del Berò', sub: 'DIVANO DI LUSSO RGB · SUPER NEGOZIO', accent: '#38f2ff', glow: '#ffffff', stars: 3, crown: true, rgb: true },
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

export class ShopLogo {
  constructor(level) {
    this.level = Math.max(0, Math.min(SHOP_LOGO_TIERS.length - 1, level));
    this.tier = SHOP_LOGO_TIERS[this.level];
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

  createMesh(width) {
    const T = this.tier;
    return new THREE.Mesh(
      new THREE.BoxGeometry(width, width / 2, T.cheap ? 0.04 : 0.07),
      new THREE.MeshStandardMaterial({
        map: this.texture,
        emissive: 0xffffff,
        emissiveMap: this.texture,
        emissiveIntensity: T.cheap ? 0.22 : T.rgb ? 0.85 : 0.55,
        roughness: T.cheap ? 0.88 : 0.32,
      })
    );
  }

  update(dt, time) {
    if (this.tier.cheap) return; // P0: cartello di cartone fisso, nessuna lucina!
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

    // === P0: CARTELLO SCARSO IN CARTONE / COMPENSATO CON SCOTCH ===
    if (T.cheap) {
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, '#785a3c');
      bg.addColorStop(0.5, '#6a4e33');
      bg.addColorStop(1, '#573e28');
      roundRect(ctx, 14, 18, W - 28, H - 36, 16);
      ctx.fillStyle = bg;
      ctx.fill();

      // Venature / righe di cartone
      ctx.strokeStyle = 'rgba(40, 24, 10, 0.22)';
      ctx.lineWidth = 4;
      for (let y = 46; y < H - 36; y += 28) {
        ctx.beginPath();
        ctx.moveTo(22, y);
        ctx.lineTo(W - 22, y + (y % 56 === 0 ? 4 : -3));
        ctx.stroke();
      }
      ctx.lineWidth = 8;
      ctx.strokeStyle = '#3d2a18';
      roundRect(ctx, 22, 26, W - 44, H - 52, 12);
      ctx.stroke();

      // Pezzi di nastro adesivo grigio agli angoli
      ctx.fillStyle = 'rgba(205, 200, 185, 0.72)';
      for (const [tx, ty, ang] of [[70, 56, -0.55], [W - 70, 56, 0.55], [70, H - 56, 0.55], [W - 70, H - 56, -0.55]]) {
        ctx.save();
        ctx.translate(tx, ty);
        ctx.rotate(ang);
        ctx.fillRect(-52, -16, 104, 32);
        ctx.restore();
      }

      // Disegnino stilizzato di divano usato con una toppa
      ctx.save();
      ctx.translate(180, 280);
      ctx.fillStyle = '#4a4642';
      ctx.strokeStyle = '#231f1c';
      ctx.lineWidth = 6;
      roundRect(ctx, -90, -52, 180, 74, 14);
      ctx.fill();
      ctx.stroke();
      roundRect(ctx, -104, -10, 208, 62, 12);
      ctx.fill();
      ctx.stroke();
      // Toppa cucita sullo schienale
      ctx.fillStyle = '#a3825c';
      ctx.fillRect(16, -38, 42, 28);
      ctx.strokeStyle = '#231f1c';
      ctx.lineWidth = 3;
      ctx.strokeRect(16, -38, 42, 28);
      ctx.restore();

      // Scritte fatte "a pennarello"
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 40px "Trebuchet MS", Arial, sans-serif';
      ctx.fillStyle = '#e7d5bc';
      ctx.fillText('MERCATINO USATO', 610, 130);

      ctx.save();
      ctx.translate(610, 250);
      ctx.rotate(-0.025);
      ctx.font = '900 84px "Trebuchet MS", Arial, sans-serif';
      ctx.fillStyle = '#1d140c';
      ctx.fillText(T.name, 4, 4);
      ctx.fillStyle = '#f3e5cf';
      ctx.fillText(T.name, 0, 0);
      ctx.restore();

      ctx.font = '700 32px "Trebuchet MS", Arial, sans-serif';
      ctx.fillStyle = '#d9c2a3';
      ctx.fillText(T.sub, 610, 365);

      this.texture.needsUpdate = true;
      return;
    }

    // === P1–P5: INSEGNA STILE CASINÒ / SUPER CARTELLO RGB AL P5 ===
    const hueShift = (t * 95) % 360;
    const activeAccent = T.rgb ? `hsl(${hueShift}, 95%, 60%)` : T.accent;
    const activeGlow = T.rgb ? `hsl(${(hueShift + 55) % 360}, 100%, 76%)` : T.glow;

    const bg = ctx.createLinearGradient(0, 0, 0, H);
    if (T.rgb) {
      bg.addColorStop(0, '#140826');
      bg.addColorStop(0.5, '#0b1024');
      bg.addColorStop(1, '#090612');
    } else {
      bg.addColorStop(0, '#231033');
      bg.addColorStop(1, '#0d0716');
    }
    roundRect(ctx, 6, 6, W - 12, H - 12, 60);
    ctx.fillStyle = bg;
    ctx.fill();

    // Cornice principale (arcobaleno scorrevole al P5!)
    ctx.lineWidth = T.rgb ? 14 : 10;
    if (T.rgb) {
      const rgbGrad = ctx.createLinearGradient(0, 0, W, H);
      for (let i = 0; i <= 5; i += 1) {
        rgbGrad.addColorStop(i / 5, `hsl(${(hueShift + i * 72) % 360}, 95%, 58%)`);
      }
      ctx.strokeStyle = rgbGrad;
    } else {
      ctx.strokeStyle = activeAccent;
    }
    const glow = this._glow;
    const frameW = ctx.lineWidth;
    glow.paint(ctx, 'frame', T.rgb ? 32 : 24, (c) => { c.lineWidth = frameW; roundRect(c, 22, 22, W - 44, H - 44, 48); c.stroke(); }, activeAccent);
    roundRect(ctx, 22, 22, W - 44, H - 44, 48);
    ctx.stroke();

    ctx.lineWidth = 3;
    ctx.strokeStyle = T.rgb ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.32)';
    roundRect(ctx, 44, 44, W - 88, H - 88, 36);
    ctx.stroke();

    // Lampadine a rincorsa lungo il bordo (al P5 RGB multicolor!)
    const bulbs = 34;
    const phase = Math.floor(t * (T.rgb ? 12 : 8));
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
      const lit = T.rgb ? (i + phase) % 2 === 0 : (i + phase) % 3 === 0;
      const col = T.rgb ? `hsl(${(hueShift + i * 14) % 360}, 100%, 66%)` : activeGlow;
      spots.push([x, y, lit, col]);
    }
    const bulbR = T.rgb ? 8.5 : 7;
    let bulbTint = activeGlow;
    if (T.rgb) {
      // un colore per lampadina non si può dare alla maschera: arcobaleno che gira come la cornice
      bulbTint = ctx.createLinearGradient(0, 0, W, H);
      for (let i = 0; i <= 5; i += 1) bulbTint.addColorStop(i / 5, `hsl(${(hueShift + i * 72) % 360}, 100%, 66%)`);
    }
    glow.paint(ctx, `bulbs${phase % (T.rgb ? 2 : 3)}`, 16, (c) => {
      for (const [x, y, lit] of spots) if (lit) { c.beginPath(); c.arc(x, y, bulbR, 0, Math.PI * 2); c.fill(); }
    }, bulbTint);
    for (const [x, y, lit, col] of spots) {
      ctx.beginPath();
      ctx.arc(x, y, bulbR, 0, Math.PI * 2);
      ctx.fillStyle = lit ? col : 'rgba(255,255,255,0.18)';
      ctx.fill();
    }

    // Emblema Divano del Berò (sinistra) + corona d'oro al P5
    const ex = 185;
    const ey = 278;
    ctx.save();
    ctx.translate(ex, ey);
    // Alone sotto il divano
    const aura = ctx.createRadialGradient(0, 12, 10, 0, 12, 105);
    aura.addColorStop(0, T.rgb ? `hsla(${hueShift}, 95%, 60%, 0.45)` : 'rgba(244, 196, 78, 0.28)');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 12, 105, 0, Math.PI * 2);
    ctx.fill();

    // Schienale e seduta
    ctx.fillStyle = T.rgb ? '#141826' : this.level >= 4 ? '#1e1628' : '#5c2473';
    ctx.strokeStyle = activeAccent;
    ctx.lineWidth = 6;
    roundRect(ctx, -84, -46, 168, 66, 20);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, -102, -4, 204, 58, 16);
    ctx.fill();
    ctx.stroke();
    // Braccioli
    roundRect(ctx, -112, -20, 30, 74, 12);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, 82, -20, 30, 74, 12);
    ctx.fill();
    ctx.stroke();
    // Barra LED sotto il divano (P3+)
    if (this.level >= 3) {
      glow.paint(ctx, 'led', 16, (c) => c.fillRect(ex - 86, ey + 58, 172, 9), activeAccent);
      ctx.fillStyle = activeGlow;
      ctx.fillRect(-86, 58, 172, 9);
    }
    // Corona reale sopra il divano al P5
    if (T.crown) {
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.moveTo(-56, -64);
      for (let i = 0; i <= 4; i += 1) {
        ctx.lineTo(-56 + i * 28, i % 2 === 0 ? -116 : -82);
      }
      ctx.lineTo(56, -64);
      ctx.closePath();
      ctx.fill();
      for (let i = 0; i < 3; i += 1) {
        ctx.fillStyle = `hsl(${(hueShift + i * 110) % 360}, 100%, 68%)`;
        ctx.beginPath();
        ctx.arc(-28 + i * 28, -74, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Testi principali
    const tx = 630;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 44px "Trebuchet MS", Arial, sans-serif';
    ctx.fillStyle = activeAccent;
    ctx.fillText(`· ${T.kind} ·`, tx, 128);

    ctx.font = 'italic 900 84px Georgia, "Times New Roman", serif';
    const nameGrad = ctx.createLinearGradient(tx - 330, 0, tx + 330, 0);
    const s = ((t * 0.4) % 1.6) - 0.3;
    if (T.rgb) {
      nameGrad.addColorStop(0, `hsl(${hueShift}, 95%, 72%)`);
      nameGrad.addColorStop(Math.max(0, Math.min(1, s)), '#ffffff');
      nameGrad.addColorStop(1, `hsl(${(hueShift + 140) % 360}, 95%, 72%)`);
    } else {
      nameGrad.addColorStop(0, '#e8b84a');
      nameGrad.addColorStop(Math.max(0, Math.min(1, s - 0.08)), '#e8b84a');
      nameGrad.addColorStop(Math.max(0, Math.min(1, s)), '#fffbe8');
      nameGrad.addColorStop(Math.max(0, Math.min(1, s + 0.08)), '#e8b84a');
      nameGrad.addColorStop(1, '#c98a1e');
    }
    const nameFont = ctx.font;
    glow.paint(ctx, 'name', T.rgb ? 18 : 10, (c) => { c.font = nameFont; c.fillText(T.name, tx, 248); }, T.rgb ? activeAccent : 'rgba(0,0,0,0.75)');
    ctx.fillStyle = nameGrad;
    ctx.fillText(T.name, tx, 248);

    ctx.font = '800 30px "Trebuchet MS", Arial, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillText(T.sub, tx, 356);

    for (let i = 0; i < T.stars; i += 1) {
      const sx = tx - (T.stars - 1) * 34 + i * 68;
      const tw = 0.78 + 0.22 * Math.sin(t * 4.5 + i * 1.7);
      const col = T.rgb ? `hsl(${(hueShift + i * 90) % 360}, 100%, 76%)` : '#ffd166';
      star(ctx, sx, 422, 23 * tw, col);
    }

    this.texture.needsUpdate = true;
  }
}
