import * as THREE from 'three';
import { disposeObject3D } from '../../core/Engine.js';
import { createHdBannerTexture } from '../utils/BannerTextureBuilder.js';
import { ShopLogo } from '../utils/ShopLogo.js';

function createCheckeredClothTexture(primaryHex = '#b52334', secondaryHex = '#fff5e6') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const size = 32;

  for (let y = 0; y < 8; y += 1) {
    for (let x = 0; x < 8; x += 1) {
      ctx.fillStyle = (x + y) % 2 === 0 ? primaryHex : secondaryHex;
      ctx.fillRect(x * size, y * size, size, size);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  return texture;
}

function createStationSignTexture(title, subtitle, accentHex) {
  return createHdBannerTexture({
    title,
    subtitle,
    accentHex: accentHex || '#f4c44e',
    style: 'standard',
    width: 896,
    height: 288,
  });
}

export class BettingStation {
  /**
   * @param {object} config
   * @param {'pranzo'|'merenda'|'cena'|'shop'} config.stationType
   * @param {string} config.name
   * @param {string} config.subtitle
   * @param {number} config.accentColor
   * @param {THREE.Vector3} config.position
   * @param {number} [config.rotationY]
   * @param {(stationType: string) => void} config.onOpen
   */
  constructor(config) {
    this.stationType = config.stationType;
    this.name = config.name;
    this.subtitle = config.subtitle;
    this.accentColor = config.accentColor ?? 0xf4c44e;
    this.position = config.position.clone();
    this.rotationY = config.rotationY ?? 0;
    this.onOpen = config.onOpen;

    this.group = new THREE.Group();
    this.interactableMeshes = [];

    this._floatingProp = null;
    // Negozio del Berò del Prestigio P0–P5 (v5.80.0)
    this._shopLevels = {};
    this._shopLogos = {};
    this._shopProps = {};
    this._shopRgbMats = [];
    this._shopPrestige = -1;
    // Cucina del Prestigio (v5.44.0): parti del tavolo da nascondere quando i piatti stanno sul bancone.
    this._tableParts = [];
    this._counterMode = false;
    this._dishDecor = {};
    this._dishTier = 0;
    this._collider = null;
    this._statusGem = null;
    this._statusGemMat = null;
    this._time = Math.random() * Math.PI * 2;
  }

  init() {
    this.group.position.copy(this.position);
    this.group.rotation.y = this.rotationY;

    const accentHex = `#${this.accentColor.toString(16).padStart(6, '0')}`;
    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x4e2718,
      roughness: 0.55,
      metalness: 0.1,
      flatShading: true,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf4c44e,
      roughness: 0.25,
      metalness: 0.82,
      flatShading: true,
    });

    if (this.stationType === 'shop') {
      this._buildShopLounge(woodMat, goldMat, accentHex);
    } else if (this.stationType === 'merenda') {
      this._buildMerendaCounter(woodMat, goldMat, accentHex);
    } else if (this.stationType.startsWith('bar_')) {
      this._buildBarGameStation(woodMat, goldMat, accentHex);
    } else {
      this._buildMealTable(woodMat, goldMat, accentHex);
    }

    // Gemma fluttuante di stato sopra la postazione
    this._statusGemMat = new THREE.MeshStandardMaterial({
      color: this.accentColor,
      emissive: this.accentColor,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      flatShading: true,
    });
    this._statusGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), this._statusGemMat);
    this._statusGem.position.set(0, 2.55, 0);
    this.group.add(this._statusGem);
  }

  _buildMealTable(woodMat, goldMat, accentHex) {
    const isLunch = this.stationType === 'pranzo';
    const clothTex = createCheckeredClothTexture(
      isLunch ? '#b52334' : '#1b5e4b',
      '#fff5e6'
    );
    const clothMat = new THREE.MeshStandardMaterial({
      map: clothTex,
      roughness: 0.82,
      flatShading: true,
    });

    // Gambe e struttura tavolo
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.52, 0.82, 8), woodMat);
    base.position.set(0, 0.41, 0);
    base.castShadow = true;
    base.receiveShadow = true;
    this.group.add(base);

    // Piano tavolo con tovaglia toscana
    const top = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.24, 0.22, 8), clothMat);
    top.position.set(0, 0.9, 0);
    top.castShadow = true;
    top.receiveShadow = true;
    this.group.add(top);

    // Piatto centrale + Cloche dorata del "Piatto del Giorno"
    const plateMat = new THREE.MeshStandardMaterial({ color: 0xfbf8f1, roughness: 0.25 });
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.36, 0.06, 10), plateMat);
    plate.position.set(0, 1.04, 0.05);
    this.group.add(plate);

    const clocheGroup = new THREE.Group();
    clocheGroup.position.set(0, 1.08, 0.05);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.38, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2),
      goldMat
    );
    clocheGroup.add(dome);
    const knob = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), goldMat);
    knob.position.y = 0.41;
    clocheGroup.add(knob);
    this.group.add(clocheGroup);
    this._floatingProp = clocheGroup;

    // Fiasco di vino / candela a lato
    if (isLunch) {
      const bottleMat = new THREE.MeshStandardMaterial({ color: 0x265c33, roughness: 0.25 });
      const strawMat = new THREE.MeshStandardMaterial({ color: 0xd9b36c, roughness: 0.85, flatShading: true });
      const flaskBottom = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.2, 8), strawMat);
      flaskBottom.position.set(-0.68, 1.11, -0.25);
      this.group.add(flaskBottom);
      this._tableParts.push(flaskBottom);
      const flaskNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.09, 0.24, 8), bottleMat);
      flaskNeck.position.set(-0.68, 1.31, -0.25);
      this.group.add(flaskNeck);
      this._tableParts.push(flaskNeck);
    } else {
      const candleMat = new THREE.MeshStandardMaterial({ color: 0xfff3d6, roughness: 0.6 });
      const flameMat = new THREE.MeshStandardMaterial({
        color: 0xffc83d,
        emissive: 0xff8c1a,
        emissiveIntensity: 1.8,
      });
      const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.26, 8), candleMat);
      candle.position.set(0.66, 1.14, -0.22);
      this.group.add(candle);
      this._tableParts.push(candle);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 6), flameMat);
      flame.position.set(0.66, 1.32, -0.22);
      this.group.add(flame);
      this._tableParts.push(flame);
    }

    // Insegna frontale
    const sign = this._createSign(this.name.toUpperCase(), this.subtitle, accentHex);
    sign.position.set(0, 1.88, -0.78);
    this.group.add(sign);

    this._tableParts.push(base, top);
    for (const mesh of [base, top, plate, dome, sign]) {
      mesh.userData.interactable = this;
      this.interactableMeshes.push(mesh);
    }
  }

  _buildMerendaCounter(woodMat, goldMat, accentHex) {
    const counterTopMat = new THREE.MeshStandardMaterial({
      color: 0xf4e3c1,
      roughness: 0.45,
      flatShading: true,
    });

    const counter = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.96, 1.1), woodMat);
    counter.position.set(0, 0.48, 0);
    counter.castShadow = true;
    counter.receiveShadow = true;
    this.group.add(counter);

    const top = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.12, 1.24), counterTopMat);
    top.position.set(0, 1.0, 0);
    top.castShadow = true;
    top.receiveShadow = true;
    this.group.add(top);

    // Alzatina dolce / schiacciata sotto teca
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.2, 0.18, 8), goldMat);
    stand.position.set(0, 1.15, 0.05);
    this.group.add(stand);

    const snackGroup = new THREE.Group();
    snackGroup.position.set(0, 1.28, 0.05);
    const pastryMat = new THREE.MeshStandardMaterial({
      color: 0xd98a36,
      roughness: 0.65,
      flatShading: true,
    });
    const pastry = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.14, 8), pastryMat);
    snackGroup.add(pastry);
    const jamMat = new THREE.MeshStandardMaterial({ color: 0xb82942, roughness: 0.35 });
    const jam = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 8), jamMat);
    jam.position.y = 0.08;
    snackGroup.add(jam);
    this.group.add(snackGroup);
    this._floatingProp = snackGroup;

    // Barattolo "Nutella" stilizzato a sinistra
    const jarMat = new THREE.MeshStandardMaterial({ color: 0x3d1e12, roughness: 0.35 });
    const lidMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.22, 8), jarMat);
    jar.position.set(-0.78, 1.17, 0.1);
    this.group.add(jar);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.05, 8), lidMat);
    lid.position.set(-0.78, 1.3, 0.1);
    this.group.add(lid);

    const sign = this._createSign(this.name.toUpperCase(), this.subtitle, accentHex);
    sign.position.set(0, 1.92, -0.45);
    this.group.add(sign);

    this._tableParts.push(counter, top);
    for (const mesh of [counter, top, stand, pastry, sign]) {
      mesh.userData.interactable = this;
      this.interactableMeshes.push(mesh);
    }
  }

  _buildShopLounge(woodMat, goldMat) {
    // Negozio del Berò che evolve con il Prestigio (P0–P5), seguendo la logica della Cucina della Friggitora:
    // P0 = divano usato logoro + cartello scarso in cartone; P5 = divano di lusso RGB + super cartello RGB!
    const mk = (color, opts = {}) =>
      new THREE.MeshStandardMaterial({ color, roughness: 0.65, metalness: 0.1, flatShading: true, ...opts });
    const add = (parent, geo, material, x, y, z, interact = false) => {
      const m = new THREE.Mesh(geo, material);
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      parent.add(m);
      if (interact) {
        m.userData.interactable = this;
        this.interactableMeshes.push(m);
      }
      return m;
    };
    const addShopSign = (parent, lv, width, y, z, { tilt = 0, chains = false, rgbFrame = false } = {}) => {
      const logo = new ShopLogo(lv);
      const mesh = logo.createMesh(width);
      mesh.position.set(0, y, z);
      mesh.rotation.z = tilt;
      mesh.userData.interactable = this;
      this.interactableMeshes.push(mesh);
      parent.add(mesh);
      this._shopLogos[lv] = logo;

      if (chains) {
        const topY = 5.4;
        const signTop = y + width / 4;
        const len = Math.max(0.4, topY - signTop);
        for (const dx of [-width * 0.38, width * 0.38]) {
          add(parent, new THREE.BoxGeometry(0.025, len, 0.025), goldMat, dx, signTop + len / 2, z);
        }
      } else {
        const poleMat = lv === 0 ? mk(0x57483e, { roughness: 0.85, metalness: 0.2 }) : goldMat;
        const poleH = y - width / 4;
        for (const dx of [-width * 0.3, width * 0.3]) {
          add(parent, new THREE.CylinderGeometry(0.032, 0.036, poleH, 6), poleMat, dx, poleH / 2 + 0.15, z);
        }
      }

      if (rgbFrame) {
        const fMat = new THREE.MeshStandardMaterial({
          color: 0x38f2ff,
          emissive: 0x38f2ff,
          emissiveIntensity: 1.6,
          roughness: 0.2,
        });
        this._shopRgbMats.push({ mat: fMat, phase: 0.15 });
        const hw = width / 2 + 0.05;
        const hh = width / 4 + 0.05;
        add(parent, new THREE.BoxGeometry(width + 0.16, 0.06, 0.1), fMat, 0, y + hh, z);
        add(parent, new THREE.BoxGeometry(width + 0.16, 0.06, 0.1), fMat, 0, y - hh, z);
        add(parent, new THREE.BoxGeometry(0.06, width / 2 + 0.12, 0.1), fMat, -hw, y, z);
        add(parent, new THREE.BoxGeometry(0.06, width / 2 + 0.12, 0.1), fMat, hw, y, z);
      }
      return mesh;
    };

    // === P0: Divano usato e logoro + cartello scarso in cartone ===
    {
      const g = new THREE.Group();
      const wornMat = mk(0x6e665c, { roughness: 0.92 });
      const patchMat = mk(0x9a7d56, { roughness: 0.95 });
      const patchDark = mk(0x4b433b, { roughness: 0.95 });
      const plyMat = mk(0x7c5c3b, { roughness: 0.88 });

      add(g, new THREE.BoxGeometry(2.3, 0.42, 1.0), wornMat, 0, 0.31, -0.15, true);
      add(g, new THREE.BoxGeometry(2.3, 0.78, 0.26), wornMat, 0, 0.76, -0.54, true);
      const armL = add(g, new THREE.BoxGeometry(0.26, 0.58, 1.0), wornMat, -1.04, 0.46, -0.15, true);
      armL.rotation.z = 0.08; // bracciolo leggermente sfondato
      add(g, new THREE.BoxGeometry(0.26, 0.6, 1.0), wornMat, 1.04, 0.47, -0.15, true);
      // Toppe cucite sul divano usato
      add(g, new THREE.BoxGeometry(0.38, 0.22, 0.03), patchMat, 0.45, 0.82, -0.4, false);
      add(g, new THREE.BoxGeometry(0.34, 0.03, 0.28), patchDark, -0.35, 0.53, -0.12, false);
      // Tavolino di compensato semplice con una scatola di cartone
      add(g, new THREE.BoxGeometry(1.35, 0.38, 0.64), plyMat, 0, 0.19, 0.92, true);
      add(g, new THREE.BoxGeometry(0.36, 0.22, 0.28), patchMat, 0.1, 0.49, 0.92, true);
      addShopSign(g, 0, 1.55, 1.9, -0.52, { tilt: -0.045 });
      this._shopLevels[0] = g;
      this.group.add(g);
    }

    // === P1: Divano di casa classico + Bottega ordinata ===
    {
      const g = new THREE.Group();
      const sofaMat = mk(0x5c2473, { roughness: 0.72 });
      const cushionMat = mk(0xf4c44e, { roughness: 0.65 });

      add(g, new THREE.BoxGeometry(2.4, 0.45, 1.05), sofaMat, 0, 0.34, -0.15, true);
      add(g, new THREE.BoxGeometry(2.4, 0.85, 0.28), sofaMat, 0, 0.82, -0.56, true);
      for (const side of [-1.08, 1.08]) add(g, new THREE.BoxGeometry(0.28, 0.65, 1.05), sofaMat, side, 0.5, -0.15, true);
      const pillow = add(g, new THREE.BoxGeometry(0.45, 0.32, 0.18), cushionMat, -0.55, 0.72, -0.3);
      pillow.rotation.z = 0.22;
      add(g, new THREE.BoxGeometry(1.5, 0.42, 0.72), woodMat, 0, 0.21, 0.92, true);
      const prop = new THREE.Group();
      prop.position.set(0, 0.65, 0.92);
      const crown = add(prop, new THREE.TorusKnotGeometry(0.15, 0.045, 24, 6), goldMat, 0, 0, 0, true);
      crown.castShadow = true;
      g.add(prop);
      this._shopProps[1] = prop;
      addShopSign(g, 1, 1.8, 2.02, -0.52);
      this._shopLevels[1] = g;
      this.group.add(g);
    }

    // === P2: Divano in pelle bordeaux + Showroom ===
    {
      const g = new THREE.Group();
      const leatherMat = mk(0x6e1830, { roughness: 0.28, metalness: 0.18 });
      const creamMat = mk(0xf6ead4, { roughness: 0.55 });
      const glassMat = new THREE.MeshStandardMaterial({ color: 0xcbeeff, transparent: true, opacity: 0.52, roughness: 0.1 });

      for (const [fx, fz] of [[-1.08, -0.58], [1.08, -0.58], [-1.08, 0.28], [1.08, 0.28]]) {
        add(g, new THREE.CylinderGeometry(0.045, 0.035, 0.14, 8), goldMat, fx, 0.07, fz);
      }
      add(g, new THREE.BoxGeometry(2.44, 0.42, 1.06), leatherMat, 0, 0.35, -0.15, true);
      add(g, new THREE.BoxGeometry(2.44, 0.88, 0.28), leatherMat, 0, 0.84, -0.56, true);
      for (const side of [-1.1, 1.1]) add(g, new THREE.BoxGeometry(0.28, 0.66, 1.06), leatherMat, side, 0.51, -0.15, true);
      for (const [px, rot] of [[-0.65, 0.2], [0.65, -0.2]]) {
        const p = add(g, new THREE.BoxGeometry(0.44, 0.32, 0.16), creamMat, px, 0.72, -0.32);
        p.rotation.z = rot;
      }
      add(g, new THREE.BoxGeometry(1.52, 0.36, 0.72), woodMat, 0, 0.18, 0.92, true);
      add(g, new THREE.BoxGeometry(1.56, 0.05, 0.76), glassMat, 0, 0.39, 0.92, true);
      const prop = new THREE.Group();
      prop.position.set(0, 0.68, 0.92);
      add(prop, new THREE.OctahedronGeometry(0.18, 0), goldMat, 0, 0, 0, true);
      g.add(prop);
      this._shopProps[2] = prop;
      addShopSign(g, 2, 1.98, 2.1, -0.52);
      this._shopLevels[2] = g;
      this.group.add(g);
    }

    // === P3: Salottino VIP Neon + Boutique VIP ===
    {
      const g = new THREE.Group();
      const velvetMat = mk(0x172554, { roughness: 0.42, metalness: 0.2 });
      const neonCyan = new THREE.MeshStandardMaterial({ color: 0x38f2ff, emissive: 0x0ea5e9, emissiveIntensity: 1.5 });
      const neonPink = new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xdb2777, emissiveIntensity: 1.25 });
      const darkGlass = mk(0x111827, { roughness: 0.18, metalness: 0.45 });

      add(g, new THREE.BoxGeometry(2.46, 0.42, 1.06), velvetMat, 0, 0.35, -0.15, true);
      add(g, new THREE.BoxGeometry(2.46, 0.92, 0.28), velvetMat, 0, 0.86, -0.56, true);
      for (const side of [-1.1, 1.1]) add(g, new THREE.BoxGeometry(0.28, 0.68, 1.06), velvetMat, side, 0.52, -0.15, true);
      // Strisce LED neon sotto il divano e dietro lo schienale
      add(g, new THREE.BoxGeometry(2.38, 0.05, 0.98), neonCyan, 0, 0.12, -0.15);
      add(g, new THREE.BoxGeometry(2.44, 0.05, 0.05), neonPink, 0, 1.33, -0.56);
      for (const [px, col] of [[-0.65, 0x38bdf8], [0.65, 0xa855f7]]) {
        const p = add(g, new THREE.BoxGeometry(0.42, 0.32, 0.16), mk(col, { roughness: 0.45 }), px, 0.72, -0.32);
        p.rotation.z = px < 0 ? 0.18 : -0.18;
      }
      add(g, new THREE.BoxGeometry(1.56, 0.4, 0.74), darkGlass, 0, 0.2, 0.92, true);
      add(g, new THREE.BoxGeometry(1.6, 0.04, 0.78), neonCyan, 0, 0.41, 0.92);
      const prop = new THREE.Group();
      prop.position.set(0, 0.72, 0.92);
      add(prop, new THREE.TorusKnotGeometry(0.16, 0.045, 28, 8), neonCyan, 0, 0, 0, true);
      g.add(prop);
      this._shopProps[3] = prop;
      addShopSign(g, 3, 2.12, 2.2, -0.52);
      this._shopLevels[3] = g;
      this.group.add(g);
    }

    // === P4: Lounge Imperiale Dorata + Galleria d'Oro ===
    {
      const g = new THREE.Group();
      const noirMat = mk(0x18131d, { roughness: 0.36, metalness: 0.25 });
      const rubyMat = mk(0x9f1239, { roughness: 0.45 });
      const marbleMat = mk(0x121218, { roughness: 0.15, metalness: 0.35 });
      const goldGlow = new THREE.MeshStandardMaterial({ color: 0xffe08a, emissive: 0xd99b1e, emissiveIntensity: 1.15, metalness: 0.85, roughness: 0.2 });

      add(g, new THREE.BoxGeometry(2.5, 0.12, 1.1), goldMat, 0, 0.1, -0.15);
      add(g, new THREE.BoxGeometry(2.46, 0.4, 1.06), noirMat, 0, 0.36, -0.15, true);
      add(g, new THREE.BoxGeometry(2.48, 0.96, 0.3), noirMat, 0, 0.88, -0.56, true);
      add(g, new THREE.BoxGeometry(2.54, 0.08, 0.34), goldGlow, 0, 1.38, -0.56);
      for (const side of [-1.12, 1.12]) {
        add(g, new THREE.BoxGeometry(0.3, 0.72, 1.08), noirMat, side, 0.54, -0.15, true);
        add(g, new THREE.BoxGeometry(0.32, 0.07, 1.1), goldMat, side, 0.92, -0.15);
      }
      for (const [px, m] of [[-0.72, rubyMat], [0, goldMat], [0.72, rubyMat]]) {
        const p = add(g, new THREE.BoxGeometry(0.42, 0.32, 0.16), m, px, 0.74, -0.32);
        p.rotation.z = px === 0 ? 0 : px < 0 ? 0.18 : -0.18;
      }
      add(g, new THREE.BoxGeometry(1.62, 0.42, 0.78), marbleMat, 0, 0.21, 0.92, true);
      add(g, new THREE.BoxGeometry(1.68, 0.06, 0.84), goldGlow, 0, 0.44, 0.92);
      const prop = new THREE.Group();
      prop.position.set(0, 0.76, 0.92);
      add(prop, new THREE.TorusKnotGeometry(0.18, 0.05, 32, 8), goldGlow, 0, 0, 0, true);
      g.add(prop);
      this._shopProps[4] = prop;
      addShopSign(g, 4, 2.3, 2.35, -0.52, { chains: true });
      this._shopLevels[4] = g;
      this.group.add(g);
    }

    // === P5: DIVANO DI LUSSO RGB + SUPER CARTELLO RGB ===
    {
      const g = new THREE.Group();
      const carbonMat = mk(0x10131e, { roughness: 0.24, metalness: 0.38 });
      const plushMat = mk(0x1b1630, { roughness: 0.42, metalness: 0.18 });
      const marbleMat = mk(0x0c0e17, { roughness: 0.14, metalness: 0.42 });
      const makeRgb = (phase, intensity = 1.65) => {
        const m = new THREE.MeshStandardMaterial({
          color: 0x38f2ff,
          emissive: 0x38f2ff,
          emissiveIntensity: intensity,
          roughness: 0.18,
        });
        this._shopRgbMats.push({ mat: m, phase });
        return m;
      };
      const rgbBase = makeRgb(0.0, 1.8);
      const rgbArms = makeRgb(0.33, 1.55);
      const rgbTop = makeRgb(0.66, 1.75);
      const rgbTable = makeRgb(0.5, 1.65);

      // Pedana di lusso con bordo RGB luminoso sotto il divano
      add(g, new THREE.BoxGeometry(2.68, 0.06, 1.24), carbonMat, 0, 0.03, -0.15);
      add(g, new THREE.BoxGeometry(2.74, 0.045, 1.3), rgbBase, 0, 0.08, -0.15);
      // Seduta di lusso imbottita + cuscini ergonomici
      add(g, new THREE.BoxGeometry(2.48, 0.4, 1.06), carbonMat, 0, 0.34, -0.15, true);
      for (const sx of [-0.74, 0, 0.74]) {
        add(g, new THREE.BoxGeometry(0.7, 0.12, 0.96), plushMat, sx, 0.56, -0.12, true);
      }
      // Schienale alto trapuntato con cornice d'oro e barra LED RGB superiore
      add(g, new THREE.BoxGeometry(2.52, 1.05, 0.3), carbonMat, 0, 0.94, -0.56, true);
      for (const sx of [-0.74, 0, 0.74]) {
        add(g, new THREE.BoxGeometry(0.66, 0.72, 0.08), plushMat, sx, 0.96, -0.39, true);
      }
      add(g, new THREE.BoxGeometry(2.58, 0.07, 0.34), rgbTop, 0, 1.49, -0.56);
      // Braccioli di lusso con inserti oro e profili RGB
      for (const side of [-1.14, 1.14]) {
        add(g, new THREE.BoxGeometry(0.3, 0.74, 1.08), carbonMat, side, 0.56, -0.15, true);
        add(g, new THREE.BoxGeometry(0.32, 0.055, 1.1), goldMat, side, 0.95, -0.15);
        add(g, new THREE.BoxGeometry(0.05, 0.06, 1.08), rgbArms, side + (side < 0 ? -0.15 : 0.15), 0.78, -0.15);
      }
      // 3 cuscini reali (oro + bordini luminosi)
      for (const [px, col] of [[-0.78, 0xf4c44e], [0, 0x38bdf8], [0.78, 0xf4c44e]]) {
        const p = add(g, new THREE.BoxGeometry(0.42, 0.32, 0.16), mk(col, { roughness: 0.32, metalness: 0.45 }), px, 0.78, -0.28);
        p.rotation.z = px === 0 ? 0 : px < 0 ? 0.18 : -0.18;
      }
      // Tavolino RGB di lusso con trofeo/corona rotante RGB+Oro
      add(g, new THREE.BoxGeometry(1.66, 0.4, 0.8), marbleMat, 0, 0.2, 0.92, true);
      add(g, new THREE.BoxGeometry(1.72, 0.05, 0.86), rgbTable, 0, 0.42, 0.92);
      add(g, new THREE.BoxGeometry(1.72, 0.04, 0.86), rgbBase, 0, 0.04, 0.92);
      const prop = new THREE.Group();
      prop.position.set(0, 0.82, 0.92);
      add(prop, new THREE.TorusKnotGeometry(0.18, 0.055, 36, 10), goldMat, 0, 0, 0, true);
      const halo = add(prop, new THREE.TorusGeometry(0.28, 0.025, 8, 24), rgbTop, 0, 0, 0);
      halo.rotation.x = Math.PI / 2;
      g.add(prop);
      this._shopProps[5] = prop;

      // SUPER CARTELLO RGB appeso in alto con catenelle d'oro + cornice 3D RGB!
      addShopSign(g, 5, 2.55, 2.5, -0.52, { chains: true, rgbFrame: true });
      this._shopLevels[5] = g;
      this.group.add(g);
    }

    this.setShopPrestige(0);
  }

  /** Aggiorna il livello visibile del Negozio del Berò (P0–P5, come la Cucina della Friggitora). */
  setShopPrestige(level = 0) {
    if (this.stationType !== 'shop') return;
    const lv = Math.max(0, Math.min(5, Math.round(level || 0)));
    if (lv === this._shopPrestige) return;
    this._shopPrestige = lv;
    for (const [k, g] of Object.entries(this._shopLevels)) {
      g.visible = Number(k) === lv;
    }
    this._shopLogos[lv]?.draw(this._time);
  }

  _createSign(title, subtitle, accentHex) {
    const signGroup = new THREE.Group();
    const poleMat = new THREE.MeshStandardMaterial({
      color: 0xf4c44e,
      metalness: 0.75,
      roughness: 0.3,
    });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.0, 6), poleMat);
    pole.position.y = -0.5;
    signGroup.add(pole);

    const tex = createStationSignTexture(title, subtitle, accentHex);
    const boardMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissive: 0xffffff,
      emissiveMap: tex,
      emissiveIntensity: 0.48,
      roughness: 0.25,
    });
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.52, 0.08), boardMat);
    signGroup.add(board);
    return signGroup;
  }

  _buildBarGameStation(woodMat, goldMat, accentHex) {
    const cabinetMat = new THREE.MeshStandardMaterial({
      color: 0x1a1328,
      roughness: 0.45,
      metalness: 0.3,
      flatShading: true,
    });
    const neonMat = new THREE.MeshStandardMaterial({
      color: this.accentColor,
      emissive: this.accentColor,
      emissiveIntensity: 0.75,
      roughness: 0.25,
      flatShading: true,
    });

    // Base bancone/cabinato bar
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.96, 1.3), cabinetMat);
    base.position.set(0, 0.48, 0);
    base.castShadow = true;
    base.receiveShadow = true;
    this.group.add(base);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.08, 1.38), neonMat);
    trim.position.set(0, 0.98, 0);
    this.group.add(trim);

    // Superficie di gioco
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.05, 1.18), woodMat);
    top.position.set(0, 1.03, 0);
    this.group.add(top);

    // Oggetto 3D rotante sul tavolo a seconda del gioco
    const prop = new THREE.Group();
    prop.position.set(0, 1.32, 0);
    if (this.stationType === 'bar_dice') {
      const d1 = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.28, 0.28),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 })
      );
      d1.position.set(-0.22, 0, 0);
      d1.rotation.set(0.4, 0.5, 0.2);
      const d2 = d1.clone();
      d2.position.set(0.22, 0.06, 0.06);
      d2.rotation.set(-0.3, 0.8, 0.5);
      prop.add(d1, d2);
    } else if (this.stationType === 'bar_plinko') {
      const pyramid = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.62, 4), neonMat);
      pyramid.rotation.y = Math.PI / 4;
      prop.add(pyramid);
    } else if (this.stationType === 'bar_mines') {
      const bomb = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 10, 8),
        new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.35, metalness: 0.6 })
      );
      const fuse = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), goldMat);
      fuse.position.y = 0.3;
      prop.add(bomb, fuse);
    } else if (this.stationType === 'bar_briscola') {
      for (let i = -1; i <= 1; i += 1) {
        const card = new THREE.Mesh(
          new THREE.BoxGeometry(0.22, 0.34, 0.03),
          new THREE.MeshStandardMaterial({ color: i === 0 ? 0xfde047 : 0xf8fafc, roughness: 0.35 })
        );
        card.position.set(i * 0.2, 0, i * 0.04);
        card.rotation.z = -i * 0.22;
        prop.add(card);
      }
    } else if (this.stationType === 'bar_foosball') {
      // Vero campo da Calcio Balilla 3D sul piano con aste metalliche e omini rossi/blu!
      prop.position.set(0, 1.07, 0);
      const pitch = new THREE.Mesh(
        new THREE.BoxGeometry(1.48, 0.04, 0.96),
        new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.7 })
      );
      prop.add(pitch);
      const rodMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 });
      const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 });
      const blueMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.4 });
      for (let r = 0; r < 4; r += 1) {
        const rx = -0.48 + r * 0.32;
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.24, 6), rodMat);
        rod.rotation.x = Math.PI / 2;
        rod.position.set(rx, 0.12, 0);
        prop.add(rod);
        for (const fz of [-0.22, 0.22]) {
          const fig = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.15, 0.06), r % 2 === 0 ? redMat : blueMat);
          fig.position.set(rx, 0.1, fz);
          prop.add(fig);
        }
      }
      const ball = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 10, 8),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 })
      );
      ball.position.set(0, 0.065, 0);
      prop.add(ball);
    } else if (this.stationType === 'bar_darts') {
      // Vero Bersaglio Freccette 3D con anelli rosso/verde/bianco e 3 freccette conficcate!
      prop.position.set(0, 1.44, 0);
      const boardOuter = new THREE.Mesh(
        new THREE.CylinderGeometry(0.36, 0.36, 0.06, 20),
        new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.6 })
      );
      boardOuter.rotation.x = Math.PI / 2;
      const ring1 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.28, 0.068, 20),
        new THREE.MeshStandardMaterial({ color: 0xf5ecd7, roughness: 0.6 })
      );
      ring1.rotation.x = Math.PI / 2;
      const ring2 = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 0.074, 20),
        new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.5 })
      );
      ring2.rotation.x = Math.PI / 2;
      const bull = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.075, 0.082, 16),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x7f1d1d, emissiveIntensity: 0.5 })
      );
      bull.rotation.x = Math.PI / 2;
      prop.add(boardOuter, ring1, ring2, bull);
      for (const [dx, dy] of [
        [0.03, 0.02],
        [-0.08, 0.11],
        [0.12, -0.06],
      ]) {
        const dart = new THREE.Mesh(
          new THREE.ConeGeometry(0.028, 0.18, 6),
          new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.5, roughness: 0.3 })
        );
        dart.rotation.x = -Math.PI / 2;
        dart.position.set(dx, dy, 0.12);
        prop.add(dart);
      }
    } else {
      // Corsa dei Mezzi: trofeo / bandiera a scacchi dorata
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.14, 0.38, 8), goldMat);
      prop.add(cup);
    }
    this.group.add(prop);
    if (this.stationType !== 'bar_foosball') {
      this._floatingProp = prop;
    }

    // Cartello luminoso
    const sign = this._createSign(this.name.toUpperCase(), this.subtitle, accentHex);
    sign.position.set(0, 1.98, -0.52);
    this.group.add(sign);

    // Hitbox interazione invisibile
    const hit = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 2.2, 1.5),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.set(0, 1.1, 0);
    for (const mesh of [hit, base, top, sign]) {
      mesh.userData.interactable = this;
      this.interactableMeshes.push(mesh);
    }
    this.group.add(hit);
  }

  getPrompt(gameState, isTouch = false) {
    if (gameState.isJuventusMatchActive?.()) {
      return '⚫⚪ Gioca la Juventus, corri a guardarla!';
    }
    if (this.stationType === 'shop') {
      return isTouch
        ? 'Negozio del Berò · Power-Up & Premi'
        : '[E] o [Click] Apri Negozio dei Sogni del Berò';
    }
    if (this.stationType.startsWith('bar_')) {
      return isTouch ? `Gioca a ${this.name}` : `[E] o [Click] Gioca a ${this.name}`;
    }

    const progress = gameState.mealProgress?.[this.stationType];
    if (progress?.skippedByWork) {
      return isTouch
        ? `${this.name} · Saltato (dato dal lavoro)`
        : `[E] o [Click] ${this.name} — Saltato (hai pranzato al lavoro)`;
    }
    if (progress?.resolved) {
      const outcome = progress.won ? 'PRESO!' : progress.refunded ? 'RIMBORSATO' : 'SVELATO';
      return isTouch
        ? `${this.name} (${outcome}) · Vedi risultato`
        : `[E] o [Click] ${this.name} (${outcome}) — Vedi dettagli`;
    }

    return isTouch
      ? `Scommetti su ${this.name}`
      : `[E] o [Click] Scommetti sul piatto di ${this.name}`;
  }

  interact() {
    if (typeof this.onOpen === 'function') {
      this.onOpen(this.stationType);
    }
  }

  update(dt, gameState) {
    this._time += dt;

    if (this._floatingProp) {
      this._floatingProp.rotation.y += dt * 0.75;
    }

    if (this.stationType === 'shop') {
      const lv = this._shopPrestige;
      this._shopLogos[lv]?.update(dt, this._time);
      const prop = this._shopProps[lv];
      if (prop) {
        prop.rotation.y += dt * (lv >= 5 ? 1.2 : 0.8);
        if (lv >= 4) prop.position.y = (lv === 5 ? 0.82 : 0.76) + Math.sin(this._time * 2.6) * 0.05;
      }
      if (lv === 5 && this._shopRgbMats.length) {
        for (const item of this._shopRgbMats) {
          const hue = (this._time * 0.22 + item.phase) % 1;
          item.mat.color.setHSL(hue, 0.95, 0.6);
          item.mat.emissive.setHSL(hue, 0.95, 0.52);
        }
      }
    }

    if (this._statusGem && this._statusGemMat) {
      this._statusGem.rotation.y += dt * 1.4;
      this._statusGem.position.y = 2.52 + Math.sin(this._time * 2.6) * 0.1;

      if (this.stationType !== 'shop' && gameState?.mealProgress) {
        const progress = gameState.mealProgress[this.stationType];
        if (progress?.resolved) {
          const colorHex = progress.won ? 0x2ed573 : progress.refunded ? 0x38bdf8 : 0x7c718c;
          this._statusGemMat.color.setHex(colorHex);
          this._statusGemMat.emissive.setHex(colorHex);
          this._statusGemMat.emissiveIntensity = progress.won ? 1.2 : 0.4;
        } else {
          this._statusGemMat.color.setHex(this.accentColor);
          this._statusGemMat.emissive.setHex(this.accentColor);
          this._statusGemMat.emissiveIntensity = 0.85 + Math.sin(this._time * 4) * 0.25;
        }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Cucina del Prestigio (v5.44.0)
  // ---------------------------------------------------------------------------

  /** Sposta il tavolo (gruppo 3D e collisione). */
  moveTo(x, z, rotationY = this.rotationY) {
    this.position.set(x, this.position.y, z);
    this.rotationY = rotationY;
    this.group.position.copy(this.position);
    this.group.rotation.y = rotationY;
    if (this._collider) Object.assign(this._collider, this._computeBounds());
  }

  /** Piatti sul bancone: niente tavolo, niente collisione (la fa il bancone). */
  setCounterMode(on) {
    this._counterMode = Boolean(on);
    for (const m of this._tableParts) m.visible = !this._counterMode;
    this._placeDishDecor();
  }

  /** 0 = piatti di sempre, 1 = più ricchi, 2 = più invitanti, 3 = prelibatezze da stellato. */
  setDishTier(tier) {
    const t = Math.max(0, Math.min(3, Math.round(tier || 0)));
    this._dishTier = t;
    if (t > 0 && !this._dishDecor[t]) {
      this._dishDecor[t] = this._buildDishDecor(t);
      this.group.add(this._dishDecor[t]);
    }
    for (const [k, g] of Object.entries(this._dishDecor)) g.visible = Number(k) === t;
    this._placeDishDecor();
  }

  _placeDishDecor() {
    // Sul bancone (piano a y ≈ 1.03) i contorni vanno alla stessa altezza del piano.
    const baseY = this.stationType === 'merenda' ? 1.06 : 1.01;
    for (const g of Object.values(this._dishDecor)) g.position.y = this._counterMode ? 1.03 - baseY : 0;
  }

  _buildDishDecor(tier) {
    const g = new THREE.Group();
    const isMerenda = this.stationType === 'merenda';
    const y = isMerenda ? 1.06 : 1.01;
    const m = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, flatShading: true, ...extra });
    const gold = m(0xf4c44e, { metalness: 0.9, roughness: 0.2 });
    const white = m(0xfbf8f1, { roughness: 0.25 });
    const add = (geo, material, x, yy, z) => {
      const mesh = new THREE.Mesh(geo, material);
      mesh.position.set(x, yy, z);
      g.add(mesh);
      return mesh;
    };
    const plate = (x, z, r = 0.2, fancy = false) => add(new THREE.CylinderGeometry(r, r * 0.85, 0.03, 12), fancy ? gold : white, x, y + 0.015, z);
    // Contorni lungo il piano (soprattutto a destra e sinistra, così entrano anche sul bancone).
    const sides = [-0.75, 0.75];
    const foodCols = isMerenda ? [0xd98a36, 0xf4a3b4, 0x7b4a2e] : [0xe9c46a, 0xc0392b, 0x8ab17d];

    // Livello 1: due piatti di contorno e un cestino di pane / biscotti
    sides.forEach((x, i) => {
      plate(x, 0.15);
      if (isMerenda) {
        for (let k = 0; k < 3; k += 1) add(new THREE.CylinderGeometry(0.06, 0.06, 0.025, 10), m(foodCols[k]), x - 0.07 + k * 0.07, y + 0.05 + k * 0.01, 0.15);
      } else {
        add(new THREE.SphereGeometry(0.1, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), m(foodCols[i]), x, y + 0.03, 0.15);
      }
    });
    add(new THREE.CylinderGeometry(0.16, 0.12, 0.1, 8), m(0xb8863b), 0.42, y + 0.05, -0.28);
    for (let k = 0; k < 3; k += 1) add(new THREE.CapsuleGeometry(0.035, 0.12, 2, 6), m(0xe8b86a), 0.38 + k * 0.04, y + 0.13, -0.28).rotation.z = Math.PI / 2;

    if (tier >= 2) {
      // Livello 2: alzatina a due piani, calici e tocchi di verde
      add(new THREE.CylinderGeometry(0.02, 0.02, 0.36, 6), gold, -0.42, y + 0.18, -0.28);
      add(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 12), white, -0.42, y + 0.12, -0.28);
      add(new THREE.CylinderGeometry(0.14, 0.14, 0.02, 12), white, -0.42, y + 0.32, -0.28);
      for (let k = 0; k < 4; k += 1) add(new THREE.IcosahedronGeometry(0.045, 0), m(foodCols[k % 3]), -0.42 + Math.cos(k * 1.57) * 0.12, y + 0.16, -0.28 + Math.sin(k * 1.57) * 0.12);
      for (let k = 0; k < 2; k += 1) add(new THREE.IcosahedronGeometry(0.04, 0), m(foodCols[(k + 1) % 3]), -0.42 + (k - 0.5) * 0.12, y + 0.35, -0.28);
      for (const x of [-1.0, 1.0]) {
        const glass = new THREE.MeshStandardMaterial({ color: 0xcfefff, transparent: true, opacity: 0.45, roughness: 0.05 });
        add(new THREE.CylinderGeometry(0.01, 0.01, 0.14, 6), glass, x, y + 0.07, -0.05);
        add(new THREE.CylinderGeometry(0.06, 0.03, 0.12, 10), glass, x, y + 0.2, -0.05);
        add(new THREE.CylinderGeometry(0.05, 0.03, 0.06, 10), m(isMerenda ? 0xf2c14e : 0x7a1730), x, y + 0.18, -0.05);
      }
      sides.forEach((x) => add(new THREE.IcosahedronGeometry(0.035, 0), m(0x3f9a3c), x + 0.05, y + 0.11, 0.18));
    }

    if (tier >= 3) {
      // Livello 3: piatti d'oro con creazioni a torre, candelabro e fiore
      sides.forEach((x, i) => {
        plate(x, -0.2, 0.22, true);
        add(new THREE.CylinderGeometry(0.07, 0.09, 0.08, 10), m(foodCols[(i + 2) % 3]), x, y + 0.07, -0.2);
        add(new THREE.CylinderGeometry(0.05, 0.07, 0.07, 10), m(foodCols[(i + 1) % 3]), x, y + 0.145, -0.2);
        add(new THREE.ConeGeometry(0.04, 0.1, 6), m(0xffd76a, { emissive: 0xb07a10, emissiveIntensity: 0.4 }), x, y + 0.23, -0.2);
        for (let k = 0; k < 5; k += 1) add(new THREE.SphereGeometry(0.015, 6, 4), m(0x111111, { roughness: 0.1 }), x + Math.cos(k * 1.26) * 0.15, y + 0.04, -0.2 + Math.sin(k * 1.26) * 0.15);
      });
      add(new THREE.CylinderGeometry(0.03, 0.06, 0.5, 8), gold, 0.0, y + 0.25, -0.5);
      for (const dx of [-0.14, 0, 0.14]) {
        add(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 6), m(0xfff3d6), dx, y + 0.58, -0.5);
        add(new THREE.ConeGeometry(0.018, 0.05, 6), new THREE.MeshStandardMaterial({ color: 0xffc83d, emissive: 0xff8c1a, emissiveIntensity: 1.8 }), dx, y + 0.69, -0.5);
      }
      add(new THREE.CylinderGeometry(0.16, 0.16, 0.02, 10), gold, 0.0, y + 0.5, -0.5);
      add(new THREE.CylinderGeometry(0.04, 0.05, 0.14, 8), m(0xe0f7ff, { transparent: true, opacity: 0.6 }), 1.0, y + 0.07, 0.25);
      add(new THREE.IcosahedronGeometry(0.06, 0), m(0xe63977), 1.0, y + 0.2, 0.25);
    }
    return g;
  }

  _computeBounds() {
    if (this.stationType === 'shop') {
      if (Math.abs(Math.sin(this.rotationY)) > 0.7) {
        const facesNegX = Math.sin(this.rotationY) < 0;
        return {
          minX: this.position.x - (facesNegX ? 1.38 : 0.8),
          maxX: this.position.x + (facesNegX ? 0.8 : 1.38),
          minZ: this.position.z - 1.28,
          maxZ: this.position.z + 1.28,
        };
      }
      return {
        minX: this.position.x - 1.45,
        maxX: this.position.x + 1.45,
        minZ: this.position.z - 1.15,
        maxZ: this.position.z + 1.45,
      };
    }
    return {
      minX: this.position.x - 1.18,
      maxX: this.position.x + 1.18,
      minZ: this.position.z - 1.18,
      maxZ: this.position.z + 1.18,
    };
  }

  /** Collisione del tavolo: lo stesso oggetto viene aggiornato da moveTo e spento sul bancone. */
  getColliderBounds() {
    if (!this._collider) {
      this._collider = { ...this._computeBounds(), isActive: () => !this._counterMode };
    }
    return this._collider;
  }

  dispose() {
    disposeObject3D(this.group);
    this.interactableMeshes.length = 0;
  }
}
