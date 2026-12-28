import * as THREE from 'three';
import { SHOOTER, getShooterWeapon } from '../game/LifeCatalog.js';
import { buildPerson } from '../game/entities/MaffucciZone.js';
import { formatNum } from '../game/utils/MoneyFormat.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

// === COMMANDO VERSILIA (v5.59.0) ===
// Sparatutto in prima persona al PC del Berò: ondate di soldati in un deposito di serre, armi da
// comprare nell'Armeria. Mouse per mirare (il puntatore si blocca cliccando), WASD, Shift corri,
// R ricarica, 1–5 cambia arma. Scena Three.js propria, creata all'apertura e buttata via alla fine.

const ARENA = 34; // mezza larghezza
const EYE = 1.6;

export class ShooterModal {
  constructor(container, gameState, cloudSync, callbacks = {}) {
    this.container = container;
    this.gameState = gameState;
    this.cloudSync = cloudSync;
    this.callbacks = callbacks;
    this.root = null;
    this.isOpen = false;
    this.view = 'menu';
    this._g = null;
    this._keys = {};
    this._onKey = (e) => this._handleKey(e);
    this._onMouse = (e) => this._handleMouse(e);
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.root.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-sh]');
      if (!btn || btn.disabled) return;
      const gs = this.gameState;
      const act = btn.dataset.sh;
      if (act === 'close') this.close();
      else if (act === 'buy') {
        const res = gs.buyShooterWeapon(btn.dataset.id);
        if (!res.ok && res.message) gs.notify(res.message, 'error');
        this.render();
      } else if (act === 'equip') {
        gs.equipShooterWeapon(btn.dataset.id);
        this.render();
      } else if (act === 'play') this._start();
      else if (act === 'pause') this._setPaused(true);
      else if (act === 'resume') this._setPaused(false);
      else if (act === 'quit') this._endMatch();
      else if (act === 'menu') {
        this._stop();
        this.view = 'menu';
        this.render();
      }
    });
    this.container.appendChild(this.root);
  }

  open() {
    this.isOpen = true;
    this.view = 'menu';
    this.root.classList.remove('hidden');
    window.addEventListener('keydown', this._onKey, true);
    window.addEventListener('keyup', this._onKey, true);
    this.render();
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this._stop();
    window.removeEventListener('keydown', this._onKey, true);
    window.removeEventListener('keyup', this._onKey, true);
    this.root.classList.add('hidden');
    this.root.innerHTML = '';
    this.callbacks.onClose?.();
  }

  render() {
    if (!this.isOpen || this.view === 'game') return;
    const gs = this.gameState;
    const st = gs.getShooterStatus();
    if (this.view === 'menu') {
      this.root.innerHTML = `
        <div class="modal-sheet game-sheet shooter-sheet">
          <div class="modal-header">
            <h2>🎯 ${esc(SHOOTER.name)}</h2>
            <button type="button" class="modal-close" data-sh="close">✕</button>
          </div>
          <button type="button" class="btn-primary" data-sh="play">▶️ Gioca · ⏱️ +${SHOOTER.minutes}m · ${getShooterWeapon(st.equipped).icon} ${esc(getShooterWeapon(st.equipped).name)}</button>
          <div class="race-info">
            🖱️ Clicca nel gioco per bloccare il mouse · <strong>WASD</strong> muoviti · <strong>Shift</strong> corri · <strong>Click</strong> spara · <strong>R</strong> ricarica · <strong>1–5</strong> armi · <strong>Esc</strong> esci<br>
            🏅 Miglior partita: <strong>${st.bestWave}</strong> ondate · ${formatNum(st.kills)} nemici abbattuti<br>
            💶 ${st.paidLeft > 0 ? `+${formatNum(st.wavePrize)} € a ondata superata, ancora per ${st.paidLeft} ${st.paidLeft === 1 ? 'partita' : 'partite'} oggi` : 'Premi di oggi finiti: si gioca per il record'}
          </div>
          <div class="shooter-armory">
            <div class="race-board-title">🔫 Armeria</div>
            ${st.weaponsList
              .map(
                (w, i) => `<div class="shooter-weapon ${st.equipped === w.id ? 'equipped' : ''}">
                  <span>${w.icon} <strong>${esc(w.name)}</strong> <small>[${i + 1}] danno ${w.damage}${w.pellets > 1 ? `×${w.pellets}` : ''} · ${w.auto ? 'automatica' : 'colpo singolo'} · caricatore ${w.mag}</small></span>
                  ${
                    w.owned
                      ? st.equipped === w.id
                        ? '<em>In mano</em>'
                        : `<button type="button" class="stake-btn" data-sh="equip" data-id="${w.id}">Impugna</button>`
                      : `<button type="button" class="stake-btn" data-sh="buy" data-id="${w.id}" ${gs.money >= w.price ? '' : 'disabled'}>${formatNum(w.price)} €</button>`
                  }
                </div>`
              )
              .join('')}
          </div>
        </div>`;
    } else if (this.view === 'result') {
      const r = this._result;
      this.root.innerHTML = `
        <div class="modal-sheet game-sheet shooter-sheet">
          <div class="modal-header">
            <h2>💀 Missione finita</h2>
            <button type="button" class="modal-close" data-sh="close">✕</button>
          </div>
          <div class="race-info">🌊 Ondate superate: <strong>${r.waves}</strong>${r.newBest ? ' · 🌟 nuovo record!' : ''}<br>
          🎯 Nemici abbattuti: <strong>${r.kills}</strong> · Colpi a segno: <strong>${r.accuracy}</strong><br>
          ${r.prize > 0 ? `💶 Premio: <strong>+${formatNum(r.prize)} €</strong>` : r.waves > 0 ? 'Niente premio: oggi hai già giocato le partite pagate.' : 'Niente premio: supera almeno un’ondata.'}</div>
          <div class="race-actions">
            <button type="button" class="btn-primary" data-sh="play">🔁 Rigioca</button>
            <button type="button" class="btn-secondary" data-sh="menu">Armeria</button>
          </div>
        </div>`;
    }
  }

  // -----------------------------------------------------------------------------------------
  _start() {
    this._stop();
    this.view = 'game';
    this.root.innerHTML = `
      <div class="race-wrap shooter-wrap">
        <canvas class="race-canvas"></canvas>
        <div class="shooter-cross"></div>
        <div class="shooter-hit"></div>
        <div class="shooter-dmg"></div>
        <div class="shooter-hud"></div>
        <div class="shooter-msg"></div>
        <canvas class="shooter-radar" width="130" height="130"></canvas>
        <button type="button" class="race-quit" data-sh="pause" title="Pausa">⏸</button>
        <div class="shooter-pause">
          <div class="shooter-pause-box">
            <h2>⏸ Pausa</h2>
            <p>I nemici ti aspettano. Uscendo la partita finisce e conta le ondate superate.</p>
            <button type="button" class="btn-primary" data-sh="resume">▶️ Riprendi</button>
            <button type="button" class="btn-secondary" data-sh="quit">🏳️ Esci dalla partita</button>
          </div>
        </div>
        <div class="shooter-touch">
          <div class="shooter-stick"><span></span></div>
          <button type="button" class="shooter-fire">🔫</button>
          <button type="button" class="shooter-reload">R</button>
        </div>
      </div>`;
    const canvas = this.root.querySelector('.race-canvas');
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xa7c7e7);
    scene.fog = new THREE.Fog(0xa7c7e7, 30, 110);
    const camera = new THREE.PerspectiveCamera(72, 1, 0.05, 300);
    camera.rotation.order = 'YXZ';
    scene.add(new THREE.HemisphereLight(0xffffff, 0x6b5a3a, 1.05));
    const sun = new THREE.DirectionalLight(0xfff1d6, 1.3);
    sun.position.set(30, 60, 20);
    scene.add(sun);
    scene.add(camera);
    const covers = this._buildArena(scene);
    const gun = this._buildGun();
    camera.add(gun);

    const st = this.gameState.getShooterStatus();
    const owned = st.weaponsList.filter((w) => w.owned).map((w) => w.id);
    const ammo = {};
    const reserve = {};
    for (const id of owned) {
      ammo[id] = getShooterWeapon(id).mag;
      reserve[id] = id === 'pistol' ? Infinity : getShooterWeapon(id).mag * 4; // la pistola non resta mai a secco
    }
    this._g = {
      renderer,
      scene,
      camera,
      covers,
      gun,
      owned,
      weapon: getShooterWeapon(st.equipped),
      ammo,
      reserve,
      paused: false,
      hadLock: false,
      pickups: [],
      reloading: 0,
      cooldown: 0,
      pos: new THREE.Vector3(0, 0, ARENA - 4),
      yaw: 0,
      pitch: 0,
      hp: SHOOTER.maxHp,
      lastHurt: -10,
      wave: 0,
      kills: 0,
      shots: 0,
      hits: 0,
      enemies: [],
      t: 0,
      nextWaveAt: 1.5,
      firing: false,
      recoil: 0,
      flash: 0,
      over: false,
      last: performance.now(),
      raf: 0,
      ray: new THREE.Raycaster(),
      touchMove: { x: 0, y: 0 },
    };
    const resize = () => {
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    this._g.resize = resize;
    window.addEventListener('resize', resize);
    canvas.addEventListener('mousedown', this._onMouse);
    window.addEventListener('mouseup', this._onMouse);
    document.addEventListener('mousemove', this._onMouse);
    canvas.addEventListener('click', () => {
      if (!this._g?.paused) canvas.requestPointerLock?.();
    });
    // Esc del browser toglie il mouse: la partita va in pausa invece di finire
    this._onLockChange = () => {
      const gg = this._g;
      if (!gg || gg.over) return;
      if (document.pointerLockElement) gg.hadLock = true;
      else if (gg.hadLock) this._setPaused(true);
    };
    document.addEventListener('pointerlockchange', this._onLockChange);
    this._installTouch();
    const loop = (now) => {
      const g = this._g;
      if (!g) return;
      const dt = Math.min(0.05, (now - g.last) / 1000);
      g.last = now;
      this._step(dt);
      renderer.render(scene, camera);
      if (this._g) this._g.raf = requestAnimationFrame(loop);
    };
    this._g.raf = requestAnimationFrame(loop);
  }

  _stop() {
    const g = this._g;
    if (!g) return;
    cancelAnimationFrame(g.raf);
    window.removeEventListener('resize', g.resize);
    window.removeEventListener('mouseup', this._onMouse);
    document.removeEventListener('mousemove', this._onMouse);
    document.removeEventListener('pointerlockchange', this._onLockChange);
    if (document.pointerLockElement) document.exitPointerLock?.();
    g.scene.traverse((o) => {
      o.geometry?.dispose?.();
      if (o.material) [].concat(o.material).forEach((m) => m.dispose?.());
    });
    g.renderer.dispose();
    g.renderer.forceContextLoss?.();
    this._g = null;
    this._keys = {};
  }

  _installTouch() {
    const wrap = this.root.querySelector('.shooter-touch');
    if (!wrap) return;
    const g = this._g;
    const stick = wrap.querySelector('.shooter-stick');
    const knob = stick.querySelector('span');
    let stickId = null;
    let aimId = null;
    let aimLast = null;
    stick.addEventListener('pointerdown', (e) => {
      stickId = e.pointerId;
      stick.setPointerCapture(e.pointerId);
    });
    stick.addEventListener('pointermove', (e) => {
      if (e.pointerId !== stickId) return;
      const r = stick.getBoundingClientRect();
      const x = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 2)));
      const y = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height / 2)));
      g.touchMove = { x, y };
      knob.style.transform = `translate(${x * 30}px, ${y * 30}px)`;
    });
    const endStick = () => {
      stickId = null;
      g.touchMove = { x: 0, y: 0 };
      knob.style.transform = '';
    };
    stick.addEventListener('pointerup', endStick);
    stick.addEventListener('pointercancel', endStick);
    const fire = wrap.querySelector('.shooter-fire');
    fire.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      g.firing = true;
      this._tryFire(true);
    });
    fire.addEventListener('pointerup', () => (g.firing = false));
    wrap.querySelector('.shooter-reload').addEventListener('pointerdown', () => this._reload());
    const canvas = this.root.querySelector('.race-canvas');
    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') return;
      aimId = e.pointerId;
      aimLast = { x: e.clientX, y: e.clientY };
    });
    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerId !== aimId || !aimLast) return;
      g.yaw -= (e.clientX - aimLast.x) * 0.006;
      g.pitch = Math.max(-1.3, Math.min(1.3, g.pitch - (e.clientY - aimLast.y) * 0.006));
      aimLast = { x: e.clientX, y: e.clientY };
    });
    canvas.addEventListener('pointerup', (e) => {
      if (e.pointerId === aimId) aimId = null;
    });
  }

  _handleKey(e) {
    if (!this.isOpen || this.view !== 'game') return;
    const g = this._g;
    if (!g) return;
    const down = e.type === 'keydown';
    if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      this._keys[e.code] = down;
      e.preventDefault();
      e.stopPropagation();
    }
    if (down && e.code === 'KeyR') {
      this._reload();
      e.stopPropagation();
    }
    if (down && /^Digit[1-5]$/.test(e.code)) {
      const ids = ['pistol', 'smg', 'shotgun', 'rifle', 'sniper'];
      const id = ids[Number(e.code.slice(5)) - 1];
      if (g.owned.includes(id)) {
        g.weapon = getShooterWeapon(id);
        g.reloading = 0;
        g.cooldown = 0.3;
        this.gameState.equipShooterWeapon(id);
      }
      e.stopPropagation();
    }
    if (down && e.code === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      if (document.pointerLockElement) document.exitPointerLock?.();
      else this._setPaused(!g.paused);
    }
    if (down && e.code === 'KeyP') e.stopPropagation();
    if (down && e.code === 'Tab') {
      e.preventDefault();
      e.stopPropagation();
    }
  }

  _handleMouse(e) {
    const g = this._g;
    if (!g) return;
    if (e.type === 'mousemove' && document.pointerLockElement) {
      g.yaw -= e.movementX * 0.0022;
      g.pitch = Math.max(-1.3, Math.min(1.3, g.pitch - e.movementY * 0.0022));
    } else if (e.type === 'mousedown' && e.button === 0 && document.pointerLockElement) {
      g.firing = true;
      this._tryFire(true);
    } else if (e.type === 'mouseup' && e.button === 0) {
      g.firing = false;
    }
  }

  _buildArena(scene) {
    const covers = [];
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(ARENA * 2 + 20, ARENA * 2 + 20), new THREE.MeshStandardMaterial({ color: 0xa8916b, roughness: 1 }));
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);
    const wallM = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.8, flatShading: true });
    for (const [x, z, w, d] of [[0, -ARENA - 0.5, ARENA * 2 + 2, 1], [0, ARENA + 0.5, ARENA * 2 + 2, 1], [-ARENA - 0.5, 0, 1, ARENA * 2 + 2], [ARENA + 0.5, 0, 1, ARENA * 2 + 2]]) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, 4, d), wallM);
      m.position.set(x, 2, z);
      scene.add(m);
    }
    const crateM = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.9, flatShading: true });
    const contM = [0x166534, 0x1e3a8a, 0xb91c1c, 0xa16207].map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, flatShading: true }));
    const add = (x, z, w, h, d, m) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      b.position.set(x, h / 2, z);
      scene.add(b);
      covers.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, h, mesh: b });
    };
    // Container, casse e bancali: coperture sparse ma simmetriche
    const layout = [
      [-18, -18, 12, 3, 3, 0], [18, -18, 12, 3, 3, 1], [-18, 18, 3, 3, 12, 2], [18, 18, 3, 3, 12, 3],
      [0, -8, 6, 2.4, 2, 0], [0, 10, 2, 2.4, 6, 1], [-10, 2, 2, 1.2, 2, -1], [10, 2, 2, 1.2, 2, -1],
      [-24, 0, 2, 1.2, 6, -1], [24, 0, 2, 1.2, 6, -1], [-6, 22, 2, 1.2, 2, -1], [6, -22, 2, 1.2, 2, -1],
      [-12, -28, 2, 1.2, 2, -1], [12, 28, 2, 1.2, 2, -1], [-28, -10, 2, 2.4, 2, -1], [28, 12, 2, 2.4, 2, -1],
    ];
    for (const [x, z, w, h, d, ci] of layout) add(x, z, w, h, d, ci < 0 ? crateM : contM[ci]);
    // Serre sullo sfondo (solo scena)
    const glass = new THREE.MeshStandardMaterial({ color: 0xd6f5ff, transparent: true, opacity: 0.35, roughness: 0.1 });
    for (const x of [-40, 0, 40]) {
      const gh = new THREE.Mesh(new THREE.BoxGeometry(30, 7, 14), glass);
      gh.position.set(x, 3.5, -ARENA - 14);
      scene.add(gh);
    }
    return covers;
  }

  _buildGun() {
    const g = new THREE.Group();
    const m = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.5, metalness: 0.5 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 0.5), m);
    body.position.set(0, 0, -0.25);
    g.add(body);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.16, 0.08), m);
    grip.position.set(0, -0.12, -0.08);
    grip.rotation.x = 0.3;
    g.add(grip);
    const flash = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
    flash.position.set(0, 0.01, -0.55);
    flash.visible = false;
    g.add(flash);
    g.userData.flash = flash;
    g.userData.body = body;
    g.scale.setScalar(0.55);
    g.position.set(0.22, -0.2, -0.35);
    return g;
  }

  _spawnWave() {
    const g = this._g;
    g.wave += 1;
    const count = 3 + g.wave * 2;
    const shirts = [0x4d5d3a, 0x6b5b3a, 0x3f4f2f, 0x52525b];
    for (let i = 0; i < count; i += 1) {
      const npc = buildPerson({ shirt: shirts[i % shirts.length], pants: 0x3f3f2f, hair: 0x111827 });
      // Elmetto e fucile
      const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3f4f2f }));
      helmet.position.y = 0.04;
      npc.userData.head.add(helmet);
      const rifle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.7), new THREE.MeshStandardMaterial({ color: 0x111827 }));
      rifle.position.set(0.2, 1.15, 0.35);
      npc.add(rifle);
      const side = i % 4;
      const along = (Math.random() * 2 - 1) * (ARENA - 4);
      const pos = side === 0 ? [along, -ARENA + 2] : side === 1 ? [ARENA - 2, along] : side === 2 ? [-ARENA + 2, along] : [along, -ARENA + 6];
      npc.position.set(pos[0], 0, pos[1]);
      g.scene.add(npc);
      g.enemies.push({ npc, hp: 70 + g.wave * 12, cool: 1.5 + Math.random() * 2, speed: 2.2 + Math.random() * 0.8 + g.wave * 0.08, strafe: Math.random() < 0.5 ? 1 : -1, dead: 0 });
    }
    this._msg(`🌊 Ondata ${g.wave}`);
  }

  _msg(text) {
    const el = this.root.querySelector('.shooter-msg');
    if (!el) return;
    el.textContent = text;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
  }

  _collide(p, r = 0.35) {
    const g = this._g;
    p.x = Math.max(-ARENA + r, Math.min(ARENA - r, p.x));
    p.z = Math.max(-ARENA + r, Math.min(ARENA - r, p.z));
    for (const b of g.covers) {
      const cx = Math.max(b.minX, Math.min(p.x, b.maxX));
      const cz = Math.max(b.minZ, Math.min(p.z, b.maxZ));
      const dx = p.x - cx;
      const dz = p.z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 < r * r) {
        if (d2 > 1e-6) {
          const d = Math.sqrt(d2);
          p.x += (dx / d) * (r - d);
          p.z += (dz / d) * (r - d);
        } else {
          p.x = p.x < (b.minX + b.maxX) / 2 ? b.minX - r : b.maxX + r;
        }
      }
    }
  }

  /** Linea libera tra due punti (le coperture alte più di 1,5 m bloccano). */
  _clear(a, b) {
    const g = this._g;
    const steps = Math.ceil(a.distanceTo(b) / 0.8);
    for (let i = 1; i < steps; i += 1) {
      const x = a.x + ((b.x - a.x) * i) / steps;
      const z = a.z + ((b.z - a.z) * i) / steps;
      const y = a.y + ((b.y - a.y) * i) / steps;
      for (const c of g.covers) if (x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ && y < c.h) return false;
    }
    return true;
  }

  _reload() {
    const g = this._g;
    if (!g || g.reloading > 0 || g.ammo[g.weapon.id] >= g.weapon.mag) return;
    if (!(g.reserve[g.weapon.id] > 0)) {
      this._msg('🔫 Niente colpi: cambia arma o cerca una cassa');
      return;
    }
    g.reloading = g.weapon.reload;
    this.gameState.emitSound?.('reload');
  }

  _tryFire(click) {
    const g = this._g;
    if (!g || g.over || g.cooldown > 0 || g.reloading > 0) return;
    const w = g.weapon;
    if (!click && !w.auto) return;
    if (g.ammo[w.id] <= 0) {
      this._reload();
      return;
    }
    g.ammo[w.id] -= 1;
    g.cooldown = 1 / w.rate;
    g.shots += 1;
    g.recoil = Math.min(0.12, g.recoil + 0.04);
    g.flash = 0.05;
    this.gameState.emitSound?.(w.id === 'shotgun' || w.id === 'sniper' ? 'gunshotHeavy' : 'gunshot');
    const targets = [];
    for (const e of g.enemies) if (!e.dead) targets.push(e.npc);
    let hitAny = false;
    for (let p = 0; p < w.pellets; p += 1) {
      const dir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(g.pitch + (Math.random() - 0.5) * w.spread * 2, g.yaw + (Math.random() - 0.5) * w.spread * 2, 0, 'YXZ'));
      g.ray.set(g.camera.getWorldPosition(new THREE.Vector3()), dir);
      g.ray.far = w.range;
      const hits = g.ray.intersectObjects([...targets, ...g.covers.map((c) => c.mesh)], true);
      const h = hits[0];
      if (!h) continue;
      let o = h.object;
      while (o && !targets.includes(o)) o = o.parent;
      if (!o) continue;
      const enemy = g.enemies.find((e) => e.npc === o);
      const head = h.point.y > 1.62;
      enemy.hp -= w.damage * (head ? 2 : 1);
      hitAny = true;
      if (enemy.hp <= 0 && !enemy.dead) {
        enemy.dead = 0.001;
        g.kills += 1;
      }
    }
    if (hitAny) {
      g.hits += 1;
      const hm = this.root.querySelector('.shooter-hit');
      if (hm) {
        hm.classList.remove('show');
        void hm.offsetWidth;
        hm.classList.add('show');
        this.gameState.emitSound?.('hitmarker');
      }
    }
    if (g.ammo[w.id] <= 0) this._reload();
  }

  _step(dt) {
    const g = this._g;
    if (g.over || g.paused) return;
    g.t += dt;
    g.cooldown = Math.max(0, g.cooldown - dt);
    g.recoil = Math.max(0, g.recoil - dt * 0.6);
    if (g.reloading > 0) {
      g.reloading -= dt;
      if (g.reloading <= 0) {
        g.reloading = 0;
        const id = g.weapon.id;
        const take = Math.min(g.weapon.mag - g.ammo[id], g.reserve[id]);
        g.ammo[id] += take;
        g.reserve[id] -= take;
      }
    }
    if (g.firing) this._tryFire(false);
    // Movimento
    const k = this._keys;
    let mx = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + g.touchMove.x;
    let mz = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0) + g.touchMove.y;
    const len = Math.hypot(mx, mz);
    if (len > 1) {
      mx /= len;
      mz /= len;
    }
    const speed = k.ShiftLeft || k.ShiftRight ? 8 : 5;
    const sin = Math.sin(g.yaw);
    const cos = Math.cos(g.yaw);
    g.pos.x += (mx * cos + mz * sin) * speed * dt;
    g.pos.z += (-mx * sin + mz * cos) * speed * dt;
    this._collide(g.pos);
    const bob = len > 0.1 ? Math.sin(g.t * 10) * 0.03 : 0;
    g.camera.position.set(g.pos.x, EYE + bob, g.pos.z);
    g.camera.rotation.set(g.pitch + g.recoil, g.yaw, 0);
    g.gun.position.set(0.16, -0.15 - bob * 0.5, -0.3 + g.recoil);
    g.gun.rotation.x = g.reloading > 0 ? -0.6 : g.recoil * 2;
    g.gun.userData.flash.visible = g.flash > 0;
    g.flash = Math.max(0, g.flash - dt);
    // Rigenerazione
    if (g.t - g.lastHurt > 4) g.hp = Math.min(SHOOTER.maxHp, g.hp + 12 * dt);
    // Ondate
    const alive = g.enemies.filter((e) => !e.dead);
    if (!alive.length && g.nextWaveAt == null) {
      g.nextWaveAt = g.t + 4;
      if (g.wave > 0) {
        this._msg(`✅ Ondata ${g.wave} superata!`);
        this.gameState.emitSound?.('win');
        this._spawnPickups();
      }
    }
    if (g.nextWaveAt != null && g.t >= g.nextWaveAt) {
      g.nextWaveAt = null;
      this._spawnWave();
    }
    // Nemici
    const eye = new THREE.Vector3(g.pos.x, EYE, g.pos.z);
    for (const e of g.enemies) {
      const n = e.npc;
      if (e.dead) {
        e.dead += dt;
        n.rotation.x = Math.min(Math.PI / 2, e.dead * 4);
        if (e.dead > 2.5 && n.parent) n.parent.remove(n);
        continue;
      }
      const dx = g.pos.x - n.position.x;
      const dz = g.pos.z - n.position.z;
      const dist = Math.hypot(dx, dz);
      n.rotation.y = Math.atan2(dx, dz);
      const from = new THREE.Vector3(n.position.x, 1.5, n.position.z);
      const sees = dist < 45 && this._clear(from, eye);
      // Avanzano finché non ti vedono bene, poi si spostano di lato
      let want = sees && dist < 16 ? 0 : 1;
      const p = n.position;
      const fx = dx / (dist || 1);
      const fz = dz / (dist || 1);
      // Aggira le coperture: se è bloccato va di lato per un po'
      let side = sees ? 0.6 : 0.2;
      if (e.detour > 0) {
        e.detour -= dt;
        want = 0.15;
        side = 1;
      }
      const start = p.clone();
      p.x += (fx * want + -fz * e.strafe * side) * e.speed * dt;
      p.z += (fz * want + fx * e.strafe * side) * e.speed * dt;
      this._collide(p, 0.35);
      const moved = start.distanceTo(p);
      if (want > 0.5 && moved < e.speed * dt * 0.45) {
        e.stuck = (e.stuck || 0) + dt;
        if (e.stuck > 0.3) {
          e.stuck = 0;
          e.detour = 1.4 + Math.random();
          if (Math.random() < 0.5) e.strafe *= -1;
        }
      } else e.stuck = 0;
      if (e.detour > 0 && moved < e.speed * dt * 0.3) e.strafe *= -1;
      if (Math.random() < 0.004) e.strafe *= -1;
      const swing = Math.sin(g.t * 8 + p.x) * 0.5;
      const legs = n.userData.legs;
      if (legs) {
        legs[0].rotation.x = swing;
        legs[1].rotation.x = -swing;
      }
      const arms = n.userData.arms;
      if (arms) {
        arms[0].rotation.x = -1.3;
        arms[1].rotation.x = -1.3;
      }
      // Sparano
      e.cool -= dt;
      if (sees && e.cool <= 0) {
        e.cool = 1.2 + Math.random() * 1.4;
        const hitChance = Math.max(0.12, 0.55 - dist * 0.012);
        if (Math.random() < hitChance) {
          g.hp -= 7 + Math.random() * 5 + g.wave * 0.4;
          g.lastHurt = g.t;
          const dmg = this.root.querySelector('.shooter-dmg');
          if (dmg) {
            dmg.classList.remove('show');
            void dmg.offsetWidth;
            dmg.classList.add('show');
            this.gameState.emitSound?.('hurt');
          }
          if (g.hp <= 0) {
            g.hp = 0;
            this._endMatch();
            return;
          }
        }
      }
    }
    this._updatePickups(dt);
    this._hud();
    this._drawRadar();
  }

  _setPaused(on) {
    const g = this._g;
    if (!g || g.over) return;
    g.paused = on;
    g.firing = false;
    this._keys = {};
    this.root.querySelector('.shooter-pause')?.classList.toggle('show', on);
    this._hud();
    if (!on) {
      g.last = performance.now();
      if (!('ontouchstart' in window)) {
        try {
          this.root.querySelector('.race-canvas')?.requestPointerLock?.()?.catch?.(() => {});
        } catch {
          /* il browser chiede un clic: si riprende cliccando */
        }
      }
    } else if (document.pointerLockElement) {
      g.hadLock = false;
      document.exitPointerLock?.();
    }
  }

  /** Tra un'ondata e l'altra: una cassa di munizioni e un kit medico dove non c'è niente. */
  _spawnPickups() {
    const g = this._g;
    while (g.pickups.length > 2) {
      const old = g.pickups.shift();
      g.scene.remove(old.mesh);
    }
    for (const kind of ['ammo', 'med']) {
      let x = 0;
      let z = 0;
      for (let tries = 0; tries < 30; tries += 1) {
        x = (Math.random() * 2 - 1) * (ARENA - 5);
        z = (Math.random() * 2 - 1) * (ARENA - 5);
        const p = { x, z };
        this._collide(p, 1.2);
        if (Math.abs(p.x - x) < 0.01 && Math.abs(p.z - z) < 0.01 && Math.hypot(x - g.pos.x, z - g.pos.z) > 6) break;
      }
      const mesh = new THREE.Group();
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(0.8, 0.5, 0.55),
        new THREE.MeshStandardMaterial({ color: kind === 'ammo' ? 0x4d5d2a : 0xf8fafc, emissive: kind === 'ammo' ? 0x1a2408 : 0x333333, roughness: 0.6 })
      );
      mesh.add(box);
      const markM = new THREE.MeshStandardMaterial({ color: kind === 'ammo' ? 0xfacc15 : 0xdc2626, emissive: kind === 'ammo' ? 0xfacc15 : 0xdc2626, emissiveIntensity: 0.6 });
      if (kind === 'med') {
        const a = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.02), markM);
        a.position.z = 0.285;
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.02), markM);
        b.position.z = 0.285;
        box.add(a, b);
      } else {
        for (const s of [-0.2, 0, 0.2]) {
          const bullet = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.22, 8), markM);
          bullet.position.set(s, 0.36, 0);
          box.add(bullet);
        }
      }
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.5, 0.5, 3, 16, 1, true),
        new THREE.MeshBasicMaterial({ color: kind === 'ammo' ? 0xfacc15 : 0x22c55e, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })
      );
      beam.position.y = 1.2;
      mesh.add(beam);
      mesh.position.set(x, 0.5, z);
      g.scene.add(mesh);
      g.pickups.push({ kind, mesh, box });
    }
  }

  _updatePickups(dt) {
    const g = this._g;
    for (let i = g.pickups.length - 1; i >= 0; i -= 1) {
      const p = g.pickups[i];
      p.box.rotation.y += dt * 1.6;
      p.box.position.y = Math.sin(g.t * 3 + i) * 0.08;
      if (Math.hypot(p.mesh.position.x - g.pos.x, p.mesh.position.z - g.pos.z) > 1.3) continue;
      if (p.kind === 'med') {
        g.hp = SHOOTER.maxHp;
        this._msg('❤️ Kit medico: vita piena');
      } else {
        for (const id of g.owned) if (id !== 'pistol') g.reserve[id] += getShooterWeapon(id).mag * 3;
        this._msg('🔫 Cassa di munizioni');
      }
      this.gameState.emitSound?.('pickup');
      g.scene.remove(p.mesh);
      g.pickups.splice(i, 1);
    }
  }

  /** Radar in basso a sinistra: tu al centro, i nemici in rosso, le casse in giallo e verde. */
  _drawRadar() {
    const g = this._g;
    const cv = this.root.querySelector('.shooter-radar');
    if (!cv) return;
    const ctx = cv.getContext('2d');
    const R = cv.width / 2;
    const range = 40;
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.arc(R, R, R - 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(134,239,172,0.35)';
    ctx.lineWidth = 1;
    for (const k of [0.33, 0.66]) {
      ctx.beginPath();
      ctx.arc(R, R, (R - 4) * k, 0, Math.PI * 2);
      ctx.stroke();
    }
    const s = Math.sin(g.yaw);
    const co = Math.cos(g.yaw);
    const dot = (x, z, color, size) => {
      const dx = x - g.pos.x;
      const dz = z - g.pos.z;
      // in alto = dove guardi
      const rx = dx * co - dz * s;
      const ry = dx * s + dz * co;
      let px = (rx / range) * (R - 6);
      let py = (ry / range) * (R - 6);
      const d = Math.hypot(px, py);
      if (d > R - 6) {
        px *= (R - 6) / d;
        py *= (R - 6) / d;
      }
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(R + px, R + py, size, 0, Math.PI * 2);
      ctx.fill();
    };
    for (const p of g.pickups) dot(p.mesh.position.x, p.mesh.position.z, p.kind === 'ammo' ? '#facc15' : '#22c55e', 3.5);
    for (const e of g.enemies) if (!e.dead) dot(e.npc.position.x, e.npc.position.z, '#ef4444', 3);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(R, R - 7);
    ctx.lineTo(R - 5, R + 5);
    ctx.lineTo(R + 5, R + 5);
    ctx.closePath();
    ctx.fill();
  }

  _hud() {
    const g = this._g;
    const hud = this.root.querySelector('.shooter-hud');
    if (!hud) return;
    const w = g.weapon;
    hud.innerHTML = `
      <div class="sh-hp"><div style="width:${Math.max(0, g.hp)}%"></div><span>❤️ ${Math.ceil(g.hp)}</span></div>
      <div class="sh-info">🌊 Ondata ${g.wave} · 🎯 ${g.kills}</div>
      <div class="sh-ammo">${w.icon} ${esc(w.name)} · <strong>${g.reloading > 0 ? 'ricarica…' : `${g.ammo[w.id]} / ${g.reserve[w.id] === Infinity ? '∞' : g.reserve[w.id]}`}</strong></div>
      ${document.pointerLockElement || g.paused || 'ontouchstart' in window ? '' : '<div class="sh-lock">Clicca per mirare col mouse</div>'}`;
  }

  _endMatch() {
    const g = this._g;
    if (!g || g.over) return;
    g.over = true;
    const alive = g.enemies.some((e) => !e.dead);
    const waves = Math.max(0, g.wave - (alive ? 1 : 0));
    const res = this.gameState.finishShooterMatch({ waves, kills: g.kills });
    this._result = { waves, kills: g.kills, accuracy: `${g.hits}/${g.shots}`, prize: res.prize || 0, newBest: res.newBest };
    if (waves > 0) this.cloudSync?.submitGameRecord?.('shooter', waves, `${g.kills} nemici`);
    this.root.querySelector('.shooter-pause')?.classList.remove('show');
    if (document.pointerLockElement) document.exitPointerLock?.();
    setTimeout(() => {
      this._stop();
      this.view = 'result';
      this.render();
    }, 900);
  }
}
