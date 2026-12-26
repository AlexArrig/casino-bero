import { APP_VERSION, CHANGELOG_ENTRIES } from '../game/ChangelogData.js';

const SEEN_VERSION_KEY = 'casino_bero_seen_version_v1';

export function hasUnseenVersion() {
  try {
    return window.localStorage.getItem(SEEN_VERSION_KEY) !== APP_VERSION;
  } catch {
    return false;
  }
}

export class ChangelogModal {
  /**
   * @param {HTMLElement} container
   * @param {{ onClose: () => void }} callbacks
   */
  constructor(container, callbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.root = null;
    this.isOpen = false;
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.close();
    });
    this.container.appendChild(this.root);
  }

  open() {
    try {
      window.localStorage.setItem(SEEN_VERSION_KEY, APP_VERSION);
    } catch {
      // Ignora errori storage
    }
    this.isOpen = true;
    this.root.classList.remove('hidden');
    this.render();
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.classList.add('hidden');
    this.callbacks.onClose?.();
  }

  render() {
    if (!this.isOpen || !this.root) return;

    const entriesHtml = CHANGELOG_ENTRIES.map(
      (entry, idx) => `
        <div class="cl-entry ${idx === 0 ? 'cl-latest' : ''}">
          <div class="cl-head">
            <span class="cl-ver">v${entry.version}</span>
            <strong>${entry.title}</strong>
            ${entry.tag ? `<span class="cl-tag">${entry.tag}</span>` : ''}
          </div>
          <ul class="cl-list">
            ${entry.changes.map((c) => `<li>${c}</li>`).join('')}
          </ul>
        </div>
      `
    ).join('');

    this.root.innerHTML = `
      <div class="modal-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">Casinò Berò · Cronologia Aggiornamenti</div>
            <h2 class="modal-title">📜 Changelog · v${APP_VERSION}</h2>
            <div class="modal-sub">Tutte le versioni dalla v0.1.0 ad oggi (${CHANGELOG_ENTRIES.length} release)</div>
          </div>
          <button type="button" class="modal-close" data-action="close">✕</button>
        </div>

        <div class="modal-body">
          <div class="cl-stack">${entriesHtml}</div>
          <button type="button" class="btn-primary" data-action="close">Chiudi</button>
        </div>
      </div>
    `;

    this.root.querySelectorAll('[data-action="close"]').forEach((b) =>
      b.addEventListener('click', () => this.close())
    );
  }

  dispose() {
    if (this.root && this.root.parentElement) {
      this.root.parentElement.removeChild(this.root);
    }
    this.root = null;
  }
}
