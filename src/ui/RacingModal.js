import * as THREE from 'three';
import { RACE_TRACKS, DRIVING_SIM } from '../game/LifeCatalog.js';
import { LAP_TIME_BASE, formatLapTime } from '../game/RecordsCatalog.js';
import { formatNum } from '../game/utils/MoneyFormat.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

// === SIMULATORE DI GUIDA (v5.59.0) ===
// Gare da Formula su 3 circuiti: guidi tu (W/S gas e freno, A/D sterzo, frecce uguali), 5 avversari
// seguono la traiettoria e frenano prima delle curve. 3 giri, giro più veloce nella classifica del
// gruppo (Record, uno per circuito). Scena Three.js propria, creata all'apertura e buttata via alla
// chiusura.

const SCALE = 2;
const SAMPLES = 900;
const PLAYER = { vmax: 64, accel: 17, brake: 34, alat: 23, wheelbase: 3.1, offVmax: 24 };
const BOTS = [
  { name: 'Verstappino', color: 0x1e3a8a, vmax: 58, alat: 19.6 },
  { name: 'Hamiltone', color: 0x0f766e, vmax: 57, alat: 19.2 },
  { name: 'Leclerchio', color: 0xdc2626, vmax: 56, alat: 18.8 },
  { name: 'Alonsissimo', color: 0x15803d, vmax: 55, alat: 18.3 },
  { name: 'Norrisetto', color: 0xf97316, vmax: 53, alat: 17.5 },
];
const PLAYER_COLOR = 0xfacc15;

function buildCar(color) {
  const g = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.3, flatShading: true });
  const dark = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.7, flatShading: true });
  const add = (geo, m, x, y, z) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    g.add(mesh);
    return mesh;
  };
  add(new THREE.BoxGeometry(0.9, 0.45, 3.4), body, 0, 0.45, -0.1);
  add(new THREE.BoxGeometry(0.5, 0.3, 1.4), body, 0, 0.35, 2.1);
  add(new THREE.BoxGeometry(2.0, 0.08, 0.45), body, 0, 0.22, 2.75);
  add(new THREE.BoxGeometry(1.7, 0.08, 0.5), body, 0, 1.05, -1.85);
  add(new THREE.BoxGeometry(0.1, 0.5, 0.4), dark, 0.75, 0.8, -1.85);
  add(new THREE.BoxGeometry(0.1, 0.5, 0.4), dark, -0.75, 0.8, -1.85);
  add(new THREE.BoxGeometry(1.5, 0.35, 1.3), body, 0, 0.4, -0.6);
  const helmet = add(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 }), 0, 0.85, 0.25);
  helmet.scale.z = 1.1;
  for (const [x, z, r] of [[-0.85, 1.6, 0.34], [0.85, 1.6, 0.34], [-0.9, -1.3, 0.4], [0.9, -1.3, 0.4]]) {
    const w = add(new THREE.CylinderGeometry(r, r, 0.4, 14), dark, x, r, z);
    w.rotation.z = Math.PI / 2;
  }
  return g;
}

function buildTrack(track) {
  const pts = track.pts.map(([x, z]) => new THREE.Vector3(x * SCALE, 0, z * SCALE));
  const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
  const samples = curve.getSpacedPoints(SAMPLES).slice(0, SAMPLES);
  const tangents = samples.map((_, i) => {
    const a = samples[(i - 1 + SAMPLES) % SAMPLES];
    const b = samples[(i + 1) % SAMPLES];
    return new THREE.Vector3(b.x - a.x, 0, b.z - a.z).normalize();
  });
  const length = curve.getLength();
  const ds = length / SAMPLES;
  // Curvatura (rad/m) lisciata su qualche campione
  const curv = samples.map((_, i) => {
    const t0 = tangents[(i - 4 + SAMPLES) % SAMPLES];
    const t1 = tangents[(i + 4) % SAMPLES];
    const ang = Math.acos(Math.max(-1, Math.min(1, t0.dot(t1))));
    return ang / (8 * ds);
  });
  return { curve, samples, tangents, curv, ds, length, width: track.width };
}

