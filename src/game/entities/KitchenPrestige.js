import * as THREE from 'three';
import { createHdBannerTexture } from '../utils/BannerTextureBuilder.js';
import { FriggitoraLogo } from '../utils/FriggitoraLogo.js';

/**
 * Cucina che cresce con il Prestigio (v5.44.0, rivista in v5.44.1).
 *
 * P0 = la cucina di sempre (angolo fornelli a Nord-Ovest, tre tavoli).
 * P1 = isola con fornello, padella e frigo, in fondo alla cucina e centrata sulla porta della Camera.
 * P2 = bancone dedicato (legno e marmo), piatti più ricchi.
 * P3 = bancone da ristorante in acciaio con tutti gli utensili appesi.
 * P4 = bancone da stellato lungo tutta la cucina (più avanti), cucina di servizio sul retro:
 *      i piatti si scelgono lì sopra.
 * P5 = due Friggitore sospese agli angoli danno ordini col pensiero alle copie che lavorano sotto,
 *      al bancone migliore del mondo.
 *
 * Ogni livello ha la sua insegna animata (FriggitoraLogo). Il modulo sposta i tavoli dei pasti
 * (BettingStation.moveTo / setCounterMode / setDishTier). Niente luci nuove: solo materiali emissivi.
 */

// Tavoli dei pasti per livello: [x, z, rotY]. Fino al P3 i tavoli stanno davanti al bancone
// della Friggitora, che è sempre in fondo e centrato sulla porta della Camera (x = 0).
const FRONT_ROW = { pranzo: [-4.3, -4.1, 0.14], merenda: [0, -4.4, 0], cena: [4.3, -4.1, -0.14] };
const ON_COUNTER = { pranzo: [-5.0, -6.15, 0], merenda: [0, -6.15, 0], cena: [5.0, -6.15, 0] };
export const KITCHEN_LAYOUTS = {
  0: { ...FRONT_ROW, counter: false, dishTier: 0 },
  1: { ...FRONT_ROW, counter: false, dishTier: 0 },
  2: { ...FRONT_ROW, counter: false, dishTier: 1 },
  3: { ...FRONT_ROW, counter: false, dishTier: 2 },
  4: { ...ON_COUNTER, counter: true, dishTier: 3 },
  5: { ...ON_COUNTER, counter: true, dishTier: 3 },
};

const BACK_Z = -7.3; // bancone della Friggitora dal P1 al P3
const LONG_Z = -6.6; // bancone lungo del P4 / P5
const WALL_Z = -9.5;

// Dove esce il vapore della padella a ogni livello.
const STEAM_AT = {
  0: [-5.6, 1.32, -7.2],
  1: [-0.5, 1.25, BACK_Z],
  2: [-1.1, 1.3, BACK_Z - 0.15],
  3: [-1.2, 1.3, BACK_Z - 0.15],
  4: [2.5, 1.3, LONG_Z - 0.3],
  5: [2.5, 1.3, LONG_Z - 0.3],
};

const mat = (color, opts = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.1, flatShading: true, ...opts });

