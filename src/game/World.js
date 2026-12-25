import * as THREE from 'three';
import { disposeObject3D } from '../core/Engine.js';
import { SlotMachine } from './entities/SlotMachine.js';
import { BettingStation } from './entities/BettingStation.js';
import { BeroBedroom } from './entities/BeroBedroom.js';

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
  ctx.fillText('★ CUCINA / CASINÒ BERÒ ★', canvas.width / 2, 104);

  ctx.fillStyle = '#ff7b93';
  ctx.font = '700 36px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('SCOMMESSE SUL MENÙ DELLA FRIGGITORA', canvas.width / 2, 192);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class World {
  /**
   * @param {THREE.Scene} scene
   * @param {{ onOpenStation?: (stationType: string) => void, onOpenPc?: () => void, onSleep?: () => void }} [callbacks]
   */
  constructor(scene, callbacks = {}) {
    this.scene = scene;
    this.callbacks = callbacks;
    this.root = new THREE.Group();

    // Cucina/Casinò: x in [-11.5, 11.5], z in [-9.5, 6.5]
    // Camera di Berò: x in [-5.5, 5.5], z in [6.5, 14.5]
    this.roomHalfWidth = 11.5;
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
    this._jeepDisplay = null;
    this._bedroom = null;
  }

  init(gameState) {
    this._setupLights();
    this._buildKitchenCasinoRoom();
    this._buildBedroom();
    this._buildPillarsAndDecor();
    this._buildChandeliers();
    this._buildTrophyPedestal();
    this._buildJeepShowroom();
    this._spawnGameStations();
    this.syncUnlocks(gameState);

    this.scene.add(this.root);
  }

  _setupLights() {
    const hemi = new THREE.HemisphereLight(0xffebd6, 0x26122c, 0.9);
    this.root.add(hemi);

    const dirLight = new THREE.DirectionalLight(0xfff1d6, 0.9);
    dirLight.position.set(5, 11, 6);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 36;
    dirLight.shadow.camera.left = -14;
    dirLight.shadow.camera.right = 14;
    dirLight.shadow.camera.top = 15;
    dirLight.shadow.camera.bottom = -15;
    dirLight.shadow.bias = -0.0005;
    this.root.add(dirLight);

    const warmLightNorth = new THREE.PointLight(0xffca7a, 36, 20, 1.5);
    warmLightNorth.position.set(0, 4.8, -3.5);
    this.root.add(warmLightNorth);

    const warmLightSouth = new THREE.PointLight(0xffca7a, 30, 19, 1.5);
    warmLightSouth.position.set(0, 4.8, 2.5);
    this.root.add(warmLightSouth);

    const slotAccentWest = new THREE.PointLight(0xff4d88, 14, 11, 1.6);
    slotAccentWest.position.set(-8.2, 3.2, -0.5);
    this.root.add(slotAccentWest);

    const shopAccentEast = new THREE.PointLight(0x9b51e0, 16, 11, 1.6);
    shopAccentEast.position.set(6.5, 3.2, 2.8);
    this.root.add(shopAccentEast);
  }

  _buildKitchenCasinoRoom() {
    const width = this.roomHalfWidth * 2;
    const depth = this.dividerZ - this.kitchenNorthZ; // 16m
    const centerZ = (this.kitchenNorthZ + this.dividerZ) / 2; // -1.5
    const height = this.roomHeight;

    const carpetTex = createCarpetTexture();
    const floorMat = new THREE.MeshStandardMaterial({
      map: carpetTex,
      roughness: 0.92,
      metalness: 0.02,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, centerZ);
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

    const ceilingMat = new THREE.MeshStandardMaterial({
      color: 0x1a1024,
      roughness: 0.85,
    });
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), ceilingMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, height, centerZ);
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

    // Parete Nord, Ovest, Est della Cucina/Casinò
    const solidWalls = [
      { w: width, h: height, x: 0, z: this.kitchenNorthZ, ry: 0 },
      { w: depth, h: height, x: -this.roomHalfWidth, z: centerZ, ry: Math.PI / 2 },
      { w: depth, h: height, x: this.roomHalfWidth, z: centerZ, ry: -Math.PI / 2 },
    ];
    for (const spec of solidWalls) {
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

    // Parete divisoria Sud (z = 6.5) con apertura porta centrale (x da -1.6 a +1.6)
    const sideSegmentW = this.roomHalfWidth - 1.6; // 9.9m per lato
    const dividerMat = new THREE.MeshStandardMaterial({
      color: 0x261733,
      roughness: 0.78,
      flatShading: true,
    });

    for (const side of [-1, 1]) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(sideSegmentW, height, 0.28), dividerMat);
      seg.position.set(side * (1.6 + sideSegmentW / 2), height / 2, this.dividerZ);
      seg.receiveShadow = true;
      this.root.add(seg);
    }
    // Architrave sopra la porta
    const topDoorWall = new THREE.Mesh(new THREE.BoxGeometry(3.4, height - 3.4, 0.28), dividerMat);
    topDoorWall.position.set(0, 3.4 + (height - 3.4) / 2, this.dividerZ);
    this.root.add(topDoorWall);

    // Collider dei muri divisori + pareti laterali esterne della camera (per bloccare x fuori [-5.5, 5.5] quando z > 6.5)
    this.colliders.push(
      { minX: -11.5, maxX: -1.65, minZ: this.dividerZ - 0.2, maxZ: this.dividerZ + 0.2 },
      { minX: 1.65, maxX: 11.5, minZ: this.dividerZ - 0.2, maxZ: this.dividerZ + 0.2 },
      { minX: -11.5, maxX: -5.45, minZ: this.dividerZ, maxZ: this.bedroomSouthZ },
      { minX: 5.45, maxX: 11.5, minZ: this.dividerZ, maxZ: this.bedroomSouthZ }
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
    });
    this._bedroom.init();
    this.root.add(this._bedroom.group);
    this.entities.push(this._bedroom);
    this.interactableMeshes.push(...this._bedroom.interactableMeshes);
    this.colliders.push(...this._bedroom.colliders);
  }

  _buildPillarsAndDecor() {
    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0x3b1e42,
      roughness: 0.6,
      flatShading: true,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf0be4a,
      roughness: 0.32,
      metalness: 0.72,
      flatShading: true,
    });

    const pillarPositions = [
      [-10.6, -8.6],
      [10.6, -8.6],
      [-10.6, 5.6],
      [10.6, 5.6],
      [-10.6, -1.5],
      [10.6, -1.5],
    ];

    for (const [px, pz] of pillarPositions) {
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.48, this.roomHeight, 8),
        pillarMat
      );
      col.position.set(px, this.roomHeight / 2, pz);
      col.castShadow = true;
      col.receiveShadow = true;
      this.root.add(col);

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.46, 0.36, 8), goldMat);
      cap.position.set(px, this.roomHeight - 0.18, pz);
      this.root.add(cap);

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.62, 0.34, 8), goldMat);
      base.position.set(px, 0.17, pz);
      this.root.add(base);

      this.colliders.push({
        minX: px - 0.62,
        maxX: px + 0.62,
        minZ: pz - 0.62,
        maxZ: pz + 0.62,
      });
    }
  }

  _buildChandeliers() {
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf4c44e,
      roughness: 0.25,
      metalness: 0.85,
      flatShading: true,
    });
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xfff5d6,
      emissive: 0xffd07a,
      emissiveIntensity: 1.4,
      flatShading: true,
    });

    for (const z of [-3.6, 2.4]) {
      const ch = new THREE.Group();
      ch.position.set(0, this.roomHeight - 1.15, z);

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
    const marbleMat = new THREE.MeshStandardMaterial({
      color: 0x291738,
      roughness: 0.35,
      metalness: 0.25,
      flatShading: true,
    });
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
    base.receiveShadow = true;
    pedestal.add(base);

    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.08, 8), goldMat);
    ring.position.y = 0.94;
    pedestal.add(ring);

    this._trophyPivot = new THREE.Group();
    this._trophyPivot.position.y = 1.38;
    pedestal.add(this._trophyPivot);

    const ciabatta = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.12, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, flatShading: true })
    );
    ciabatta.position.set(-0.34, 0, 0.22);
    this._trophyPivot.add(ciabatta);
    this._trophyMeshes.set('ciabatte', ciabatta);

    const consoleMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.12, 0.28),
      new THREE.MeshStandardMaterial({ color: 0xe63946, flatShading: true })
    );
    consoleMesh.position.set(0.34, 0, 0.22);
    this._trophyPivot.add(consoleMesh);
    this._trophyMeshes.set('sedia-oro', consoleMesh);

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
    this.colliders.push({
      minX: -0.78,
      maxX: 0.78,
      minZ: 1.1 - 0.78,
      maxZ: 1.1 + 0.78,
    });
  }

  _buildJeepShowroom() {
    // Jeep Avenger Gialla Low-Poly con tetto nero in esposizione VIP sul lato Est!
    const showroom = new THREE.Group();
    showroom.position.set(8.6, 0, -2.0);

    const yellowMat = new THREE.MeshStandardMaterial({
      color: 0xf4c430,
      roughness: 0.28,
      metalness: 0.45,
      flatShading: true,
    });
    const blackMat = new THREE.MeshStandardMaterial({
      color: 0x16161d,
      roughness: 0.45,
      metalness: 0.35,
      flatShading: true,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x22384c,
      roughness: 0.15,
      metalness: 0.7,
    });
    const headlightMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfff3c4,
      emissiveIntensity: 1.6,
    });

    // Pedana circolare VIP
    const platform = new THREE.Mesh(
      new THREE.CylinderGeometry(2.1, 2.25, 0.18, 12),
      new THREE.MeshStandardMaterial({ color: 0x231530, roughness: 0.4, flatShading: true })
    );
    platform.position.y = 0.09;
    platform.receiveShadow = true;
    showroom.add(platform);

    const jeep = new THREE.Group();
    jeep.position.y = 0.18;

    // Scocca inferiore gialla Avenger
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.62, 3.1), yellowMat);
    body.position.y = 0.56;
    body.castShadow = true;
    jeep.add(body);

    // Abitacolo + Tetto bicolore nero
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.52, 1.65), glassMat);
    cabin.position.set(0, 1.08, -0.15);
    cabin.castShadow = true;
    jeep.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.09, 1.7), blackMat);
    roof.position.set(0, 1.36, -0.15);
    jeep.add(roof);

    // Griglia frontale iconica Jeep (7 feritoie stilizzate) + fari LED
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.24, 0.08), blackMat);
    grille.position.set(0, 0.64, 1.56);
    jeep.add(grille);

    for (const hx of [-0.56, 0.56]) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.08), headlightMat);
      lamp.position.set(hx, 0.66, 1.56);
      jeep.add(lamp);
    }

    // 4 Ruote SUV con passaruota neri
    const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 10);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelPositions = [
      [-0.8, 0.32, 0.96],
      [0.8, 0.32, 0.96],
      [-0.8, 0.32, -0.96],
      [0.8, 0.32, -0.96],
    ];
    for (const [wx, wy, wz] of wheelPositions) {
      const wheel = new THREE.Mesh(wheelGeo, blackMat);
      wheel.position.set(wx, wy, wz);
      wheel.castShadow = true;
      jeep.add(wheel);
    }

    showroom.add(jeep);
    showroom.visible = false;
    this._jeepDisplay = showroom;
    this.root.add(showroom);

    this.colliders.push({
      minX: 8.6 - 2.2,
      maxX: 8.6 + 2.2,
      minZ: -2.0 - 2.2,
      maxZ: -2.0 + 2.2,
    });
  }

  syncUnlocks(gameState) {
    if (!gameState) return;
    for (const [id, mesh] of this._trophyMeshes.entries()) {
      mesh.visible = gameState.hasTrophy(id);
    }
    if (this._jeepDisplay) {
      this._jeepDisplay.visible = Boolean(gameState.jeep?.owned);
    }
    this._bedroom?.syncConsoles(gameState);
  }

  syncTrophies(gameState) {
    this.syncUnlocks(gameState);
  }

  _spawnGameStations() {
    const openStation = (stationType) => {
      this.callbacks.onOpenStation?.(stationType);
    };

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
        subtitle: 'POWER-UP & PREMI',
        accentColor: 0x9b51e0,
        position: new THREE.Vector3(5.8, 0, 2.5),
        rotationY: -0.9,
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

    const slotConfigs = [
      {
        id: 'slot-friggitora',
        name: 'Slot Friggitora',
        betAmount: 10,
        accentColor: 0xe84365,
        position: new THREE.Vector3(-9.2, 0, -1.8),
        rotationY: Math.PI / 2,
      },
      {
        id: 'slot-divano-vip',
        name: 'Slot Divano VIP',
        betAmount: 25,
        accentColor: 0xd99b26,
        position: new THREE.Vector3(-9.2, 0, 1.6),
        rotationY: Math.PI / 2,
      },
    ];

    for (const cfg of slotConfigs) {
      const slot = new SlotMachine(cfg);
      slot.init();
      this.root.add(slot.group);
      this.entities.push(slot);
      this.interactableMeshes.push(...slot.interactableMeshes);
      this.colliders.push(slot.getColliderBounds());
    }
  }

  resolveCollisions(x, z, radius) {
    let nextX = Math.max(
      -this.roomHalfWidth + radius + 0.15,
      Math.min(this.roomHalfWidth - radius - 0.15, x)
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

  update(dt, gameState) {
    for (const entity of this.entities) {
      if (typeof entity.update === 'function') {
        entity.update(dt, gameState);
      }
    }

    for (const ch of this._chandeliers) {
      ch.rotation.y += dt * 0.12;
    }

    if (this._trophyPivot) {
      this._trophyPivot.rotation.y += dt * 0.7;
    }

    if (this._jeepDisplay && this._jeepDisplay.visible) {
      this._jeepDisplay.rotation.y += dt * 0.35;
    }
  }

  dispose() {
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
