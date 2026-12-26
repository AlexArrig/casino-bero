// Motore grafico dedicato per la Briscola Italiana con carte tradizionali ad alta definizione
// Renderizza in offscreen cache tutte le 40 carte italiane (Denari, Coppe, Spade, Bastoni)
// e anima a 60fps il tavolo da bar: mazzo 3D, briscola ruotata sotto al mazzo, mani a ventaglio,
// lancio carte, raccolta prese e interazione diretta mouse/touch sul canvas.

const SUIT_META = {
  denari: { name: 'Denari', primary: '#d97706', accent: '#facc15', dark: '#92400e', trim: '#dc2626' },
  coppe: { name: 'Coppe', primary: '#b91c1c', accent: '#f59e0b', dark: '#7f1d1d', trim: '#fde047' },
  spade: { name: 'Spade', primary: '#1d4ed8', accent: '#93c5fd', dark: '#1e3a8a', trim: '#dc2626' },
  bastoni: { name: 'Bastoni', primary: '#15803d', accent: '#a16207', dark: '#14532d', trim: '#dc2626' },
};

// Layout tradizionali dei semi per le carte numeriche (coordinate normalizzate 0..1 dentro l'area interna)
const PIP_LAYOUTS = {
  1: [[0.5, 0.5, 1.55, 0]],
  2: [
    [0.5, 0.25, 0.92, 0],
    [0.5, 0.75, 0.92, Math.PI],
  ],
  3: [
    [0.5, 0.2, 0.84, 0],
    [0.5, 0.5, 0.84, 0],
    [0.5, 0.8, 0.84, Math.PI],
  ],
  4: [
    [0.3, 0.24, 0.8, 0],
    [0.7, 0.24, 0.8, 0],
    [0.3, 0.76, 0.8, Math.PI],
    [0.7, 0.76, 0.8, Math.PI],
  ],
  5: [
    [0.3, 0.21, 0.76, 0],
    [0.7, 0.21, 0.76, 0],
    [0.5, 0.5, 0.78, 0],
    [0.3, 0.79, 0.76, Math.PI],
    [0.7, 0.79, 0.76, Math.PI],
  ],
  6: [
    [0.3, 0.2, 0.72, 0],
    [0.7, 0.2, 0.72, 0],
    [0.3, 0.5, 0.72, 0],
    [0.7, 0.5, 0.72, 0],
    [0.3, 0.8, 0.72, Math.PI],
    [0.7, 0.8, 0.72, Math.PI],
  ],
  7: [
    [0.3, 0.19, 0.68, 0],
    [0.7, 0.19, 0.68, 0],
    [0.5, 0.35, 0.68, 0],
    [0.3, 0.53, 0.68, 0],
    [0.7, 0.53, 0.68, 0],
    [0.3, 0.82, 0.68, Math.PI],
    [0.7, 0.82, 0.68, Math.PI],
  ],
};