export class KitchenPrestige {
  /**
   * @param {object} opts
   * @param {THREE.Object3D} opts.momTemplate  gruppo 3D della Friggitora da clonare
   * @param {THREE.Object3D} opts.oldZone      angolo fornelli del P0
   * @param {object} opts.momInteractable      interazione "parla con la Friggitora"
   */
  constructor({ momTemplate, oldZone, momInteractable }) {
    this.momTemplate = momTemplate;
    this.oldZone = oldZone;
    this.momInteractable = momInteractable;
    this.group = new THREE.Group();
    this.levels = {};
    this.colliders = [];
    this.interactableMeshes = [];
    this.level = -1;
    this._arms = []; // [{ arm, phase, level, mode }]
    this._burners = [];
    this._walkers = []; // copie della Friggitora che vanno avanti e indietro (P5)
    this._floaters = []; // Friggitore sospese (P5)
    this._waves = []; // onde "telepatiche" (P5)
    this._clones = [];
    this._awaySigns = {};
    this._logos = {};
    this._time = 0;
    this._mats = {
      // Poco metallico: senza riflessi dell'ambiente l'acciaio molto metallico sembra nero.
      steel: mat(0xdde2e8, { roughness: 0.32, metalness: 0.3 }),
      darkSteel: mat(0x6b7280, { roughness: 0.4, metalness: 0.35 }),
      copper: mat(0xc8743c, { roughness: 0.3, metalness: 0.5 }),
      white: mat(0xf2f2f2, { roughness: 0.4 }),
      wood: mat(0x6b3a22, { roughness: 0.6 }),
      marble: mat(0xf3efe7, { roughness: 0.18, metalness: 0.05 }),
      blackMarble: mat(0x15151b, { roughness: 0.12, metalness: 0.25 }),
      gold: mat(0xf4c44e, { roughness: 0.22, metalness: 0.9 }),
      goldGlow: mat(0xffd76a, { roughness: 0.2, metalness: 0.9, emissive: 0xb07a10, emissiveIntensity: 0.6 }),
      fire: new THREE.MeshStandardMaterial({ color: 0xff6b1a, emissive: 0xff4500, emissiveIntensity: 1.8 }),
      oil: new THREE.MeshStandardMaterial({ color: 0xf4c430, emissive: 0x9c6500, emissiveIntensity: 0.5, roughness: 0.2 }),
      fridge: mat(0xdfe4ea, { roughness: 0.3, metalness: 0.2 }),
      ledBlue: new THREE.MeshStandardMaterial({ color: 0x7fd6ff, emissive: 0x38bdf8, emissiveIntensity: 1.4 }),
      ledGold: new THREE.MeshStandardMaterial({ color: 0xffe08a, emissive: 0xffb703, emissiveIntensity: 1.5 }),
      crystal: new THREE.MeshStandardMaterial({ color: 0xe0f7ff, emissive: 0x7dd3fc, emissiveIntensity: 0.9, roughness: 0.05, metalness: 0.3 }),
      oven: mat(0x1b1b22, { emissive: 0xff5a1f, emissiveIntensity: 0.35 }),
      jar: mat(0xd9a441, { roughness: 0.3 }),
      tomato: mat(0xd63a2f),
      green: mat(0x3f9a3c),
    };
  }

  init() {
    this.levels[0] = this._buildClassicSign();
    this.levels[1] = this._buildIsland();
    this.levels[2] = this._buildDedicatedCounter();
    this.levels[3] = this._buildRestaurantCounter();
    this.levels[4] = this._buildStarredCounter(false);
    this.levels[5] = this._buildStarredCounter(true);
    for (const [lv, g] of Object.entries(this.levels)) {
      g.visible = false;
      g.userData.level = Number(lv);
      this.group.add(g);
    }
  }

  // ---------------------------------------------------------------------------
  // Pezzi comuni
  // ---------------------------------------------------------------------------

