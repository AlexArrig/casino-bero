import { GUIDE_INTRO, GUIDE_STEPS } from '../game/GuideCatalog.js';

/**
 * 🧭 Primo giorno guidato (v5.65.0): scena d'apertura, riepilogo del passo e fine della guida.
 * Viste: 'intro' (3 schermate), 'step' (passo in corso + Salta la guida), 'done' (primo giorno finito).
 */
export class GuideModal {
  constructor(container, gameState, callbacks = {}) {
    this.container = container;
    this.gameState = gameState;
    this.callbacks = callbacks;
    this.root = null;
    this.isOpen = false;
    this.view = 'intro';
    this.slide = 0;
    this._onDone = null;
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.root.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      this._action(btn.dataset.action);
    });
    this.container.appendChild(this.root);
  }

  /** @param {'intro'|'step'|'done'} view @param {() => void} [onDone] chiamato alla chiusura */
  open(view = 'intro', onDone = null) {
    this.view = view;
    this.slide = 0;
    this._onDone = onDone;
    this.isOpen = true;
    this.root.classList.remove('hidden');
    this.render();
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.classList.add('hidden');
    this.gameState._emit?.('stateChange');
    const done = this._onDone;
    this._onDone = null;
    if (done) done();
    else this.callbacks.onClose?.();
  }

  _action(action) {
    const gs = this.gameState;
    if (action === 'next') {
      if (this.slide < GUIDE_INTRO.length - 1) {
        this.slide += 1;
        this.render();
        return;
      }
      gs.markGuideIntroSeen();
      this.close();
      return;
    }
    if (action === 'back') {
      this.slide = Math.max(0, this.slide - 1);
      this.render();
      return;
    }
    if (action === 'skip') {
      gs.skipGuide();
      this.close();
      return;
    }
    if (action === 'close') this.close();
  }

  _stepsHtml(current) {
    return `
      <div class="guide-steps">
        ${GUIDE_STEPS.map((s, i) => {
          const cls = i < current ? 'done' : i === current ? 'now' : '';
          return `<div class="guide-step ${cls}"><span class="guide-step-n">${i < current ? '✓' : i + 1}</span><span>${s.icon} ${s.title}</span></div>`;
        }).join('')}
      </div>
    `;
  }

  render() {
    if (!this.isOpen || !this.root) return;
    const gs = this.gameState;
    let body = '';
    let kicker = '🧭 Primo giorno';
    let title = '';

    if (this.view === 'intro') {
      const s = GUIDE_INTRO[this.slide];
      const last = this.slide === GUIDE_INTRO.length - 1;
      title = 'Benvenuto al Casinò Berò';
      kicker = `🧭 ${this.slide + 1} di ${GUIDE_INTRO.length}`;
      body = `
        <div class="guide-slide">
          <div class="guide-slide-icon">${s.icon}</div>
          <h3 class="guide-slide-title">${s.title}</h3>
          <p class="guide-slide-text">${s.text}</p>
          <div class="guide-dots">${GUIDE_INTRO.map((_, i) => `<span class="${i === this.slide ? 'on' : ''}"></span>`).join('')}</div>
        </div>
        <div class="guide-actions">
          <button type="button" class="btn-primary" data-action="next">${last ? '☀️ Inizia la giornata' : 'Avanti →'}</button>
          ${this.slide > 0 ? '<button type="button" class="btn-secondary" data-action="back">← Indietro</button>' : ''}
          <button type="button" class="guide-skip" data-action="skip">Salta la guida: conosco già il gioco</button>
        </div>
      `;
    } else if (this.view === 'done') {
      title = '🎉 Primo giorno completato!';
      body = `
        <div class="guide-slide">
          <div class="guide-slide-icon">🏆</div>
          <p class="guide-slide-text">Adesso sai come gira la vita del Berò. Da qui in poi decidi tu.</p>
        </div>
        <div class="guide-next">
          <div>📅 <strong>Calendario</strong>: ogni giorno che entri ritiri un premio unico. Al 7° giorno l’Hoverboard RGB!</div>
          <div>🎯 <strong>Sfide del giorno</strong>: tre al giorno, uguali per tutti gli amici.</div>
          <div>🔓 <strong>Giochi nuovi</strong>: in Sala Giochi ogni giorno se ne apre qualcuno.</div>
          <div>📜 <strong>Capitoli</strong>: in alto a destra trovi la missione da seguire.</div>
        </div>
        <div class="guide-actions">
          <button type="button" class="btn-primary" data-action="close">Andiamo! ☀️</button>
        </div>
      `;
    } else {
      const step = gs.getGuideStep();
      title = step ? `${step.icon} ${step.title}` : 'Guida finita';
      kicker = step ? `🧭 Primo giorno · Passo ${step.index + 1} di ${step.total}` : '🧭 Primo giorno';
      body = step
        ? `
          <p class="guide-slide-text">${step.text}</p>
          ${this._stepsHtml(step.index)}
          <div class="guide-actions">
            <button type="button" class="btn-primary" data-action="close">Continua</button>
            <button type="button" class="guide-skip" data-action="skip">Salta la guida (apre subito tutti i giochi)</button>
          </div>
        `
        : `<div class="guide-actions"><button type="button" class="btn-primary" data-action="close">Chiudi</button></div>`;
    }

    this.root.innerHTML = `
      <div class="modal-sheet guide-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">${kicker}</div>
            <h2 class="modal-title">${title}</h2>
          </div>
          ${this.view === 'step' ? '<button type="button" class="modal-close" data-action="close">✕</button>' : ''}
        </div>
        <div class="modal-body">${body}</div>
      </div>
    `;
  }
}
