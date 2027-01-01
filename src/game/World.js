import * as THREE from 'three';
import { STATION_GAME } from './GuideCatalog.js';
import { disposeObject3D } from '../core/Engine.js';
import { SlotMachine } from './entities/SlotMachine.js';
import { BettingStation } from './entities/BettingStation.js';
import { BeroBedroom } from './entities/BeroBedroom.js';
import { KitchenExtras } from './entities/KitchenCharacters.js';
import { KitchenPrestige } from './entities/KitchenPrestige.js';
import { ParticleSystem } from './ParticleSystem.js';
import { getJeepPremiumPaintById, LIBERTY_PAINTS } from './MoneySinkCatalog.js';
import { JEEP_AVENGER } from './ShopCatalog.js';
import { buildJeepAvenger3D } from './entities/JeepAvengerBuilder.js';
import { buildLiberty150S, applyLibertyLook } from './entities/LibertyBuilder.js';
import { createHdBannerTexture } from './utils/BannerTextureBuilder.js';
import { MaffucciZone, MAFFUCCI_BOUNDS, MAFFUCCI_ARRIVAL, MAFFUCCI_ORIGIN, buildPerson } from './entities/MaffucciZone.js';
import { buildFriend } from './entities/FriendBuilder.js';
import { createKaraokeTV } from './entities/KaraokeTV.js';
import { FRIEND_AVATARS, MARIKA_LOOK, addFriendExtras, addCoupleHeart } from './entities/FriendStyles.js';

// v5.75.0: punti liberi dove camminano gli amici in visita (Cucina e Sala Giochi, passando dall'arco).
// v5.85.0: dove aspetta il Sandro (davanti ai tavoli, tra Pranzo e Merenda), libero a ogni Prestigio.
const SANDRO_SPOT = { x: -2.2, z: -2.5 };
/**
 * 🧗 Salire sugli oggetti (v5.111.0). coverage = parte della pianta che una mesh deve coprire per fare da piano;
 * maxTop = oltre è un muro; snap = tolleranza dei piedi sul piano; edge = quanto del raggio può stare fuori dal bordo;
 * perFrame = collider calcolati al massimo a fotogramma; maxArea = piante più grandi (stanze) restano muri.
 */
export const CLIMB = { coverage: 0.2, maxTop: 1.6, snap: 0.06, edge: 0.4, perFrame: 2, maxArea: 30, bodyCoverage: 0.08, bodyRise: 0.9 };
// v5.103.0: Marika sulla porta della Camera (dentro, appena oltre il muro a z 6,5), girata verso il letto.
const MARIKA_SPOT = { x: 0, z: 6.95 };
const MARIKA = { id: 'marika', name: 'Marika', look: MARIKA_LOOK };
const FRIEND_WALK_NODES = {
  A: { x: -2.6, z: 3.6, area: 'Cucina' },
  B: { x: 3.5, z: 2.2, area: 'Cucina' },
  C: { x: -5.5, z: 1.2, area: 'Cucina' },
  D: { x: -7.0, z: -1.5, area: 'Cucina' },
  E: { x: 1.0, z: 0.6, area: 'Cucina' },
  F: { x: -10.5, z: -1.5, area: 'Sala Giochi' },
  G: { x: -14.5, z: -3.2, area: 'Sala Giochi' },
  H: { x: -21.0, z: -2.5, area: 'Sala Giochi' },
  I: { x: -21.0, z: 6.8, area: 'Sala Giochi' },
  J: { x: -13.6, z: 6.4, area: 'Sala Giochi' },
};
const FRIEND_WALK_EDGES = { A: ['B', 'C', 'E'], B: ['A', 'E'], C: ['A', 'E', 'D'], D: ['C', 'F'], E: ['A', 'B', 'C'], F: ['D', 'G', 'J'], G: ['F', 'H'], H: ['G', 'I'], I: ['H', 'J'], J: ['I', 'F'] };
import { FRIENDS } from './LifeCatalog.js';
import { RoyalWing, ROYAL_DOOR } from './entities/RoyalWing.js';
import { MaffucciRoute, MAFFUCCI_GATE } from './entities/MaffucciRoute.js';
import { MoonZone, MOON_BOUNDS, MOON_ARRIVAL } from './entities/MoonZone.js';
import { formatNum } from './utils/MoneyFormat.js';

function createCarpetTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#4e1222';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#9c6f2e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(128, 12);
  ctx.lineTo(244, 128);
  ctx.lineTo(128, 244);
  ctx.lineTo(12, 128);
  ctx.closePath();
  ctx.stroke();

  ctx.fillStyle = '#6a182d';
  ctx.beginPath();
  ctx.moveTo(128, 48);
  ctx.lineTo(208, 128);
  ctx.lineTo(128, 208);
  ctx.lineTo(48, 128);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#c89b3c';
  ctx.beginPath();
  ctx.arc(128, 128, 12, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(12, 9);
  texture.anisotropy = 4;
  return texture;
}

function createCasinoBannerTexture() {
  return createHdBannerTexture({
    title: '★ CASINÒ BERÒ ★',
    accentHex: '#f5c249',
    style: 'hero',
    width: 1280,
    height: 320,
  });
}

function createSignTexture(title, subtitle, accentHex) {
  return createHdBannerTexture({
    title,
    subtitle: subtitle || '',
    accentHex: accentHex || '#f4c44e',
    style: 'standard',
    width: 1024,
    height: 240,
  });
}

/** v5.92.0: luci vere usate dal gruppo fisso (le più vicine tra quelle accese). */
export const LIGHT_POOL_HIGH = 12;
export const LIGHT_POOL_BATTERY = 6;

/** Colori dei Temi della casa (Ascensione). v5.96.0: tabella, con i temi delle Epoche. */
const HOUSE_THEME_PALETTES = {
  classic: { kitchenFloor: 0xffffff, arcadeFloor: 0x5c72c8, kitchenRunner: 0x8f1833, arcadeRunner: 0x2a1f5c, wall: 0x2a1530, arcadeWall: 0x1c1736, trim: 0xd9a841, trimEmissive: 0x000000, trimGlow: 0, lights: [0xff4d88, 0x38e8ff, 0xc084fc] },
  gold_marble: { kitchenFloor: 0x6e5628, arcadeFloor: 0x3d3222, kitchenRunner: 0xb8860b, arcadeRunner: 0x8c6218, wall: 0x1c1610, arcadeWall: 0x17120c, trim: 0xffdf5e, trimEmissive: 0x6e4700, trimGlow: 0.55, lights: [0xffd166, 0xffe082, 0xffb703] },
  cyber_versilia: { kitchenFloor: 0x284e7a, arcadeFloor: 0x2a1858, kitchenRunner: 0x00b4d8, arcadeRunner: 0xd91cff, wall: 0x0d162c, arcadeWall: 0x130926, trim: 0x38f2ff, trimEmissive: 0x00a8e8, trimGlow: 0.85, lights: [0xff2a9d, 0x00f5ff, 0x9b5de5] },
  darsena: { kitchenFloor: 0xc9a27a, arcadeFloor: 0x2f5f7a, kitchenRunner: 0x1e6091, arcadeRunner: 0x168aad, wall: 0x0f2a3d, arcadeWall: 0x0b2233, trim: 0xf1f5f9, trimEmissive: 0x0e7490, trimGlow: 0.45, lights: [0x22d3ee, 0x67e8f9, 0x38bdf8] },
  trattoria: { kitchenFloor: 0xc2703d, arcadeFloor: 0x7a3e22, kitchenRunner: 0xb91c1c, arcadeRunner: 0x9a3412, wall: 0x3b2216, arcadeWall: 0x2e1a10, trim: 0xfbbf24, trimEmissive: 0x92400e, trimGlow: 0.5, lights: [0xfb923c, 0xfcd34d, 0xf97316] },
  reggia_avorio: { kitchenFloor: 0xf5f0e1, arcadeFloor: 0xd9cfb4, kitchenRunner: 0x7e1d4f, arcadeRunner: 0x5b1a6b, wall: 0x3a2f45, arcadeWall: 0x2c2436, trim: 0xffe066, trimEmissive: 0xb88a00, trimGlow: 0.7, lights: [0xfacc15, 0xfff3b0, 0xe9d5ff] },
};

export class World {
  /**
   * @param {THREE.Scene} scene
   * @param {object} [callbacks]
   */
  constructor(scene, callbacks = {}) {
    this.scene = scene;
    this.callbacks = callbacks;
    this.root = new THREE.Group();

    // Sala Giochi dedicata (Ovest, estesa fin dietro la Camera!): x in [-26.5, -8.5], z in [-9.5, 14.5]
    // Cucina (Centro): x in [-8.5, 11.5], z in [-9.5, 6.5]
    // Camera di Berò (Sud): x in [-5.5, 5.5], z in [6.5, 14.5]
    // Garage (Est): x in [11.5, 19.2], z in [-5.8, 1.2]
    this.westX = -26.5;
    this.arcadeDividerX = -8.5;
    this.eastKitchenX = 11.5;
    this.garageEastX = 19.2;
    this.kitchenNorthZ = -9.5;
    this.dividerZ = 6.5;
    this.bedroomSouthZ = 14.5;
    this.roomHeight = 6.2;

    this.colliders = [];
    this._climbVer = 1; // v5.111.0: altezze degli oggetti da ricalcolare quando cambia la casa
    this._climbBudget = CLIMB.perFrame;
    this._climbMeshes = null;
    this.entities = [];
    this.interactableMeshes = [];
    this._chandeliers = [];

    this._jeepGroup = null;
    this._jeepBodyMat = null;
    this._jeepRoofMat = null;
    this._jeepHeadlightMat = null;
    this._jeepPlaceholder = null;
    this._jeepMechanicSign = null;
    this._scooterGroup = null;
    this._jeepTuningMeshes = new Map();
    this._jeepNeonMat = null;
    this._jeepTangaPivot = null;
    this._goldStatueGroup = null;
    this._goldStatuePivot = null;
    this._dadGroup = null;
    this._dadArm = null;
    this._dadLegs = [];
    this._dadWasActive = false;
    this._time = 0;

    this._bedroom = null;
    this._extras = null;
    this.particles = null;

    this._hemiLight = null;
    this._dirLight = null;
    this._warmLights = [];
    this._arcadeLights = [];
    this._themeMats = {};
    this._appliedHouseTheme = null;
    this._targetBgColor = new THREE.Color(0x160c18);
    this._targetDirColor = new THREE.Color(0xfff1d6);
    this._targetSkyColor = new THREE.Color(0x4da8ff);
  }

  init(gameState) {
    this._setupLights();
    this._buildKitchenCasinoRoom();
    this._buildBedroom();
    this._buildGarage();
    this._buildPillarsAndDecor();
    this._buildKaraokeTv();
    this._buildDreamHall(); // 🌅 Sala dei Sogni in Camera (v6.9.0)
    this._buildChandeliers();
    this._buildGoldStatue();
    this._buildDadNpc();
    this._buildKitchenExtras();
    this._buildSurpriseParty();
    this._buildMaffucciZone();
    this._buildRoyalWing();
    this._spawnGameStations();
    this._buildLifeExtras();
    this._buildGoalMarker();

    this.particles = new ParticleSystem(this.scene);
    this.particles.init(this._extras.steamPosition);
    this._buildKitchenPrestige();

    this._installLightProxies();
    this._installLightPool(LIGHT_POOL_HIGH);
    this._adoptHouseCarpets();
    this.syncUnlocks(gameState);
    this.scene.add(this.root);
  }

  // === LUCI SEMPRE CONTATE (v5.34.2) ===
  // Three.js ricompila TUTTI i materiali quando cambia il numero di luci visibili. Le luci dentro
  // gruppi che si mostrano/nascondono (segnalino del letto col Babbo/INPS, torta della festa,
  // Statua d'Oro, Stele…) facevano bloccare il gioco per qualche secondo quando apparivano.
  // Ogni luce di questo tipo diventa una "copia" sempre accesa nella radice: l'originale resta
  // nascosto e la copia ne segue posizione, colore e intensità (0 quando il suo gruppo è nascosto).
  _installLightProxies() {
    this._lightProxies = [];
    const found = [];
    this.root.traverse((obj) => {
      if (obj.isPointLight && obj.parent && obj.parent !== this.root) found.push(obj);
    });
    for (const src of found) {
      const proxy = new THREE.PointLight(src.color, 0, src.distance, src.decay);
      proxy.userData.isLightProxy = true;
      this.root.add(proxy);
      this._lightProxies.push({ src, proxy });
    }
    this._syncLightProxies();
  }

  _syncLightProxies() {
    if (!this._lightProxies?.length) return;
    // v5.90.0: aggiorna solo la catena di genitori di ogni luce (prima: tutta la scena a ogni fotogramma).
    for (const { src, proxy } of this._lightProxies) {
      // L'originale non deve mai essere contato dal renderer: lo teniamo nascosto.
      if (src.visible) {
        src.userData.wasVisible = true;
        src.visible = false;
      }
      let shown = src.userData.wasVisible !== false;
      for (let p = src.parent; p && p !== this.root; p = p.parent) {
        if (!p.visible) {
          shown = false;
          break;
        }
      }
      proxy.intensity = shown ? src.intensity : 0;
      proxy.color.copy(src.color);
      proxy.distance = src.distance;
      proxy.decay = src.decay;
      if (shown) {
        src.updateWorldMatrix(true, false);
        proxy.position.setFromMatrixPosition(src.matrixWorld);
      }
    }
  }

  // === LUCI A GRUPPO FISSO (v5.92.0) ===
  // La scheda video calcola per ogni pixel TUTTE le luci visibili, anche quelle a intensità 0
  // (le copie delle luci nascoste). Ora tutte le PointLight della casa sono "virtuali" (nascoste) e
  // un gruppo fisso di luci vere copia le più vicine tra quelle accese, con una dissolvenza quando
  // cambiano. Il numero di luci resta fisso: niente ricompilazioni degli shader.
  _installLightPool(size) {
    this._poolSources = [];
    for (const obj of this.root.children) {
      if (obj.isPointLight && !obj.userData.poolSlot) {
        obj.userData.poolWant = obj.visible;
        obj.visible = false;
        this._poolSources.push(obj);
      }
    }
    this._poolSlots = [];
    this._poolFirst = true;
    this.setLightBudget(size);
  }

  /** Quante luci vere usare (12 di base, 6 in modalità Batteria). Cambiarlo ricompila una volta. */
  setLightBudget(size) {
    if (!this._poolSlots) return;
    const n = Math.max(1, Math.round(size));
    while (this._poolSlots.length < n) {
      const light = new THREE.PointLight(0xffffff, 0, 10, 1.5);
      light.userData.poolSlot = true;
      this.root.add(light);
      this._poolSlots.push({ light, src: null, fade: 0 });
    }
    while (this._poolSlots.length > n) {
      const slot = this._poolSlots.pop();
      this.root.remove(slot.light);
      slot.light.dispose?.();
    }
    this._poolFirst = true;
  }

  _syncLightPool(dt, viewPos) {
    if (!this._poolSlots?.length || !viewPos) return;
    const tmp = this._poolTmp || (this._poolTmp = new THREE.Vector3());
    const picks = [];
    for (const src of this._poolSources) {
      // le copie delle luci nascoste (v5.34.2) hanno intensità 0 quando il loro gruppo è nascosto
      if (src.visible) {
        src.userData.poolWant = true;
        src.visible = false;
      }
      if (!src.userData.poolWant || !(src.intensity > 0.001)) continue;
      src.updateWorldMatrix(true, false);
      tmp.setFromMatrixPosition(src.matrixWorld);
      const d = tmp.distanceTo(viewPos);
      const reach = src.distance > 0 ? src.distance : 60;
      if (d > reach + 14) continue;
      picks.push({ src, score: d - reach * 0.35, x: tmp.x, y: tmp.y, z: tmp.z });
    }
    picks.sort((a, b) => a.score - b.score);
    const chosen = new Map(picks.slice(0, this._poolSlots.length).map((p) => [p.src, p]));
    const step = this._poolFirst ? 1 : Math.min(1, dt * 4);
    for (const slot of this._poolSlots) {
      if (slot.src && !chosen.has(slot.src)) {
        slot.fade -= step;
        if (slot.fade <= 0) {
          slot.fade = 0;
          slot.src = null;
        }
      }
    }
    const used = new Set(this._poolSlots.map((s) => s.src).filter(Boolean));
    for (const [src] of chosen) {
      if (used.has(src)) continue;
      const free = this._poolSlots.find((s) => !s.src);
      if (!free) break;
      free.src = src;
      free.fade = this._poolFirst ? 1 : 0;
      used.add(src);
    }
    for (const slot of this._poolSlots) {
      const { light, src } = slot;
      if (!src) {
        light.intensity = 0;
        continue;
      }
      const p = chosen.get(src);
      if (p) {
        slot.fade = Math.min(1, slot.fade + step);
        light.position.set(p.x, p.y, p.z);
      }
      light.color.copy(src.color);
      light.distance = src.distance;
      light.decay = src.decay;
      light.intensity = src.intensity * slot.fade;
    }
    this._poolFirst = false;
  }

  spawnConfetti(position) {
    this.particles?.spawnConfetti(position);
  }