  _box(parent, w, h, d, material, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  _cyl(parent, rt, rb, h, material, x, y, z, seg = 10) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), material);
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
    return m;
  }

  /** Friggitora clonata, rivolta verso +Z (verso chi entra dalla Camera). */
  _addMom(parent, level, x, z, { scale = 1, rotY = 0, y = 0, interact = true, mode = 'cook' } = {}) {
    if (!this.momTemplate) return null;
    const mom = this.momTemplate.clone(true);
    mom.position.set(x, y, z);
    mom.rotation.set(0, rotY, 0);
    mom.scale.setScalar(scale);
    mom.visible = true;
    parent.add(mom);
    const arm = mom.children.find((c) => c.isGroup);
    if (arm) this._arms.push({ arm, phase: Math.random() * 6, level, mode });
    this._clones.push(mom);
    if (interact) this._makeInteractable(mom);
    return mom;
  }

  _chefHat(mom) {
    if (!mom) return;
    this._cyl(mom, 0.17, 0.15, 0.25, this._mats.white, 0, 1.72, 0, 10);
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), this._mats.white);
    puff.position.set(0, 1.9, 0);
    mom.add(puff);
  }

  _crown(mom) {
    if (!mom) return;
    const crown = new THREE.Group();
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 4), this._mats.gold);
      sp.position.set(Math.cos(a) * 0.14, 0, Math.sin(a) * 0.14);
      crown.add(sp);
    }
    crown.position.y = 1.72;
    mom.add(crown);
  }

  _makeInteractable(obj) {
    obj.traverse((m) => {
      if (m.isMesh) {
        m.userData.interactable = this.momInteractable;
        this.interactableMeshes.push(m);
      }
    });
  }

  _stoveTop(parent, level, x, y, z, { pans = 1 } = {}) {
    for (let i = 0; i < pans; i += 1) {
      const px = x + (i - (pans - 1) / 2) * 0.75;
      const burner = this._cyl(parent, 0.22, 0.22, 0.03, this._mats.fire, px, y + 0.015, z);
      this._burners.push({ mesh: burner, level });
      this._cyl(parent, 0.3, 0.25, 0.12, this._mats.darkSteel, px, y + 0.09, z);
      this._cyl(parent, 0.26, 0.26, 0.025, this._mats.oil, px, y + 0.15, z);
    }
  }

  _fridge(parent, x, z, { doubleDoor = false, rotY = 0 } = {}) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotY;
    const w = doubleDoor ? 1.3 : 0.8;
    this._box(g, w, 1.95, 0.75, this._mats.fridge, 0, 0.975, 0);
    if (doubleDoor) {
      this._box(g, 0.02, 1.85, 0.02, this._mats.darkSteel, 0, 0.98, 0.385);
      this._box(g, 0.04, 0.7, 0.05, this._mats.steel, -0.08, 1.2, 0.4);
      this._box(g, 0.04, 0.7, 0.05, this._mats.steel, 0.08, 1.2, 0.4);
    } else {
      this._box(g, w - 0.04, 0.02, 0.02, this._mats.darkSteel, 0, 1.35, 0.385);
      this._box(g, 0.04, 0.45, 0.05, this._mats.steel, w / 2 - 0.12, 1.65, 0.4);
      this._box(g, 0.04, 0.6, 0.05, this._mats.steel, w / 2 - 0.12, 0.95, 0.4);
    }
    const magnets = [0xe63946, 0x2a9d8f, 0xf4a261];
    magnets.forEach((c, i) => this._box(g, 0.08, 0.08, 0.02, mat(c), -w / 2 + 0.18 + i * 0.14, 1.55 - i * 0.12, 0.39));
    parent.add(g);
    return g;
  }

  /** Insegna animata appesa con due catenelle. */
  _logo(parent, level, x, y, z, width) {
    const logo = new FriggitoraLogo(level);
    const mesh = logo.createMesh(width);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    for (const dx of [-width * 0.38, width * 0.38]) {
      this._box(parent, 0.02, 6.2 - (y + width / 4), 0.02, this._mats.gold, x + dx, (6.2 + y + width / 4) / 2, z);
    }
    mesh.userData.interactable = this.momInteractable;
    this.interactableMeshes.push(mesh);
    this._logos[level] = logo;
    return mesh;
  }

  _awaySign(parent, level, x, y, z) {
    const tex = createHdBannerTexture({ title: '🧳 FRIGGITORA VIA!', subtitle: 'CIBO SPAZZATURA O ASPORTO', accentHex: '#f4c44e', style: 'standard', width: 896, height: 288 });
    const s = new THREE.Mesh(
      new THREE.BoxGeometry(2.0, 0.64, 0.08),
      new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.45 })
    );
    s.position.set(x, y, z);
    s.visible = false;
    s.userData.interactable = this.momInteractable;
    this.interactableMeshes.push(s);
    parent.add(s);
    this._awaySigns[level] = s;
  }

  _collider(level, minX, maxX, minZ, maxZ) {
    this.colliders.push({ minX, maxX, minZ, maxZ, isActive: () => this.level === level });
  }

  _servingPlate(parent, x, y, z, { color = 0xd98a36, fancy = false } = {}) {
    this._cyl(parent, 0.2, 0.17, 0.03, fancy ? this._mats.gold : this._mats.white, x, y + 0.015, z);
    this._cyl(parent, 0.12, 0.14, 0.07, mat(color), x, y + 0.065, z);
    if (fancy) {
      const g = new THREE.Mesh(new THREE.IcosahedronGeometry(0.04, 0), this._mats.green);
      g.position.set(x, y + 0.13, z);
      parent.add(g);
    }
  }

  // ---------------------------------------------------------------------------
  // P0 · solo l'insegna nuova sopra l'angolo fornelli di sempre
  // ---------------------------------------------------------------------------
  _buildClassicSign() {
    const g = new THREE.Group();
    this._logo(g, 0, -5.6, 3.75, -6.05, 2.1); // davanti alla cappa, sopra la Friggitora
    return g;
  }

  // ---------------------------------------------------------------------------
  // P1 · isola con frigo, in fondo e centrata sulla porta della Camera
  // ---------------------------------------------------------------------------
  _buildIsland() {
    const g = new THREE.Group();
    const cz = BACK_Z;
    this._box(g, 2.4, 0.92, 0.95, this._mats.white, -0.4, 0.46, cz);
    this._box(g, 2.5, 0.05, 1.02, this._mats.steel, -0.4, 0.945, cz);
    this._stoveTop(g, 1, -0.5, 0.97, cz, { pans: 1 });
    this._box(g, 0.5, 0.04, 0.34, this._mats.wood, 0.4, 0.99, cz + 0.1);
    this._cyl(g, 0.07, 0.07, 0.1, this._mats.tomato, 0.3, 1.06, cz + 0.1, 8);
    this._cyl(g, 0.05, 0.05, 0.16, this._mats.green, 0.5, 1.07, cz + 0.05, 6);
    this._fridge(g, 1.35, cz - 0.05);
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.6, 4), this._mats.darkSteel);
    hood.rotation.y = Math.PI / 4;
    hood.position.set(-0.5, 3.4, cz);
    g.add(hood);
    this._box(g, 0.12, 2.5, 0.12, this._mats.darkSteel, -0.5, 4.95, cz);
    this._addMom(g, 1, -0.5, cz - 0.85);
    this._logo(g, 1, 0, 3.2, cz + 0.15, 2.2);
    this._awaySign(g, 1, 0, 1.55, cz + 0.62);
    this._collider(1, -1.7, 1.8, WALL_Z, cz + 0.55);
    return g;
  }

  // ---------------------------------------------------------------------------
  // P2 · bancone dedicato in legno e marmo
  // ---------------------------------------------------------------------------
  _buildDedicatedCounter() {
    const g = new THREE.Group();
    const cz = BACK_Z;
    this._box(g, 4.4, 1.0, 1.0, this._mats.wood, 0, 0.5, cz);
    for (let i = -2; i <= 2; i += 1) this._box(g, 0.7, 0.6, 0.02, mat(0x8a5030), i * 0.85, 0.5, cz + 0.51);
    this._box(g, 4.55, 0.07, 1.1, this._mats.marble, 0, 1.035, cz);
    this._stoveTop(g, 2, -1.1, 1.07, cz - 0.15, { pans: 2 });
    [0xd98a36, 0xc0392b, 0xe9c46a].forEach((c, i) => this._servingPlate(g, 0.6 + i * 0.5, 1.07, cz + 0.2, { color: c }));
    // Mensole sul muro dietro con barattoli e bottiglie
    this._box(g, 3.6, 0.06, 0.32, this._mats.wood, 0, 1.9, WALL_Z + 0.2);
    for (let i = 0; i < 7; i += 1) this._cyl(g, 0.08, 0.08, 0.22, this._mats.jar, -1.5 + i * 0.5, 2.04, WALL_Z + 0.2, 8);
    this._box(g, 3.6, 0.06, 0.32, this._mats.wood, 0, 2.45, WALL_Z + 0.2);
    for (let i = 0; i < 5; i += 1) this._cyl(g, 0.11, 0.09, 0.26, mat([0x2a9d8f, 0xe76f51, 0x264653, 0xf4a261, 0x8ab17d][i]), -1.2 + i * 0.6, 2.61, WALL_Z + 0.2, 8);
    this._fridge(g, 2.85, cz - 0.95);
    for (const dx of [-1.6, 1.6]) {
      this._box(g, 0.03, 2.6, 0.03, this._mats.darkSteel, dx, 4.9, cz);
      this._cyl(g, 0.1, 0.32, 0.3, this._mats.gold, dx, 3.45, cz, 10).castShadow = false;
      this._cyl(g, 0.12, 0.12, 0.04, this._mats.ledGold, dx, 3.29, cz, 10);
    }
    this._addMom(g, 2, -1.1, cz - 0.95);
    this._logo(g, 2, 0, 3.2, cz + 0.2, 2.2);
    this._awaySign(g, 2, 0, 1.6, cz + 0.62);
    this._collider(2, -2.3, 3.3, WALL_Z, cz + 0.6);
    return g;
  }

  // ---------------------------------------------------------------------------
  // P3 · bancone da ristorante in acciaio, utensili ovunque
  // ---------------------------------------------------------------------------
  _buildRestaurantCounter() {
    const g = new THREE.Group();
    const cz = BACK_Z + 0.2;
    const s = this._mats.steel;
    this._box(g, 5.2, 0.95, 1.05, s, 0, 0.475, cz);
    this._box(g, 5.3, 0.05, 1.12, this._mats.darkSteel, 0, 0.975, cz);
    // Braccio a L verso il muro, a Est (passe con la lampada riscaldante)
    this._box(g, 1.05, 0.95, 1.6, s, 3.15, 0.475, cz - 0.3);
    this._box(g, 1.12, 0.05, 1.7, this._mats.darkSteel, 3.15, 0.975, cz - 0.3);
    for (let i = -2; i <= 2; i += 1) this._box(g, 0.9, 0.04, 0.04, this._mats.darkSteel, i * 1.0, 0.8, cz + 0.54);
    this._stoveTop(g, 3, -1.2, 1.0, cz - 0.15, { pans: 3 });
    this._cyl(g, 0.24, 0.24, 0.42, s, 0.9, 1.21, cz - 0.2, 12);
    this._cyl(g, 0.2, 0.2, 0.32, s, 1.45, 1.16, cz - 0.15, 12);
    this._box(g, 0.9, 0.5, 0.06, this._mats.oven, -1.2, 0.5, cz + 0.53);
    for (let i = 0; i < 6; i += 1) this._cyl(g, 0.17, 0.15, 0.025, this._mats.white, 3.15, 1.02 + i * 0.03, cz - 0.85, 12);
    [0xd98a36, 0xc0392b, 0x8ab17d].forEach((c, i) => this._servingPlate(g, 3.15, 1.0, cz - 0.35 + i * 0.38, { color: c, fancy: i % 2 === 0 }));
    this._box(g, 1.0, 0.08, 1.5, this._mats.darkSteel, 3.15, 1.75, cz - 0.3);
    this._box(g, 0.9, 0.02, 1.4, mat(0xff8a3d, { emissive: 0xff5a1f, emissiveIntensity: 0.9 }), 3.15, 1.705, cz - 0.3);
    // Rastrelliera appesa sopra la linea, con padelle, mestoli e schiumarole
    this._box(g, 4.6, 0.06, 0.06, this._mats.darkSteel, 0, 2.05, cz - 0.35);
    for (const dx of [-2.2, 2.2]) this._box(g, 0.05, 4.1, 0.05, this._mats.darkSteel, dx, 4.12, cz - 0.35);
    for (let i = 0; i < 9; i += 1) {
      const x = -2.0 + i * 0.5;
      this._box(g, 0.015, 0.2, 0.015, this._mats.darkSteel, x, 1.94, cz - 0.35);
      if (i % 3 === 0) this._cyl(g, 0.16, 0.13, 0.05, this._mats.copper, x, 1.75, cz - 0.35, 10).rotation.x = Math.PI / 2.3;
      else if (i % 3 === 1) this._box(g, 0.05, 0.38, 0.02, this._mats.steel, x, 1.72, cz - 0.35);
      else this._box(g, 0.07, 0.28, 0.01, this._mats.steel, x, 1.76, cz - 0.35);
    }
    // Muro dietro: barra dei coltelli, frigo doppio e mensole
    this._box(g, 1.2, 0.06, 0.04, this._mats.darkSteel, -1.2, 1.6, WALL_Z + 0.04);
    for (let i = 0; i < 6; i += 1) this._box(g, 0.035, 0.3, 0.01, this._mats.steel, -1.65 + i * 0.18, 1.45, WALL_Z + 0.07);
    this._fridge(g, -3.45, cz - 0.9, { doubleDoor: true });
    this._box(g, 3.0, 0.05, 0.3, this._mats.steel, 1.0, 2.6, WALL_Z + 0.16);
    for (let i = 0; i < 6; i += 1) this._cyl(g, 0.13, 0.11, 0.2, this._mats.copper, -0.25 + i * 0.5, 2.73, WALL_Z + 0.16, 10);
    const chef = this._addMom(g, 3, -1.2, cz - 0.95);
    this._chefHat(chef);
    this._logo(g, 3, 0, 3.2, cz + 0.45, 2.2);
    this._awaySign(g, 3, 0, 1.55, cz + 0.62);
    this._collider(3, -4.15, 3.75, WALL_Z, cz + 0.6);
    return g;
  }

  // ---------------------------------------------------------------------------
  // P4 / P5 · bancone lungo tutta la cucina, cucina di servizio sul retro
  // ---------------------------------------------------------------------------
  _buildStarredCounter(isWorldBest) {
    const level = isWorldBest ? 5 : 4;
    const g = new THREE.Group();
    const x0 = -7.9;
    const x1 = 10.9;
    const len = x1 - x0;
    const cx = (x0 + x1) / 2;
    const cz = LONG_Z;
    const body = isWorldBest ? this._mats.goldGlow : this._mats.blackMarble;
    const top = isWorldBest ? this._mats.crystal : this._mats.marble;
    const trim = isWorldBest ? this._mats.crystal : this._mats.gold;
    // Bancone frontale
    this._box(g, len, 0.98, 1.0, body, cx, 0.49, cz);
    this._box(g, len + 0.1, 0.06, 1.12, top, cx, 1.0, cz + 0.02);
    this._box(g, len + 0.14, 0.03, 0.04, this._mats.gold, cx, 1.04, cz + 0.58);
    this._box(g, len, 0.04, 0.02, isWorldBest ? this._mats.ledBlue : this._mats.ledGold, cx, 0.94, cz + 0.52);
    this._box(g, len, 0.06, 0.03, this._mats.gold, cx, 0.08, cz + 0.5);
    for (let i = 0; i < 14; i += 1) {
      const px = x0 + 0.7 + i * ((len - 1.4) / 13);
      const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), trim);
      st.position.set(px, 0.55, cz + 0.52);
      st.scale.set(1, 1, 0.3);
      g.add(st);
    }
    this._stoveTop(g, level, 2.5, 1.03, cz - 0.3, { pans: 3 });

    // Cucina di servizio sul retro: piano con forni, cappa lunga, rastrelliera e mensole
    const backZ = WALL_Z + 0.45;
    this._box(g, len - 1.0, 0.95, 0.8, isWorldBest ? this._mats.gold : this._mats.steel, cx, 0.475, backZ);
    this._box(g, len - 0.9, 0.05, 0.86, this._mats.darkSteel, cx, 0.975, backZ);
    for (let i = 0; i < 6; i += 1) this._box(g, 0.9, 0.5, 0.04, this._mats.oven, x0 + 1.8 + i * 3.0, 0.5, backZ + 0.41);
    for (let i = 0; i < 8; i += 1) {
      const x = x0 + 1.3 + i * 2.3;
      this._cyl(g, 0.2, 0.2, 0.34 + (i % 3) * 0.08, isWorldBest ? this._mats.gold : this._mats.copper, x, 1.17 + (i % 3) * 0.04, backZ, 12);
    }
    // Cappa in due pezzi: in mezzo resta libera l'insegna "Casinò Berò"
    for (const [hx0, hx1] of [[x0 + 0.5, -3.4], [3.4, x1 - 0.5]]) this._box(g, hx1 - hx0, 0.35, 0.9, this._mats.darkSteel, (hx0 + hx1) / 2, 3.35, backZ - 0.05);
    // Rastrelliera appesa tra i due banconi
    const rackZ = (cz + backZ) / 2 - 0.1;
    this._box(g, len - 2.0, 0.05, 0.05, this._mats.darkSteel, cx, 2.3, rackZ);
    for (let i = 0; i < 22; i += 1) {
      const x = x0 + 1.3 + i * ((len - 2.6) / 21);
      this._box(g, 0.015, 0.2, 0.015, this._mats.darkSteel, x, 2.19, rackZ);
      if (i % 3 === 0) this._cyl(g, 0.15, 0.12, 0.05, isWorldBest ? this._mats.gold : this._mats.copper, x, 2.0, rackZ, 10).rotation.x = Math.PI / 2.3;
      else if (i % 3 === 1) this._box(g, 0.05, 0.36, 0.02, this._mats.steel, x, 1.98, rackZ);
      else this._box(g, 0.07, 0.26, 0.01, this._mats.steel, x, 2.0, rackZ);
    }
    // Mensole sul muro: piatti impilati, bottiglie, barattoli di spezie
    for (const [y, kind] of [[1.75, 'jar'], [2.6, 'bottle'], [4.0, 'plate']]) {
      this._box(g, len - 1.0, 0.05, 0.28, isWorldBest ? this._mats.gold : this._mats.wood, cx, y, WALL_Z + 0.15);
      for (let i = 0; i < 26; i += 1) {
        const x = x0 + 1.0 + i * ((len - 2.0) / 25);
        if (Math.abs(x) < 3.4 && y > 3) continue; // lascia libera l'insegna "Casinò Berò"
        if (kind === 'jar') this._cyl(g, 0.06, 0.06, 0.16, mat([0xd9a441, 0xc0392b, 0x3f9a3c, 0xf4a261][i % 4]), x, y + 0.1, WALL_Z + 0.15, 8);
        else if (kind === 'bottle') this._cyl(g, 0.05, 0.06, 0.32, mat([0x5b1a2a, 0x2f5233, 0xe9c46a, 0x1d3557][i % 4], { roughness: 0.2 }), x, y + 0.18, WALL_Z + 0.15, 8);
        else for (let k = 0; k < 4; k += 1) this._cyl(g, 0.12, 0.11, 0.02, isWorldBest ? this._mats.gold : this._mats.white, x, y + 0.04 + k * 0.025, WALL_Z + 0.15, 12);
      }
    }
    // Lampade a sospensione sopra il bancone
    for (let i = 0; i < 7; i += 1) {
      const x = x0 + 1.4 + i * ((len - 2.8) / 6);
      if (Math.abs(x) < 1.6) continue; // lì c'è l'insegna
      this._box(g, 0.025, 2.0, 0.025, this._mats.darkSteel, x, 5.2, cz);
      const shade = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), isWorldBest ? this._mats.crystal : this._mats.gold);
      shade.position.set(x, 4.15, cz);
      g.add(shade);
      this._cyl(g, 0.1, 0.1, 0.03, this._mats.ledGold, x, 4.14, cz, 10);
    }
    this._logo(g, level, 0, 3.35, cz - 0.15, 2.8);

    if (!isWorldBest) {
      this._chefHat(this._addMom(g, 4, 2.5, cz - 0.85));
      this._awaySign(g, 4, 2.5, 1.6, cz + 0.62);
    } else {
      // Copie della Friggitora che vanno avanti e indietro dietro il bancone
      for (const [x, range] of [[-6.0, 1.3], [-2.6, 1.0], [2.5, 0.9], [6.6, 1.3], [9.4, 0.8]]) {
        const m = this._addMom(g, 5, x, cz - 0.85, { scale: 0.92, mode: 'busy' });
        this._chefHat(m);
        if (m) this._walkers.push({ mom: m, baseX: x, range, phase: Math.random() * 6, speed: 0.5 + Math.random() * 0.4 });
      }
      // Due Friggitore sospese agli angoli: dirigono le copie col pensiero
      this._buildFloater(g, -6.6, -7.9, 0.55);
      this._buildFloater(g, 9.6, -7.9, -0.55);
      this._awaySign(g, 5, 0, 1.6, cz + 0.62);
    }
    this._collider(level, x0 - 0.05, x1 + 0.05, cz - 0.55, cz + 0.6);
    this._collider(level, x0 - 0.05, x1 + 0.05, WALL_Z, cz - 0.5); // dietro il bancone non si passa
    return g;
  }

  /** Friggitora su piattaforma sospesa, con corona e onde "telepatiche" verso il basso. */
  _buildFloater(parent, x, z, rotY) {
    const t = new THREE.Group();
    t.position.set(x, 3.2, z);
    t.rotation.y = rotY;
    this._cyl(t, 0.75, 0.55, 0.18, this._mats.goldGlow, 0, 0, 0, 16);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.04, 6, 24), this._mats.ledBlue);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.08;
    t.add(ring);
    const queen = this._addMom(t, 5, 0, 0, { scale: 1.1, y: 0.09, mode: 'command' });
    this._crown(queen);
    // Onde che scendono dalla piattaforma verso le copie
    for (let i = 0; i < 3; i += 1) {
      const m = new THREE.MeshStandardMaterial({ color: 0xbfefff, emissive: 0x7dd3fc, emissiveIntensity: 1.2, transparent: true, opacity: 0.5, depthWrite: false });
      const w = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.025, 6, 28), m);
      w.rotation.x = Math.PI / 2;
      t.add(w);
      this._waves.push({ mesh: w, offset: i / 3 });
    }
    parent.add(t);
    this._floaters.push({ group: t, baseY: 3.2, phase: Math.random() * 6 });
  }

  // ---------------------------------------------------------------------------
  // Cambio di livello
  // ---------------------------------------------------------------------------

  /**
   * @param {number} level 0–5
   * @param {{ pranzo, merenda, cena }} stations BettingStation dei pasti
   * @param {{ setSteamOrigin?: (v: THREE.Vector3) => void }} particles
   */
  apply(level, stations, particles) {
    const lv = Math.max(0, Math.min(5, Math.round(level || 0)));
    if (lv === this.level) return;
    this.level = lv;
    if (this.oldZone) this.oldZone.visible = lv === 0;
    for (const [k, g] of Object.entries(this.levels)) g.visible = Number(k) === lv;
    const layout = KITCHEN_LAYOUTS[lv];
    for (const key of ['pranzo', 'merenda', 'cena']) {
      const st = stations?.[key];
      if (!st) continue;
      const [x, z, r] = layout[key];
      st.moveTo?.(x, z, r);
      st.setCounterMode?.(layout.counter);
      st.setDishTier?.(layout.dishTier);
    }
    const [sx, sy, sz] = STEAM_AT[lv];
    particles?.setSteamOrigin?.(new THREE.Vector3(sx, sy, sz));
  }

  syncState(gameState) {
    const away = Boolean(gameState?.isMomAway?.());
    for (const m of this._clones) m.visible = !away;
    for (const b of this._burners) b.mesh.visible = !away;
    for (const s of Object.values(this._awaySigns)) s.visible = away;
    for (const f of this._floaters) f.group.visible = !away;
  }

  update(dt) {
    if (this.level < 0) return;
    this._time += dt;
    const t = this._time;
    this._logos[this.level]?.update(dt, t);
    if (this.level === 0) return;
    for (const a of this._arms) {
      if (a.level !== this.level) continue;
      if (a.mode === 'command') {
        // Braccio alzato in avanti che dirige: piccoli scatti come se desse ordini
        a.arm.rotation.x = -1.1 + Math.sin(t * 2.2 + a.phase) * 0.25;
        a.arm.rotation.y = Math.sin(t * 1.3 + a.phase) * 0.5;
      } else {
        const speed = a.mode === 'busy' ? 6.5 : 3.8;
        a.arm.rotation.x = Math.sin(t * speed + a.phase) * 0.28;
        a.arm.rotation.y = Math.cos(t * speed * 0.6 + a.phase) * 0.16;
      }
    }
    if (this.level !== 5) return;
    for (const w of this._walkers) {
      const s = Math.sin(t * w.speed + w.phase);
      w.mom.position.x = w.baseX + s * w.range;
      // Si gira verso dove va, poi torna a guardare il bancone quando rallenta
      const dir = Math.cos(t * w.speed + w.phase);
      w.mom.rotation.y = dir * 0.9;
      w.mom.position.y = Math.abs(Math.sin(t * w.speed * 6 + w.phase)) * 0.04;
    }
    for (const f of this._floaters) {
      f.group.position.y = f.baseY + Math.sin(t * 1.1 + f.phase) * 0.1;
    }
    for (const w of this._waves) {
      const p = (t * 0.6 + w.offset) % 1;
      w.mesh.position.y = -0.1 - p * 2.2;
      w.mesh.scale.setScalar(0.6 + p * 1.8);
      w.mesh.material.opacity = 0.55 * (1 - p);
    }
  }
}
