/**
 * ✨ Bagliori pronti per le insegne animate (v5.116.1).
 *
 * `ctx.shadowBlur` sulle tele grandi costa caro: rifatto ~10 volte al secondo per insegna, sfocare
 * cornici, lampadine e scritte portava singoli fotogrammi a 10–37 ms (i micro-scatti girando la visuale).
 * Qui la forma sfocata si prepara UNA volta (maschera bianca con l'ombra, alla prima richiesta) e a ogni
 * ridisegno si colora (`source-in`) e si appoggia: solo copie di immagini, niente sfocature.
 *
 * Uso, al posto di shadowColor/shadowBlur + disegno:
 *   glow.paint(ctx, 'chiave', raggio, (c) => { ...forma su c, con il bianco già messo... }, colore);
 *   ...disegno della forma su ctx, senza ombra...
 * La chiave deve cambiare se cambia la forma (es. la fase delle lampadine); il colore può cambiare sempre
 * (anche un gradiente). Le maschere sono grandi come la tela: poche per insegna.
 */
export class CanvasGlow {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this._masks = new Map();
    this._tmp = null;
  }

  _mask(key, blur, drawShape) {
    let m = this._masks.get(key);
    if (m) return m;
    m = document.createElement('canvas');
    m.width = this.width;
    m.height = this.height;
    const c = m.getContext('2d');
    c.shadowColor = '#ffffff';
    c.shadowBlur = blur;
    c.fillStyle = '#ffffff';
    c.strokeStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    drawShape(c);
    this._masks.set(key, m);
    return m;
  }

  /** Appoggia sulla tela il bagliore `key` (preparato la prima volta con `drawShape`) nel colore `tint`. */
  paint(target, key, blur, drawShape, tint) {
    const mask = this._mask(key, blur, drawShape);
    if (!this._tmp) {
      this._tmp = document.createElement('canvas');
      this._tmp.width = this.width;
      this._tmp.height = this.height;
      this._tmpCtx = this._tmp.getContext('2d');
    }
    const t = this._tmpCtx;
    t.globalCompositeOperation = 'copy';
    t.drawImage(mask, 0, 0);
    t.globalCompositeOperation = 'source-in';
    t.fillStyle = tint;
    t.fillRect(0, 0, this.width, this.height);
    t.globalCompositeOperation = 'source-over';
    target.save();
    target.setTransform(1, 0, 0, 1, 0, 0);
    target.shadowBlur = 0;
    target.globalCompositeOperation = 'source-over';
    target.drawImage(this._tmp, 0, 0);
    target.restore();
  }
}
