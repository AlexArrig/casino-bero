// Vero Gratta e Vinci interattivo su Canvas 2D per la Stazione IP da Marika!
// Il giocatore gratta fisicamente la patina argentata/dorata col mouse o col dito
// scoprendo i 6 simboli sotto (3 uguali = vincita!).

export class IpScratchCardCanvas {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{ onProgress?: (pct: number) => void, onRevealed?: () => void, onScratchSound?: () => void }} callbacks
   */
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this._drawing = false;
    this._revealed = false;
    this._lastCheckMs = 0;
    this._lastSoundMs = 0;

    this._onDown = this._handleDown.bind(this);
    this._onMove = this._handleMove.bind(this);
    this._onUp = this._handleUp.bind(this);

    this._initFoil();
    canvas.addEventListener('pointerdown', this._onDown);
    window.addEventListener('pointermove', this._onMove);
    window.addEventListener('pointerup', this._onUp);
  }

  _initFoil() {
    const canvas = this.canvas;
    const w = canvas.clientWidth || 320;
    const h = canvas.clientHeight || 175;
    canvas.width = Math.round(w);
    canvas.height = Math.round(h);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Patina dorata/argentata metallica stile Gratta e Vinci VIP da stazione di servizio IP
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#d4af37');
    grad.addColorStop(0.35, '#f8e48b');
    grad.addColorStop(0.65, '#c59b27');
    grad.addColorStop(1, '#e5c158');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Striature metalliche anti-contraffazione
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 2;
    for (let x = -h; x < w + h; x += 18) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + h, h);
      ctx.stroke();
    }

    // Scritta centrale sulla patina
    ctx.fillStyle = '#422006';
    ctx.font = '900 16px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('🪙 GRATTA QUI CON MOUSE O DITO!', w / 2, h / 2 - 10);
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillText('Trova 3 simboli uguali per vincere fino a 2.500 €', w / 2, h / 2 + 12);
  }

  /** Occhio di Marika (Perk Maestro): toglie la patina da una casella (griglia 3×2). */
  preReveal(index, cols = 3, rows = 2) {
    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;
    const cw = this.canvas.width / cols;
    const ch = this.canvas.height / rows;
    const x = (index % cols) * cw;
    const y = Math.floor(index / cols) * ch;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillRect(x + 3, y + 3, cw - 6, ch - 6);
    ctx.restore();
  }

  _getPos(ev) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / Math.max(1, rect.width)) * this.canvas.width,
      y: ((ev.clientY - rect.top) / Math.max(1, rect.height)) * this.canvas.height,
    };
  }

  _scratchAt(x, y) {
    if (this._revealed) return;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const now = performance.now();
    if (now - this._lastSoundMs > 120) {
      this._lastSoundMs = now;
      this.callbacks.onScratchSound?.();
    }
    if (now - this._lastCheckMs > 150) {
      this._lastCheckMs = now;
      this._checkCoverage();
    }
  }

  _checkCoverage() {
    if (this._revealed) return;
    const ctx = this.canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const { width, height } = this.canvas;
    const data = ctx.getImageData(0, 0, width, height).data;
    let clearCount = 0;
    const step = 16; // Campiona 1 pixel ogni 4 per velocità
    let total = 0;
    for (let i = 3; i < data.length; i += step) {
      total += 1;
      if (data[i] < 60) clearCount += 1;
    }
    const pct = total > 0 ? Math.round((clearCount / total) * 100) : 0;
    this.callbacks.onProgress?.(pct);
    if (pct >= 54) {
      this.revealAll();
    }
  }

  revealAll() {
    if (this._revealed) return;
    this._revealed = true;
    const ctx = this.canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
    this.callbacks.onProgress?.(100);
    this.callbacks.onRevealed?.();
  }

  _handleDown(ev) {
    if (this._revealed) return;
    this._drawing = true;
    this.canvas.setPointerCapture?.(ev.pointerId);
    const { x, y } = this._getPos(ev);
    this._scratchAt(x, y);
  }

  _handleMove(ev) {
    if (!this._drawing || this._revealed) return;
    const { x, y } = this._getPos(ev);
    this._scratchAt(x, y);
  }

  _handleUp() {
    if (!this._drawing) return;
    this._drawing = false;
    this._checkCoverage();
  }

  destroy() {
    if (this.canvas) {
      this.canvas.removeEventListener('pointerdown', this._onDown);
    }
    window.removeEventListener('pointermove', this._onMove);
    window.removeEventListener('pointerup', this._onUp);
  }
}
