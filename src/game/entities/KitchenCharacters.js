import * as THREE from 'three';
import { disposeObject3D } from '../../core/Engine.js';

function createBoardTexture(title, subtitle, accentHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 176;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#160b21';
  ctx.fillRect(0, 0, 512, 176);

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 160);

  ctx.fillStyle = '#ffe082';
  ctx.font = 'bold 46px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 66);

  ctx.fillStyle = '#ebe4f5';
  ctx.font = '600 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(subtitle, 256, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class KitchenExtras {
  /**
   * @param {{ onOpenRoulette: () => void, onOpenBlackjack: () => void, onOpenSocial: () => void, onTalkMom: () => void }} callbacks
   */
  constructor(callbacks) {
    this.callbacks = callbacks;
    this.group = new THREE.Group();
    this.interactableMeshes = [];
    this.colliders = [];

    this._momArm = null;
    this._momGroup = null;
    this._momSign = null;
    this._momAwaySign = null;
    this._stoveBurner = null;
    this._rouletteRotor = null;
    this._polpoGroup = null;
    this._time = 0;
    this.steamPosition = new THREE.Vector3(-5.6, 1.32, -7.2);
  }

  init() {
    this._buildLaFriggitora();
    this._buildSocialBoard();
    this._buildRouletteTable();
    this._buildBlackjackTable();
    this._buildPokerTable();
  }

  _buildLaFriggitora() {
    // Angolo Fornelli + La Friggitora 3D low-poly a Nord-Ovest (-5.6, 0, -7.6)
    const zone = new THREE.Group();
    zone.position.set(-5.6, 0, -7.6);

    const stoveMat = new THREE.MeshStandardMaterial({ color: 0xe6e8ee, roughness: 0.35, flatShading: true });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1c1c24, roughness: 0.45, flatShading: true });
    const fireMat = new THREE.MeshStandardMaterial({
      color: 0xff6b1a,
      emissive: 0xff4500,
      emissiveIntensity: 1.8,
    });
    const oilMat = new THREE.MeshStandardMaterial({
      color: 0xf4c430,
      emissive: 0x9c6500,
      emissiveIntensity: 0.5,
      roughness: 0.2,
    });

    // Fornello / Cucina a gas
    const stove = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.92, 0.95), stoveMat);
    stove.position.set(0, 0.46, 0.35);
    stove.castShadow = true;
    stove.receiveShadow = true;
    zone.add(stove);

    // Fuochi accesi + Padella gigante con olio dorato
    const burner = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 10), fireMat);
    burner.position.set(0, 0.94, 0.35);
    zone.add(burner);
    this._stoveBurner = burner;

    const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.32, 0.14, 10), darkMat);
    pan.position.set(0, 1.04, 0.35);
    zone.add(pan);

    const oil = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.03, 10), oilMat);
    oil.position.set(0, 1.1, 0.35);
    zone.add(oil);

    // Cappa aspirante sopra i fornelli
    const hood = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.9, 4), darkMat);
    hood.rotation.y = Math.PI / 4;
    hood.position.set(0, 2.85, 0.35);
    zone.add(hood);

    // === LA FRIGGITORA (personaggio stilizzato low-poly!) ===
    const mom = new THREE.Group();
    mom.position.set(0, 0, -0.55);

    const dressMat = new THREE.MeshStandardMaterial({ color: 0xb52334, roughness: 0.7, flatShading: true });
    const apronMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, flatShading: true });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf6c9a0, roughness: 0.65, flatShading: true });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x4b2f21, roughness: 0.75, flatShading: true });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 1.08, 8), dressMat);
    body.position.y = 0.64;
    body.castShadow = true;
    mom.add(body);

    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.66, 0.14), apronMat);
    apron.position.set(0, 0.68, 0.24);
    mom.add(apron);

    const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 1), skinMat);
    head.position.y = 1.42;
    head.castShadow = true;
    mom.add(head);

    // Crocchia / capelli
    const bun = new THREE.Mesh(new THREE.IcosahedronGeometry(0.14, 0), hairMat);
    bun.position.set(0, 1.62, -0.14);
    mom.add(bun);

    // Braccio animato con mestolo verso la padella
    this._momArm = new THREE.Group();
    this._momArm.position.set(0.3, 1.05, 0.1);
    const armMesh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.55), skinMat);
    armMesh.position.z = 0.24;
    const spoon = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 6), new THREE.MeshStandardMaterial({ color: 0xc88d4b }));
    spoon.rotation.x = Math.PI / 2.6;
    spoon.position.set(0, -0.04, 0.58);
    this._momArm.add(armMesh, spoon);
    mom.add(this._momArm);

    zone.add(mom);
    this._momGroup = mom;

    // Cartello "LA FRIGGITORA"
    const signTex = createBoardTexture('👩 LA FRIGGITORA', 'AI FORNELLI · PARLA CON LEI', '#ff7b47');
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(1.85, 0.56, 0.08),
      new THREE.MeshStandardMaterial({
        map: signTex,
        emissive: 0xffffff,
        emissiveMap: signTex,
        emissiveIntensity: 0.45,
      })
    );
    sign.position.set(0, 2.25, -0.5);
    zone.add(sign);
    this._momSign = sign;

    // Bigliettino 3D quando La Friggitora è via (2-4 giorni)
    const awayTex = createBoardTexture('🧳 FRIGGITORA VIA!', 'CIBO SPAZZATURA O ASPORTO', '#f4c44e');
    const awaySign = new THREE.Mesh(
      new THREE.BoxGeometry(1.95, 0.62, 0.08),
      new THREE.MeshStandardMaterial({
        map: awayTex,
        emissive: 0xffffff,
        emissiveMap: awayTex,
        emissiveIntensity: 0.55,
      })
    );
    awaySign.position.set(0, 1.85, 0.25);
    awaySign.visible = false;
    zone.add(awaySign);
    this._momAwaySign = awaySign;

    this.group.add(zone);

    const momInteractable = {
      stationType: 'mom',
      name: 'La Friggitora',
      getPrompt: (gs, isTouch = false) => {
        if (gs?.isJuventusMatchActive?.()) {
          return '⚫⚪ Gioca la Juventus, corri a guardarla!';
        }
        if (gs?.isMomAway?.()) {
          return isTouch
            ? `Friggitora via (${gs.momAwayDaysLeft}g) · Cucina tu o Asporto`
            : `[E] o [Click] La Friggitora è via (${gs.momAwayDaysLeft}g)! Cucina cibo spazzatura o ordina asporto`;
        }
        return isTouch
          ? 'Parla con La Friggitora'
          : '[E] o [Click] Chiedi alla Friggitora cosa bolle in pentola';
      },
      interact: () => this.callbacks.onTalkMom?.(),
    };
    for (const m of [stove, pan, body, head, sign, awaySign]) {
      m.userData.interactable = momInteractable;
      this.interactableMeshes.push(m);
    }

    this.colliders.push({
      minX: -6.8,
      maxX: -4.4,
      minZ: -8.6,
      maxZ: -6.5,
    });
  }

  _buildSocialBoard() {
    // Bacheca Classifica Globale & Chat Amici nella Sala Giochi (Parete Nord: -11.8, 0, -8.2)
    const boardGroup = new THREE.Group();
    boardGroup.position.set(-11.8, 0, -8.2);

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x4e2718, roughness: 0.55, flatShading: true });
    for (const px of [-1.0, 1.0]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.3, 6), woodMat);
      leg.position.set(px, 1.15, 0);
      boardGroup.add(leg);
    }

    const tex = createBoardTexture('🏆 CLASSIFICA & CHAT', 'AMICI · BACHECA · OBIETTIVI', '#38e8ff');
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 1.3, 0.14),
      new THREE.MeshStandardMaterial({
        map: tex,
        emissive: 0xffffff,
        emissiveMap: tex,
        emissiveIntensity: 0.5,
      })
    );
    panel.position.set(0, 1.7, 0);
    panel.castShadow = true;
    boardGroup.add(panel);

    this.group.add(boardGroup);

    const socialInteractable = {
      stationType: 'social',
      name: 'Classifica & Bacheca',
      getPrompt: (_gs, isTouch = false) =>
        isTouch ? 'Classifica Amici · Bacheca · Obiettivi' : '[E] o [Click] Apri Classifica, Bacheca & Obiettivi',
      interact: () => this.callbacks.onOpenSocial?.(),
    };
    panel.userData.interactable = socialInteractable;
    this.interactableMeshes.push(panel);

    this.colliders.push({
      minX: -13.2,
      maxX: -10.4,
      minZ: -8.7,
      maxZ: -7.7,
    });
  }

  _buildRouletteTable() {
    // Tavolo Roulette della Friggitora in Sala Giochi (-13.0, 0, -4.6)
    const g = new THREE.Group();
    g.position.set(-13.0, 0, -4.6);
    g.rotation.y = -0.25;

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x4a2417, roughness: 0.55, flatShading: true });
    const feltMat = new THREE.MeshStandardMaterial({ color: 0x116b43, roughness: 0.85, flatShading: true });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf4c44e, roughness: 0.28, metalness: 0.8, flatShading: true });

    const base = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.78, 1.2), woodMat);
    base.position.y = 0.39;
    base.castShadow = true;
    g.add(base);

    const top = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 1.45), woodMat);
    top.position.y = 0.86;
    top.castShadow = true;
    g.add(top);

    const felt = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.04, 1.22), feltMat);
    felt.position.y = 0.95;
    g.add(felt);

    this._rouletteRotor = new THREE.Group();
    this._rouletteRotor.position.set(-0.68, 1.08, 0);
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 0.06, 12),
      new THREE.MeshStandardMaterial({ color: 0x181820, flatShading: true })
    );
    const turret = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.16, 6), goldMat);
    turret.position.y = 0.1;
    const redMat = new THREE.MeshStandardMaterial({ color: 0xd92638, flatShading: true });
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const wedge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.08), redMat);
      wedge.position.set(Math.cos(a) * 0.22, 0.01, Math.sin(a) * 0.22);
      wedge.rotation.y = -a;
      this._rouletteRotor.add(wedge);
    }
    this._rouletteRotor.add(disc, turret);
    g.add(this._rouletteRotor);

    const tex = createBoardTexture('🎡 ROULETTE', 'SOGNO DEL BERÒ · JACKPOT 10x', '#e84365');
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.48, 0.08),
      new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.45 })
    );
    sign.position.set(0.3, 1.68, -0.58);
    g.add(sign);

    this.group.add(g);

    const interactable = {
      stationType: 'roulette',
      name: 'Roulette della Friggitora',
      getPrompt: (_gs, isTouch = false) =>
        isTouch ? 'Gioca alla Roulette del Berò' : '[E] o [Click] Gioca alla Roulette della Friggitora',
      interact: () => this.callbacks.onOpenRoulette?.(),
    };
    for (const m of [base, top, felt, sign]) {
      m.userData.interactable = interactable;
      this.interactableMeshes.push(m);
    }

    this.colliders.push({
      minX: -14.4,
      maxX: -11.6,
      minZ: -5.5,
      maxZ: -3.7,
    });
  }

  _buildBlackjackTable() {
    // Tavolo Blackjack del Divano in Sala Giochi (-13.0, 0, 1.2)
    const g = new THREE.Group();
    g.position.set(-13.0, 0, 1.2);
    g.rotation.y = -0.25;

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x4a2417, roughness: 0.55, flatShading: true });
    const feltMat = new THREE.MeshStandardMaterial({ color: 0x145e52, roughness: 0.85, flatShading: true });
    const cardMat = new THREE.MeshStandardMaterial({ color: 0xf8f9fa, roughness: 0.35 });

    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.12, 0.78, 8), woodMat);
    base.position.y = 0.39;
    base.castShadow = true;
    g.add(base);

    const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.28, 0.16, 8), woodMat);
    rim.position.y = 0.86;
    rim.castShadow = true;
    g.add(rim);

    const felt = new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.16, 0.04, 8), feltMat);
    felt.position.y = 0.95;
    g.add(felt);

    for (const [cx, cz, cr] of [[-0.25, 0.25, 0.2], [0.22, 0.22, -0.15], [0, -0.25, 0.05]]) {
      const card = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.014, 0.22), cardMat);
      card.position.set(cx, 0.98, cz);
      card.rotation.y = cr;
      g.add(card);
    }

    const tex = createBoardTexture('🃏 BLACKJACK', 'SFIDA LA FRIGGITORA A 21', '#2ed573');
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.48, 0.08),
      new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.45 })
    );
    sign.position.set(0, 1.68, -0.68);
    g.add(sign);

    this.group.add(g);

    const interactable = {
      stationType: 'blackjack',
      name: 'Blackjack del Divano',
      getPrompt: (_gs, isTouch = false) =>
        isTouch ? 'Gioca a Blackjack (21)' : '[E] o [Click] Gioca a Blackjack del Divano',
      interact: () => this.callbacks.onOpenBlackjack?.(),
    };
    for (const m of [base, rim, felt, sign]) {
      m.userData.interactable = interactable;
      this.interactableMeshes.push(m);
    }

    this.colliders.push({
      minX: -14.4,
      maxX: -11.6,
      minZ: -0.2,
      maxZ: 2.6,
    });
  }

  _buildPokerTable() {
    // Tavolo Ovale Texas Hold'em 6-Max al centro della Sala Giochi (-18.2, 0, -1.5) con "Il Polpo" seduto!
    const g = new THREE.Group();
    g.position.set(-18.2, 0, -1.5);
    g.rotation.y = 0.25;

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x3f1e12, roughness: 0.5, flatShading: true });
    const feltMat = new THREE.MeshStandardMaterial({ color: 0x0f5c43, roughness: 0.85, flatShading: true });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf4c44e, roughness: 0.3, metalness: 0.78, flatShading: true });
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x8f1833, roughness: 0.6, flatShading: true });

    // Basamento & piano ovale (cilindro scalato su X)
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.76, 10), woodMat);
    base.scale.set(1.45, 1, 0.9);
    base.position.y = 0.38;
    base.castShadow = true;
    g.add(base);

    const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.28, 0.16, 12), woodMat);
    rim.scale.set(1.42, 1, 0.92);
    rim.position.y = 0.84;
    rim.castShadow = true;
    g.add(rim);

    const felt = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 0.04, 12), feltMat);
    felt.scale.set(1.42, 1, 0.92);
    felt.position.y = 0.93;
    g.add(felt);

    // 5 carte comuni al centro + pile fiches
    const cardMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
    for (let i = 0; i < 5; i += 1) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.014, 0.2), cardMat);
      c.position.set(-0.4 + i * 0.2, 0.96, 0);
      g.add(c);
    }

    for (const [cx, cz, col] of [[-0.65, 0.35, 0xe84365], [0.65, 0.32, 0x38bdf8], [0, -0.42, 0xf4c44e]]) {
      const stack = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.075, 0.14, 8),
        new THREE.MeshStandardMaterial({ color: col, flatShading: true })
      );
      stack.position.set(cx, 1.02, cz);
      g.add(stack);
    }

    // 6 sgabelli attorno al tavolo ovale
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const sx = Math.cos(a) * 2.05;
      const sz = Math.sin(a) * 1.38;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.16, 0.56, 6), goldMat);
      leg.position.set(sx, 0.28, sz);
      g.add(leg);
      const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.1, 8), seatMat);
      seat.position.set(sx, 0.6, sz);
      g.add(seat);
    }

    // === 🐙 IL POLPO (giocatore iconico seduto sul lato Nord del tavolo!) ===
    const polpo = new THREE.Group();
    polpo.position.set(0, 0.72, -1.35);
    const octoMat = new THREE.MeshStandardMaterial({ color: 0x9b51e0, roughness: 0.45, flatShading: true });
    const eyeWhite = new THREE.MeshStandardMaterial({ color: 0xffffff });
    const eyePupil = new THREE.MeshStandardMaterial({ color: 0x111111 });

    const octoHead = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 1), octoMat);
    octoHead.position.y = 0.52;
    octoHead.castShadow = true;
    polpo.add(octoHead);

    for (const ex of [-0.12, 0.12]) {
      const ew = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), eyeWhite);
      ew.position.set(ex, 0.54, 0.26);
      const ep = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), eyePupil);
      ep.position.set(ex, 0.54, 0.32);
      polpo.add(ew, ep);
    }

    // Tentacoli stesi verso il tavolo
    for (let t = 0; t < 6; t += 1) {
      const ang = -0.8 + t * 0.32;
      const tent = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, 0.48, 6), octoMat);
      tent.position.set(Math.sin(ang) * 0.26, 0.2, Math.cos(ang) * 0.26);
      tent.rotation.x = 0.7;
      tent.rotation.z = -ang * 0.6;
      polpo.add(tent);
    }
    this._polpoGroup = polpo;
    g.add(polpo);

    // Insegna luminosa Poker
    const tex = createBoardTexture('♠️ TEXAS HOLD’EM', 'TAVOLO DA 6 · IL POLPO & FRIGGITORA', '#c084fc');
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.54, 0.08),
      new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.5 })
    );
    sign.position.set(0, 1.95, -0.95);
    g.add(sign);

    this.group.add(g);

    const interactable = {
      stationType: 'poker',
      name: "Texas Hold'em (6 Posti)",
      getPrompt: (_gs, isTouch = false) =>
        isTouch
          ? "Gioca a Poker (6 Posti · Il Polpo & Friggitora)"
          : "[E] o [Click] Siediti al Texas Hold'em (Il Polpo, La Friggitora & altri)",
      interact: () => this.callbacks.onOpenPoker?.(),
    };
    for (const m of [base, rim, felt, octoHead, sign]) {
      m.userData.interactable = interactable;
      this.interactableMeshes.push(m);
    }

    this.colliders.push({
      minX: -20.0,
      maxX: -16.4,
      minZ: -2.8,
      maxZ: -0.2,
    });
  }

  syncState(gameState) {
    const away = Boolean(gameState?.isMomAway?.());
    if (this._momGroup) this._momGroup.visible = !away;
    if (this._momSign) this._momSign.visible = !away;
    if (this._stoveBurner) this._stoveBurner.visible = !away;
    if (this._momAwaySign) this._momAwaySign.visible = away;
  }

  update(dt) {
    this._time += dt;
    if (this._momArm) {
      this._momArm.rotation.x = Math.sin(this._time * 3.8) * 0.22;
      this._momArm.rotation.y = Math.cos(this._time * 2.4) * 0.14;
    }
    if (this._rouletteRotor) {
      this._rouletteRotor.rotation.y += dt * 1.6;
    }
    if (this._polpoGroup) {
      this._polpoGroup.position.y = 0.72 + Math.sin(this._time * 2.8) * 0.05;
      this._polpoGroup.rotation.y = Math.sin(this._time * 1.4) * 0.18;
    }
  }

  dispose() {
    disposeObject3D(this.group);
    this.interactableMeshes.length = 0;
    this.colliders.length = 0;
  }
}
