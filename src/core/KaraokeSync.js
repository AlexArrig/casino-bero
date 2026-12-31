// 🎤 Karaoke di gruppo (v5.115.0).
// Chi apre la stanza (host) manda al server della casa quale brano suona, da che secondo e se è in pausa.
// Chi si unisce suona lo stesso MP3 sul suo dispositivo, allo stesso punto: niente audio in rete.
// La TV del Karaoke legge il lettore di ognuno, quindi il testo va da solo con la musica.
import { getRadioStationById, getRadioTracks } from '../game/RadioCatalog.js';

const HEARTBEAT_MS = 4000; // l'host ripete lo stato anche se non cambia niente
const LOOP_MS = 500;
const JUMP_SEC = 1.2; // l'host ha saltato avanti o indietro: lo dice subito
const SEEK_SEC = 0.35; // ascoltatore troppo lontano: salto
const NUDGE_SEC = 0.05; // sotto questo scarto non si tocca niente
const MAX_RATE_SHIFT = 0.06; // accelera o rallenta al massimo del 6%
const CLOCK_SAMPLES = 8;
const CLOCK_RESYNC_MS = 30000;

export class KaraokeSync {
  /**
   * @param {import('./LobbyClient.js').LobbyClient} lobby
   * @param {import('./SoundManager.js').SoundManager} sound
   * @param {{ notify?: (text: string, kind?: string) => void, canUse?: () => boolean }} opts
   */
  constructor(lobby, sound, opts = {}) {
    this.lobby = lobby;
    this.sound = sound;
    this.notify = opts.notify || (() => {});
    this.canUse = opts.canUse || (() => true);
    this.rooms = [];
    this.mode = 'off'; // 'off' | 'host' | 'guest'
    this.hostId = null;
    this._listeners = new Set();
    this._samples = [];
    this._offset = 0;
    this._clockOk = false;
    this._lastClockAt = 0;
    this._lastSent = null; // { pos, at, track, paused, sig }
    this._sendTimer = null;
    this._knownHosts = new Set();
    this._loop = setInterval(() => this._tick(), LOOP_MS);

    sound.onUserRadioAction = () => {
      if (this.mode === 'guest') this.leave('Hai cambiato canzone: sei uscito dal karaoke.');
    };
    sound.onRadioChange(() => {
      if (this.mode === 'host') this._scheduleHostSend();
    });
    lobby.on('karaoke', ({ rooms, welcome }) => this._onRooms(rooms, welcome));
    lobby.on('ktime', ({ c, t }) => this._onClock(c, t));
    lobby.on('connectionChange', ({ connected }) => {
      if (connected) this._syncClock(4);
      else if (!lobby.enabled) this._reset('');
      this._emit();
    });
  }

  onChange(cb) {
    this._listeners.add(cb);
    return () => this._listeners.delete(cb);
  }

  _emit() {
    for (const cb of this._listeners) {
      try {
        cb();
      } catch {
        // ignora
      }
    }
  }

  isOnline() {
    return this.lobby.isConnected();
  }

  getSelfId() {
    return this.lobby.selfId;
  }

  /** Stanza in cui sei (la tua se la ospiti). */
  getMyRoom() {
    if (this.mode === 'host') return this.rooms.find((r) => r.hostId === this.lobby.selfId) || null;
    if (this.mode === 'guest') return this.rooms.find((r) => r.hostId === this.hostId) || null;
    return null;
  }

  getOtherRooms() {
    return this.rooms.filter((r) => r.hostId !== this.lobby.selfId);
  }

  // ---------- orologio del server ----------

  serverNow() {
    return Date.now() + this._offset;
  }

  _syncClock(n = 1) {
    for (let i = 0; i < n; i += 1) {
      setTimeout(() => this.lobby.sendKaraoke({ type: 'ktime', c: Date.now() }), i * 220);
    }
    this._lastClockAt = Date.now();
  }

  _onClock(c, t) {
    const now = Date.now();
    const rtt = now - c;
    if (!c || !t || rtt < 0 || rtt > 10000) return;
    this._samples.push({ rtt, offset: t - (c + rtt / 2) });
    if (this._samples.length > CLOCK_SAMPLES) this._samples.shift();
    // il campione col viaggio più corto è il più preciso
    const best = this._samples.reduce((a, b) => (b.rtt < a.rtt ? b : a));
    this._offset = best.offset;
    this._clockOk = true;
  }

