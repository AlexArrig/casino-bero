import * as THREE from 'three';
import { disposeObject3D } from '../../core/Engine.js';

function createTableSignTexture(title, subtitle) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#140c1c';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#f4c44e';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

  ctx.fillStyle = '#f4c44e';
  ctx.font = 'bold 52px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, canvas.width / 2, 62);

  ctx.fillStyle = '#cfd8e3';
  ctx.font = '500 28px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(subtitle, canvas.width / 2, 118);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class CasinoTable {
  /**
   * @param {object} config
   * @param {'roulette'|'blackjack'} config.type
   * @param {string} config.name
   * @param {THREE.Vector3} config.position
   * @param {number} [config.rotationY]
   */
  constructor(config) {
    this.type = config.type;
    this.name = config.name;
    this.position = config.position.clone();
    this.rotationY = config.rotationY ?? 0;

    this.group = new THREE.Group();
    this.interactableMeshes = [];
    this._rouletteRotor = null;
  }

  init() {
    this.group.position.copy(this.position);
    this.group.rotation.y = this.rotationY;

    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x4a2417,
      roughness: 0.55,
      metalness: 0.12,
      flatShading: true,
    });
    const feltMat = new THREE.MeshStandardMaterial({
      color: this.type === 'roulette' ? 0x116b43 : 0x145e52,
      roughness: 0.88,
      metalness: 0.02,
      flatShading: true,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf4c44e,
      roughness: 0.3,
      metalness: 0.8,
      flatShading: true,
    });

    if (this.type === 'roulette') {
      this._buildRoulette(woodMat, feltMat, goldMat);
    } else {
      this._buildBlackjack(woodMat, feltMat, goldMat);
    }
  }

  _buildRoulette(woodMat, feltMat, goldMat) {
    // Basamento tavolo
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.78, 1.3), woodMat);
    base.position.set(0, 0.39, 0);
    base.castShadow = true;
    base.receiveShadow = true;
    this.group.add(base);

    // Bordo tavolo
    const rim = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.16, 1.65), woodMat);
    rim.position.set(0, 0.86, 0);
    rim.castShadow = true;
    rim.receiveShadow = true;
    this.group.add(rim);

    // Panno verde
    const felt = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.04, 1.4), feltMat);
    felt.position.set(0, 0.95, 0);
    felt.receiveShadow = true;
    this.group.add(felt);

    // Vasca ruota roulette
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.52, 0.18, 12), woodMat);
    bowl.position.set(-0.92, 1.03, 0);
    bowl.castShadow = true;
    this.group.add(bowl);

    // Rotore animato della roulette
    this._rouletteRotor = new THREE.Group();
    this._rouletteRotor.position.set(-0.92, 1.13, 0);

    const redMat = new THREE.MeshStandardMaterial({ color: 0xc92a3e, roughness: 0.4, flatShading: true });
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x1a1a22, roughness: 0.4, flatShading: true });
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.04, 12), blackMat);
    this._rouletteRotor.add(disc);

    // Spicchi decorativi rossi
    for (let i = 0; i < 6; i += 1) {
      const angle = (i / 6) * Math.PI * 2;
      const wedge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.045, 0.09), redMat);
      wedge.position.set(Math.cos(angle) * 0.24, 0.01, Math.sin(angle) * 0.24);
      wedge.rotation.y = -angle;
      this._rouletteRotor.add(wedge);
    }

    const turret = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.16, 6), goldMat);
    turret.position.y = 0.09;
    this._rouletteRotor.add(turret);

    // Pallina bianca
    const ballMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15 });
    const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.032, 0), ballMat);
    ball.position.set(0.3, 0.05, 0);
    this._rouletteRotor.add(ball);

    this.group.add(this._rouletteRotor);

    // Pile di fiches decorative sul panno
    this._addChipStacks([
      [0.4, 0.97, 0.25, 0xd9384a],
      [0.52, 0.97, 0.18, 0x2c7be5],
      [0.95, 0.97, -0.22, 0xf4c44e],
    ]);

    // Cartello informativo
    const sign = this._createTableSign('ROULETTE', 'IN ARRIVO');
    sign.position.set(1.15, 1.32, -0.52);
    this.group.add(sign);

    for (const mesh of [base, rim, felt, bowl, sign]) {
      mesh.userData.interactable = this;
      this.interactableMeshes.push(mesh);
    }
  }

  _buildBlackjack(woodMat, feltMat, goldMat) {
    // Basamento semicircolare / ottagonale stilizzato
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 0.78, 8), woodMat);
    base.position.set(0, 0.39, 0);
    base.castShadow = true;
    base.receiveShadow = true;
    this.group.add(base);

    const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.48, 0.16, 8), woodMat);
    rim.position.set(0, 0.86, 0);
    rim.castShadow = true;
    rim.receiveShadow = true;
    this.group.add(rim);

    const felt = new THREE.Mesh(new THREE.CylinderGeometry(1.36, 1.36, 0.04, 8), feltMat);
    felt.position.set(0, 0.95, 0);
    felt.receiveShadow = true;
    this.group.add(felt);

    // Carte low-poly sul tavolo
    const cardMat = new THREE.MeshStandardMaterial({ color: 0xf8f9fa, roughness: 0.4 });
    const cardPositions = [
      [-0.3, 0.98, 0.35, 0.15],
      [-0.18, 0.985, 0.38, -0.1],
      [0.25, 0.98, 0.32, 0.25],
      [0.0, 0.98, -0.35, 0.0],
    ];
    for (const [x, y, z, rot] of cardPositions) {
      const card = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.012, 0.2), cardMat);
      card.position.set(x, y, z);
      card.rotation.y = rot;
      this.group.add(card);
    }

    // Dealer shoe
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0x1a1a24, roughness: 0.35, flatShading: true });
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.34), shoeMat);
    shoe.position.set(0.65, 1.04, -0.35);
    shoe.rotation.y = -0.35;
    this.group.add(shoe);

    // Fiches decorative
    this._addChipStacks([
      [-0.45, 0.97, 0.52, 0xe84365],
      [0.42, 0.97, 0.5, 0x32c48d],
      [0.0, 0.97, -0.6, 0xf4c44e],
    ]);

    // Sgabelli low-poly sul lato giocatori
    const stoolSeatMat = new THREE.MeshStandardMaterial({ color: 0x9b1d36, roughness: 0.5, flatShading: true });
    const stoolAngles = [0.35, 0.9, 1.55, 2.2, 2.75];
    for (const a of stoolAngles) {
      const sx = Math.cos(a) * 1.92;
      const sz = Math.sin(a) * 1.92;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.16, 0.56, 6), goldMat);
      leg.position.set(sx, 0.28, sz);
      this.group.add(leg);

      const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.1, 8), stoolSeatMat);
      seat.position.set(sx, 0.6, sz);
      seat.castShadow = true;
      this.group.add(seat);
    }

    const sign = this._createTableSign('BLACKJACK', 'IN ARRIVO');
    sign.position.set(-0.75, 1.32, -0.58);
    this.group.add(sign);

    for (const mesh of [base, rim, felt, sign]) {
      mesh.userData.interactable = this;
      this.interactableMeshes.push(mesh);
    }
  }

  _addChipStacks(specs) {
    for (const [x, y, z, color] of specs) {
      const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.35, flatShading: true });
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.11, 8), mat);
      stack.position.set(x, y + 0.055, z);
      this.group.add(stack);
    }
  }

  _createTableSign(title, subtitle) {
    const signGroup = new THREE.Group();
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xf4c44e, metalness: 0.7, roughness: 0.3 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.38, 6), poleMat);
    pole.position.y = -0.18;
    signGroup.add(pole);

    const tex = createTableSignTexture(title, subtitle);
    const boardMat = new THREE.MeshStandardMaterial({
      map: tex,
      emissive: 0xffffff,
      emissiveMap: tex,
      emissiveIntensity: 0.35,
      roughness: 0.3,
    });
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.04), boardMat);
    signGroup.add(board);
    return signGroup;
  }

  getPrompt(_gameState, isTouch = false) {
    return isTouch
      ? `${this.name} (in arrivo)`
      : `[E] ${this.name} (Mini-gioco predisposto — in arrivo)`;
  }

  interact(gameState) {
    gameState.notify(`${this.name}: pronto per essere attivato nella prossima iterazione!`, 'info');
  }

  update(dt) {
    if (this._rouletteRotor) {
      this._rouletteRotor.rotation.y += dt * 1.35;
    }
  }

  getColliderBounds() {
    if (this.type === 'roulette') {
      return {
        minX: this.position.x - 1.68,
        maxX: this.position.x + 1.68,
        minZ: this.position.z - 0.96,
        maxZ: this.position.z + 0.96,
      };
    }
    return {
      minX: this.position.x - 1.7,
      maxX: this.position.x + 1.7,
      minZ: this.position.z - 1.7,
      maxZ: this.position.z + 1.7,
    };
  }

  dispose() {
    disposeObject3D(this.group);
    this.interactableMeshes.length = 0;
  }
}
