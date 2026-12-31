/**
 * ✨ Bagliori pronti per le insegne animate (v5.116.1, rivisti in v5.116.2).
 *
 * `ctx.shadowBlur` sulle tele grandi costa caro: rifatto ~10 volte al secondo per insegna, sfocare
 * cornici, lampadine e scritte portava singoli fotogrammi a 10–37 ms (i micro-scatti girando la visuale).
 * Qui la forma sfocata si prepara UNA volta (maschera bianca con l'ombra, alla prima richiesta) e a ogni
 * ridisegno si colora (`source-in`) e si appoggia: solo copie di immagini, niente sfocature.
 *
 * v5.116.2: maschere e tela d'appoggio a metà risoluzione (il bagliore è sfocato, non si vede) e una sola
 * tela d'appoggio per misura, condivisa. Nella v5.116.1 ogni insegna (6 livelli × 3 insegne, anche quelle
 * nascoste) se le faceva a piena risoluzione già all'avvio: 111 MB di tele, e sulle schede video con
 * meno memoria Chrome smetteva di accelerarle (scatti lunghi). `enabled = false` salta i bagliori (primo
 * disegno nel costruttore: l'insegna si ridisegna appena è in vista).
 *
 * Uso, al posto di shadowColor/shadowBlur + disegno:
 *   glow.paint(ctx, 'chiave', raggio, (c) => { ...forma su c, con il bianco già messo... }, colore);
 *   ...disegno della forma su ctx, senza ombra...
 * La chiave deve cambiare se cambia la forma (es. la fase delle lampadine); il colore può cambiare sempre
 * (anche un gradiente).
 */
const SHARED_TMP = new Map();

export class CanvasGlow {
  constructor(width, height, scale = 0.5) {
    this.width = width;
    this.height = height;
    this.scale = scale;
    this.sw = Math.max(1, Math.round(width * scale));
    this.sh = Math.max(1, Math.round(height * scale));
    this.enabled = true;
    this._masks = new Map();
  }

  _mask(key, blur, drawShape) {
    let m = this._masks.get(key);
    if (m) return m;
    m = document.createElement('canvas');
    m.width = this.sw;
    m.height = this.sh;
    const c = m.getContext('2d');
    c.setTransform(this.sw / this.width, 0, 0, this.sh / this.height, 0, 0);
    c.shadowColor = '#ffffff';
    c.shadowBlur = blur * this.scale; // shadowBlur non segue la scala del contesto
    c.fillStyle = '#ffffff';
    c.strokeStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    drawShape(c);
    this._masks.set(key, m);
    return m;
  }

  _tmp() {
    const id = `${this.sw}x${this.sh}`;
    let t = SHARED_TMP.get(id);
    if (!t) {
      const canvas = document.createElement('canvas');
      canvas.width = this.sw;
      canvas.height = this.sh;
      t = canvas.getContext('2d');
      SHARED_TMP.set(id, t);
    }
    return t;
  }

  /** Appoggia sulla tela il bagliore `key` (preparato la prima volta con `drawShape`) nel colore `tint`. */
  paint(target, key, blur, drawShape, tint) {
    if (!this.enabled) return;
    const mask = this._mask(key, blur, drawShape);
    const t = this._tmp();
    t.setTransform(1, 0, 0, 1, 0, 0);
    t.globalCompositeOperation = 'copy';
    t.drawImage(mask, 0, 0);
    t.globalCompositeOperation = 'source-in';
    // il colore (anche un gradiente) è pensato in coordinate della tela grande
    t.setTransform(this.sw / this.width, 0, 0, this.sh / this.height, 0, 0);
    t.fillStyle = tint;
    t.fillRect(0, 0, this.width, this.height);
    t.setTransform(1, 0, 0, 1, 0, 0);
    t.globalCompositeOperation = 'source-over';
    target.save();
    target.setTransform(1, 0, 0, 1, 0, 0);
    target.shadowBlur = 0;
    target.globalCompositeOperation = 'source-over';
    target.drawImage(t.canvas, 0, 0, this.width, this.height);
    target.restore();
  }
}
