import * as THREE from 'three';
import { disposeObject3D } from '../core/Engine.js';
import { SlotMachine } from './entities/SlotMachine.js';
import { BettingStation } from './entities/BettingStation.js';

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
  texture.repeat.set(12, 10);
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
  ctx.font = 'bold 96px "Segoe UI", system-ui, sans-serif';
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

export class World {
  /**
   * @param {THREE.Scene} scene
   * @param {{ onOpenStation?: (stationType: string) => void }} [callbacks]
   */
  constructor(scene, callbacks = {}) {
    this.scene = scene;
    this.callbacks = callbacks;
    this.root = new THREE.Group();

    this.roomHalfWidth = 11.5;
    this.roomHalfDepth = 9.5;
    this.roomHeight = 6.2;

    this.colliders = [];
    this.entities = [];
    this.interactableMeshes = [];
    this._chandeliers = [];
    this._trophyMeshes = new Map();
    this._trophyPivot = null;
  }

  init(gameState) {
    this._setupLights();
    this._buildRoom();
    this._buildPillarsAndDecor();
    this._buildChandeliers();
    this._buildTrophyPedestal();
    this._spawnGameStations();
    this.syncTrophies(gameState);

    this.scene.add(this.root);
  }

  _setupLights() {
    const hemi = new THREE.HemisphereLight(0xffebd6, 0x26122c, 0.9);
    this.root.add(hemi);

    const dirLight = new THREE.DirectionalLight(0xfff1d6, 0.92);
    dirLight.position.set(5, 11, 6);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.set(1024, 1024);
    dirLight.shadow.camera.near = 1;
    dirLight.shadow.camera.far = 32;
    dirLight.shadow.camera.left = -13;
    dirLight.shadow.camera.right = 13;
    dirLight.shadow.camera.top = 13;
    dirLight.shadow.camera.bottom = -13;
    dirLight.shadow.bias = -0.0005;
    this.root.add(dirLight);

    const warmLightNorth = new THREE.PointLight(0xffca7a, 36, 20, 1.5);
    warmLightNorth.position.set(0, 4.8, -3.2);
    this.root.add(warmLightNorth);

    const warmLightSouth = new THREE.PointLight(0xffca7a, 30, 19, 1.5);
    warmLightSouth.position.set(0, 4.8, 3.6);
    this.root.add(warmLightSouth);

    const slotAccentWest = new THREE.PointLight(0xff4d88, 14, 11, 1.6);
    slotAccentWest.position.set(-8.2, 3.2, -0.5);
    this.root.add(slotAccentWest);

    const shopAccentEast = new THREE.PointLight(0x9b51e0, 16, 11, 1.6);
    shopAccentEast.position.set(6.5, 3.2, 3.0);
    this.root.add(shopAccentEast);
  }

  _buildRoom() {
    const width = this.roomHalfWidth * 2;
    const depth = this.roomHalfDepth * 2;
    const height = this.roomHeight;

    const carpetTex = createCarpetTexture();
    const floorMat = new THREE.MeshStandardMaterial({
      map: carpetTex,
      roughness: 0.92,
      metalness: 0.02,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.root.add(floor);

    const runnerMat = new THREE.MeshStandardMaterial({
      color: 0x8f1833,
      roughness: 0.85,
      flatShading: true,
    });
    const runner = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.02, depth - 2), runnerMat);
    runner.position.set(0, 0.01, 0);
    runner.receiveShadow = true;
    this.root.add(runner);

    const ceilingMat = new THREE.MeshStandardMaterial({
      color: 0x1a1024,
      roughness: 0.85,
    });
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), ceilingMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = height;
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

    const wallSpecs = [
      { w: width, h: height, x: 0, z: -this.roomHalfDepth, ry: 0 },
      { w: width, h: height, x: 0, z: this.roomHalfDepth, ry: Math.PI },
      { w: depth, h: height, x: -this.roomHalfWidth, z: 0, ry: Math.PI / 2 },
      { w: depth, h: height, x: this.roomHalfWidth, z: 0, ry: -Math.PI / 2 },
    ];

    for (const spec of wallSpecs) {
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

    const bannerTex = createCasinoBannerTexture();
    const bannerMat = new THREE.MeshStandardMaterial({
      map: bannerTex,
      emissive: 0xffffff,
      emissiveMap: bannerTex,
      emissiveIntensity: 0.55,
      roughness: 0.3,
    });
    const banner = new THREE.Mesh(new THREE.BoxGeometry(7.8, 1.9, 0.18), bannerMat);
    banner.position.set(0, 4.35, -this.roomHalfDepth + 0.12);
    this.root.add(banner);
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
      [-10.6, 8.6],
      [10.6, 8.6],
      [-10.6, 0],
      [10.6, 0],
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

    for (const z of [-3.2, 3.6]) {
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
    // Piedistallo centrale dove appaiono fisicamente i Premi Anti-Lavoro sbloccati!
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
    pedestal.position.set(0, 0, 1.45);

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

    // 4 trofei 3D low-poly che compaiono quando sbloccati
    const ciabatta = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.18), new THREE.MeshStandardMaterial({ color: 0x38bdf8, flatShading: true }));
    ciabatta.position.set(-0.34, 0, 0.22);
    this._trophyPivot.add(ciabatta);
    this._trophyMeshes.set('ciabatte', ciabatta);

    const consoleMesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.28), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, flatShading: true }));
    consoleMesh.position.set(0.34, 0, 0.22);
    this._trophyPivot.add(consoleMesh);
    this._trophyMeshes.set('console', consoleMesh);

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
      minZ: 1.45 - 0.78,
      maxZ: 1.45 + 0.78,
    });
  }

  syncTrophies(gameState) {
    if (!gameState) return;
    for (const [id, mesh] of this._trophyMeshes.entries()) {
      mesh.visible = gameState.hasTrophy(id);
    }
  }

  _spawnGameStations() {
    const openStation = (stationType) => {
      if (typeof this.callbacks.onOpenStation === 'function') {
        this.callbacks.onOpenStation(stationType);
      }
    };

    const stations = [
      new BettingStation({
        stationType: 'pranzo',
        name: 'Pranzo',
        subtitle: 'SCOMMETTI 13:30',
        accentColor: 0xd9384a,
        position: new THREE.Vector3(-4.2, 0, -2.0),
        rotationY: 0.28,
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
        position: new THREE.Vector3(4.2, 0, -2.0),
        rotationY: -0.28,
        onOpen: openStation,
      }),
      new BettingStation({
        stationType: 'shop',
        name: 'Negozio di Berò',
        subtitle: 'POWER-UP & PREMI',
        accentColor: 0x9b51e0,
        position: new THREE.Vector3(5.6, 0, 3.2),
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

    // 2 Slot Machine "della Friggitora" sul lato sinistro come mini-gioco extra veloce
    const slotConfigs = [
      {
        id: 'slot-friggitora',
        name: 'Slot Friggitora',
        betAmount: 10,
        accentColor: 0xe84365,
        position: new THREE.Vector3(-9.2, 0, -1.6),
        rotationY: Math.PI / 2,
      },
      {
        id: 'slot-divano-vip',
        name: 'Slot Divano VIP',
        betAmount: 25,
        accentColor: 0xd99b26,
        position: new THREE.Vector3(-9.2, 0, 1.8),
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
      -this.roomHalfDepth + radius + 0.15,
      Math.min(this.roomHalfDepth - radius - 0.15, z)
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
