// Motori grafici Canvas 2D a 60fps per:
// 1) Calcio Balilla del Bar (Biliardino 1v1 al meglio dei 3 gol)
// 2) Freccette da Bar (Bersaglio 20 spicchi + Tripli/Doppi/Bullseye, 3 frecce)

import { foosPilotStep } from '../game/AutoBots.js';
import { DARTS_AIM, foosballMode } from '../game/GameBalance.js';

/** Ondeggiamento del mirino delle Freccette dopo `ms` millisecondi (in raggi del bersaglio). */
export function dartsSway(ms, scale = 1) {
  const t = ms * DARTS_AIM.swaySpeed;
  const a = DARTS_AIM.sway * scale;
  return { nx: Math.sin(t * 1.35) * a, ny: Math.sin(t * 1.95 + 0.6) * a };
}

/** Errore gaussiano del lancio (Box-Muller). */
export function dartsScatter(rand = Math.random) {
  const u = Math.max(1e-9, rand());
  const v = rand();
  const m = Math.sqrt(-2 * Math.log(u)) * DARTS_AIM.scatter;
  return { nx: m * Math.cos(2 * Math.PI * v), ny: m * Math.sin(2 * Math.PI * v) };
}

const DART_SEGMENTS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];

// Velocità della pallina che riparte verso la tua porta dopo un gol (normale 0,56).
const FOOSBALL_KICKOFF_SLOW = 0.16;

