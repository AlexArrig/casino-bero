const GUEST_KEY = 'casino_bero_lobby_guest_v1';

function isChatMessage(m) {
  return Boolean(m && typeof m === 'object' && typeof m.text === 'string' && m.text && typeof m.name === 'string');
}

function getOrCreateGuestCode() {
  try {
    const existing = window.sessionStorage?.getItem(GUEST_KEY);
    if (existing && /^[A-Z0-9]{4,8}$/.test(existing)) return existing;
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 4; i += 1) {
      code += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
    window.sessionStorage?.setItem(GUEST_KEY, code);
    return code;
  } catch {
    return 'BERO';
  }
}

export class LobbyClient {
  /**
   * @param {import('./CloudSync.js').CloudSync} cloudSync
   */
  constructor(cloudSync) {
    this.cloudSync = cloudSync;
    this.room = 'main';
    this.enabled = true;
    this.connected = false;
    this.selfId = null;
    this.selfUsername = null;
    this.remotePlayers = new Map();

    this._ws = null;
    this._reconnectTimer = null;
    this._pingTimer = null;
    this._backoffMs = 1500;
    this._disposed = false;
    this._lastSentAt = 0;
    this._lastStateSig = '';
    this._lastSentState = null;
    this._lastInboundAt = 0;

    this._listeners = new Map();
    this._onUnload = () => this._disconnect(false);
    if (typeof window !== 'undefined') {
      window.addEventListener('pagehide', this._onUnload);
      window.addEventListener('beforeunload', this._onUnload);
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
    const set = this._listeners.get(event);
    if (!set) return;
    for (const fn of set) {
      try {
        fn(payload);
      } catch {
        // ignora errori listener
      }
    }
  }

  getOnlineCount() {
    if (!this.connected) return 0;
    return this.remotePlayers.size + 1;
  }

  setEnabled(enabled) {
    const next = Boolean(enabled);
    if (this.enabled === next) return;
    this.enabled = next;
    if (!this.enabled) {
      this._disconnect(true);
    } else {
      this.connect();
    }
  }

  reconnectForAuth() {
    if (!this.enabled || this._disposed) return;
    this._disconnect(false);
    this._backoffMs = 1200;
    this.connect();
  }

  connect() {
    if (this._disposed || !this.enabled) return;
    if (typeof window === 'undefined' || typeof WebSocket === 'undefined') return;
    if (this._ws && (this._ws.readyState === WebSocket.OPEN || this._ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    this._clearTimers();

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    if (!host) return;

    const params = new URLSearchParams({ room: this.room });
    const token = this.cloudSync?.session?.token;
    if (token) {
      params.set('token', token);
    } else {
      params.set('guest', getOrCreateGuestCode());
    }

    const wsUrl = `${proto}//${host}/api/lobby/ws?${params.toString()}`;
    let ws;
    try {
      ws = new WebSocket(wsUrl);
    } catch {
      this._scheduleReconnect();
      return;
    }

    this._ws = ws;

    ws.addEventListener('open', () => {
      if (this._ws !== ws) return;
      this.connected = true;
      this._backoffMs = 1500;
      this._lastStateSig = '';
      this._lastInboundAt = Date.now();
      this._startPingLoop();
      this._emit('connectionChange', { connected: true, count: this.getOnlineCount() });
      if (this._lastSentState) {
        this.sendState(this._lastSentState, true);
      }
    });

    ws.addEventListener('message', (event) => {
      if (this._ws !== ws) return;
      this._lastInboundAt = Date.now();
      this._handleMessage(event.data);
    });

    ws.addEventListener('close', () => {
      if (this._ws !== ws) return;
      this._ws = null;
      const wasConnected = this.connected;
      this.connected = false;
      this._stopPingLoop();
      if (this.remotePlayers.size > 0) {
        this.remotePlayers.clear();
        this._emit('playersChange', { players: this.remotePlayers, count: 0 });
      }
      if (wasConnected) {
        this._emit('connectionChange', { connected: false, count: 0 });
      }
      if (this.enabled && !this._disposed) {
        this._scheduleReconnect();
      }
    });

    ws.addEventListener('error', () => {
      // Gestito su close
    });
  }

  _handleMessage(raw) {
    if (typeof raw !== 'string') return;
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    if (!msg || typeof msg !== 'object') return;

    if (msg.type === 'welcome') {
      this.selfId = msg.selfId || null;
      this.selfUsername = msg.username || null;
      this.remotePlayers.clear();
      if (Array.isArray(msg.players)) {
        for (const p of msg.players) {
          if (p?.id && p.id !== this.selfId) {
            this.remotePlayers.set(p.id, p);
          }
        }
      }
      this._emit('playersChange', { players: this.remotePlayers, count: this.getOnlineCount() });
      this._emit('connectionChange', { connected: true, count: this.getOnlineCount() });
      this._emit('chatHistory', Array.isArray(msg.chat) ? msg.chat.filter(isChatMessage) : []);
      this._emit('karaoke', { rooms: Array.isArray(msg.karaoke) ? msg.karaoke : [], welcome: true });
      return;
    }

    // v5.115.0: Karaoke di gruppo (stanze aperte) e orologio del server per tenerle allineate
    if (msg.type === 'karaoke') {
      this._emit('karaoke', { rooms: Array.isArray(msg.rooms) ? msg.rooms : [], welcome: false });
      return;
    }

    if (msg.type === 'ktime') {
      this._emit('ktime', { c: Number(msg.c) || 0, t: Number(msg.t) || 0 });
      return;
    }

    if (msg.type === 'chat' && isChatMessage(msg.msg)) {
      this._emit('chat', { ...msg.msg, isMine: msg.msg.fromId === this.selfId });
      return;
    }

    if (msg.type === 'court_visit' && msg.fromId && msg.fromId !== this.selfId) {
      this._emit('courtVisit', { fromId: msg.fromId, fromName: msg.fromName || 'Ospite', guest: Boolean(msg.guest) });
      return;
    }

    if (msg.type === 'bank_hand' && msg.fromId && msg.fromId !== this.selfId) {
      this._emit('bankHand', { fromId: msg.fromId, fromName: msg.fromName || 'Ospite', guest: Boolean(msg.guest), text: String(msg.text || '') });
      return;
    }

    if (msg.type === 'chat_error') {
      this._emit('chatError', { reason: String(msg.reason || '') });
      return;
    }

    if (msg.type === 'join' && msg.player?.id && msg.player.id !== this.selfId) {
      this.remotePlayers.set(msg.player.id, msg.player);
      this._emit('playerJoin', msg.player);
      this._emit('playersChange', { players: this.remotePlayers, count: this.getOnlineCount() });
      return;
    }

    if (msg.type === 'u' && msg.player?.id && msg.player.id !== this.selfId) {
      const isNew = !this.remotePlayers.has(msg.player.id);
      this.remotePlayers.set(msg.player.id, msg.player);
      this._emit('playerUpdate', msg.player);
      if (isNew) {
        this._emit('playersChange', { players: this.remotePlayers, count: this.getOnlineCount() });
      }
      return;
    }

    if (msg.type === 'leave' && msg.id) {
      const prev = this.remotePlayers.get(msg.id);
      if (this.remotePlayers.delete(msg.id)) {
        this._emit('playerLeave', { id: msg.id, player: prev });
        this._emit('playersChange', { players: this.remotePlayers, count: this.getOnlineCount() });
      }
      return;
    }

    if (msg.type === 'wave' && msg.fromId && msg.fromId !== this.selfId) {
      this._emit('wave', {
        fromId: msg.fromId,
        fromName: msg.fromName || 'Amico',
        targetId: msg.targetId || '',
        isForMe: Boolean(msg.targetId && msg.targetId === this.selfId),
      });
      return;
    }

    if (msg.type === 'emote' && msg.fromId && msg.fromId !== this.selfId) {
      this._emit('emote', {
        fromId: msg.fromId,
        fromName: msg.fromName || 'Amico',
        emoteId: msg.emoteId || 'wave',
      });
      return;
    }

    if (msg.type === 'celebrate' && msg.fromId && msg.fromId !== this.selfId) {
      this._emit('celebrate', {
        fromId: msg.fromId,
        fromName: msg.fromName || 'Amico',
        kind: msg.kind || 'win',
        label: msg.label || '',
      });
      return;
    }

    if (msg.type === 'group_round' && msg.fromId && msg.fromId !== this.selfId) {
      this._emit('groupRound', { fromId: msg.fromId, fromName: msg.fromName || 'Amico' });
      return;
    }

    if (msg.type === 'toast_round' && msg.fromId && msg.fromId !== this.selfId) {
      this._emit('toastRound', {
        fromId: msg.fromId,
        fromName: msg.fromName || 'Amico',
        targetId: msg.targetId || '',
        targetName: msg.targetName || 'Amico',
        isForMe: Boolean(msg.targetId && msg.targetId === this.selfId),
      });
    }
  }

  sendState(state, force = false) {
    this._lastSentState = state;
    if (!this.enabled || !this._ws || this._ws.readyState !== WebSocket.OPEN) return;

    const now = performance.now();
    const rx = Math.round((state.x || 0) * 50) / 50;
    const ry = Math.round((state.y || 0) * 50) / 50;
    const rz = Math.round((state.z || 0) * 50) / 50;
    const ryaw = Math.round((state.yaw || 0) * 50) / 50;
    const av = state.avatar || {};
    const avSig = `${av.s || 'auto'}.${av.h || 'none'}.${av.g || 'none'}.${av.a || 'none'}.${av.p || 'none'}.${av.hr || 'auto'}`;
    const moneyBucket = Math.round((state.money || 0) / 10) * 10;
    const metaSig = `${state.activity || ''}|${state.prestige || 0}|${state.ascension || 0}|${state.vipTitle || ''}|${state.dayNumber || 1}|${moneyBucket}|${state.hasJeep ? 1 : 0}|${state.achievementsCount || 0}|${avSig}|${state.isCapo ? 1 : 0}${state.court ? 1 : 0}${state.hover ? 1 : 0}`;
    const posSig = `${rx},${ry},${rz},${ryaw},${state.moving ? 1 : 0},${state.sprinting ? 1 : 0},${state.grounded === false ? 0 : 1}`;
    const fullSig = `${posSig}|${metaSig}`;

    const metaChanged = !this._lastStateSig.endsWith(`|${metaSig}`);
    if (!force && !metaChanged) {
      if (fullSig === this._lastStateSig && now - this._lastSentAt < 8000) return;
      if (now - this._lastSentAt < 95) return;
    }

    this._lastSentAt = now;
    this._lastStateSig = fullSig;
    try {
      this._ws.send(
        JSON.stringify({
          type: 'state',
          x: rx,
          y: ry,
          z: rz,
          yaw: ryaw,
          moving: Boolean(state.moving),
          sprinting: Boolean(state.sprinting),
          grounded: state.grounded !== false,
          activity: state.activity || '',
          prestige: state.prestige || 0,
          ascension: state.ascension || 0,
          vipTitle: state.vipTitle || '',
          dayNumber: state.dayNumber || 1,
          money: Math.round(state.money || 0),
          playtimeSeconds: Math.floor(state.playtimeSeconds || 0),
          hasJeep: Boolean(state.hasJeep),
          achievementsCount: Math.round(state.achievementsCount || 0),
          isCapo: Boolean(state.isCapo),
          court: Boolean(state.isCapo && state.court),
          hover: Boolean(state.hover),
          avatar: {
            s: av.s || 'auto',
            h: av.h || 'none',
            g: av.g || 'none',
            a: av.a || 'none',
            p: av.p || 'none',
            hr: av.hr || 'auto',
          },
        })
      );
    } catch {
      // ignora
    }
  }

  /** Ospite della Corte: avvisa il Re della visita (v5.99.0). */
  sendCourtVisit(hostId) {
    if (!hostId || !this.enabled || !this._ws || this._ws.readyState !== WebSocket.OPEN) return false;
    try {
      this._ws.send(JSON.stringify({ type: 'court_visit', hostId }));
      return true;
    } catch {
      return false;
    }
  }

  /** Ospite della Corte: manda al Re il risultato della sua mano al Banco del Re (v5.49.0). */
  sendBankHand(hostId, text) {
    if (!hostId || !this.enabled || !this._ws || this._ws.readyState !== WebSocket.OPEN) return false;
    try {
      this._ws.send(JSON.stringify({ type: 'bank_hand', hostId, text: String(text || '').slice(0, 60) }));
      return true;
    } catch {
      return false;
    }
  }

  /** v5.115.0: messaggi del Karaoke di gruppo (karaoke_host, karaoke_stop, karaoke_join, karaoke_leave, ktime). */
  sendKaraoke(payload) {
    if (!payload?.type || !this.enabled || !this._ws || this._ws.readyState !== WebSocket.OPEN) return false;
    try {
      this._ws.send(JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  /** Messaggio nella chat della stanza (max 140 caratteri: il server ripulisce e rimanda a tutti). */
  sendChat(text) {
    const clean = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 140);
    if (!clean || !this.enabled || !this._ws || this._ws.readyState !== WebSocket.OPEN) return false;
    try {
      this._ws.send(JSON.stringify({ type: 'chat', text: clean }));
      return true;
    } catch {
      return false;
    }
  }

  isConnected() {
    return Boolean(this.enabled && this._ws && this._ws.readyState === WebSocket.OPEN);
  }

  sendWave(targetId = '') {
    if (!this.enabled || !this._ws || this._ws.readyState !== WebSocket.OPEN) return false;
    try {
      this._ws.send(JSON.stringify({ type: 'wave', targetId: targetId || '' }));
      return true;
    } catch {
      return false;
    }
  }

  sendEmote(emoteId) {
    if (!this.enabled || !this._ws || this._ws.readyState !== WebSocket.OPEN) return false;
    try {
      this._ws.send(JSON.stringify({ type: 'emote', emoteId: String(emoteId || 'wave') }));
      return true;
    } catch {
      return false;
    }
  }

  sendCelebrate(kind = 'win', label = '') {
    if (!this.enabled || !this._ws || this._ws.readyState !== WebSocket.OPEN) return false;
    try {
      this._ws.send(JSON.stringify({ type: 'celebrate', kind, label: String(label || '').slice(0, 80) }));
      return true;
    } catch {
      return false;
    }
  }

  /** Giro al gruppo pagato in Sala VIP: arriva a tutti quelli in stanza. */
  sendGroupRound() {
    if (!this.enabled || !this._ws || this._ws.readyState !== WebSocket.OPEN) return false;
    try {
      this._ws.send(JSON.stringify({ type: 'group_round' }));
      return true;
    } catch {
      return false;
    }
  }

  sendToastRound(targetId = '', targetName = '') {
    if (!this.enabled || !this._ws || this._ws.readyState !== WebSocket.OPEN) return false;
    try {
      this._ws.send(JSON.stringify({ type: 'toast_round', targetId, targetName }));
      return true;
    } catch {
      return false;
    }
  }

  _startPingLoop() {
    this._stopPingLoop();
    this._pingTimer = setInterval(() => {
      if (this._ws && this._ws.readyState === WebSocket.OPEN) {
        if (this._lastInboundAt && Date.now() - this._lastInboundAt > 65000) {
          // Connessione zombie senza risposte dal server: forza riconnessione pulita
          this._disconnect(true);
          if (this.enabled && !this._disposed) this._scheduleReconnect();
          return;
        }
        try {
          this._ws.send('{"type":"ping"}');
        } catch {
          // ignora
        }
      }
    }, 20000);
  }

  _stopPingLoop() {
    if (this._pingTimer) {
      clearInterval(this._pingTimer);
      this._pingTimer = null;
    }
  }

  _scheduleReconnect() {
    this._clearTimers();
    const wait = this._backoffMs;
    this._backoffMs = Math.min(15000, Math.round(this._backoffMs * 1.7));
    this._reconnectTimer = setTimeout(() => {
      this._reconnectTimer = null;
      this.connect();
    }, wait);
  }

  _clearTimers() {
    if (this._reconnectTimer) {
      clearTimeout(this._reconnectTimer);
      this._reconnectTimer = null;
    }
    this._stopPingLoop();
  }

  _disconnect(clearPlayers) {
    this._clearTimers();
    if (this._ws) {
      const old = this._ws;
      this._ws = null;
      try {
        old.close(1000, 'Client disconnect');
      } catch {
        // ignora
      }
    }
    const wasConnected = this.connected;
    this.connected = false;
    if (clearPlayers && this.remotePlayers.size > 0) {
      this.remotePlayers.clear();
      this._emit('playersChange', { players: this.remotePlayers, count: 0 });
    }
    if (wasConnected) {
      this._emit('connectionChange', { connected: false, count: 0 });
    }
  }

  dispose() {
    this._disposed = true;
    this.enabled = false;
    if (typeof window !== 'undefined') {
      window.removeEventListener('pagehide', this._onUnload);
      window.removeEventListener('beforeunload', this._onUnload);
    }
    this._disconnect(true);
    this._listeners.clear();
  }
}
