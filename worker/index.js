import { DurableObject } from 'cloudflare:workers';
import { APP_VERSION } from '../src/game/ChangelogData.js';
import { RECORD_GAME_IDS } from '../src/game/RecordsCatalog.js';

const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 giorni
const MAX_BODY_BYTES = 64 * 1024;
const PBKDF2_ITERATIONS = 100000;
const ADMIN_USERNAME_LOWER = 'alexarrig';
const RECOVERY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
let recordsTableReady = false;
let ascensionColReady = false;
let endgameColsReady = false; // v5.99.0: Serra, Gran Maestro, Sfida della settimana
let recoveryTableReady = false;
let flagsTableReady = false;

function isAdminUser(user) {
  return Boolean(user?.username && user.username.toLowerCase() === ADMIN_USERNAME_LOWER);
}

function normalizeRecoveryCode(raw) {
  if (typeof raw !== 'string') return '';
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function generateRecoveryCode() {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  let chars = '';
  for (let i = 0; i < 12; i += 1) {
    chars += RECOVERY_ALPHABET[bytes[i] % RECOVERY_ALPHABET.length];
  }
  return `BERO-${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 12)}`;
}

async function ensureRecoveryTable(db) {
  if (recoveryTableReady) return;
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS recovery_codes (
        user_id TEXT PRIMARY KEY,
        code_hash TEXT NOT NULL,
        code_salt TEXT NOT NULL,
        updated_at INTEGER NOT NULL
      )`
    )
    .run();
  recoveryTableReady = true;
}

async function storeNewRecoveryCode(db, userId, now) {
  await ensureRecoveryTable(db);
  const plainCode = generateRecoveryCode();
  const normalized = normalizeRecoveryCode(plainCode);
  const codeSalt = generateRandomHex(16);
  const codeHash = await hashPassword(normalized, codeSalt);
  await db
    .prepare(
      `INSERT INTO recovery_codes (user_id, code_hash, code_salt, updated_at)
       VALUES (?1, ?2, ?3, ?4)
       ON CONFLICT(user_id) DO UPDATE SET
         code_hash = excluded.code_hash,
         code_salt = excluded.code_salt,
         updated_at = excluded.updated_at`
    )
    .bind(userId, codeHash, codeSalt, now)
    .run();
  return plainCode;
}

// Flag per utente (v5.35.0): "dev" = accesso ai contenuti in sviluppo. L'admin è sempre dev.
async function ensureFlagsTable(db) {
  if (flagsTableReady) return;
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS user_flags (
        user_id TEXT PRIMARY KEY,
        dev INTEGER NOT NULL DEFAULT 0,
        updated_at INTEGER NOT NULL
      )`
    )
    .run();
  flagsTableReady = true;
}

async function getUserFlags(db, user) {
  if (!user) return { isAdmin: false, dev: false };
  await ensureFlagsTable(db);
  const row = await db.prepare('SELECT dev FROM user_flags WHERE user_id = ?1').bind(user.id).first();
  const isAdmin = isAdminUser(user);
  return { isAdmin, dev: isAdmin || Boolean(row?.dev) };
}

async function ensureAscensionColumn(db) {
  if (ascensionColReady) return;
  try {
    await db
      .prepare('ALTER TABLE leaderboard ADD COLUMN ascension_level INTEGER NOT NULL DEFAULT 0')
      .run();
  } catch {
    // Colonna già presente
  }
  ascensionColReady = true;
}

async function ensureEndgameColumns(db) {
  if (endgameColsReady) return;
  const cols = [
    'ALTER TABLE leaderboard ADD COLUMN capo_mandate INTEGER NOT NULL DEFAULT 0',
    'ALTER TABLE leaderboard ADD COLUMN capo_season INTEGER NOT NULL DEFAULT 0',
    'ALTER TABLE leaderboard ADD COLUMN gm_tiers INTEGER NOT NULL DEFAULT 0',
    'ALTER TABLE weekly_seed_scores ADD COLUMN challenge_done INTEGER NOT NULL DEFAULT 0',
    // v6.13.0: classifica dei sogni (risvegli e giro più corto fino alla Luna)
    'ALTER TABLE leaderboard ADD COLUMN dream_count INTEGER NOT NULL DEFAULT 0',
    'ALTER TABLE leaderboard ADD COLUMN dream_best INTEGER NOT NULL DEFAULT 0',
  ];
  for (const sql of cols) {
    try {
      await db.prepare(sql).run();
    } catch {
      // Colonna già presente
    }
  }
  endgameColsReady = true;
}