  _setupLights() {
    const isMobile = Boolean(
      window.matchMedia?.('(pointer: coarse)').matches ||
        navigator.maxTouchPoints > 0 ||
        'ontouchstart' in window
    );

    this._hemiLight = new THREE.HemisphereLight(0xffebd6, 0x26122c, 0.9);
    this.root.add(this._hemiLight);

    this._dirLight = new THREE.DirectionalLight(0xfff1d6, 0.9);
    this._dirLight.position.set(5, 11, 6);
    this._dirLight.castShadow = true;
    const shadowRes = isMobile ? 512 : 1024;
    this._dirLight.shadow.mapSize.set(shadowRes, shadowRes);
    this._dirLight.shadow.camera.near = 1;
    this._dirLight.shadow.camera.far = 40;
    this._dirLight.shadow.camera.left = -28;
    this._dirLight.shadow.camera.right = 20;
    this._dirLight.shadow.camera.top = 16;
    this._dirLight.shadow.camera.bottom = -16;
    this._dirLight.shadow.bias = -0.0005;
    this.root.add(this._dirLight);

    const warmLightNorth = new THREE.PointLight(0xffca7a, 36, 20, 1.5);
    warmLightNorth.position.set(0, 4.8, -3.5);
    this.root.add(warmLightNorth);

    const warmLightSouth = new THREE.PointLight(0xffca7a, 30, 19, 1.5);
    warmLightSouth.position.set(0, 4.8, 2.5);
    this.root.add(warmLightSouth);
    this._warmLights.push(warmLightNorth, warmLightSouth);

    const arcadeLightNorth = new THREE.PointLight(0xff4d88, 30, 24, 1.4);
    arcadeLightNorth.position.set(-17.5, 4.8, -3.5);
    this.root.add(arcadeLightNorth);
    const arcadeLightMid = new THREE.PointLight(0x38e8ff, 30, 24, 1.4);
    arcadeLightMid.position.set(-17.5, 4.8, 4.0);
    this.root.add(arcadeLightMid);
    const arcadeLightSouth = new THREE.PointLight(0xc084fc, 28, 22, 1.4);
    arcadeLightSouth.position.set(-17.5, 4.8, 10.5);
    this.root.add(arcadeLightSouth);
    this._arcadeLights.push(arcadeLightNorth, arcadeLightMid, arcadeLightSouth);
    this._warmLights.push(arcadeLightNorth, arcadeLightMid, arcadeLightSouth);

    const garageLight = new THREE.PointLight(0xfff4d4, 28, 14, 1.4);
    garageLight.position.set(15.4, 3.8, -2.3);
    this.root.add(garageLight);
  }

