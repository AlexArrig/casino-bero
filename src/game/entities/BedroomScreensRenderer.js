import * as THREE from 'three';
import { screenReady } from '../utils/ScreenCulling.js';

const OPPONENT_COLORS = {
  Inter: { primary: '#1d4ed8', secondary: '#09090b', code: 'INT' },
  Milan: { primary: '#dc2626', secondary: '#09090b', code: 'MIL' },
  Napoli: { primary: '#38bdf8', secondary: '#ffffff', code: 'NAP' },
  Roma: { primary: '#b91c1c', secondary: '#f59e0b', code: 'ROM' },
  Fiorentina: { primary: '#7e22ce', secondary: '#ffffff', code: 'FIO' },
  Lazio: { primary: '#7dd3fc', secondary: '#ffffff', code: 'LAZ' },
  Atalanta: { primary: '#2563eb', secondary: '#09090b', code: 'ATA' },
  Torino: { primary: '#7f1d1d', secondary: '#ffffff', code: 'TOR' },
  Bologna: { primary: '#b91c1c', secondary: '#1d4ed8', code: 'BOL' },
  'Real Madrid': { primary: '#f8fafc', secondary: '#eab308', code: 'RMA' },
  'Bayern Monaco': { primary: '#dc2626', secondary: '#ffffff', code: 'BAY' },
};

function makeCanvasTexture(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return { canvas, ctx, tex, w, h };
}

/**
 * Motore di schermi dinamici 2D->3D per la Camera di Berò:
 * - TV (Base 42" & OLED 85"): Formula 1, MotoGP, Scena Cinema, oppure Partita Juventus LIVE coi colori reali!
 * - Monitor Principale (Sinistra): Rocket League, World of Warcraft, Legend of Zelda, Call of Duty.
 * - Monitor Secondario (Destra): YouTube (e Discord se non hai il 4° monitor).
 * - 4° Monitor Verticale (Olografico): Discord verticale live!
 * - Monitor Curvo in Alto: Wallpaper calcio (Del Piero #10, Stadium, Scudetto) + foto provocante occasionale stile pin-up!
 */
export class BedroomScreensRenderer {
  constructor() {
    this.tv = makeCanvasTexture(512, 288);
    this.mainPc = makeCanvasTexture(512, 288);
    this.sidePc = makeCanvasTexture(512, 288);
    this.topCurved = makeCanvasTexture(512, 256);
    this.verticalPc = makeCanvasTexture(256, 448);

    this._elapsed = 0;
    this._acc = 0;
    this._tickCount = 0;
    this._initialDrawn = false;
  }

  get textures() {
    return {
      tv: this.tv.tex,
      mainPc: this.mainPc.tex,
      sidePc: this.sidePc.tex,
      topCurved: this.topCurved.tex,
      verticalPc: this.verticalPc.tex,
    };
  }

  update(dt, gameState) {
    this._elapsed += dt;
    this._acc += dt;

    if (!this._initialDrawn) {
      this._initialDrawn = true;
      this._drawTv(gameState);
      this._drawMainPc();
      this._drawSidePc(gameState);
      this._drawTopCurved();
      this._drawVerticalDiscord();
      return;
    }

    // Aggiorna a ~10 FPS sfalsando gli schermi per impatto CPU/GPU quasi nullo
    if (this._acc < 0.1) return;
    this._acc = 0;
    this._tickCount += 1;

    // TV & Monitor Principale: fluidi (ogni tick pari / dispari)
    // v5.100.0: ogni schermo si ridisegna solo se si vede (screenReady), così fuori dalla Camera non pesa
    if (this._tickCount % 2 === 0) {
      if (screenReady(this.tv.tex)) this._drawTv(gameState);
      if (screenReady(this.sidePc.tex)) this._drawSidePc(gameState);
    } else {
      if (screenReady(this.mainPc.tex)) this._drawMainPc();
      if (this._tickCount % 4 === 1 && screenReady(this.topCurved.tex)) {
        this._drawTopCurved();
      }
      if (gameState?.hasEndgameUpgrade?.('pc_screen4') && this._tickCount % 4 === 3 && screenReady(this.verticalPc.tex)) {
        this._drawVerticalDiscord();
      }
    }
  }

  // ==========================================================================
  // 1. TV: JUVENTUS LIVE / FORMULA 1 / MOTOGP / FILM CINEMA
  // ==========================================================================
  _drawTv(gameState) {
    const { ctx, w, h, tex } = this.tv;
    const t = this._elapsed;

    if (gameState?.isJuventusMatchActive?.()) {
      this._drawTvJuveMatch(ctx, w, h, t, gameState.juveMatch?.opponent || 'Inter');
    } else {
      const channel = Math.floor(t / 24) % 3;
      if (channel === 0) this._drawTvFormula1(ctx, w, h, t);
      else if (channel === 1) this._drawTvMotoGp(ctx, w, h, t);
      else this._drawTvMovieScene(ctx, w, h, t);
    }

    tex.needsUpdate = true;
  }

  _drawTvJuveMatch(ctx, w, h, t, opponentName) {
    const opp = OPPONENT_COLORS[opponentName] || { primary: '#ef4444', secondary: '#ffffff', code: 'OPP' };

    // Campo verde a strisce da stadio
    const stripeCount = 12;
    const sw = w / stripeCount;
    for (let i = 0; i < stripeCount; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? '#1b7a3d' : '#1f8a45';
      ctx.fillRect(i * sw, 36, sw + 1, h - 36);
    }

    // Spalti notturni + fari stadio in alto
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, 40);
    for (let x = 20; x < w; x += 24) {
      ctx.fillStyle = (x + Math.floor(t * 2)) % 48 === 0 ? '#f8fafc' : '#334155';
      ctx.fillRect(x, 12, 12, 16);
    }
    // Fari luminosi stadio
    for (const lx of [70, 256, 442]) {
      const gr = ctx.createRadialGradient(lx, 12, 2, lx, 12, 42);
      gr.addColorStop(0, 'rgba(255,255,255,0.9)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(lx - 42, 0, 84, 54);
    }

    // Linee del campo
    ctx.strokeStyle = 'rgba(255,255,255,0.78)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(20, 50, w - 40, h - 68);
    ctx.beginPath();
    ctx.moveTo(w / 2, 50);
    ctx.lineTo(w / 2, h - 18);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w / 2, (50 + h - 18) / 2, 34, 0, Math.PI * 2);
    ctx.stroke();
    // Aree di rigore
    ctx.strokeRect(20, 102, 56, 118);
    ctx.strokeRect(w - 76, 102, 56, 118);

