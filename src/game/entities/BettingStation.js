import * as THREE from 'three';
import { disposeObject3D } from '../../core/Engine.js';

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
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 176;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#180c22';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

  ctx.fillStyle = '#ffe28a';
  ctx.font = 'bold 54px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, canvas.width / 2, 66);

  ctx.fillStyle = '#f2edf7';
  ctx.font = '600 28px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(subtitle, canvas.width / 2, 128);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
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
      const flaskNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.09, 0.24, 8), bottleMat);
      flaskNeck.position.set(-0.68, 1.31, -0.25);
      this.group.add(flaskNeck);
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
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.12, 6), flameMat);
      flame.position.set(0.66, 1.32, -0.22);
      this.group.add(flame);
    }

    // Insegna frontale
    const sign = this._createSign(this.name.toUpperCase(), this.subtitle, accentHex);
    sign.position.set(0, 1.88, -0.78);
    this.group.add(sign);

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

    for (const mesh of [counter, top, stand, pastry, sign]) {
      mesh.userData.interactable = this;
      this.interactableMeshes.push(mesh);
    }
  }

  _buildShopLounge(woodMat, goldMat, accentHex) {
    // Divano leggendario di Berò + Bancone Negozio Anti-Lavoro
    const sofaMat = new THREE.MeshStandardMaterial({
      color: 0x5c2473,
      roughness: 0.72,
      flatShading: true,
    });
    const cushionMat = new THREE.MeshStandardMaterial({
      color: 0xf4c44e,
      roughness: 0.65,
      flatShading: true,
    });

    // Seduta divano
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.45, 1.05), sofaMat);
    seat.position.set(0, 0.34, -0.15);
    seat.castShadow = true;
    seat.receiveShadow = true;
    this.group.add(seat);

    // Schienale divano
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.85, 0.28), sofaMat);
    back.position.set(0, 0.82, -0.56);
    back.castShadow = true;
    this.group.add(back);

    // Braccioli
    for (const side of [-1.08, 1.08]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.65, 1.05), sofaMat);
      arm.position.set(side, 0.5, -0.15);
      arm.castShadow = true;
      this.group.add(arm);
    }

    // Cuscino oro sul divano
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.32, 0.18), cushionMat);
    pillow.position.set(-0.55, 0.72, -0.3);
    pillow.rotation.z = 0.22;
    this.group.add(pillow);

    // Tavolino davanti al divano con controller / padella d'oro in esposizione
    const coffeeTable = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.42, 0.72), woodMat);
    coffeeTable.position.set(0, 0.21, 0.92);
    coffeeTable.castShadow = true;
    coffeeTable.receiveShadow = true;
    this.group.add(coffeeTable);

    const trophyGroup = new THREE.Group();
    trophyGroup.position.set(0, 0.65, 0.92);
    const crown = new THREE.Mesh(new THREE.TorusKnotGeometry(0.16, 0.05, 24, 6), goldMat);
    trophyGroup.add(crown);
    this.group.add(trophyGroup);
    this._floatingProp = trophyGroup;

    const sign = this._createSign('NEGOZIO DI BERÒ', 'POWER-UP & PREMI', accentHex);
    sign.position.set(0, 1.95, -0.52);
    this.group.add(sign);

    for (const mesh of [seat, back, coffeeTable, crown, sign]) {
      mesh.userData.interactable = this;
      this.interactableMeshes.push(mesh);
    }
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
        ? 'Negozio di Berò · Power-Up & Premi'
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

  getColliderBounds() {
    if (this.stationType === 'shop') {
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

  dispose() {
    disposeObject3D(this.group);
    this.interactableMeshes.length = 0;
  }
}