const cardSpriteCache = new Map();

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawSuitSymbol(ctx, suit, cx, cy, size, rot = 0, isAce = false) {
  ctx.save();
  ctx.translate(cx, cy);
  if (rot) ctx.rotate(rot);

  if (suit === 'denari') {
    const r = size * 0.52;
    // Corona esterna dorata
    const grad = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
    grad.addColorStop(0, '#fef08a');
    grad.addColorStop(0.55, '#f59e0b');
    grad.addColorStop(1, '#b45309');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = Math.max(1.4, size * 0.06);
    ctx.strokeStyle = '#78350f';
    ctx.stroke();

    // Anello rosso decorativo interno
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.strokeStyle = '#b91c1c';
    ctx.lineWidth = Math.max(1.2, size * 0.055);
    ctx.stroke();

    // Stella solare a 8 punte
    ctx.fillStyle = isAce ? '#dc2626' : '#fef9c3';
    ctx.beginPath();
    const spikes = 8;
    for (let i = 0; i < spikes * 2; i += 1) {
      const ang = (i * Math.PI) / spikes - Math.PI / 2;
      const rad = i % 2 === 0 ? r * 0.58 : r * 0.24;
      const px = Math.cos(ang) * rad;
      const py = Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    // Centro gemma
    ctx.fillStyle = isAce ? '#facc15' : '#b91c1c';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.19, 0, Math.PI * 2);
    ctx.fill();

    if (isAce) {
      // Ghirlanda attorno all'Asso di Denari
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = Math.max(2, size * 0.06);
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.15, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.15, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
  } else if (suit === 'coppe') {
    const s = size * 0.52;
    // Coppa superiore
    const gCup = ctx.createLinearGradient(-s, -s, s, s);
    gCup.addColorStop(0, '#fde047');
    gCup.addColorStop(0.5, '#f59e0b');
    gCup.addColorStop(1, '#b45309');
    ctx.fillStyle = gCup;
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = Math.max(1.3, size * 0.055);

    ctx.beginPath();
    ctx.moveTo(-s * 0.72, -s * 0.72);
    ctx.lineTo(s * 0.72, -s * 0.72);
    ctx.bezierCurveTo(s * 0.76, -s * 0.05, s * 0.36, s * 0.18, s * 0.16, s * 0.26);
    ctx.lineTo(s * 0.16, s * 0.62);
    ctx.lineTo(s * 0.55, s * 0.82);
    ctx.lineTo(-s * 0.55, s * 0.82);
    ctx.lineTo(-s * 0.16, s * 0.62);
    ctx.lineTo(-s * 0.16, s * 0.26);
    ctx.bezierCurveTo(-s * 0.36, s * 0.18, -s * 0.76, -s * 0.05, -s * 0.72, -s * 0.72);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Fascia rubino sul calice
    ctx.fillStyle = '#dc2626';
    roundRectPath(ctx, -s * 0.58, -s * 0.56, s * 1.16, s * 0.28, s * 0.08);
    ctx.fill();

    // Nodo del fusto
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.ellipse(0, s * 0.42, s * 0.24, s * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (isAce) {
      // Coperchio regale dell'Asso di Coppe
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.moveTo(-s * 0.6, -s * 0.76);
      ctx.quadraticCurveTo(0, -s * 1.25, s * 0.6, -s * 0.76);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, -s * 1.08, s * 0.13, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (suit === 'spade') {
    const s = size * 0.58;
    // Lama d'acciaio
    const gBlade = ctx.createLinearGradient(-s * 0.2, -s, s * 0.2, s);
    gBlade.addColorStop(0, '#eff6ff');
    gBlade.addColorStop(0.5, '#60a5fa');
    gBlade.addColorStop(1, '#1d4ed8');
    ctx.fillStyle = gBlade;
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = Math.max(1.2, size * 0.048);

    ctx.beginPath();
    ctx.moveTo(0, -s * 0.98);
    ctx.lineTo(s * 0.2, -s * 0.58);
    ctx.lineTo(s * 0.14, s * 0.36);
    ctx.lineTo(-s * 0.14, s * 0.36);
    ctx.lineTo(-s * 0.2, -s * 0.58);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Linea centrale lama
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.85);
    ctx.lineTo(0, s * 0.32);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(1, size * 0.032);
    ctx.stroke();

    // Elsa dorata ricurva
    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = Math.max(1.2, size * 0.045);
    ctx.beginPath();
    ctx.ellipse(0, s * 0.4, s * 0.48, s * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Impugnatura rossa + pomolo d'oro
    ctx.fillStyle = '#b91c1c';
    ctx.fillRect(-s * 0.09, s * 0.48, s * 0.18, s * 0.32);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(0, s * 0.86, s * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (isAce) {
      // Corona di alloro attorno all'Asso di Spade
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = Math.max(2.2, size * 0.06);
      ctx.beginPath();
      ctx.arc(0, -s * 0.1, s * 0.65, -Math.PI * 0.35, Math.PI * 0.35);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -s * 0.1, s * 0.65, Math.PI * 0.65, Math.PI * 1.35);
      ctx.stroke();
    }
  } else {
    // Bastoni: clava/bastone nodoso verde-marrone con fascia rossa e dorature
    const s = size * 0.56;
    const gWood = ctx.createLinearGradient(-s * 0.25, 0, s * 0.25, 0);
    gWood.addColorStop(0, '#92400e');
    gWood.addColorStop(0.45, '#d97706');
    gWood.addColorStop(1, '#713f12');
    ctx.fillStyle = gWood;
    ctx.strokeStyle = '#451a03';
    ctx.lineWidth = Math.max(1.3, size * 0.05);

    roundRectPath(ctx, -s * 0.18, -s * 0.9, s * 0.36, s * 1.8, s * 0.16);
    ctx.fill();
    ctx.stroke();

    // Nodi / germogli verdi laterali
    ctx.fillStyle = '#16a34a';
    const knots = [
      [-s * 0.22, -s * 0.46],
      [s * 0.22, -s * 0.14],
      [-s * 0.22, s * 0.28],
      [s * 0.22, s * 0.56],
    ];
    for (const [kx, ky] of knots) {
      ctx.beginPath();
      ctx.ellipse(kx, ky, s * 0.14, s * 0.08, kx < 0 ? -0.5 : 0.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fascia decorativa centrale rossa e oro
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-s * 0.2, -s * 0.14, s * 0.4, s * 0.28);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(-s * 0.2, -s * 0.04, s * 0.4, s * 0.08);

    if (isAce) {
      // Corona di foglie dell'Asso di Bastoni
      ctx.strokeStyle = '#16a34a';
      ctx.lineWidth = Math.max(2.2, size * 0.06);
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.64, -Math.PI * 0.35, Math.PI * 0.35);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.64, Math.PI * 0.65, Math.PI * 1.35);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function drawCourtFigure(ctx, card, w, h) {
  const meta = SUIT_META[card.suit] || SUIT_META.denari;
  const cx = w / 2;
  const cy = h / 2;
  const boxX = w * 0.17;
  const boxY = h * 0.17;
  const boxW = w * 0.66;
  const boxH = h * 0.66;

  // Sfondo figurato pergamena dorata
  const bg = ctx.createLinearGradient(boxX, boxY, boxX, boxY + boxH);
  bg.addColorStop(0, '#fef3c7');
  bg.addColorStop(0.5, '#fffbeb');
  bg.addColorStop(1, '#fde68a');
  ctx.fillStyle = bg;
  roundRectPath(ctx, boxX, boxY, boxW, boxH, 7);
  ctx.fill();
  ctx.strokeStyle = meta.primary;
  ctx.lineWidth = 2;
  ctx.stroke();

  // Mantello e tunica della figura
  const robeGrad = ctx.createLinearGradient(cx - boxW * 0.35, cy, cx + boxW * 0.35, boxY + boxH);
  robeGrad.addColorStop(0, meta.primary);
  robeGrad.addColorStop(1, meta.dark);
  ctx.fillStyle = robeGrad;
  ctx.beginPath();
  ctx.moveTo(cx - boxW * 0.38, boxY + boxH - 4);
  ctx.quadraticCurveTo(cx - boxW * 0.34, cy - boxH * 0.02, cx, cy - boxH * 0.06);
  ctx.quadraticCurveTo(cx + boxW * 0.34, cy - boxH * 0.02, cx + boxW * 0.38, boxY + boxH - 4);
  ctx.closePath();
  ctx.fill();

  // Banda dorata diagonale sul petto
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx - boxW * 0.22, cy + boxH * 0.04);
  ctx.lineTo(cx + boxW * 0.2, boxY + boxH - 8);
  ctx.stroke();

  // Testa / volto
  const headY = cy - boxH * 0.18;
  ctx.fillStyle = '#fed7aa';
  ctx.strokeStyle = '#7c2d12';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx, headY, boxW * 0.17, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Occhi e baffi/barba per Re
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(cx - 4, headY - 1.5, 1.5, 0, Math.PI * 2);
  ctx.arc(cx + 4, headY - 1.5, 1.5, 0, Math.PI * 2);
  ctx.fill();

  if (card.num === 10) {
    // Re: barba bianca/oro + Corona regale a 3 punte
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(cx, headY + 5, boxW * 0.11, 0, Math.PI);
    ctx.fill();

    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#92400e';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(cx - 15, headY - 10);
    ctx.lineTo(cx - 13, headY - 24);
    ctx.lineTo(cx - 5, headY - 16);
    ctx.lineTo(cx, headY - 26);
    ctx.lineTo(cx + 5, headY - 16);
    ctx.lineTo(cx + 13, headY - 24);
    ctx.lineTo(cx + 15, headY - 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (card.num === 9) {
    // Cavallo: elmo piumato + profilo testa destriero stilizzato a lato
    ctx.fillStyle = '#94a3b8';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(cx, headY - 5, boxW * 0.18, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Piuma rossa
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.ellipse(cx + 9, headY - 21, 9, 4.5, -0.4, 0, Math.PI * 2);
    ctx.fill();
    // Scudo cavallo
    ctx.fillStyle = '#78350f';
    ctx.beginPath();
    ctx.ellipse(cx - boxW * 0.22, cy + boxH * 0.18, 9, 13, 0.25, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Fante: berretto rinascimentale con piuma
    ctx.fillStyle = meta.trim;
    ctx.strokeStyle = '#450a0a';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.ellipse(cx, headY - 12, boxW * 0.21, 7, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.ellipse(cx - 11, headY - 18, 7, 3, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Seme tenuto in mano dalla figura
  drawSuitSymbol(ctx, card.suit, cx + boxW * 0.21, cy + boxH * 0.11, boxW * 0.36, 0, false);

  // Targhetta titolo figura in basso nella cornice
  ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
  roundRectPath(ctx, cx - boxW * 0.34, boxY + boxH - 18, boxW * 0.68, 15, 4);
  ctx.fill();
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 9.5px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(card.rank.toUpperCase(), cx, boxY + boxH - 10.5);
}

function getCardSprite(card) {
  const key = card ? `face:${card.uid}` : 'back';
  const cached = cardSpriteCache.get(key);
  if (cached) return cached;

  const w = 136;
  const h = 212;
  const scale = 2;
  const off = document.createElement('canvas');
  off.width = w * scale;
  off.height = h * scale;
  const ctx = off.getContext('2d');
  ctx.scale(scale, scale);

  if (!card) {
    // DORSO CARTA ITALIANA CLASSICA DA BAR
    roundRectPath(ctx, 1, 1, w - 2, h - 2, 12);
    ctx.fillStyle = '#faf5e8';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#cbd5e1';
    ctx.stroke();

    roundRectPath(ctx, 8, 8, w - 16, h - 16, 8);
    const bg = ctx.createLinearGradient(8, 8, w - 8, h - 8);
    bg.addColorStop(0, '#991b1b');
    bg.addColorStop(0.5, '#7f1d1d');
    bg.addColorStop(1, '#450a0a');
    ctx.fillStyle = bg;
    ctx.fill();

    // Pattern rombi dorati classici
    ctx.save();
    roundRectPath(ctx, 12, 12, w - 24, h - 24, 6);
    ctx.clip();
    ctx.strokeStyle = 'rgba(250, 204, 21, 0.34)';
    ctx.lineWidth = 1;
    const step = 14;
    for (let x = -h; x < w + h; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + h, h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + h, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    ctx.restore();

    // Doppia cornice dorata interna
    roundRectPath(ctx, 12, 12, w - 24, h - 24, 6);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Medaglione centrale
    ctx.fillStyle = '#450a0a';
    ctx.beginPath();
    ctx.ellipse(w / 2, h / 2, 26, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.fillStyle = '#fde047';
    ctx.font = '900 18px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('CB', w / 2, h / 2);

    cardSpriteCache.set(key, off);
    return off;
  }

  // FRONTE CARTA ITALIANA REALE
  const meta = SUIT_META[card.suit] || SUIT_META.denari;

  // Base pergamena avorio
  roundRectPath(ctx, 1, 1, w - 2, h - 2, 12);
  const paper = ctx.createLinearGradient(0, 0, w, h);
  paper.addColorStop(0, '#fffdf7');
  paper.addColorStop(1, '#f4ebd4');
  ctx.fillStyle = paper;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#94a3b8';
  ctx.stroke();

  // Cornice tradizionale sottile
  roundRectPath(ctx, 7, 7, w - 14, h - 14, 8);
  ctx.strokeStyle = 'rgba(146, 64, 14, 0.35)';
  ctx.lineWidth = 1.3;
  ctx.stroke();

  // Indici angolari (in alto a sx e capovolto in basso a dx)
  const cornerText = card.shortRank || card.id;
  const drawCorner = (flip) => {
    ctx.save();
    if (flip) {
      ctx.translate(w, h);
      ctx.rotate(Math.PI);
    }
    ctx.fillStyle = meta.dark;
    ctx.font = '900 18px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(cornerText, 19, 10);
    drawSuitSymbol(ctx, card.suit, 19, 36, 15, 0, false);
    ctx.restore();
  };
  drawCorner(false);
  drawCorner(true);

  // Centro carta: Figure (Fante/Cavallo/Re) o Semi (Asso..7)
  if (card.num >= 8) {
    drawCourtFigure(ctx, card, w, h);
  } else {
    const layout = PIP_LAYOUTS[card.num] || PIP_LAYOUTS[1];
    const padX = 24;
    const padY = 26;
    const innerW = w - padX * 2;
    const innerH = h - padY * 2;
    const isAce = card.num === 1;
    const baseSize = isAce ? 44 : 33;

    for (const [nx, ny, sc, rot] of layout) {
      drawSuitSymbol(
        ctx,
        card.suit,
        padX + nx * innerW,
        padY + ny * innerH,
        baseSize * sc,
        rot,
        isAce
      );
    }
  }

  // Pillola punti discreta se carta di carico (Asso/3/Re/Cavallo/Fante)
  if (card.pts > 0) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    roundRectPath(ctx, w - 42, 11, 30, 15, 7);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.font = '800 9px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${card.pts}pt`, w - 27, 18.5);
  }

  cardSpriteCache.set(key, off);
  return off;
}

function easeOutCubic(t) {
  const inv = 1 - Math.max(0, Math.min(1, t));
  return 1 - inv * inv * inv;
}

export class BriscolaTableEngine {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{ onPlayCard: (idx: number) => void }} callbacks
   */
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.callbacks = callbacks || {};
    this.state = null;
    this._rafId = null;
    this._hoverIdx = -1;
    this._handRects = [];
    this._animations = [];
    this._floatingText = null;
    this._lastWidth = 0;
    this._lastHeight = 0;

    this._onPointerMove = this._handlePointerMove.bind(this);
    this._onPointerLeave = () => { this._hoverIdx = -1; };
    this._onPointerDown = this._handlePointerDown.bind(this);

    canvas.addEventListener('pointermove', this._onPointerMove);
    canvas.addEventListener('pointerleave', this._onPointerLeave);
    canvas.addEventListener('pointerdown', this._onPointerDown);

    this._startLoop();
  }

  setState(state) {
    this.state = state;
  }

  /**
   * Lancia un'animazione di volo per una carta (es. 'playerPlay', 'aiPlay', 'collect')
   */
  triggerCardFlight(card, fromNorm, toNorm, rotFrom = 0, rotTo = 0, durationMs = 280) {
    this._animations.push({
      card,
      fromNorm,
      toNorm,
      rotFrom,
      rotTo,
      startTs: performance.now(),
      durationMs,
    });
  }

  triggerTrickBanner(text, color = '#fde047') {
    this._floatingText = {
      text,
      color,
      startTs: performance.now(),
      durationMs: 950,
    };
  }

  _getCanvasCoords(ev) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ev.clientX - rect.left,
      y: ev.clientY - rect.top,
    };
  }

  _hitTestHand(x, y) {
    for (let i = this._handRects.length - 1; i >= 0; i -= 1) {
      const r = this._handRects[i];
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
        return r.idx;
      }
    }
    return -1;
  }

  _handlePointerMove(ev) {
    if (!this.state || this.state.turn !== 'player') {
      this._hoverIdx = -1;
      this.canvas.style.cursor = 'default';
      return;
    }
    const { x, y } = this._getCanvasCoords(ev);
    const hit = this._hitTestHand(x, y);
    this._hoverIdx = hit;
    this.canvas.style.cursor = hit >= 0 ? 'pointer' : 'default';
  }

  _handlePointerDown(ev) {
    if (!this.state || this.state.turn !== 'player') return;
    const { x, y } = this._getCanvasCoords(ev);
    const hit = this._hitTestHand(x, y);
    if (hit >= 0) {
      this._hoverIdx = -1;
      this.callbacks.onPlayCard?.(hit);
    }
  }

  _startLoop() {
    const tick = (now) => {
      this._renderFrame(now);
      this._rafId = requestAnimationFrame(tick);
    };
    this._rafId = requestAnimationFrame(tick);
  }

  _drawCardSprite(ctx, card, cx, cy, cw, ch, rot = 0, highlight = false, glowColor = '#facc15') {
    const sprite = getCardSprite(card);
    ctx.save();
    ctx.translate(cx, cy);
    if (rot) ctx.rotate(rot);

    // Ombra realistica sul panno
    ctx.shadowColor = highlight ? glowColor : 'rgba(0, 0, 0, 0.52)';
    ctx.shadowBlur = highlight ? 18 : 10;
    ctx.shadowOffsetY = highlight ? 2 : 5;
    ctx.drawImage(sprite, -cw / 2, -ch / 2, cw, ch);

    if (highlight) {
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      roundRectPath(ctx, -cw / 2, -ch / 2, cw, ch, Math.max(6, cw * 0.09));
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 2.6;
      ctx.stroke();
    }
    ctx.restore();
  }

  _renderFrame(now) {
    const canvas = this.canvas;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || 420;
    const h = canvas.clientHeight || 320;
    if (this._lastWidth !== Math.round(w * dpr) || this._lastHeight !== Math.round(h * dpr)) {
      this._lastWidth = Math.round(w * dpr);
      this._lastHeight = Math.round(h * dpr);
      canvas.width = this._lastWidth;
      canvas.height = this._lastHeight;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);

    // 1. TAVOLO IN LEGNO MOGANO + PANNO VERDE OSTERIA
    const feltGrad = ctx.createRadialGradient(w * 0.45, h * 0.46, 20, w * 0.5, h * 0.5, w * 0.72);
    feltGrad.addColorStop(0, '#1c6d42');
    feltGrad.addColorStop(0.65, '#114a2c');
    feltGrad.addColorStop(1, '#082717');
    ctx.fillStyle = feltGrad;
    ctx.fillRect(0, 0, w, h);

    // Cornice dorata interna sul panno
    roundRectPath(ctx, 8, 8, w - 16, h - 16, 14);
    ctx.strokeStyle = 'rgba(244, 196, 78, 0.35)';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Cerchio centrale discreto sul panno
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(w * 0.43, h * 0.47, w * 0.23, h * 0.16, 0, 0, Math.PI * 2);
    ctx.stroke();

    const st = this.state;
    if (!st) {
      ctx.restore();
      return;
    }

    const cardW = Math.max(54, Math.min(76, w * 0.165));
    const cardH = cardW * 1.56;
    const smallW = cardW * 0.72;
    const smallH = cardH * 0.72;

    // 2. AVVERSARIO IN ALTO (mano coperta a ventaglio)
    const aiCount = st.aiHand?.length || 0;
    const aiBaseY = 34;
    const aiCenterX = w * 0.43;
    const aiSpread = smallW * 0.72;
    for (let i = 0; i < aiCount; i += 1) {
      const offset = i - (aiCount - 1) / 2;
      const cx = aiCenterX + offset * aiSpread;
      const cy = aiBaseY + Math.abs(offset) * 3;
      this._drawCardSprite(ctx, null, cx, cy, smallW, smallH, offset * 0.09, false);
    }

    // Pillola avversario + punteggio
    const oppLabel = st.opponent === 'polpo' ? '🐙 Il Polpo' : '👩 Friggitora';
    ctx.fillStyle = 'rgba(10, 14, 24, 0.76)';
    roundRectPath(ctx, 14, 12, 146, 26, 13);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 11.5px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${oppLabel}: ${st.aiPts} pt`, 24, 25);

    // 3. MAZZO 3D + BRISCOLA RUOTATA SOTTO AL MAZZO (lato destro)
    const deckX = w - cardW * 0.76;
    const deckY = h * 0.45;
    const remaining = st.deck?.length || 0;

    if (st.briscolaCard && remaining > 0) {
      // Carta di Briscola che sbuca orizzontale da sotto al mazzo!
      this._drawCardSprite(
        ctx,
        st.briscolaCard,
        deckX - cardW * 0.46,
        deckY + 4,
        smallW * 1.02,
        smallH * 1.02,
        Math.PI / 2,
        true,
        'rgba(250, 204, 21, 0.75)'
      );

      // Pila di carte coperte sopra (effetto spessore 3D)
      const layers = Math.min(5, Math.max(1, Math.ceil(remaining / 7)));
      for (let l = 0; l < layers; l += 1) {
        this._drawCardSprite(
          ctx,
          null,
          deckX - l * 1.6,
          deckY - l * 2.2,
          smallW * 1.02,
          smallH * 1.02,
          0,
          false
        );
      }

      // Badge contatore carte nel mazzo
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      roundRectPath(ctx, deckX - 24, deckY + smallH * 0.46, 48, 20, 10);
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#fde047';
      ctx.font = '800 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${remaining}`, deckX, deckY + smallH * 0.46 + 10);
    } else if (st.briscolaCard) {
      // Mazzo finito: mostra promemoria seme di briscola sul panno
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      roundRectPath(ctx, deckX - 38, deckY - 26, 76, 52, 10);
      ctx.fill();
      drawSuitSymbol(ctx, st.briscolaCard.suit, deckX, deckY - 6, 26, 0, false);
      ctx.fillStyle = '#fde047';
      ctx.font = '800 9.5px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BRISCOLA', deckX, deckY + 17);
    }

    // 4. CARTE GIOCATE SUL TAVOLO (al centro)
    const tableCenterX = w * 0.41;
    const tableCenterY = h * 0.46;
    const activeAnimUids = new Set();

    // Filtra e disegna animazioni in volo
    for (let i = this._animations.length - 1; i >= 0; i -= 1) {
      const anim = this._animations[i];
      const t = Math.max(0, Math.min(1, (now - anim.startTs) / anim.durationMs));
      if (t >= 1) {
        this._animations.splice(i, 1);
        continue;
      }
      if (anim.card?.uid) activeAnimUids.add(anim.card.uid);
    }

    if (st.table?.aiCard && !activeAnimUids.has(st.table.aiCard.uid)) {
      this._drawCardSprite(
        ctx,
        st.table.aiCard,
        tableCenterX - cardW * 0.46,
        tableCenterY - 8,
        cardW * 0.96,
        cardH * 0.96,
        -0.07,
        st.table.aiCard.suit === st.briscolaCard?.suit,
        'rgba(250, 204, 21, 0.65)'
      );
    }
    if (st.table?.playerCard && !activeAnimUids.has(st.table.playerCard.uid)) {
      this._drawCardSprite(
        ctx,
        st.table.playerCard,
        tableCenterX + cardW * 0.46,
        tableCenterY + 6,
        cardW * 0.96,
        cardH * 0.96,
        0.07,
        st.table.playerCard.suit === st.briscolaCard?.suit,
        'rgba(56, 189, 248, 0.78)'
      );
    }

    // Disegna carte attualmente in volo (animazione fluida)
    for (const anim of this._animations) {
      const t = easeOutCubic((now - anim.startTs) / anim.durationMs);
      const ax = (anim.fromNorm.x + (anim.toNorm.x - anim.fromNorm.x) * t) * w;
      const ay = (anim.fromNorm.y + (anim.toNorm.y - anim.fromNorm.y) * t) * h;
      const rot = anim.rotFrom + (anim.rotTo - anim.rotFrom) * t;
      this._drawCardSprite(ctx, anim.card, ax, ay, cardW * 0.96, cardH * 0.96, rot, false);
    }

    // 5. LA TUA MANO IN BASSO (3 carte reali interattive a ventaglio!)
    const hand = st.playerHand || [];
    const handCenterX = w * 0.46;
    const handBaseY = h - cardH * 0.45 - 6;
    const handStep = Math.min(cardW * 1.12, (w - 40) / Math.max(1, hand.length));
    this._handRects = [];

    const canPlay = st.turn === 'player';
    const briscolaSuit = st.briscolaCard?.suit;

    for (let i = 0; i < hand.length; i += 1) {
      const card = hand[i];
      const offset = i - (hand.length - 1) / 2;
      const isHover = canPlay && this._hoverIdx === i;
      const cx = handCenterX + offset * handStep;
      const cy = handBaseY + Math.abs(offset) * 5 - (isHover ? 16 : 0);
      const rot = offset * 0.06;
      const isBrisc = card.suit === briscolaSuit;

      this._drawCardSprite(
        ctx,
        card,
        cx,
        cy,
        cardW,
        cardH,
        rot,
        isHover || isBrisc,
        isHover ? '#38bdf8' : 'rgba(250, 204, 21, 0.7)'
      );

      this._handRects.push({
        idx: i,
        x: cx - cardW / 2,
        y: cy - cardH / 2,
        w: cardW,
        h: cardH,
      });
    }

    // Tooltip carta in hover
    if (canPlay && this._hoverIdx >= 0 && hand[this._hoverIdx]) {
      const hc = hand[this._hoverIdx];
      const brTag = hc.suit === briscolaSuit ? ' · ★ BRISCOLA' : '';
      const label = `${hc.rank} di ${hc.suitName} (${hc.pts} pt)${brTag}`;
      ctx.font = '800 11.5px system-ui, sans-serif';
      const tw = ctx.measureText(label).width + 20;
      const tx = Math.max(14, Math.min(w - tw - 14, handCenterX - tw / 2));
      const ty = handBaseY - cardH * 0.66 - 24;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
      roundRectPath(ctx, tx, ty, tw, 24, 12);
      ctx.fill();
      ctx.strokeStyle = hc.suit === briscolaSuit ? '#facc15' : '#38bdf8';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, tx + tw / 2, ty + 12);
    }

    // Pillola tuo punteggio in basso a sinistra
    ctx.fillStyle = 'rgba(10, 14, 24, 0.78)';
    roundRectPath(ctx, 14, h - 38, 122, 26, 13);
    ctx.fill();
    ctx.fillStyle = '#86efac';
    ctx.font = '800 11.5px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`🧑 Tu: ${st.playerPts} pt`, 24, h - 25);

    // 6. BANNER FLUTTUANTE PRESA (+11 pt!)
    if (this._floatingText) {
      const ft = this._floatingText;
      const elapsed = now - ft.startTs;
      if (elapsed >= ft.durationMs) {
        this._floatingText = null;
      } else {
        const p = Math.max(0, Math.min(1, elapsed / ft.durationMs));
        const alpha = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
        const fy = tableCenterY - 30 - p * 26;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = '900 15px system-ui, sans-serif';
        const tw = ctx.measureText(ft.text).width + 24;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        roundRectPath(ctx, tableCenterX - tw / 2, fy - 15, tw, 30, 15);
        ctx.fill();
        ctx.strokeStyle = ft.color;
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = ft.color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(ft.text, tableCenterX, fy);
        ctx.restore();
      }
    }

    ctx.restore();
  }

  destroy() {
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    if (this.canvas) {
      this.canvas.removeEventListener('pointermove', this._onPointerMove);
      this.canvas.removeEventListener('pointerleave', this._onPointerLeave);
      this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    }
  }
}
