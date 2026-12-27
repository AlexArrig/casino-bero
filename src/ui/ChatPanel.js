// Chat della stanza hub (v5.15.0): messaggi in tempo reale fra chi è in Casa.
// Si apre con Invio (o col bottone 💬 su mobile), si invia con Invio, si chiude con Esc.
// Da chiusa mostra solo gli ultimi messaggi per qualche secondo, poi sparisce.

const MAX_LINES = 40;
const FRESH_MS = 12000;
const NAME_COLORS = ['#ffd54f', '#7bed9f', '#70a1ff', '#ff6b81', '#eccc68', '#a29bfe', '#38e8ff', '#ffa502'];

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function nameColor(name) {
  let h = 0;
  for (const ch of String(name)) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return NAME_COLORS[h % NAME_COLORS.length];
}

function timeLabel(ts) {
  const d = new Date(ts || Date.now());
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export class ChatPanel {
  /**
   * @param {HTMLElement} container
   * @param {{ onSend: (text: string) => boolean, onOpenChange?: (open: boolean) => void }} callbacks
   */
  constructor(container, callbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.root = null;
    this.isOpen = false;
    this._enabled = false;
    this._visible = false;
    this._seen = new Set();
    this._timer = null;
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'chat-panel hidden';
    this.root.innerHTML = `
      <div class="chat-log" data-ref="log" aria-live="polite"></div>
      <form class="chat-form hidden" data-ref="form" autocomplete="off">
        <input type="text" class="chat-input" data-ref="input" maxlength="140" placeholder="Scrivi a chi è in Casa…" enterkeyhint="send" />
        <button type="submit" class="chat-send">Invia</button>
        <button type="button" class="chat-close" data-ref="close" aria-label="Chiudi chat">✕</button>
      </form>
      <div class="chat-hint hidden" data-ref="hint">Invio per inviare · Esc per chiudere</div>
    `;
    this.container.appendChild(this.root);
    this._log = this.root.querySelector('[data-ref="log"]');
    this._form = this.root.querySelector('[data-ref="form"]');
    this._input = this.root.querySelector('[data-ref="input"]');
    this._hint = this.root.querySelector('[data-ref="hint"]');

    this._form.addEventListener('submit', (e) => {
      e.preventDefault();
      this._submit();
    });
    // I tasti scritti nella chat non devono muovere il Berò né aprire menù.
    const stopKeys = (e) => {
      e.stopPropagation();
      if (e.type === 'keydown' && e.code === 'Escape') {
        e.preventDefault();
        this.close();
      }
    };
    this._input.addEventListener('keydown', stopKeys);
    this._input.addEventListener('keyup', stopKeys);
    this.root.querySelector('[data-ref="close"]').addEventListener('click', (e) => {
      e.stopPropagation();
      this.close();
    });
    this.root.addEventListener('mousedown', (e) => e.stopPropagation());
    this._timer = setInterval(() => this._refreshFresh(), 1000);
  }

  /** Chat disponibile solo con la Stanza Condivisa attiva e la lobby connessa. */
  setEnabled(enabled) {
    this._enabled = Boolean(enabled);
    if (!this._enabled && this.isOpen) this.close();
    this._sync();
  }

  /** Visibile mentre si gioca (non sopra menù, modali o pausa), salvo se è aperta. */
  setVisible(visible) {
    this._visible = Boolean(visible);
    this._sync();
  }

  open() {
    if (!this._enabled || this.isOpen) return;
    this.isOpen = true;
    this.root.classList.add('open');
    this._form.classList.remove('hidden');
    this._hint.classList.remove('hidden');
    this._sync();
    this._refreshFresh();
    this._scrollToEnd();
    setTimeout(() => this._input.focus(), 0);
    this.callbacks.onOpenChange?.(true);
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this._input.blur();
    this.root.classList.remove('open');
    this._form.classList.add('hidden');
    this._hint.classList.add('hidden');
    this._sync();
    this._refreshFresh();
    this.callbacks.onOpenChange?.(false);
  }

  setHistory(list) {
    this._log.innerHTML = '';
    this._seen.clear();
    for (const m of list || []) this.addMessage(m, { fresh: false });
  }

  addMessage(msg, { fresh = true } = {}) {
    if (!msg?.text) return;
    if (msg.id) {
      if (this._seen.has(msg.id)) return;
      this._seen.add(msg.id);
    }
    const line = document.createElement('div');
    line.className = `chat-line${msg.isMine ? ' mine' : ''}`;
    line.dataset.ts = String(fresh ? Date.now() : 0);
    line.innerHTML = `<span class="chat-time">${timeLabel(msg.ts)}</span> <strong style="color:${nameColor(msg.name)}">${escapeHtml(msg.name)}</strong>: <span class="chat-text">${escapeHtml(msg.text)}</span>`;
    this._append(line);
  }

  addSystem(text) {
    const line = document.createElement('div');
    line.className = 'chat-line system';
    line.dataset.ts = String(Date.now());
    line.textContent = text;
    this._append(line);
  }

  _append(line) {
    this._log.appendChild(line);
    while (this._log.children.length > MAX_LINES) this._log.firstChild.remove();
    this._refreshFresh();
    this._sync();
    this._scrollToEnd();
  }

  _submit() {
    const text = this._input.value.replace(/\s+/g, ' ').trim();
    if (!text) {
      this.close();
      return;
    }
    if (this.callbacks.onSend?.(text)) {
      this._input.value = '';
      this.close();
    } else {
      this.addSystem('⚠️ Messaggio non inviato: la Stanza Condivisa non è connessa.');
    }
  }

  _refreshFresh() {
    if (!this._log) return;
    const now = Date.now();
    let anyFresh = false;
    for (const line of this._log.children) {
      const fresh = now - Number(line.dataset.ts || 0) < FRESH_MS;
      line.classList.toggle('fresh', fresh);
      anyFresh = anyFresh || fresh;
    }
    this.root.classList.toggle('has-fresh', anyFresh);
  }

  _scrollToEnd() {
    this._log.scrollTop = this._log.scrollHeight;
  }

  _sync() {
    if (!this.root) return;
    const show = this._enabled && (this._visible || this.isOpen);
    this.root.classList.toggle('hidden', !show);
  }

  dispose() {
    clearInterval(this._timer);
    this.root?.remove();
    this.root = null;
  }
}
