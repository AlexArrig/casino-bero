export const GameMode = Object.freeze({
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  GAMEOVER: 'GAMEOVER',
});

const STORAGE_KEY = 'casino_bero_chips_v1';
const INITIAL_CHIPS = 1000;

export class GameState {
  constructor() {
    this.mode = GameMode.MENU;
    this.chips = this._loadChips();
    this.totalWon = 0;
    this.spinsCount = 0;
    this._listeners = new Map();
  }

  _loadChips() {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved !== null) {
        const parsed = Number.parseInt(saved, 10);
        if (Number.isFinite(parsed) && parsed >= 0) {
          return parsed;
        }
      }
    } catch {
      // localStorage non disponibile (es. navigazione privata restrittiva)
    }
    return INITIAL_CHIPS;
  }

  _saveChips() {
    try {
      window.localStorage.setItem(STORAGE_KEY, String(this.chips));
    } catch {
      // Ignora errori quota/storage
    }
  }

  on(event, handler) {
    if (!this._listeners.has(event)) {
      this._listeners.set(event, new Set());
    }
    this._listeners.get(event).add(handler);
    return () => this._listeners.get(event)?.delete(handler);
  }

  _emit(event, payload) {
    const handlers = this._listeners.get(event);
    if (!handlers) return;
    for (const handler of handlers) {
      handler(payload);
    }
  }

  setMode(nextMode) {
    if (this.mode === nextMode) return;
    const prevMode = this.mode;
    this.mode = nextMode;
    this._emit('modeChange', { mode: nextMode, prevMode });
  }

  canAfford(amount) {
    return this.chips >= amount;
  }

  spendChips(amount) {
    if (!this.canAfford(amount)) return false;
    this.chips -= amount;
    this.spinsCount += 1;
    this._saveChips();
    this._emit('chipsChange', { chips: this.chips, delta: -amount });
    return true;
  }

  addChips(amount) {
    if (amount <= 0) return;
    this.chips += amount;
    this.totalWon += amount;
    this._saveChips();
    this._emit('chipsChange', { chips: this.chips, delta: amount });
  }

  refillEmergencyChips() {
    if (this.chips >= 100) {
      this.notify('Hai ancora abbastanza fiches per giocare!', 'info');
      return false;
    }
    const bonus = 500;
    this.chips += bonus;
    this._saveChips();
    this._emit('chipsChange', { chips: this.chips, delta: bonus });
    this.notify(`Bonus casa: +${bonus} fiches accreditate!`, 'win');
    return true;
  }

  notify(message, tone = 'info') {
    this._emit('notification', { message, tone });
  }

  dispose() {
    this._listeners.clear();
  }
}