  // ---------- host ----------

  /** Apre la stanza con la canzone in corso (o la prima della Soundtrack). */
  startHosting() {
    if (!this.canUse()) return { ok: false, error: 'Compra prima la Radio del Berò.' };
    if (!this.isOnline()) return { ok: false, error: 'Per il karaoke di gruppo serve la Casa online.' };
    if (this.mode === 'guest') this.leave('');
    const st = getRadioStationById(this.sound.getRadioInfo().effectiveStationId);
    if (st?.type !== 'track') {
      const first = getRadioTracks().find((t) => !this.sound.isRadioTrackBlocked(t.id)) || getRadioTracks()[0];
      if (first) this.sound.selectRadioStation(first.id);
    } else if (this.sound.getRadioInfo().status !== 'playing') {
      this.sound.selectRadioStation(st.id);
    }
    this.mode = 'host';
    this.hostId = null;
    this._syncClock(3);
    this._lastSent = null;
    setTimeout(() => this._hostSend(true), 700); // dopo l'orologio
    this._hostSend(true);
    this._emit();
    return { ok: true };
  }

  stopHosting() {
    if (this.mode !== 'host') return;
    this.lobby.sendKaraoke({ type: 'karaoke_stop' });
    this.mode = 'off';
    this._lastSent = null;
    this._emit();
  }

  _hostState() {
    const info = this.sound.getRadioInfo();
    const st = getRadioStationById(info.effectiveStationId);
    if (st?.type !== 'track') return { track: '', src: '', name: st?.name || '', icon: st?.icon || '📡', pos: 0, paused: true };
    const src = this.sound._resolveStationSrc(st);
    const sync = this.sound.getSyncAudio();
    const loaded = sync && sync.src === src;
    const playing = loaded && info.status === 'playing' && info.musicEnabled && !info.muted && !sync.audio.paused;
    const pos = loaded && Number.isFinite(sync.audio.currentTime) ? sync.audio.currentTime : 0;
    return { track: st.id, src, name: st.name, icon: st.icon, pos, paused: !playing };
  }

  _scheduleHostSend() {
    if (this._sendTimer) return;
    this._sendTimer = setTimeout(() => {
      this._sendTimer = null;
      this._hostSend(false);
    }, 250);
  }

  _hostSend(force) {
    if (this.mode !== 'host') return;
    const s = this._hostState();
    const sig = `${s.track}|${s.src}|${s.paused}`;
    const now = this.serverNow();
    const last = this._lastSent;
    if (!force && last && last.sig === sig) {
      const expected = last.paused ? last.pos : last.pos + (now - last.at) / 1000;
      const jumped = Math.abs(expected - s.pos) > JUMP_SEC;
      if (!jumped && now - last.at < HEARTBEAT_MS) return;
    }
    const ok = this.lobby.sendKaraoke({ type: 'karaoke_host', ...s, at: Math.round(now) });
    if (ok) this._lastSent = { ...s, at: now, sig };
  }

  // ---------- ascoltatore ----------

  join(hostId) {
    if (!this.canUse()) return { ok: false, error: 'Compra prima la Radio del Berò.' };
    const room = this.rooms.find((r) => r.hostId === hostId);
    if (!room || hostId === this.lobby.selfId) return { ok: false, error: 'Questa stanza non c’è più.' };
    if (this.mode === 'host') this.stopHosting();
    this.mode = 'guest';
    this.hostId = hostId;
    this.lobby.sendKaraoke({ type: 'karaoke_join', hostId });
    this.sound.setKaraokeLock(true);
    if (!this._clockOk) this._syncClock(4);
    this._applyRoom(room, true); // dal clic: il browser lascia partire l'audio
    this._emit();
    return { ok: true };
  }

  leave(message = '') {
    if (this.mode !== 'guest') return;
    this.lobby.sendKaraoke({ type: 'karaoke_leave' });
    this._reset(message);
  }

  _reset(message) {
    if (this.mode === 'guest') this.sound.setKaraokeLock(false);
    this.mode = 'off';
    this.hostId = null;
    this._lastSent = null;
    if (message) this.notify(message, 'info');
    this._emit();
  }

  _roomTime(room) {
    const elapsed = room.paused ? 0 : (this.serverNow() - room.at) / 1000;
    return room.pos + Math.max(0, elapsed);
  }

