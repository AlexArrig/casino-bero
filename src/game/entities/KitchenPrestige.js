import * as THREE from 'three';
import { createHdBannerTexture } from '../utils/BannerTextureBuilder.js';

/**
 * Cucina che cresce con il Prestigio (v5.44.0).
 *
 * P0 = la cucina di sempre (angolo fornelli a Nord-Ovest, tre tavoli).
 * P1 = isola al centro con fornello, padella e frigo.
 * P2 = bancone dedicato (legno e marmo), piatti più ricchi.
 * P3 = bancone da ristorante in acciaio con tutti gli utensili appesi.
 * P4 = bancone da stellato lungo tutta la parete Nord: i piatti si scelgono lì sopra.
 * P5 = trono sospeso per la Friggitora, sotto le sue copie lavorano al bancone migliore del mondo.
 *
 * Il modulo tiene un gruppo per livello e sposta i tavoli dei pasti (BettingStation.moveTo /
 * setCounterMode / setDishTier). Niente luci nuove: solo materiali emissivi.
 */

// Posizioni dei tavoli dei pasti per livello: [x, z, rotY]. Dal P1 al P3 la Merenda sta a sinistra
// dell'isola, così chi entra dalla Camera la vede.
export const KITCHEN_LAYOUTS = {
  0: { pranzo: [-4.0, -4.5, 0.14], merenda: [0, -5.0, 0], cena: [4.0, -4.5, -0.14], counter: false, dishTier: 0 },
  1: { pranzo: [-5.0, -6.4, 0.12], merenda: [-1.3, -7.3, 0], cena: [6.8, -6.4, -0.12], counter: false, dishTier: 0 },
  2: { pranzo: [-5.0, -6.4, 0.12], merenda: [-1.3, -7.3, 0], cena: [6.8, -6.4, -0.12], counter: false, dishTier: 1 },
  3: { pranzo: [-5.0, -6.4, 0.12], merenda: [-1.3, -7.3, 0], cena: [6.8, -6.4, -0.12], counter: false, dishTier: 2 },
  // Dal P4 i piatti stanno sul bancone lungo (z = -7.3): i tavoli spariscono.
  4: { pranzo: [-4.2, -7.15, 0], merenda: [1.5, -7.15, 0], cena: [7.2, -7.15, 0], counter: true, dishTier: 3 },
  5: { pranzo: [-4.2, -7.15, 0], merenda: [1.5, -7.15, 0], cena: [7.2, -7.15, 0], counter: true, dishTier: 3 },
};

// Dove esce il vapore della padella a ogni livello.
const STEAM_AT = {
  0: [-5.6, 1.32, -7.2],
  1: [1.0, 1.25, -2.8],
  2: [0.4, 1.25, -2.8],
  3: [0.0, 1.25, -2.9],
  4: [1.5, 1.25, -7.6],
  5: [1.5, 1.25, -7.6],
};

const mat = (color, opts = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.1, flatShading: true, ...opts });