    // Pallone in movimento fluido
    const bx = w / 2 + Math.sin(t * 1.35) * 165 + Math.cos(t * 2.7) * 35;
    const by = 160 + Math.cos(t * 1.8) * 68;

    // 7 giocatori Juventus (bianconeri) + 7 avversari (colori reali squadra avversaria!)
    const juveAnchors = [
      [52, 160],
      [135, 95],
      [140, 225],
      [225, 130],
      [230, 195],
      [320, 115],
      [345, 205],
    ];
    const oppAnchors = [
      [w - 52, 160],
      [w - 135, 95],
      [w - 140, 225],
      [w - 220, 125],
      [w - 225, 200],
      [w - 315, 110],
      [w - 335, 210],
    ];

    const drawPlayer = (px, py, c1, c2, isJuve) => {
      // Ombra
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.beginPath();
      ctx.ellipse(px, py + 9, 8, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Maglia bicolore (strisce)
      ctx.fillStyle = c1;
      ctx.beginPath();
      ctx.arc(px, py, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = c2;
      ctx.fillRect(px - 2.5, py - 7, 5, 14);
      ctx.strokeStyle = isJuve ? '#fde047' : '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px, py, 8.2, 0, Math.PI * 2);
      ctx.stroke();
    };

    juveAnchors.forEach(([ax, ay], i) => {
      const pull = i === 0 ? 0.05 : 0.28;
      const px = ax + (bx - ax) * pull + Math.sin(t * 2 + i * 1.4) * 10;
      const py = ay + (by - ay) * pull + Math.cos(t * 2.3 + i) * 8;
      drawPlayer(px, py, '#ffffff', '#111116', true);
    });

    oppAnchors.forEach(([ax, ay], i) => {
      const pull = i === 0 ? 0.05 : 0.28;
      const px = ax + (bx - ax) * pull + Math.cos(t * 2.1 + i * 1.2) * 10;
      const py = ay + (by - ay) * pull + Math.sin(t * 1.9 + i) * 8;
      drawPlayer(px, py, opp.primary, opp.secondary, false);
    });

    // Pallone bianco/nero
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(bx, by, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#111116';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Scoreboard TV broadcast in alto a sinistra
    ctx.fillStyle = 'rgba(10, 12, 20, 0.9)';
    ctx.fillRect(14, 10, 210, 26);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(14, 10, 44, 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 12px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('LIVE', 36, 23);

    // Bandierina Juve + Avversario
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(62, 14, 6, 18);
    ctx.fillStyle = '#111116';
    ctx.fillRect(68, 14, 6, 18);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 13px "Segoe UI", sans-serif';
    ctx.fillText('JUV', 92, 23);

    ctx.fillStyle = '#fde047';
    const min = Math.floor((t * 2) % 90) + 1;
    ctx.fillText(`${min}'`, 128, 23);

    ctx.fillStyle = '#ffffff';
    ctx.fillText(opp.code, 166, 23);
    ctx.fillStyle = opp.primary;
    ctx.fillRect(190, 14, 10, 18);
    ctx.fillStyle = opp.secondary;
    ctx.fillRect(200, 14, 10, 18);
  }

  _drawTvFormula1(ctx, w, h, t) {
    // Prato circuito & ghiaia
    ctx.fillStyle = '#1f5c2e';
    ctx.fillRect(0, 0, w, h);

    // Cielo & tribune in alto
    const sky = ctx.createLinearGradient(0, 0, 0, 72);
    sky.addColorStop(0, '#0ea5e9');
    sky.addColorStop(1, '#7dd3fc');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, 72);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 46, w, 28);
    for (let x = 8; x < w; x += 14) {
      ctx.fillStyle = x % 28 === 0 ? '#ef4444' : '#f8fafc';
      ctx.fillRect(x, 52, 8, 16);
    }

    // Pista asfalto curva in prospettiva
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(0, 108);
    ctx.quadraticCurveTo(w * 0.5, 76, w, 122);
    ctx.lineTo(w, 256);
    ctx.quadraticCurveTo(w * 0.5, 206, 0, 242);
    ctx.closePath();
    ctx.fill();

    // Cordoli rosso-bianchi scorrevoli
    const kerbShift = (t * 220) % 36;
    for (let x = -36; x < w + 36; x += 18) {
      ctx.fillStyle = Math.floor((x + kerbShift) / 18) % 2 === 0 ? '#ef4444' : '#ffffff';
      const rx = x + (kerbShift % 18);
      ctx.fillRect(rx, 96 + Math.sin(rx * 0.008) * 14, 18, 8);
      ctx.fillRect(rx, 224 + Math.sin(rx * 0.008) * 14, 18, 9);
    }

    // Linee tratteggiate velocità sull'asfalto
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    const dashOff = (t * 360) % 70;
    for (let x = -70; x < w + 70; x += 70) {
      ctx.beginPath();
      ctx.moveTo(x - dashOff, 165);
      ctx.lineTo(x - dashOff + 34, 165);
      ctx.stroke();
    }

    // 3 monoposto F1 (Ferrari rossa, McLaren papaya, Red Bull blu)
    const drawF1Car = (cx, cy, bodyCol, wingCol) => {
      // Scia aerodinamica
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(cx - 72, cy - 8, 46, 16);
      // Ruote
      ctx.fillStyle = '#09090b';
      ctx.fillRect(cx - 24, cy - 16, 16, 8);
      ctx.fillRect(cx - 24, cy + 8, 16, 8);
      ctx.fillRect(cx + 12, cy - 15, 14, 7);
      ctx.fillRect(cx + 12, cy + 8, 14, 7);
      // Ala posteriore
      ctx.fillStyle = wingCol;
      ctx.fillRect(cx - 32, cy - 15, 8, 30);
      // Scocca F1
      ctx.fillStyle = bodyCol;
      ctx.beginPath();
      ctx.moveTo(cx - 26, cy - 10);
      ctx.lineTo(cx + 16, cy - 6);
      ctx.lineTo(cx + 36, cy);
      ctx.lineTo(cx + 16, cy + 6);
      ctx.lineTo(cx - 26, cy + 10);
      ctx.closePath();
      ctx.fill();
      // Ala anteriore
      ctx.fillStyle = wingCol;
      ctx.fillRect(cx + 30, cy - 14, 7, 28);
      // Casco pilota
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(cx - 2, cy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    };

    const ferrariX = 290 + Math.sin(t * 1.7) * 55;
    const mclarenX = 195 + Math.cos(t * 1.4) * 42;
    const rbX = 115 + Math.sin(t * 2.1 + 1) * 35;
    drawF1Car(rbX, 138 + Math.sin(t * 2) * 6, '#1d4ed8', '#eab308');
    drawF1Car(mclarenX, 186 + Math.cos(t * 1.8) * 7, '#f97316', '#111827');
    drawF1Car(ferrariX, 156 + Math.sin(t * 1.5) * 8, '#dc2626', '#111116');

    // Grafica F1 TV sinistra
    ctx.fillStyle = 'rgba(9, 11, 18, 0.86)';
    ctx.fillRect(10, 10, 86, 98);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(10, 10, 86, 20);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 12px "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('F1 LIVE', 18, 20);

    const rows = [
      ['1 LEC', '#dc2626'],
      ['2 NOR', '#f97316'],
      ['3 VER', '#2563eb'],
      ['4 HAM', '#dc2626'],
    ];
    ctx.font = '800 11px "Segoe UI", sans-serif';
    rows.forEach(([lbl, col], idx) => {
      const ry = 40 + idx * 17;
      ctx.fillStyle = col;
      ctx.fillRect(14, ry - 5, 4, 11);
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(lbl, 24, ry);
    });

    // Telemetria velocità in basso a destra
    ctx.fillStyle = 'rgba(9,11,18,0.85)';
    ctx.fillRect(w - 108, h - 38, 96, 28);
    ctx.fillStyle = '#2ed573';
    ctx.font = '900 15px "Segoe UI", sans-serif';
    ctx.textAlign = 'right';
    const kmh = 312 + Math.round(Math.sin(t * 3.2) * 18);
    ctx.fillText(`${kmh} KM/H`, w - 18, h - 23);
  }

  _drawTvMotoGp(ctx, w, h, t) {
    // Tramonto caldo da circuito MotoGP (Mugello / Misano!)
    const bg = ctx.createLinearGradient(0, 0, 0, 120);
    bg.addColorStop(0, '#1e3a8a');
    bg.addColorStop(0.6, '#f97316');
    bg.addColorStop(1, '#fde047');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, 115);

    // Colline toscane del Mugello
    ctx.fillStyle = '#14532d';
    ctx.beginPath();
    ctx.moveTo(0, 115);
    ctx.quadraticCurveTo(130, 74, 260, 108);
    ctx.quadraticCurveTo(390, 78, w, 112);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Curvone d'asfalto in prospettiva
    ctx.fillStyle = '#272c36';
    ctx.beginPath();
    ctx.moveTo(0, 140);
    ctx.quadraticCurveTo(w * 0.45, 105, w, 145);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Cordolo bianco/rosso/verde in curva
    const shift = (t * 180) % 40;
    for (let x = -40; x < w + 40; x += 20) {
      const idx = Math.floor((x + shift) / 20);
      ctx.fillStyle = idx % 3 === 0 ? '#ef4444' : idx % 3 === 1 ? '#ffffff' : '#16a34a';
      ctx.fillRect(x + (shift % 20), 130 + Math.sin(x * 0.01) * 14, 20, 10);
    }

    // 3 MotoGP in piega estrema (Ducati rossa, Yamaha blu, KTM arancio)
    const drawMoto = (mx, my, col, leanAngle) => {
      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(leanAngle);
      // Ombra
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      ctx.beginPath();
      ctx.ellipse(0, 16, 26, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      // Ruote
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.arc(-18, 6, 10, 0, Math.PI * 2);
      ctx.arc(18, 6, 10, 0, Math.PI * 2);
      ctx.fill();
      // Carena moto
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(-22, 4);
      ctx.lineTo(0, -12);
      ctx.lineTo(26, -4);
      ctx.lineTo(14, 10);
      ctx.closePath();
      ctx.fill();
      // Pilota in piega
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.ellipse(-2, -12, 13, 7, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(8, -17, 6, 0, Math.PI * 2);
      ctx.fill();
      // Scintilla saponetta ginocchio!
      if (Math.sin(t * 14 + mx) > 0.2) {
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(-4, 14, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    const lean = -0.22 + Math.sin(t * 2.2) * 0.08;
    drawMoto(140 + Math.cos(t * 1.5) * 35, 195, '#f97316', lean);
    drawMoto(250 + Math.sin(t * 1.8) * 40, 218, '#2563eb', lean * 1.05);
    drawMoto(350 + Math.sin(t * 1.3) * 45, 200, '#dc2626', lean * 1.15);

    // Badge MotoGP + Angolo di piega
    ctx.fillStyle = 'rgba(10, 12, 18, 0.88)';
    ctx.fillRect(12, 10, 118, 28);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(12, 10, 8, 28);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 13px "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('MOTOGP LIVE', 26, 24);

    const deg = 56 + Math.round(Math.sin(t * 2.5) * 7);
    ctx.fillStyle = 'rgba(10,12,18,0.85)';
    ctx.fillRect(w - 110, 10, 98, 28);
    ctx.fillStyle = '#fde047';
    ctx.textAlign = 'center';
    ctx.fillText(`PIEGA ${deg}°`, w - 61, 24);
  }

  _drawTvMovieScene(ctx, w, h, t) {
    // Scena cinematografica 2.39:1 neon-noir / action sunset
    const sky = ctx.createLinearGradient(0, 32, 0, h - 32);
    sky.addColorStop(0, '#0f0c29');
    sky.addColorStop(0.48, '#581c87');
    sky.addColorStop(0.75, '#e11d48');
    sky.addColorStop(1, '#111827');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Sole cinematografico tramonto
    const sunGrad = ctx.createRadialGradient(w * 0.65, 138, 8, w * 0.65, 138, 56);
    sunGrad.addColorStop(0, '#fef08a');
    sunGrad.addColorStop(0.45, '#fb7185');
    sunGrad.addColorStop(1, 'rgba(251,113,133,0)');
    ctx.fillStyle = sunGrad;
    ctx.fillRect(w * 0.65 - 60, 78, 120, 120);

    // Skyline città notturna scorrevole
    const pan = (t * 26) % 120;
    ctx.fillStyle = '#090912';
    for (let i = -1; i < 14; i += 1) {
      const bx = i * 44 - (pan % 44);
      const bh = 42 + ((i * 37) % 58);
      ctx.fillRect(bx, 182 - bh, 38, bh);
      // Finestre illuminate
      ctx.fillStyle = '#fde047';
      for (let wy = 182 - bh + 8; wy < 176; wy += 12) {
        if ((i + wy) % 3 === 0) ctx.fillRect(bx + 6, wy, 5, 5);
        if ((i + wy) % 2 === 0) ctx.fillRect(bx + 20, wy, 5, 5);
      }
      ctx.fillStyle = '#090912';
    }

    // Strada bagnata con riflessi neon + auto sportiva in corsa
    ctx.fillStyle = '#11131e';
    ctx.fillRect(0, 182, w, 74);
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 182);
    ctx.lineTo(w, 182);
    ctx.stroke();

    // Fari abbaglianti in movimento
    const carX = 165 + Math.sin(t * 0.9) * 55;
    const beam = ctx.createLinearGradient(carX + 46, 215, carX + 190, 222);
    beam.addColorStop(0, 'rgba(254, 249, 195, 0.55)');
    beam.addColorStop(1, 'rgba(254, 249, 195, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(carX + 42, 210);
    ctx.lineTo(carX + 200, 194);
    ctx.lineTo(carX + 200, 240);
    ctx.lineTo(carX + 42, 220);
    ctx.closePath();
    ctx.fill();

    // Silhouette auto cinema
    ctx.fillStyle = '#05050a';
    ctx.beginPath();
    ctx.moveTo(carX - 46, 222);
    ctx.lineTo(carX - 38, 206);
    ctx.lineTo(carX - 10, 198);
    ctx.lineTo(carX + 18, 206);
    ctx.lineTo(carX + 46, 212);
    ctx.lineTo(carX + 46, 224);
    ctx.closePath();
    ctx.fill();
    // Fari posteriori rossi + anteriori
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(carX - 46, 210, 6, 6);
    ctx.fillStyle = '#fef9c3';
    ctx.fillRect(carX + 40, 212, 6, 5);

    // Bande nere cinema 2.39:1
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, w, 34);
    ctx.fillRect(0, h - 34, w, 34);
  }

  // ==========================================================================
  // 2. MONITOR PRINCIPALE PC: ROCKET LEAGUE / WOW / ZELDA / CALL OF DUTY
  // ==========================================================================
  _drawMainPc() {
    const { ctx, w, h, tex } = this.mainPc;
    const t = this._elapsed;
    const gameIdx = Math.floor(t / 28) % 4;

    if (gameIdx === 0) this._drawRocketLeague(ctx, w, h, t);
    else if (gameIdx === 1) this._drawWowRaid(ctx, w, h, t);
    else if (gameIdx === 2) this._drawZeldaHyrule(ctx, w, h, t);
    else this._drawCallOfDuty(ctx, w, h, t);

    tex.needsUpdate = true;
  }

  _drawRocketLeague(ctx, w, h, t) {
    // Arena DFH Stadium con cupola luminosa
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.55);
    sky.addColorStop(0, '#0c1a3a');
    sky.addColorStop(1, '#1d4ed8');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Rete esagonale arena
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.16)';
    ctx.lineWidth = 1.5;
    for (let x = 0; x < w; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h * 0.55);
      ctx.stroke();
    }

    // Campo verde in prospettiva verso la porta arancione gigante
    ctx.fillStyle = '#15803d';
    ctx.fillRect(0, h * 0.54, w, h * 0.46);
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.54);
    ctx.lineTo(w, h * 0.54);
    ctx.moveTo(w * 0.5, h * 0.54);
    ctx.lineTo(w * 0.5, h);
    ctx.stroke();

    // Porta Arancione al centro-sfondo
    ctx.fillStyle = 'rgba(249, 115, 22, 0.35)';
    ctx.fillRect(w * 0.33, h * 0.3, w * 0.34, h * 0.24);
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 4;
    ctx.strokeRect(w * 0.33, h * 0.3, w * 0.34, h * 0.24);

    // Palla gigante Rocket League in aria (aerial!)
    const ballX = w * 0.5 + Math.sin(t * 1.9) * 85;
    const ballY = h * 0.35 + Math.cos(t * 2.4) * 32;
    const ballGrad = ctx.createRadialGradient(ballX - 5, ballY - 5, 3, ballX, ballY, 22);
    ballGrad.addColorStop(0, '#ffffff');
    ballGrad.addColorStop(0.7, '#94a3b8');
    ballGrad.addColorStop(1, '#334155');
    ctx.fillStyle = ballGrad;
    ctx.beginPath();
    ctx.arc(ballX, ballY, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#38e8ff';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Octane Blu del Berò che vola col boost in aerial verso la palla!
    const carX = ballX - 62 + Math.sin(t * 2.4) * 14;
    const carY = ballY + 46;
    // Scia Boost dorata/magenta
    const boostG = ctx.createLinearGradient(carX - 75, carY + 32, carX - 10, carY);
    boostG.addColorStop(0, 'rgba(249,115,22,0)');
    boostG.addColorStop(0.5, 'rgba(250,204,21,0.85)');
    boostG.addColorStop(1, '#38e8ff');
    ctx.strokeStyle = boostG;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(carX - 74, carY + 34);
    ctx.lineTo(carX - 8, carY + 4);
    ctx.stroke();

    ctx.save();
    ctx.translate(carX, carY);
    ctx.rotate(-0.42);
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(-18, -9, 36, 16);
    ctx.fillStyle = '#09090b';
    ctx.fillRect(-16, 4, 10, 8);
    ctx.fillRect(8, 4, 10, 8);
    ctx.fillStyle = '#e879f9';
    ctx.fillRect(-20, -13, 8, 6);
    ctx.restore();

    // Scoreboard superiore (BLU vs ARANCIONE)
    ctx.fillStyle = 'rgba(10,14,26,0.88)';
    ctx.fillRect(w * 0.5 - 74, 8, 148, 28);
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(w * 0.5 - 74, 8, 42, 28);
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(w * 0.5 + 32, 8, 42, 28);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 15px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('3', w * 0.5 - 53, 22);
    ctx.fillText('2:14', w * 0.5, 22);
    ctx.fillText('2', w * 0.5 + 53, 22);

    // Indicatore Boost circolare in basso a destra
    const boostVal = 40 + Math.round((Math.sin(t * 2.2) + 1) * 30);
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(w - 44, h - 42, 26, Math.PI * 0.75, Math.PI * 0.75 + (boostVal / 100) * Math.PI * 1.5);
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.font = '900 18px "Segoe UI", sans-serif';
    ctx.fillText(String(boostVal), w - 44, h - 41);
  }

  _drawWowRaid(ctx, w, h, t) {
    // Arena raid dark fantasy (GLI SPETTRI!)
    const bg = ctx.createRadialGradient(w * 0.52, h * 0.42, 18, w * 0.52, h * 0.42, w * 0.65);
    bg.addColorStop(0, '#3b0764');
    bg.addColorStop(0.55, '#1e1b4b');
    bg.addColorStop(1, '#090910');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Cerchi AoE magici sul pavimento
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(w * 0.54, h * 0.56, 110 + Math.sin(t * 3) * 8, 42, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Boss Raid enorme con aura viola/verde
    const bossY = h * 0.42 + Math.sin(t * 2.4) * 5;
    const aura = ctx.createRadialGradient(w * 0.54, bossY, 10, w * 0.54, bossY, 72);
    aura.addColorStop(0, 'rgba(168, 85, 247, 0.9)');
    aura.addColorStop(0.5, 'rgba(34, 197, 94, 0.45)');
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(w * 0.54 - 75, bossY - 75, 150, 150);

    // Silhouette Boss con corna + occhi incandescenti
    ctx.fillStyle = '#11111a';
    ctx.beginPath();
    ctx.arc(w * 0.54, bossY, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(w * 0.54 - 14, bossY - 6, 9, 5);
    ctx.fillRect(w * 0.54 + 5, bossY - 6, 9, 5);

    // Proiettili incantesimi dal party verso il Boss
    const spellCols = ['#38bdf8', '#facc15', '#f43f5e', '#c084fc'];
    for (let i = 0; i < 4; i += 1) {
      const p = ((t * 1.4 + i * 0.25) % 1);
      const sx = 120 + i * 95;
      const sy = h - 66;
      const px = sx + (w * 0.54 - sx) * p;
      const py = sy + (bossY - sy) * p;
      ctx.fillStyle = spellCols[i];
      ctx.beginPath();
      ctx.arc(px, py, 6, 0, Math.PI * 2);
      ctx.fill();
    }

    // Numeri danno critici fluttuanti
    ctx.fillStyle = '#fde047';
    ctx.font = '900 16px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('54.8K!', w * 0.54 + 48, bossY - 30 - ((t * 25) % 18));

    // Barra HP Boss in alto
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.fillRect(w * 0.5 - 115, 10, 230, 18);
    const bossHp = 0.22 + (Math.cos(t * 0.25) + 1) * 0.25;
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(w * 0.5 - 113, 12, 226 * bossHp, 14);

    // Raid unit frames a sinistra (barre verdi/blu della gilda)
    for (let r = 0; r < 6; r += 1) {
      for (let c = 0; c < 2; c += 1) {
        const fx = 10 + c * 42;
        const fy = 44 + r * 20;
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(fx, fy, 38, 15);
        const hp = 0.65 + 0.3 * Math.abs(Math.sin(t * 1.5 + r + c));
        ctx.fillStyle = r === 0 ? '#38bdf8' : '#22c55e';
        ctx.fillRect(fx + 1, fy + 1, 36 * hp, 13);
      }
    }

    // Action bar incantesimi in basso
    for (let s = 0; s < 10; s += 1) {
      const sx = w * 0.5 - 150 + s * 30;
      ctx.fillStyle = s % 3 === 0 ? '#7c3aed' : s % 3 === 1 ? '#0284c7' : '#d97706';
      ctx.fillRect(sx, h - 34, 26, 26);
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(sx, h - 34, 26, 26);
    }
  }

  _drawZeldaHyrule(ctx, w, h, t) {
    // Cielo celeste luminoso di Hyrule
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.65);
    sky.addColorStop(0, '#0284c7');
    sky.addColorStop(0.6, '#7dd3fc');
    sky.addColorStop(1, '#fef9c3');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Isole celesti dorate + nuvole morbide
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 150 + t * 14) % (w + 90)) - 45;
      const cy = 46 + (i % 2) * 24;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 34, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Isola volante con alberello dorato
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.moveTo(356, 78);
    ctx.lineTo(418, 78);
    ctx.lineTo(388, 102);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(386, 68, 14, 0, Math.PI * 2);
    ctx.fill();

    // Castello di Hyrule all'orizzonte
    ctx.fillStyle = '#475569';
    ctx.fillRect(232, 118, 46, 52);
    ctx.beginPath();
    ctx.moveTo(255, 86);
    ctx.lineTo(240, 124);
    ctx.lineTo(270, 124);
    ctx.closePath();
    ctx.fill();

    // Colline verdi rigogliose
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.moveTo(0, 178);
    ctx.quadraticCurveTo(150, 138, 300, 174);
    ctx.quadraticCurveTo(420, 144, w, 176);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.moveTo(0, 218);
    ctx.quadraticCurveTo(220, 188, w, 224);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Silhouette eroe con spada blu & scudo
    const hx = 178 + Math.sin(t * 1.1) * 18;
    const hy = 224;
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(hx - 10, hy - 26, 20, 28);
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(hx, hy - 34, 9, 0, Math.PI * 2);
    ctx.fill();
    // Spada lucente sulla schiena
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(hx - 14, hy - 44);
    ctx.lineTo(hx + 16, hy - 6);
    ctx.stroke();

    // Cuoricini rossi in alto a sinistra
    ctx.fillStyle = '#ef4444';
    ctx.font = 'bold 16px "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('❤️❤️❤️❤️❤️❤️❤️', 12, 24);

    // Ruota stamina verde accanto all'eroe
    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(hx + 34, hy - 24, 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 1.65);
    ctx.stroke();
  }

  _drawCallOfDuty(ctx, w, h, t) {
    // Scena FPS tattica urbana al tramonto
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.55);
    sky.addColorStop(0, '#334155');
    sky.addColorStop(1, '#d97706');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Edifici desertici/urbani
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 88, 125, 115);
    ctx.fillRect(365, 76, 147, 130);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 178, w, 110);

    // Muzzle flash occasionale + mirino tattico al centro
    const firing = Math.sin(t * 11) > 0.72;
    const cx = w * 0.5 + Math.sin(t * 2.1) * 14;
    const cy = h * 0.5 + Math.cos(t * 1.7) * 8;

    if (firing) {
      const fl = ctx.createRadialGradient(w * 0.64, h * 0.64, 4, w * 0.64, h * 0.64, 48);
      fl.addColorStop(0, '#ffffff');
      fl.addColorStop(0.4, '#facc15');
      fl.addColorStop(1, 'rgba(249,115,22,0)');
      ctx.fillStyle = fl;
      ctx.fillRect(w * 0.64 - 50, h * 0.64 - 50, 100, 100);
    }

    // Silhouette fucile FPS in basso a destra
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(w * 0.58, h);
    ctx.lineTo(w * 0.63, h * 0.65);
    ctx.lineTo(w * 0.72, h * 0.62);
    ctx.lineTo(w * 0.94, h);
    ctx.closePath();
    ctx.fill();
    // Ottica red-dot
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.strokeRect(w * 0.65, h * 0.56, 22, 16);

    // Crosshair + Hitmarker
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy);
    ctx.lineTo(cx - 4, cy);
    ctx.moveTo(cx + 4, cy);
    ctx.lineTo(cx + 12, cy);
    ctx.moveTo(cx, cy - 12);
    ctx.lineTo(cx, cy - 4);
    ctx.moveTo(cx, cy + 4);
    ctx.lineTo(cx, cy + 12);
    ctx.stroke();

    if (firing) {
      ctx.strokeStyle = '#ef4444';
      ctx.beginPath();
      ctx.moveTo(cx - 8, cy - 8);
      ctx.lineTo(cx + 8, cy + 8);
      ctx.moveTo(cx + 8, cy - 8);
      ctx.lineTo(cx - 8, cy + 8);
      ctx.stroke();
    }

    // Minimappa tattica in alto a sinistra
    ctx.fillStyle = 'rgba(9, 14, 22, 0.85)';
    ctx.fillRect(12, 12, 76, 76);
    ctx.strokeStyle = '#22c55e';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(12, 12, 76, 76);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.arc(50, 50, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(34 + Math.sin(t * 2) * 8, 32, 3.5, 0, Math.PI * 2);
    ctx.arc(68, 36 + Math.cos(t * 2) * 8, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Contatore munizioni in basso a sinistra
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(12, h - 38, 86, 26);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '900 15px "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('28 / 120', 20, h - 20);
  }

  // ==========================================================================
  // 3. MONITOR SECONDARIO (DESTRA): YOUTUBE / DISCORD
  // ==========================================================================
  _drawSidePc(gameState) {
    const { ctx, w, h, tex } = this.sidePc;
    const t = this._elapsed;
    const has4th = Boolean(gameState?.hasEndgameUpgrade?.('pc_screen4'));

    // Se possiedi il 4° monitor verticale, Discord va sul verticale e qui resta YouTube!
    // Altrimenti il monitor secondario alterna tra Discord e YouTube.
    const showDiscord = !has4th && Math.floor(t / 22) % 2 === 0;
    if (showDiscord) {
      this._drawDiscordUi(ctx, w, h, t, false);
    } else {
      this._drawYouTubeUi(ctx, w, h, t);
    }
    tex.needsUpdate = true;
  }

  _drawYouTubeUi(ctx, w, h, t) {
    ctx.fillStyle = '#0f0f0f';
    ctx.fillRect(0, 0, w, h);

    // Barra top YouTube
    ctx.fillStyle = '#181818';
    ctx.fillRect(0, 0, w, 32);
    // Logo Play rosso
    ctx.fillStyle = '#ff0000';
    ctx.beginPath();
    ctx.roundRect(12, 7, 26, 18, 5);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(22, 11);
    ctx.lineTo(31, 16);
    ctx.lineTo(22, 21);
    ctx.closePath();
    ctx.fill();
    // Barra ricerca
    ctx.fillStyle = '#272727';
    ctx.fillRect(120, 7, 230, 18);

    // Video player principale animato (highlights calcio/auto)
    const vx = 14;
    const vy = 42;
    const vw = 326;
    const vh = 186;
    const vGrad = ctx.createLinearGradient(vx, vy, vx + vw, vy + vh);
    vGrad.addColorStop(0, '#1e1b4b');
    vGrad.addColorStop(0.5, '#be123c');
    vGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = vGrad;
    ctx.fillRect(vx, vy, vw, vh);

    // Scena animata dentro il player video
    for (let i = 0; i < 5; i += 1) {
      const px = vx + 40 + ((i * 75 + t * 55) % (vw - 60));
      const py = vy + 65 + Math.sin(t * 2.5 + i) * 32;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(250,204,21,0.85)' : 'rgba(56,232,255,0.8)';
      ctx.beginPath();
      ctx.arc(px, py, 14 + (i % 3) * 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Barra di avanzamento rossa YouTube
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(vx, vy + vh - 6, vw, 4);
    const prog = (t * 0.04) % 1;
    ctx.fillStyle = '#ff0000';
    ctx.fillRect(vx, vy + vh - 6, vw * prog, 4);

    // Titolo + tasto Iscriviti sotto al player
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(vx, vy + vh + 10, 210, 11);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(vx, vy + vh + 27, 130, 8);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(vx + vw - 76, vy + vh + 12, 74, 22, 11);
    ctx.fill();

    // Sidebar video consigliati a destra (4 miniature colorate)
    const thumbColors = ['#0284c7', '#16a34a', '#ea580c', '#9333ea'];
    for (let i = 0; i < 4; i += 1) {
      const tx = 352;
      const ty = 42 + i * 58;
      ctx.fillStyle = thumbColors[i];
      ctx.fillRect(tx, ty, 78, 46);
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(tx + 48, ty + 32, 26, 11);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(tx + 84, ty + 6, 62, 9);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(tx + 84, ty + 20, 48, 7);
      ctx.fillRect(tx + 84, ty + 32, 36, 7);
    }
  }

  _drawDiscordUi(ctx, w, h, t, isPortrait) {
    // Sfondo autentico Discord dark
    ctx.fillStyle = '#313338';
    ctx.fillRect(0, 0, w, h);

    // Barra server a sinistra
    ctx.fillStyle = '#1e1f22';
    ctx.fillRect(0, 0, 44, h);
    const serverCols = ['#5865f2', '#23a55a', '#f0b232', '#da373c', '#9b59b6'];
    serverCols.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(22, 28 + i * 42, 14, 0, Math.PI * 2);
      ctx.fill();
    });

    // Colonna canali (più stretta su verticale)
    const chanW = isPortrait ? 68 : 118;
    ctx.fillStyle = '#2b2d31';
    ctx.fillRect(44, 0, chanW, h);

    // Canali testuali + vocale attivo con pallini verdi
    ctx.fillStyle = '#949ba4';
    for (let i = 0; i < 4; i += 1) {
      ctx.fillRect(52, 22 + i * 24, chanW - 18, 9);
    }
    // Canale vocale GLI SPETTRI con utenti che parlano (cerchio verde pulsante)
    const voiceY = 136;
    ctx.fillStyle = '#23a55a';
    ctx.fillRect(52, voiceY, chanW - 18, 12);
    const speakers = ['#f43f5e', '#38bdf8', '#facc15', '#a855f7'];
    speakers.forEach((col, i) => {
      const sy = voiceY + 28 + i * 28;
      const speaking = Math.floor(t * 2 + i) % 3 === 0;
      if (speaking) {
        ctx.strokeStyle = '#23a55a';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(64, sy, 10, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(64, sy, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dbdee1';
      ctx.fillRect(78, sy - 4, chanW - 40, 8);
    });

    // Area chat con messaggi live
    const chatX = 44 + chanW + 10;
    const chatW = w - chatX - 10;
    const msgCount = isPortrait ? 9 : 6;
    const scrollPulse = Math.floor(t * 0.5);
    const avatars = ['#5865f2', '#2ed573', '#f59e0b', '#ec4899', '#38bdf8'];

    for (let m = 0; m < msgCount; m += 1) {
      const my = 20 + m * (isPortrait ? 44 : 40);
      const avCol = avatars[(m + scrollPulse) % avatars.length];
      ctx.fillStyle = avCol;
      ctx.beginPath();
      ctx.arc(chatX + 12, my + 10, 11, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = avCol;
      ctx.fillRect(chatX + 30, my + 1, Math.min(72, chatW * 0.4), 7);
      ctx.fillStyle = '#dbdee1';
      ctx.fillRect(chatX + 30, my + 13, Math.max(40, chatW - 38 - ((m * 23) % 45)), 7);
      if (m % 2 === 0) {
        ctx.fillStyle = '#b5bac1';
        ctx.fillRect(chatX + 30, my + 23, Math.max(30, chatW - 65), 6);
      }
    }

    // Barra input chat in basso
    ctx.fillStyle = '#383a40';
    ctx.beginPath();
    ctx.roundRect(chatX, h - 30, chatW, 20, 6);
    ctx.fill();
  }

  _drawVerticalDiscord() {
    const { ctx, w, h, tex } = this.verticalPc;
    this._drawDiscordUi(ctx, w, h, this._elapsed, true);
    tex.needsUpdate = true;
  }

  // ==========================================================================
  // 4. MONITOR CURVO IN ALTO: WALLPAPER CALCIO (DEL PIERO #10, STADIUM, SCUDETTO)
  //    + OCCASIONALE FOTO PROVOCANTE RICEVUTA STILE PIN-UP/BIKINI
  // ==========================================================================
  _drawTopCurved() {
    const { ctx, w, h, tex } = this.topCurved;
    const t = this._elapsed;
    // Ogni 18 secondi ruota: 0=Del Piero #10, 1=Allianz Stadium, 2=Scudetto, 3=Del Piero, 4=Foto ricevuta provocante (12s)
    const slot = Math.floor(t / 16) % 5;

    if (slot === 0 || slot === 3) {
      this._drawWallpaperDelPiero(ctx, w, h, t);
    } else if (slot === 1) {
      this._drawWallpaperStadium(ctx, w, h, t);
    } else if (slot === 2) {
      this._drawWallpaperScudetto(ctx, w, h, t);
    } else {
      this._drawCheekyPinupPhoto(ctx, w, h, t);
    }

    tex.needsUpdate = true;
  }

  _drawWallpaperDelPiero(ctx, w, h, t) {
    // Strisce bianconere diagonali eleganti + riflettore d'oro
    ctx.fillStyle = '#09090d';
    ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-0.18);
    for (let x = -360; x < 360; x += 64) {
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(x, -260, 30, 520);
    }
    ctx.restore();

    // Luce radiale oro da stadio dietro la silhouette
    const glow = ctx.createRadialGradient(w * 0.34, h * 0.5, 16, w * 0.34, h * 0.5, 190);
    glow.addColorStop(0, 'rgba(250, 204, 21, 0.55)');
    glow.addColorStop(0.6, 'rgba(250, 204, 21, 0.12)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Silhouette iconica Alessandro Del Piero esultante con braccia aperte
    const sx = w * 0.34;
    const sy = h * 0.58;
    // Maglia bianconera stilizzata
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(sx - 34, sy - 42, 68, 92, 14);
    ctx.fill();
    ctx.fillStyle = '#111116';
    ctx.fillRect(sx - 20, sy - 42, 12, 92);
    ctx.fillRect(sx + 8, sy - 42, 12, 92);
    // Braccia aperte esultanza
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx - 32, sy - 24);
    ctx.lineTo(sx - 78, sy - 48 + Math.sin(t * 1.4) * 4);
    ctx.moveTo(sx + 32, sy - 24);
    ctx.lineTo(sx + 78, sy - 48 - Math.sin(t * 1.4) * 4);
    ctx.stroke();
    // Testa + fascia capitano
    ctx.fillStyle = '#f3d2b3';
    ctx.beginPath();
    ctx.arc(sx, sy - 66, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1f1612';
    ctx.beginPath();
    ctx.arc(sx, sy - 72, 20, Math.PI, Math.PI * 2);
    ctx.fill();
    // Fascia capitano gialla sul braccio
    ctx.fillStyle = '#facc15';
    ctx.fillRect(sx - 60, sy - 42, 14, 10);

    // Grande #10 dorato + banner elegante DEL PIERO a destra
    ctx.fillStyle = '#fde047';
    ctx.font = '900 104px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(250,204,21,0.5)';
    ctx.shadowBlur = 18;
    ctx.fillText('10', w * 0.72, h * 0.44);
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 26px "Segoe UI", sans-serif';
    ctx.fillText('DEL PIERO', w * 0.72, h * 0.75);
    ctx.fillStyle = '#facc15';
    ctx.font = '800 14px "Segoe UI", sans-serif';
    ctx.fillText('★ ★ ★  CAPITANO', w * 0.72, h * 0.87);
  }

  _drawWallpaperStadium(ctx, w, h, t) {
    // Stadio notturno illuminato con archi iconici bianchi e prato smeraldo
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#020617');
    sky.addColorStop(0.55, '#1e293b');
    sky.addColorStop(1, '#064e3b');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // Stelle + fuochi d'artificio dorati
    for (let i = 0; i < 18; i += 1) {
      ctx.fillStyle = i % 3 === 0 ? '#fde047' : '#ffffff';
      ctx.fillRect((i * 73) % w, (i * 29) % 100, 2.5, 2.5);
    }

    // Due grandi archi luminosi stile Allianz Stadium
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(40, 175);
    ctx.quadraticCurveTo(w * 0.5, 20, w - 40, 175);
    ctx.stroke();

    // Fasci di riflettori verso il campo
    for (const fx of [130, 256, 382]) {
      const beam = ctx.createLinearGradient(fx, 70, fx, h);
      beam.addColorStop(0, 'rgba(255,255,255,0.45)');
      beam.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(fx - 10, 75);
      ctx.lineTo(fx - 65 + Math.sin(t + fx) * 10, h);
      ctx.lineTo(fx + 65 + Math.sin(t + fx) * 10, h);
      ctx.lineTo(fx + 10, 75);
      ctx.closePath();
      ctx.fill();
    }

    // Prato illuminato in basso
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(0, 184, w, h - 184);
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(w / 2, 224, 90, 20, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  _drawWallpaperScudetto(ctx, w, h, t) {
    // Sfondo fibra di carbonio + fascia tricolore + Scudetto lucente con 3 stelle
    ctx.fillStyle = '#0c0c12';
    ctx.fillRect(0, 0, w, h);

    // Riflesso luce mobile
    const sx = ((t * 90) % (w + 200)) - 100;
    const sheen = ctx.createLinearGradient(sx - 60, 0, sx + 60, h);
    sheen.addColorStop(0, 'rgba(255,255,255,0)');
    sheen.addColorStop(0.5, 'rgba(255,255,255,0.14)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);

    // Scudo tricolore centrale
    ctx.save();
    ctx.translate(w / 2, h / 2 + 12);
    ctx.beginPath();
    ctx.moveTo(-54, -64);
    ctx.lineTo(54, -64);
    ctx.lineTo(54, 10);
    ctx.quadraticCurveTo(54, 58, 0, 82);
    ctx.quadraticCurveTo(-54, 58, -54, 10);
    ctx.closePath();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#16a34a';
    ctx.fillRect(-56, -66, 38, 152);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-18, -66, 36, 152);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(18, -66, 38, 152);
    ctx.restore();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.restore();

    // 3 Stelle d'oro sopra lo Scudetto
    ctx.fillStyle = '#fde047';
    ctx.font = '900 32px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★  ★  ★', w / 2, 42);
  }

  /**
   * Foto provocante giocosa stile spiaggia/costume (non esplicita, pop-art/pin-up estiva)
   * con notifica chat "Foto ricevuta" che compare casualmente sullo schermo in alto!
   */
  _drawCheekyPinupPhoto(ctx, w, h, t) {
    // Sfondo caldo sunset estivo da foto smartphone in vacanza (stile spiaggia Versilia!)
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#3b0764');
    bg.addColorStop(0.45, '#be185d');
    bg.addColorStop(0.78, '#fb923c');
    bg.addColorStop(1, '#fde047');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Mare & sabbia sullo sfondo
    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(0, 148, w, 46);
    ctx.fillStyle = '#f3d2a2';
    ctx.fillRect(0, 194, w, h - 194);

    // Cornice centrale "Foto ricevuta" stile polaroid/chat
    const cx = w * 0.5;
    ctx.fillStyle = 'rgba(18, 12, 28, 0.45)';
    ctx.beginPath();
    ctx.roundRect(cx - 118, 20, 236, 218, 16);
    ctx.fill();

    // Illustrazione stilizzata da dietro in costume/bikini da spiaggia (non esplicita, stile pop-art)
    const skin = '#e7b18c';
    const skinShadow = '#d3956e';

    // Schiena / vita
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.moveTo(cx - 32, 34);
    ctx.quadraticCurveTo(cx - 24, 78, cx - 28, 102);
    ctx.lineTo(cx + 28, 102);
    ctx.quadraticCurveTo(cx + 24, 78, cx + 32, 34);
    ctx.closePath();
    ctx.fill();

    // Fianchi & curva in costume da bagno
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.ellipse(cx - 22, 134, 34, 42, -0.08, 0, Math.PI * 2);
    ctx.ellipse(cx + 22, 134, 34, 42, 0.08, 0, Math.PI * 2);
    ctx.fill();

    // Gambe verso il basso
    ctx.fillRect(cx - 50, 152, 42, 82);
    ctx.fillRect(cx + 8, 152, 42, 82);
    ctx.fillStyle = skinShadow;
    ctx.fillRect(cx - 3, 136, 6, 98);

    // Slip bikini / mutandina rossa o rosa neon con laccetti ai fianchi!
    const suitCol = Math.floor(t / 16) % 2 === 0 ? '#e11d48' : '#ec4899';
    ctx.fillStyle = suitCol;
    ctx.beginPath();
    ctx.moveTo(cx - 54, 102);
    ctx.quadraticCurveTo(cx, 114, cx + 54, 102);
    ctx.quadraticCurveTo(cx + 46, 138, cx + 10, 164);
    ctx.lineTo(cx - 10, 164);
    ctx.quadraticCurveTo(cx - 46, 138, cx - 54, 102);
    ctx.closePath();
    ctx.fill();

    // Laccetti laterali del bikini + fiocchetti
    ctx.strokeStyle = '#fff1f2';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 54, 102);
    ctx.lineTo(cx - 64, 112);
    ctx.moveTo(cx + 54, 102);
    ctx.lineTo(cx + 64, 112);
    ctx.stroke();

    // Top bikini laccetto sulla schiena
    ctx.strokeStyle = suitCol;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx - 31, 56);
    ctx.lineTo(cx + 31, 56);
    ctx.stroke();

    // Badge notifica stile chat in alto a sinistra
    ctx.fillStyle = 'rgba(15, 10, 24, 0.88)';
    ctx.beginPath();
    ctx.roundRect(14, 14, 174, 30, 15);
    ctx.fill();
    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#fbcfe8';
    ctx.font = '800 12px "Segoe UI", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('📩 Foto ricevuta · 💋', 26, 29);
  }

  dispose() {
    this.tv.tex.dispose();
    this.mainPc.tex.dispose();
    this.sidePc.tex.dispose();
    this.topCurved.tex.dispose();
    this.verticalPc.tex.dispose();
  }
}