  _buildKitchenCasinoRoom() {
    const kitchenW = this.eastKitchenX - this.arcadeDividerX; // 20m (x in [-8.5, 11.5])
    const kitchenCX = (this.arcadeDividerX + this.eastKitchenX) / 2; // +1.5
    const kitchenDepth = this.dividerZ - this.kitchenNorthZ; // 16m (z in [-9.5, 6.5])
    const kitchenCZ = (this.kitchenNorthZ + this.dividerZ) / 2; // -1.5

    const arcadeW = this.arcadeDividerX - this.westX; // 18m (x in [-26.5, -8.5])
    const arcadeCX = (this.westX + this.arcadeDividerX) / 2; // -17.5
    const arcadeDepth = this.bedroomSouthZ - this.kitchenNorthZ; // 24m (z in [-9.5, 14.5] fin dietro la Camera!)
    const arcadeCZ = (this.kitchenNorthZ + this.bedroomSouthZ) / 2; // +2.5
    const totalNorthW = this.eastKitchenX - this.westX; // 38m
    const totalNorthCX = (this.westX + this.eastKitchenX) / 2; // -7.5
    const height = this.roomHeight;

    // Pavimento Cucina (moquette bordeaux calda: x in [-8.5, 11.5], z in [-9.5, 6.5])
    const carpetTex = createCarpetTexture();
    carpetTex.repeat.set(6, 5);
    const floorMat = new THREE.MeshStandardMaterial({
      map: carpetTex,
      roughness: 0.92,
      metalness: 0.02,
    });
    const kitchenFloor = new THREE.Mesh(new THREE.PlaneGeometry(kitchenW, kitchenDepth), floorMat);
    kitchenFloor.rotation.x = -Math.PI / 2;
    kitchenFloor.position.set(kitchenCX, 0, kitchenCZ);
    kitchenFloor.receiveShadow = true;
    this.root.add(kitchenFloor);

    // Pavimento Sala Giochi espansa (moquette blu-viola casinò: x in [-26.5, -8.5], z in [-9.5, 14.5])
    const arcadeCarpetTex = createCarpetTexture();
    arcadeCarpetTex.repeat.set(6, 8);
    const arcadeFloorMat = new THREE.MeshStandardMaterial({
      map: arcadeCarpetTex,
      color: 0x5c72c8,
      roughness: 0.88,
      metalness: 0.06,
    });
    const arcadeFloor = new THREE.Mesh(new THREE.PlaneGeometry(arcadeW, arcadeDepth), arcadeFloorMat);
    arcadeFloor.rotation.x = -Math.PI / 2;
    arcadeFloor.position.set(arcadeCX, 0.002, arcadeCZ);
    arcadeFloor.receiveShadow = true;
    this.root.add(arcadeFloor);

    const runnerMat = new THREE.MeshStandardMaterial({
      color: 0x8f1833,
      roughness: 0.85,
      flatShading: true,
    });
    const runner = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.02, kitchenDepth), runnerMat);
    runner.position.set(0, 0.01, kitchenCZ);
    runner.receiveShadow = true;
    runner.userData.houseCarpet = true;
    this.root.add(runner);

    // Passatoia verso l'arco della Sala Giochi (Ovest) + passatoia centrale longitudinale Sala Giochi
    const arcadeRunnerMat = new THREE.MeshStandardMaterial({
      color: 0x2a1f5c,
      roughness: 0.82,
      flatShading: true,
    });
    // v5.78.1: stessa quota della passatoia della Cucina (zero scalino) e 2 mm di stacco a x = -1.30 (niente facce coplanari)
    const westRunner = new THREE.Mesh(new THREE.BoxGeometry(18.998, 0.02, 2.6), arcadeRunnerMat);
    westRunner.position.set(-10.801, 0.01, -1.5);
    westRunner.receiveShadow = true;
    westRunner.userData.houseCarpet = true;
    this.root.add(westRunner);

    const arcadeAisleRunner = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.02, 16.5), arcadeRunnerMat);
    // v5.74.0: 1 cm sopra la passatoia Ovest che incrocia (a 2 mm le texture tremavano)
    arcadeAisleRunner.position.set(-17.5, 0.022, 2.4);
    arcadeAisleRunner.receiveShadow = true;
    arcadeAisleRunner.userData.houseCarpet = true;
    this.root.add(arcadeAisleRunner);

    // Soffitti Cucina e Sala Giochi espansa
    const ceilingMat = new THREE.MeshStandardMaterial({
      color: 0x1a1024,
      roughness: 0.85,
    });
    const kitchenCeiling = new THREE.Mesh(new THREE.PlaneGeometry(kitchenW, kitchenDepth), ceilingMat);
    kitchenCeiling.rotation.x = Math.PI / 2;
    kitchenCeiling.position.set(kitchenCX, height, kitchenCZ);
    this.root.add(kitchenCeiling);

    const arcadeCeiling = new THREE.Mesh(new THREE.PlaneGeometry(arcadeW, arcadeDepth), ceilingMat);
    arcadeCeiling.rotation.x = Math.PI / 2;
    arcadeCeiling.position.set(arcadeCX, height, arcadeCZ);
    this.root.add(arcadeCeiling);

    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x2a1530,
      roughness: 0.78,
      flatShading: true,
    });
    const arcadeWallMat = new THREE.MeshStandardMaterial({
      color: 0x1c1736,
      roughness: 0.76,
      flatShading: true,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xd9a841,
      roughness: 0.35,
      metalness: 0.65,
      flatShading: true,
    });

    this._themeMats = {
      kitchenFloor: floorMat,
      arcadeFloor: arcadeFloorMat,
      kitchenRunner: runnerMat,
      arcadeRunner: arcadeRunnerMat,
      wall: wallMat,
      arcadeWall: arcadeWallMat,
      trim: trimMat,
    };

    // Parete Nord continua, Parete Ovest Sala Giochi (24m) e Parete Sud Sala Giochi (18m)
    for (const spec of [
      { w: totalNorthW, h: height, x: totalNorthCX, z: this.kitchenNorthZ, ry: 0, mat: wallMat },
      { w: arcadeDepth, h: height, x: this.westX, z: arcadeCZ, ry: Math.PI / 2, mat: arcadeWallMat },
      { w: arcadeW, h: height, x: arcadeCX, z: this.bedroomSouthZ, ry: Math.PI, mat: arcadeWallMat },
    ]) {
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(spec.w, spec.h), spec.mat);
      wall.position.set(spec.x, height / 2, spec.z);
      wall.rotation.y = spec.ry;
      wall.receiveShadow = true;
      this.root.add(wall);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(spec.w, 0.14, 0.14), trimMat);
      trim.position.set(spec.x, 1.2, spec.z);
      trim.rotation.y = spec.ry;
      this.root.add(trim);
    }

    // === MURO DIVISORIO EST DELLA SALA GIOCHI (x = -8.5, da z = -9.5 fino a z = +14.5!) ===
    // Grande arco verso la Cucina: z in [-3.6, +0.6]
    const arcNorthLen = -3.6 - this.kitchenNorthZ; // 5.9m
    const arcSouthLen = this.bedroomSouthZ - 0.6; // 13.9m (continua fino a dietro la Camera!)
    const arcNorthWall = new THREE.Mesh(new THREE.BoxGeometry(0.32, height, arcNorthLen), wallMat);
    arcNorthWall.position.set(this.arcadeDividerX, height / 2, this.kitchenNorthZ + arcNorthLen / 2);
    this.root.add(arcNorthWall);

    const arcSouthWall = new THREE.Mesh(new THREE.BoxGeometry(0.32, height, arcSouthLen), wallMat);
    arcSouthWall.position.set(this.arcadeDividerX, height / 2, 0.6 + arcSouthLen / 2);
    this.root.add(arcSouthWall);

    const arcLintel = new THREE.Mesh(new THREE.BoxGeometry(0.32, height - 3.8, 4.3), wallMat);
    arcLintel.position.set(this.arcadeDividerX, 3.8 + (height - 3.8) / 2, -1.5);
    this.root.add(arcLintel);

    // Stipiti dorati attorno all'arco della Sala Giochi
    for (const pz of [-3.6, 0.6]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.46, 3.85, 0.24), trimMat);
      post.position.set(this.arcadeDividerX, 1.92, pz);
      this.root.add(post);
    }
    const arcBeam = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.24, 4.44), trimMat);
    arcBeam.position.set(this.arcadeDividerX, 3.85, -1.5);
    this.root.add(arcBeam);

    // Cartello luminoso lato Cucina -> Sala Giochi
    const toArcadeTex = createSignTexture(
      '← 🕹️ SALA GIOCHI',
      'CLASSIFICA LIVE · POKER · ROULETTE · 21 · SLOT · BAR',
      '#38e8ff'
    );
    const toArcadeSign = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.85, 4.2),
      new THREE.MeshStandardMaterial({
        map: toArcadeTex,
        emissive: 0xffffff,
        emissiveMap: toArcadeTex,
        emissiveIntensity: 0.62,
      })
    );
    toArcadeSign.position.set(this.arcadeDividerX + 0.24, 4.5, -1.5);
    this.root.add(toArcadeSign);

    // Cartello luminoso lato Sala Giochi -> Cucina & Camera
    const fromArcadeTex = createSignTexture(
      '🍳 CUCINA & CAMERA →',
      'MENÙ FRIGGITORA · NEGOZIO · GARAGE',
      '#f4c44e'
    );
    const fromArcadeSign = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.85, 4.2),
      new THREE.MeshStandardMaterial({
        map: fromArcadeTex,
        emissive: 0xffffff,
        emissiveMap: fromArcadeTex,
        emissiveIntensity: 0.58,
      })
    );
    fromArcadeSign.position.set(this.arcadeDividerX - 0.24, 4.5, -1.5);
    fromArcadeSign.rotation.y = Math.PI;
    this.root.add(fromArcadeSign);

    // Insegna luminosa sulla parete Ovest dentro la Sala Giochi
    const barSignTex = createSignTexture(
      '🕹️ SALA GIOCHI DEL BERÒ',
      'POKER · ROULETTE · 21 · SLOT · PLINKO · BALILLA · FRECCETTE',
      '#38e8ff'
    );
    const barSign = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 1.45, 9.6),
      new THREE.MeshStandardMaterial({
        map: barSignTex,
        emissive: 0xffffff,
        emissiveMap: barSignTex,
        emissiveIntensity: 0.58,
      })
    );
    barSign.position.set(this.westX + 0.14, 4.45, 3.0);
    this.root.add(barSign);

    // Parete Est (x = 11.5) divisa con apertura Garage (z da -4.4 a -0.4)
    const eastNorthLen = -4.4 - this.kitchenNorthZ; // 5.1m
    const eastSouthLen = this.dividerZ - -0.4; // 6.9m
    const eastNorthWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, height, eastNorthLen), wallMat);
    eastNorthWall.position.set(this.eastKitchenX, height / 2, this.kitchenNorthZ + eastNorthLen / 2);
    this.root.add(eastNorthWall);

    const eastSouthWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, height, eastSouthLen), wallMat);
    eastSouthWall.position.set(this.eastKitchenX, height / 2, -0.4 + eastSouthLen / 2);
    this.root.add(eastSouthWall);

    const garageLintel = new THREE.Mesh(new THREE.BoxGeometry(0.28, height - 3.6, 4.1), wallMat);
    garageLintel.position.set(this.eastKitchenX, 3.6 + (height - 3.6) / 2, -2.4);
    this.root.add(garageLintel);

    // Cartello luminoso verso il Garage
    const garageSignTex = createSignTexture('GARAGE', '', '#f4c430');
    const garageSign = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.72, 3.4),
      new THREE.MeshStandardMaterial({
        map: garageSignTex,
        emissive: 0xffffff,
        emissiveMap: garageSignTex,
        emissiveIntensity: 0.55,
      })
    );
    garageSign.position.set(this.eastKitchenX - 0.18, 3.95, -2.4);
    garageSign.rotation.y = Math.PI;
    this.root.add(garageSign);

    // Parete divisoria Sud della CUCINA (z = 6.5, SOLO tra x = -8.5 e x = +11.5!) con apertura porta Camera di Berò (x da -1.6 a +1.6)
    const westSegmentW = Math.abs(this.arcadeDividerX) - 1.6; // 6.9m (da -8.5 a -1.6)
    const eastSegmentW = this.eastKitchenX - 1.6; // 9.9m (da +1.6 a +11.5)
    const dividerMat = new THREE.MeshStandardMaterial({ color: 0x261733, roughness: 0.78, flatShading: true });
    const westDiv = new THREE.Mesh(new THREE.BoxGeometry(westSegmentW, height, 0.28), dividerMat);
    westDiv.position.set(-1.6 - westSegmentW / 2, height / 2, this.dividerZ);
    this.root.add(westDiv);
    // v5.46.0: apertura del portone dell'Ala Reale (x 7,2 → 8,8), chiusa dal portone per chi non è Capo.
    void eastSegmentW;
    for (const [a, b] of [
      [1.6, ROYAL_DOOR.minX],
      [ROYAL_DOOR.maxX, this.eastKitchenX],
    ]) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(b - a, height, 0.28), dividerMat);
      seg.position.set((a + b) / 2, height / 2, this.dividerZ);
      this.root.add(seg);
    }
    const royalLintel = new THREE.Mesh(new THREE.BoxGeometry(ROYAL_DOOR.maxX - ROYAL_DOOR.minX, height - 3.5, 0.28), dividerMat);
    royalLintel.position.set((ROYAL_DOOR.minX + ROYAL_DOOR.maxX) / 2, 3.5 + (height - 3.5) / 2, this.dividerZ);
    this.root.add(royalLintel);
    const topDoorWall = new THREE.Mesh(new THREE.BoxGeometry(3.4, height - 3.4, 0.28), dividerMat);
    topDoorWall.position.set(0, 3.4 + (height - 3.4) / 2, this.dividerZ);
    this.root.add(topDoorWall);

    // Collider dei muri perimetrali e divisori tra le 4 stanze
    this.colliders.push(
      // Divisorio Camera <-> Cucina (SOLO lato Cucina x >= -8.5, così la Sala Giochi si estende libera fino a z = 14.5!)
      { minX: this.arcadeDividerX, maxX: -1.65, minZ: this.dividerZ - 0.2, maxZ: this.dividerZ + 0.2 },
      { minX: 1.65, maxX: ROYAL_DOOR.minX, minZ: this.dividerZ - 0.2, maxZ: this.dividerZ + 0.2 },
      { minX: ROYAL_DOOR.maxX, maxX: 14.5, minZ: this.dividerZ - 0.2, maxZ: this.dividerZ + 0.2 },
      // Muri laterali Camera (z > 6.5): intercapedine tra Sala Giochi (-8.5) e Camera (-5.5), più lato Est Camera (+5.5..19.5)
      { minX: this.arcadeDividerX, maxX: -5.45, minZ: this.dividerZ, maxZ: this.bedroomSouthZ },
      // (v5.46.0) lo spazio a Est della Camera è l'Ala Reale: i suoi muri li mette RoyalWing.
      // Muro divisorio Est Sala Giochi (x = -8.5, apertura arco z in [-3.6, +0.6], continua fino a z = 14.5!)
      {
        minX: this.arcadeDividerX - 0.22,
        maxX: this.arcadeDividerX + 0.22,
        minZ: this.kitchenNorthZ,
        maxZ: -3.6,
      },
      {
        minX: this.arcadeDividerX - 0.22,
        maxX: this.arcadeDividerX + 0.22,
        minZ: 0.6,
        maxZ: this.bedroomSouthZ,
      },
      // Parete Est Cucina <-> Garage (apertura z in [-4.4, -0.4])
      { minX: this.eastKitchenX - 0.2, maxX: this.eastKitchenX + 0.2, minZ: this.kitchenNorthZ, maxZ: -4.4 },
      { minX: this.eastKitchenX - 0.2, maxX: this.eastKitchenX + 0.2, minZ: -0.4, maxZ: this.dividerZ },
      // Muri Nord e Sud del Garage (x > 11.5)
      { minX: this.eastKitchenX, maxX: this.garageEastX, minZ: this.kitchenNorthZ, maxZ: -5.8 },
      // (v5.48.0) a Sud del Garage c'è il Giardino d'Inverno (muri e porta in RoyalWing); a Est del Garage il vuoto.
      { minX: this.garageEastX - 0.05, maxX: 22.7, minZ: this.kitchenNorthZ, maxZ: 1.1 }
    );

    // Insegna principale luminosa sulla parete Nord
    const bannerTex = createCasinoBannerTexture();
    const bannerMat = new THREE.MeshStandardMaterial({
      map: bannerTex,
      emissive: 0xffffff,
      emissiveMap: bannerTex,
      emissiveIntensity: 0.55,
      roughness: 0.3,
    });
    const banner = new THREE.Mesh(new THREE.BoxGeometry(8.2, 1.9, 0.18), bannerMat);
    banner.position.set(0, 4.85, this.kitchenNorthZ + 0.12); // v5.44.2: più in alto, senza sottotitolo
    this.root.add(banner);
  }

  _buildBedroom() {
    this._bedroom = new BeroBedroom({
      onOpenPc: () => this.callbacks.onOpenPc?.(),
      onOpenConsoles: () => this.callbacks.onOpenConsoles?.(),
      onOpenShowcase: () => this.callbacks.onOpenShowcase?.(),
      onOpenMiniFridge: () => this.callbacks.onOpenMiniFridge?.(),
      onSleep: () => this.callbacks.onSleep?.(),
      onWatchTv: () => this.callbacks.onWatchTv?.(),
      onOpenRadio: () => this.callbacks.onOpenRadio?.(),
      onOpenWardrobe: () => this.callbacks.onOpenWardrobe?.(),
      onMirror: () => this.callbacks.onMirror?.(),
      onOpenAviator: () => this.callbacks.onOpenAviator?.(),
      onToggleAcHeater: () => this.callbacks.onToggleAcHeater?.(),
    });
    this._bedroom.init();
    this.root.add(this._bedroom.group);
    this.entities.push(this._bedroom);
    this.interactableMeshes.push(...this._bedroom.interactableMeshes);
    this.colliders.push(...this._bedroom.colliders);
  }

  _buildGarage() {
    // Garage / Parcheggio Esterno Jeep Avenger: x in [11.5, 19.2], z in [-5.8, 1.2]
    const gW = this.garageEastX - this.eastKitchenX; // 7.7m
    const gD = 7.0;
    const gCenterX = (this.eastKitchenX + this.garageEastX) / 2; // 15.35
    const gCenterZ = -2.3;
    const gH = 4.4;

    const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x262932, roughness: 0.92, flatShading: true });
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x1e222c, roughness: 0.8, flatShading: true });
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xf4c430 });

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(gW, gD), asphaltMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(gCenterX, 0.005, gCenterZ);
    floor.receiveShadow = true;
    this.root.add(floor);

    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(gW, gD), wallMat);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set(gCenterX, gH, gCenterZ);
    this.root.add(ceil);

    // Muri esterni garage (Est, Nord, Sud)
    const eastWall = new THREE.Mesh(new THREE.PlaneGeometry(gD, gH), wallMat);
    eastWall.position.set(this.garageEastX, gH / 2, gCenterZ);
    eastWall.rotation.y = -Math.PI / 2;
    this.root.add(eastWall);

    const northWall = new THREE.Mesh(new THREE.PlaneGeometry(gW, gH), wallMat);
    northWall.position.set(gCenterX, gH / 2, -5.8);
    this.root.add(northWall);

    // Muro Sud: dalla v5.48.0 è il muro del Giardino d'Inverno (con la porta di vetro), lo fa RoyalWing.

    // v5.101.0: insegna "Pimp my Wheel" sul muro Est, sopra la Jeep (canvas disegnato una volta, solo emissivo)
    {
      const c = document.createElement('canvas');
      c.width = 1024;
      c.height = 320;
      const g = c.getContext('2d');
      const bg = g.createLinearGradient(0, 0, 1024, 320);
      bg.addColorStop(0, '#1a0b2e');
      bg.addColorStop(1, '#0b1a2e');
      g.fillStyle = bg;
      g.fillRect(0, 0, 1024, 320);
      g.lineWidth = 12;
      g.strokeStyle = '#ff2bd6';
      g.shadowColor = '#ff2bd6';
      g.shadowBlur = 24;
      g.strokeRect(14, 14, 996, 292);
      g.shadowBlur = 0;
      // Cerchione stilizzato
      const wx = 150;
      const wy = 160;
      g.fillStyle = '#111827';
      g.beginPath();
      g.arc(wx, wy, 108, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#facc15';
      g.lineWidth = 10;
      g.beginPath();
      g.arc(wx, wy, 78, 0, Math.PI * 2);
      g.stroke();
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        g.beginPath();
        g.moveTo(wx, wy);
        g.lineTo(wx + Math.cos(a) * 76, wy + Math.sin(a) * 76);
        g.stroke();
      }
      g.fillStyle = '#facc15';
      g.beginPath();
      g.arc(wx, wy, 18, 0, Math.PI * 2);
      g.fill();
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.font = 'italic 900 112px Impact, "Arial Black", Arial';
      g.lineWidth = 14;
      g.strokeStyle = '#000000';
      g.strokeText('PIMP MY', 620, 112);
      g.fillStyle = '#facc15';
      g.fillText('PIMP MY', 620, 112);
      g.strokeText('WHEEL', 620, 226);
      g.fillStyle = '#ff2bd6';
      g.shadowColor = '#ff2bd6';
      g.shadowBlur = 18;
      g.fillText('WHEEL', 620, 226);
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      const pimp = new THREE.Mesh(
        new THREE.PlaneGeometry(3.6, 1.125),
        new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.38, roughness: 0.5 })
      );
      pimp.position.set(this.garageEastX - 0.04, 3.15, gCenterZ);
      pimp.rotation.y = -Math.PI / 2;
      this.root.add(pimp);
    }

    // Strisce gialle parcheggio VIP
    for (const lz of [-4.2, -0.4]) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.02, 0.12), lineMat);
      stripe.position.set(15.8, 0.015, lz);
      this.root.add(stripe);
    }

    // === JEEP AVENGER 3D PERSONALIZZABILE (Modello HD Sabbia di serie) ===
    const jeepBuilt = buildJeepAvenger3D();
    const jeep = jeepBuilt.jeep;
    jeep.position.set(16.0, 0, -2.3);
    jeep.rotation.y = -Math.PI / 2; // Fronte rivolto verso l'ingresso del garage (-X)

    this._jeepBodyMat = jeepBuilt.bodyMat;
    this._jeepRoofMat = jeepBuilt.roofMat;
    this._jeepHeadlightMat = jeepBuilt.headlightMat;
    this._jeepNeonMat = jeepBuilt.neonMat;
    this._jeepTangaPivot = jeepBuilt.tangaPivot;
    this._jeepSetSticker = jeepBuilt.setSticker;
    for (const [k, mesh] of jeepBuilt.tuningMeshes.entries()) {
      this._jeepTuningMeshes.set(k, mesh);
    }

    this._jeepGroup = jeep;
    this.root.add(jeep);

    // === MOTORINO LIBERTY 150S 3D (POSTO SCOOTER NEL GARAGE) · v5.107.0: modello rifatto in LibertyBuilder.js ===
    const liberty = buildLiberty150S({ headlightMat: this._jeepHeadlightMat });
    const scooter = liberty.group;
    scooter.position.set(14.5, 0, -4.85);
    scooter.rotation.y = -Math.PI / 2 + 0.28;
    this._scooterLook = { bodyMat: liberty.bodyMat, parts: liberty.parts, neonMat: liberty.neonMat, key: '' };
    // v5.107.0: anche il Liberty apre il Garage (con la scheda del Liberty)
    liberty.hit.userData.interactable = {
      stationType: 'garage',
      name: 'Liberty 150S',
      getPrompt: (gs, isTouch = false) => (isTouch ? 'Personalizza Liberty 150S' : '[E] o [Click] Personalizza il tuo Liberty 150S (Vernici & Tuning)'),
      interact: () => this.callbacks.onOpenGarage?.('scooter'),
    };
    this.interactableMeshes.push(liberty.hit);
    scooter.visible = false;
    this.root.add(scooter);
    this._scooterGroup = scooter;

    // Cartello segnaposto se non l'hai ancora comprata
    const phTex = createSignTexture('🚙 POSTO RISERVATO', 'COMPRA LA JEEP AVENGER AL NEGOZIO!', '#f4c430');
    this._jeepPlaceholder = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.9, 2.8),
      new THREE.MeshStandardMaterial({ map: phTex, emissive: 0xffffff, emissiveMap: phTex, emissiveIntensity: 0.45 })
    );
    this._jeepPlaceholder.position.set(16.0, 1.35, -2.3);
    this._jeepPlaceholder.rotation.y = Math.PI;
    this.root.add(this._jeepPlaceholder);

    // Cartello & coni 3D quando la Jeep Avenger è dal meccanico (2-7 giorni)
    const mechGroup = new THREE.Group();
    mechGroup.position.set(16.0, 0, -2.3);
    const mechTex = createSignTexture('🔧 JEEP DAL MECCANICO', 'TORNA PRESTO IN GARAGE!', '#ff7a33');
    const mechBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.95, 2.85),
      new THREE.MeshStandardMaterial({
        map: mechTex,
        emissive: 0xffffff,
        emissiveMap: mechTex,
        emissiveIntensity: 0.55,
      })
    );
    mechBoard.position.y = 1.35;
    mechBoard.rotation.y = Math.PI;
    mechGroup.add(mechBoard);

    const coneMat = new THREE.MeshStandardMaterial({ color: 0xff6b1a, roughness: 0.5, flatShading: true });
    for (const cz of [-1.0, 1.0]) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.55, 8), coneMat);
      cone.position.set(-0.7, 0.28, cz);
      mechGroup.add(cone);
    }
    mechGroup.visible = false;
    this.root.add(mechGroup);
    this._jeepMechanicSign = mechGroup;

    const garageInteractable = {
      stationType: 'garage',
      name: 'Jeep Avenger',
      getPrompt: (gs, isTouch = false) =>
        gs.isJeepAtMechanic()
          ? isTouch
            ? `Jeep dal Meccanico (${gs.jeep.mechanicDaysLeft}g)`
            : `[E] o [Click] Jeep Avenger dal Meccanico (${gs.jeep.mechanicDaysLeft}g rimasti)`
          : gs.jeep?.owned
            ? isTouch
              ? 'Personalizza Jeep Avenger'
              : '[E] o [Click] Personalizza la tua Jeep Avenger (Colore & Tuning 3D)'
            : isTouch
              ? 'Compra Jeep Avenger (Shop)'
              : `[E] o [Click] Apri Concessionaria (${formatNum(gs.getScaledPrice(JEEP_AVENGER.cashPrice))} € cash / ${formatNum(gs.getScaledPrice(JEEP_AVENGER.financeTotal))} € a rate)`,
      interact: () => this.callbacks.onOpenGarage?.(),
    };

    for (const m of [...jeepBuilt.interactableTargets, this._jeepPlaceholder, mechBoard]) {
      m.userData.interactable = garageInteractable;
      this.interactableMeshes.push(m);
    }

    this.colliders.push({
      minX: 14.0,
      maxX: 18.0,
      minZ: -3.45,
      maxZ: -1.15,
    });
  }

  // === IL MAFFUCCI (v5.35.0, DEV) ===
  // Zona lontana (x ≈ 500): collisioni e confini propri, luce da esterno e viaggio in motorino/Jeep.
  /** Reggia del Berò (v5.46.0): Sala del Trono a Est della Camera + arredo da Re per il Capo. */
  _buildRoyalWing() {
    this._royal = new RoyalWing({
      onEnterBanquet: () => this.callbacks.onEnterBanquet?.(),
      onEnterGarden: () => this.callbacks.onEnterGarden?.(),
      onCapoGame: (id) => this.callbacks.onCapoGame?.(id),
      onThronePhoto: () => this.callbacks.onThronePhoto?.(),
    });
    this._royal.init();
    this.root.add(this._royal.group);
    this.root.add(this._royal.decor);
    this.colliders.push(...this._royal.colliders);
    this.interactableMeshes.push(...this._royal.interactableMeshes);
  }

  /** Dudu e Reggia secondo lo stato del Capo (chiamato a ogni stateChange: è leggero). */
  /** v5.109.1: prepara gli shader dello specchio della Camera (vedi BeroBedroom.warmUpMirror). */
  warmUpMirror(renderer, scene, camera) {
    return this._bedroom?.warmUpMirror?.(renderer, scene, camera);
  }

  syncCapo(gameState) {
    this._lastGameState = gameState;
    this._royal?.sync(gameState);
    this._maffucci?.syncCapo?.(gameState);
    this._moonZone?.sync(gameState); // 🌕 equipaggio sulla Luna (v6.8.0)
  }

  _buildMaffucciZone() {
    // v5.93.0: zona e strada si costruiscono al primo viaggio (_ensureMaffucci), non all'avvio.
    this._maffucci = null;
    this._route = null;
    this._buildDriveVehicles();
  }

  /** Costruisce la zona del Maffucci e la strada la prima volta che servono. */
  _ensureMaffucci() {
    if (this._maffucci) return;
    this._maffucci = new MaffucciZone({
      onTask: (id) => this.callbacks.onMaffucciTask?.(id),
      onTalk: (id) => this.callbacks.onMaffucciTalk?.(id),
      onTalkDudu: (n) => this.callbacks.onMaffucciTalkDudu?.(n),
      onReception: () => this.callbacks.onMaffucciReception?.(),
      onCouncilDoor: () => this.callbacks.onMaffucciCouncilDoor?.(),
      onCouncil: () => this.callbacks.onMaffucciCouncil?.(),
      onGoHome: () => this.callbacks.onMaffucciGoHome?.(),
      onCapoOffice: (kind) => this.callbacks.onCapoOffice?.(kind),
      onElevator: (dir) => this.callbacks.onMaffucciElevator?.(dir),
      onStatue: () => this.callbacks.onFriggitoraStatue?.(),
      onEmpireElevator: (dir) => this.callbacks.onEmpireElevator?.(dir),
      onPlancia: () => this.callbacks.onPlancia?.(),
      onDuduHouse: () => this.callbacks.onDuduHouse?.(),
      onPicket: () => this.callbacks.onPicket?.(),
      onGiantOffice: () => this.callbacks.onGiantOffice?.(),
      onSpaHq: () => this.callbacks.onSpaHq?.(),
      onSpaBoard: () => this.callbacks.onSpaBoard?.(),
      onSpaAssembly: () => this.callbacks.onSpaAssembly?.(),
      onLunarSite: () => this.callbacks.onLunarSite?.(),
      onLunarBase: () => this.callbacks.onLunarBase?.(),
      onAstroCenter: () => this.callbacks.onAstroCenter?.(),
      onAstroTrain: () => this.callbacks.onAstroTrain?.(),
      onLaunchPad: () => this.callbacks.onLaunchPad?.(),
    });
    this._maffucci.init({ scooterTemplate: this._scooterGroup, jeepTemplate: this._jeepGroup, friggitoraTemplate: this._extras?._momGroup });
    this.root.add(this._maffucci.group);
    this.interactableMeshes.push(...this._maffucci.interactableMeshes);
    // Strada vera casa → Maffucci (v5.36.0)
    this._route = new MaffucciRoute();
    this._route.init();
    this.root.add(this._route.group);
    this._maffucci.group.visible = false;
    this._route.group.visible = false;
    // Le luci della zona diventano copie in radice e voci del gruppo fisso (v5.92.0): le luci vere
    // restano le stesse, quindi niente ricompilazioni nemmeno adesso.
    for (const group of [this._maffucci.group, this._route.group]) {
      group.traverse((obj) => {
        if (!obj.isPointLight) return;
        const proxy = new THREE.PointLight(obj.color, 0, obj.distance, obj.decay);
        proxy.userData.isLightProxy = true;
        proxy.userData.poolWant = true;
        proxy.visible = false;
        this.root.add(proxy);
        this._lightProxies.push({ src: obj, proxy });
        this._poolSources?.push(proxy);
      });
    }
    if (this._lastGameState) this._maffucci.syncCapo?.(this._lastGameState);
  }

  _buildDriveVehicles() {
    this._drive = null;
    // Mezzo che guida durante il viaggio (copie del Liberty e della Jeep del garage).
    this._driveScooter = this._scooterGroup ? this._scooterGroup.clone(true) : null;
    this._driveJeep = this._jeepGroup ? this._jeepGroup.clone(true) : null;
    for (const v of [this._driveScooter, this._driveJeep]) {
      if (!v) continue;
      v.visible = false;
      this.root.add(v);
    }
    // Vetri della Jeep del viaggio più chiari, così si vede il Berò al volante (v5.52.0).
    this._driveJeep?.traverse((o) => {
      if (o.isMesh && o.material?.transparent && o.material.opacity > 0.8 && o.material.metalness > 0.5) {
        o.material = o.material.clone();
        o.material.opacity = 0.42;
        o.material.metalness = 0.3;
      }
    });
    this._driveRider = null;
  }

  isInMaffucci(pos) {
    return Boolean(pos && pos.x > 300);
  }

  getMaffucciArrival() {
    return MAFFUCCI_ARRIVAL;
  }

  /**
   * Viaggio guidato (v5.36.0): si guida davvero sulla strada vera, dalla casa al Maffucci o al
   * contrario. toMaffucci = true: arrivo al parcheggio della serra. Chiama onDone all'arrivo.
   */
  startMaffucciDrive({ vehicle = 'scooter', toMaffucci = true, onDone, rider = null } = {}) {
    this._ensureMaffucci();
    const model = vehicle === 'jeep' ? this._driveJeep : this._driveScooter;
    const route = this._route;
    const spec = MaffucciRoute.driveSpec(vehicle);
    const gate = MAFFUCCI_GATE;
    let x;
    let z;
    let heading;
    if (toMaffucci) {
      [x, z] = route.path[0];
      const [nx, nz] = route.path[1];
      heading = Math.atan2(nx - x, nz - z);
      // Si parte sulla corsia di destra.
      const lane = route.distanceToRoad(x, z).hw * 0.5;
      x += -Math.cos(heading) * lane;
      z += Math.sin(heading) * lane;
    } else {
      x = gate.x;
      z = gate.z - 1.6;
      heading = -Math.PI / 2;
    }
    this._maffucci?.setParkedVehicle(null);
    this._drive = {
      model,
      vehicle,
      spec,
      x,
      z,
      heading,
      speed: 0,
      steer: 0,
      t: 0,
      onDone,
      toMaffucci,
      target: toMaffucci ? gate : { x: route.home[0], z: route.home[1] },
      camPos: null,
      finishing: false,
    };
    if (model) {
      model.visible = true;
      model.position.set(x, 0, z);
      model.rotation.set(0, heading, 0);
      // Il Berò in sella al Liberty o al volante della Jeep (v5.52.0)
      if (this._driveRider) this._driveRider.parent?.remove(this._driveRider);
      this._driveRider = rider;
      if (rider) model.add(rider);
    }
    return true;
  }

  /** Salta il viaggio: si arriva subito. */
  skipMaffucciDrive() {
    if (this._drive) this._drive.finishing = true;
  }

  isDriving() {
    return Boolean(this._drive);
  }

  /** Dati per il navigatore: metri mancanti e direzione della strada (radianti rispetto al muso). */
  getDriveHud() {
    const d = this._drive;
    if (!d) return null;
    const route = this._route;
    const p = route.progressAt(d.x, d.z);
    const remaining = d.toMaffucci ? route.length - p.along : p.along;
    // Punto 15 m più avanti sul percorso, nel verso del viaggio
    const ahead = route.pointAt(p.along + (d.toMaffucci ? 15 : -15));
    const nearEnd = Math.hypot(d.target.x - d.x, d.target.z - d.z) < 35;
    const tx = nearEnd ? d.target.x : ahead[0];
    const tz = nearEnd ? d.target.z : ahead[1];
    let rel = Math.atan2(tx - d.x, tz - d.z) - d.heading;
    rel = Math.atan2(Math.sin(rel), Math.cos(rel));
    return {
      remaining: Math.max(0, Math.round(remaining + Math.hypot(d.target.x - d.x, d.target.z - d.z) * (nearEnd ? 1 : 0))),
      arrow: rel,
      kmh: Math.round(Math.abs(d.speed) * 3.6),
      offRoute: p.d > 25,
      warn: d.warn && d.warn.until > d.t ? d.warn.text : '',
    };
  }

  /**
   * Guida: move.z gas/freno, move.x sterzo, boost = Shift. Restituisce true finché si guida.
   */
  updateMaffucciDrive(dt, camera, move = { x: 0, z: 0 }, boost = false) {
    const d = this._drive;
    if (!d) return false;
    const s = d.spec;
    d.t += dt;
    const gas = d.finishing ? 0 : move.z || 0;
    const steerIn = d.finishing ? 0 : move.x || 0;
    const max = s.max * (boost ? 1.3 : 1);
    if (gas > 0.05) d.speed = Math.min(max, d.speed + (d.speed < 0 ? s.brake : s.accel) * gas * dt);
    else if (gas < -0.05) d.speed = Math.max(-s.reverse, d.speed + (d.speed > 0 ? -s.brake : -s.accel * 0.6) * -gas * dt);
    else d.speed -= Math.sign(d.speed) * Math.min(Math.abs(d.speed), 2.2 * dt);
    if (d.speed > max) d.speed = Math.max(max, d.speed - s.brake * dt);
    d.steer += (steerIn - d.steer) * Math.min(1, dt * 6);
    const grip = Math.min(1, Math.abs(d.speed) / 4);
    d.heading -= d.steer * s.steer * grip * Math.sign(d.speed) * dt;
    let nx = d.x + Math.sin(d.heading) * d.speed * dt;
    let nz = d.z + Math.cos(d.heading) * d.speed * dt;
    // Si resta sull'asfalto: fuori dal bordo si viene riportati dentro e si rallenta.
    const road = this._route.distanceToRoad(nx, nz);
    const limit = Math.max(0.8, road.hw - s.halfWidth + 1.1);
    if (road.d > limit) {
      const k = limit / road.d;
      nx = road.cx + (nx - road.cx) * k;
      nz = road.cz + (nz - road.cz) * k;
      // Strisciare sul bordo frena forte (niente 60 all'ora contro il muro)
      d.speed = Math.sign(d.speed) * Math.min(Math.abs(d.speed) * Math.max(0, 1 - dt * 1.5), 9);
    }
    // Niente contromano (v5.52.0): sulle strade si tiene la destra, tranne negli incroci.
    const fx = Math.sin(d.heading);
    const fz = Math.cos(d.heading);
    const warn = (text) => {
      d.warn = { text, until: d.t + 2.4 };
    };
    if (d.speed > 0.5 && !this._route.traffic.isNearJunction(nx, nz)) {
      const lane = this._route.laneInfo(nx, nz, fx, fz);
      const minLat = -0.25;
      if (lane && lane.lat < minLat) {
        nx += lane.rx * (minLat - lane.lat);
        nz += lane.rz * (minLat - lane.lat);
        d.speed = Math.min(d.speed, 6);
        warn('⛔ Contromano! Si tiene la destra');
      }
    }
    // Auto che girano: un urto ti ferma.
    const hit = this._route.traffic.update(dt, d.t, { x: nx, z: nz, fx, fz, speed: d.speed, halfWidth: s.halfWidth });
    if (hit) {
      nx = d.x + hit.nx * 0.15;
      nz = d.z + hit.nz * 0.15;
      if (Math.abs(d.speed) > 3) warn('💥 Attento alle macchine!');
      d.speed = -Math.sign(d.speed) * Math.min(2, Math.abs(d.speed) * 0.3);
    }
    // STOP: chi passa la linea senza fermarsi si prende un avviso.
    for (const st of this._route.traffic.stops) {
      const dx = nx - st.x;
      const dz = nz - st.z;
      if (Math.abs(dx) > 6 || Math.abs(dz) > 6) continue;
      const near = Math.hypot(dx, dz) < 3.2 && fx * st.fx + fz * st.fz > 0.5;
      if (near) {
        if (d.stopAt !== st) {
          d.stopAt = st;
          d.stopMin = Math.abs(d.speed);
        } else d.stopMin = Math.min(d.stopMin, Math.abs(d.speed));
      }
    }
    if (d.stopAt && Math.hypot(nx - d.stopAt.x, nz - d.stopAt.z) > 5) {
      const passed = (nx - d.stopAt.x) * d.stopAt.fx + (nz - d.stopAt.z) * d.stopAt.fz > 0;
      if (passed && (d.stopMin ?? 0) > 2.2) warn('🛑 Allo STOP ci si ferma!');
      d.stopAt = null;
      d.stopMin = undefined;
    }
    d.x = nx;
    d.z = nz;
    if (d.model) {
      d.model.position.set(d.x, 0, d.z);
      d.model.rotation.set(0, d.heading, d.vehicle === 'scooter' ? d.steer * 0.18 * grip : 0);
    }
    if (camera) {
      const back = s.back;
      const want = new THREE.Vector3(d.x - Math.sin(d.heading) * back, s.height, d.z - Math.cos(d.heading) * back);
      if (!d.camPos) d.camPos = want.clone();
      d.camPos.lerp(want, Math.min(1, dt * 4));
      camera.position.copy(d.camPos);
      camera.lookAt(d.x + Math.sin(d.heading) * 6, 1.1, d.z + Math.cos(d.heading) * 6);
    }
    const arrived = Math.hypot(d.target.x - d.x, d.target.z - d.z) < 9;
    if (arrived || d.finishing) {
      if (d.model) d.model.visible = false;
      if (this._driveRider) {
        this._driveRider.parent?.remove(this._driveRider);
        this._driveRider = null;
      }
      this._drive = null;
      if (d.toMaffucci) this._maffucci?.setParkedVehicle(d.vehicle);
      d.onDone?.();
      return false;
    }
    return true;
  }

  // === 🌅 SALA DEI SOGNI (v6.9.0) ===
  /** Mensola sul muro Sud della Camera, tra lo specchio e l'Angolo Console: una palla di neve lunare per ogni giro finito. */
  _buildDreamHall() {
    const g = new THREE.Group();
    g.position.set(3.25, 0, 14.36);
    const woodM = new THREE.MeshStandardMaterial({ color: 0x3b2f5c, roughness: 0.6, emissive: 0x1e1b4b, emissiveIntensity: 0.25 });
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 0.26), woodM);
    shelf.position.set(0, 1.5, -0.13);
    g.add(shelf);
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 96;
    const x = c.getContext('2d');
    x.fillStyle = '#1e1b4b';
    x.fillRect(0, 0, 512, 96);
    x.fillStyle = '#fde68a';
    x.font = 'bold 44px sans-serif';
    x.textAlign = 'center';
    x.fillText('🔮 SALA DEI SOGNI', 256, 62);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.24), new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.5 }));
    plate.position.set(0, 1.9, -0.005);
    plate.rotation.y = Math.PI;
    g.add(plate);
    const glassM = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.28, roughness: 0.05, depthWrite: false });
    const baseM = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.5 });
    const moonM = new THREE.MeshStandardMaterial({ color: 0xe5e7eb, emissive: 0x94a3b8, emissiveIntensity: 0.4, roughness: 0.9 });
    const colors = [0xfbbf24, 0x60a5fa, 0xf472b6, 0x34d399, 0xa78bfa, 0xf97316, 0x22d3ee, 0xef4444];
    this._dreamGlobes = [];
    for (let i = 0; i < 8; i++) {
      const globe = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.05, 14), baseM);
      base.position.y = 0.025;
      globe.add(base);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.008, 6, 18), new THREE.MeshStandardMaterial({ color: colors[i], emissive: colors[i], emissiveIntensity: 0.8 }));
      globe.userData.ring = ring;
      globe.userData.baseColor = colors[i];
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.05;
      globe.add(ring);
      const moon = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), moonM);
      moon.position.y = 0.11;
      globe.add(moon);
      const glass = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), glassM);
      glass.position.y = 0.11;
      globe.add(glass);
      globe.position.set(0.6 - i * 0.17, 1.53, -0.13);
      globe.visible = false;
      g.add(globe);
      this._dreamGlobes.push(globe);
    }
    const hit = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.7, 0.4), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(0, 1.7, -0.2);
    g.add(hit);
    hit.userData.interactable = {
      stationType: 'dream_hall',
      name: 'Sala dei Sogni',
      getPrompt: (gs, isTouch = false) => (isTouch ? '🔮 Sala dei Sogni' : '[E] o [Click] 🔮 Guarda la Sala dei Sogni'),
      interact: () => this.callbacks.onDreamHall?.(),
    };
    // ✨ Stella del Sogno Lucido (v6.13.0) sopra la targa
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xfbbf24, emissiveIntensity: 1.1 }));
    star.position.set(0.78, 1.95, -0.08);
    star.visible = false;
    g.add(star);
    this._dreamStar = star;
    this._dreamHallHit = hit;
    g.visible = false;
    this.root.add(g);
    this._dreamHall = g;
    // 🧠 Cartolina della Luna sopra la Sala dei Sogni (v6.12.0): appare dopo il primo Risveglio, ridisegnata solo quando cambia il numero
    const pc = document.createElement('canvas');
    pc.width = 384;
    pc.height = 256;
    const pTex = new THREE.CanvasTexture(pc);
    pTex.colorSpace = THREE.SRGBColorSpace;
    const card = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.4), new THREE.MeshStandardMaterial({ map: pTex, emissive: 0xffffff, emissiveMap: pTex, emissiveIntensity: 0.35, roughness: 0.8 }));
    card.position.set(3.25, 2.42, 14.35);
    card.rotation.y = Math.PI;
    card.rotation.z = 0.05;
    card.visible = false;
    this.root.add(card);
    this._dreamCard = { mesh: card, canvas: pc, tex: pTex, n: -1 };
  }

  _drawDreamCard(n) {
    const { canvas, tex } = this._dreamCard;
    const x = canvas.getContext('2d');
    x.fillStyle = '#0b1026';
    x.fillRect(0, 0, 384, 256);
    for (let i = 0; i < 60; i++) {
      x.fillStyle = 'rgba(255,255,255,' + (0.3 + ((i * 37) % 7) / 10) + ')';
      x.fillRect((i * 97) % 384, (i * 53) % 150, 2, 2);
    }
    x.fillStyle = '#9ca3af';
    x.beginPath();
    x.ellipse(192, 300, 300, 120, 0, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = '#3b82f6';
    x.beginPath();
    x.arc(300, 70, 34, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = '#22c55e';
    x.beginPath();
    x.arc(292, 62, 14, 0, Math.PI * 2);
    x.fill();
    x.strokeStyle = '#fde68a';
    x.lineWidth = 8;
    x.strokeRect(4, 4, 376, 248);
    x.fillStyle = '#fde68a';
    x.font = 'bold 30px sans-serif';
    x.fillText('Saluti dalla Luna!', 22, 52);
    x.font = '22px sans-serif';
    x.fillStyle = '#f8fafc';
    x.fillText('— il Berò', 22, 84);
    x.font = 'bold 22px sans-serif';
    x.fillStyle = '#111827';
    x.fillText(`sogno n°${n + 1}`, 22, 236);
    tex.needsUpdate = true;
  }

  _syncDreamHall(gameState) {
    const n = Math.max(0, Math.floor(gameState?.dream?.count || 0));
    if (!this._dreamHall) return;
    const on = n > 0;
    this._dreamHall.visible = on;
    // v6.13.0: le ultime 8 palle di neve; anello viola per i sogni con Sogni strani, stella col Sogno Lucido
    const hall = (gameState?.dream?.hall || []).slice(-8);
    this._dreamGlobes.forEach((gl, i) => {
      gl.visible = i < Math.min(8, n);
      const weird = (hall[i]?.mut?.length || 0) > 0;
      const c = weird ? 0xa855f7 : gl.userData.baseColor;
      gl.userData.ring.material.color.setHex(c);
      gl.userData.ring.material.emissive.setHex(c);
    });
    if (this._dreamStar) this._dreamStar.visible = Boolean(gameState?.dream?.lucid);
    const list = this.interactableMeshes;
    const idx = list.indexOf(this._dreamHallHit);
    if (on && idx < 0) list.push(this._dreamHallHit);
    if (!on && idx >= 0) list.splice(idx, 1);
    if (this._dreamCard) {
      this._dreamCard.mesh.visible = on;
      if (on && this._dreamCard.n !== n) {
        this._dreamCard.n = n;
        this._drawDreamCard(n);
      }
    }
  }

  // === 🌕 LANCIO E LUNA (v6.8.0) ===
  /** La Luna si costruisce al primo lancio, come il Maffucci. Niente luci nuove. */
  _ensureMoon() {
    if (this._moonZone) return;
    this._moonZone = new MoonZone({ onMoonCapsule: () => this.callbacks.onMoonCapsule?.(), onMoonSleep: () => this.callbacks.onMoonSleep?.() });
    this.root.add(this._moonZone.group);
    this.interactableMeshes.push(...this._moonZone.interactableMeshes);
    this._moonZone.group.visible = false;
    if (this._lastGameState) this._moonZone.sync(this._lastGameState);
  }

  isOnMoon(pos) {
    return Boolean(pos && pos.x < -1000);
  }

  getMoonArrival() {
    this._ensureMoon();
    if (this._lastGameState) this._moonZone.sync(this._lastGameState);
    return MOON_ARRIVAL;
  }

  /** Conto alla rovescia e lancio dalla rampa del Maffucci: la telecamera segue il missile, poi dissolvenza. */
  startMoonLaunch({ onDone } = {}) {
    this._ensureMaffucci();
    const base = this._maffucci?._lunarBase;
    if (!base) {
      onDone?.();
      return false;
    }
    if (this._lastGameState) this._maffucci.syncCapo?.(this._lastGameState);
    base.group.visible = true;
    base.pieces.forEach((p) => {
      p.visible = true;
    });
    this._launch = { t: -4.2, onDone, base, finishing: false };
    this._ensureMoon(); // la Luna si prepara adesso, mentre si guarda il conto alla rovescia
    return true;
  }

  skipMoonLaunch() {
    if (this._launch) this._launch.finishing = true;
  }

  isLaunching() {
    return Boolean(this._launch);
  }

  /** Per l'overlay: numero del conto alla rovescia e nero della dissolvenza (0–1). */
  getLaunchHud() {
    const l = this._launch;
    if (!l) return null;
    const count = l.t < 0 ? Math.min(3, Math.ceil(-l.t - 0.2)) : 0;
    return { count, liftoff: l.t >= 0, fade: Math.max(0, Math.min(1, (l.t - 4.2) / 1.4)) };
  }

  updateMoonLaunch(dt, camera) {
    const l = this._launch;
    if (!l) return false;
    l.t += dt;
    const ox = MAFFUCCI_ORIGIN.x;
    const y = l.base.setLaunch(l.t, dt);
    if (camera) {
      const shake = l.t > -1.2 && l.t < 2.5 ? 0.06 : 0;
      // da terra, di tre quarti; quando il missile sale la telecamera si alza con lui e lo tiene in quadro
      const rise = Math.max(0, y - 4);
      camera.position.set(ox + l.base.pad.x - 24 + (Math.random() - 0.5) * shake, 3.5 + rise * 0.75 + (Math.random() - 0.5) * shake, l.base.pad.z - 14);
      camera.lookAt(ox + l.base.pad.x, 10 + y, l.base.pad.z);
    }
    if (l.t > 5.8 || l.finishing) {
      l.base.setLaunch(null);
      this._launch = null;
      if (this._lastGameState) this._maffucci?.syncCapo?.(this._lastGameState);
      l.onDone?.();
      return false;
    }
    return true;
  }

  // === FESTA A SORPRESA (v5.34.0) ===
  // Torta su piedistallo al centro della Cucina e 20 copie della Friggitora (stesso modello dei
  // fornelli) in due cerchi. Si vede solo quando GameState.getSurprisePartyStage() è attivo.
  _buildSurpriseParty() {
    const center = new THREE.Vector3(0, 0, 2.0);
    const group = new THREE.Group();
    group.position.copy(center);
    group.visible = false;

    const marble = new THREE.MeshStandardMaterial({ color: 0xf1ede4, roughness: 0.35, metalness: 0.05 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xd4a017, roughness: 0.3, metalness: 0.8 });
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 1.0, 16), marble);
    pedestal.position.y = 0.5;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 16), gold);
    rim.position.y = 1.03;
    group.add(pedestal, rim);

    const sponge = new THREE.MeshStandardMaterial({ color: 0xfff1f2, roughness: 0.6 });
    const cream = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.55 });
    const layer1 = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.22, 20), sponge);
    layer1.position.y = 1.17;
    const band1 = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.05, 20), cream);
    band1.position.y = 1.2;
    const layer2 = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 20), sponge);
    layer2.position.y = 1.38;
    const band2 = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.05, 20), cream);
    band2.position.y = 1.42;
    group.add(layer1, band1, layer2, band2);

    const candleMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.5 });
    const flameMat = new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xff9f1c, emissiveIntensity: 2.2 });
    this._partyFlames = [];
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 6), candleMat);
      candle.position.set(Math.cos(a) * 0.16, 1.56, Math.sin(a) * 0.16);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.07, 6), flameMat);
      flame.position.set(candle.position.x, 1.67, candle.position.z);
      group.add(candle, flame);
      this._partyFlames.push(flame);
    }
    // Luce delle candeline: l'unica accesa quando la casa è al buio.
    this._partyCandleLight = new THREE.PointLight(0xffb347, 16, 8, 1.5);
    this._partyCandleLight.position.set(0, 1.9, 0);
    group.add(this._partyCandleLight);

    // 20 Friggitore: 8 nel cerchio interno, 12 in quello esterno, rivolte verso la torta.
    this._partyDancers = [];
    const template = this._extras?._momGroup;
    if (template) {
      const rings = [
        { n: 8, r: 2.3 },
        { n: 12, r: 3.7 },
      ];
      let k = 0;
      for (const ring of rings) {
        for (let i = 0; i < ring.n; i += 1) {
          const a = (i / ring.n) * Math.PI * 2 + (ring.r > 3 ? Math.PI / ring.n : 0);
          const d = template.clone(true);
          d.position.set(Math.cos(a) * ring.r, 0, Math.sin(a) * ring.r);
          d.rotation.set(0, Math.atan2(-d.position.x, -d.position.z), 0);
          d.userData.phase = k * 0.7;
          d.userData.baseRotY = d.rotation.y;
          d.visible = false;
          group.add(d);
          this._partyDancers.push(d);
          k += 1;
        }
      }
    }
    this.root.add(group);
    this._partyGroup = group;
    this._partyCenter = center;
    this._partyDark = 0;
    this._partyOtherLights = null;
    this._partyConfettiT = 0;
    this._partyDoneAt = 0;
  }

  /** Luci della casa al buio per la festa: tutte le PointLight tranne le candeline. */
  _applyPartyDarkness(dt, wantDark) {
    this._partyDark += ((wantDark ? 1 : 0) - this._partyDark) * Math.min(1, dt * (wantDark ? 3 : 1.8));
    if (this._partyDark < 0.001 && !wantDark && !this._partyOtherLights) return;
    if (!this._partyOtherLights) {
      this._partyOtherLights = [];
      this.root.traverse((obj) => {
        if (obj.isPointLight && !obj.userData.isLightProxy && obj !== this._partyCandleLight && !this._warmLights.includes(obj)) {
          this._partyOtherLights.push({ light: obj, base: obj.intensity });
        }
      });
    }
    const k = 1 - 0.97 * this._partyDark;
    for (const it of this._partyOtherLights) {
      // Le luci che cambiano da sole (es. condizionatore) aggiornano la loro base quando c'è luce.
      if (this._partyDark < 0.01) it.base = it.light.intensity;
      else it.light.intensity = it.base * k;
    }
    if (this._partyDark < 0.001 && !wantDark) this._partyOtherLights = null;
  }

  _updateSurpriseParty(dt, gameState, playerPos) {
    if (!this._partyGroup) return;
    const stage = gameState?.getSurprisePartyStage?.() || null;
    const p = gameState?.todayFlags?.surpriseParty;
    const doneToday = p && p.day === gameState.dayNumber && p.stage === 'done';
    // Dopo il regalo la festa continua qualche secondo, poi sparisce tutto. Solo se il regalo è
    // stato scartato adesso (festa vista in questa sessione): ricaricando la pagina la torta non torna.
    if (stage === 'party') this._partySeenLive = true;
    if (doneToday && this._partySeenLive && !this._partyDoneAt) this._partyDoneAt = this._time;
    if (!doneToday) {
      this._partyDoneAt = 0;
      if (!stage) this._partySeenLive = false;
    }
    const lingering = Boolean(this._partyDoneAt) && this._time - this._partyDoneAt < 6;
    if (doneToday && this._partyDoneAt && !lingering) this._partySeenLive = false;
    const visible = Boolean(stage) || lingering;
    this._partyGroup.visible = visible;
    this._applyPartyDarkness(dt, stage === 'dark');
    if (!visible) return;

    // Entri in Cucina (finita la routine del mattino): luci accese e festa.
    if (stage === 'dark' && playerPos && gameState.dayPhase !== 'MORNING') {
      const inKitchen = playerPos.x > -8.5 && playerPos.x < 11.5 && playerPos.z > -9.5 && playerPos.z < 6.3;
      if (inKitchen) gameState.startSurpriseParty?.();
    }

    for (const fl of this._partyFlames) fl.scale.y = 0.85 + Math.sin(this._time * 18 + fl.position.x * 40) * 0.2;
    this._partyCandleLight.intensity = 15 + Math.sin(this._time * 13) * 2;

    const dancing = stage === 'party' || lingering;
    for (const d of this._partyDancers) {
      d.visible = dancing;
      if (!dancing) continue;
      const t = this._time * 6 + d.userData.phase;
      d.position.y = Math.abs(Math.sin(t)) * 0.25;
      d.rotation.y = d.userData.baseRotY + Math.sin(t * 0.5) * 0.6;
      d.rotation.z = Math.sin(t) * 0.12;
    }
    if (dancing) {
      this._partyConfettiT -= dt;
      if (this._partyConfettiT <= 0 && this._partyDancers.length) {
        this._partyConfettiT = 0.45;
        const d = this._partyDancers[Math.floor(Math.random() * this._partyDancers.length)];
        const pos = new THREE.Vector3();
        d.getWorldPosition(pos);
        pos.y += 2.1;
        this.spawnConfetti(pos);
      }
    }
  }

  /** Cucina che cambia con il Prestigio (v5.44.0): vedi KitchenPrestige.js. */
  _buildKitchenPrestige() {
    const kp = new KitchenPrestige({
      momTemplate: this._extras?._momGroup,
      oldZone: this._extras?._momZone,
      momInteractable: this._extras?._momInteractable,
    });
    kp.init();
    // Il cartello di sempre lascia il posto all'insegna animata del ristorante (v5.44.1).
    if (this._extras?._momSign) {
      this._extras._momSign.visible = false;
      this._extras._momSign = null;
    }
    this.root.add(kp.group);
    this.colliders.push(...kp.colliders);
    this.interactableMeshes.push(...kp.interactableMeshes);
    this._kitchenPrestige = kp;
  }

  _buildKitchenExtras() {
    this._extras = new KitchenExtras({
      onOpenRoulette: () => this.callbacks.onOpenCasinoGame?.('roulette'),
      onOpenBlackjack: () => this.callbacks.onOpenCasinoGame?.('blackjack'),
      onOpenPoker: () => this.callbacks.onOpenPoker?.(),
      onOpenSocial: () => this.callbacks.onOpenSocial?.(),
      onOpenCrazyWheel: () => this.callbacks.onOpenCrazyWheel?.(),
      onTalkMom: () => this.callbacks.onTalkMom?.(),
    });
    this._extras.init();
    this.root.add(this._extras.group);
    this.entities.push(this._extras);
    this.interactableMeshes.push(...this._extras.interactableMeshes);
    this.colliders.push(...this._extras.colliders);
  }

  _buildPillarsAndDecor() {
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x3b1e42, roughness: 0.6, flatShading: true });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf0be4a, roughness: 0.32, metalness: 0.72, flatShading: true });

    const pillarPositions = [
      [-25.6, -8.6],
      [-25.6, 13.6],
      [-9.3, -8.6],
      [-9.3, 13.6],
      [-7.7, -8.6],
      [-7.7, 5.6],
      [10.6, -8.6],
      [10.6, 5.6],
    ];

    for (const [px, pz] of pillarPositions) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, this.roomHeight, 8), pillarMat);
      col.position.set(px, this.roomHeight / 2, pz);
      col.castShadow = true;
      this.root.add(col);

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.46, 0.36, 8), goldMat);
      cap.position.set(px, this.roomHeight - 0.18, pz);
      this.root.add(cap);

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.62, 0.34, 8), goldMat);
      base.position.set(px, 0.17, pz);
      this.root.add(base);

      this.colliders.push({ minX: px - 0.62, maxX: px + 0.62, minZ: pz - 0.62, maxZ: pz + 0.62 });
    }
  }

  _buildChandeliers() {
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf4c44e, roughness: 0.25, metalness: 0.85, flatShading: true });
    const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff5d6, emissive: 0xffd07a, emissiveIntensity: 1.4, flatShading: true });

    for (const [cx, cz] of [
      [0, -3.6],
      [0, 2.4],
      [-17.5, -3.0],
      [-17.5, 4.0],
      [-17.5, 10.0],
    ]) {
      const ch = new THREE.Group();
      ch.position.set(cx, this.roomHeight - 1.15, cz);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.15, 6), goldMat);
      rod.position.y = 0.58;
      ch.add(rod);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.08, 6, 12), goldMat);
      ring.rotation.x = Math.PI / 2;
      ch.add(ring);
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), bulbMat);
        bulb.position.set(Math.cos(a) * 1.15, 0.14, Math.sin(a) * 1.15);
        ch.add(bulb);
      }
      this.root.add(ch);
      this._chandeliers.push(ch);
    }
  }

  _buildGoldStatue() {
    // Statua d'Oro del Berò (Endgame 55.000 €) al centro della Sala Giochi, sulla passatoia.
    const group = new THREE.Group();
    group.position.set(-17.5, 0, 2.4);

    const marbleMat = new THREE.MeshStandardMaterial({
      color: 0x1e112b,
      roughness: 0.3,
      metalness: 0.35,
      flatShading: true,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffd54f,
      emissive: 0x8a5a00,
      emissiveIntensity: 0.45,
      roughness: 0.16,
      metalness: 0.92,
      flatShading: true,
    });

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.1, 0.85, 8), marbleMat);
    base.position.y = 0.425;
    base.castShadow = true;
    group.add(base);

    const trimRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.06, 6, 16), goldMat);
    trimRing.rotation.x = Math.PI / 2;
    trimRing.position.y = 0.86;
    group.add(trimRing);

    const pivot = new THREE.Group();
    pivot.position.y = 0.88;

    // Figura stilizzata d'oro del Berò con corona, controller e padella leggendaria
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 1.05, 8), goldMat);
    torso.position.y = 0.56;
    torso.castShadow = true;
    pivot.add(torso);

    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 1), goldMat);
    head.position.y = 1.32;
    pivot.add(head);

    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.18, 6), goldMat);
    crown.position.y = 1.62;
    pivot.add(crown);

    // Braccio destro della statua (guarda +Z, quindi la sua destra è -X): alzato a salutare con la mano aperta.
    const waveShoulder = new THREE.Group();
    waveShoulder.position.set(-0.32, 0.98, 0.06);
    const waveArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.56, 0.14), goldMat);
    waveArm.position.y = 0.28;
    waveShoulder.add(waveArm);
    const waveHand = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.2, 0.07), goldMat);
    waveHand.position.y = 0.64;
    waveShoulder.add(waveHand);
    waveShoulder.rotation.z = 0.5;
    pivot.add(waveShoulder);
    this._goldStatueWave = waveShoulder;

    const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.14), goldMat);
    rightArm.position.set(0.38, 0.85, 0.12);
    rightArm.rotation.z = -0.45;
    pivot.add(rightArm);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.035, 6, 16), goldMat);
    halo.position.set(0, 1.32, -0.18);
    pivot.add(halo);

    group.add(pivot);

    const glow = new THREE.PointLight(0xffcf4d, 18, 8, 1.6);
    glow.position.set(0, 2.2, 0.4);
    group.add(glow);

    group.visible = false;
    this.root.add(group);
    // Collisione solo quando la statua è stata costruita.
    this.colliders.push({ minX: -18.55, maxX: -16.45, minZ: 1.35, maxZ: 3.45, isActive: () => group.visible });
    this._goldStatueGroup = group;
    this._goldStatuePivot = pivot;
  }

  _buildDadNpc() {
    // Modello 3D low-poly del Babbo che avanza in Cucina durante l'evento "Visita del Babbo"
    const dad = new THREE.Group();
    dad.position.set(0, 0, -5.8);

    const shirtMat = new THREE.MeshStandardMaterial({ color: 0x2a5b84, roughness: 0.72, flatShading: true });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x262936, roughness: 0.8, flatShading: true });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf0be95, roughness: 0.65, flatShading: true });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.75, flatShading: true });

    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.72, 0.18), pantsMat);
    leftLeg.position.set(-0.13, 0.36, 0);
    const rightLeg = leftLeg.clone();
    rightLeg.position.x = 0.13;
    dad.add(leftLeg, rightLeg);
    this._dadLegs = [leftLeg, rightLeg];

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.74, 0.3), shirtMat);
    torso.position.y = 1.08;
    torso.castShadow = true;
    dad.add(torso);

    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 1), skinMat);
    head.position.y = 1.66;
    head.castShadow = true;
    dad.add(head);

    // Capelli brizzolati & baffi iconici del Babbo
    const hair = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.23, 0.1, 8), hairMat);
    hair.position.set(0, 1.81, -0.02);
    const mustache = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.06), hairMat);
    mustache.position.set(0, 1.59, 0.21);
    dad.add(hair, mustache);

    // Braccio destro alzato che sventola l'indice!
    const armPivot = new THREE.Group();
    armPivot.position.set(0.34, 1.32, 0);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.56, 0.13), shirtMat);
    arm.position.y = 0.22;
    arm.rotation.x = 0.55;
    armPivot.add(arm);
    dad.add(armPivot);
    this._dadArm = armPivot;

    // Fumetto luminoso sopra la testa del Babbo
    const bubbleTex = createSignTexture('👨 IL BABBO', 'BERÒ, MA VAI A LAVORARE?!', '#ff6b2b');
    const bubble = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.62, 0.08),
      new THREE.MeshStandardMaterial({
        map: bubbleTex,
        emissive: 0xffffff,
        emissiveMap: bubbleTex,
        emissiveIntensity: 0.75,
      })
    );
    bubble.position.set(0, 2.38, 0);
    dad.add(bubble);

    dad.visible = false;
    this.root.add(dad);
    this._dadGroup = dad;
  }

  getDadPosition() {
    if (!this._dadGroup || !this._dadGroup.visible) return null;
    return this._dadGroup.position;
  }

  // === AMICI IN VISITA E SIMULATORE DI GUIDA (v5.59.0) ===
  // Un modello per ognuno degli amici del Berò (si vede solo chi è in visita, in Cucina) e la
  // postazione del Simulatore di Guida in Sala Giochi (dopo l'acquisto nel Negozio).
  _buildLifeExtras() {
    this._friendNpcs = {};
    const spot = { x: -2.6, z: 3.6 };
    for (const f of FRIENDS) {
      // v5.75.0: contenitore fisso (cartellino + hitbox invisibile per "Parla con"), modello dentro
      // rifatto quando arriva il costruttore degli avatar dei giocatori (setFriendAvatarFactory).
      const npc = new THREE.Group();
      const s = f.look?.scale || 1;
      npc.scale.setScalar(s);
      npc.position.set(spot.x, 0, spot.z);
      npc.visible = false;
      const tag = this._friendTag(f.name);
      tag.position.y = 2.3;
      npc.add(tag);
      const hit = new THREE.Mesh(new THREE.BoxGeometry(f.look2 ? 1.6 : 0.8, 1.9, 0.6), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
      hit.position.y = 0.95;
      npc.add(hit);
      const walkInteractable = {
        stationType: 'friend',
        name: f.name,
        getPrompt: (gs, isTouch = false) => (isTouch ? `💬 Parla con ${f.name}` : `[E] o [Click] 💬 Parla con ${f.name}`),
        interact: () => this.callbacks.onFriend?.(f.id),
      };
      hit.userData.interactable = walkInteractable;
      npc.userData.hit = hit;
      npc.userData.walkInteractable = walkInteractable;
      this.interactableMeshes.push(hit);
      this.root.add(npc);
      this._friendNpcs[f.id] = npc;
      this._setFriendModel(f, npc);
    }
    this._tommasoSofaInteractable = {
      stationType: 'tommaso_sofa',
      name: 'Tommaso sul Divano',
      getPrompt: (gs, isTouch = false) => {
        const left = gs.getTommasoSofaStatus?.()?.daysLeft || 1;
        return isTouch
          ? `🛋️ Tommaso sul divano (${left}g)`
          : `[E] o [Click] 🛋️ Tommaso sul divano (${left}g rimasti — mandalo via o non fare niente)`;
      },
      interact: () => this.callbacks.onTommasoSofa?.(),
    };
    // v5.85.0: il Sandro arriva (alla terza chiamata) per riparare la cucina della Friggitora
    this._sandroRepairInteractable = {
      stationType: 'sandro_repair',
      name: 'Sandro',
      getPrompt: (gs, isTouch = false) => {
        const price = formatNum(gs.getKitchenRepairPrice?.() || 0);
        return isTouch ? `🔧 Paga il Sandro (${price} €)` : `[E] o [Click] 🔧 Paga il Sandro per la cucina (${price} €)`;
      },
      interact: () => this.callbacks.onSandroRepair?.(),
    };
    // v5.103.0: Marika (Berò infortunato con l'IP nelle missioni): stesso corpo degli amici, chiude la porta della Camera.
    {
      const npc = new THREE.Group();
      npc.position.set(MARIKA_SPOT.x, 0, MARIKA_SPOT.z);
      npc.visible = false;
      const tag = this._friendTag('💖 Marika');
      tag.position.y = 2.3;
      npc.add(tag);
      const hit = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.9, 0.7), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
      hit.position.y = 0.95;
      hit.userData.interactable = {
        stationType: 'marika_visit',
        name: 'Marika',
        getPrompt: (gs, isTouch = false) => (isTouch ? '💖 Marika è qui' : '[E] o [Click] 💖 Marika ti ha portato la colazione'),
        interact: () => this.callbacks.onMarikaVisit?.(),
      };
      npc.add(hit);
      npc.userData.hit = hit;
      this.interactableMeshes.push(hit);
      this.root.add(npc);
      this._marikaNpc = npc;
      this._marikaState = { here: false, leave: 0 };
      this._setFriendModel(MARIKA, npc);
      // finché c'è lei la porta della Camera è chiusa (è l'unica uscita)
      const here = () => Boolean(this._marikaState?.here);
      this.colliders.push(
        { minX: -1.7, maxX: 1.7, minZ: 6.3, maxZ: 6.72, isActive: here, wall: true },
        { minX: MARIKA_SPOT.x - 0.35, maxX: MARIKA_SPOT.x + 0.35, minZ: MARIKA_SPOT.z - 0.3, maxZ: MARIKA_SPOT.z + 0.3, isActive: here, wall: true }
      );
    }
    this._friendCol = { minX: spot.x - 0.35, maxX: spot.x + 0.35, minZ: spot.z - 0.35, maxZ: spot.z + 0.35, isActive: () => Boolean(this._activeFriend), wall: true };
    this.colliders.push(this._friendCol);
    this._friendWalk = null;
    this._buildSimRig();
  }

  /**
   * v5.87.0: cerchio a terra stile GTA (come quello del letto nella fuga dal Babbo) che si sposta
   * dove devi andare: passi della guida, TV della Juve, Scrivania dell'Alibi. Niente luci (solo additivi).
   */
  /** v5.87.0: vernice, pezzi e gomme Slick del Liberty 150S (anche sui cloni del viaggio: stessi materiali). */
  _syncScooterLook(gameState) {
    const look = this._scooterLook;
    const m = gameState?.scooterMods;
    if (!look || !m) return;
    const key = `${m.paint}|${m.parts.join(',')}|${m.slick ? 1 : 0}|${this._maffucci?._parkedScooter ? 1 : 0}`;
    if (key === look.key) return;
    look.key = key;
    const paint = LIBERTY_PAINTS.find((p) => p.id === m.paint) || LIBERTY_PAINTS[0];
    look.bodyMat.color.set(paint.hex);
    // v5.107.0: pezzi, Slick (gomme larghe con la riga rossa) e marmitta anche sulle copie del viaggio e del Maffucci
    const look3d = { parts: m.parts, slick: Boolean(m.slick) };
    for (const g of [this._scooterGroup, this._driveScooter, this._maffucci?._parkedScooter]) applyLibertyLook(g, look3d);
  }

  _buildGoalMarker() {
    const g = new THREE.Group();
    const add = (color, opacity) =>
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
    const beamMat = add(0x38e8ff, 0.34);
    const ringMat = add(0x38e8ff, 0.95);
    const innerMat = add(0xfde68a, 0.55);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 3.4, 28, 1, true), beamMat);
    beam.position.y = 1.7;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.98, 40), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    const inner = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.4, 32), innerMat);
    inner.rotation.x = -Math.PI / 2;
    inner.position.y = 0.055;
    const arrowMat = new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.95 });
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.62, 4), arrowMat);
    arrow.rotation.x = Math.PI;
    arrow.position.y = 2.3;
    g.add(beam, ring, inner, arrow);
    g.visible = false;
    this.root.add(g);
    this._goalMarker = { group: g, beamMat, ringMat, innerMat, arrowMat, arrow, ring, inner };
  }

  /** target = { x, z } o null; color = esadecimale (ciano guida, verde TV, oro scrivania). */
  setGoalMarker(target, color = 0x38e8ff) {
    const m = this._goalMarker;
    if (!m) return;
    if (!target) {
      m.group.visible = false;
      return;
    }
    m.group.visible = true;
    m.group.position.set(target.x, 0, target.z);
    if (m._color !== color) {
      m._color = color;
      m.beamMat.color.setHex(color);
      m.ringMat.color.setHex(color);
    }
  }

  _updateGoalMarker() {
    const m = this._goalMarker;
    if (!m?.group.visible) return;
    const t = this._time || 0;
    m.arrow.position.y = 2.3 + Math.sin(t * 3) * 0.16;
    m.arrow.rotation.y = t * 1.6;
    const s = 1 + Math.sin(t * 4) * 0.06;
    m.ring.scale.set(s, s, s);
    m.inner.scale.set(2 - s, 2 - s, 2 - s);
    m.beamMat.opacity = 0.26 + Math.sin(t * 2.4) * 0.08;
  }

  /** v5.75.0: gli amici usano l'avatar dei giocatori (main.js passa remotePlayers.buildNpcAvatar). */
  /**
   * v5.104.0: TV del Karaoke in Cucina, sul muro tra la porta della Camera (x −1,6) e la colonna (x −7,7),
   * girata verso la Cucina. Il testo segue la Radio (setKaraokeSource da main.js). Toccarla apre la Radio.
   */
  _buildKaraokeTv() {
    const tv = createKaraokeTV({ width: 4.4 });
    tv.group.position.set(-4.4, 2.75, this.dividerZ - 0.2);
    tv.group.rotation.y = Math.PI;
    tv.screen.userData.interactable = {
      stationType: 'karaoke_tv',
      name: 'TV del Karaoke',
      getPrompt: (gs, isTouch = false) => (isTouch ? '🎤 Karaoke · Radio' : '[E] o [Click] 🎤 Karaoke: scegli la canzone alla Radio'),
      interact: () => this.callbacks.onOpenRadio?.(),
    };
    this.interactableMeshes.push(tv.screen);
    this.root.add(tv.group);
    this._karaokeTv = tv;
  }

  /** v5.104.0: fn() → stato della Radio per il karaoke (SoundManager.getKaraokeState). */
  setKaraokeSource(fn) {
    this._karaokeSource = fn;
  }

  setFriendAvatarFactory(factory) {
    this._friendAvatarFactory = factory;
    for (const f of FRIENDS) {
      const npc = this._friendNpcs?.[f.id];
      if (npc) this._setFriendModel(f, npc);
    }
    if (this._marikaNpc) this._setFriendModel(MARIKA, this._marikaNpc);
  }

  _setFriendModel(f, npc) {
    if (npc.userData.model) npc.remove(npc.userData.model);
    const factory = this._friendAvatarFactory;
    const ticks = [];
    let speed = 1;
    const make = (look, seed, styleId) => {
      if (!factory) return buildFriend({ ...look }, seed);
      const m = factory(seed, look, FRIEND_AVATARS[f.id] || {});
      const ex = addFriendExtras(m, styleId, look);
      if (ex.tick) ticks.push(ex.tick);
      speed = Math.max(speed, ex.speed || 1);
      return m;
    };
    let model;
    if (f.look2) {
      // la coppia: due persone vicine col cuore in mezzo
      model = new THREE.Group();
      const a = make(f.look, f.id, f.id);
      const b = make(f.look2, `${f.id}_2`, `${f.id}_2`);
      a.position.x = -0.42;
      b.position.x = 0.42;
      b.scale.setScalar(0.94);
      model.add(a, b);
      model.userData.legs = [...(a.userData.legs || []), ...(b.userData.legs || [])];
      model.userData.arms = [...(a.userData.arms || []), ...(b.userData.arms || [])];
      if (factory) ticks.push(addCoupleHeart(model));
      for (const m of [a, b]) if (m.userData.tickCosmetics) ticks.push(m.userData.tickCosmetics);
    } else {
      model = make(f.look, f.id, f.id);
      if (model.userData.tickCosmetics) ticks.push(model.userData.tickCosmetics);
    }
    npc.add(model);
    npc.userData.model = model;
    npc.userData.legs = model.userData.legs || [];
    npc.userData.arms = model.userData.arms || [];
    npc.userData.ticks = ticks;
    npc.userData.speed = speed;
  }

  _friendTag(name) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(15,23,42,0.85)';
    g.beginPath();
    g.roundRect(4, 8, 248, 48, 20);
    g.fill();
    g.fillStyle = '#fde68a';
    let size = 30;
    g.font = `bold ${size}px sans-serif`;
    while (size > 16 && g.measureText(`🍻 ${name}`).width > 232) {
      size -= 2;
      g.font = `bold ${size}px sans-serif`;
    }
    g.textAlign = 'center';
    g.fillText(`🍻 ${name}`, 128, 32 + size * 0.4);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    // v5.116.0: il cartellino si vede anche attraverso i muri, così un amico in casa non passa inosservato
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthWrite: false, depthTest: false }));
    s.renderOrder = 999;
    s.scale.set(1.2, 0.3, 1);
    return s;
  }

  /** v5.116.0: NPC in casa adesso (amico in visita, Tommaso sul divano, Sandro, Marika) per il radar: [{ x, z }]. */
  getVisitingNpcs() {
    const out = [];
    for (const npc of Object.values(this._friendNpcs || {})) {
      if (npc.visible) out.push({ x: npc.position.x, z: npc.position.z });
    }
    if (this._marikaNpc?.visible) out.push({ x: this._marikaNpc.position.x, z: this._marikaNpc.position.z });
    return out;
  }

  _buildSimRig() {
    const rig = new THREE.Group();
    rig.position.set(-12.6, 0, 8.4);
    rig.rotation.y = Math.PI / 2; // lo schermo guarda +X, il sedile verso -X
    const blackM = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.5, metalness: 0.4 });
    const redM = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6, flatShading: true });
    const add = (geo, m, x, y, z, parent = rig) => {
      const mesh = new THREE.Mesh(geo, m);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      parent.add(mesh);
      return mesh;
    };
    const base = add(new THREE.BoxGeometry(0.9, 0.12, 2.0), blackM, 0, 0.06, 0);
    const seat = add(new THREE.BoxGeometry(0.6, 0.18, 0.6), redM, 0, 0.45, 0.45);
    const back = add(new THREE.BoxGeometry(0.6, 0.85, 0.16), redM, 0, 0.85, 0.8);
    back.rotation.x = -0.25;
    add(new THREE.BoxGeometry(0.12, 0.35, 0.12), blackM, 0, 0.27, 0.45);
    const column = add(new THREE.BoxGeometry(0.1, 0.75, 0.1), blackM, 0, 0.45, -0.25);
    const wheel = add(new THREE.TorusGeometry(0.17, 0.03, 8, 20), blackM, 0, 0.85, -0.18);
    wheel.rotation.x = -0.35;
    add(new THREE.BoxGeometry(0.4, 0.06, 0.3), blackM, 0, 0.2, -0.65);
    // Tre schermi
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 160;
    const g = c.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 0, 160);
    grd.addColorStop(0, '#60a5fa');
    grd.addColorStop(0.55, '#93c5fd');
    grd.addColorStop(0.56, '#374151');
    grd.addColorStop(1, '#1f2937');
    g.fillStyle = grd;
    g.fillRect(0, 0, 512, 160);
    g.strokeStyle = '#f8fafc';
    g.lineWidth = 4;
    g.setLineDash([18, 14]);
    g.beginPath();
    g.moveTo(256, 160);
    g.lineTo(256, 92);
    g.stroke();
    g.fillStyle = '#facc15';
    g.font = 'bold 26px sans-serif';
    g.textAlign = 'center';
    g.fillText('SIMULATORE DEL BERÒ', 256, 40);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const scrM = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.7 });
    const scr = add(new THREE.BoxGeometry(1.5, 0.48, 0.05), scrM, 0, 1.1, -0.85);
    const sideL = add(new THREE.BoxGeometry(0.6, 0.48, 0.05), blackM, -0.98, 1.1, -0.7);
    sideL.rotation.y = 0.6;
    const sideR = add(new THREE.BoxGeometry(0.6, 0.48, 0.05), blackM, 0.98, 1.1, -0.7);
    sideR.rotation.y = -0.6;
    add(new THREE.BoxGeometry(0.08, 1.1, 0.08), blackM, 0, 0.55, -0.9);
    this.root.add(rig);
    this._simRig = rig;
    rig.visible = false;
    const interactable = {
      stationType: 'driving_sim',
      name: 'Simulatore di Guida',
      getPrompt: (gs, isTouch = false) => (isTouch ? '🏎️ Simulatore di Guida' : '[E] o [Click] 🏎️ Siediti al Simulatore di Guida'),
      interact: () => this.callbacks.onDrivingSim?.(),
    };
    for (const m of [base, seat, back, column, wheel, scr, sideL, sideR]) {
      m.userData.interactable = interactable;
      this.interactableMeshes.push(m);
    }
    this.colliders.push({ minX: -13.75, maxX: -11.45, minZ: 7.9, maxZ: 8.9, isActive: () => rig.visible });
  }

  /** Posizione del tavolo di un pasto (freccia del primo giorno guidato). */
  getMealStationPosition(mealId) {
    const st = this._mealStations?.[mealId];
    if (!st) return null;
    return st.group?.position || st.position || null;
  }

  /**
   * 🔒 Cartelli "Apre domani" sopra i giochi ancora chiusi (v5.65.0, partite nuove).
   * Un cartello per gioco, cercato tra gli interagibili; si ridisegna solo se cambiano i giorni.
   */
  _syncGameLocks(gameState) {
    const map = gameState.getGameLockMap?.() || {};
    const sig = JSON.stringify(map);
    if (sig === this._gameLockSig) return;
    this._gameLockSig = sig;
    if (!this._gameLockSigns) {
      this._gameLockSigns = new Map();
      const seen = new Set();
      const v = new THREE.Vector3();
      for (const mesh of this.interactableMeshes) {
        const it = mesh.userData?.interactable;
        if (!it) continue;
        const id = it.onOpenSlot ? 'slots' : STATION_GAME[it.stationType];
        if (!id || seen.has(id)) continue;
        seen.add(id);
        mesh.getWorldPosition(v);
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 160;
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
        sprite.scale.set(2.3, 0.72, 1);
        sprite.position.set(v.x, 2.75, v.z);
        sprite.visible = false;
        sprite.renderOrder = 5;
        this.scene.add(sprite);
        this._gameLockSigns.set(id, { sprite, canvas, tex, days: 0 });
      }
    }
    for (const [id, sign] of this._gameLockSigns) {
      const days = map[id] || 0;
      sign.sprite.visible = days > 0;
      if (days <= 0 || days === sign.days) continue;
      sign.days = days;
      const ctx = sign.canvas.getContext('2d');
      ctx.clearRect(0, 0, 512, 160);
      ctx.fillStyle = 'rgba(20, 10, 30, 0.88)';
      ctx.strokeStyle = '#f5c542';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.roundRect(8, 8, 496, 144, 36);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f5c542';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 58px system-ui, sans-serif';
      ctx.fillText(days === 1 ? '🔒 Apre domani!' : `🔒 Apre tra ${days} giorni`, 256, 82);
      sign.tex.needsUpdate = true;
    }
  }

  /** Solo letto King, Minifrigo e simulatore: leggero, chiamato a ogni stateChange. */
  syncLifeUnlocks(gameState) {
    this._bedroom?.setKingBed?.(Boolean(gameState.hasKingBed?.()));
    this._bedroom?.setCalendarDecor?.({ poster: Boolean(gameState.hasCalendarDecor?.('poster')), leds: Boolean(gameState.hasCalendarDecor?.('leds')) });
    if (this._bedroom?._upgradeMeshes?.has('minifridge')) {
      this._bedroom._upgradeMeshes.get('minifridge').visible = Boolean(
        gameState.hasRoomUpgrade?.('minifridge') || gameState.hasKongStrongUnlocked?.()
      );
    }
    this._syncLife(gameState);
    this._syncDreamHall(gameState); // 🌅 (v6.9.0)
    this._syncGameLocks(gameState);
  }

  _syncLife(gameState) {
    if (this._simRig) this._simRig.visible = Boolean(gameState.hasDrivingSim?.());
  }

  /** v5.103.0: Marika aspetta sulla porta della Camera; dopo la colazione esce verso la Cucina e sparisce. */
  _updateMarika(dt, gameState, playerPos) {
    const npc = this._marikaNpc;
    const st = this._marikaState;
    if (!npc || !st) return;
    const here = Boolean(gameState.isMarikaVisitHere?.());
    if (here !== st.here) {
      if (!here && st.here && npc.visible) st.leave = 2.4;
      st.here = here;
      if (here) {
        npc.position.set(MARIKA_SPOT.x, 0, MARIKA_SPOT.z);
        npc.rotation.y = 0;
      }
    }
    const legs = npc.userData.legs || [];
    const arms = npc.userData.arms || [];
    if (st.here) {
      npc.visible = true;
      if (playerPos) {
        const want = Math.atan2(playerPos.x - npc.position.x, playerPos.z - npc.position.z);
        npc.rotation.y += Math.atan2(Math.sin(want - npc.rotation.y), Math.cos(want - npc.rotation.y)) * Math.min(1, dt * 4);
      }
      for (const leg of legs) leg.rotation.x = 0;
      if (arms[1]) arms[1].rotation.x = -1.15;
      if (arms[0]) arms[0].rotation.x = -0.2 - Math.max(0, Math.sin(this._time * 1.7)) * 1.6;
    } else if (st.leave > 0) {
      st.leave -= dt;
      npc.rotation.y = Math.PI;
      npc.position.z -= dt * 1.3;
      const sw = Math.sin(this._time * 9) * 0.5;
      if (legs[0]) legs[0].rotation.x = sw;
      if (legs[1]) legs[1].rotation.x = -sw;
      if (arms[0]) arms[0].rotation.x = -sw * 0.6;
      if (arms[1]) arms[1].rotation.x = -1.15;
      if (st.leave <= 0) npc.visible = false;
    } else {
      npc.visible = false;
    }
    if (npc.visible) for (const tick of npc.userData.ticks || []) tick(dt, this._time);
  }

  _updateLife(dt, gameState, playerPos) {
    if (!this._friendNpcs || !gameState) return;
    this._updateMarika(dt, gameState, playerPos);
    const visit = gameState.getFriendVisit?.();
    const id = visit?.friend?.id || null;
    const tommasoSofa = Boolean(gameState.isTommasoOnSofa?.()) && id !== 'tommaso';
    const sandroFix = Boolean(gameState.isSandroRepairHere?.()) && id !== 'sandro';
    if (id !== this._activeFriend || tommasoSofa !== this._tommasoOnSofa || sandroFix !== this._sandroFixing) {
      for (const [fid, npc] of Object.entries(this._friendNpcs)) {
        const onSofa = fid === 'tommaso' && tommasoSofa;
        const fixing = fid === 'sandro' && sandroFix;
        npc.visible = fid === id || onSofa || fixing;
        if (npc.userData.hit) {
          npc.userData.hit.userData.interactable = onSofa
            ? this._tommasoSofaInteractable
            : fixing
              ? this._sandroRepairInteractable
              : npc.userData.walkInteractable;
        }
        if (fixing) {
          npc.position.set(SANDRO_SPOT.x, 0, SANDRO_SPOT.z);
          for (const leg of npc.userData.legs || []) leg.rotation.x = 0;
        } else if (fid === 'sandro') {
          for (const arm of npc.userData.arms || []) arm.rotation.x = 0;
        }
        if (onSofa) {
          npc.position.set(10.32, 0.08, 3.0);
          npc.rotation.y = -Math.PI / 2;
          for (const leg of npc.userData.legs || []) leg.rotation.x = -1.25;
          for (const arm of npc.userData.arms || []) arm.rotation.x = -0.35;
        } else if (fid === 'tommaso') {
          npc.position.y = 0;
          for (const leg of npc.userData.legs || []) leg.rotation.x = 0;
          for (const arm of npc.userData.arms || []) arm.rotation.x = 0;
        }
      }
      if (id !== this._activeFriend) {
        this._activeFriend = id;
        // arriva dalla Cucina e comincia il suo giro
        this._friendWalk = id ? { node: 'A', to: null, wait: 2.5, x: FRIEND_WALK_NODES.A.x, z: FRIEND_WALK_NODES.A.z, phase: 0, yaw: 0 } : null;
      }
      this._tommasoOnSofa = tommasoSofa;
      this._sandroFixing = sandroFix;
    }
    if (sandroFix) {
      const san = this._friendNpcs.sandro;
      if (san) {
        if (playerPos) {
          const want = Math.atan2(playerPos.x - san.position.x, playerPos.z - san.position.z);
          san.rotation.y += Math.atan2(Math.sin(want - san.rotation.y), Math.cos(want - san.rotation.y)) * Math.min(1, dt * 4);
        }
        // batte i piedi: aspetta i soldi
        const arms = san.userData.arms || [];
        if (arms[0]) arms[0].rotation.x = -0.5 + Math.sin(this._time * 3) * 0.25;
        for (const tick of san.userData.ticks || []) tick(dt, this._time);
      }
    }
    if (tommasoSofa) {
      const tom = this._friendNpcs.tommaso;
      if (tom) {
        for (const tick of tom.userData.ticks || []) tick(dt, this._time);
      }
    }
    const npc = id ? this._friendNpcs[id] : null;
    if (!npc || !this._friendWalk) {
      gameState._friendWhere = null;
      return;
    }
    this._stepFriendWalk(dt, npc, playerPos);
    for (const tick of npc.userData.ticks || []) tick(dt, this._time);
    const w = this._friendWalk;
    const here = FRIEND_WALK_NODES[w.to && w.phase > 0.5 ? w.to : w.node];
    gameState._friendWhere = here?.area || 'Cucina';
  }

  /** v5.75.0: l'amico va da un punto all'altro della casa; se ti avvicini si ferma, si gira e saluta. */
  _stepFriendWalk(dt, npc, playerPos) {
    const w = this._friendWalk;
    const legs = npc.userData.legs || [];
    const arms = npc.userData.arms || [];
    const near = playerPos && Math.hypot(playerPos.x - w.x, playerPos.z - w.z) < 3.2;
    let walking = false;
    if (near) {
      const want = Math.atan2(playerPos.x - w.x, playerPos.z - w.z);
      w.yaw += Math.atan2(Math.sin(want - w.yaw), Math.cos(want - w.yaw)) * Math.min(1, dt * 6);
      w.wait = Math.max(w.wait, 1.5);
    } else if (w.to) {
      const a = FRIEND_WALK_NODES[w.node];
      const b = FRIEND_WALK_NODES[w.to];
      const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      w.phase = Math.min(1, w.phase + (dt * 1.05 * (npc.userData.speed || 1)) / len);
      w.x = a.x + (b.x - a.x) * w.phase;
      w.z = a.z + (b.z - a.z) * w.phase;
      const want = Math.atan2(b.x - a.x, b.z - a.z);
      w.yaw += Math.atan2(Math.sin(want - w.yaw), Math.cos(want - w.yaw)) * Math.min(1, dt * 8);
      walking = true;
      if (w.phase >= 1) {
        w.node = w.to;
        w.to = null;
        w.phase = 0;
        w.wait = 2 + Math.random() * 5;
      }
    } else {
      w.wait -= dt;
      if (w.wait <= 0) {
        const next = FRIEND_WALK_EDGES[w.node];
        w.to = next[Math.floor(Math.random() * next.length)];
        w.phase = 0;
      }
    }
    npc.position.set(w.x, 0, w.z);
    npc.rotation.y = w.yaw;
    const col = this._friendCol;
    if (col) {
      col.minX = w.x - 0.3;
      col.maxX = w.x + 0.3;
      col.minZ = w.z - 0.3;
      col.maxZ = w.z + 0.3;
    }
    const fast = (npc.userData.speed || 1) > 1.2;
    const swing = walking ? Math.sin(this._time * (fast ? 12 : 7.5)) * (fast ? 0.8 : 0.55) : 0;
    legs.forEach((leg, i) => {
      leg.rotation.x += ((i % 2 ? -swing : swing) - leg.rotation.x) * Math.min(1, dt * 12);
    });
    arms.forEach((arm, i) => {
      // braccio destro saluta quando sei vicino, sennò le braccia oscillano camminando
      const target = near && i % 2 === 1 ? -2.5 + Math.sin(this._time * 10) * 0.3 : walking ? (i % 2 ? swing : -swing) * 0.7 : 0;
      arm.rotation.x += (target - arm.rotation.x) * Math.min(1, dt * 10);
    });
  }

  /** Punto libero più vicino all'amico in visita (per "📍 Va' qui"): { x, z, yaw } o null. */
  getFriendMeetSpot() {
    const w = this._friendWalk;
    if (!w || !this._activeFriend) return null;
    let best = null;
    let bd = Infinity;
    for (const n of Object.values(FRIEND_WALK_NODES)) {
      const d = Math.hypot(n.x - w.x, n.z - w.z);
      if (d > 0.8 && d < bd) {
        bd = d;
        best = n;
      }
    }
    if (!best) return null;
    // la telecamera guarda -Z con yaw 0: yaw verso l'amico
    return { x: best.x, z: best.z, yaw: Math.atan2(-(w.x - best.x), -(w.z - best.z)) };
  }

  syncUnlocks(gameState) {
    this._climbVer += 1; // la casa può essere cambiata (Prestigio, acquisti): altezze da rifare
    this._climbMeshes = null;
    if (!gameState) return;
    this._bedroom?.setKingBed?.(Boolean(gameState.hasKingBed?.()));
    this._bedroom?.setCalendarDecor?.({ poster: Boolean(gameState.hasCalendarDecor?.('poster')), leds: Boolean(gameState.hasCalendarDecor?.('leds')) });
    this._syncLife(gameState);
    this._syncDreamHall(gameState); // 🌅 (v6.9.0)
    this._syncGameLocks(gameState);
    const ownsJeep = Boolean(gameState.jeep?.owned);
    const atMechanic = gameState.isJeepAtMechanic();
    if (this._jeepGroup) {
      this._jeepGroup.visible = ownsJeep && !atMechanic;
      if (ownsJeep && !atMechanic && this._jeepBodyMat && gameState.jeep.colorHex) {
        this._jeepBodyMat.color.set(gameState.jeep.colorHex);
        const premium = gameState.jeep.paintId
          ? getJeepPremiumPaintById(gameState.jeep.paintId)
          : null;
        this._jeepBodyMat.metalness = premium ? premium.metalness : 0.42;
        this._jeepBodyMat.roughness = premium ? premium.roughness : 0.26;
      }
      if (ownsJeep && !atMechanic && this._jeepRoofMat && gameState.jeep.roofHex) {
        this._jeepRoofMat.color.set(gameState.jeep.roofHex);
      }
      if (ownsJeep && !atMechanic && this._jeepSetSticker) {
        this._jeepSetSticker(gameState.jeep.sticker || 'VITA DA SOGNO');
      }
      for (const [partId, mesh] of this._jeepTuningMeshes.entries()) {
        mesh.visible = ownsJeep && !atMechanic && gameState.hasJeepTuning(partId);
      }
    }
    if (this._jeepMechanicSign) {
      this._jeepMechanicSign.visible = ownsJeep && atMechanic;
    }
    if (this._jeepPlaceholder) {
      this._jeepPlaceholder.visible = !ownsJeep;
    }
    if (this._scooterGroup) {
      this._scooterGroup.visible = Boolean(gameState.scooterOwned);
      this._syncScooterLook(gameState);
    }
    if (this._goldStatueGroup) {
      this._goldStatueGroup.visible = gameState.hasEndgameUpgrade('gold_statue');
    }
    this.applyHouseTheme(gameState.houseTheme || 'classic');
    const prestigeLv = gameState.getKitchenPrestigeLevel?.() ?? 0;
    this._kitchenPrestige?.apply(prestigeLv, this._mealStations, this.particles);
    this._kitchenPrestige?.syncState(gameState);
    this._shopStation?.setShopPrestige?.(prestigeLv);
    this._extras?.setCrazyWheelPrestige?.(prestigeLv);
    this.syncCapo(gameState);
    this._bedroom?.syncConsoles(gameState);
    this._extras?.syncState(gameState);
  }

  /**
   * v5.74.0: tutti i tappeti della casa (passatoie di Cucina e Sala Giochi, tappeto del tabellone,
   * tappeti dell'Ala Reale, tappeto della Camera) usano lo stesso materiale, colorato dal tema
   * della casa in applyHouseTheme. Si segnano con userData.houseCarpet.
   */
  _adoptHouseCarpets() {
    const mat = this._themeMats?.kitchenRunner;
    if (!mat) return;
    this.root.traverse((obj) => {
      if (obj.isMesh && obj.userData.houseCarpet && obj.material !== mat) obj.material = mat;
    });
  }

  applyHouseTheme(themeId = 'classic') {
    if (this._appliedHouseTheme === themeId || !this._themeMats?.wall) return;
    this._appliedHouseTheme = themeId;
    const m = this._themeMats;
    const t = HOUSE_THEME_PALETTES[themeId] || HOUSE_THEME_PALETTES.classic;
    m.kitchenFloor.color.setHex(t.kitchenFloor);
    m.arcadeFloor.color.setHex(t.arcadeFloor);
    m.kitchenRunner.color.setHex(t.kitchenRunner);
    m.arcadeRunner.color.setHex(t.arcadeRunner);
    m.wall.color.setHex(t.wall);
    m.arcadeWall.color.setHex(t.arcadeWall);
    m.trim.color.setHex(t.trim);
    m.trim.emissive.setHex(t.trimEmissive);
    m.trim.emissiveIntensity = t.trimGlow;
    this._arcadeLights.forEach((l, i) => l.color.setHex(t.lights[i % t.lights.length]));
  }

  _spawnGameStations() {
    const openStation = (stationType) => this.callbacks.onOpenStation?.(stationType);

    const stations = [
      // === CUCINA: 3 TAVOLINI PRANZO · MERENDA · CENA ALLINEATI E ORDINATI (SENZA TAVOLO CENTRALE!) ===
      new BettingStation({
        stationType: 'pranzo',
        name: 'Pranzo',
        subtitle: 'SCOMMETTI 13:30',
        accentColor: 0xd9384a,
        position: new THREE.Vector3(-4.3, 0, -4.1), // v5.44.0: più indietro, fuori dalla passatoia
        rotationY: 0.14,
        onOpen: openStation,
      }),
      new BettingStation({
        stationType: 'merenda',
        name: 'Merenda',
        subtitle: 'SPUNTINO 17:00',
        accentColor: 0xf4a236,
        position: new THREE.Vector3(0, 0, -4.4),
        rotationY: 0,
        onOpen: openStation,
      }),
      new BettingStation({
        stationType: 'cena',
        name: 'Cena',
        subtitle: 'SCOMMETTI 20:30',
        accentColor: 0x2a9d6f,
        position: new THREE.Vector3(4.3, 0, -4.1),
        rotationY: -0.14,
        onOpen: openStation,
      }),
      new BettingStation({
        stationType: 'shop',
        name: 'Negozio del Berò',
        subtitle: 'JEEP · CONSOLE · PREMI',
        accentColor: 0x9b51e0,
        position: new THREE.Vector3(10.65, 0, 3.0),
        rotationY: -Math.PI / 2,
        onOpen: openStation,
      }),
      // === SALA GIOCHI ESPANSA (TUTTI I GIOCHI A MURO, ORDINATI ED EQUIDISTANTI!) ===
      // Parete Ovest (x = -24.8, guardano +X, passo esatto 4.0m!)
      new BettingStation({
        stationType: 'bar_race',
        name: 'Corsa dei Mezzi',
        subtitle: 'JEEP · LIBERTY · MULETTO',
        accentColor: 0xf97316,
        position: new THREE.Vector3(-24.8, 0, 0.0),
        rotationY: Math.PI / 2,
        onOpen: openStation,
      }),
      new BettingStation({
        stationType: 'bar_foosball',
        name: 'Calcio Balilla',
        subtitle: 'BILIARDINO 1v1 · 2.4x!',
        accentColor: 0x16a34a,
        position: new THREE.Vector3(-24.8, 0, 4.0),
        rotationY: Math.PI / 2,
        onOpen: openStation,
      }),
      new BettingStation({
        stationType: 'bar_mines',
        name: 'Padella Bomba',
        subtitle: 'MINES · FINO A 20x!',
        accentColor: 0xef4444,
        position: new THREE.Vector3(-24.8, 0, 8.0),
        rotationY: Math.PI / 2,
        onOpen: openStation,
      }),
      new BettingStation({
        stationType: 'bar_plinko',
        name: 'Plinko Patate',
        subtitle: 'CASCATA FINO A 25x!',
        accentColor: 0xeab308,
        position: new THREE.Vector3(-24.8, 0, 12.0),
        rotationY: Math.PI / 2,
        onOpen: openStation,
      }),
      // Parete Sud (z = +12.8, dietro la Camera, guardano -Z, passo esatto 4.8m!)
      new BettingStation({
        stationType: 'bar_darts',
        name: 'Freccette da Bar',
        subtitle: '3 FRECCE · FINO A 12x!',
        accentColor: 0xf43f5e,
        position: new THREE.Vector3(-20.8, 0, 12.8),
        rotationY: Math.PI,
        onOpen: openStation,
      }),
      new BettingStation({
        stationType: 'bar_briscola',
        name: 'Briscola del Bar',
        subtitle: '1v1 VS POLPO / MAMMA',
        accentColor: 0x22c55e,
        position: new THREE.Vector3(-16.0, 0, 12.8),
        rotationY: Math.PI,
        onOpen: openStation,
      }),
      new BettingStation({
        stationType: 'bar_dice',
        name: 'Dadi da Bancone',
        subtitle: 'SOTTO 7 · ESATTO 7 · DOPPIO',
        accentColor: 0x38bdf8,
        position: new THREE.Vector3(-11.2, 0, 12.8),
        rotationY: Math.PI,
        onOpen: openStation,
      }),
    ];

    this._mealStations = {};
    this._shopStation = null;
    for (const station of stations) {
      if (['pranzo', 'merenda', 'cena'].includes(station.stationType)) this._mealStations[station.stationType] = station;
      if (station.stationType === 'shop') this._shopStation = station;
      station.init();
      this.root.add(station.group);
      this.entities.push(station);
      this.interactableMeshes.push(...station.interactableMeshes);
      this.colliders.push(station.getColliderBounds());
    }

    // Slot Friggitora allineata in cima alla parete Ovest della Sala Giochi (-24.8, 0, -4.0)!
    const slot = new SlotMachine({
      id: 'slot-friggitora',
      name: 'Slot Friggitora',
      betAmount: 10,
      accentColor: 0xe84365,
      position: new THREE.Vector3(-24.8, 0, -4.0),
      rotationY: Math.PI / 2,
      onOpenSlot: (machine) => this.callbacks.onOpenSlot?.(machine),
    });
    slot.init();
    this.root.add(slot.group);
    this._buildSlotJackpotBoard();
    this.entities.push(slot);
    this.interactableMeshes.push(...slot.interactableMeshes);
    this.colliders.push(slot.getColliderBounds());
  }

  // === BIG JACKPOT 3D (v5.38.0) ===
  // Tabellone luminoso sopra la Slot Friggitora con il Big Jackpot che cresce a ogni giro perso.
  _buildSlotJackpotBoard() {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 300;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.7), mat);
    board.position.set(-24.62, 2.85, -4.0);
    board.rotation.y = Math.PI / 2;
    this.root.add(board);
    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.82, 2.56),
      new THREE.MeshStandardMaterial({ color: 0xb8860b, metalness: 0.7, roughness: 0.35, emissive: 0x3a2800 })
    );
    frame.position.set(-24.68, 2.85, -4.0);
    this.root.add(frame);
    this._slotJp = { canvas, texture, amount: -1, t: 0 };
  }

  _drawSlotJackpotBoard(amount, unlocked) {
    const { canvas, texture } = this._slotJp;
    const ctx = canvas.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, canvas.height);
    g.addColorStop(0, '#2a0a12');
    g.addColorStop(1, '#5a1020');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#f4c44e';
    ctx.lineWidth = 10;
    ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fde68a';
    ctx.font = '800 54px system-ui, sans-serif';
    ctx.fillText('💰 BIG JACKPOT 💰', canvas.width / 2, 82);
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#f4c44e';
    ctx.shadowBlur = 24;
    ctx.font = '900 118px system-ui, sans-serif';
    ctx.fillText(`${formatNum(amount)} €`, canvas.width / 2, 205);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#fcd34d';
    ctx.font = '600 34px system-ui, sans-serif';
    ctx.fillText(unlocked ? 'Fai 💰💰💰 per vincerlo!' : 'Cresce con ogni giro perso · si vince al Rank 10', canvas.width / 2, 262);
    texture.needsUpdate = true;
  }

  _updateSlotJackpotBoard(dt, gameState) {
    if (!this._slotJp || !gameState?.getSlotBigJackpot) return;
    this._slotJp.t -= dt;
    if (this._slotJp.t > 0) return;
    this._slotJp.t = 0.5;
    const jp = gameState.getSlotBigJackpot();
    const key = `${jp.amount}|${jp.unlocked}`;
    if (key === this._slotJp.amount) return;
    this._slotJp.amount = key;
    this._drawSlotJackpotBoard(jp.amount, jp.unlocked);
  }

  /**
   * 🧗 Salire sugli oggetti (v5.111.0): altezza del piano di un collider della casa, calcolata dalle mesh
   * che coprono almeno CLIMB.coverage della sua pianta (piano della scrivania, materasso, tavolo; non
   * gambe, schermi o lampade). Infinity = muro (nessuna mesh larga, oltre CLIMB.maxTop, segnato `wall`).
   * Calcolata a richiesta vicino al giocatore (al massimo CLIMB.perFrame a fotogramma) e rifatta dopo syncUnlocks.
   */
  _colliderTop(box) {
    if (box.wall) return Infinity;
    const foot = `${box.minX},${box.maxX},${box.minZ},${box.maxZ}`;
    if (box._topVer === this._climbVer && box._topFoot === foot) return box._top;
    if (this._climbBudget <= 0) return Infinity; // si calcola al prossimo fotogramma
    this._climbBudget -= 1;
    if (!this._climbMeshes) {
      this._climbMeshes = [];
      this.root.traverse((o) => {
        if (!o.isMesh || o.isInstancedMesh || !o.geometry) return;
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        this._climbMeshes.push(o);
      });
    }
    const area = (box.maxX - box.minX) * (box.maxZ - box.minZ);
    let top = -1;
    let body = -1; // la parte più alta che occupa un bel pezzo della pianta (corpo di un cabinato, armadio)
    const tops = [];
    if (area > 0 && area < CLIMB.maxArea) {
      const bb = this._climbBox || (this._climbBox = new THREE.Box3());
      for (const m of this._climbMeshes) {
        const mat = m.material;
        if (!mat || Array.isArray(mat) || mat.visible === false || (mat.transparent && mat.opacity < 0.05)) continue;
        bb.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld);
        if (bb.max.x < box.minX || bb.min.x > box.maxX || bb.max.z < box.minZ || bb.min.z > box.maxZ) continue;
        if (bb.min.y > CLIMB.maxTop || (bb.max.y <= top && bb.max.y <= body)) continue;
        const ox = Math.min(bb.max.x, box.maxX) - Math.max(bb.min.x, box.minX);
        const oz = Math.min(bb.max.z, box.maxZ) - Math.max(bb.min.z, box.minZ);
        const cover = (ox * oz) / area;
        if (cover < CLIMB.bodyCoverage) continue;
        let vis = true;
        for (let p = m; p; p = p.parent) if (!p.visible) { vis = false; break; }
        if (!vis) continue;
        if (bb.max.y > body) body = bb.max.y;
        if (cover >= CLIMB.coverage) {
          if (bb.max.y > top) top = bb.max.y;
          tops.push([bb.max.y, Math.max(bb.min.x, box.minX), Math.min(bb.max.x, box.maxX), Math.max(bb.min.z, box.minZ), Math.min(bb.max.z, box.maxZ)]);
        }
      }
    }
    // dove si poggia davvero: la sagoma dei piani alti (il collider può essere più largo del tavolo)
    const rect = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
    for (const [y, x0, x1, z0, z1] of tops) {
      if (y < top - 0.25) continue;
      rect.minX = Math.min(rect.minX, x0);
      rect.maxX = Math.max(rect.maxX, x1);
      rect.minZ = Math.min(rect.minZ, z0);
      rect.maxZ = Math.max(rect.maxZ, z1);
    }
    box._topRect = rect;
    // sopra il piano non ci si sta se un corpo alto ne occupa un pezzo (staresti dentro al cabinato)
    if (body > top + CLIMB.bodyRise) top = Infinity;
    box._top = top <= 0.02 || top > CLIMB.maxTop ? Infinity : top;
    box._topVer = this._climbVer;
    box._topFoot = foot;
    return box._top;
  }

  /** v5.111.0: quota del piano su cui poggiano i piedi a (x, z), 0 = pavimento. Solo in casa. */
  getGroundHeight(x, z, radius, feetY) {
    if (x > 300) return 0;
    const pad = radius * CLIMB.edge;
    let ground = 0;
    for (const box of this.colliders) {
      if (box.isActive && !box.isActive()) continue;
      if (box.floor) continue;
      if (x < box.minX - pad || x > box.maxX + pad || z < box.minZ - pad || z > box.maxZ + pad) continue;
      const t = this._colliderTop(box);
      if (t === Infinity || t <= ground || t > feetY + CLIMB.snap) continue;
      const r = box._topRect;
      if (r && (x < r.minX - pad || x > r.maxX + pad || z < r.minZ - pad || z > r.maxZ + pad)) continue;
      ground = t;
    }
    return ground;
  }

  resolveCollisions(x, z, radius, floor = 0, feetY = null) {
    if (x > 300) this._ensureMaffucci();
    if (x < -1000) {
      // 🌕 Luna (v6.8.0)
      this._ensureMoon();
      const mb = MOON_BOUNDS;
      let mx = Math.max(mb.minX + radius, Math.min(mb.maxX - radius, x));
      let mz = Math.max(mb.minZ + radius, Math.min(mb.maxZ - radius, z));
      for (const box of this._moonZone.colliders) {
        const cx = Math.max(box.minX, Math.min(mx, box.maxX));
        const cz = Math.max(box.minZ, Math.min(mz, box.maxZ));
        const dx = mx - cx;
        const dz = mz - cz;
        const d2 = dx * dx + dz * dz;
        if (d2 < radius * radius && d2 > 1e-6) {
          const d = Math.sqrt(d2);
          mx += (dx / d) * (radius - d);
          mz += (dz / d) * (radius - d);
        }
      }
      return { x: mx, z: mz };
    }
    const inMaffucci = x > 300 && this._maffucci;
    const b = inMaffucci
      ? MAFFUCCI_BOUNDS
      : { minX: this.westX, maxX: 22.5, minZ: this.kitchenNorthZ, maxZ: this.bedroomSouthZ };
    let nextX = Math.max(b.minX + radius + 0.15, Math.min(b.maxX - radius - 0.15, x));
    let nextZ = Math.max(b.minZ + radius + 0.15, Math.min(b.maxZ - radius - 0.15, z));

    for (const box of inMaffucci ? this._maffucci.colliders : this.colliders) {
      if (box.isActive && !box.isActive()) continue;
      if ((box.floor || 0) !== floor) continue; // v5.59.0: piano di sopra del Maffucci
      const closestX = Math.max(box.minX, Math.min(nextX, box.maxX));
      const closestZ = Math.max(box.minZ, Math.min(nextZ, box.maxZ));
      const dx = nextX - closestX;
      const dz = nextZ - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        // v5.111.0: se i piedi sono già sopra il piano dell'oggetto, ci passi sopra
        if (feetY !== null && !inMaffucci && feetY > 0.02 && feetY >= this._colliderTop(box) - CLIMB.snap) continue;
        if (distSq > 1e-6) {
          const dist = Math.sqrt(distSq);
          const overlap = radius - dist;
          nextX += (dx / dist) * overlap;
          nextZ += (dz / dist) * overlap;
        } else {
          const penLeft = Math.abs(nextX - box.minX);
          const penRight = Math.abs(box.maxX - nextX);
          const penTop = Math.abs(nextZ - box.minZ);
          const penBottom = Math.abs(box.maxZ - nextZ);
          const minPen = Math.min(penLeft, penRight, penTop, penBottom);

          if (minPen === penLeft) nextX = box.minX - radius;
          else if (minPen === penRight) nextX = box.maxX + radius;
          else if (minPen === penTop) nextZ = box.minZ - radius;
          else nextZ = box.maxZ + radius;
        }
      }
    }

    return { x: nextX, z: nextZ };
  }

  update(dt, gameState, playerPos = null) {
    this._time += dt;
    this._climbBudget = CLIMB.perFrame;
    if (this._karaokeTv && this._karaokeSource) this._karaokeTv.update(this._karaokeSource());
    this._updateLife(dt, gameState, playerPos);
    this._updateGoalMarker();
    if (this._scooterLook?.parts.sc_neon.visible && this._scooterGroup?.visible) this._scooterLook.neonMat.color.setHSL((this._time * 0.25) % 1, 1, 0.55);

    for (const entity of this.entities) {
      if (typeof entity.update === 'function') {
        entity.update(dt, gameState);
      }
    }

    // Animazione 3D del Babbo che avanza in Cucina verso il giocatore durante la fuga!
    if (this._dadGroup) {
      const dadActive = Boolean(gameState?.dadAlert?.active);
      if (dadActive && !this._dadWasActive) {
        // Spawna vicino all'ingresso della Cucina lontano dalla Camera
        this._dadGroup.position.set(-0.5, 0, -5.8);
      }
      this._dadWasActive = dadActive;
      this._dadGroup.visible = dadActive;
      if (dadActive) {
        const targetX = playerPos ? playerPos.x : 0;
        const targetZ = playerPos ? Math.min(7.8, playerPos.z) : 5.5;
        const dx = targetX - this._dadGroup.position.x;
        const dz = targetZ - this._dadGroup.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.8) {
          const speed = gameState?.hasActivePact?.('dad_fury') ? 3.5 : 2.6;
          this._dadGroup.position.x += (dx / dist) * speed * dt;
          this._dadGroup.position.z += (dz / dist) * speed * dt;
          this._dadGroup.rotation.y = Math.atan2(dx, dz);
        }
        if (this._dadArm) {
          this._dadArm.rotation.z = -0.35 + Math.sin(this._time * 14) * 0.45;
        }
        if (this._dadLegs.length === 2) {
          const stride = Math.sin(this._time * 10) * 0.45;
          this._dadLegs[0].rotation.x = stride;
          this._dadLegs[1].rotation.x = -stride;
        }
      }
    }

    for (const ch of this._chandeliers) {
      ch.rotation.y += dt * 0.12;
    }

    if (this._goldStatuePivot && this._goldStatueGroup?.visible) {
      // Si gira verso chi si avvicina e lo saluta; se non c'è nessuno vicino ruota piano.
      const sp = this._goldStatueGroup.position;
      const near = playerPos && Math.hypot(playerPos.x - sp.x, playerPos.z - sp.z) < 9;
      if (near) {
        const target = Math.atan2(playerPos.x - sp.x, playerPos.z - sp.z);
        let diff = target - this._goldStatuePivot.rotation.y;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        this._goldStatuePivot.rotation.y += diff * Math.min(1, dt * 3);
      } else {
        this._goldStatuePivot.rotation.y += dt * 0.45;
      }
      if (this._goldStatueWave) {
        this._goldStatueWave.rotation.z = near ? 0.55 + Math.sin(this._time * 6) * 0.3 : 0.5;
      }
    }

    if (this._jeepNeonMat && this._jeepTuningMeshes.get('neon_under')?.visible) {
      const hue = (this._time * 0.22) % 1;
      this._jeepNeonMat.color.setHSL(hue, 0.95, 0.6);
      this._jeepNeonMat.emissive.setHSL(hue, 0.95, 0.5);
    }

    if (this._jeepTangaPivot && this._jeepTangaPivot.visible) {
      this._jeepTangaPivot.rotation.z = Math.sin(this._time * 2.8) * 0.22;
      this._jeepTangaPivot.rotation.x = Math.cos(this._time * 2.1) * 0.1;
    }

    // Fari LED Jeep Avenger che lampeggiano dolcemente
    if (this._jeepHeadlightMat && this._jeepGroup?.visible) {
      this._jeepHeadlightMat.emissiveIntensity = 1.2 + Math.sin(this._time * 3.5) * 0.65;
    }

    this._kitchenPrestige?.update(dt);
    this.particles?.update(dt);
    this._updateDayLighting(gameState, dt);
    this._updateSurpriseParty(dt, gameState, playerPos);
    this._updateSlotJackpotBoard(dt, gameState);
    this._royal?.update(dt, playerPos);
    this._lastGameState = gameState;
    this._inMaffucci = this.isInMaffucci(playerPos) || Boolean(this._drive) || Boolean(this._launch);
    this._onMoon = this.isOnMoon(playerPos) && !this._launch;
    if (this._onMoon) this._ensureMoon();
    if (this._moonZone) {
      this._moonZone.group.visible = this._onMoon;
      if (this._onMoon) this._moonZone.update(dt, playerPos);
    }
    if (this._inMaffucci) this._ensureMaffucci();
    // v5.90.0: a casa Maffucci e strada (metà degli oggetti della scena) restano nascosti, così il
    // renderer non li attraversa a ogni fotogramma. Le loro luci sono copie in radice: niente ricompilazioni.
    if (this._maffucci?.group) this._maffucci.group.visible = this._inMaffucci;
    if (this._route?.group) this._route.group.visible = this._inMaffucci;
    if (this._inMaffucci) this._maffucci?.update(dt, gameState, playerPos);
    this._syncLightProxies();
    this._syncLightPool(dt, this._drive?.model?.position || playerPos);
  }

  _updateDayLighting(gameState, dt = 0.016) {
    const mins = Number.isFinite(gameState?.currentMinutes) ? gameState.currentMinutes : 12 * 60 + 30;
    let targetHemi = 0.95;
    let targetDir = 0.95;
    let targetWarm = 32;

    if (mins < 16 * 60) {
      // Mezzogiorno / Pranzo: luce chiara e calda
      this._targetBgColor.setHex(0x24162c);
      this._targetDirColor.setHex(0xfff7e6);
      this._targetSkyColor.setHex(0x52b6ff);
      targetHemi = 1.05;
      targetDir = 1.05;
      targetWarm = 28;
    } else if (mins < 20 * 60) {
      // Pomeriggio / Tramonto: toni dorati-arancio
      this._targetBgColor.setHex(0x281224);
      this._targetDirColor.setHex(0xffb570);
      this._targetSkyColor.setHex(0xff7d47);
      targetHemi = 0.88;
      targetDir = 0.85;
      targetWarm = 36;
    } else {
      // Sera & Notte fonda (20:00 -> 23:00 / 02:00 weekend)
      this._targetBgColor.setHex(0x110818);
      this._targetDirColor.setHex(0x9cb4ff);
      this._targetSkyColor.setHex(0x161b40);
      targetHemi = 0.68;
      targetDir = 0.55;
      targetWarm = 46;
    }

    // Al Maffucci si è all'aperto: cielo, più luce e meno nebbia.
    if (this._inMaffucci) {
      this._targetBgColor.copy(this._targetSkyColor);
      targetHemi = Math.max(targetHemi, 1.25);
      targetDir = Math.max(targetDir, 1.1);
    }
    // 🌕 Sulla Luna: cielo nero, niente nebbia, luce bianca e forte (v6.8.0)
    if (this._onMoon) {
      this._targetBgColor.setHex(0x000000);
      this._targetDirColor.setHex(0xffffff);
      targetHemi = 0.85;
      targetDir = 1.35;
    }
    // Festa a sorpresa: casa al buio finché non entri in Cucina.
    if (gameState?.getSurprisePartyStage?.() === 'dark') {
      this._targetBgColor.setHex(0x030206);
      targetHemi = 0.04;
      targetDir = 0.02;
      targetWarm = 0.4;
    }
    const lerpRate = Math.min(1, dt * 2.5);
    if (this.scene.background && this.scene.background.isColor) {
      this.scene.background.lerp(this._targetBgColor, lerpRate);
    }
    if (this.scene.fog && this.scene.fog.color) {
      this.scene.fog.color.lerp(this._targetBgColor, lerpRate);
      if (this.scene.fog.isFogExp2) {
        if (this._baseFogDensity == null) this._baseFogDensity = this.scene.fog.density;
        const targetDensity = this._onMoon ? 0.0012 : this._inMaffucci ? 0.0045 : this._baseFogDensity;
        this.scene.fog.density += (targetDensity - this.scene.fog.density) * Math.min(1, dt * 4);
      }
    }
    if (this._hemiLight) {
      this._hemiLight.intensity += (targetHemi - this._hemiLight.intensity) * lerpRate;
    }
    if (this._dirLight) {
      this._dirLight.color.lerp(this._targetDirColor, lerpRate);
      this._dirLight.intensity += (targetDir - this._dirLight.intensity) * lerpRate;
    }
    for (const light of this._warmLights) {
      light.intensity += (targetWarm - light.intensity) * lerpRate;
    }
    this._bedroom?.setWindowSkyColor(this._targetSkyColor);
  }

  dispose() {
    this.particles?.dispose();
    for (const entity of this.entities) {
      if (typeof entity.dispose === 'function') {
        entity.dispose();
      }
    }
    this.entities.length = 0;
    this.interactableMeshes.length = 0;
    this.colliders.length = 0;
    this._chandeliers.length = 0;

    disposeObject3D(this.root);
    this.scene.remove(this.root);
  }
}