export class RacingModal {
  constructor(container, gameState, cloudSync, callbacks = {}) {
    this.container = container;
    this.gameState = gameState;
    this.cloudSync = cloudSync;
    this.callbacks = callbacks;
    this.root = null;
    this.isOpen = false;
    this.view = 'menu';
    this.trackId = RACE_TRACKS[0].id;
    this._records = {};
    this._keys = {};
    this._race = null;
    this._onKey = (e) => this._handleKey(e);
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.root.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-rc]');
      if (!btn || btn.disabled) return;
      const act = btn.dataset.rc;
      if (act === 'close') this.close();
      else if (act === 'track') {
        this.trackId = btn.dataset.id;
        this._loadRecords(this.trackId);
        this.render();
      } else if (act === 'start') this._startRace();
      else if (act === 'menu') {
        this.view = 'menu';
        this._loadRecords(this.trackId);
        this.render();
      } else if (act === 'again') this._startRace();
      else if (act === 'reset') this._resetToTrack();
    });
    // Comandi touch
    this.root.addEventListener('pointerdown', (e) => {
      const k = e.target.closest('[data-rk]')?.dataset.rk;
      if (k) {
        this._keys[k] = true;
        e.preventDefault();
      }
    });
    const up = (e) => {
      const k = e.target.closest?.('[data-rk]')?.dataset.rk;
      if (k) this._keys[k] = false;
    };
    this.root.addEventListener('pointerup', up);
    this.root.addEventListener('pointerleave', up, true);
    this.root.addEventListener('pointercancel', up);
    this.container.appendChild(this.root);
  }

  open() {
    if (!this.gameState.hasDrivingSim?.()) return;
    this.isOpen = true;
    this.view = 'menu';
    this.root.classList.remove('hidden');
    window.addEventListener('keydown', this._onKey, true);
    window.addEventListener('keyup', this._onKey, true);
    this._loadRecords(this.trackId);
    this.render();
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this._stopRace();
    window.removeEventListener('keydown', this._onKey, true);
    window.removeEventListener('keyup', this._onKey, true);
    this.root.classList.add('hidden');
    this.root.innerHTML = '';
    this.callbacks.onClose?.();
  }

  _handleKey(e) {
    if (!this.isOpen) return;
    const map = { KeyW: 'gas', ArrowUp: 'gas', KeyS: 'brake', ArrowDown: 'brake', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right' };
    if (this.view === 'race' && map[e.code]) {
      this._keys[map[e.code]] = e.type === 'keydown';
      e.preventDefault();
      e.stopPropagation();
    }
    if (e.type === 'keydown' && e.code === 'KeyR' && this.view === 'race') {
      e.preventDefault();
      e.stopPropagation();
      this._resetToTrack();
    }
    if (e.type === 'keydown' && e.code === 'Escape' && this.view === 'race') {
      e.preventDefault();
      e.stopPropagation();
      this._stopRace();
      this.view = 'menu';
      this.render();
    }
  }

  async _loadRecords(trackId) {
    const res = await this.cloudSync?.fetchGameRecords?.(trackId);
    if (res?.ok) {
      this._records[trackId] = res.records;
      if (this.isOpen && this.view === 'menu' && this.trackId === trackId) this.render();
    }
  }

  render() {
    if (!this.isOpen) return;
    const gs = this.gameState;
    if (this.view === 'race') return;
    const st = gs.getSimStatus();
    if (this.view === 'menu') {
      const recs = this._records[this.trackId] || [];
      this.root.innerHTML = `
        <div class="modal-sheet game-sheet race-sheet">
          <div class="modal-header">
            <h2>🏎️ Simulatore di Guida</h2>
            <button type="button" class="modal-close" data-rc="close">✕</button>
          </div>
          <div class="race-tracks">
            ${st.tracks
              .map(
                (t) => `<button type="button" class="race-track ${t.id === this.trackId ? 'active' : ''}" data-rc="track" data-id="${t.id}">
                  <span class="race-track-icon">${t.icon}</span><strong>${esc(t.name)}</strong>
                  <small>${t.best ? `Il tuo giro: ${formatLapTime(t.best)}` : 'Nessun giro ancora'}</small>
                </button>`
              )
              .join('')}
          </div>
          <button type="button" class="btn-primary" data-rc="start">🚦 Parti · ${DRIVING_SIM.laps} giri · ⏱️ +${DRIVING_SIM.minutes}m</button>
          <div class="race-info">
            🎮 <strong>W/S</strong> gas e freno · <strong>A/D</strong> sterzo (anche le frecce) · <strong>Esc</strong> esci. Fuori pista si rallenta.<br>
            💶 Premi oggi ${st.paidLeft > 0 ? `ancora per <strong>${st.paidLeft}</strong> ${st.paidLeft === 1 ? 'gara' : 'gare'}` : 'finiti: si corre per il record'}: ${st.prizes.slice(0, 3).map((p, i) => `${i + 1}° ${formatNum(p)} €`).join(' · ')}
          </div>
          <div class="race-board">
            <div class="race-board-title">🏆 Classifica del gruppo · ${esc(RACE_TRACKS.find((t) => t.id === this.trackId).name)}</div>
            ${
              recs.length
                ? recs
                    .slice(0, 8)
                    .map((r, i) => `<div class="race-board-row"><span>${i + 1}. ${esc(r.username)}</span><strong>${formatLapTime(LAP_TIME_BASE - r.score)}</strong></div>`)
                    .join('')
                : '<div class="race-board-row"><span>Nessun tempo: il primo giro è tuo.</span></div>'
            }
            ${this.cloudSync?.session?.token ? '' : '<div class="race-info">Accedi al Cloud per mettere il tuo tempo in classifica.</div>'}
          </div>
        </div>`;
    } else if (this.view === 'result') {
      const r = this._result;
      this.root.innerHTML = `
        <div class="modal-sheet game-sheet race-sheet">
          <div class="modal-header">
            <h2>${r.position === 1 ? '🏆 Vittoria!' : r.position <= 3 ? `🥈 ${r.position}° posto` : `🏁 ${r.position}° posto`}</h2>
            <button type="button" class="modal-close" data-rc="close">✕</button>
          </div>
          <div class="race-result">
            ${r.order.map((o, i) => `<div class="race-board-row ${o.me ? 'me' : ''}"><span>${i + 1}. ${esc(o.name)}</span></div>`).join('')}
          </div>
          <div class="race-info">⏱️ Giro più veloce: <strong>${formatLapTime(r.bestLap)}</strong>${r.newBest ? ' · 🌟 nuovo record personale!' : ''}<br>
          ${r.prize > 0 ? `💶 Premio: <strong>+${formatNum(r.prize)} €</strong>` : 'Niente premio: oggi hai già corso le gare pagate.'}</div>
          <div class="race-actions">
            <button type="button" class="btn-primary" data-rc="again">🔁 Rigioca</button>
            <button type="button" class="btn-secondary" data-rc="menu">Circuiti e classifica</button>
          </div>
        </div>`;
    }
  }

  // ---------------------------------------------------------------------------------------
  _startRace() {
    this._stopRace();
    this.view = 'race';
    const trackDef = RACE_TRACKS.find((t) => t.id === this.trackId);
    this.root.innerHTML = `
      <div class="race-wrap">
        <canvas class="race-canvas"></canvas>
        <div class="race-hud"></div>
        <div class="race-lights"></div>
        <button type="button" class="race-quit" data-rc="menu" title="Esci">✕</button>
        <button type="button" class="race-restart" data-rc="again" title="Ricomincia la gara">🔁</button>
        <canvas class="race-map" width="170" height="170"></canvas>
        <div class="race-warn"></div>
        <button type="button" class="race-reset" data-rc="reset">↩️ Rimettiti in pista <small>[R]</small></button>
        <div class="race-touch">
          <div class="race-touch-l"><button type="button" data-rk="left">◀</button><button type="button" data-rk="right">▶</button></div>
          <div class="race-touch-r"><button type="button" data-rk="brake">⏬</button><button type="button" data-rk="gas">⏫</button></div>
        </div>
      </div>`;
    const canvas = this.root.querySelector('.race-canvas');
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87c5f0);
    scene.fog = new THREE.Fog(0x87c5f0, 150, 650);
    const camera = new THREE.PerspectiveCamera(68, 1, 0.3, 1200);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x4d7c0f, 1.1));
    const sun = new THREE.DirectionalLight(0xfff5d6, 1.4);
    sun.position.set(100, 200, 60);
    scene.add(sun);

    const T = buildTrack(trackDef);
    this._buildScenery(scene, T);
    this._prepareMap(T);

    const startI = 0;
    const cars = [];
    const gridSlots = BOTS.length + 1;
    const playerSlot = 3; // parti dal 4° posto
    let bi = 0;
    for (let slot = 0; slot < gridSlots; slot += 1) {
      const isMe = slot === playerSlot;
      const def = isMe ? { name: 'Tu', color: PLAYER_COLOR } : BOTS[bi++];
      const mesh = buildCar(def.color);
      scene.add(mesh);
      const back = 8 + slot * 7; // metri dietro la linea
      const u = (SAMPLES - back / T.ds) % SAMPLES;
      const lane = (slot % 2 ? 1 : -1) * T.width * 0.2;
      cars.push({ ...def, me: isMe, mesh, u: u - SAMPLES, lane, v: 0, finished: false, finishTime: 0 });
    }
    const me = cars.find((c) => c.me);
    // Il giocatore guida libero: posizione e direzione vere
    const p0 = this._sampleAt(T, me.u, me.lane);
    Object.assign(me, { x: p0.x, z: p0.z, heading: Math.atan2(p0.tx, p0.tz), idx: Math.floor(((me.u % SAMPLES) + SAMPLES) % SAMPLES), laps: -1, lapStart: 0, lapTimes: [], bestLap: 0, half: false });

    this._race = { renderer, scene, camera, T, cars, me, t: -3.2, last: performance.now(), raf: 0, camPos: null, startI };
    this._keys = {};
    const resize = () => {
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    this._race.resize = resize;
    window.addEventListener('resize', resize);
    const loop = (now) => {
      if (!this._race) return;
      const dt = Math.min(0.05, (now - this._race.last) / 1000);
      this._race.last = now;
      this._step(dt);
      renderer.render(scene, camera);
      if (this._race) this._race.raf = requestAnimationFrame(loop);
    };
    this._race.raf = requestAnimationFrame(loop);
  }

  _stopRace() {
    const r = this._race;
    if (!r) return;
    cancelAnimationFrame(r.raf);
    window.removeEventListener('resize', r.resize);
    r.scene.traverse((o) => {
      o.geometry?.dispose?.();
      if (o.material) [].concat(o.material).forEach((m) => m.dispose?.());
    });
    r.renderer.dispose();
    r.renderer.forceContextLoss?.();
    this._race = null;
  }

  _buildScenery(scene, T) {
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.MeshStandardMaterial({ color: 0x5f9a3a, roughness: 1 }));
    grass.rotation.x = -Math.PI / 2;
    grass.position.y = -0.02;
    scene.add(grass);
    const n = SAMPLES;
    const road = [];
    const kerb = [];
    const kerbCol = [];
    const w = T.width / 2;
    for (let i = 0; i <= n; i += 1) {
      const p = T.samples[i % n];
      const t = T.tangents[i % n];
      const sx = t.z;
      const sz = -t.x;
      road.push(p.x + sx * w, 0.02, p.z + sz * w, p.x - sx * w, 0.02, p.z - sz * w);
      const red = Math.floor(i / 3) % 2 === 0;
      for (const side of [1, -1]) {
        kerb.push(p.x + sx * w * side, 0.04, p.z + sz * w * side, p.x + sx * (w + 1.2) * side, 0.04, p.z + sz * (w + 1.2) * side);
        const c = red ? [0.86, 0.15, 0.15] : [0.97, 0.97, 0.97];
        kerbCol.push(...c, ...c);
      }
    }
    const ribbon = (arr, stride, colors) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
      if (colors) geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      const idx = [];
      const per = stride; // coppie per campione
      for (let i = 0; i < n; i += 1) {
        for (let s = 0; s < per; s += 1) {
          const a = (i * per + s) * 2;
          const b = ((i + 1) * per + s) * 2;
          idx.push(a, b, a + 1, a + 1, b, b + 1);
        }
      }
      geo.setIndex(idx);
      geo.computeVertexNormals();
      return geo;
    };
    const roadMesh = new THREE.Mesh(ribbon(road, 1), new THREE.MeshStandardMaterial({ color: 0x3a3d44, roughness: 0.9, side: THREE.DoubleSide }));
    scene.add(roadMesh);
    const kerbMesh = new THREE.Mesh(ribbon(kerb, 2, kerbCol), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }));
    scene.add(kerbMesh);
    // Linea del via a scacchi
    const chk = document.createElement('canvas');
    chk.width = 64;
    chk.height = 16;
    const cx = chk.getContext('2d');
    for (let y = 0; y < 2; y += 1) for (let x = 0; x < 8; x += 1) {
      cx.fillStyle = (x + y) % 2 ? '#111' : '#fff';
      cx.fillRect(x * 8, y * 8, 8, 8);
    }
    const chkTex = new THREE.CanvasTexture(chk);
    const p0 = T.samples[0];
    const t0 = T.tangents[0];
    const startG = new THREE.Group();
    startG.position.set(p0.x, 0, p0.z);
    startG.rotation.y = Math.atan2(t0.x, t0.z); // Z locale = verso di marcia
    scene.add(startG);
    const line = new THREE.Mesh(new THREE.PlaneGeometry(T.width, 2.4), new THREE.MeshBasicMaterial({ map: chkTex }));
    line.rotation.x = -Math.PI / 2;
    line.position.y = 0.05;
    startG.add(line);
    // Portale del via e tribune lungo il rettilineo
    const gantryM = new THREE.MeshStandardMaterial({ color: 0x111827 });
    const gantry = new THREE.Mesh(new THREE.BoxGeometry(T.width + 4, 1.2, 0.6), gantryM);
    gantry.position.y = 6;
    startG.add(gantry);
    for (const s of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6.6, 0.5), gantryM);
      post.position.set(s * (T.width / 2 + 1.8), 3.3, 0);
      startG.add(post);
    }
    for (let i = 0; i < 5; i += 1) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.8 }));
      lamp.position.set((i - 2) * 1.1, 6, -0.35);
      startG.add(lamp);
    }
    const standM = new THREE.MeshStandardMaterial({ color: 0x9ca3af, flatShading: true });
    const crowdCols = [0xef4444, 0x3b82f6, 0xfacc15, 0xf8fafc, 0x22c55e].map((c) => new THREE.MeshStandardMaterial({ color: c, flatShading: true }));
    for (let k = -3; k <= 3; k += 1) {
      const i = (k * 14 + n) % n;
      const p = T.samples[i];
      const t = T.tangents[i];
      const off = T.width / 2 + 9;
      const stand = new THREE.Mesh(new THREE.BoxGeometry(12, 4, 6), standM);
      stand.position.set(p.x + t.z * off, 2, p.z - t.x * off);
      stand.rotation.y = Math.atan2(t.x, t.z);
      scene.add(stand);
      for (let c = 0; c < 10; c += 1) {
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.8, 0.6), crowdCols[(c + k + 7) % crowdCols.length]);
        head.position.set((c - 4.5) * 1.1, 2.4 + (c % 2) * 0.8, (c % 2) * 1.4 - 0.7);
        stand.add(head);
      }
    }
    // Alberi lontani dalla pista
    const trunkM = new THREE.MeshStandardMaterial({ color: 0x5b3a1e, flatShading: true });
    const leafM = new THREE.MeshStandardMaterial({ color: 0x24502c, flatShading: true });
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const bbox = new THREE.Box3().setFromPoints(T.samples);
    for (let k = 0; k < 260; k += 1) {
      const x = bbox.min.x - 120 + rnd() * (bbox.max.x - bbox.min.x + 240);
      const z = bbox.min.z - 120 + rnd() * (bbox.max.z - bbox.min.z + 240);
      let near = Infinity;
      for (let i = 0; i < n; i += 6) near = Math.min(near, Math.hypot(T.samples[i].x - x, T.samples[i].z - z));
      if (near < T.width / 2 + 10) continue;
      const tree = new THREE.Group();
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.4, 2, 6), trunkM);
      tr.position.y = 1;
      const cr = new THREE.Mesh(new THREE.ConeGeometry(2 + rnd() * 1.5, 7 + rnd() * 4, 7), leafM);
      cr.position.y = 6;
      tree.add(tr, cr);
      tree.position.set(x, 0, z);
      scene.add(tree);
    }
    // Montagne sullo sfondo
    const mountM = new THREE.MeshStandardMaterial({ color: 0x6b7a8f, flatShading: true });
    for (let k = 0; k < 10; k += 1) {
      const a = (k / 10) * Math.PI * 2;
      const h = 80 + (k % 3) * 40;
      const m = new THREE.Mesh(new THREE.ConeGeometry(90, h, 5), mountM);
      m.position.set(Math.cos(a) * 700, h / 2 - 5, Math.sin(a) * 700);
      scene.add(m);
    }
  }

  _sampleAt(T, u, lane = 0) {
    const n = SAMPLES;
    const uu = ((u % n) + n) % n;
    const i = Math.floor(uu);
    const f = uu - i;
    const a = T.samples[i];
    const b = T.samples[(i + 1) % n];
    const t = T.tangents[i];
    const x = a.x + (b.x - a.x) * f + t.z * lane;
    const z = a.z + (b.z - a.z) * f - t.x * lane;
    return { x, z, tx: t.x, tz: t.z };
  }

  _nearestIdx(T, x, z, from) {
    let best = from;
    let bd = Infinity;
    for (let k = -15; k <= 40; k += 1) {
      const i = (from + k + SAMPLES) % SAMPLES;
      const p = T.samples[i];
      const d = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    return { idx: best, dist: Math.sqrt(bd) };
  }

  _botTarget(T, car) {
    const n = SAMPLES;
    const i0 = Math.floor(((car.u % n) + n) % n);
    const brake = 24;
    let target = car.vmax;
    const look = Math.ceil(170 / T.ds);
    for (let k = 0; k < look; k += 2) {
      const i = (i0 + k) % n;
      const kap = Math.max(1e-4, T.curv[i]);
      const vc = Math.sqrt(car.alat / kap);
      const dist = k * T.ds;
      target = Math.min(target, Math.sqrt(vc * vc + 2 * brake * dist));
    }
    return target;
  }

  _step(dt) {
    const r = this._race;
    const { T, cars, me, camera } = r;
    r.t += dt;
    const started = r.t >= 0;
    const n = SAMPLES;
    // --- Giocatore ---
    if (started && !me.finished) {
      const k = this._keys;
      const vmaxNow = me.off ? PLAYER.offVmax : PLAYER.vmax;
      if (k.gas) me.v += PLAYER.accel * dt * Math.max(0, 1 - (me.v / vmaxNow) ** 2);
      if (k.brake) me.v -= (me.v > 0 ? PLAYER.brake : 6) * dt;
      if (!k.gas && !k.brake) me.v -= Math.sign(me.v) * 5 * dt;
      if (me.v > vmaxNow) me.v -= (me.v - vmaxNow) * 2.2 * dt;
      me.v = Math.max(-8, Math.min(PLAYER.vmax, me.v));
      const steer = (k.left ? 1 : 0) - (k.right ? 1 : 0);
      if (steer && Math.abs(me.v) > 0.5) {
        const maxYaw = Math.min(Math.abs(me.v) * Math.tan(0.45) / PLAYER.wheelbase, PLAYER.alat / Math.max(6, Math.abs(me.v)));
        me.heading += steer * maxYaw * Math.sign(me.v) * dt;
      }
    } else if (me.finished) {
      me.v = Math.max(0, me.v - 10 * dt);
    }
    me.x += Math.sin(me.heading) * me.v * dt;
    me.z += Math.cos(me.heading) * me.v * dt;
    const near = this._nearestIdx(T, me.x, me.z, me.idx);
    me.off = near.dist > T.width / 2 + 0.8;
    // Muro morbido lontano dalla pista
    if (near.dist > T.width / 2 + 16) {
      const p = T.samples[near.idx];
      const f = (near.dist - (T.width / 2 + 16)) / near.dist;
      me.x -= (me.x - p.x) * f;
      me.z -= (me.z - p.z) * f;
      me.v *= 0.96;
    }
    // Giri: si conta passando dalla fine all'inizio, solo dopo aver fatto metà pista
    if (near.idx > n * 0.45 && near.idx < n * 0.55) me.half = true;
    if (me.idx > n * 0.9 && near.idx < n * 0.1) {
      if (me.laps < 0) {
        me.laps = 0;
        me.lapStart = r.t;
      } else if (me.half) {
        const lap = (r.t - me.lapStart) * 1000;
        me.lapTimes.push(lap);
        if (!me.bestLap || lap < me.bestLap) me.bestLap = lap;
        me.laps += 1;
        me.lapStart = r.t;
        if (me.laps >= DRIVING_SIM.laps && !me.finished) {
          me.finished = true;
          me.finishTime = r.t;
          this._onPlayerFinish();
        }
      }
      me.half = false;
    } else if (me.idx < n * 0.1 && near.idx > n * 0.9 && me.laps >= 0) {
      me.laps = Math.max(-1, me.laps - 1); // tornato indietro sulla linea
    }
    // Contromano: guidi contro il verso della pista per più di un attimo
    const tan = T.tangents[near.idx];
    const along = Math.sin(me.heading) * tan.x + Math.cos(me.heading) * tan.z;
    if (started && !me.finished && along < -0.3 && Math.abs(me.v) > 3) me.wrong = (me.wrong || 0) + dt;
    else me.wrong = Math.max(0, (me.wrong || 0) - dt * 2);
    me.lost = started && !me.finished && near.dist > T.width / 2 + 6;
    me.idx = near.idx;
    me.u = Math.max(me.laps, 0) * n + near.idx + (me.laps < 0 ? -n : 0);
    me.mesh.position.set(me.x, 0, me.z);
    me.mesh.rotation.y = me.heading;

    // --- Avversari ---
    for (const c of cars) {
      if (c.me) continue;
      if (started) {
        let target = this._botTarget(T, c);
        // Non tamponare chi sta davanti nella stessa corsia
        for (const o of cars) {
          if (o === c) continue;
          const du = (o.u - c.u) * T.ds;
          if (du > 0 && du < 9 && Math.abs((o.lane ?? 0) - c.lane) < 2.4) {
            target = Math.min(target, (o.v || 0) - 0.5);
            c.lane += (c.lane > 0 ? -1 : 1) * dt * 0.8;
          }
        }
        const acc = target > c.v ? 11 : 24;
        c.v += Math.max(-acc * dt, Math.min(acc * dt, target - c.v));
        c.v = Math.max(0, c.v);
        c.u += (c.v * dt) / T.ds;
        c.lane = Math.max(-T.width * 0.35, Math.min(T.width * 0.35, c.lane));
        if (!c.finished && c.u >= DRIVING_SIM.laps * n) {
          c.finished = true;
          c.finishTime = r.t;
        }
      }
      const p = this._sampleAt(T, c.u, c.lane);
      c.x = p.x;
      c.z = p.z;
      c.mesh.position.set(p.x, 0, p.z);
      c.mesh.rotation.y = Math.atan2(p.tx, p.tz);
      // Contatto col giocatore: ci si spinge e si rallenta
      const d = Math.hypot(me.x - c.x, me.z - c.z);
      if (d < 2.3 && d > 0.01) {
        const push = (2.3 - d) / d;
        me.x += (me.x - c.x) * push * 0.7;
        me.z += (me.z - c.z) * push * 0.7;
        me.v *= 0.985;
        c.v *= 0.99;
      }
    }

    // --- Telecamera ---
    const fx = Math.sin(me.heading);
    const fz = Math.cos(me.heading);
    const want = new THREE.Vector3(me.x - fx * 7.5, 3.1, me.z - fz * 7.5);
    if (!r.camPos) r.camPos = want.clone();
    r.camPos.lerp(want, Math.min(1, dt * 6));
    camera.position.copy(r.camPos);
    camera.lookAt(me.x + fx * 6, 1.1, me.z + fz * 6);

    this._drawHud();
    this._drawMap();
  }

  /** Ti rimette al centro della pista, nel verso giusto, fermo (si perde solo il tempo). */
  _resetToTrack() {
    const r = this._race;
    if (!r || r.t < 0 || r.me.finished) return;
    const me = r.me;
    const p = r.T.samples[me.idx];
    const t = r.T.tangents[me.idx];
    me.x = p.x;
    me.z = p.z;
    me.heading = Math.atan2(t.x, t.z);
    me.v = 0;
    me.wrong = 0;
    r.camPos = null;
  }

  /** Disegna una volta il tracciato della minimappa; poi a ogni frame si aggiungono solo i pallini. */
  _prepareMap(T) {
    const canvas = this.root.querySelector('.race-map');
    if (!canvas) return;
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const p of T.samples) {
      minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
      minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z);
    }
    const size = canvas.width;
    const pad = 14;
    const scale = (size - pad * 2) / Math.max(maxX - minX, maxZ - minZ);
    const ox = (size - (maxX - minX) * scale) / 2;
    const oz = (size - (maxZ - minZ) * scale) / 2;
    const toMap = (x, z) => [ox + (x - minX) * scale, oz + (z - minZ) * scale];
    const bg = document.createElement('canvas');
    bg.width = bg.height = size;
    const g = bg.getContext('2d');
    g.lineJoin = 'round';
    g.beginPath();
    T.samples.forEach((p, i) => {
      const [x, y] = toMap(p.x, p.z);
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    });
    g.closePath();
    g.strokeStyle = 'rgba(255,255,255,0.85)';
    g.lineWidth = 6;
    g.stroke();
    g.strokeStyle = '#374151';
    g.lineWidth = 3.5;
    g.stroke();
    const [sx, sy] = toMap(T.samples[0].x, T.samples[0].z);
    g.fillStyle = '#facc15';
    g.fillRect(sx - 4, sy - 4, 8, 8);
    this._map = { canvas, ctx: canvas.getContext('2d'), bg, toMap };
  }

  _drawMap() {
    const m = this._map;
    const r = this._race;
    if (!m || !r) return;
    const { ctx } = m;
    ctx.clearRect(0, 0, m.canvas.width, m.canvas.height);
    ctx.drawImage(m.bg, 0, 0);
    for (const c of r.cars) {
      if (c.me) continue;
      const [x, y] = m.toMap(c.x ?? 0, c.z ?? 0);
      ctx.fillStyle = '#' + c.color.toString(16).padStart(6, '0');
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    const [x, y] = m.toMap(r.me.x, r.me.z);
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  _position() {
    const { cars, me } = this._race;
    const ahead = cars.filter((c) => !c.me && (c.finished ? !me.finished || c.finishTime < me.finishTime : c.u > me.u)).length;
    return ahead + 1;
  }

  _drawHud() {
    const r = this._race;
    const hud = this.root.querySelector('.race-hud');
    const lights = this.root.querySelector('.race-lights');
    if (!hud) return;
    const me = r.me;
    const lapNow = me.laps >= 0 && !me.finished ? (r.t - me.lapStart) * 1000 : 0;
    hud.innerHTML = `
      <div><small>POS</small><strong>${this._position()}/${r.cars.length}</strong></div>
      <div><small>GIRO</small><strong>${Math.min(DRIVING_SIM.laps, Math.max(1, me.laps + 1))}/${DRIVING_SIM.laps}</strong></div>
      <div><small>TEMPO</small><strong>${formatLapTime(lapNow)}</strong></div>
      <div><small>MIGLIORE</small><strong>${me.bestLap ? formatLapTime(me.bestLap) : '—'}</strong></div>
      <div><small>KM/H</small><strong>${Math.round(Math.abs(me.v) * 3.6)}</strong></div>
      ${me.off ? '<div class="race-off">FUORI PISTA</div>' : ''}`;
    const warn = this.root.querySelector('.race-warn');
    const wrongWay = (me.wrong || 0) > 0.8;
    const warnText = wrongWay ? '⛔ CONTROMANO · premi R per rimetterti in pista' : me.lost ? '🌾 Sei fuori strada · premi R per rimetterti in pista' : '';
    if (warn && warn.dataset.text !== warnText) {
      warn.dataset.text = warnText;
      warn.textContent = warnText;
      warn.style.display = warnText ? 'block' : 'none';
    }
    const resetBtn = this.root.querySelector('.race-reset');
    if (resetBtn) resetBtn.classList.toggle('hot', Boolean(warnText));
    if (r.t < 0) {
      const on = Math.min(5, Math.floor((r.t + 3.2) / 0.6) + 1);
      lights.innerHTML = Array.from({ length: 5 }, (_, i) => `<span class="${i < on ? 'on' : ''}"></span>`).join('');
      lights.style.display = 'flex';
    } else if (r.t < 1.2) {
      lights.innerHTML = '<strong>VIA!</strong>';
    } else lights.style.display = 'none';
  }

  _onPlayerFinish() {
    const r = this._race;
    const me = r.me;
    const position = this._position();
    const gs = this.gameState;
    const res = gs.finishSimRace({ trackId: this.trackId, position, bestLapMs: me.bestLap });
    const order = [...r.cars]
      .sort((a, b) => {
        const fa = a.finished ? a.finishTime : Infinity;
        const fb = b.finished ? b.finishTime : Infinity;
        if (fa !== fb) return fa - fb;
        return b.u - a.u;
      })
      .map((c) => ({ name: c.name, me: c.me }));
    this._result = { position, bestLap: me.bestLap, prize: res.prize || 0, newBest: res.newBest, order };
    if (me.bestLap > 0 && me.bestLap < LAP_TIME_BASE) {
      this.cloudSync?.submitGameRecord?.(this.trackId, LAP_TIME_BASE - Math.round(me.bestLap), formatLapTime(me.bestLap));
    }
    setTimeout(() => {
      if (!this._race) return;
      this._stopRace();
      this.view = 'result';
      this.render();
    }, 2200);
  }
}
