import * as THREE from 'three';
import { disposeObject3D } from '../../core/Engine.js';
import { createHdBannerTexture } from '../utils/BannerTextureBuilder.js';
import { RANKED_GAMES } from '../GameBalance.js';
import { formatNum } from '../utils/MoneyFormat.js';

function createBoardTexture(title, subtitle, accentHex) {
  return createHdBannerTexture({
    title,
    subtitle,
    accentHex: accentHex || '#f4c44e',
    style: 'standard',
    width: 896,
    height: 288,
  });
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
    this._socialCanvas = null;
    this._socialCtx = null;
    this._socialTex = null;
    this._socialBulbs = [];
    this._socialAccum = 0;
    this._time = 0;
    this.steamPosition = new THREE.Vector3(-5.6, 1.32, -7.2);
  }

  init() {
    this._buildLaFriggitora();
    this._buildSocialBoard();
    this._buildRouletteTable();
    this._buildBlackjackTable();
    this._buildPokerTable();
    this._buildCrazyWheel();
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
    this._momZone = zone;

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
    this._momInteractable = momInteractable;
    for (const m of [stove, pan, body, head, sign, awaySign]) {
      m.userData.interactable = momInteractable;
      this.interactableMeshes.push(m);
    }

    // Solo con la cucina del Prestigio 0 (dal P1 l'angolo fornelli sparisce).
    this.colliders.push({
      minX: -6.8,
      maxX: -4.4,
      minZ: -8.6,
      maxZ: -6.5,
      isActive: () => zone.visible,
    });
  }

  _buildCrazyWheel() {
    // === RUOTA PAZZA DEL BERÒ (v5.23.0): Cucina, muro della Sala Giochi a sud dell'arco (-8.15, 0, 3.4), guarda +X ===
    const zone = new THREE.Group();
    zone.position.set(-8.12, 0, 3.4);
    zone.rotation.y = Math.PI / 2;

    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf4c44e, emissive: 0x7c4a00, emissiveIntensity: 0.35, metalness: 0.85, roughness: 0.22 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1a0f24, roughness: 0.5, metalness: 0.3, flatShading: true });

    // Disco della ruota disegnato su canvas (16 spicchi con i moltiplicatori)
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    const labels = ['×2', '×50', '×5', '×10', '×3', '×100', '×7', '×20', '×4', '×75', '×6', '×15', '×8', '×40', '×9', '×25'];
    const colors = ['#1d4ed8', '#d97706', '#0e7490', '#be123c', '#7c3aed', '#facc15', '#15803d', '#b45309'];
    const n = labels.length;
    for (let i = 0; i < n; i += 1) {
      ctx.beginPath();
      ctx.moveTo(256, 256);
      ctx.arc(256, 256, 250, (i / n) * Math.PI * 2 - Math.PI / 2, ((i + 1) / n) * Math.PI * 2 - Math.PI / 2);
      ctx.closePath();
      ctx.fillStyle = colors[i % colors.length];
      ctx.fill();
      ctx.strokeStyle = '#f4c44e';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.save();
      ctx.translate(256, 256);
      ctx.rotate(((i + 0.5) / n) * Math.PI * 2);
      ctx.fillStyle = labels[i] === '×100' ? '#1a1020' : '#ffffff';
      ctx.font = 'bold 34px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(labels[i], 0, -170);
      ctx.restore();
    }
    const wheelTex = new THREE.CanvasTexture(canvas);
    wheelTex.colorSpace = THREE.SRGBColorSpace;
    const wheel = new THREE.Mesh(
      new THREE.CircleGeometry(1.05, 48),
      new THREE.MeshStandardMaterial({ map: wheelTex, emissive: 0xffffff, emissiveMap: wheelTex, emissiveIntensity: 0.55, roughness: 0.4 })
    );
    wheel.position.set(0, 2.05, 0.2);
    this._crazyWheel = wheel;

    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.08, 0.07, 10, 48), goldMat);
    rim.position.copy(wheel.position);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 24), goldMat);
    hub.rotation.x = Math.PI / 2;
    hub.position.set(0, 2.05, 0.24);
    const back = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.12, 40), darkMat);
    back.rotation.x = Math.PI / 2;
    back.position.set(0, 2.05, 0.1);
    // Lampadine attorno alla ruota
    this._crazyBulbs = [];
    for (let i = 0; i < 20; i += 1) {
      const a = (i / 20) * Math.PI * 2;
      const mat = new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffd76a, emissiveIntensity: 0.6 });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), mat);
      bulb.position.set(Math.cos(a) * 1.16, 2.05 + Math.sin(a) * 1.16, 0.2);
      zone.add(bulb);
      this._crazyBulbs.push(mat);
    }
    // Lancetta in alto
    const pointer = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 3), goldMat);
    pointer.rotation.z = Math.PI;
    pointer.position.set(0, 3.12, 0.26);
    // Base e cartello
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 0.6), darkMat);
    base.position.set(0, 0.45, 0.2);
    const baseTrim = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.06, 0.64), goldMat);
    baseTrim.position.set(0, 0.92, 0.2);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.6, 0.16), goldMat);
    post.position.set(0, 1.0, 0.1);
    const signTex = createHdBannerTexture({ title: '🎡 CRAZY TIME', subtitle: '1 GIRO AL GIORNO · ×2 – ×100', accentHex: '#f4c44e' });
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.4, 0.42),
      new THREE.MeshStandardMaterial({ map: signTex, emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: 0.6 })
    );
    sign.position.set(0, 0.55, 0.505);

    zone.add(back, wheel, rim, hub, pointer, base, baseTrim, post, sign);
    for (const m of zone.children) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
    this.group.add(zone);

    const interactable = {
      stationType: 'crazyWheel',
      name: 'Crazy Time del Berò',
      getPrompt: (gameState, isTouch = false) => {
        const cw = gameState.getCrazyWheelToday?.();
        if (cw) {
          const left = Math.max(0, cw.winsLeft || 0);
          const g = RANKED_GAMES.find((x) => x.key === cw.game);
          const txt = cw.discarded
            ? 'scartato · domani rigiri'
            : left > 0
              ? `×${cw.mult} su ${g ? `${g.icon} ${g.name}` : cw.game} · ${left} vincite`
              : 'già usato oggi';
          return isTouch ? `🎡 Crazy Time: ${txt}` : `[E] o [Click] 🎡 Crazy Time: ${txt}`;
        }
        return isTouch ? '🎡 Gira Crazy Time' : '[E] o [Click] 🎡 Gira Crazy Time (1 al giorno)';
      },
      interact: () => this.callbacks.onOpenCrazyWheel?.(),
    };
    for (const m of [back, wheel, rim, hub, base, sign]) {
      m.userData.interactable = interactable;
      this.interactableMeshes.push(m);
    }

    this.colliders.push({ minX: -8.5, maxX: -7.7, minZ: 2.65, maxZ: 4.15 });
  }

  _buildSocialBoard() {
    // === TABELLONE CASINÒ DINAMICO CLASSIFICA & VINCITE ALL'ENTRATA DELLA SALA GIOCHI ===
    // Separato da tutti i giochi: sulla parete Est subito a sinistra entrando dall'arco (-9.0, 0, +4.4)
    const boardGroup = new THREE.Group();
    boardGroup.position.set(-9.0, 0, 4.4);
    boardGroup.rotation.y = -Math.PI / 2; // +Z locale guarda verso -X (dentro la Sala Giochi!)

    const marbleMat = new THREE.MeshStandardMaterial({ color: 0x160c22, roughness: 0.35, metalness: 0.35, flatShading: true });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf4c44e, roughness: 0.25, metalness: 0.85, flatShading: true });
    const velvetMat = new THREE.MeshStandardMaterial({ color: 0x8f1833, roughness: 0.82, flatShading: true });

    // Pedana VIP & passatoia separata davanti al Tabellone Classifica
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.72, 0.56), marbleMat);
    plinth.position.set(0, 0.36, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    boardGroup.add(plinth);

    const carpet = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.025, 1.55), velvetMat);
    carpet.position.set(0, 0.015, 0.95);
    carpet.receiveShadow = true;
    carpet.userData.houseCarpet = true; // v5.74.0: colore del tema della casa
    boardGroup.add(carpet);

    // Cornice dorata stile Casinò Las Vegas
    const frameBack = new THREE.Mesh(new THREE.BoxGeometry(4.62, 2.38, 0.22), marbleMat);
    frameBack.position.set(0, 1.98, -0.04);
    frameBack.castShadow = true;
    boardGroup.add(frameBack);

    for (const px of [-2.32, 2.32]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.25, 8), goldMat);
      col.position.set(px, 1.62, 0.04);
      boardGroup.add(col);
    }
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(4.84, 0.16, 0.28), goldMat);
    topBar.position.set(0, 3.2, 0.02);
    boardGroup.add(topBar);
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(4.84, 0.14, 0.28), goldMat);
    botBar.position.set(0, 0.76, 0.02);
    boardGroup.add(botBar);

    // 18 Lampadine LED animate lungo il perimetro del tabellone!
    this._socialBulbs = [];
    const bulbGeo = new THREE.SphereGeometry(0.055, 8, 8);
    const addBulb = (bx, by) => {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xffe082,
        emissive: 0xffb703,
        emissiveIntensity: 1.4,
      });
      const b = new THREE.Mesh(bulbGeo, mat);
      b.position.set(bx, by, 0.14);
      boardGroup.add(b);
      this._socialBulbs.push(mat);
    };
    for (let i = 0; i < 9; i += 1) {
      addBulb(-2.08 + i * 0.52, 3.2);
    }
    for (let i = 0; i < 9; i += 1) {
      addBulb(2.08 - i * 0.52, 0.76);
    }

    // Schermo LED dinamico ad alta risoluzione (1024x512)
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    this._socialCanvas = canvas;
    this._socialCtx = canvas.getContext('2d');
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    this._socialTex = tex;
    this._drawCasinoLeaderboardCanvas(null);

    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(4.38, 2.18, 0.12),
      new THREE.MeshStandardMaterial({
        map: tex,
        emissive: 0xffffff,
        emissiveMap: tex,
        emissiveIntensity: 0.72,
        roughness: 0.22,
      })
    );
    panel.position.set(0, 1.98, 0.05);
    panel.castShadow = true;
    boardGroup.add(panel);

    this.group.add(boardGroup);

    const socialInteractable = {
      stationType: 'social',
      name: 'Tabellone Classifica & Vincite',
      getPrompt: (_gs, isTouch = false) =>
        isTouch
          ? 'Tabellone Classifica Amici · Record · Obiettivi'
          : '[E] o [Click] Apri Classifica, Record Casinò, Bacheca & Obiettivi',
      interact: () => this.callbacks.onOpenSocial?.(),
    };
    for (const m of [panel, plinth, frameBack]) {
      m.userData.interactable = socialInteractable;
      this.interactableMeshes.push(m);
    }

    this.colliders.push({
      minX: -9.55,
      maxX: -8.5,
      minZ: 1.95,
      maxZ: 6.85,
    });
  }

  _drawCasinoLeaderboardCanvas(gameState) {
    const ctx = this._socialCtx;
    const canvas = this._socialCanvas;
    if (!ctx || !canvas) return;
    const w = canvas.width;
    const h = canvas.height;
    const t = this._time;

    // Sfondo LED scuro stile tabellone casinò di Las Vegas
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#090614');
    bg.addColorStop(0.5, '#140926');
    bg.addColorStop(1, '#080c1c');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Griglia LED sottile
    ctx.strokeStyle = 'rgba(244, 196, 78, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y < h; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Cornice neon doppia
    ctx.strokeStyle = '#f4c44e';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.65)';
    ctx.lineWidth = 2;
    ctx.strokeRect(18, 18, w - 36, h - 36);

    // Header luminoso
    const headGrad = ctx.createLinearGradient(24, 24, w - 24, 96);
    headGrad.addColorStop(0, '#2b0d38');
    headGrad.addColorStop(0.5, '#4b1448');
    headGrad.addColorStop(1, '#1a1e48');
    ctx.fillStyle = headGrad;
    ctx.fillRect(24, 24, w - 48, 72);

    ctx.fillStyle = '#ffe082';
    ctx.font = 'bold 34px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('🏆 CASINÒ BERÒ · TABELLONE CLASSIFICA & VINCITE', 42, 60);

    // Indicatore LIVE lampeggiante
    const pulse = 0.55 + 0.45 * Math.sin(t * 5.2);
    ctx.fillStyle = `rgba(46, 213, 115, ${pulse.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(w - 118, 60, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2ed573';
    ctx.font = 'bold 24px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('LIVE', w - 98, 61);

    // === COLONNA SINISTRA: TOP CLASSIFICA AMICI ===
    ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
    ctx.fillRect(30, 112, 540, 320);
    ctx.strokeStyle = 'rgba(244, 196, 78, 0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(30, 112, 540, 320);

    ctx.fillStyle = '#38e8ff';
    ctx.font = 'bold 24px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('👑 TOP HALL OF FAME', 48, 142);

    const cloudEntries = Array.isArray(globalThis.__beroTopLeaderboard)
      ? globalThis.__beroTopLeaderboard.slice(0, 5)
      : [];
    const fallbackEntries = [
      {
        username: 'IL BERÒ (TU)',
        money: Math.round(gameState?.money || 0),
        prestigeStars: gameState?.prestigeStars || 0,
      },
      { username: 'IL POLPO VIP', money: 85000, prestigeStars: 2 },
      { username: 'LA FRIGGITORA', money: 42500, prestigeStars: 1 },
      { username: 'MARIKA IP', money: 19800, prestigeStars: 0 },
      { username: 'RE DEL MERCOLDÌ', money: 9400, prestigeStars: 0 },
    ];
    const rows = cloudEntries.length > 0 ? cloudEntries : fallbackEntries;
    const medals = ['🥇', '🥈', '🥉', '4°', '5°'];
    const activeRow = Math.floor(t * 0.85) % rows.length;

    for (let i = 0; i < rows.length; i += 1) {
      const entry = rows[i];
      const ry = 172 + i * 50;
      ctx.fillStyle =
        i === activeRow
          ? 'rgba(244, 196, 78, 0.22)'
          : i % 2 === 0
            ? 'rgba(255, 255, 255, 0.04)'
            : 'rgba(255, 255, 255, 0.015)';
      ctx.fillRect(42, ry, 516, 42);

      ctx.fillStyle = i === 0 ? '#ffd54f' : i === 1 ? '#e2e8f0' : i === 2 ? '#f59e0b' : '#cbd5e1';
      ctx.font = 'bold 23px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'left';
      const ascBadge = (entry.ascensionLevel || 0) > 0 ? ` 🔱${entry.ascensionLevel}` : '';
      const stars = (entry.prestigeStars || 0) > 0 ? ` ⭐${entry.prestigeStars}` : '';
      const uname = String(entry.username || 'Player').slice(0, 14);
      ctx.fillText(`${medals[i]} ${uname}${ascBadge}${stars}`, 54, ry + 22);

      ctx.fillStyle = '#2ed573';
      ctx.font = 'bold 24px monospace';
      ctx.textAlign = 'right';
      const eur = formatNum(Math.round(Number(entry.money) || 0));
      ctx.fillText(`${formatNum(eur)} €`, 546, ry + 22);
    }

    // === COLONNA DESTRA: CONTATORI VINCITE LIVE & JACKPOT SALA ===
    ctx.fillStyle = 'rgba(24, 10, 36, 0.78)';
    ctx.fillRect(588, 112, 406, 320);
    ctx.strokeStyle = 'rgba(232, 67, 101, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(588, 112, 406, 320);

    ctx.fillStyle = '#ff7b93';
    ctx.font = 'bold 23px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('💎 JACKPOT & STATISTICHE LIVE', 791, 142);

    // Contatore Jackpot animato stile casinò
    const totalWon = Math.round(gameState?.totalWon || 0);
    const liveBalance = Math.round(gameState?.money || 0);
    const rollingJackpot = Math.max(25000, totalWon + 12500) + Math.floor((t * 37) % 990);

    ctx.fillStyle = '#090512';
    ctx.fillRect(610, 164, 362, 66);
    ctx.strokeStyle = '#ffd54f';
    ctx.lineWidth = 3;
    ctx.strokeRect(610, 164, 362, 66);
    ctx.fillStyle = '#ffe082';
    ctx.font = 'bold 38px monospace';
    ctx.fillText(`${formatNum(rollingJackpot)} €`, 791, 198);

    // 3 Righe live: Saldo attuale, Vincite totali, Miglior Record giochi
    const rec = gameState?.personalRecords || {};
    const topRecEntry = Object.entries(rec)
      .map(([k, v]) => ({ id: k, score: Number(v?.score) || 0 }))
      .sort((a, b) => b.score - a.score)[0];
    const bestLabel = topRecEntry && topRecEntry.score > 0
      ? `${topRecEntry.id.toUpperCase()}: ${formatNum(topRecEntry.score)}`
      : 'PRONTO A SBANCARE!';

    const statCards = [
      ['💰 TUO SALDO LIVE', `${formatNum(liveBalance)} €`, '#38e8ff'],
      ['🔥 VINCITE TOTALI', `${formatNum(totalWon)} €`, '#2ed573'],
      ['🏅 RECORD MIGLIORE', bestLabel, '#f4c44e'],
    ];
    for (let i = 0; i < statCards.length; i += 1) {
      const [lbl, val, col] = statCards[i];
      const sy = 248 + i * 56;
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.fillRect(610, sy, 362, 46);
      ctx.fillStyle = '#cbd5e1';
      ctx.font = 'bold 16px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(lbl, 622, sy + 16);
      ctx.fillStyle = col;
      ctx.font = 'bold 21px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(val, 960, sy + 28);
    }

    // Ticker scorrevole in basso stile Borsa/Casinò!
    ctx.fillStyle = '#07040e';
    ctx.fillRect(24, 444, w - 48, 42);
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(24, 444, w - 48, 42);

    const tickerText =
      '🎰 SLOT FRIGGITORA x16   ★   ♠️ TEXAS HOLD’EM 6-MAX   ★   🎡 ROULETTE 10x   ★   🃏 BLACKJACK 21   ★   🥔 PLINKO 25x   ★   💣 PADELLA BOMBA 20x   ★   ⚽ CALCIO BALILLA   ★   🎯 FRECCETTE 12x   ★   PREMI [E] PER APRIRE LA CLASSIFICA COMPLETA!   ★   ';
    ctx.save();
    ctx.beginPath();
    ctx.rect(28, 446, w - 56, 38);
    ctx.clip();
    ctx.fillStyle = '#ffe082';
    ctx.font = 'bold 22px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const offset = (t * 95) % 2100;
    ctx.fillText(tickerText, 40 - offset, 465);
    ctx.fillText(tickerText, 40 - offset + 2100, 465);
    ctx.restore();

    if (this._socialTex) {
      this._socialTex.needsUpdate = true;
    }
  }

  _buildRouletteTable() {
    // Tavolo Roulette della Friggitora allineato al muro Nord della Sala Giochi (-12.5, 0, -7.6)
    const g = new THREE.Group();
    g.position.set(-12.5, 0, -7.6);
    g.rotation.y = 0;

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
      minX: -13.9,
      maxX: -11.1,
      minZ: -8.5,
      maxZ: -6.7,
    });
  }

  _buildBlackjackTable() {
    // Tavolo Blackjack del Divano allineato al muro Nord della Sala Giochi (-23.0, 0, -7.6)
    const g = new THREE.Group();
    g.position.set(-23.0, 0, -7.6);
    g.rotation.y = 0;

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
      minX: -24.4,
      maxX: -21.6,
      minZ: -9.0,
      maxZ: -6.2,
    });
  }

  _buildPokerTable() {
    // Tavolo Ovale Texas Hold'em 6-Max allineato al muro Nord della Sala Giochi (-17.8, 0, -7.2) con "Il Polpo" seduto!
    const g = new THREE.Group();
    g.position.set(-17.8, 0, -7.2);
    g.rotation.y = 0;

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
      minX: -19.6,
      maxX: -16.0,
      minZ: -8.5,
      maxZ: -5.9,
    });
  }

  syncState(gameState) {
    const away = Boolean(gameState?.isMomAway?.());
    if (this._momGroup) this._momGroup.visible = !away;
    if (this._momSign) this._momSign.visible = !away;
    if (this._stoveBurner) this._stoveBurner.visible = !away;
    if (this._momAwaySign) this._momAwaySign.visible = away;
  }

  update(dt, gameState) {
    this._time += dt;
    if (this._momArm) {
      this._momArm.rotation.x = Math.sin(this._time * 3.8) * 0.22;
      this._momArm.rotation.y = Math.cos(this._time * 2.4) * 0.14;
    }
    if (this._rouletteRotor) {
      this._rouletteRotor.rotation.y += dt * 1.6;
    }
    if (this._crazyWheel) {
      // Gira piano finché non l'hai girata oggi, poi si ferma.
      const idle = !gameState?.getCrazyWheelToday?.();
      this._crazyWheel.rotation.z -= dt * (idle ? 0.45 : 0.06);
      const phase = Math.floor(this._time * (idle ? 8 : 2));
      for (let i = 0; i < this._crazyBulbs.length; i += 1) {
        this._crazyBulbs[i].emissiveIntensity = (i + phase) % 4 === 0 ? 2.2 : 0.5;
      }
    }
    if (this._polpoGroup) {
      this._polpoGroup.position.y = 0.72 + Math.sin(this._time * 2.8) * 0.05;
      this._polpoGroup.rotation.y = Math.sin(this._time * 1.4) * 0.18;
    }

    // Lampadine LED a rincorsa attorno al Tabellone Classifica Casinò
    if (this._socialBulbs.length > 0) {
      const phase = Math.floor(this._time * 7);
      for (let i = 0; i < this._socialBulbs.length; i += 1) {
        const lit = (i + phase) % 3 === 0;
        this._socialBulbs[i].emissiveIntensity = lit ? 2.1 : 0.45;
      }
    }

    // Ridisegna il Tabellone Casinò Dinamico ~5 volte al secondo (fluido e leggero!)
    this._socialAccum += dt;
    if (this._socialAccum >= 0.2) {
      this._socialAccum = 0;
      this._drawCasinoLeaderboardCanvas(gameState);
    }
  }

  dispose() {
    this._socialTex?.dispose?.();
    this._socialTex = null;
    this._socialCanvas = null;
    this._socialCtx = null;
    this._socialBulbs.length = 0;
    disposeObject3D(this.group);
    this.interactableMeshes.length = 0;
    this.colliders.length = 0;
  }
}