function signTexture(title, subtitle, accentHex) {
  return createHdBannerTexture({ title, subtitle, accentHex, style: 'standard', width: 896, height: 288 });
}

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
    this._arms = []; // [{ arm, phase, level }]
    this._burners = [];
    this._throne = null;
    this._clones = []; // Friggitore che spariscono quando è via
    this._awaySigns = {};
    this._time = 0;
    this._mats = {
      // Poco metallico: senza riflessi dell'ambiente l'acciaio molto metallico sembra nero.
      steel: mat(0xdde2e8, { roughness: 0.32, metalness: 0.3 }),
      darkSteel: mat(0x6b7280, { roughness: 0.4, metalness: 0.35 }),
      white: mat(0xf2f2f2, { roughness: 0.4 }),
      wood: mat(0x6b3a22, { roughness: 0.6 }),
      marble: mat(0xf3efe7, { roughness: 0.18, metalness: 0.05 }),
      blackMarble: mat(0x15151b, { roughness: 0.12, metalness: 0.25 }),
      gold: mat(0xf4c44e, { roughness: 0.22, metalness: 0.9 }),
      goldGlow: mat(0xffd76a, { roughness: 0.2, metalness: 0.9, emissive: 0xb07a10, emissiveIntensity: 0.6 }),
      fire: new THREE.MeshStandardMaterial({ color: 0xff6b1a, emissive: 0xff4500, emissiveIntensity: 1.8 }),
      oil: new THREE.MeshStandardMaterial({ color: 0xf4c430, emissive: 0x9c6500, emissiveIntensity: 0.5, roughness: 0.2 }),
      fridge: mat(0xdfe4ea, { roughness: 0.3, metalness: 0.4 }),
      glass: new THREE.MeshStandardMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.35, roughness: 0.05 }),
      ledBlue: new THREE.MeshStandardMaterial({ color: 0x7fd6ff, emissive: 0x38bdf8, emissiveIntensity: 1.4 }),
      ledGold: new THREE.MeshStandardMaterial({ color: 0xffe08a, emissive: 0xffb703, emissiveIntensity: 1.5 }),
      crystal: new THREE.MeshStandardMaterial({ color: 0xe0f7ff, emissive: 0x7dd3fc, emissiveIntensity: 0.9, roughness: 0.05, metalness: 0.3 }),
      velvet: mat(0x8e1b3c, { roughness: 0.8 }),
      jar: mat(0xd9a441, { roughness: 0.3 }),
      tomato: mat(0xd63a2f),
      green: mat(0x3f9a3c),
    };
  }

  init() {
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
  _addMom(parent, level, x, z, { scale = 1, rotY = 0, y = 0, interact = true } = {}) {
    if (!this.momTemplate) return null;
    const mom = this.momTemplate.clone(true);
    mom.position.set(x, y, z);
    mom.rotation.set(0, rotY, 0);
    mom.scale.setScalar(scale);
    mom.visible = true;
    parent.add(mom);
    const arm = mom.children.find((c) => c.isGroup);
    if (arm) this._arms.push({ arm, phase: Math.random() * 6, level });
    this._clones.push(mom);
    if (interact) this._makeInteractable(mom);
    return mom;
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
    // Calamite del frigo
    const magnets = [0xe63946, 0x2a9d8f, 0xf4a261];
    magnets.forEach((c, i) => this._box(g, 0.08, 0.08, 0.02, mat(c), -w / 2 + 0.18 + i * 0.14, 1.55 - i * 0.12, 0.39));
    parent.add(g);
    return g;
  }

  _sign(parent, title, subtitle, accentHex, x, y, z, w = 2.4) {
    const tex = signTexture(title, subtitle, accentHex);
    const s = new THREE.Mesh(
      new THREE.BoxGeometry(w, w * 0.32, 0.08),
      new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.45 })
    );
    s.position.set(x, y, z);
    parent.add(s);
    return s;
  }

  _awaySign(parent, level, x, y, z) {
    const s = this._sign(parent, '🧳 FRIGGITORA VIA!', 'CIBO SPAZZATURA O ASPORTO', '#f4c44e', x, y, z, 2.0);
    s.visible = false;
    s.userData.interactable = this.momInteractable;
    this.interactableMeshes.push(s);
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
  // P1 · isola al centro con frigo
  // ---------------------------------------------------------------------------
  _buildIsland() {
    const g = new THREE.Group();
    const cx = 1.5;
    const cz = -2.8;
    this._box(g, 2.4, 0.92, 0.95, this._mats.white, cx - 0.3, 0.46, cz);
    this._box(g, 2.5, 0.05, 1.02, this._mats.steel, cx - 0.3, 0.945, cz);
    this._stoveTop(g, 1, cx - 0.5, 0.97, cz, { pans: 1 });
    // Tagliere con le verdure
    this._box(g, 0.5, 0.04, 0.34, this._mats.wood, cx + 0.45, 0.99, cz + 0.1);
    this._cyl(g, 0.07, 0.07, 0.1, this._mats.tomato, cx + 0.35, 1.06, cz + 0.1, 8);
    this._cyl(g, 0.05, 0.05, 0.16, this._mats.green, cx + 0.55, 1.07, cz + 0.05, 6);
    this._fridge(g, cx + 1.45, cz - 0.05, { rotY: 0 });
    // Cappa sospesa sopra la padella
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.6, 4), this._mats.darkSteel);
    hood.rotation.y = Math.PI / 4;
    hood.position.set(cx - 0.5, 2.75, cz);
    g.add(hood);
    this._box(g, 0.12, 3.2, 0.12, this._mats.darkSteel, cx - 0.5, 4.6, cz);
    this._addMom(g, 1, cx - 0.5, cz - 0.85);
    this._sign(g, '👩 LA FRIGGITORA', 'CUCINA NUOVA · PARLA CON LEI', '#ff7b47', cx - 0.2, 2.15, cz - 1.35, 2.0);
    this._awaySign(g, 1, cx - 0.2, 1.75, cz + 0.6);
    this._collider(1, cx - 1.55, cx + 1.9, cz - 1.3, cz + 0.55);
    return g;
  }

  // ---------------------------------------------------------------------------
  // P2 · bancone dedicato in legno e marmo
  // ---------------------------------------------------------------------------
  _buildDedicatedCounter() {
    const g = new THREE.Group();
    const cx = 1.5;
    const cz = -2.8;
    // Bancone frontale con pannelli di legno
    this._box(g, 4.4, 1.0, 1.0, this._mats.wood, cx, 0.5, cz);
    for (let i = -2; i <= 2; i += 1) this._box(g, 0.7, 0.6, 0.02, mat(0x8a5030), cx + i * 0.85, 0.5, cz + 0.51);
    this._box(g, 4.55, 0.07, 1.1, this._mats.marble, cx, 1.035, cz);
    this._stoveTop(g, 2, cx - 1.1, 1.07, cz - 0.15, { pans: 2 });
    // Piatti pronti in vetrina sul bancone
    const colors = [0xd98a36, 0xc0392b, 0xe9c46a];
    colors.forEach((c, i) => this._servingPlate(g, cx + 0.6 + i * 0.5, 1.07, cz + 0.2, { color: c }));
    // Mensola dietro con barattoli
    this._box(g, 3.6, 0.06, 0.32, this._mats.wood, cx, 1.9, cz - 1.45);
    for (let i = 0; i < 7; i += 1) this._cyl(g, 0.08, 0.08, 0.22, this._mats.jar, cx - 1.5 + i * 0.5, 2.04, cz - 1.45, 8);
    this._box(g, 3.6, 0.06, 0.32, this._mats.wood, cx, 2.45, cz - 1.45);
    for (let i = 0; i < 5; i += 1) this._cyl(g, 0.11, 0.09, 0.26, mat([0x2a9d8f, 0xe76f51, 0x264653, 0xf4a261, 0x8ab17d][i]), cx - 1.2 + i * 0.6, 2.61, cz - 1.45, 8);
    this._fridge(g, cx + 2.75, cz - 0.9, { rotY: 0 });
    // Lampade a sospensione dorate
    for (const dx of [-1.4, 0, 1.4]) {
      this._box(g, 0.03, 1.8, 0.03, this._mats.darkSteel, cx + dx, 4.3, cz);
      const shade = this._cyl(g, 0.1, 0.32, 0.3, this._mats.gold, cx + dx, 3.25, cz, 10);
      shade.castShadow = false;
      this._cyl(g, 0.12, 0.12, 0.04, this._mats.ledGold, cx + dx, 3.09, cz, 10);
    }
    this._addMom(g, 2, cx - 1.1, cz - 0.95);
    this._sign(g, '👩 BANCONE DELLA FRIGGITORA', 'PIATTI PIÙ RICCHI · PARLA CON LEI', '#ff9f43', cx, 2.15, cz + 0.5, 2.6);
    this._awaySign(g, 2, cx, 1.65, cz + 0.62);
    this._collider(2, cx - 2.3, cx + 3.2, cz - 1.65, cz + 0.6);
    return g;
  }

  // ---------------------------------------------------------------------------
  // P3 · bancone da ristorante in acciaio, utensili ovunque
  // ---------------------------------------------------------------------------
  _buildRestaurantCounter() {
    const g = new THREE.Group();
    const cx = 1.2;
    const cz = -2.9;
    const s = this._mats.steel;
    // Linea principale + braccio a L verso Est
    this._box(g, 5.2, 0.95, 1.05, s, cx, 0.475, cz);
    this._box(g, 5.3, 0.05, 1.12, this._mats.darkSteel, cx, 0.975, cz);
    this._box(g, 1.05, 0.95, 2.2, s, cx + 3.15, 0.475, cz - 0.6);
    this._box(g, 1.12, 0.05, 2.3, this._mats.darkSteel, cx + 3.15, 0.975, cz - 0.6);
    // Ante e maniglie
    for (let i = -2; i <= 2; i += 1) this._box(g, 0.9, 0.04, 0.04, this._mats.darkSteel, cx + i * 1.0, 0.8, cz + 0.54);
    // Fuochi, pentoloni e forno
    this._stoveTop(g, 3, cx - 1.2, 1.0, cz - 0.15, { pans: 3 });
    this._cyl(g, 0.24, 0.24, 0.42, s, cx + 0.9, 1.21, cz - 0.2, 12);
    this._cyl(g, 0.2, 0.2, 0.32, s, cx + 1.45, 1.16, cz - 0.15, 12);
    this._box(g, 0.9, 0.5, 0.06, mat(0x1b1b22, { emissive: 0xff5a1f, emissiveIntensity: 0.35 }), cx - 1.2, 0.5, cz + 0.53);
    // Pila di piatti e piatti pronti sul passe
    for (let i = 0; i < 6; i += 1) this._cyl(g, 0.17, 0.15, 0.025, this._mats.white, cx + 3.15, 1.02 + i * 0.03, cz - 1.3, 12);
    [0xd98a36, 0xc0392b, 0x8ab17d, 0xe9c46a].forEach((c, i) =>
      this._servingPlate(g, cx + 3.15, 1.0, cz - 0.7 + i * 0.4, { color: c, fancy: i % 2 === 0 })
    );
    // Rastrelliera appesa con padelle, mestoli, coltelli
    this._box(g, 4.6, 0.06, 0.06, this._mats.darkSteel, cx, 2.55, cz);
    for (const dx of [-2.2, 2.2]) this._box(g, 0.05, 3.6, 0.05, this._mats.darkSteel, cx + dx, 4.35, cz);
    for (let i = 0; i < 9; i += 1) {
      const x = cx - 2.0 + i * 0.5;
      this._box(g, 0.015, 0.25, 0.015, this._mats.darkSteel, x, 2.42, cz);
      if (i % 3 === 0) this._cyl(g, 0.18, 0.15, 0.05, this._mats.darkSteel, x, 2.2, cz, 10).rotation.x = Math.PI / 2.3;
      else if (i % 3 === 1) this._box(g, 0.05, 0.42, 0.02, this._mats.steel, x, 2.15, cz);
      else this._box(g, 0.07, 0.3, 0.01, this._mats.steel, x, 2.2, cz);
    }
    // Barra magnetica dei coltelli
    this._box(g, 1.2, 0.06, 0.04, this._mats.darkSteel, cx + 3.15, 1.6, cz - 1.72);
    for (let i = 0; i < 6; i += 1) this._box(g, 0.035, 0.3, 0.01, this._mats.steel, cx + 2.7 + i * 0.18, 1.45, cz - 1.69);
    this._fridge(g, cx + 3.15, cz - 2.2, { doubleDoor: true, rotY: 0 });
    // Lampada riscaldante del passe
    this._box(g, 1.0, 0.08, 2.0, this._mats.darkSteel, cx + 3.15, 1.75, cz - 0.6);
    this._box(g, 0.9, 0.02, 1.9, mat(0xff8a3d, { emissive: 0xff5a1f, emissiveIntensity: 0.9 }), cx + 3.15, 1.705, cz - 0.6);
    this._addMom(g, 3, cx - 1.2, cz - 0.95);
    // Cappello da chef sulla Friggitora di questo livello
    const chef = this._clones[this._clones.length - 1];
    if (chef) {
      this._cyl(chef, 0.17, 0.15, 0.25, this._mats.white, 0, 1.72, 0, 10);
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), this._mats.white);
      puff.position.set(0, 1.9, 0);
      chef.add(puff);
    }
    this._sign(g, '👩‍🍳 RISTORANTE DELLA FRIGGITORA', 'TUTTI GLI UTENSILI · PARLA CON LEI', '#38bdf8', cx, 3.0, cz + 0.05, 2.8);
    this._awaySign(g, 3, cx, 1.7, cz + 0.62);
    this._collider(3, cx - 2.7, cx + 3.75, cz - 2.65, cz + 0.6);
    return g;
  }

  // ---------------------------------------------------------------------------
  // P4 / P5 · bancone lungo tutta la parete Nord (i piatti si scelgono lì)
  // ---------------------------------------------------------------------------
  _buildStarredCounter(isWorldBest) {
    const level = isWorldBest ? 5 : 4;
    const g = new THREE.Group();
    const x0 = -7.9;
    const x1 = 10.9;
    const len = x1 - x0;
    const cx = (x0 + x1) / 2;
    const cz = -7.6;
    const body = isWorldBest ? this._mats.goldGlow : this._mats.blackMarble;
    const top = isWorldBest ? this._mats.crystal : this._mats.marble;
    // Bancone frontale
    this._box(g, len, 0.98, 1.0, body, cx, 0.49, cz);
    this._box(g, len + 0.1, 0.06, 1.12, top, cx, 1.0, cz + 0.02);
    // Fascia luminosa sotto il piano
    this._box(g, len, 0.04, 0.02, isWorldBest ? this._mats.ledBlue : this._mats.ledGold, cx, 0.94, cz + 0.52);
    this._box(g, len, 0.06, 0.03, this._mats.gold, cx, 0.08, cz + 0.5);
    // Pannelli frontali con le stelle
    for (let i = 0; i < 12; i += 1) {
      const px = x0 + 0.8 + i * ((len - 1.6) / 11);
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), isWorldBest ? this._mats.crystal : this._mats.gold);
      star.position.set(px, 0.55, cz + 0.52);
      star.scale.set(1, 1, 0.3);
      g.add(star);
    }
    // Fuochi e pentole dietro il piano (fascia posteriore)
    this._stoveTop(g, level, cx - 1.6, 1.03, cz - 0.3, { pans: 4 });
    // Muro di servizio dietro: mensole con piatti e bottiglie
    this._box(g, len, 0.05, 0.3, isWorldBest ? this._mats.gold : this._mats.wood, cx, 2.2, -9.3);
    this._box(g, len, 0.05, 0.3, isWorldBest ? this._mats.gold : this._mats.wood, cx, 2.8, -9.3);
    for (let i = 0; i < 24; i += 1) {
      const x = x0 + 0.5 + i * ((len - 1) / 23);
      this._cyl(g, 0.06, 0.07, 0.3, mat([0x5b1a2a, 0x2f5233, 0xe9c46a, 0x1d3557][i % 4], { roughness: 0.2 }), x, 2.38, -9.3, 8);
      this._cyl(g, 0.13, 0.13, 0.02, isWorldBest ? this._mats.gold : this._mats.white, x, 2.84, -9.3, 12);
    }
    // Insegna con le stelle
    this._sign(
      g,
      isWorldBest ? '👑 LA REGINA FRIGGITORA' : '⭐⭐⭐ LA FRIGGITORA',
      isWorldBest ? 'IL MIGLIOR BANCONE DEL MONDO · SCEGLI DA QUI' : 'CUCINA STELLATA · SCEGLI DAL BANCONE',
      isWorldBest ? '#7dd3fc' : '#f4c44e',
      cx,
      isWorldBest ? 2.35 : 2.95,
      cz - 0.2,
      3.4
    );
    // Cornice dorata in cima al bancone
    this._box(g, len + 0.14, 0.03, 0.04, this._mats.gold, cx, 1.04, cz + 0.58);
    // Lampade a sospensione lungo il bancone
    for (let i = 0; i < 7; i += 1) {
      const x = x0 + 1.4 + i * ((len - 2.8) / 6);
      this._box(g, 0.025, 2.2, 0.025, this._mats.darkSteel, x, 5.1, cz);
      const shade = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), isWorldBest ? this._mats.crystal : this._mats.gold);
      shade.position.set(x, 3.95, cz);
      g.add(shade);
      this._cyl(g, 0.1, 0.1, 0.03, this._mats.ledGold, x, 3.94, cz, 10);
    }

    if (!isWorldBest) {
      this._addMom(g, 4, cx - 1.6, cz - 0.9);
      const m = this._clones[this._clones.length - 1];
      if (m) {
        this._cyl(m, 0.17, 0.15, 0.25, this._mats.white, 0, 1.72, 0, 10);
        const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), this._mats.white);
        puff.position.set(0, 1.9, 0);
        m.add(puff);
      }
      this._awaySign(g, 4, cx - 1.6, 1.7, cz + 0.62);
    } else {
      // Copie della Friggitora al lavoro dietro il bancone
      for (const x of [-6.2, -2.6, 4.4, 8.6]) this._addMom(g, 5, x, cz - 0.9, { scale: 0.92 });
      this._buildThrone(g);
      this._awaySign(g, 5, 1.5, 1.7, cz + 0.62);
    }
    this._collider(level, x0 - 0.05, x1 + 0.05, cz - 0.55, cz + 0.6);
    // Il bancone copre tutta la parete Nord: dietro non si passa.
    this._collider(level, x0 - 0.05, x1 + 0.05, -9.6, cz - 0.5);
    return g;
  }

  _buildThrone(parent) {
    const t = new THREE.Group();
    t.position.set(1.5, 3.75, -5.6);
    // Piattaforma sospesa
    this._cyl(t, 1.25, 1.0, 0.25, this._mats.goldGlow, 0, 0, 0, 16);
    this._cyl(t, 1.3, 1.3, 0.05, this._mats.crystal, 0, 0.15, 0, 16);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.05, 6, 24), this._mats.ledBlue);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.1;
    t.add(ring);
    // Trono: seduta, schienale alto, braccioli
    this._box(t, 1.0, 0.35, 0.8, this._mats.velvet, 0, 0.35, -0.05);
    this._box(t, 1.1, 1.7, 0.18, this._mats.gold, 0, 1.0, -0.48);
    this._box(t, 0.9, 1.4, 0.05, this._mats.velvet, 0, 1.0, -0.37);
    for (const sx of [-0.55, 0.55]) {
      this._box(t, 0.14, 0.55, 0.8, this._mats.gold, sx, 0.45, -0.05);
      const knob = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), this._mats.crystal);
      knob.position.set(sx, 1.95, -0.48);
      t.add(knob);
    }
    // Corona sopra lo schienale
    for (let i = 0; i < 5; i += 1) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.3, 4), this._mats.gold);
      spike.position.set(-0.4 + i * 0.2, 2.0, -0.48);
      t.add(spike);
    }
    // Catene dorate verso il soffitto
    for (const [sx, sz] of [[-1, -0.7], [1, -0.7], [-1, 0.7], [1, 0.7]]) {
      this._box(t, 0.03, 3.0, 0.03, this._mats.gold, sx, 1.6, sz);
    }
    // La Friggitora seduta in trono, un po' più grande, che dirige con il mestolo
    const queen = this._addMom(t, 5, 0, 0.0, { scale: 1.15, y: -0.05 });
    if (queen) {
      const crown = new THREE.Group();
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2;
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 4), this._mats.gold);
        sp.position.set(Math.cos(a) * 0.14, 0, Math.sin(a) * 0.14);
        crown.add(sp);
      }
      crown.position.y = 1.72;
      queen.add(crown);
    }
    parent.add(t);
    this._throne = t;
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
  }

  update(dt) {
    if (this.level <= 0) return;
    this._time += dt;
    for (const a of this._arms) {
      if (a.level !== this.level) continue;
      a.arm.rotation.x = Math.sin(this._time * 3.8 + a.phase) * 0.22;
      a.arm.rotation.y = Math.cos(this._time * 2.4 + a.phase) * 0.14;
    }
    if (this._throne && this.level === 5) {
      this._throne.position.y = 3.75 + Math.sin(this._time * 1.2) * 0.08;
      this._throne.rotation.y = Math.sin(this._time * 0.4) * 0.12;
    }
  }
}
