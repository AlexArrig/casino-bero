const AUTH_STORAGE_KEY = 'casino_bero_auth_v1';

export class CloudSync {
  constructor() {
    this.session = this._loadSession();
    this.status = this.session ? 'saved' : 'guest';
    this._saveTimer = null;
    this._listeners = new Set();
    // Flag dal server (v5.35.0): dev = contenuti in sviluppo. Letti da /api/auth/flags.
    this.flags = { isAdmin: false, dev: false };
  }

  _loadSession() {
    try {
      const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed?.token && parsed?.username) {
        return { token: parsed.token, username: parsed.username };
      }
    } catch {
      // Ignora errori storage
    }
    return null;
  }

  _persistSession(session) {
    this.session = session;
    try {
      if (session) {
        window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
      } else {
        window.localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch {
      // Ignora errori storage
    }
  }

  onStatusChange(handler) {
    this._listeners.add(handler);
    return () => this._listeners.delete(handler);
  }

  _setStatus(status) {
    this.status = status;
    for (const handler of this._listeners) {
      handler({ status, session: this.session });
    }
  }

  isLoggedIn() {
    return Boolean(this.session?.token);
  }

  getUsername() {
    return this.session?.username || null;
  }

  isAdmin() {
    return (this.session?.username || '').toLowerCase() === 'alexarrig';
  }

  async register(username, password, initialSave) {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password, initialSave }),
    });
    const data = await res.json().catch(() => ({ ok: false, error: 'Errore di rete' }));
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Registrazione fallita' };
    }
    this._persistSession({ token: data.token, username: data.username });
    this._setStatus('saved');
    return {
      ok: true,
      username: data.username,
      save: data.save,
      recoveryCode: data.recoveryCode || null,
    };
  }

  async getRecoveryCodeStatus() {
    if (!this.session?.token) return { ok: false, hasCode: false };
    try {
      const res = await fetch('/api/auth/recovery-code/status', {
        headers: { Authorization: `Bearer ${this.session.token}` },
      });
      const data = await res.json();
      if (!res.ok || !data.ok) return { ok: false, hasCode: false };
      return { ok: true, hasCode: Boolean(data.hasCode), updatedAt: data.updatedAt, isAdmin: Boolean(data.isAdmin) };
    } catch {
      return { ok: false, hasCode: false };
    }
  }

  async generateRecoveryCode() {
    if (!this.session?.token) return { ok: false, error: 'Accedi prima al tuo account.' };
    try {
      const res = await fetch('/api/auth/recovery-code/generate', {
        method: 'POST',
        headers: { Authorization: `Bearer ${this.session.token}` },
      });
      const data = await res.json();
      if (!res.ok || !data.ok) return { ok: false, error: data.error || 'Errore generazione codice' };
      return { ok: true, recoveryCode: data.recoveryCode, updatedAt: data.updatedAt };
    } catch {
      return { ok: false, error: 'Errore di rete' };
    }
  }

  /** v5.68.0: cambia il nome dell'account (vale anche per entrare). */
  async renameAccount(username) {
    if (!this.session?.token) return { ok: false, error: 'Accedi prima al tuo account.' };
    try {
      const res = await fetch('/api/auth/rename', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${this.session.token}` },
        body: JSON.stringify({ username }),
      });
      const data = await res.json().catch(() => ({ ok: false, error: 'Errore di rete' }));
      if (!res.ok || !data.ok) return { ok: false, error: data.error || 'Cambio nome non riuscito' };
      this._persistSession({ ...this.session, username: data.username });
      this._setStatus(this.status);
      return { ok: true, username: data.username };
    } catch {
      return { ok: false, error: 'Errore di rete' };
    }
  }

  async changePassword(currentPassword, newPassword) {
    if (!this.session?.token) return { ok: false, error: 'Accedi prima al tuo account.' };
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.session.token}`,
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) return { ok: false, error: data.error || 'Cambio password fallito' };
      return { ok: true };
    } catch {
      return { ok: false, error: 'Errore di rete' };
    }
  }

  async recoverPassword(username, recoveryCode, newPassword) {
    try {
      const res = await fetch('/api/auth/recover-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, recoveryCode, newPassword }),
      });
      const data = await res.json().catch(() => ({ ok: false, error: 'Errore di rete' }));
      if (!res.ok || !data.ok) {
        return { ok: false, error: data.error || 'Recupero fallito' };
      }
      this._persistSession({ token: data.token, username: data.username });
      this._setStatus('saved');
      return {
        ok: true,
        username: data.username,
        save: data.save,
        newRecoveryCode: data.newRecoveryCode || null,
      };
    } catch {
      return { ok: false, error: 'Errore di rete' };
    }
  }

  isDev() {
    return Boolean(this.isLoggedIn() && (this.flags.dev || this.isAdmin()));
  }

  async refreshFlags() {
    if (!this.session?.token) {
      this.flags = { isAdmin: false, dev: false };
      return this.flags;
    }
    try {
      const res = await fetch('/api/auth/flags', { headers: { Authorization: `Bearer ${this.session.token}` } });
      const data = await res.json();
      if (res.ok && data.ok) this.flags = { isAdmin: Boolean(data.isAdmin), dev: Boolean(data.dev) };
    } catch {
      // offline: restano quelli di prima
    }
    for (const handler of this._listeners) handler({ status: this.status, session: this.session, flags: this.flags });
    return this.flags;
  }

  async adminSetDev(username, dev) {
    if (!this.session?.token) return { ok: false, error: 'Non autenticato' };
    try {
      const res = await fetch('/api/admin/set-dev', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${this.session.token}` },
        body: JSON.stringify({ username, dev: Boolean(dev) }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) return { ok: false, error: data.error || 'Modifica fallita' };
      return { ok: true, username: data.username, dev: data.dev };
    } catch {
      return { ok: false, error: 'Errore di rete' };
    }
  }

  async adminListUsers() {
    if (!this.session?.token) return { ok: false, users: [], error: 'Non autenticato' };
    try {
      const res = await fetch('/api/admin/users', {
        headers: { Authorization: `Bearer ${this.session.token}` },
      });
      const data = await res.json();
      if (!res.ok || !data.ok) return { ok: false, users: [], error: data.error || 'Non autorizzato' };
      return { ok: true, users: data.users || [] };
    } catch {
      return { ok: false, users: [], error: 'Errore di rete' };
    }
  }

  async adminResetPassword(username, newPassword) {
    if (!this.session?.token) return { ok: false, error: 'Non autenticato' };
    try {
      const res = await fetch('/api/admin/reset-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.session.token}`,
        },
        body: JSON.stringify({ username, newPassword }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) return { ok: false, error: data.error || 'Reset fallito' };
      return { ok: true, username: data.username };
    } catch {
      return { ok: false, error: 'Errore di rete' };
    }
  }

  async login(username, password) {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    const data = await res.json().catch(() => ({ ok: false, error: 'Errore di rete' }));
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Accesso fallito' };
    }
    this._persistSession({ token: data.token, username: data.username });
    this._setStatus('saved');
    this.refreshFlags();
    return { ok: true, username: data.username, save: data.save };
  }

  async logout() {
    if (this._saveTimer) {
      clearTimeout(this._saveTimer);
      this._saveTimer = null;
    }
    const token = this.session?.token;
    this.flags = { isAdmin: false, dev: false };
    this._persistSession(null);
    this._setStatus('guest');

    if (token) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Ignora errori rete al logout
      }
    }
  }

  async fetchCloudSave() {
    if (!this.session?.token) return { ok: false };
    this._setStatus('syncing');
    try {
      const res = await fetch('/api/save', {
        method: 'GET',
        headers: { Authorization: `Bearer ${this.session.token}` },
      });
      if (res.status === 401) {
        this._persistSession(null);
        this._setStatus('guest');
        return { ok: false, expired: true };
      }
      const data = await res.json();
      if (!res.ok || !data.ok) {
        this._setStatus('error');
        return { ok: false };
      }
      this._setStatus('saved');
      return { ok: true, save: data.save, username: data.username };
    } catch {
      this._setStatus('error');
      return { ok: false };
    }
  }

  scheduleSave(savePayload) {
    if (!this.session?.token) return;
    if (this._saveTimer) clearTimeout(this._saveTimer);
    this._setStatus('syncing');
    this._saveTimer = setTimeout(() => {
      this._saveTimer = null;
      this.pushSaveNow(savePayload);
    }, 600);
  }

  async pushSaveNow(savePayload) {
    if (!this.session?.token) return false;
    if (this._saveTimer) {
      clearTimeout(this._saveTimer);
      this._saveTimer = null;
    }
    try {
      const res = await fetch('/api/save', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.session.token}`,
        },
        body: JSON.stringify({ save: savePayload }),
      });
      if (res.status === 401) {
        this._persistSession(null);
        this._setStatus('guest');
        return false;
      }
      if (!res.ok) {
        this._setStatus('error');
        return false;
      }
      this._setStatus('saved');
      return true;
    } catch {
      this._setStatus('error');
      return false;
    }
  }

  async fetchLeaderboard(sort = 'money') {
    try {
      const res = await fetch(`/api/leaderboard?sort=${encodeURIComponent(sort)}`);
      const data = await res.json();
      if (!res.ok || !data.ok) return { ok: false, entries: [] };
      const entries = data.entries || [];
      if (sort === 'money' && entries.length > 0) {
        globalThis.__beroTopLeaderboard = entries.slice(0, 6);
      }
      return { ok: true, entries };
    } catch {
      return { ok: false, entries: [] };
    }
  }

  async fetchWeeklySeedLeaderboard(weekId) {
    try {
      const res = await fetch(`/api/weekly-seed?weekId=${encodeURIComponent(weekId)}`);
      const data = await res.json();
      if (!res.ok || !data.ok) return { ok: false, entries: [] };
      return { ok: true, entries: data.entries || [] };
    } catch {
      return { ok: false, entries: [] };
    }
  }

  async fetchWall() {
    try {
      const res = await fetch('/api/wall');
      const data = await res.json();
      if (!res.ok || !data.ok) return { ok: false, messages: [] };
      return { ok: true, messages: data.messages || [] };
    } catch {
      return { ok: false, messages: [] };
    }
  }

  async postWallMessage(message) {
    if (!this.session?.token) {
      return { ok: false, error: 'Fai login per scrivere in bacheca!' };
    }
    try {
      const res = await fetch('/api/wall', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.session.token}`,
        },
        body: JSON.stringify({ message }),
      });
      const data = await res.json().catch(() => ({ ok: false, error: 'Errore di rete' }));
      if (!res.ok || !data.ok) {
        return { ok: false, error: data.error || 'Impossibile inviare il messaggio' };
      }
      return { ok: true, entry: data.entry };
    } catch {
      return { ok: false, error: 'Errore di connessione' };
    }
  }

  async fetchCustomDishes() {
    try {
      const res = await fetch('/api/dishes');
      const data = await res.json();
      if (!res.ok || !data.ok) return { ok: false, dishes: [] };
      return { ok: true, dishes: data.dishes || [] };
    } catch {
      return { ok: false, dishes: [] };
    }
  }

  async submitCustomDish({ mealSlot, name, icon, tag, hint }) {
    if (!this.session?.token) {
      return { ok: false, error: 'Fai login per proporre un piatto!' };
    }
    try {
      const res = await fetch('/api/dishes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.session.token}`,
        },
        body: JSON.stringify({ mealSlot, name, icon, tag, hint }),
      });
      const data = await res.json().catch(() => ({ ok: false, error: 'Errore di rete' }));
      if (!res.ok || !data.ok) {
        return { ok: false, error: data.error || 'Impossibile salvare il piatto' };
      }
      return { ok: true, dish: data.dish };
    } catch {
      return { ok: false, error: 'Errore di connessione' };
    }
  }

  async fetchGameRecords(gameId) {
    try {
      const res = await fetch(`/api/records?gameId=${encodeURIComponent(gameId)}`);
      const data = await res.json();
      if (!res.ok || !data.ok) return { ok: false, records: [] };
      return { ok: true, records: data.records || [] };
    } catch {
      return { ok: false, records: [] };
    }
  }

  async fetchAllGameRecords() {
    try {
      const res = await fetch('/api/records');
      const data = await res.json();
      if (!res.ok || !data.ok) return { ok: false, byGame: {} };
      return { ok: true, byGame: data.byGame || {} };
    } catch {
      return { ok: false, byGame: {} };
    }
  }

  async submitGameRecord(gameId, score, detail = '') {
    if (!this.session?.token) return { ok: false, guest: true };
    try {
      const res = await fetch('/api/records', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.session.token}`,
        },
        body: JSON.stringify({ gameId, score, detail }),
      });
      const data = await res.json().catch(() => ({ ok: false }));
      return { ok: Boolean(res.ok && data.ok) };
    } catch {
      return { ok: false };
    }
  }

  dispose() {
    if (this._saveTimer) clearTimeout(this._saveTimer);
    this._listeners.clear();
  }
}