  _applyRoom(room, fromClick = false) {
    if (!room.track || !room.src) {
      this.sound.karaokeGroupLabel = `🎤 Karaoke di ${room.hostName}: in attesa di una canzone`;
      this.sound.setSyncPaused(true);
      return;
    }
    this.sound.karaokeGroupLabel = `🎤 Karaoke di ${room.hostName}`;
    const sync = this.sound.getSyncAudio();
    const info = this.sound.getRadioInfo();
    const sameTrack = info.effectiveStationId === room.track && (sync?.src === room.src || this.sound._radioLoadingSrc === room.src);
    if (!sameTrack) {
      this.sound.playSyncedTrack(room.track, room.src, this._roomTime(room));
      if (room.paused) this.sound.setSyncPaused(true);
      return;
    }
    if (fromClick && info.status !== 'playing' && !room.paused) this.sound.playSyncedTrack(room.track, room.src, this._roomTime(room));
    this._correct(room);
  }

  _correct(room) {
    const sync = this.sound.getSyncAudio();
    if (!sync || !sync.ready || sync.src !== room.src) return;
    const { audio } = sync;
    if (room.paused) {
      this.sound.setSyncPaused(true);
      audio.playbackRate = 1;
      if (Math.abs(audio.currentTime - room.pos) > SEEK_SEC) audio.currentTime = Math.min(room.pos, audio.duration - 0.1);
      return;
    }
    this.sound.setSyncPaused(false);
    if (audio.paused) return; // musica spenta da chi ascolta o scheda nascosta
    const target = this._roomTime(room);
    if (target >= audio.duration - 0.2) return; // fine del brano: la prossima la manda l'host
    const diff = target - audio.currentTime;
    if (Math.abs(diff) > SEEK_SEC) {
      audio.playbackRate = 1;
      audio.currentTime = Math.max(0, target + 0.04); // il salto stesso costa qualche centesimo
    } else if (Math.abs(diff) > NUDGE_SEC) {
      audio.playbackRate = 1 + Math.max(-MAX_RATE_SHIFT, Math.min(MAX_RATE_SHIFT, diff * 0.6));
    } else if (audio.playbackRate !== 1) {
      audio.playbackRate = 1;
    }
  }

  // ---------- server ----------

  _onRooms(rooms, welcome) {
    const prevIds = new Set(this.rooms.map((r) => r.hostId));
    this.rooms = (rooms || []).filter((r) => r && r.hostId);
    const self = this.lobby.selfId;

    for (const r of this.rooms) {
      if (r.hostId === self || this._knownHosts.has(r.hostId)) continue;
      this._knownHosts.add(r.hostId);
      if (!welcome && !prevIds.has(r.hostId) && this.mode === 'off' && this.canUse()) {
        this.notify(`🎤 ${r.hostName} ha aperto un Karaoke: Radio → 🎤 Karaoke per unirti!`, 'info');
      }
    }
    for (const id of [...this._knownHosts]) if (!this.rooms.some((r) => r.hostId === id)) this._knownHosts.delete(id);

    if (this.mode === 'host' && welcome) {
      // riconnesso: il server nuovo non sa più della stanza
      this._lastSent = null;
      this._hostSend(true);
    }
    if (this.mode === 'guest') {
      const room = this.rooms.find((r) => r.hostId === this.hostId);
      if (!room) {
        this._reset('🎤 Il karaoke è finito: chi aveva la stanza l’ha chiusa.');
      } else {
        if (welcome) this.lobby.sendKaraoke({ type: 'karaoke_join', hostId: this.hostId });
        this._applyRoom(room);
      }
    }
    this._emit();
  }

  _tick() {
    if (this.mode === 'off') return;
    if (Date.now() - this._lastClockAt > CLOCK_RESYNC_MS) this._syncClock(1);
    if (this.mode === 'host') {
      this._hostSend(false);
      return;
    }
    const room = this.rooms.find((r) => r.hostId === this.hostId);
    if (room) this._applyRoom(room);
  }

  /** Testo sopra la testa: chi è al karaoke. */
  activityLabel() {
    if (this.mode === 'host') return '🎤 Fa il Karaoke';
    if (this.mode === 'guest') return '🎤 Al Karaoke';
    return '';
  }
}
