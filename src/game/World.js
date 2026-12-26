import * as THREE from 'three';
import { disposeObject3D } from '../core/Engine.js';
import { SlotMachine } from './entities/SlotMachine.js';
import { BettingStation } from './entities/BettingStation.js';
import { BeroBedroom } from './entities/BeroBedroom.js';
import { KitchenExtras } from './entities/KitchenCharacters.js';
import { ParticleSystem } from './ParticleSystem.js';
import { getJeepPremiumPaintById } from './MoneySinkCatalog.js';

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
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#180920';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#f5c249';
  ctx.lineWidth = 14;
  ctx.strokeRect(14, 14, canvas.width - 28, canvas.height - 28);

  ctx.fillStyle = '#ffe082';
  ctx.font = 'bold 92px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★ CASINÒ BERÒ ★', canvas.width / 2, 104);

  ctx.fillStyle = '#ff7b93';
  ctx.font = '700 36px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('SCOMMESSE SUL MENÙ DELLA FRIGGITORA', canvas.width / 2, 192);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createSignTexture(title, subtitle, accentHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 176;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#131622';
  ctx.fillRect(0, 0, 768, 176);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 752, 160);

  ctx.fillStyle = '#ffe082';
  ctx.font = 'bold 48px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 384, 68);

  ctx.fillStyle = '#e5def0';
  ctx.font = '600 28px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(subtitle, 384, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class World {
  /**
   * @param {THREE.Scene} scene
   * @param {object} [callbacks]
   */
  constructor(scene, callbacks = {}) {
    this.scene = scene;
    this.callbacks = callbacks;
    this.root = new THREE.Group();

    // Cucina/Casinò ampliata (con Ala Ovest Sala Giochi del Bar!): x in [-18.0, 11.5], z in [-9.5, 6.5]
    // Camera di Berò: x in [-5.5, 5.5], z in [6.5, 14.5]
    // Garage Jeep Avenger (Est): x in [11.5, 19.2], z in [-5.8, 1.2]
    this.westX = -18.0;
    this.eastKitchenX = 11.5;
    this.garageEastX = 19.2;
    this.kitchenNorthZ = -9.5;
    this.dividerZ = 6.5;
    this.bedroomSouthZ = 14.5;
    this.roomHeight = 6.2;

    this.colliders = [];
    this.entities = [];
    this.interactableMeshes = [];
    this._chandeliers = [];
    this._trophyMeshes = new Map();
    this._trophyPivot = null;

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
    this._buildChandeliers();
    this._buildTrophyPedestal();
    this._buildGoldStatue();
    this._buildDadNpc();
    this._buildKitchenExtras();
    this._spawnGameStations();

    this.particles = new ParticleSystem(this.scene);
    this.particles.init(this._extras.steamPosition);

    this.syncUnlocks(gameState);
    this.scene.add(this.root);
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
    this._dirLight.shadow.camera.left = -22;
    this._dirLight.shadow.camera.right = 20;
    this._dirLight.shadow.camera.top = 15;
    this._dirLight.shadow.camera.bottom = -15;
    this._dirLight.shadow.bias = -0.0005;
    this.root.add(this._dirLight);

    const warmLightNorth = new THREE.PointLight(0xffca7a, 36, 20, 1.5);
    warmLightNorth.position.set(0, 4.8, -3.5);
    this.root.add(warmLightNorth);

    const warmLightSouth = new THREE.PointLight(0xffca7a, 30, 19, 1.5);
    warmLightSouth.position.set(0, 4.8, 2.5);
    this.root.add(warmLightSouth);
    this._warmLights.push(warmLightNorth, warmLightSouth);

    const slotAccentWest = new THREE.PointLight(0xff4d88, 22, 16, 1.5);
    slotAccentWest.position.set(-14.2, 4.4, -1.5);
    this.root.add(slotAccentWest);
    this._warmLights.push(slotAccentWest);

    const garageLight = new THREE.PointLight(0xfff4d4, 28, 14, 1.4);
    garageLight.position.set(15.4, 3.8, -2.3);
    this.root.add(garageLight);
  }

  _buildKitchenCasinoRoom() {
    const width = this.eastKitchenX - this.westX; // 29.5m
    const centerX = (this.westX + this.eastKitchenX) / 2; // -3.25
    const depth = this.dividerZ - this.kitchenNorthZ; // 16m
    const centerZ = (this.kitchenNorthZ + this.dividerZ) / 2; // -1.5
    const height = this.roomHeight;

    const carpetTex = createCarpetTexture();
    carpetTex.repeat.set(9, 5);
    const floorMat = new THREE.MeshStandardMaterial({
      map: carpetTex,
      roughness: 0.92,
      metalness: 0.02,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(centerX, 0, centerZ);
    floor.receiveShadow = true;
    this.root.add(floor);

    const runnerMat = new THREE.MeshStandardMaterial({
      color: 0x8f1833,
      roughness: 0.85,
      flatShading: true,
    });
    const runner = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.02, depth), runnerMat);
    runner.position.set(0, 0.01, centerZ);
    runner.receiveShadow = true;
    this.root.add(runner);

    // Passatoia rossa verso la nuova Sala Giochi del Bar (Ala Ovest)
    const westRunner = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.02, 2.2), runnerMat);
    westRunner.position.set(-8.5, 0.01, -1.5);
    westRunner.receiveShadow = true;
    this.root.add(westRunner);

    const ceilingMat = new THREE.MeshStandardMaterial({
      color: 0x1a1024,
      roughness: 0.85,
    });
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), ceilingMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(centerX, height, centerZ);
    this.root.add(ceiling);

    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x2a1530,
      roughness: 0.78,
      flatShading: true,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xd9a841,
      roughness: 0.35,
      metalness: 0.65,
      flatShading: true,
    });

    // Parete Nord e Ovest solide
    for (const spec of [
      { w: width, h: height, x: centerX, z: this.kitchenNorthZ, ry: 0 },
      { w: depth, h: height, x: this.westX, z: centerZ, ry: Math.PI / 2 },
    ]) {
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(spec.w, spec.h), wallMat);
      wall.position.set(spec.x, height / 2, spec.z);
      wall.rotation.y = spec.ry;
      wall.receiveShadow = true;
      this.root.add(wall);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(spec.w, 0.14, 0.14), trimMat);
      trim.position.set(spec.x, 1.2, spec.z);
      trim.rotation.y = spec.ry;
      this.root.add(trim);
    }

    // Insegna luminosa sulla nuova Ala Ovest (Sala Giochi del Bar)
    const barSignTex = createSignTexture('🕹️ SALA GIOCHI DEL BAR', 'SLOT · MINES · PLINKO · BRISCOLA · CORSE · DADI', '#38e8ff');
    const barSign = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 1.35, 7.6),
      new THREE.MeshStandardMaterial({
        map: barSignTex,
        emissive: 0xffffff,
        emissiveMap: barSignTex,
        emissiveIntensity: 0.58,
      })
    );
    barSign.position.set(this.westX + 0.14, 4.3, -1.5);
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

    // Cartello luminoso verso il Garage Jeep Avenger
    const garageSignTex = createSignTexture('🚙 GARAGE JEEP AVENGER →', 'ESPOSIZIONE & TUNING', '#f4c430');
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

    // Parete divisoria Sud (z = 6.5) con apertura porta Camera di Berò (x da -1.6 a +1.6)
    const westSegmentW = Math.abs(this.westX) - 1.6;
    const eastSegmentW = this.eastKitchenX - 1.6;
    const dividerMat = new THREE.MeshStandardMaterial({ color: 0x261733, roughness: 0.78, flatShading: true });
    const westDiv = new THREE.Mesh(new THREE.BoxGeometry(westSegmentW, height, 0.28), dividerMat);
    westDiv.position.set(-1.6 - westSegmentW / 2, height / 2, this.dividerZ);
    this.root.add(westDiv);
    const eastDiv = new THREE.Mesh(new THREE.BoxGeometry(eastSegmentW, height, 0.28), dividerMat);
    eastDiv.position.set(1.6 + eastSegmentW / 2, height / 2, this.dividerZ);
    this.root.add(eastDiv);
    const topDoorWall = new THREE.Mesh(new THREE.BoxGeometry(3.4, height - 3.4, 0.28), dividerMat);
    topDoorWall.position.set(0, 3.4 + (height - 3.4) / 2, this.dividerZ);
    this.root.add(topDoorWall);

    // Collider dei muri perimetrali e divisori tra le 3 stanze
    this.colliders.push(
      // Divisorio Camera <-> Cucina
      { minX: this.westX, maxX: -1.65, minZ: this.dividerZ - 0.2, maxZ: this.dividerZ + 0.2 },
      { minX: 1.65, maxX: 19.5, minZ: this.dividerZ - 0.2, maxZ: this.dividerZ + 0.2 },
      // Muri laterali Camera (z > 6.5)
      { minX: this.westX, maxX: -5.45, minZ: this.dividerZ, maxZ: this.bedroomSouthZ },
      { minX: 5.45, maxX: 19.5, minZ: this.dividerZ, maxZ: this.bedroomSouthZ },
      // Parete Est Cucina <-> Garage (apertura z in [-4.4, -0.4])
      { minX: this.eastKitchenX - 0.2, maxX: this.eastKitchenX + 0.2, minZ: this.kitchenNorthZ, maxZ: -4.4 },
      { minX: this.eastKitchenX - 0.2, maxX: this.eastKitchenX + 0.2, minZ: -0.4, maxZ: this.dividerZ },
      // Muri Nord e Sud del Garage (x > 11.5)
      { minX: this.eastKitchenX, maxX: this.garageEastX, minZ: this.kitchenNorthZ, maxZ: -5.8 },
      { minX: this.eastKitchenX, maxX: this.garageEastX, minZ: 1.2, maxZ: this.dividerZ }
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
    banner.position.set(0, 4.35, this.kitchenNorthZ + 0.12);
    this.root.add(banner);
  }

  _buildBedroom() {
    this._bedroom = new BeroBedroom({
      onOpenPc: () => this.callbacks.onOpenPc?.(),
      onSleep: () => this.callbacks.onSleep?.(),
      onWatchTv: () => this.callbacks.onWatchTv?.(),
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

    const southWall = new THREE.Mesh(new THREE.PlaneGeometry(gW, gH), wallMat);
    southWall.position.set(gCenterX, gH / 2, 1.2);
    southWall.rotation.y = Math.PI;
    this.root.add(southWall);

    // Strisce gialle parcheggio VIP
    for (const lz of [-4.2, -0.4]) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.02, 0.12), lineMat);
      stripe.position.set(15.8, 0.015, lz);
      this.root.add(stripe);
    }

    // === JEEP AVENGER 3D PERSONALIZZABILE ===
    this._jeepBodyMat = new THREE.MeshStandardMaterial({
      color: 0xf4c430,
      roughness: 0.28,
      metalness: 0.45,
      flatShading: true,
    });
    this._jeepRoofMat = new THREE.MeshStandardMaterial({
      color: 0x16161d,
      roughness: 0.45,
      metalness: 0.35,
      flatShading: true,
    });
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x16161d, roughness: 0.5, flatShading: true });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x22384c, roughness: 0.15, metalness: 0.7 });
    this._jeepHeadlightMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfff3c4,
      emissiveIntensity: 1.6,
    });

    const jeep = new THREE.Group();
    jeep.position.set(16.0, 0, -2.3);
    jeep.rotation.y = -Math.PI / 2; // Fronte rivolto verso l'ingresso del garage (-X)

    const body = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.66, 3.3), this._jeepBodyMat);
    body.position.y = 0.6;
    body.castShadow = true;
    jeep.add(body);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.56, 1.75), glassMat);
    cabin.position.set(0, 1.14, -0.15);
    cabin.castShadow = true;
    jeep.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.1, 1.8), this._jeepRoofMat);
    roof.position.set(0, 1.44, -0.15);
    jeep.add(roof);

    // Specchietti laterali (lato guidatore = +X, lato passeggero = -X)
    for (const mx of [-0.88, 0.88]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.06), blackMat);
      arm.position.set(mx * 0.92, 0.94, 0.56);
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.14), this._jeepBodyMat);
      housing.position.set(mx, 0.96, 0.56);
      jeep.add(arm, housing);
    }

    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.26, 0.08), blackMat);
    grille.position.set(0, 0.68, 1.66);
    jeep.add(grille);

    for (const hx of [-0.58, 0.58]) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.15, 0.08), this._jeepHeadlightMat);
      lamp.position.set(hx, 0.7, 1.66);
      jeep.add(lamp);
    }

    const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.26, 10);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const [wx, wy, wz] of [
      [-0.86, 0.35, 1.02],
      [0.86, 0.35, 1.02],
      [-0.86, 0.35, -1.02],
      [0.86, 0.35, -1.02],
    ]) {
      const w = new THREE.Mesh(wheelGeo, blackMat);
      w.position.set(wx, wy, wz);
      w.castShadow = true;
      jeep.add(w);
    }

    // === TUNING 3D PREMIUM PER JEEP AVENGER ===
    const tuningGoldMat = new THREE.MeshStandardMaterial({
      color: 0xffd147,
      roughness: 0.2,
      metalness: 0.9,
      flatShading: true,
    });
    const carbonMat = new THREE.MeshStandardMaterial({
      color: 0x181a24,
      roughness: 0.3,
      metalness: 0.7,
      flatShading: true,
    });

    // 1. Cerchi in Lega Oro 20"
    const goldWheelsGroup = new THREE.Group();
    const rimGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.29, 8);
    rimGeo.rotateZ(Math.PI / 2);
    for (const [wx, wy, wz] of [
      [-0.86, 0.35, 1.02],
      [0.86, 0.35, 1.02],
      [-0.86, 0.35, -1.02],
      [0.86, 0.35, -1.02],
    ]) {
      const rim = new THREE.Mesh(rimGeo, tuningGoldMat);
      rim.position.set(wx, wy, wz);
      goldWheelsGroup.add(rim);
    }
    goldWheelsGroup.visible = false;
    jeep.add(goldWheelsGroup);
    this._jeepTuningMeshes.set('wheels_gold', goldWheelsGroup);

    // 2. Spoiler Carbonio Sport
    const spoilerGroup = new THREE.Group();
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.06, 0.28), carbonMat);
    wing.position.set(0, 1.15, -1.52);
    wing.rotation.x = 0.16;
    for (const sx of [-0.52, 0.52]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.26, 0.14), carbonMat);
      strut.position.set(sx, 1.02, -1.48);
      spoilerGroup.add(strut);
    }
    spoilerGroup.add(wing);
    spoilerGroup.visible = false;
    jeep.add(spoilerGroup);
    this._jeepTuningMeshes.set('spoiler', spoilerGroup);

    // 3. Neon Sottoscocca RGB
    const neonGroup = new THREE.Group();
    this._jeepNeonMat = new THREE.MeshStandardMaterial({
      color: 0x38f2ff,
      emissive: 0x00d4ff,
      emissiveIntensity: 2.0,
    });
    for (const nx of [-0.78, 0.78]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 2.7), this._jeepNeonMat);
      strip.position.set(nx, 0.22, 0);
      neonGroup.add(strip);
    }
    const frontStrip = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.05, 0.06), this._jeepNeonMat);
    frontStrip.position.set(0, 0.22, 1.5);
    const backStrip = frontStrip.clone();
    backStrip.position.z = -1.5;
    neonGroup.add(frontStrip, backStrip);
    neonGroup.visible = false;
    jeep.add(neonGroup);
    this._jeepTuningMeshes.set('neon_under', neonGroup);

    // 4. Impianto Audio da Raduno sul tetto
    const audioGroup = new THREE.Group();
    const rack = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.08, 0.42), carbonMat);
    rack.position.set(0, 1.54, -0.42);
    audioGroup.add(rack);
    for (const ax of [-0.42, 0, 0.42]) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.28), carbonMat);
      box.position.set(ax, 1.72, -0.42);
      const speakerCone = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 10), tuningGoldMat);
      speakerCone.rotation.x = Math.PI / 2;
      speakerCone.position.set(ax, 1.72, -0.27);
      audioGroup.add(box, speakerCone);
    }
    audioGroup.visible = false;
    jeep.add(audioGroup);
    this._jeepTuningMeshes.set('audio_rally', audioGroup);

    // 5. Mutande allo Specchietto (tanga da donna appeso allo specchietto lato guidatore +X)
    const tangaGroup = new THREE.Group();
    tangaGroup.position.set(0.92, 0.9, 0.56);
    const tangaMat = new THREE.MeshStandardMaterial({
      color: 0xff2e7a,
      emissive: 0x6b0b32,
      emissiveIntensity: 0.35,
      roughness: 0.55,
      side: THREE.DoubleSide,
      flatShading: true,
    });
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.012, 6, 12), tangaMat);
    strap.position.y = -0.08;
    strap.rotation.y = Math.PI / 2;
    const triangle = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.14, 3), tangaMat);
    triangle.position.y = -0.17;
    triangle.rotation.x = Math.PI;
    tangaGroup.add(strap, triangle);
    tangaGroup.visible = false;
    jeep.add(tangaGroup);
    this._jeepTangaPivot = tangaGroup;
    this._jeepTuningMeshes.set('mirror_tanga', tangaGroup);

    this._jeepGroup = jeep;
    this.root.add(jeep);

    // === MOTORINO LIBERTY 150S 3D (POSTO SCOOTER NEL GARAGE) ===
    const scooter = new THREE.Group();
    scooter.position.set(14.5, 0, -4.85);
    scooter.rotation.y = -Math.PI / 2 + 0.28;

    const scGreyMat = new THREE.MeshStandardMaterial({
      color: 0x454c59,
      roughness: 0.35,
      metalness: 0.55,
      flatShading: true,
    });
    const scRedMat = new THREE.MeshStandardMaterial({
      color: 0xe63946,
      roughness: 0.35,
      metalness: 0.4,
      flatShading: true,
    });
    const scRimMat = new THREE.MeshStandardMaterial({ color: 0xd0d6e0, metalness: 0.85, roughness: 0.25 });

    const scWheelGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.11, 10);
    scWheelGeo.rotateZ(Math.PI / 2);
    for (const wz of [-0.62, 0.62]) {
      const tire = new THREE.Mesh(scWheelGeo, blackMat);
      tire.position.set(0, 0.24, wz);
      tire.castShadow = true;
      const rim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 0.125, 8).rotateZ(Math.PI / 2),
        scRimMat
      );
      rim.position.set(0, 0.24, wz);
      scooter.add(tire, rim);
    }

    const scDeck = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.95), blackMat);
    scDeck.position.set(0, 0.34, -0.02);
    const scBody = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.86), scGreyMat);
    scBody.position.set(0, 0.56, -0.32);
    scBody.castShadow = true;
    const scSeat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.72), blackMat);
    scSeat.position.set(0, 0.77, -0.28);
    const scShield = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.64, 0.16), scGreyMat);
    scShield.position.set(0, 0.68, 0.5);
    scShield.rotation.x = -0.2;
    const scStripe = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.08, 0.72), scRedMat);
    scStripe.position.set(0, 0.58, -0.32);
    const scBar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.08), blackMat);
    scBar.position.set(0, 1.04, 0.44);
    const scLamp = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.08), this._jeepHeadlightMat);
    scLamp.position.set(0, 1.04, 0.5);
    scooter.add(scDeck, scBody, scSeat, scShield, scStripe, scBar, scLamp);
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
              : '[E] o [Click] Apri Concessionaria (27.000 € cash / 45.000 € a rate)',
      interact: () => this.callbacks.onOpenGarage?.(),
    };

    for (const m of [body, cabin, roof, this._jeepPlaceholder, mechBoard]) {
      m.userData.interactable = garageInteractable;
      this.interactableMeshes.push(m);
    }

    this.colliders.push({
      minX: 14.2,
      maxX: 17.8,
      minZ: -3.4,
      maxZ: -1.2,
    });
  }

  _buildKitchenExtras() {
    this._extras = new KitchenExtras({
      onOpenRoulette: () => this.callbacks.onOpenCasinoGame?.('roulette'),
      onOpenBlackjack: () => this.callbacks.onOpenCasinoGame?.('blackjack'),
      onOpenPoker: () => this.callbacks.onOpenPoker?.(),
      onOpenSocial: () => this.callbacks.onOpenSocial?.(),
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
      [-17.1, -8.6],
      [-9.0, -8.6],
      [10.6, -8.6],
      [-17.1, 5.6],
      [-9.0, 5.6],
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
      [-13.5, -1.5],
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

  _buildTrophyPedestal() {
    const marbleMat = new THREE.MeshStandardMaterial({ color: 0x291738, roughness: 0.35, metalness: 0.25, flatShading: true });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffcf4d,
      emissive: 0x6b4700,
      emissiveIntensity: 0.35,
      roughness: 0.2,
      metalness: 0.88,
      flatShading: true,
    });

    const pedestal = new THREE.Group();
    pedestal.position.set(0, 0, 1.1);

    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.76, 0.92, 8), marbleMat);
    base.position.y = 0.46;
    base.castShadow = true;
    pedestal.add(base);

    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.08, 8), goldMat);
    ring.position.y = 0.94;
    pedestal.add(ring);

    this._trophyPivot = new THREE.Group();
    this._trophyPivot.position.y = 1.38;
    pedestal.add(this._trophyPivot);

    const ciabatta = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.18), new THREE.MeshStandardMaterial({ color: 0x38bdf8, flatShading: true }));
    ciabatta.position.set(-0.34, 0, 0.22);
    this._trophyPivot.add(ciabatta);
    this._trophyMeshes.set('ciabatte', ciabatta);

    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.28), new THREE.MeshStandardMaterial({ color: 0xe63946, flatShading: true }));
    pillow.position.set(0.34, 0, 0.22);
    this._trophyPivot.add(pillow);
    this._trophyMeshes.set('sedia-oro', pillow);

    const padella = new THREE.Group();
    const panBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.07, 10), goldMat);
    const panHandle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.32), goldMat);
    panHandle.position.z = 0.26;
    padella.add(panBody, panHandle);
    padella.position.set(0, 0.14, -0.24);
    this._trophyPivot.add(padella);
    this._trophyMeshes.set('padella', padella);

    const diploma = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), goldMat);
    diploma.position.set(0, 0.48, 0);
    this._trophyPivot.add(diploma);
    this._trophyMeshes.set('diploma', diploma);

    this.root.add(pedestal);
    this.colliders.push({ minX: -0.78, maxX: 0.78, minZ: 1.1 - 0.78, maxZ: 1.1 + 0.78 });
  }

  _buildGoldStatue() {
    // Statua d'Oro del Berò (Endgame 55.000 €) al centro sotto l'insegna Nord (0, 0, -7.8)
    const group = new THREE.Group();
    group.position.set(0, 0, -7.8);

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

    const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.14), goldMat);
    leftArm.position.set(-0.38, 0.85, 0.12);
    leftArm.rotation.z = 0.45;
    pivot.add(leftArm);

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

  syncUnlocks(gameState) {
    if (!gameState) return;
    for (const [id, mesh] of this._trophyMeshes.entries()) {
      mesh.visible = gameState.hasTrophy(id);
    }
    const ownsJeep = Boolean(gameState.jeep?.owned);
    const atMechanic = gameState.isJeepAtMechanic();
    if (this._jeepGroup) {
      this._jeepGroup.visible = ownsJeep && !atMechanic;
      if (ownsJeep && !atMechanic && this._jeepBodyMat && gameState.jeep.colorHex) {
        this._jeepBodyMat.color.set(gameState.jeep.colorHex);
        const premium = gameState.jeep.paintId
          ? getJeepPremiumPaintById(gameState.jeep.paintId)
          : null;
        this._jeepBodyMat.metalness = premium ? premium.metalness : 0.45;
        this._jeepBodyMat.roughness = premium ? premium.roughness : 0.28;
      }
      if (ownsJeep && !atMechanic && this._jeepRoofMat && gameState.jeep.roofHex) {
        this._jeepRoofMat.color.set(gameState.jeep.roofHex);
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
    }
    if (this._goldStatueGroup) {
      this._goldStatueGroup.visible = gameState.hasEndgameUpgrade('gold_statue');
    }
    this._bedroom?.syncConsoles(gameState);
    this._extras?.syncState(gameState);
  }

  _spawnGameStations() {
    const openStation = (stationType) => this.callbacks.onOpenStation?.(stationType);

    const stations = [
      new BettingStation({
        stationType: 'pranzo',
        name: 'Pranzo',
        subtitle: 'SCOMMETTI 13:30',
        accentColor: 0xd9384a,
        position: new THREE.Vector3(-4.2, 0, -2.5),
        rotationY: 0.28,
        onOpen: openStation,
      }),
      new BettingStation({
        stationType: 'merenda',
        name: 'Merenda',
        subtitle: 'SPUNTINO 17:00',
        accentColor: 0xf4a236,
        position: new THREE.Vector3(0, 0, -4.8),
        rotationY: 0,
        onOpen: openStation,
      }),
      new BettingStation({
        stationType: 'cena',
        name: 'Cena',
        subtitle: 'SCOMMETTI 20:30',
        accentColor: 0x2a9d6f,
        position: new THREE.Vector3(4.2, 0, -2.5),
        rotationY: -0.28,
        onOpen: openStation,
      }),
      new BettingStation({
        stationType: 'shop',
        name: 'Negozio di Berò',
        subtitle: 'JEEP · CONSOLE · PREMI',
        accentColor: 0x9b51e0,
        position: new THREE.Vector3(8.5, 0, 3.0),
        rotationY: -0.95,
        onOpen: openStation,
      }),
      // === NUOVA ALA OVEST: SALA GIOCHI DEL BAR DELLA VERSILIA ===
      new BettingStation({
        stationType: 'bar_mines',
        name: 'Padella Bomba',
        subtitle: 'MINES · FINO A 20x!',
        accentColor: 0xef4444,
        position: new THREE.Vector3(-16.2, 0, -1.6),
        rotationY: Math.PI / 2,
        onOpen: openStation,
      }),
      new BettingStation({
        stationType: 'bar_plinko',
        name: 'Plinko Patate',
        subtitle: 'CASCATA FINO A 25x!',
        accentColor: 0xeab308,
        position: new THREE.Vector3(-16.2, 0, 2.6),
        rotationY: Math.PI / 2,
        onOpen: openStation,
      }),
      new BettingStation({
        stationType: 'bar_race',
        name: 'Corsa dei Mezzi',
        subtitle: 'JEEP · LIBERTY · MULETTO',
        accentColor: 0xf97316,
        position: new THREE.Vector3(-12.6, 0, -7.2),
        rotationY: 0,
        onOpen: openStation,
      }),
      new BettingStation({
        stationType: 'bar_briscola',
        name: 'Briscola del Bar',
        subtitle: '1v1 VS POLPO / MAMMA',
        accentColor: 0x22c55e,
        position: new THREE.Vector3(-12.4, 0, 4.0),
        rotationY: Math.PI,
        onOpen: openStation,
      }),
      new BettingStation({
        stationType: 'bar_dice',
        name: 'Dadi da Bancone',
        subtitle: 'SOTTO 7 · ESATTO 7 · DOPPIO',
        accentColor: 0x38bdf8,
        position: new THREE.Vector3(-11.4, 0, -1.6),
        rotationY: 0.35,
        onOpen: openStation,
      }),
    ];

    for (const station of stations) {
      station.init();
      this.root.add(station.group);
      this.entities.push(station);
      this.interactableMeshes.push(...station.interactableMeshes);
      this.colliders.push(station.getColliderBounds());
    }

    // Una sola Slot Machine (Slot Friggitora) nella Sala Giochi del Bar!
    const slot = new SlotMachine({
      id: 'slot-friggitora',
      name: 'Slot Friggitora',
      betAmount: 10,
      accentColor: 0xe84365,
      position: new THREE.Vector3(-16.4, 0, -5.6),
      rotationY: Math.PI / 2,
      onOpenSlot: (machine) => this.callbacks.onOpenSlot?.(machine),
    });
    slot.init();
    this.root.add(slot.group);
    this.entities.push(slot);
    this.interactableMeshes.push(...slot.interactableMeshes);
    this.colliders.push(slot.getColliderBounds());
  }

  resolveCollisions(x, z, radius) {
    let nextX = Math.max(
      this.westX + radius + 0.15,
      Math.min(this.garageEastX - radius - 0.15, x)
    );
    let nextZ = Math.max(
      this.kitchenNorthZ + radius + 0.15,
      Math.min(this.bedroomSouthZ - radius - 0.15, z)
    );

    for (const box of this.colliders) {
      const closestX = Math.max(box.minX, Math.min(nextX, box.maxX));
      const closestZ = Math.max(box.minZ, Math.min(nextZ, box.maxZ));
      const dx = nextX - closestX;
      const dz = nextZ - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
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
          const speed = 2.6;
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

    if (this._trophyPivot) {
      this._trophyPivot.rotation.y += dt * 0.7;
    }

    if (this._goldStatuePivot && this._goldStatueGroup?.visible) {
      this._goldStatuePivot.rotation.y += dt * 0.45;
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

    this.particles?.update(dt);
    this._updateDayLighting(gameState, dt);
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

    const lerpRate = Math.min(1, dt * 2.5);
    if (this.scene.background && this.scene.background.isColor) {
      this.scene.background.lerp(this._targetBgColor, lerpRate);
    }
    if (this.scene.fog && this.scene.fog.color) {
      this.scene.fog.color.lerp(this._targetBgColor, lerpRate);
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
    this._trophyMeshes.clear();

    disposeObject3D(this.root);
    this.scene.remove(this.root);
  }
}