export class FoosballTableEngine {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{ onScoreChange?: (p: number, ai: number, scorer: string) => void, onMatchEnd?: (won: boolean, p: number, ai: number) => void, onSound?: (s: string) => void }} callbacks
   */
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;

    this._rafId = null;
    this._running = true;
    this._lastTs = performance.now();
    this._playerScore = 0;
    this._aiScore = 0;
    this._targetGoals = 3;

    // Coordinate normalizzate campo: x in [0, 1], y in [0, 1]
    this._playerY = 0.5; // centro delle stecche rosse
    this._aiY = 0.5;     // centro delle stecche blu
    this._playerKick = 0; // timer frustata tiro (secondi)
    // Portiere di ferro (Perk Maestro): il portiere rosso gioca da solo ed è bravo.
    this.autoKeeper = false;
    this._keeperY = 0.5;
    // Difficoltà (FOOSBALL_MODES): 'medium' come sempre, 'easy' a prova di bambino.
    this.mode = 'medium';
    this._aiSeenY = 0.5;
    this._aiKick = 0;

    this._ball = { x: 0.5, y: 0.5, vx: 0.42, vy: 0.22 };
    this._pauseUntil = performance.now() + 550;
    this._banner = { text: '⚽ CALCIO D’INIZIO!', color: '#fde047', until: performance.now() + 900 };
    this._keys = { up: false, down: false };

    this._onPointerMove = this._handlePointer.bind(this);
    this._onPointerDown = this._handlePointerDown.bind(this);
    this._onKeyDown = this._handleKeyDown.bind(this);
    this._onKeyUp = this._handleKeyUp.bind(this);

    canvas.addEventListener('pointermove', this._onPointerMove);
    canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);

    this._loop(performance.now());
  }

  kick() {
    if (!this._running) return;
    this._playerKick = 0.16;
    this.callbacks.onSound?.('click');
  }

  _handlePointer(ev) {
    if (this.autoPilot) return; // v5.62.0: col Gioco automatico le stecche le muove il bot
    const rect = this.canvas.getBoundingClientRect();
    const ny = (ev.clientY - rect.top) / Math.max(1, rect.height);
    this._playerY = Math.max(0.14, Math.min(0.86, ny));
  }

  _handlePointerDown(ev) {
    this._handlePointer(ev);
    this.kick();
  }

  _handleKeyDown(ev) {
    if (ev.code === 'KeyW' || ev.code === 'ArrowUp') this._keys.up = true;
    if (ev.code === 'KeyS' || ev.code === 'ArrowDown') this._keys.down = true;
    if (ev.code === 'Space') {
      ev.preventDefault();
      this.kick();
    }
  }

  _handleKeyUp(ev) {
    if (ev.code === 'KeyW' || ev.code === 'ArrowUp') this._keys.up = false;
    if (ev.code === 'KeyS' || ev.code === 'ArrowDown') this._keys.down = false;
  }

  _resetBall(towardPlayer = false) {
    // Verso la tua porta la pallina riparte pianissimo, così fai in tempo a prenderla.
    const angle = (Math.random() - 0.5) * (towardPlayer ? 0.5 : 0.9);
    const speed = towardPlayer ? FOOSBALL_KICKOFF_SLOW : 0.56;
    this._ball = {
      x: 0.5,
      y: 0.5,
      vx: (towardPlayer ? -1 : 1) * Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      // Finché non la tocchi tu, gli omini blu non la colpiscono (resterebbe lenta per poco).
      slow: towardPlayer,
    };
    this._pauseUntil = performance.now() + (towardPlayer ? 900 : 700);
  }

  _getPlayerFigures() {
    const py = this._playerY;
    return [
      { x: 0.11, y: this.autoKeeper ? this._keeperY : py }, // Portiere rosso
      { x: 0.36, y: Math.max(0.08, Math.min(0.92, py - 0.19)) }, // Attaccante rosso su
      { x: 0.36, y: Math.max(0.08, Math.min(0.92, py + 0.19)) }, // Attaccante rosso giù
      { x: 0.66, y: Math.max(0.08, Math.min(0.92, py - 0.14)) }, // Punta rosso su
      { x: 0.66, y: Math.max(0.08, Math.min(0.92, py + 0.14)) }, // Punta rosso giù
    ];
  }

  _getAiFigures() {
    const ay = this._aiY;
    return [
      { x: 0.89, y: ay }, // Portiere blu
      { x: 0.52, y: Math.max(0.08, Math.min(0.92, ay - 0.18)) }, // Centrocampo blu su
      { x: 0.52, y: Math.max(0.08, Math.min(0.92, ay + 0.18)) }, // Centrocampo blu giù
      { x: 0.24, y: Math.max(0.08, Math.min(0.92, ay - 0.15)) }, // Punta blu su
      { x: 0.24, y: Math.max(0.08, Math.min(0.92, ay + 0.15)) }, // Punta blu giù
    ];
  }

  _step(dt, now) {
    if (!this._running) return;
    // v5.62.0: Gioco automatico, il giocatore medio muove le stecche rosse (AutoBots.foosPilotStep)
    if (this.autoPilot && foosPilotStep(this.autoPilot, this, dt, now)) this.kick();
    if (this._keys.up) this._playerY = Math.max(0.14, this._playerY - dt * 0.92);
    if (this._keys.down) this._playerY = Math.min(0.86, this._playerY + dt * 0.92);
    if (this._playerKick > 0) this._playerKick = Math.max(0, this._playerKick - dt);
    if (this.autoKeeper) {
      // Legge la traiettoria: dove arriverà la pallina sulla linea del portiere (con le sponde).
      const b0 = this._ball;
      let want = 0.5;
      if (b0.vx < 0) {
        let y = b0.y + (b0.vy * (b0.x - 0.11)) / Math.max(0.05, -b0.vx);
        for (let k = 0; k < 4 && (y < 0.06 || y > 0.94); k += 1) y = y < 0.06 ? 0.12 - y : 1.88 - y;
        want = y;
      }
      want = Math.max(0.24, Math.min(0.76, want));
      const kd = want - this._keeperY;
      this._keeperY += Math.sign(kd) * Math.min(Math.abs(kd), dt * 1.5);
    }
    if (this._aiKick > 0) this._aiKick = Math.max(0, this._aiKick - dt);

    // IA equilibrata e divertente (insegue la pallina con leggero ritardo umano)
    const mode = foosballMode(this.mode);
    this._aiSeenY = mode.aiLag > 0 ? this._aiSeenY + (this._ball.y - this._aiSeenY) * Math.min(1, dt / mode.aiLag) : this._ball.y;
    const targetAiY = Math.max(0.16, Math.min(0.84, this._aiSeenY + Math.sin(now * 0.0028) * 0.04));
    const aiDiff = targetAiY - this._aiY;
    this._aiY += Math.sign(aiDiff) * Math.min(Math.abs(aiDiff), dt * mode.aiSpeed);

    if (now < this._pauseUntil) return;

    const b = this._ball;
    b.x += b.vx * dt * mode.ballScale;
    b.y += b.vy * dt * mode.ballScale;

    // Rimbalzo sponde superiore/inferiore
    if (b.y < 0.06) {
      b.y = 0.06;
      b.vy = Math.abs(b.vy);
      this.callbacks.onSound?.('rouletteTick');
    } else if (b.y > 0.94) {
      b.y = 0.94;
      b.vy = -Math.abs(b.vy);
      this.callbacks.onSound?.('rouletteTick');
    }

    // Porte (y tra 0.30 e 0.70)
    const inGoalMouth = b.y >= 0.30 && b.y <= 0.70;
    if (b.x < 0.025) {
      if (inGoalMouth) {
        this._aiScore += 1;
        this.callbacks.onSound?.('loss');
        this._banner = { text: `😤 GOL AVVERSARIO! (${this._playerScore}–${this._aiScore})`, color: '#f87171', until: now + 950 };
        this.callbacks.onScoreChange?.(this._playerScore, this._aiScore, 'ai');
        if (this._aiScore >= (mode.goals || this._targetGoals)) {
          this._running = false;
          this.callbacks.onMatchEnd?.(false, this._playerScore, this._aiScore);
        } else {
          this._resetBall(false);
        }
        return;
      }
      b.x = 0.025;
      b.vx = Math.max(0.5, Math.abs(b.vx));
      b.slow = false;
      this.callbacks.onSound?.('rouletteTick');
    } else if (b.x > 0.975) {
      if (inGoalMouth) {
        this._playerScore += 1;
        this.callbacks.onSound?.('win');
        this._banner = { text: `⚽ GOOOL DEL BERÒ! (${this._playerScore}–${this._aiScore})`, color: '#4ade80', until: now + 950 };
        this.callbacks.onScoreChange?.(this._playerScore, this._aiScore, 'player');
        if (this._playerScore >= (mode.goals || this._targetGoals)) {
          this._running = false;
          this.callbacks.onMatchEnd?.(true, this._playerScore, this._aiScore);
        } else {
          this._resetBall(true);
        }
        return;
      }
      b.x = 0.975;
      b.vx = -Math.abs(b.vx);
      this.callbacks.onSound?.('rouletteTick');
    }

    // Collisione con omini rossi (giocatore)
    for (const fig of this._getPlayerFigures()) {
      const dx = b.x - fig.x;
      const dy = b.y - fig.y;
      if (Math.abs(dx) < 0.036 && Math.abs(dy) < 0.068) {
        const boost = this._playerKick > 0 ? 1.48 : 1.06;
        b.vx = Math.min(1.18, Math.max(0.54, Math.abs(b.vx) * boost));
        b.vy = Math.max(-0.85, Math.min(0.85, b.vy + dy * 5.2 + (Math.random() - 0.5) * 0.14));
        b.x = fig.x + 0.038;
        b.slow = false;
        // Facile: ogni tanto il tiro parte dritto in porta e gli omini blu non lo prendono.
        if (mode.autoGoal > 0 && Math.random() < mode.autoGoal) {
          const goalY = 0.42 + Math.random() * 0.16;
          b.vx = Math.max(b.vx, 0.8);
          b.vy = ((goalY - b.y) * b.vx) / Math.max(0.05, 0.975 - b.x);
          b.auto = true;
          this._banner = { text: '✨ TIRO MAGICO!', color: '#fde047', until: now + 700 };
        }
        this.callbacks.onSound?.('click');
        break;
      }
    }

    // Collisione con omini blu (avversario)
    for (const fig of b.auto || b.slow ? [] : this._getAiFigures()) {
      const dx = b.x - fig.x;
      const dy = b.y - fig.y;
      if (Math.abs(dx) < 0.036 && Math.abs(dy) < 0.068) {
        this._aiKick = 0.12;
        b.vx = -Math.min(1.02, Math.max(0.50, Math.abs(b.vx) * 1.04));
        b.vy = Math.max(-0.82, Math.min(0.82, b.vy + dy * 4.8 + (Math.random() - 0.5) * 0.16));
        b.x = fig.x - 0.038;
        this.callbacks.onSound?.('click');
        break;
      }
    }
  }

  _draw(now) {
    const canvas = this.canvas;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || 380;
    const h = canvas.clientHeight || 230;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);

    // Campo verde biliardino
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#15803d');
    grad.addColorStop(0.5, '#16a34a');
    grad.addColorStop(1, '#14532d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Strisce prato
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    for (let i = 0; i < 8; i += 2) {
      ctx.fillRect((i * w) / 8, 0, w / 8, h);
    }

    // Linee campo bianche
    ctx.strokeStyle = 'rgba(255,255,255,0.72)';
    ctx.lineWidth = 2;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.beginPath();
    ctx.moveTo(w / 2, 8);
    ctx.lineTo(w / 2, h - 8);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, h * 0.16, 0, Math.PI * 2);
    ctx.stroke();

    // Porte sx e dx
    const gTop = h * 0.30;
    const gH = h * 0.40;
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.fillRect(0, gTop, 10, gH);
    ctx.fillRect(w - 10, gTop, 10, gH);
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(1, gTop, 9, gH);
    ctx.strokeRect(w - 10, gTop, 9, gH);

    // Aste metalliche verticali
    const rodXs = [0.11, 0.24, 0.36, 0.52, 0.66, 0.89];
    for (const rx of rodXs) {
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(rx * w - 1.5, 4, 3, h - 8);
    }

    // Omini Rossi (Tu)
    const kickOffP = this._playerKick > 0 ? 7 : 0;
    for (const f of this._getPlayerFigures()) {
      const fx = f.x * w + kickOffP;
      const fy = f.y * h;
      ctx.fillStyle = '#dc2626';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(fx, fy, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Omini Blu (Avversario)
    const kickOffA = this._aiKick > 0 ? -6 : 0;
    for (const f of this._getAiFigures()) {
      const fx = f.x * w + kickOffA;
      const fy = f.y * h;
      ctx.fillStyle = '#2563eb';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(fx, fy, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Pallina bianca
    const bx = this._ball.x * w;
    const by = this._ball.y * h;
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 6;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(bx, by, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Banner gol/avvio
    if (this._banner && now < this._banner.until) {
      ctx.fillStyle = 'rgba(12, 10, 24, 0.84)';
      ctx.fillRect(w * 0.16, h * 0.41, w * 0.68, 34);
      ctx.fillStyle = this._banner.color;
      ctx.font = '900 14px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this._banner.text, w / 2, h * 0.41 + 17);
    }

    ctx.restore();
  }

  _loop(now) {
    const dt = Math.min(0.04, Math.max(0.001, (now - this._lastTs) / 1000));
    this._lastTs = now;
    this._step(dt, now);
    this._draw(now);
    if (this._running) {
      this._rafId = requestAnimationFrame((ts) => this._loop(ts));
    }
  }

  destroy() {
    this._running = false;
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    if (this.canvas) {
      this.canvas.removeEventListener('pointermove', this._onPointerMove);
      this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    }
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
  }
}

export class DartsBoardEngine {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{ onThrow?: (hit: { score: number, label: string, x: number, y: number }) => void }} callbacks
   */
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this._rafId = null;
    this._active = true;
    this._startTs = performance.now();
    this._darts = []; // { nx, ny, score, label }
    this._aim = { nx: 0, ny: 0 };
    this._pointer = { nx: 0, ny: 0 }; // dove punta il mouse/dito (in raggi del bersaglio)
    this._touchAiming = false;
    // Mano ferma (Perk Maestro): l'ultima freccetta oscilla molto meno.
    this.steadyLast = false;
    // Rank: il mirino oscilla meno a ogni rank (dartsSwayScale).
    this.swayScale = 1;

    // v5.62.0, tiro che non stanca il polso: si tiene premuto per mirare e si tira lasciando
    // (mouse e dito), oppure si mira col mouse e si tira con Spazio.
    canvas.style.touchAction = 'none';
    this._onPointerMove = (e) => this._setPointer(e);
    this._onPointerDown = (e) => {
      this._setPointer(e);
      this._touchAiming = true;
    };
    this._onKeyDown = (e) => {
      if (e.code !== 'Space' || e.repeat || !this._active || !this.canvas.isConnected) return;
      if (e.target?.closest?.('input, textarea, select')) return;
      e.preventDefault();
      this.throwDart();
    };
    window.addEventListener('keydown', this._onKeyDown);
    this._onPointerUp = (e) => {
      if (!this._touchAiming) return;
      this._touchAiming = false;
      this._setPointer(e);
      this.throwDart();
    };
    canvas.addEventListener('pointermove', this._onPointerMove);
    canvas.addEventListener('pointerdown', this._onPointerDown);
    canvas.addEventListener('pointerup', this._onPointerUp);
    this._loop(performance.now());
  }

  _isSteadyDart() {
    return this.steadyLast && this._darts.length === 2;
  }

  setDarts(darts, active = true) {
    this._darts = darts || [];
    this._active = active;
  }

  _setPointer(e) {
    const rect = this.canvas.getBoundingClientRect();
    const R = Math.min(rect.width, rect.height) * 0.42 || 1;
    const clamp = (v) => Math.max(-1.2, Math.min(1.2, v));
    this._pointer.nx = clamp((e.clientX - rect.left - rect.width / 2) / R);
    this._pointer.ny = clamp((e.clientY - rect.top - rect.height / 2) / R);
  }

  throwDart() {
    if (!this._active) return null;
    // Errore naturale del lancio attorno al mirino
    const err = dartsScatter();
    const calm = this._isSteadyDart() ? 0.6 : 1;
    const nx = this._aim.nx + err.nx * calm;
    const ny = this._aim.ny + err.ny * calm;
    const hit = this._scoreDart(nx, ny);
    this.callbacks.onThrow?.({ ...hit, nx, ny });
    return hit;
  }

  _scoreDart(nx, ny) {
    const dist = Math.hypot(nx, ny);
    if (dist <= 0.075) return { score: 50, label: 'BULLSEYE 50!' };
    if (dist <= 0.16) return { score: 25, label: 'Centro 25!' };
    if (dist > 0.96) return { score: 0, label: 'Fuori bersaglio (0)' };

    // Angolo dal 12 in alto (senso orario)
    let ang = Math.atan2(ny, nx) + Math.PI / 2;
    if (ang < 0) ang += Math.PI * 2;
    const step = (Math.PI * 2) / 20;
    const idx = Math.floor((ang + step / 2) / step) % 20;
    const base = DART_SEGMENTS[idx] || 1;

    if (dist >= 0.52 && dist <= 0.63) {
      return { score: base * 3, label: `TRIPLO ${base} (${base * 3}pt)!` };
    }
    if (dist >= 0.84 && dist <= 0.96) {
      return { score: base * 2, label: `DOPPIO ${base} (${base * 2}pt)` };
    }
    return { score: base, label: `${base} pt` };
  }

  _draw(now) {
    const canvas = this.canvas;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || 300;
    const h = canvas.clientHeight || 245;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);

    // Sfondo legno da pub
    ctx.fillStyle = '#18101c';
    ctx.fillRect(0, 0, w, h);

    const cx = w / 2;
    const cy = h / 2;
    const R = Math.min(w, h) * 0.42;

    // Bordo nero numerato esterno
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 20 spicchi del bersaglio da pub
    const step = (Math.PI * 2) / 20;
    for (let i = 0; i < 20; i += 1) {
      const a0 = -Math.PI / 2 - step / 2 + i * step;
      const a1 = a0 + step;
      const even = i % 2 === 0;

      const drawRing = (rIn, rOut, color) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(cx, cy, rOut, a0, a1);
        ctx.arc(cx, cy, rIn, a1, a0, true);
        ctx.closePath();
        ctx.fill();
      };

      drawRing(R * 0.16, R * 0.52, even ? '#111827' : '#f5ecd7');
      drawRing(R * 0.52, R * 0.63, even ? '#dc2626' : '#16a34a'); // Triplo
      drawRing(R * 0.63, R * 0.84, even ? '#111827' : '#f5ecd7');
      drawRing(R * 0.84, R * 0.96, even ? '#dc2626' : '#16a34a'); // Doppio

      // Numeri sul bordo
      const aMid = (a0 + a1) / 2;
      ctx.fillStyle = '#f8fafc';
      ctx.font = '800 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(DART_SEGMENTS[i]), cx + Math.cos(aMid) * R * 1.06, cy + Math.sin(aMid) * R * 1.06);
    }

    // Bullseye esterno verde & centro rosso
    ctx.fillStyle = '#16a34a';
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.075, 0, Math.PI * 2);
    ctx.fill();

    // Freccette già piantate
    for (const d of this._darts) {
      const dx = cx + d.nx * R;
      const dy = cy + d.ny * R;
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(dx, dy, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Mirino: segue il puntatore e ondeggia piano (dartsSway)
    if (this._active) {
      const sway = dartsSway(now - this._startTs, this.swayScale);
      const calmSway = this._isSteadyDart() ? 0.3 : 1;
      this._aim.nx = this._pointer.nx + sway.nx * calmSway;
      this._aim.ny = this._pointer.ny + sway.ny * calmSway;
      const mx = cx + this._aim.nx * R;
      const my = cy + this._aim.ny * R;

      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(mx, my, 10, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(mx - 15, my);
      ctx.lineTo(mx + 15, my);
      ctx.moveTo(mx, my - 15);
      ctx.lineTo(mx, my + 15);
      ctx.stroke();
    }

    ctx.restore();
  }

  _loop(now) {
    this._draw(now);
    this._rafId = requestAnimationFrame((ts) => this._loop(ts));
  }

  destroy() {
    this._active = false;
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    if (this.canvas) {
      this.canvas.removeEventListener('pointerdown', this._onPointerDown);
      this.canvas.removeEventListener('pointermove', this._onPointerMove);
      this.canvas.removeEventListener('pointerup', this._onPointerUp);
      window.removeEventListener('keydown', this._onKeyDown);
    }
  }
}