async function ensureGameRecordsTable(db) {
  if (recordsTableReady) return;
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS game_records (
        game_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        username TEXT NOT NULL,
        score REAL NOT NULL,
        detail TEXT NOT NULL DEFAULT '',
        updated_at INTEGER NOT NULL,
        PRIMARY KEY (game_id, user_id)
      )`
    )
    .run();
  recordsTableReady = true;
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex) {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

function constantTimeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function hashPassword(password, saltHex) {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: hexToBytes(saltHex),
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return bytesToHex(new Uint8Array(derivedBits));
}

function generateRandomHex(numBytes = 24) {
  const bytes = new Uint8Array(numBytes);
  crypto.getRandomValues(bytes);
  return bytesToHex(bytes);
}

async function readBoundedJson(request) {
  const contentLength = Number.parseInt(request.headers.get('content-length') || '0', 10);
  if (contentLength > MAX_BODY_BYTES) {
    return { error: 'Payload troppo grande', status: 413 };
  }
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) {
    return { error: 'Payload troppo grande', status: 413 };
  }
  try {
    return { data: JSON.parse(text || '{}') };
  } catch {
    return { error: 'JSON non valido', status: 400 };
  }
}

function validateUsername(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (trimmed.length < 3 || trimmed.length > 20) return null;
  if (!/^[a-zA-Z0-9._-]+$/.test(trimmed)) return null;
  return trimmed;
}

function validatePassword(raw) {
  if (typeof raw !== 'string') return null;
  if (raw.length < 4 || raw.length > 64) return null;
  return raw;
}

async function upsertLeaderboardRow(db, userId, username, save, now) {
  if (!save || typeof save !== 'object') return;
  const money = Math.max(0, Math.round(Number(save.money) || 0));
  const daysOff = Math.max(0, Math.round(Number(save.totalDaysOff) || 0));
  const giaguaroCount = Math.max(0, Math.round(Number(save.giaguaroCount) || 0));
  const hasJeep = save.jeep?.owned ? 1 : 0;
  const dayNumber = Math.max(1, Math.round(Number(save.dayNumber) || 1));
  const achievementsCount = Array.isArray(save.achievements) ? save.achievements.length : 0;
  const vipTitle =
    typeof save.activeVipTitleLabel === 'string'
      ? save.activeVipTitleLabel.trim().slice(0, 40)
      : '';
  const prestigeStars = Math.max(0, Math.round(Number(save.prestigeStars) || 0));
  const ascensionLevel = Math.max(0, Math.round(Number(save.ascensionLevel) || 0));
  await ensureAscensionColumn(db);
  await ensureEndgameColumns(db);
  // v5.99.0: Capo della Serra (Mandato e Stagione; 6 = Stagione d'Oro chiusa) e premi Gran Maestro.
  const isCapo = Boolean(save.maffucci?.isCapo);
  const capoMandate = isCapo ? Math.max(1, Math.min(99, Math.round(Number(save.capo?.mandate) || 1))) : 0;
  const capoSeason = isCapo ? (save.capo?.mandateDone ? 6 : Math.max(1, Math.min(5, Math.round(Number(save.capo?.season) || 1)))) : 0;
  const gmTiers = Object.values(save.grandMaster && typeof save.grandMaster === 'object' ? save.grandMaster : {})
    .reduce((s, v) => s + Math.max(0, Math.min(4, Math.round(Number(v) || 0))), 0);
  // v6.13.0: sogni (Il Risveglio): risvegli e meno giorni di un giro finito sulla Luna (0 = nessuno).
  const dreamCount = Math.max(0, Math.min(9999, Math.round(Number(save.dream?.count) || 0)));
  const dreamDays = (Array.isArray(save.dream?.hall) ? save.dream.hall : []).map((h) => Math.round(Number(h?.days) || 0)).filter((d) => d > 0 && d < 100000);
  const dreamBest = dreamDays.length ? Math.min(...dreamDays) : 0;

  await db
    .prepare(
      `INSERT INTO leaderboard (user_id, username, money, days_off, giaguaro_count, has_jeep, day_number, achievements_count, vip_title, prestige_stars, ascension_level, capo_mandate, capo_season, gm_tiers, dream_count, dream_best, updated_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?13, ?14, ?15, ?16, ?17, ?12)
       ON CONFLICT(user_id) DO UPDATE SET
         username = excluded.username,
         money = excluded.money,
         days_off = excluded.days_off,
         giaguaro_count = excluded.giaguaro_count,
         has_jeep = excluded.has_jeep,
         day_number = excluded.day_number,
         achievements_count = excluded.achievements_count,
         vip_title = excluded.vip_title,
         prestige_stars = excluded.prestige_stars,
         ascension_level = excluded.ascension_level,
         capo_mandate = excluded.capo_mandate,
         capo_season = excluded.capo_season,
         gm_tiers = excluded.gm_tiers,
         dream_count = excluded.dream_count,
         dream_best = excluded.dream_best,
         updated_at = excluded.updated_at`
    )
    .bind(
      userId,
      username,
      money,
      daysOff,
      giaguaroCount,
      hasJeep,
      dayNumber,
      achievementsCount,
      vipTitle,
      prestigeStars,
      ascensionLevel,
      now,
      capoMandate,
      capoSeason,
      gmTiers,
      dreamCount,
      dreamBest
    )
    .run();

  if (typeof save.isoWeekId === 'string' && /^\d{4}-W\d{2}$/.test(save.isoWeekId)) {
    const weekProfit = Math.max(0, Math.round(Number(save.isoWeekProfit) || 0));
    const sameSeed = save.isSameSeedMode ? 1 : 0;
    const challengeDone = save.daily?.week?.id === save.isoWeekId && save.daily?.week?.done ? 1 : 0;
    await db
      .prepare(
        `INSERT INTO weekly_seed_scores (week_id, user_id, username, profit, same_seed, prestige_stars, day_number, challenge_done, updated_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?9, ?8)
         ON CONFLICT(week_id, user_id) DO UPDATE SET
           username = excluded.username,
           profit = MAX(weekly_seed_scores.profit, excluded.profit),
           same_seed = MAX(weekly_seed_scores.same_seed, excluded.same_seed),
           challenge_done = MAX(weekly_seed_scores.challenge_done, excluded.challenge_done),
           prestige_stars = excluded.prestige_stars,
           day_number = excluded.day_number,
           updated_at = excluded.updated_at`
      )
      .bind(save.isoWeekId, userId, username, weekProfit, sameSeed, prestigeStars, dayNumber, now, challengeDone)
      .run();
  }
}

async function getAuthenticatedUserByToken(rawToken, db) {
  const token = typeof rawToken === 'string' ? rawToken.trim() : '';
  if (!token || token.length > 128) return null;

  const now = Date.now();
  const row = await db
    .prepare(
      `SELECT u.id, u.username, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = ?1`
    )
    .bind(token)
    .first();

  if (!row) return null;
  if (row.expires_at < now) {
    await db.prepare('DELETE FROM sessions WHERE token = ?1').bind(token).run();
    return null;
  }

  return { id: row.id, username: row.username, token };
}

async function getAuthenticatedUser(request, db) {
  const auth = request.headers.get('authorization') || '';
  if (!auth.startsWith('Bearer ')) return null;
  return getAuthenticatedUserByToken(auth.slice(7), db);
}

function clampNum(val, min, max, fallback = 0) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function sanitizeShortText(val, maxLen = 32) {
  if (typeof val !== 'string') return '';
  return val.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen);
}

function sanitizeAvatar(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const cleanId = (v, fallback) => {
    if (typeof v !== 'string') return fallback;
    const cleaned = v.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 20);
    return cleaned || fallback;
  };
  return {
    s: cleanId(src.s, 'auto'),
    h: cleanId(src.h, 'none'),
    g: cleanId(src.g, 'none'),
    a: cleanId(src.a, 'none'),
    p: cleanId(src.p, 'none'),
    hr: cleanId(src.hr, 'auto'),
  };
}

// Chat della stanza hub: messaggi corti, limiti anti-spam e storico breve.
const CHAT_MAX_LEN = 140;
const CHAT_HISTORY = 30;
const CHAT_HISTORY_TTL_MS = 6 * 60 * 60 * 1000; // al rientro si vedono solo i messaggi delle ultime 6 ore
const CHAT_MIN_GAP_MS = 1200;
// Galleria dei Ritratti (v5.49.0): l'ultimo stato di chi esce, per la Sala del Trono.
const BANK_HAND_GAP_MS = 3000;
const COURT_VISIT_GAP_MS = 30000; // v5.99.0: visita alla Corte del Re
// v5.115.0: Karaoke di gruppo. Chi apre la stanza manda brano e secondo, gli altri suonano lo stesso MP3.
const KARAOKE_HOST_GAP_MS = 150;
const KARAOKE_JOIN_GAP_MS = 300;
const KARAOKE_TIME_GAP_MS = 150;

function sanitizeKaraokeRoom(data, now) {
  const track = String(data.track || '').replace(/[^a-z0-9_-]/gi, '').slice(0, 40);
  const src = String(data.src || '');
  const okSrc = /^\.?\/audio\/[a-z0-9_.\-/]{1,110}(\?v=\d{1,4})?$/i.test(src) && !src.includes('..');
  const at = Number(data.at);
  return {
    track,
    src: okSrc ? src : '',
    name: sanitizeShortText(data.name || '', 40),
    icon: sanitizeShortText(data.icon || '', 4),
    pos: Math.round(clampNum(data.pos, 0, 7200, 0) * 1000) / 1000,
    // il tempo del server stimato da chi suona (più preciso dell'arrivo del messaggio), se plausibile
    at: Number.isFinite(at) && Math.abs(at - now) < 5000 ? Math.round(at) : now,
    paused: Boolean(data.paused) || !track || !okSrc,
  };
}
const CHAT_BURST = { count: 5, windowMs: 15000 };
// Insulti razziali e discriminatori: coperti con asterischi.
const CHAT_BLOCKLIST = ['negro', 'negri', 'frocio', 'froci', 'ricchione', 'nigger', 'nigga', 'faggot', 'zingaro di merda', 'terrone di merda'];

function sanitizeChatText(val) {
  if (typeof val !== 'string') return '';
  let text = val
    .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, CHAT_MAX_LEN);
  for (const word of CHAT_BLOCKLIST) {
    // Solo parole intere: "Negroni" resta "Negroni".
    const re = new RegExp(`\\b${word.replace(/ /g, '\\s+')}\\b`, 'gi');
    text = text.replace(re, (m) => '*'.repeat(m.length));
  }
  return text;
}

export class LobbyRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
  }

  _getAttachment(ws) {
    try {
      return ws.deserializeAttachment() || null;
    } catch {
      return null;
    }
  }

  _setAttachment(ws, data) {
    try {
      ws.serializeAttachment(data);
    } catch {
      // ignora
    }
  }

  _publicPlayer(att) {
    if (!att) return null;
    return {
      id: att.id,
      username: att.username,
      guest: Boolean(att.guest),
      x: att.x,
      y: att.y,
      z: att.z,
      yaw: att.yaw,
      moving: Boolean(att.moving),
      sprinting: Boolean(att.sprinting),
      grounded: att.grounded !== false,
      activity: att.activity || '',
      prestige: att.prestige || 0,
      ascension: att.ascension || 0,
      vipTitle: att.vipTitle || '',
      dayNumber: att.dayNumber || 1,
      money: att.money || 0,
      playtimeSeconds: att.playtimeSeconds || 0,
      hasJeep: Boolean(att.hasJeep),
      achievementsCount: att.achievementsCount || 0,
      avatar: att.avatar || sanitizeAvatar(null),
      isCapo: Boolean(att.isCapo),
      court: Boolean(att.isCapo && att.court),
      hover: Boolean(att.hover),
    };
  }

  _karaokeRooms(excludeWs = null) {
    const socks = this.ctx.getWebSockets().filter((s) => s !== excludeWs);
    const atts = socks.map((s) => this._getAttachment(s)).filter(Boolean);
    const rooms = [];
    for (const a of atts) {
      if (!a.karaoke) continue;
      const listeners = atts.filter((g) => g.karaokeIn === a.id && g.id !== a.id).map((g) => g.username);
      rooms.push({ hostId: a.id, hostName: a.username, guest: Boolean(a.guest), ...a.karaoke, listeners: listeners.slice(0, 20) });
    }
    return rooms;
  }

  _broadcastKaraoke(excludeWs = null) {
    this._broadcast({ type: 'karaoke', rooms: this._karaokeRooms(excludeWs), t: Date.now() }, excludeWs);
  }

  _handleKaraoke(ws, att, data) {
    const now = Date.now();
    if (data.type === 'ktime') {
      if (now - (att.lastKtime || 0) < KARAOKE_TIME_GAP_MS) return true;
      att.lastKtime = now;
      this._setAttachment(ws, att);
      try {
        ws.send(JSON.stringify({ type: 'ktime', c: Number(data.c) || 0, t: now }));
      } catch {
        // ignora
      }
      return true;
    }
    if (data.type === 'karaoke_host') {
      if (now - (att.lastKaraokeHost || 0) < KARAOKE_HOST_GAP_MS) return true;
      att.lastKaraokeHost = now;
      att.karaoke = sanitizeKaraokeRoom(data, now);
      att.karaokeIn = null;
      this._setAttachment(ws, att);
      this._broadcastKaraoke();
      return true;
    }
    if (data.type === 'karaoke_stop' || data.type === 'karaoke_join' || data.type === 'karaoke_leave') {
      if (now - (att.lastKaraokeJoin || 0) < KARAOKE_JOIN_GAP_MS) return true;
      att.lastKaraokeJoin = now;
      if (data.type === 'karaoke_stop') {
        att.karaoke = null;
      } else if (data.type === 'karaoke_leave') {
        att.karaokeIn = null;
      } else {
        const hostId = sanitizeShortText(data.hostId || '', 64);
        const host = this.ctx.getWebSockets().map((s) => this._getAttachment(s)).find((h) => h?.id === hostId && h.karaoke);
        if (!host || hostId === att.id) return true;
        att.karaoke = null;
        att.karaokeIn = hostId;
      }
      this._setAttachment(ws, att);
      this._broadcastKaraoke();
      return true;
    }
    return false;
  }

  async _chatHistory() {
    try {
      const list = (await this.ctx.storage.get('chat')) || [];
      const since = Date.now() - CHAT_HISTORY_TTL_MS;
      return Array.isArray(list) ? list.filter((m) => m && m.ts >= since) : [];
    } catch {
      return [];
    }
  }

  async _handleChat(ws, att, data) {
    const text = sanitizeChatText(data.text);
    if (!text) return;
    const now = Date.now();
    const times = (Array.isArray(att.chatTimes) ? att.chatTimes : []).filter((t) => now - t < CHAT_BURST.windowMs);
    const last = times[times.length - 1] || 0;
    if (now - last < CHAT_MIN_GAP_MS || times.length >= CHAT_BURST.count) {
      try {
        ws.send(JSON.stringify({ type: 'chat_error', reason: 'slow' }));
      } catch {
        // ignora
      }
      return;
    }
    times.push(now);
    att.chatTimes = times;
    this._setAttachment(ws, att);
    const msg = {
      id: `${now.toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      fromId: att.id,
      name: att.username,
      guest: Boolean(att.guest),
      text,
      ts: now,
    };
    // Anche il mittente riceve il messaggio: così vede il testo come lo vedono gli altri.
    this._broadcast({ type: 'chat', msg });
    try {
      const history = await this._chatHistory();
      history.push(msg);
      await this.ctx.storage.put('chat', history.slice(-CHAT_HISTORY));
    } catch {
      // lo storico è un di più: la chat dal vivo funziona comunque
    }
  }

  _broadcast(payload, excludeWs = null) {
    const raw = JSON.stringify(payload);
    for (const sock of this.ctx.getWebSockets()) {
      if (sock === excludeWs) continue;
      try {
        sock.send(raw);
      } catch {
        try {
          sock.close(1011, 'Send failed');
        } catch {
          // ignora
        }
      }
    }
  }

  _pruneStaleSockets(excludeWs = null) {
    const now = Date.now();
    const STALE_MS = 75_000;
    for (const sock of this.ctx.getWebSockets()) {
      if (sock === excludeWs) continue;
      const att = this._getAttachment(sock);
      if (!att) continue;
      if (att.lastSeen && now - att.lastSeen > STALE_MS) {
        try {
          sock.close(1000, 'Heartbeat timeout');
        } catch {
          // ignora
        }
        if (att.id) {
          this._broadcast({ type: 'leave', id: att.id }, sock);
          if (att.karaoke || att.karaokeIn) this._broadcastKaraoke(sock);
        }
      }
    }
  }

  async fetch(request) {
    const url = new URL(request.url);
    this._pruneStaleSockets();

    if (url.pathname === '/status') {
      const list = [];
      for (const sock of this.ctx.getWebSockets()) {
        const att = this._getAttachment(sock);
        if (att) list.push(this._publicPlayer(att));
      }
      return jsonResponse({ ok: true, count: list.length, players: list });
    }

    if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
      return new Response('Expected WebSocket upgrade', { status: 426 });
    }

    const activeSockets = this.ctx.getWebSockets();
    if (activeSockets.length >= 64) {
      return new Response('Lobby piena', { status: 503 });
    }

    const playerId = sanitizeShortText(request.headers.get('X-Lobby-Player-Id') || crypto.randomUUID(), 64);
    const username = sanitizeShortText(request.headers.get('X-Lobby-Username') || 'Ospite', 24) || 'Ospite';
    const isGuest = request.headers.get('X-Lobby-Guest') === '1';

    // Se lo stesso utente autenticato apre una seconda scheda, sostituisci la vecchia connessione
    for (const sock of activeSockets) {
      const existing = this._getAttachment(sock);
      if (existing && existing.id === playerId) {
        try {
          sock.close(1000, 'Replaced by new session');
        } catch {
          // ignora
        }
        this._broadcast({ type: 'leave', id: playerId }, sock);
        if (existing.karaoke || existing.karaokeIn) this._broadcastKaraoke(sock);
      }
    }

    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);

    const initialState = {
      id: playerId,
      username,
      guest: isGuest,
      x: -0.3,
      y: 0,
      z: 12.2,
      yaw: -0.18,
      moving: false,
      sprinting: false,
      grounded: true,
      activity: '',
      prestige: 0,
      ascension: 0,
      vipTitle: '',
      dayNumber: 1,
      money: 0,
      playtimeSeconds: 0,
      hasJeep: false,
      achievementsCount: 0,
      avatar: sanitizeAvatar(null),
      isCapo: false,
      court: false,
      lastSeen: Date.now(),
    };

    this.ctx.acceptWebSocket(server);
    this._setAttachment(server, initialState);

    const existingPlayers = [];
    for (const sock of this.ctx.getWebSockets()) {
      if (sock === server) continue;
      const att = this._getAttachment(sock);
      if (att && att.id !== playerId) {
        existingPlayers.push(this._publicPlayer(att));
      }
    }

    try {
      server.send(
        JSON.stringify({
          type: 'welcome',
          selfId: playerId,
          username,
          players: existingPlayers,
          chat: await this._chatHistory(),
          karaoke: this._karaokeRooms(),
          t: Date.now(),
        })
      );
    } catch {
      // ignora
    }

    this._broadcast({ type: 'join', player: this._publicPlayer(initialState) }, server);

    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, message) {
    if (typeof message !== 'string' || message.length > 1024) return;
    let data;
    try {
      data = JSON.parse(message);
    } catch {
      return;
    }
    if (!data || typeof data !== 'object') return;

    const att = this._getAttachment(ws);
    if (!att) return;

    if (data.type === 'ping') {
      att.lastSeen = Date.now();
      this._setAttachment(ws, att);
      this._pruneStaleSockets(ws);
      try {
        ws.send(JSON.stringify({ type: 'pong', t: Date.now() }));
      } catch {
        // ignora
      }
      return;
    }

    if (data.type === 'chat') {
      await this._handleChat(ws, att, data);
      return;
    }

    if (this._handleKaraoke(ws, att, data)) return;

    if (data.type === 'wave') {
      const targetId = sanitizeShortText(data.targetId || '', 64);
      this._broadcast(
        {
          type: 'wave',
          fromId: att.id,
          fromName: att.username,
          targetId,
        },
        ws
      );
      return;
    }

    if (data.type === 'emote') {
      const emoteId = sanitizeShortText(data.emoteId || '', 20).replace(/[^a-z0-9_-]/gi, '');
      if (!emoteId) return;
      this._broadcast(
        {
          type: 'emote',
          fromId: att.id,
          fromName: att.username,
          emoteId,
        },
        ws
      );
      return;
    }

    if (data.type === 'celebrate') {
      const kind = sanitizeShortText(data.kind || 'win', 20).replace(/[^a-z0-9_-]/gi, '') || 'win';
      const label = sanitizeShortText(data.label || '', 80);
      this._broadcast(
        {
          type: 'celebrate',
          fromId: att.id,
          fromName: att.username,
          kind,
          label,
        },
        ws
      );
      return;
    }

    if (data.type === 'group_round') {
      // Giro al gruppo dalla Sala VIP: a chi è in Casa vincite dei piatti ×2 fino a quando dorme.
      const now = Date.now();
      if (now - (att.lastGroupRound || 0) < 20000) return;
      att.lastGroupRound = now;
      this._setAttachment(ws, att);
      this._broadcast({ type: 'group_round', fromId: att.id, fromName: att.username }, ws);
      return;
    }

    if (data.type === 'toast_round') {
      const targetId = sanitizeShortText(data.targetId || '', 64);
      const targetName = sanitizeShortText(data.targetName || 'Amico', 24);
      this._broadcast(
        {
          type: 'toast_round',
          fromId: att.id,
          fromName: att.username,
          targetId,
          targetName,
        },
        ws
      );
      return;
    }

    if (data.type === 'court_visit') {
      // v5.99.0: un ospite è entrato nella Corte del Re: lo dice solo al Re (che riceve una Medaglia).
      const now = Date.now();
      if (now - (att.lastCourtVisit || 0) < COURT_VISIT_GAP_MS) return;
      att.lastCourtVisit = now;
      this._setAttachment(ws, att);
      const hostId = sanitizeShortText(data.hostId || '', 64);
      for (const sock of this.ctx.getWebSockets()) {
        const h = this._getAttachment(sock);
        if (!h || h.id !== hostId || h.id === att.id || !h.isCapo || !h.court) continue;
        try {
          sock.send(JSON.stringify({ type: 'court_visit', fromId: att.id, fromName: att.username, guest: Boolean(att.guest) }));
        } catch {
          // ignora
        }
      }
      return;
    }

    if (data.type === 'bank_hand') {
      // Ospite della Corte al Banco del Re: il risultato va solo al Re (che incassa la commissione).
      const now = Date.now();
      if (now - (att.lastBankHand || 0) < BANK_HAND_GAP_MS) return;
      att.lastBankHand = now;
      this._setAttachment(ws, att);
      const hostId = sanitizeShortText(data.hostId || '', 64);
      const text = sanitizeShortText(data.text || '', 60);
      for (const sock of this.ctx.getWebSockets()) {
        const h = this._getAttachment(sock);
        if (!h || h.id !== hostId || h.id === att.id || !h.isCapo || !h.court) continue;
        try {
          sock.send(JSON.stringify({ type: 'bank_hand', fromId: att.id, fromName: att.username, guest: Boolean(att.guest), text }));
        } catch {
          // ignora
        }
      }
      return;
    }

    if (data.type === 'state') {
      const next = {
        ...att,
        x: Math.round(clampNum(data.x, -28, 23, att.x) * 100) / 100,
        y: Math.round(clampNum(data.y, 0, 5, att.y) * 100) / 100,
        z: Math.round(clampNum(data.z, -11, 16, att.z) * 100) / 100,
        yaw: Math.round(clampNum(data.yaw, -100, 100, att.yaw) * 1000) / 1000,
        moving: Boolean(data.moving),
        sprinting: Boolean(data.sprinting),
        grounded: data.grounded !== false,
        activity: sanitizeShortText(data.activity, 32),
        prestige: Math.max(0, Math.min(999, Math.round(Number(data.prestige) || 0))),
        ascension: Math.max(0, Math.min(99, Math.round(Number(data.ascension) || 0))),
        vipTitle: sanitizeShortText(data.vipTitle, 32),
        dayNumber: Math.max(1, Math.min(99999, Math.round(Number(data.dayNumber) || 1))),
        money: Math.max(0, Math.min(1000000000, Math.round(Number(data.money) || 0))),
        playtimeSeconds: Math.max(0, Math.min(100000000, Math.round(Number(data.playtimeSeconds) || 0))),
        hasJeep: Boolean(data.hasJeep),
        achievementsCount: Math.max(0, Math.min(500, Math.round(Number(data.achievementsCount) || 0))),
        avatar: data.avatar ? sanitizeAvatar(data.avatar) : att.avatar || sanitizeAvatar(null),
        isCapo: Boolean(data.isCapo),
        court: Boolean(data.isCapo && data.court),
        hover: Boolean(data.hover),
        lastSeen: Date.now(),
      };
      this._setAttachment(ws, next);
      this._broadcast({ type: 'u', player: this._publicPlayer(next) }, ws);
    }
  }

  async webSocketClose(ws) {
    const att = this._getAttachment(ws);
    try {
      ws.close();
    } catch {
      // ignora
    }
    if (att?.id) {
      this._broadcast({ type: 'leave', id: att.id }, ws);
      if (att.karaoke || att.karaokeIn) this._broadcastKaraoke(ws);
    }
  }

  async webSocketError(ws) {
    const att = this._getAttachment(ws);
    try {
      ws.close(1011, 'Socket error');
    } catch {
      // ignora
    }
    if (att?.id) {
      this._broadcast({ type: 'leave', id: att.id }, ws);
      if (att.karaoke || att.karaokeIn) this._broadcastKaraoke(ws);
    }
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const { pathname } = url;

    if (!pathname.startsWith('/api/')) {
      if (env.ASSETS) {
        return env.ASSETS.fetch(request);
      }
      return new Response('Not Found', { status: 404 });
    }

    // GET /api/version (Controllo leggero nuova versione per i player online)
    if (pathname === '/api/version' && request.method === 'GET') {
      return jsonResponse({ ok: true, version: APP_VERSION });
    }

    // Shared Hub Multiplayer (Durable Object WebSocket)
    if (pathname === '/api/lobby/ws' || pathname === '/api/lobby/online') {
      const lobbyNs = env.LOBBY || ctx?.exports?.LobbyRoom;
      if (!lobbyNs) {
        return jsonResponse({ ok: false, error: 'Lobby multiplayer non attiva' }, 503);
      }
      const roomName = (url.searchParams.get('room') || 'main')
        .replace(/[^a-zA-Z0-9_-]/g, '')
        .slice(0, 24) || 'main';
      const stub = lobbyNs.getByName(roomName);

      if (pathname === '/api/lobby/online') {
        return stub.fetch('https://lobby/status');
      }

      if (request.headers.get('Upgrade')?.toLowerCase() !== 'websocket') {
        return new Response('WebSocket Upgrade required', { status: 426 });
      }

      let playerId = '';
      let username = '';
      let isGuest = true;
      const tokenParam = url.searchParams.get('token') || '';
      if (tokenParam && env.DB) {
        try {
          const authUser = await getAuthenticatedUserByToken(tokenParam, env.DB);
          if (authUser) {
            playerId = `u_${authUser.id}`;
            username = authUser.username;
            isGuest = false;
          }
        } catch {
          // fallback ospite
        }
      }
      if (!playerId) {
        const guestCode = sanitizeShortText(url.searchParams.get('guest') || '', 12)
          .replace(/[^a-zA-Z0-9]/g, '')
          .slice(0, 6)
          .toUpperCase() || crypto.randomUUID().slice(0, 4).toUpperCase();
        playerId = `g_${guestCode}`;
        username = `Ospite-${guestCode.slice(0, 4)}`;
        isGuest = true;
      }

      const headers = new Headers(request.headers);
      headers.set('X-Lobby-Player-Id', playerId);
      headers.set('X-Lobby-Username', username);
      headers.set('X-Lobby-Guest', isGuest ? '1' : '0');

      const forwarded = new Request('https://lobby/ws', {
        method: request.method,
        headers,
      });
      return stub.fetch(forwarded);
    }

    const db = env.DB;
    if (!db) {
      return jsonResponse({ ok: false, error: 'Database non configurato' }, 500);
    }

    try {
      // POST /api/auth/register
      if (pathname === '/api/auth/register' && request.method === 'POST') {
        const parsed = await readBoundedJson(request);
        if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status);

        const username = validateUsername(parsed.data.username);
        const password = validatePassword(parsed.data.password);
        if (!username) {
          return jsonResponse(
            { ok: false, error: 'Username non valido (3-20 caratteri: lettere, numeri, . _ -)' },
            400
          );
        }
        if (!password) {
          return jsonResponse(
            { ok: false, error: 'Password/PIN troppo corta (almeno 4 caratteri)' },
            400
          );
        }

        const existing = await db
          .prepare('SELECT id FROM users WHERE LOWER(username) = LOWER(?1)')
          .bind(username)
          .first();
        if (existing) {
          return jsonResponse({ ok: false, error: 'Questo username è già registrato!' }, 409);
        }

        const userId = crypto.randomUUID();
        const salt = generateRandomHex(16);
        const passwordHash = await hashPassword(password, salt);
        const now = Date.now();

        await db
          .prepare(
            'INSERT INTO users (id, username, password_hash, salt, created_at) VALUES (?1, ?2, ?3, ?4, ?5)'
          )
          .bind(userId, username, passwordHash, salt, now)
          .run();

        const recoveryCode = await storeNewRecoveryCode(db, userId, now);

        let savedState = null;
        if (parsed.data.initialSave && typeof parsed.data.initialSave === 'object') {
          savedState = parsed.data.initialSave;
          await db
            .prepare('INSERT INTO saves (user_id, save_json, updated_at) VALUES (?1, ?2, ?3)')
            .bind(userId, JSON.stringify(savedState), now)
            .run();
          await upsertLeaderboardRow(db, userId, username, savedState, now);
        }

        const token = generateRandomHex(32);
        await db
          .prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?1, ?2, ?3)')
          .bind(token, userId, now + SESSION_TTL_MS)
          .run();

        return jsonResponse({ ok: true, token, username, save: savedState, recoveryCode }, 201);
      }

      // POST /api/auth/login
      if (pathname === '/api/auth/login' && request.method === 'POST') {
        const parsed = await readBoundedJson(request);
        if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status);

        const username = validateUsername(parsed.data.username);
        const password = validatePassword(parsed.data.password);
        if (!username || !password) {
          return jsonResponse({ ok: false, error: 'Credenziali non valide' }, 400);
        }

        const user = await db
          .prepare('SELECT id, username, password_hash, salt FROM users WHERE LOWER(username) = LOWER(?1)')
          .bind(username)
          .first();

        if (!user) {
          return jsonResponse({ ok: false, error: 'Username o password errati' }, 401);
        }

        const candidateHash = await hashPassword(password, user.salt);
        const valid = constantTimeEqual(
          hexToBytes(candidateHash),
          hexToBytes(user.password_hash)
        );
        if (!valid) {
          return jsonResponse({ ok: false, error: 'Username o password errati' }, 401);
        }

        const now = Date.now();
        const token = generateRandomHex(32);
        await db
          .prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?1, ?2, ?3)')
          .bind(token, user.id, now + SESSION_TTL_MS)
          .run();

        const saveRow = await db
          .prepare('SELECT save_json, updated_at FROM saves WHERE user_id = ?1')
          .bind(user.id)
          .first();

        let save = null;
        if (saveRow?.save_json) {
          try {
            save = JSON.parse(saveRow.save_json);
          } catch {
            save = null;
          }
        }

        return jsonResponse({
          ok: true,
          token,
          username: user.username,
          save,
          updatedAt: saveRow?.updated_at ?? null,
        });
      }

      // POST /api/auth/logout
      if (pathname === '/api/auth/logout' && request.method === 'POST') {
        const user = await getAuthenticatedUser(request, db);
        if (user) {
          await db.prepare('DELETE FROM sessions WHERE token = ?1').bind(user.token).run();
        }
        return jsonResponse({ ok: true });
      }

      // GET /api/auth/recovery-code/status
      if (pathname === '/api/auth/recovery-code/status' && request.method === 'GET') {
        const user = await getAuthenticatedUser(request, db);
        if (!user) {
          return jsonResponse({ ok: false, error: 'Sessione scaduta o non valida' }, 401);
        }
        await ensureRecoveryTable(db);
        const row = await db
          .prepare('SELECT updated_at FROM recovery_codes WHERE user_id = ?1')
          .bind(user.id)
          .first();
        return jsonResponse({
          ok: true,
          hasCode: Boolean(row),
          updatedAt: row?.updated_at ?? null,
          isAdmin: isAdminUser(user),
        });
      }

      // POST /api/auth/recovery-code/generate
      if (pathname === '/api/auth/recovery-code/generate' && request.method === 'POST') {
        const user = await getAuthenticatedUser(request, db);
        if (!user) {
          return jsonResponse({ ok: false, error: 'Sessione scaduta o non valida' }, 401);
        }
        const now = Date.now();
        const recoveryCode = await storeNewRecoveryCode(db, user.id, now);
        return jsonResponse({ ok: true, recoveryCode, updatedAt: now });
      }

      // POST /api/auth/change-password
      if (pathname === '/api/auth/change-password' && request.method === 'POST') {
        const user = await getAuthenticatedUser(request, db);
        if (!user) {
          return jsonResponse({ ok: false, error: 'Sessione scaduta o non valida' }, 401);
        }
        const parsed = await readBoundedJson(request);
        if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status);

        const currentPassword = validatePassword(parsed.data.currentPassword);
        const newPassword = validatePassword(parsed.data.newPassword);
        if (!currentPassword || !newPassword) {
          return jsonResponse(
            { ok: false, error: 'Inserisci password attuale e nuova password (min. 4 caratteri).' },
            400
          );
        }

        const userRow = await db
          .prepare('SELECT password_hash, salt FROM users WHERE id = ?1')
          .bind(user.id)
          .first();
        if (!userRow) return jsonResponse({ ok: false, error: 'Utente non trovato' }, 404);

        const candidateHash = await hashPassword(currentPassword, userRow.salt);
        if (!constantTimeEqual(hexToBytes(candidateHash), hexToBytes(userRow.password_hash))) {
          return jsonResponse({ ok: false, error: 'La password attuale non è corretta.' }, 401);
        }

        const newSalt = generateRandomHex(16);
        const newHash = await hashPassword(newPassword, newSalt);
        await db
          .prepare('UPDATE users SET password_hash = ?1, salt = ?2 WHERE id = ?3')
          .bind(newHash, newSalt, user.id)
          .run();

        return jsonResponse({ ok: true });
      }

      // POST /api/auth/rename (v5.68.0): cambia il nome dell'account, libero (serve anche per entrare)
      if (pathname === '/api/auth/rename' && request.method === 'POST') {
        const user = await getAuthenticatedUser(request, db);
        if (!user) return jsonResponse({ ok: false, error: 'Sessione scaduta o non valida' }, 401);
        if (isAdminUser(user)) {
          return jsonResponse({ ok: false, error: 'L’account admin non può cambiare nome.' }, 403);
        }
        const parsed = await readBoundedJson(request);
        if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status);
        const username = validateUsername(parsed.data.username);
        if (!username) {
          return jsonResponse({ ok: false, error: 'Nome non valido (3-20 caratteri: lettere, numeri, . _ -)' }, 400);
        }
        if (/^ospite/i.test(username)) {
          return jsonResponse({ ok: false, error: 'Questo nome è riservato agli ospiti.' }, 400);
        }
        if (username === user.username) return jsonResponse({ ok: true, username });
        const taken = await db
          .prepare('SELECT id FROM users WHERE LOWER(username) = LOWER(?1) AND id != ?2')
          .bind(username, user.id)
          .first();
        if (taken) return jsonResponse({ ok: false, error: 'Questo nome è già preso!' }, 409);
        await db.prepare('UPDATE users SET username = ?1 WHERE id = ?2').bind(username, user.id).run();
        // Classifiche, Record e Bacheca: il nome nuovo anche sulle righe già scritte.
        for (const table of ['leaderboard', 'weekly_seed_scores', 'game_records', 'wall_messages']) {
          try {
            await db.prepare(`UPDATE ${table} SET username = ?1 WHERE user_id = ?2`).bind(username, user.id).run();
          } catch {
            // tabella non ancora creata: niente da aggiornare
          }
        }
        return jsonResponse({ ok: true, username });
      }

      // POST /api/auth/recover-password (Reset password autonomo con Codice di Recupero personale!)
      if (pathname === '/api/auth/recover-password' && request.method === 'POST') {
        const parsed = await readBoundedJson(request);
        if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status);

        const username = validateUsername(parsed.data.username);
        const newPassword = validatePassword(parsed.data.newPassword);
        const normCode = normalizeRecoveryCode(parsed.data.recoveryCode);
        if (!username || !newPassword || normCode.length < 10) {
          return jsonResponse(
            { ok: false, error: 'Inserisci username, codice di recupero valido (BERO-...) e nuova password (min. 4 caratteri).' },
            400
          );
        }

        await ensureRecoveryTable(db);
        const userRow = await db
          .prepare('SELECT id, username FROM users WHERE LOWER(username) = LOWER(?1)')
          .bind(username)
          .first();
        if (!userRow) {
          return jsonResponse({ ok: false, error: 'Username o codice di recupero non validi.' }, 401);
        }

        const codeRow = await db
          .prepare('SELECT code_hash, code_salt FROM recovery_codes WHERE user_id = ?1')
          .bind(userRow.id)
          .first();
        if (!codeRow) {
          return jsonResponse(
            { ok: false, error: 'Questo account non ha un codice di recupero: chiedi un reset all’admin AlexArrig!' },
            401
          );
        }

        const candidateCodeHash = await hashPassword(normCode, codeRow.code_salt);
        if (!constantTimeEqual(hexToBytes(candidateCodeHash), hexToBytes(codeRow.code_hash))) {
          return jsonResponse({ ok: false, error: 'Username o codice di recupero non validi.' }, 401);
        }

        const now = Date.now();
        const newSalt = generateRandomHex(16);
        const newHash = await hashPassword(newPassword, newSalt);
        await db
          .prepare('UPDATE users SET password_hash = ?1, salt = ?2 WHERE id = ?3')
          .bind(newHash, newSalt, userRow.id)
          .run();
        // Ruota subito il codice di recupero (monouso) e rigenera un nuovo codice fresco!
        const newRecoveryCode = await storeNewRecoveryCode(db, userRow.id, now);
        // Invalida vecchie sessioni e crea sessione nuova così entra subito
        await db.prepare('DELETE FROM sessions WHERE user_id = ?1').bind(userRow.id).run();
        const token = generateRandomHex(32);
        await db
          .prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?1, ?2, ?3)')
          .bind(token, userRow.id, now + SESSION_TTL_MS)
          .run();

        const saveRow = await db
          .prepare('SELECT save_json FROM saves WHERE user_id = ?1')
          .bind(userRow.id)
          .first();
        let save = null;
        if (saveRow?.save_json) {
          try {
            save = JSON.parse(saveRow.save_json);
          } catch {
            save = null;
          }
        }

        return jsonResponse({
          ok: true,
          token,
          username: userRow.username,
          save,
          newRecoveryCode,
        });
      }

      // GET /api/auth/flags: flag dell'utente collegato (admin, dev)
      if (pathname === '/api/auth/flags' && request.method === 'GET') {
        const user = await getAuthenticatedUser(request, db);
        if (!user) return jsonResponse({ ok: false, error: 'Sessione scaduta o non valida' }, 401);
        return jsonResponse({ ok: true, ...(await getUserFlags(db, user)) });
      }

      // POST /api/admin/set-dev (Riservato esclusivamente a AlexArrig!)
      if (pathname === '/api/admin/set-dev' && request.method === 'POST') {
        const user = await getAuthenticatedUser(request, db);
        if (!user) return jsonResponse({ ok: false, error: 'Non autenticato' }, 401);
        if (!isAdminUser(user)) {
          return jsonResponse({ ok: false, error: 'Accesso riservato all’admin AlexArrig.' }, 403);
        }
        const parsed = await readBoundedJson(request);
        if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status);
        const targetUsername = validateUsername(parsed.data.username);
        if (!targetUsername) return jsonResponse({ ok: false, error: 'Username non valido.' }, 400);
        const target = await db
          .prepare('SELECT id, username FROM users WHERE LOWER(username) = LOWER(?1)')
          .bind(targetUsername)
          .first();
        if (!target) return jsonResponse({ ok: false, error: `Utente ${targetUsername} non trovato.` }, 404);
        const dev = parsed.data.dev ? 1 : 0;
        await ensureFlagsTable(db);
        await db
          .prepare(
            `INSERT INTO user_flags (user_id, dev, updated_at) VALUES (?1, ?2, ?3)
             ON CONFLICT(user_id) DO UPDATE SET dev = excluded.dev, updated_at = excluded.updated_at`
          )
          .bind(target.id, dev, Date.now())
          .run();
        return jsonResponse({ ok: true, username: target.username, dev: Boolean(dev) });
      }

      // GET /api/admin/users (Riservato esclusivamente a AlexArrig!)
      if (pathname === '/api/admin/users' && request.method === 'GET') {
        const user = await getAuthenticatedUser(request, db);
        if (!user) return jsonResponse({ ok: false, error: 'Non autenticato' }, 401);
        if (!isAdminUser(user)) {
          return jsonResponse({ ok: false, error: 'Accesso riservato all’admin AlexArrig.' }, 403);
        }
        await ensureAscensionColumn(db);
        await ensureRecoveryTable(db);
        await ensureFlagsTable(db);
        const { results } = await db
          .prepare(
            `SELECT u.username, u.created_at,
                    COALESCE(l.money, 0) AS money,
                    COALESCE(l.prestige_stars, 0) AS prestige_stars,
                    COALESCE(l.ascension_level, 0) AS ascension_level,
                    CASE WHEN r.user_id IS NOT NULL THEN 1 ELSE 0 END AS has_recovery,
                    COALESCE(f.dev, 0) AS dev
             FROM users u
             LEFT JOIN leaderboard l ON l.user_id = u.id
             LEFT JOIN recovery_codes r ON r.user_id = u.id
             LEFT JOIN user_flags f ON f.user_id = u.id
             ORDER BY COALESCE(l.money, 0) DESC, u.created_at DESC
             LIMIT 100`
          )
          .all();

        return jsonResponse({
          ok: true,
          users: (results || []).map((r) => ({
            username: r.username,
            createdAt: r.created_at,
            money: r.money || 0,
            prestigeStars: r.prestige_stars || 0,
            ascensionLevel: r.ascension_level || 0,
            hasRecovery: Boolean(r.has_recovery),
            dev: Boolean(r.dev),
          })),
        });
      }

      // POST /api/admin/reset-password (Riservato esclusivamente a AlexArrig!)
      if (pathname === '/api/admin/reset-password' && request.method === 'POST') {
        const user = await getAuthenticatedUser(request, db);
        if (!user) return jsonResponse({ ok: false, error: 'Non autenticato' }, 401);
        if (!isAdminUser(user)) {
          return jsonResponse({ ok: false, error: 'Accesso riservato all’admin AlexArrig.' }, 403);
        }

        const parsed = await readBoundedJson(request);
        if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status);

        const targetUsername = validateUsername(parsed.data.username);
        const newPassword = validatePassword(parsed.data.newPassword);
        if (!targetUsername || !newPassword) {
          return jsonResponse(
            { ok: false, error: 'Inserisci uno username valido e una nuova password (min. 4 caratteri).' },
            400
          );
        }

        const target = await db
          .prepare('SELECT id, username FROM users WHERE LOWER(username) = LOWER(?1)')
          .bind(targetUsername)
          .first();
        if (!target) {
          return jsonResponse({ ok: false, error: `Utente ${targetUsername} non trovato.` }, 404);
        }

        const newSalt = generateRandomHex(16);
        const newHash = await hashPassword(newPassword, newSalt);
        await db
          .prepare('UPDATE users SET password_hash = ?1, salt = ?2 WHERE id = ?3')
          .bind(newHash, newSalt, target.id)
          .run();
        await db.prepare('DELETE FROM sessions WHERE user_id = ?1').bind(target.id).run();

        return jsonResponse({ ok: true, username: target.username });
      }

      // GET /api/save
      if (pathname === '/api/save' && request.method === 'GET') {
        const user = await getAuthenticatedUser(request, db);
        if (!user) {
          return jsonResponse({ ok: false, error: 'Sessione scaduta o non valida' }, 401);
        }

        const saveRow = await db
          .prepare('SELECT save_json, updated_at FROM saves WHERE user_id = ?1')
          .bind(user.id)
          .first();

        let save = null;
        if (saveRow?.save_json) {
          try {
            save = JSON.parse(saveRow.save_json);
          } catch {
            save = null;
          }
        }

        return jsonResponse({
          ok: true,
          username: user.username,
          save,
          updatedAt: saveRow?.updated_at ?? null,
        });
      }

      // PUT /api/save
      if (pathname === '/api/save' && request.method === 'PUT') {
        const user = await getAuthenticatedUser(request, db);
        if (!user) {
          return jsonResponse({ ok: false, error: 'Sessione scaduta o non valida' }, 401);
        }

        const parsed = await readBoundedJson(request);
        if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status);

        if (!parsed.data.save || typeof parsed.data.save !== 'object') {
          return jsonResponse({ ok: false, error: 'Dati di salvataggio mancanti' }, 400);
        }

        const now = Date.now();
        await db
          .prepare(
            `INSERT INTO saves (user_id, save_json, updated_at)
             VALUES (?1, ?2, ?3)
             ON CONFLICT(user_id) DO UPDATE SET
               save_json = excluded.save_json,
               updated_at = excluded.updated_at`
          )
          .bind(user.id, JSON.stringify(parsed.data.save), now)
          .run();

        await upsertLeaderboardRow(db, user.id, user.username, parsed.data.save, now);

        return jsonResponse({ ok: true, updatedAt: now });
      }

      // GET /api/leaderboard?sort=money|ascension|days_off|giaguaro
      if (pathname === '/api/leaderboard' && request.method === 'GET') {
        await ensureAscensionColumn(db);
        await ensureEndgameColumns(db);
        const sortParam = url.searchParams.get('sort') || 'money';
        let orderBy = 'money DESC, updated_at DESC';
        if (sortParam === 'ascension') orderBy = 'ascension_level DESC, prestige_stars DESC, money DESC';
        else if (sortParam === 'days_off') orderBy = 'days_off DESC, money DESC';
        else if (sortParam === 'giaguaro') orderBy = 'giaguaro_count DESC, money DESC';
        else if (sortParam === 'serra') orderBy = 'capo_mandate DESC, capo_season DESC, ascension_level DESC';
        else if (sortParam === 'maestro') orderBy = 'gm_tiers DESC, ascension_level DESC, money DESC';
        else if (sortParam === 'sogni') orderBy = 'dream_count DESC, CASE WHEN dream_best > 0 THEN dream_best ELSE 999999 END ASC, ascension_level DESC';

        const { results } = await db
          .prepare(
            `SELECT username, money, days_off, giaguaro_count, has_jeep, day_number, achievements_count, vip_title, prestige_stars, ascension_level, capo_mandate, capo_season, gm_tiers, dream_count, dream_best
             FROM leaderboard
             ORDER BY ${orderBy}
             LIMIT 25`
          )
          .all();

        return jsonResponse({
          ok: true,
          sort: sortParam,
          entries: (results || []).map((r) => ({
            username: r.username,
            money: r.money,
            daysOff: r.days_off,
            giaguaroCount: r.giaguaro_count,
            hasJeep: Boolean(r.has_jeep),
            dayNumber: r.day_number,
            achievementsCount: r.achievements_count,
            vipTitle: r.vip_title || '',
            prestigeStars: r.prestige_stars || 0,
            ascensionLevel: r.ascension_level || 0,
            capoMandate: r.capo_mandate || 0,
            capoSeason: r.capo_season || 0,
            gmTiers: r.gm_tiers || 0,
            dreamCount: r.dream_count || 0,
            dreamBest: r.dream_best || 0,
          })),
        });
      }

      // GET /api/weekly-seed?weekId=YYYY-WXX
      if (pathname === '/api/weekly-seed' && request.method === 'GET') {
        const weekId = url.searchParams.get('weekId') || '';
        if (!/^\d{4}-W\d{2}$/.test(weekId)) {
          return jsonResponse({ ok: false, error: 'weekId non valido' }, 400);
        }
        await ensureEndgameColumns(db);
        const { results } = await db
          .prepare(
            `SELECT username, profit, same_seed, prestige_stars, day_number, challenge_done
             FROM weekly_seed_scores
             WHERE week_id = ?1
             ORDER BY profit DESC, updated_at DESC
             LIMIT 25`
          )
          .bind(weekId)
          .all();

        return jsonResponse({
          ok: true,
          weekId,
          entries: (results || []).map((r) => ({
            username: r.username,
            profit: r.profit || 0,
            sameSeed: Boolean(r.same_seed),
            prestigeStars: r.prestige_stars || 0,
            dayNumber: r.day_number || 1,
            challengeDone: Boolean(r.challenge_done),
          })),
        });
      }

      // GET /api/wall
      if (pathname === '/api/wall' && request.method === 'GET') {
        const { results } = await db
          .prepare(
            `SELECT id, username, message, created_at
             FROM wall_messages
             ORDER BY created_at DESC
             LIMIT 25`
          )
          .all();

        return jsonResponse({
          ok: true,
          messages: (results || []).map((r) => ({
            id: r.id,
            username: r.username,
            message: r.message,
            createdAt: r.created_at,
          })),
        });
      }

      // POST /api/wall
      if (pathname === '/api/wall' && request.method === 'POST') {
        const user = await getAuthenticatedUser(request, db);
        if (!user) {
          return jsonResponse({ ok: false, error: 'Accedi per scrivere in bacheca!' }, 401);
        }

        const parsed = await readBoundedJson(request);
        if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status);

        const rawMsg = typeof parsed.data.message === 'string' ? parsed.data.message.trim() : '';
        if (rawMsg.length < 2 || rawMsg.length > 180) {
          return jsonResponse(
            { ok: false, error: 'Scrivi un messaggio tra 2 e 180 caratteri.' },
            400
          );
        }

        const id = crypto.randomUUID();
        const now = Date.now();
        await db
          .prepare(
            'INSERT INTO wall_messages (id, user_id, username, message, created_at) VALUES (?1, ?2, ?3, ?4, ?5)'
          )
          .bind(id, user.id, user.username, rawMsg, now)
          .run();

        return jsonResponse(
          { ok: true, entry: { id, username: user.username, message: rawMsg, createdAt: now } },
          201
        );
      }

      // GET /api/dishes (Piatti custom proposti dagli amici)
      if (pathname === '/api/dishes' && request.method === 'GET') {
        const { results } = await db
          .prepare(
            `SELECT id, meal_slot, name, icon, tag, hint, author, created_at
             FROM custom_dishes
             ORDER BY created_at DESC
             LIMIT 60`
          )
          .all();

        return jsonResponse({
          ok: true,
          dishes: (results || []).map((r) => ({
            id: `custom-${r.id}`,
            mealSlot: r.meal_slot,
            name: r.name,
            icon: r.icon,
            tag: r.tag,
            hint: r.hint,
            author: r.author,
            createdAt: r.created_at,
          })),
        });
      }

      // POST /api/dishes (Proponi un nuovo piatto della Friggitora)
      if (pathname === '/api/dishes' && request.method === 'POST') {
        const user = await getAuthenticatedUser(request, db);
        if (!user) {
          return jsonResponse({ ok: false, error: 'Accedi per proporre un piatto!' }, 401);
        }

        const parsed = await readBoundedJson(request);
        if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status);

        const mealSlot = ['pranzo', 'merenda', 'cena'].includes(parsed.data.mealSlot)
          ? parsed.data.mealSlot
          : null;
        const name = typeof parsed.data.name === 'string' ? parsed.data.name.trim() : '';
        const icon = typeof parsed.data.icon === 'string' && parsed.data.icon.trim()
          ? parsed.data.icon.trim().slice(0, 4)
          : '🍽️';
        const tag = typeof parsed.data.tag === 'string' && parsed.data.tag.trim()
          ? parsed.data.tag.trim().slice(0, 16)
          : 'Speciale';
        const hintRaw = typeof parsed.data.hint === 'string' ? parsed.data.hint.trim() : '';
        const hint = hintRaw.length >= 4
          ? hintRaw.slice(0, 120)
          : `Ricetta proposta da ${user.username} per la Friggitora!`;

        if (!mealSlot) {
          return jsonResponse({ ok: false, error: 'Seleziona Pranzo, Merenda o Cena.' }, 400);
        }
        if (name.length < 3 || name.length > 48) {
          return jsonResponse({ ok: false, error: 'Nome piatto tra 3 e 48 caratteri.' }, 400);
        }

        const id = crypto.randomUUID();
        const now = Date.now();
        await db
          .prepare(
            `INSERT INTO custom_dishes (id, meal_slot, name, icon, tag, hint, author, created_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)`
          )
          .bind(id, mealSlot, name, icon, tag, hint, user.username, now)
          .run();

        return jsonResponse(
          {
            ok: true,
            dish: {
              id: `custom-${id}`,
              mealSlot,
              name,
              icon,
              tag,
              hint,
              author: user.username,
              createdAt: now,
            },
          },
          201
        );
      }

      // GET /api/records?gameId=... (Hall of Fame / Record del Gruppo per gioco)
      if (pathname === '/api/records' && request.method === 'GET') {
        await ensureGameRecordsTable(db);
        const gameId = (url.searchParams.get('gameId') || '').trim();
        if (gameId) {
          if (!RECORD_GAME_IDS.has(gameId)) {
            return jsonResponse({ ok: false, error: 'Gioco non valido' }, 400);
          }
          const { results } = await db
            .prepare(
              `SELECT username, score, detail, updated_at
               FROM game_records
               WHERE game_id = ?1
               ORDER BY score DESC, updated_at ASC
               LIMIT 15`
            )
            .bind(gameId)
            .all();
          return jsonResponse({
            ok: true,
            gameId,
            records: (results || []).map((r) => ({
              username: r.username,
              score: Number(r.score) || 0,
              detail: r.detail || '',
              updatedAt: r.updated_at || 0,
            })),
          });
        }

        const { results } = await db
          .prepare(
            `SELECT game_id, username, score, detail, updated_at
             FROM game_records
             ORDER BY game_id ASC, score DESC, updated_at ASC`
          )
          .all();

        const byGame = {};
        for (const r of results || []) {
          if (!byGame[r.game_id]) byGame[r.game_id] = [];
          if (byGame[r.game_id].length < 10) {
            byGame[r.game_id].push({
              username: r.username,
              score: Number(r.score) || 0,
              detail: r.detail || '',
              updatedAt: r.updated_at || 0,
            });
          }
        }
        return jsonResponse({ ok: true, byGame });
      }

      // POST /api/records (Salva il miglior score del giocatore per un gioco)
      if (pathname === '/api/records' && request.method === 'POST') {
        const user = await getAuthenticatedUser(request, db);
        if (!user) {
          return jsonResponse({ ok: false, error: 'Accedi per salvare i tuoi record!' }, 401);
        }
        await ensureGameRecordsTable(db);
        const parsed = await readBoundedJson(request);
        if (parsed.error) return jsonResponse({ ok: false, error: parsed.error }, parsed.status);

        const gameId = typeof parsed.data.gameId === 'string' ? parsed.data.gameId.trim() : '';
        const score = Number(parsed.data.score);
        const detail =
          typeof parsed.data.detail === 'string' ? parsed.data.detail.trim().slice(0, 60) : '';

        if (!RECORD_GAME_IDS.has(gameId)) {
          return jsonResponse({ ok: false, error: 'Gioco non valido' }, 400);
        }
        if (!Number.isFinite(score) || score <= 0 || score > 100000000) {
          return jsonResponse({ ok: false, error: 'Score non valido' }, 400);
        }

        const now = Date.now();
        await db
          .prepare(
            `INSERT INTO game_records (game_id, user_id, username, score, detail, updated_at)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)
             ON CONFLICT(game_id, user_id) DO UPDATE SET
               username = excluded.username,
               detail = CASE WHEN excluded.score > game_records.score THEN excluded.detail ELSE game_records.detail END,
               updated_at = CASE WHEN excluded.score > game_records.score THEN excluded.updated_at ELSE game_records.updated_at END,
               score = MAX(game_records.score, excluded.score)`
          )
          .bind(gameId, user.id, user.username, score, detail, now)
          .run();

        return jsonResponse({ ok: true, gameId, score });
      }

      return jsonResponse({ ok: false, error: 'Endpoint API non trovato' }, 404);
    } catch (err) {
      console.error(JSON.stringify({ event: 'api_error', pathname, message: err?.message }));
      return jsonResponse({ ok: false, error: 'Errore interno del server' }, 500);
    }
  },
};
