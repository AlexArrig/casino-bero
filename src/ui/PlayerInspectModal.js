import { toRoman } from '../game/AscensionCatalog.js';
import { getAvatarItem, sanitizeAvatarPayload } from '../game/AvatarCatalog.js';
import { formatNum } from '../game/utils/MoneyFormat.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatSeconds(sec) {
  const total = Math.max(0, Math.floor(Number(sec) || 0));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
  if (m > 0) return `${m}m ${String(s).padStart(2, '0')}s`;
  return `${s}s`;
}

export class PlayerInspectModal {
  /**
   * @param {HTMLElement} container
   * @param {import('../game/GameState.js').GameState} gameState
   * @param {{ onClose: () => void, onWave: (p: object) => void, onToastRound: (p: object) => void, onCheer: (p: object) => void }} callbacks
   */
  constructor(container, gameState, callbacks) {
    this.container = container;
    this.gameState = gameState;
    this.callbacks = callbacks;

    this.root = null;
    this.isOpen = false;
    this.targetPlayer = null;
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.close();
    });
    this.container.appendChild(this.root);
  }

  open(playerData) {
    if (!playerData) return;
    this.targetPlayer = { ...playerData };
    this.isOpen = true;
    this.root.classList.remove('hidden');
    this.render();
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.targetPlayer = null;
    this.root.classList.add('hidden');
    this.callbacks.onClose?.();
  }

  render() {
    if (!this.isOpen || !this.root || !this.targetPlayer) return;
    const p = this.targetPlayer;
    const gs = this.gameState;
    const av = sanitizeAvatarPayload(p.avatar);
    const shirt = getAvatarItem('shirt', av.s);
    const hat = getAvatarItem('hat', av.h);
    const pet = getAvatarItem('pet', av.p);
    const hair = getAvatarItem('hair', av.hr);
    const roundCost = gs.getScaledPrice(50);
    const canOffer = gs.money >= roundCost;

    const badges = [];
    if ((p.ascension || 0) > 0) badges.push(`🔱 Ascensione ${toRoman(p.ascension)}`);
    if ((p.prestige || 0) > 0) badges.push(`⭐ Prestigio ${p.prestige}`);
    if (p.vipTitle) badges.push(p.vipTitle);

    const lookTags = [
      shirt && av.s !== 'auto' ? `${shirt.icon} ${shirt.name}` : null,
      hat && av.h !== 'none' ? `${hat.icon} ${hat.name}` : null,
      hair && av.hr !== 'auto' ? `${hair.icon} ${hair.name}` : null,
      pet && av.p !== 'none' ? `${pet.icon} ${pet.name}` : null,
    ].filter(Boolean);

    this.root.innerHTML = `
      <div class="modal-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">Stanza Condivisa · Scheda Giocatore Live</div>
            <h2 class="modal-title">👤 ${escapeHtml(p.username)}</h2>
            <div class="modal-sub">
              ${badges.length > 0 ? escapeHtml(badges.join(' · ')) : `Giorno ${p.dayNumber || 1}`}
            </div>
          </div>
          <button type="button" class="modal-close" data-action="close" aria-label="Chiudi">✕</button>
        </div>

        <div class="modal-body">
          ${
            p.activity
              ? `<div class="whatsapp-hint"><div class="whatsapp-text">🟢 Adesso: <strong>${escapeHtml(p.activity)}</strong></div></div>`
              : `<div class="morning-subcard">🟢 Sta passeggiando in Casinò Berò!</div>`
          }

          <div class="inspect-stats-grid">
            <div class="inspect-stat">
              <span>💶 Saldo</span>
              <strong>${formatNum(Number(p.money || 0))} €</strong>
            </div>
            <div class="inspect-stat">
              <span>📅 Giorno</span>
              <strong>Giorno ${p.dayNumber || 1}</strong>
            </div>
            <div class="inspect-stat">
              <span>⏱️ Tempo di Gioco</span>
              <strong>${formatSeconds(p.playtimeSeconds)}</strong>
            </div>
            <div class="inspect-stat">
              <span>🚙 Jeep Avenger</span>
              <strong>${p.hasJeep ? 'Sì ✓' : 'Non ancora'}</strong>
            </div>
            <div class="inspect-stat">
              <span>🏆 Obiettivi</span>
              <strong>${p.achievementsCount || 0}</strong>
            </div>
            <div class="inspect-stat">
              <span>⭐ Grado</span>
              <strong>${(p.ascension || 0) > 0 ? `🔱 ${toRoman(p.ascension)}` : `⭐${p.prestige || 0}`}</strong>
            </div>
          </div>

          ${
            lookTags.length > 0
              ? `<div class="morning-subcard"><strong>👔 Stile indossato:</strong> ${lookTags.map(escapeHtml).join(' · ')}</div>`
              : ''
          }

          <div class="result-actions">
            <button type="button" class="btn-primary" data-action="wave">
              👋 Saluta ${escapeHtml(p.username)}
            </button>
            <button type="button" class="btn-secondary" data-action="toast-round" ${canOffer ? '' : 'disabled'}>
              🍻 Offri un Giro al Bar (${formatNum(roundCost)} €)
            </button>
            <button type="button" class="btn-secondary" data-action="cheer">
              🎉 Esulta Insieme
            </button>
            <button type="button" class="btn-secondary" data-action="close">Chiudi</button>
          </div>
        </div>
      </div>
    `;

    this.root.querySelectorAll('[data-action="close"]').forEach((b) =>
      b.addEventListener('click', () => this.close())
    );
    this.root.querySelector('[data-action="wave"]')?.addEventListener('click', () => {
      const target = this.targetPlayer;
      this.close();
      this.callbacks.onWave?.(target);
    });
    this.root.querySelector('[data-action="toast-round"]')?.addEventListener('click', () => {
      const target = this.targetPlayer;
      this.close();
      this.callbacks.onToastRound?.(target);
    });
    this.root.querySelector('[data-action="cheer"]')?.addEventListener('click', () => {
      const target = this.targetPlayer;
      this.close();
      this.callbacks.onCheer?.(target);
    });
  }

  dispose() {
    if (this.root && this.root.parentElement) {
      this.root.parentElement.removeChild(this.root);
    }
    this.root = null;
  }
}
