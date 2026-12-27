const AUTH_STORAGE_KEY = 'casino_bero_auth_v1';

export class CloudSync {
  constructor() {
    this.session = this._loadSession();
    this.status = this.session ? 'saved' : 'guest';
    this._saveTimer = null;
    this._listeners = new Set();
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
    return { ok: true, username: data.username, save: data.save };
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
    return { ok: true, username: data.username, save: data.save };
  }

  async logout() {
    if (this._saveTimer) {
      clearTimeout(this._saveTimer);
      this._saveTimer = null;
    }
    const token = this.session?.token;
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
