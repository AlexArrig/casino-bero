import * as THREE from 'three';
import { disposeObject3D } from '../../core/Engine.js';

const SYMBOLS = [
  { id: 'PAN', label: '🍳', color: '#f59e0b', bg: '#fff8e1', payout3: 14 },
  { id: 'CHICKEN', label: '🍗', color: '#d97706', bg: '#fff4e6', payout3: 9 },
  { id: 'TORTELLI', label: '🥟', color: '#dc2626', bg: '#fff1f2', payout3: 6 },
  { id: 'SOFA', label: '🛋️', color: '#7c3aed', bg: '#f5f3ff', payout3: 5 },
  { id: 'SANDWICH', label: '🥪', color: '#16a34a', bg: '#f0fdf4', payout3: 4 },
  { id: 'WINE', label: '🍷', color: '#be123c', bg: '#fff0f3', payout3: 3 },
];

const FACES = SYMBOLS.length;
const FACE_ANGLE = (Math.PI * 2) / FACES;

function createReelTexture() {
  // In CylinderGeometry, U (asse X del canvas) avvolge la circonferenza (i 6 lati del rullo),
  // mentre V (asse Y del canvas) corre lungo la larghezza del cilindro.
  const slotSize = 256;
  const canvas = document.createElement('canvas');
  canvas.width = slotSize * FACES;
  canvas.height = slotSize;
  const ctx = canvas.getContext('2d');

  SYMBOLS.forEach((sym, index) => {
    const x = index * slotSize;

    ctx.fillStyle = sym.bg;
    ctx.fillRect(x, 0, slotSize, slotSize);

    // Cornice nitida tra i simboli del rullo
    ctx.strokeStyle = '#d2b48c';
    ctx.lineWidth = 10;
    ctx.strokeRect(x + 5, 5, slotSize - 10, slotSize - 10);

    // Con CylinderGeometry ruotato di +90° su Z, ruotare di +90° sul canvas
    // orienta ogni simbolo perfettamente dritto (+Y in alto, +X a destra) verso il giocatore.
    ctx.save();
    ctx.translate(x + slotSize / 2, slotSize / 2);
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = sym.color;
    ctx.font = 'bold 148px "Segoe UI Emoji", "Apple Color Emoji", "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(sym.label, 0, 8);
    ctx.restore();
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = 4;
  return texture;
}

function createMarqueeTexture(title, betAmount, accentHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#1b0f24';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16);

  ctx.fillStyle = '#ffdf80';
  ctx.font = 'bold 46px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title.toUpperCase(), canvas.width / 2, 58);

  ctx.fillStyle = '#ffffff';
  ctx.font = '600 32px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`PUNTATA: ${betAmount} €`, canvas.width / 2, 114);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export class SlotMachine {
  /**
   * @param {object} config
   * @param {string} config.id
   * @param {string} config.name
   * @param {number} config.betAmount
   * @param {number} config.accentColor
   * @param {THREE.Vector3} config.position
   * @param {number} config.rotationY
   */
  constructor(config) {
    this.id = config.id;
    this.name = config.name;
    this.betAmount = config.betAmount;
    this.accentColor = config.accentColor ?? 0xe84365;
    this.position = config.position.clone();
    this.rotationY = config.rotationY ?? 0;

    this.group = new THREE.Group();
    this.interactableMeshes = [];

    this._reels = [];
    this._leverPivot = null;
    this._beaconMat = null;
    this._spinButtonMat = null;

    this._isSpinning = false;
    this._leverAnimTime = 0;
    this._winFlashTime = 0;
    this._pendingGameState = null;
  }

  init() {
    this.group.position.copy(this.position);
    this.group.rotation.y = this.rotationY;

    const accentHex = `#${this.accentColor.toString(16).padStart(6, '0')}`;

    const bodyMat = new THREE.MeshStandardMaterial({
      color: this.accentColor,
      roughness: 0.42,
      metalness: 0.25,
      flatShading: true,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x1d1826,
      roughness: 0.55,
      metalness: 0.35,
      flatShading: true,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xf4c44e,
      roughness: 0.28,
      metalness: 0.78,
      flatShading: true,
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xd9dee8,
      roughness: 0.2,
      metalness: 0.85,
      flatShading: true,
    });

    // Base / Piedistallo
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.82, 0.92), darkMat);
    base.position.set(0, 0.41, 0);
    base.castShadow = true;
    base.receiveShadow = true;
    this.group.add(base);

    // Scocca principale
    const cabinet = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.32, 0.8), bodyMat);
    cabinet.position.set(0, 1.48, -0.04);
    cabinet.castShadow = true;
    cabinet.receiveShadow = true;
    this.group.add(cabinet);

    // Mensola comandi inclinata
    const deck = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.16, 0.42), darkMat);
    deck.position.set(0, 0.92, 0.34);
    deck.rotation.x = 0.28;
    deck.castShadow = true;
    this.group.add(deck);

    // Pulsante SPIN luminoso
    this._spinButtonMat = new THREE.MeshStandardMaterial({
      color: 0x32e875,
      emissive: 0x179444,
      emissiveIntensity: 0.9,
      roughness: 0.3,
    });
    const spinBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.06, 8), this._spinButtonMat);
    spinBtn.position.set(0, 1.0, 0.42);
    spinBtn.rotation.x = 0.28;
    this.group.add(spinBtn);

    // Cornice dorata dei rulli
    const frameOuter = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.56, 0.12), goldMat);
    frameOuter.position.set(0, 1.44, 0.36);
    this.group.add(frameOuter);

    const reelBack = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.46, 0.14), darkMat);
    reelBack.position.set(0, 1.44, 0.35);
    this.group.add(reelBack);

    // I 3 rulli 3D
    const reelTexture = createReelTexture();
    const reelMat = new THREE.MeshStandardMaterial({
      map: reelTexture,
      roughness: 0.35,
      metalness: 0.08,
    });
    // Orientiamo il cilindro sull'asse X così ruotandolo su X scorre i simboli verticalmente.
    // Materiale multiplo: [parete laterale con simboli, tappo destro, tappo sinistro]
    const reelGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.22, FACES, 1, false);
    reelGeo.rotateZ(Math.PI / 2);
    const reelMaterials = [reelMat, darkMat, darkMat];

    const reelXs = [-0.26, 0, 0.26];
    for (let i = 0; i < 3; i += 1) {
      const mesh = new THREE.Mesh(reelGeo, reelMaterials);
      mesh.position.set(reelXs[i], 1.44, 0.28);
      const initialIndex = i % FACES;
      const initialAngle = this._symbolIndexToAngle(initialIndex);
      mesh.rotation.x = initialAngle;
      this.group.add(mesh);

      this._reels.push({
        mesh,
        currentAngle: initialAngle,
        targetIndex: initialIndex,
        remainingTime: 0,
        speed: 0,
        spinning: false,
      });
    }

    // Linea centrale di pagamento
    const paylineMat = new THREE.MeshBasicMaterial({ color: 0xffd54f });
    const payline = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.016, 0.02), paylineMat);
    payline.position.set(0, 1.44, 0.45);
    this.group.add(payline);

    // Insegna superiore (Marquee)
    const marqueeTexture = createMarqueeTexture(this.name, this.betAmount, accentHex);
    const marqueeMat = new THREE.MeshStandardMaterial({
      map: marqueeTexture,
      emissive: 0xffffff,
      emissiveMap: marqueeTexture,
      emissiveIntensity: 0.45,
      roughness: 0.3,
    });
    const marquee = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.3, 0.08), marqueeMat);
    marquee.position.set(0, 1.94, 0.36);
    this.group.add(marquee);

    // Lampada / Beacon superiore
    this._beaconMat = new THREE.MeshStandardMaterial({
      color: 0xffd54f,
      emissive: 0xffb300,
      emissiveIntensity: 0.55,
      roughness: 0.2,
      flatShading: true,
    });
    const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), this._beaconMat);
    beacon.position.set(0, 2.26, 0);
    this.group.add(beacon);

    // Leva laterale interattiva
    this._leverPivot = new THREE.Group();
    this._leverPivot.position.set(0.58, 1.24, 0.06);
    const leverHub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.1, 8), chromeMat);
    leverHub.rotation.z = Math.PI / 2;
    this._leverPivot.add(leverHub);

    const leverStick = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.56, 6), chromeMat);
    leverStick.position.set(0.04, 0.26, 0);
    this._leverPivot.add(leverStick);

    const leverKnob = new THREE.Mesh(new THREE.IcosahedronGeometry(0.075, 0), bodyMat);
    leverKnob.position.set(0.04, 0.56, 0);
    this._leverPivot.add(leverKnob);
    this.group.add(this._leverPivot);

    // Raccogli le mesh per il raycast interattivo
    for (const mesh of [base, cabinet, deck, spinBtn, frameOuter, marquee]) {
      mesh.userData.interactable = this;
      this.interactableMeshes.push(mesh);
    }
  }

  _symbolIndexToAngle(index) {
    // Centra la faccia `index` verso +Z (davanti al giocatore)
    return index * FACE_ANGLE + FACE_ANGLE * 0.5;
  }

  getPrompt(gameState, isTouch = false) {
    if (gameState.isJuventusMatchActive?.()) {
      return '⚫⚪ Gioca la Juventus, corri a guardarla!';
    }
    if (gameState.isSleepyTime?.()) {
      return `😴 Sono le ${gameState.clockText}! Vai a letto per giocare domani`;
    }
    if (this._isSpinning) {
      return `${this.name} — Frittura in corso...`;
    }
    if (!gameState.canAfford(this.betAmount)) {
      return isTouch
        ? `${this.name} (${this.betAmount} €) — Soldi insufficienti`
        : `${this.name} (${this.betAmount} €) — Soldi insufficienti! Premi [R]`;
    }
    return isTouch
      ? `${this.name} · ${this.betAmount} € (+10m)`
      : `[E] o [Click] Gioca — ${this.name} (${this.betAmount} € · +10 min)`;
  }

  interact(gameState) {
    if (this._isSpinning) return;
    if (gameState.isJuventusMatchActive?.()) {
      gameState.notifyJuveBlock?.();
      return;
    }
    if (gameState.isSleepyTime?.()) {
      gameState.notify(`😴 Sono le ${gameState.clockText}! Il Berò ha sonno: vai a letto!`, 'error');
      return;
    }

    if (!gameState.spendChips(this.betAmount)) {
      gameState.notify('Soldi insufficienti! Chiedi la Paghetta della Mamma.', 'error');
      return;
    }
    gameState.advanceClock?.(10);

    this._isSpinning = true;
    this._leverAnimTime = 0.55;
    this._winFlashTime = 0;
    this._pendingGameState = gameState;

    if (this._spinButtonMat) {
      this._spinButtonMat.emissiveIntensity = 0.15;
    }

    // Estrai i 3 simboli finali (se il Perk Pietà è pronto, forza un TRIS garantito!)
    const pityActive = Boolean(gameState.shouldTriggerPityWin?.());
    const forcedIdx = pityActive ? 1 + Math.floor(Math.random() * 3) : -1;
    if (pityActive) {
      gameState.consumePityWin?.();
    }
    const durations = [1.05, 1.55, 2.05];
    for (let i = 0; i < this._reels.length; i += 1) {
      const reel = this._reels[i];
      reel.targetIndex = pityActive ? forcedIdx : Math.floor(Math.random() * FACES);
      reel.remainingTime = durations[i];
      reel.speed = 14 + i * 2.2;
      reel.spinning = true;
    }
  }

  _finishSpin() {
    this._isSpinning = false;
    if (this._spinButtonMat) {
      this._spinButtonMat.emissiveIntensity = 0.9;
    }

    const gs = this._pendingGameState;
    this._pendingGameState = null;
    if (!gs) return;

    const [a, b, c] = this._reels.map((r) => SYMBOLS[r.targetIndex]);
    const comboText = `${a.label} ${b.label} ${c.label}`;

    const mercMult = gs.getMercoldiMultiplier ? gs.getMercoldiMultiplier() : 1;
    const hotSlotMult = gs.dailyEvent?.id === 'slot_calde' ? 1.35 : 1;
    const effortMult = gs.getEffortMultiplier ? gs.getEffortMultiplier() : 1;
    const totalBonusMult = mercMult * hotSlotMult * effortMult;
    const tagExtra =
      mercMult > 1
        ? ' (🎺 1.25x Mercoldì!)'
        : hotSlotMult > 1
          ? ' (🎰 Slot Calde +35%!)'
          : '';

    if (a.id === b.id && b.id === c.id) {
      const payout = Math.round(this.betAmount * a.payout3 * totalBonusMult);
      gs.addChips(payout);
      gs.recordGamblingOutcome?.(true);
      gs.recordMercoldiWinIfActive?.();
      this._winFlashTime = 2.6;
      const prefix = a.id === 'PAN' ? 'FRITTURA JACKPOT!' : 'TRIS!';
      gs.emitSound?.('jackpot');
      gs.notify(`${prefix} ${comboText} — Hai vinto +${payout} €${tagExtra}!`, 'win');
    } else if (a.id === b.id || b.id === c.id || a.id === c.id) {
      const payout = Math.round(this.betAmount * 1.6 * totalBonusMult);
      gs.addChips(payout);
      gs.recordGamblingOutcome?.(true);
      gs.recordMercoldiWinIfActive?.();
      this._winFlashTime = 1.4;
      gs.emitSound?.('win');
      gs.notify(`Coppia! ${comboText} — Hai vinto +${payout} €${tagExtra}!`, 'win');
    } else {
      gs.recordGamblingOutcome?.(false);
      gs.emitSound?.('loss');
      gs.notify(`${comboText} — La Friggitora incassa!`, 'loss');
    }
  }

  update(dt) {
    // Animazione leva
    if (this._leverAnimTime > 0 && this._leverPivot) {
      this._leverAnimTime = Math.max(0, this._leverAnimTime - dt);
      const progress = 1 - this._leverAnimTime / 0.55;
      const pull = Math.sin(progress * Math.PI);
      this._leverPivot.rotation.x = pull * 0.95;
    } else if (this._leverPivot) {
      this._leverPivot.rotation.x = 0;
    }

    // Animazione rulli
    if (this._isSpinning) {
      let anySpinning = false;
      for (const reel of this._reels) {
        if (!reel.spinning) continue;
        reel.remainingTime -= dt;
        if (reel.remainingTime > 0) {
          anySpinning = true;
          // Rallentamento leggero nell'ultimo tratto
          const slowdown = reel.remainingTime < 0.35 ? Math.max(0.25, reel.remainingTime / 0.35) : 1;
          reel.currentAngle += reel.speed * slowdown * dt;
          reel.mesh.rotation.x = reel.currentAngle;
        } else {
          reel.spinning = false;
          reel.currentAngle = this._symbolIndexToAngle(reel.targetIndex);
          reel.mesh.rotation.x = reel.currentAngle;
        }
      }

      if (!anySpinning) {
        this._finishSpin();
      }
    }

    // Lampeggio beacon in caso di vincita
    if (this._beaconMat) {
      if (this._winFlashTime > 0) {
        this._winFlashTime = Math.max(0, this._winFlashTime - dt);
        const pulse = 0.5 + 0.5 * Math.sin(this._winFlashTime * 24);
        this._beaconMat.emissiveIntensity = 0.5 + pulse * 2.4;
      } else {
        this._beaconMat.emissiveIntensity = 0.55;
      }
    }
  }

  getColliderBounds() {
    // Bounding box 2D centrata sulla posizione della macchinetta
    const halfW = 0.65;
    const halfD = 0.55;
    return {
      minX: this.position.x - halfW,
      maxX: this.position.x + halfW,
      minZ: this.position.z - halfD,
      maxZ: this.position.z + halfD,
    };
  }

  dispose() {
    disposeObject3D(this.group);
    this.interactableMeshes.length = 0;
    this._reels.length = 0;
  }
}
