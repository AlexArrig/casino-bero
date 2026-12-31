import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { SHOWCASE_ITEMS } from '../ShowcaseCatalog.js';
import { disposeObject3D } from '../../core/Engine.js';
import { BedroomScreensRenderer } from './BedroomScreensRenderer.js';
import { screenReady } from '../utils/ScreenCulling.js';
import { createHdBannerTexture } from '../utils/BannerTextureBuilder.js';

function createScreenTexture(title, subtitle, bg1, bg2, accent) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 512, 256);
  grad.addColorStop(0, bg1);
  grad.addColorStop(1, bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Griglia leggera tech
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.lineWidth = 2;
  for (let x = 0; x < 512; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }

  ctx.strokeStyle = accent;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 240);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 44px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 102);

  ctx.fillStyle = accent;
  ctx.font = '600 26px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(subtitle, 256, 164);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDoorSignTexture(title, subtitle, accentHex) {
  return createHdBannerTexture({
    title,
    subtitle,
    accentHex: accentHex || '#f4c44e',
    style: 'standard',
    width: 1024,
    height: 240,
  });
}

/** Insegna "Camera del Campione" (v5.70.0): cornice Art-Déco d'oro, scritta dorata con alone, neon. */
function createChampionSignTexture() {
  const W = 1280;
  const H = 516;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Fondo blu notte con alone viola al centro
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0b0a1f');
  bg.addColorStop(1, '#1a0d2e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const halo = ctx.createRadialGradient(W / 2, H * 0.52, 30, W / 2, H * 0.52, W * 0.55);
  halo.addColorStop(0, 'rgba(232, 67, 101, 0.30)');
  halo.addColorStop(0.5, 'rgba(124, 58, 237, 0.16)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, W, H);

  // Raggi Art-Déco dal basso
  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = '#f4c44e';
  for (let i = 0; i < 18; i += 1) {
    const a0 = Math.PI + (i / 18) * Math.PI;
    const a1 = a0 + Math.PI / 36;
    ctx.beginPath();
    ctx.moveTo(W / 2, H + 40);
    ctx.lineTo(W / 2 + Math.cos(a0) * W, H + 40 + Math.sin(a0) * W);
    ctx.lineTo(W / 2 + Math.cos(a1) * W, H + 40 + Math.sin(a1) * W);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  const gold = (y0, y1) => {
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, '#fff6c9');
    g.addColorStop(0.35, '#f4c44e');
    g.addColorStop(0.62, '#b9831c');
    g.addColorStop(1, '#ffe08a');
    return g;
  };

  // Cornice doppia d'oro con angoli a gradino
  const frame = (inset, lw, step) => {
    const x0 = inset;
    const y0 = inset;
    const x1 = W - inset;
    const y1 = H - inset;
    ctx.beginPath();
    ctx.moveTo(x0 + step, y0);
    ctx.lineTo(x1 - step, y0);
    ctx.lineTo(x1 - step, y0 + step);
    ctx.lineTo(x1, y0 + step);
    ctx.lineTo(x1, y1 - step);
    ctx.lineTo(x1 - step, y1 - step);
    ctx.lineTo(x1 - step, y1);
    ctx.lineTo(x0 + step, y1);
    ctx.lineTo(x0 + step, y1 - step);
    ctx.lineTo(x0, y1 - step);
    ctx.lineTo(x0, y0 + step);
    ctx.lineTo(x0 + step, y0 + step);
    ctx.closePath();
    ctx.lineWidth = lw;
    ctx.stroke();
  };
  ctx.strokeStyle = gold(0, H);
  ctx.shadowColor = 'rgba(244, 196, 78, 0.8)';
  ctx.shadowBlur = 14;
  frame(16, 9, 34);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(244, 196, 78, 0.55)';
  frame(36, 3, 26);

  // Neon rosa interno
  ctx.strokeStyle = '#ff4f8b';
  ctx.shadowColor = '#ff4f8b';
  ctx.shadowBlur = 22;
  ctx.lineWidth = 4;
  ctx.strokeRect(58, 58, W - 116, H - 116);
  ctx.shadowBlur = 0;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Corona in alto
  ctx.font = '64px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
  ctx.fillText('👑', W / 2, 112);

  // "CAMERA DEL" spaziato, con linee ai lati
  ctx.font = '800 46px "Segoe UI", system-ui, sans-serif';
  const kicker = 'C A M E R A   D E L';
  ctx.fillStyle = '#ffd7e4';
  ctx.shadowColor = '#ff4f8b';
  ctx.shadowBlur = 16;
  ctx.fillText(kicker, W / 2, 178);
  ctx.shadowBlur = 0;
  const kw = ctx.measureText(kicker).width;
  ctx.strokeStyle = gold(170, 186);
  ctx.lineWidth = 3;
  for (const side of [-1, 1]) {
    const xa = W / 2 + side * (kw / 2 + 24);
    const xb = W / 2 + side * (kw / 2 + 170);
    ctx.beginPath();
    ctx.moveTo(xa, 178);
    ctx.lineTo(xb, 178);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(xb + side * 8, 178, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#f4c44e';
    ctx.fill();
  }

  // "CAMPIONE" grande, oro con alone e contorno
  ctx.font = '900 168px "Segoe UI Black", "Arial Black", system-ui, sans-serif';
  const big = 'CAMPIONE';
  let size = 168;
  while (ctx.measureText(big).width > W - 220 && size > 90) {
    size -= 6;
    ctx.font = `900 ${size}px "Segoe UI Black", "Arial Black", system-ui, sans-serif`;
  }
  const by = 312;
  ctx.shadowColor = 'rgba(244, 196, 78, 0.75)';
  ctx.shadowBlur = 24;
  ctx.fillStyle = gold(by - size / 2, by + size / 2);
  ctx.fillText(big, W / 2, by);
  ctx.shadowBlur = 0;
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#5b3a06';
  ctx.strokeText(big, W / 2, by);
  // riflesso
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, by - size / 2, W, size * 0.42);
  ctx.clip();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.fillText(big, W / 2, by);
  ctx.restore();

  // Riga in basso con stelle
  ctx.font = '700 32px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#9ee7ff';
  ctx.shadowColor = '#38bdf8';
  ctx.shadowBlur = 14;
  ctx.fillText('★  GAMING · CUCINA · VITTORIE  ★', W / 2, 428);
  ctx.shadowBlur = 0;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createSslCrestTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 768;
  const ctx = canvas.getContext('2d');

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const drawPlaque = (img = null) => {
    // Sfondo scuro identico al fondo dell'emblema SSL (#16171a) per contrasto massimo
    ctx.fillStyle = '#16171a';
    ctx.fillRect(0, 0, 1024, 768);

    // Alone viola/magenta morbido dietro allo stemma
    const glow = ctx.createRadialGradient(512, 275, 40, 512, 275, 360);
    glow.addColorStop(0, 'rgba(217, 70, 239, 0.28)');
    glow.addColorStop(0.55, 'rgba(88, 28, 135, 0.14)');
    glow.addColorStop(1, 'rgba(22, 23, 26, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 1024, 768);

    // Cornice doppia ad alto contrasto (argento + viola neon)
    ctx.strokeStyle = '#e879f9';
    ctx.lineWidth = 10;
    ctx.strokeRect(18, 18, 988, 732);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.lineWidth = 4;
    ctx.strokeRect(34, 34, 956, 700);

    // Disegna lo stemma ufficiale SSL se caricato (oppure fallback pulito)
    if (img) {
      const targetSize = 440;
      const aspect = img.width / Math.max(1, img.height);
      const drawW = aspect >= 1 ? targetSize : targetSize * aspect;
      const drawH = aspect >= 1 ? targetSize / aspect : targetSize;
      ctx.drawImage(img, (1024 - drawW) / 2, 46 + (430 - drawH) / 2, drawW, drawH);
    } else {
      ctx.fillStyle = '#f8fafc';
      ctx.font = '900 120px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★ SSL ★', 512, 260);
    }

    // Fascia scura in basso per testo nitidissimo e sempre leggibile
    ctx.fillStyle = '#0d0c12';
    ctx.fillRect(58, 502, 908, 206);
    ctx.strokeStyle = 'rgba(232, 121, 249, 0.75)';
    ctx.lineWidth = 4;
    ctx.strokeRect(58, 502, 908, 206);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = '900 68px "Segoe UI", system-ui, sans-serif';
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#050508';
    ctx.strokeText('SUPERSONIC LEGEND', 512, 574);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('SUPERSONIC LEGEND', 512, 574);

    ctx.font = '800 38px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#fde047';
    ctx.fillText('ROCKET LEAGUE · SSL (+25% GUADAGNI)', 512, 654);

    tex.needsUpdate = true;
  };

  drawPlaque(null);

  const img = new Image();
  img.onload = () => drawPlaque(img);
  img.src = './ssl-emblem.png';

  return tex;
}

function createJuveTvTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Strisce bianconere Juventus + fascia campo verde
  const stripeW = 48;
  for (let x = 0; x < 512; x += stripeW) {
    ctx.fillStyle = (x / stripeW) % 2 === 0 ? '#111116' : '#f8fafc';
    ctx.fillRect(x, 0, stripeW, 256);
  }

  ctx.fillStyle = 'rgba(10, 12, 18, 0.78)';
  ctx.fillRect(24, 34, 464, 188);

  ctx.strokeStyle = '#ffd43b';
  ctx.lineWidth = 8;
  ctx.strokeRect(24, 34, 464, 188);

  ctx.fillStyle = '#ef4444';
  ctx.fillRect(196, 48, 120, 32);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 20px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('● LIVE NOW', 256, 65);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 44px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('⚫⚪ JUVENTUS ⚪⚫', 256, 126);

  ctx.fillStyle = '#fde047';
  ctx.font = '800 24px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PREMI [E] O CLICK PER GUARDARLA!', 256, 182);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAcDisplayTexture(isOn) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = isOn ? '#1f0d06' : '#0f172a';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = isOn ? '#fb923c' : '#334155';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 88);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (isOn) {
    ctx.fillStyle = '#ff6b2b';
    ctx.font = '900 46px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('32°C', 128, 42);
    ctx.fillStyle = '#fde047';
    ctx.font = '800 18px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('🔥 24/7 · +10% CAMERA', 128, 76);
  } else {
    ctx.fillStyle = '#64748b';
    ctx.font = '900 36px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('OFF', 128, 42);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '700 17px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('CLICCA PER 32°C', 128, 75);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWoodFloorTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#5c3c28';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = y % 64 === 0 ? '#68442d' : '#533522';
    ctx.fillRect(0, y, 256, 30);
    ctx.fillStyle = '#382214';
    ctx.fillRect(0, y + 30, 256, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 5);
  return tex;
}

export class BeroBedroom {
  /**
   * @param {{ onOpenPc: () => void, onSleep: () => void }} callbacks
   */
  constructor(callbacks) {
    this.callbacks = callbacks;
    this.group = new THREE.Group();
    this.interactableMeshes = [];
    this.colliders = [];

    this._pcFans = [];
    this._rgbLights = [];
    this._consoleMeshes = new Map();
    this._upgradeMeshes = new Map();
    this._endgameMeshes = new Map();
    this._souvenirMeshes = new Map();
    this._showcaseMeshes = new Map();
    this._cardStandMesh = null;
    this._sslCrestGroup = null;
    this._sslCrestMat = null;
    this._trophyCabinetGroup = null;
    this._trophyMeshes = new Map();
    this._miniGoldStatueGroup = null;
    this._prestigePolpoGroup = null;
    this._prestigeCrownGroup = null;
    this._prestigeCrownPivot = null;
    this._patronSteleGroup = null;
    this._patronSteleCrystal = null;
    this._patronSteleRings = [];
    this._gtaMarker = null;
    this._gtaArrow = null;
    this._gtaBeamMat = null;
    this._juveMarker = null;
    this._juveArrow = null;
    this._juveBeamMat = null;
    this._baseTvGroup = null;
    this._baseTvScreenMat = null;
    this._baseTvIdleTex = null;
    this._tv85ScreenMat = null;
    this._tv85IdleTex = null;
    this._juveLiveTex = null;
    this._juveScreenOn = false;
    this._ledRugMat = null;
    this._radioGroup = null;
    this._radioDialMat = null;
    this._radioLedMat = null;
    this._acGroup = null;
    this._acFlap = null;
    this._acDisplayMat = null;
    this._acThermDisplayMat = null;
    this._acOnTex = null;
    this._acOffTex = null;
    this._acHeatLight = null;
    this._acIsOn = false;
    this._screens = null;
    this._windowSkyMat = null;
    this._alarmMat = null;
    this._time = 0;
  }

  init() {
    this._screens = new BedroomScreensRenderer();
    // Lo schermo curvo usa BackSide su un cilindro: ribalta UV-X così testo/wallpaper si leggono dritti!
    const topTex = this._screens.textures.topCurved;
    topTex.wrapS = THREE.RepeatWrapping;
    topTex.repeat.x = -1;
    topTex.offset.x = 1;

    this._buildRoomShell();
    this._buildGamingStation();
    this._buildBedAndNightstand();
    this._buildRoomUpgrades();
    this._buildPrestigeTrophies();
    this._buildAviatorCabinet();
    this._buildDoorwaySigns();
    this._buildCalendarDecor();
  }

  /** 📅 Arredo del Calendario (v5.64.0): insegna sul muro Sud e lucine LED al soffitto. Niente luci vere: solo emissivi. */
  _buildCalendarDecor() {
    // Insegna "Casinò Berò" alta sul muro Sud, sopra poster e specchio
    const cv = document.createElement('canvas');
    cv.width = 1024;
    cv.height = 256;
    const g = cv.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 1024, 0);
    grad.addColorStop(0, '#1e0b2e');
    grad.addColorStop(0.5, '#3b0a3f');
    grad.addColorStop(1, '#1e0b2e');
    g.fillStyle = grad;
    g.fillRect(0, 0, 1024, 256);
    g.strokeStyle = '#facc15';
    g.lineWidth = 14;
    g.strokeRect(14, 14, 996, 228);
    g.font = 'bold 120px Georgia, serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.shadowColor = '#f472b6';
    g.shadowBlur = 28;
    g.fillStyle = '#fde68a';
    g.fillText('CASINÒ BERÒ', 512, 120);
    g.font = 'bold 40px system-ui, sans-serif';
    g.shadowBlur = 10;
    g.fillStyle = '#f9a8d4';
    g.fillText('★ IL SOGNO DI VITA ★', 512, 205);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const poster = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshBasicMaterial({ map: tex }));
    poster.position.set(0.1, 3.45, 14.44);
    poster.rotation.y = Math.PI;
    poster.visible = false;
    this.group.add(poster);
    this._calPoster = poster;

    // Lucine LED lungo il soffitto
    const leds = new THREE.Group();
    this._calLedMats = [];
    const strips = [
      [11.0, 0, 6.56, 0],
      [11.0, 0, 14.44, 0],
      [7.9, -5.44, 10.5, Math.PI / 2],
      [7.9, 5.44, 10.5, Math.PI / 2],
    ];
    strips.forEach(([len, x, z, rot], i) => {
      const mat = new THREE.MeshBasicMaterial({ color: 0xff00ff });
      this._calLedMats.push({ mat, off: i * 0.25 });
      const m = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 0.05), mat);
      m.position.set(x, 4.13, z);
      m.rotation.y = rot;
      leds.add(m);
    });
    leds.visible = false;
    this.group.add(leds);
    this._calLeds = leds;
  }

  setCalendarDecor({ poster = false, leds = false } = {}) {
    if (this._calPoster) this._calPoster.visible = poster;
    if (this._calLeds) this._calLeds.visible = leds;
  }

  _buildRoomShell() {
    // Camera di Berò: x in [-5.5, 5.5], z in [6.5, 14.5], altezza 4.2m
    const roomW = 11.0;
    const roomD = 8.0;
    const roomH = 4.2;
    const centerZ = 10.5;

    const floorTex = createWoodFloorTexture();
    const floorMat = new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.78,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomD), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0.005, centerZ);
    floor.receiveShadow = true;
    this.group.add(floor);

    // Tappeto da gamer al centro camera
    const rugMat = new THREE.MeshStandardMaterial({
      color: 0x1e1633,
      roughness: 0.9,
      flatShading: true,
    });
    const rug = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.025, 3.4), rugMat);
    rug.position.set(0, 0.015, 10.6);
    rug.receiveShadow = true;
    rug.userData.houseCarpet = true; // v5.74.0: colore del tema della casa
    this.group.add(rug);

    // Soffitto camera
    const ceilMat = new THREE.MeshStandardMaterial({ color: 0x151122, roughness: 0.85 });
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomD), ceilMat);
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.set(0, roomH, centerZ);
    this.group.add(ceiling);

    // Pareti blu-notte gamer
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x1e1d36,
      roughness: 0.76,
      flatShading: true,
    });

    // Parete Sud (z = 14.5)
    const southWall = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomH), wallMat);
    southWall.position.set(0, roomH / 2, 14.5);
    southWall.rotation.y = Math.PI;
    southWall.receiveShadow = true;
    this.group.add(southWall);

    // Poster Iconico & Specchio di Berò sulla parete Sud della Camera
    // v5.70.0: insegna "Camera del Campione" (era "La Vita del Berò")
    const posterTex = createChampionSignTexture();
    const poster = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 1.05, 0.06),
      new THREE.MeshStandardMaterial({
        map: posterTex,
        emissive: 0xffffff,
        emissiveMap: posterTex,
        emissiveIntensity: 0.42,
        roughness: 0.35,
        metalness: 0.1,
      })
    );
    poster.position.set(-1.3, 2.25, 14.42);
    poster.rotation.y = Math.PI;
    this.group.add(poster);

    const mirrorFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 1.75, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xf4c44e, metalness: 0.75, roughness: 0.25 })
    );
    mirrorFrame.position.set(1.5, 1.85, 14.42);
    this.group.add(mirrorFrame);

    // v5.109.0: specchio vero (Reflector). Ridisegna la scena vista dallo specchio solo con la telecamera
    // in Camera e a meno di 9 m; la sua telecamera vede anche il layer 1, dove sta il riflesso del Berò.
    const mirrorGlass = new Reflector(new THREE.PlaneGeometry(0.98, 1.58), {
      textureWidth: 420,
      textureHeight: 676,
      color: 0xd4dcdf,
      multisample: 2,
    });
    mirrorGlass.position.set(1.5, 1.85, 14.38);
    mirrorGlass.rotation.y = Math.PI;
    const baseReflCam = mirrorGlass.getReflectionCamera;
    mirrorGlass.getReflectionCamera = (camera) => {
      const rc = baseReflCam.call(mirrorGlass, camera);
      rc.layers.enable(1);
      return rc;
    };
    const mirrorRender = mirrorGlass.onBeforeRender;
    const camPos = new THREE.Vector3();
    mirrorGlass.onBeforeRender = function (renderer, scene, camera, ...rest) {
      camPos.setFromMatrixPosition(camera.matrixWorld);
      if (camPos.x < -5.6 || camPos.x > 5.6 || camPos.z < 6.4 || camPos.z > 14.6) return;
      if (camPos.distanceToSquared(this.position) > 81) return;
      mirrorRender.call(this, renderer, scene, camera, ...rest);
    };
    this.group.add(mirrorGlass);
    this._mirrorGlass = mirrorGlass;
    this._mirrorCamPos = camPos;

    const mirrorInteractable = {
      stationType: 'mirror',
      name: 'Specchio del Berò',
      getPrompt: (gameState, isTouch = false) =>
        isTouch ? '🪞 Specchio · Pensa fino a un’ora' : '[E] o [Click] 🪞 Guardati allo specchio · Pensa fino a un’ora',
      interact: () => this.callbacks.onMirror?.(),
    };
    for (const mesh of [mirrorGlass, mirrorFrame]) {
      mesh.userData.interactable = mirrorInteractable;
      this.interactableMeshes.push(mesh);
    }

    // Parete Ovest (x = -5.5)
    const westWall = new THREE.Mesh(new THREE.PlaneGeometry(roomD, roomH), wallMat);
    westWall.position.set(-5.5, roomH / 2, centerZ);
    westWall.rotation.y = Math.PI / 2;
    westWall.receiveShadow = true;
    this.group.add(westWall);

    // Parete Est (x = +5.5)
    const eastWall = new THREE.Mesh(new THREE.PlaneGeometry(roomD, roomH), wallMat);
    eastWall.position.set(5.5, roomH / 2, centerZ);
    eastWall.rotation.y = -Math.PI / 2;
    eastWall.receiveShadow = true;
    this.group.add(eastWall);

    // Strisce LED RGB lungo il perimetro alto della camera
    const ledMat = new THREE.MeshStandardMaterial({
      color: 0x38e8ff,
      emissive: 0x22c8ff,
      emissiveIntensity: 1.5,
    });
    const ledEast = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, roomD - 0.4), ledMat);
    ledEast.position.set(5.42, roomH - 0.14, centerZ);
    this.group.add(ledEast);

    const ledWest = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, roomD - 0.4), ledMat);
    ledWest.position.set(-5.42, roomH - 0.14, centerZ);
    this.group.add(ledWest);

    // Finestra 3D sulla parete Ovest che riflette il ciclo Giorno / Tramonto / Sera
    const winFrameMat = new THREE.MeshStandardMaterial({ color: 0x2c243b, roughness: 0.5 });
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.5, 2.2), winFrameMat);
    winFrame.position.set(-5.46, 2.35, 11.4);
    this.group.add(winFrame);

    this._windowSkyMat = new THREE.MeshBasicMaterial({ color: 0x4da8ff });
    const winGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.96, 1.26), this._windowSkyMat);
    winGlass.position.set(-5.39, 2.35, 11.4);
    winGlass.rotation.y = Math.PI / 2;
    this.group.add(winGlass);

    // Luci camera (calda + glow RGB dalla postazione)
    const roomLight = new THREE.PointLight(0xd9d2ff, 22, 14, 1.5);
    roomLight.position.set(0, 3.6, 10.6);
    this.group.add(roomLight);

    const rgbGlow = new THREE.PointLight(0x2ce6ff, 12, 7.5, 1.6);
    rgbGlow.position.set(3.4, 1.8, 10.6);
    this.group.add(rgbGlow);
    this._rgbLights.push(rgbGlow);
  }

  _buildGamingStation() {
    // Postazione da Gaming sul lato destro della camera (x = 4.5, z = 10.6), rivolta verso -X (centro stanza)
    const station = new THREE.Group();
    station.position.set(4.5, 0, 10.6);
    station.rotation.y = -Math.PI / 2; // +Z locale punta verso il centro stanza (-X mondo)

    const deskMat = new THREE.MeshStandardMaterial({
      color: 0x161622,
      roughness: 0.4,
      metalness: 0.35,
      flatShading: true,
    });
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0x0f0f18,
      roughness: 0.3,
      metalness: 0.65,
      flatShading: true,
    });
    const rgbCyanMat = new THREE.MeshStandardMaterial({
      color: 0x38f2ff,
      emissive: 0x00d4ff,
      emissiveIntensity: 1.6,
    });
    const rgbMagentaMat = new THREE.MeshStandardMaterial({
      color: 0xf052ff,
      emissive: 0xd91cff,
      emissiveIntensity: 1.5,
    });

    // Scrivania da gaming ampia (2.6m x 0.92m)
    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.92), deskMat);
    deskTop.position.set(0, 0.76, 0);
    deskTop.castShadow = true;
    deskTop.receiveShadow = true;
    station.add(deskTop);

    // Striscia LED RGB sul bordo scrivania
    const deskLed = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.03, 0.03), rgbCyanMat);
    deskLed.position.set(0, 0.76, 0.47);
    station.add(deskLed);

    // Gambe scrivania
    for (const lx of [-1.18, 1.18]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.74, 0.78), frameMat);
      leg.position.set(lx, 0.37, 0);
      leg.castShadow = true;
      station.add(leg);
    }

    // Supporto centrale multi-monitor
    const standPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.95, 8), frameMat);
    standPole.position.set(-0.22, 1.24, -0.3);
    station.add(standPole);

    // === 2 SCHERMI ORIZZONTALI SOTTO (DINAMICI LIVE!) ===
    const leftScreenTex = this._screens.textures.mainPc;
    const rightScreenTex = this._screens.textures.sidePc;

    const buildFlatMonitor = (tex, x, y, z, rotY) => {
      const mGroup = new THREE.Group();
      mGroup.position.set(x, y, z);
      mGroup.rotation.y = rotY;

      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.48, 0.045), frameMat);
      bezel.castShadow = true;
      mGroup.add(bezel);

      const displayMat = new THREE.MeshStandardMaterial({
        map: tex,
        emissive: 0xffffff,
        emissiveMap: tex,
        emissiveIntensity: 0.75,
        roughness: 0.2,
      });
      const display = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.42), displayMat);
      display.position.z = 0.025;
      mGroup.add(display);
      return mGroup;
    };

    const monitorLeft = buildFlatMonitor(leftScreenTex, -0.66, 1.14, -0.18, 0.14);
    const monitorRight = buildFlatMonitor(rightScreenTex, 0.22, 1.14, -0.18, -0.14);
    station.add(monitorLeft, monitorRight);

    // === 1 SCHERMO CURVO SOPRA PUNTATO VERSO LA SEDIA (WALLPAPER CALCIO + FOTO OCCASIONALI) ===
    const topCurvedTex = this._screens.textures.topCurved;
    const curvedGroup = new THREE.Group();
    // Posizionato sopra i due monitor orizzontali e inclinato verso il basso verso la sedia!
    curvedGroup.position.set(-0.22, 1.66, -0.22);
    curvedGroup.rotation.x = 0.28; // Punta verso il basso verso la sedia ergonomica

    const arcRadius = 1.45;
    const arcAngle = 0.82; // ~47 gradi di curvatura morbida
    const curvedGeo = new THREE.CylinderGeometry(
      arcRadius,
      arcRadius,
      0.44,
      18,
      1,
      true,
      Math.PI - arcAngle / 2,
      arcAngle
    );
    // Spostiamo la geometria così il centro dell'arco è vicino a z = 0 e la faccia interna guarda +Z (verso la sedia)
    curvedGeo.translate(0, 0, arcRadius);

    const curvedBackMat = new THREE.MeshStandardMaterial({
      color: 0x0f0f18,
      roughness: 0.35,
      metalness: 0.6,
      side: THREE.FrontSide,
    });
    const curvedScreenMat = new THREE.MeshStandardMaterial({
      map: topCurvedTex,
      emissive: 0xffffff,
      emissiveMap: topCurvedTex,
      emissiveIntensity: 0.82,
      roughness: 0.18,
      side: THREE.BackSide,
    });

    const curvedDisplay = new THREE.Mesh(curvedGeo, curvedScreenMat);
    const curvedShell = new THREE.Mesh(curvedGeo, curvedBackMat);
    curvedShell.position.z = -0.02;
    curvedGroup.add(curvedDisplay, curvedShell);
    station.add(curvedGroup);

    // === PC DA GAMING DI ALTO LIVELLO (TOWER RGB SUL LATO DESTRO) ===
    const pcGroup = new THREE.Group();
    pcGroup.position.set(1.0, 1.08, -0.05);

    const caseBody = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.56, 0.56), frameMat);
    caseBody.castShadow = true;
    pcGroup.add(caseBody);

    // Pannello laterale illuminato (interni high-end: GPU + raffreddamento a liquido)
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x162238,
      emissive: 0x1f4eff,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.72,
      roughness: 0.1,
    });
    const sideWindow = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.44), glassMat);
    sideWindow.position.set(-0.145, 0, 0);
    sideWindow.rotation.y = -Math.PI / 2;
    pcGroup.add(sideWindow);

    const gpuBar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.32), rgbMagentaMat);
    gpuBar.position.set(-0.12, -0.06, -0.02);
    pcGroup.add(gpuBar);

    // 3 Ventole frontali RGB che ruotano
    const fanGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.02, 6);
    fanGeo.rotateX(Math.PI / 2);
    const fanMat = new THREE.MeshStandardMaterial({
      color: 0x38f2ff,
      emissive: 0x14d4ff,
      emissiveIntensity: 1.4,
      flatShading: true,
    });
    for (const fy of [-0.15, 0, 0.15]) {
      const fan = new THREE.Mesh(fanGeo, fanMat);
      fan.position.set(0, fy, 0.285);
      pcGroup.add(fan);
      this._pcFans.push(fan);
    }
    station.add(pcGroup);

    // Tastiera meccanica RGB + Mouse + Tappetino XL
    const pad = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.01, 0.42), frameMat);
    pad.position.set(-0.22, 0.805, 0.2);
    station.add(pad);

    const kb = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.025, 0.16), rgbMagentaMat);
    kb.position.set(-0.34, 0.82, 0.22);
    station.add(kb);

    const mouse = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.028, 0.13), rgbCyanMat);
    mouse.position.set(0.14, 0.82, 0.22);
    station.add(mouse);

    // === SEDIA ERGONOMICA DA GAMING ===
    const chair = new THREE.Group();
    chair.position.set(-0.22, 0, 0.96);
    chair.rotation.y = Math.PI + 0.16; // Leggermente ruotata, rivolta verso gli schermi

    const leatherMat = new THREE.MeshStandardMaterial({
      color: 0x1b1b26,
      roughness: 0.45,
      flatShading: true,
    });
    const chairAccentMat = new THREE.MeshStandardMaterial({
      color: 0xe63946,
      roughness: 0.42,
      flatShading: true,
    });

    // Base a 5 razze + pistone
    const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.42, 8), frameMat);
    piston.position.y = 0.24;
    chair.add(piston);

    for (let i = 0; i < 5; i += 1) {
      const angle = (i / 5) * Math.PI * 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.06), frameMat);
      spoke.position.set(Math.cos(angle) * 0.16, 0.06, Math.sin(angle) * 0.16);
      spoke.rotation.y = -angle;
      chair.add(spoke);
    }

    // Seduta ergonomica
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.11, 0.54), leatherMat);
    seat.position.set(0, 0.48, 0);
    seat.castShadow = true;
    chair.add(seat);

    // Schienale alto da gaming + fianchetti laterali ergonomici
    const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.86, 0.11), leatherMat);
    backrest.position.set(0, 0.92, -0.24);
    backrest.rotation.x = -0.1;
    backrest.castShadow = true;
    chair.add(backrest);

    for (const side of [-0.26, 0.26]) {
      const bolster = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.72, 0.16), chairAccentMat);
      bolster.position.set(side, 0.9, -0.2);
      bolster.rotation.x = -0.1;
      chair.add(bolster);

      // Bracciolo regolabile
      const armPost = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.05), frameMat);
      armPost.position.set(side * 1.12, 0.6, 0.02);
      chair.add(armPost);

      const armPad = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.04, 0.28), leatherMat);
      armPad.position.set(side * 1.12, 0.72, 0.04);
      chair.add(armPad);
    }

    // Cuscino lombare + poggiatesta
    const lumbar = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.1), chairAccentMat);
    lumbar.position.set(0, 0.68, -0.16);
    chair.add(lumbar);

    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.13, 0.1), chairAccentMat);
    headrest.position.set(0, 1.24, -0.22);
    chair.add(headrest);

    station.add(chair);

    // === ENDGAME PC UPGRADES 3D ===
    const vipGoldMat = new THREE.MeshStandardMaterial({
      color: 0xffd147,
      emissive: 0x8a5a00,
      emissiveIntensity: 0.4,
      roughness: 0.2,
      metalness: 0.88,
      flatShading: true,
    });

    // 1. RTX 6090 Liquid Cooled (radiatore custom & tubi viola/oro sopra la tower)
    const rtxGroup = new THREE.Group();
    rtxGroup.position.set(1.0, 1.44, -0.05);
    const rad = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.46), vipGoldMat);
    const tubeL = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.34, 8), rgbMagentaMat);
    tubeL.position.set(-0.08, -0.18, 0.1);
    const tubeR = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.34, 8), rgbCyanMat);
    tubeR.position.set(-0.08, -0.18, -0.08);
    rtxGroup.add(rad, tubeL, tubeR);
    rtxGroup.visible = false;
    station.add(rtxGroup);
    this._endgameMeshes.set('pc_rtx6090', rtxGroup);

    // 2. 4° Monitor Olografico Verticale (Discord live verticale!)
    const holoTex = this._screens.textures.verticalPc;
    const screen4Group = new THREE.Group();
    screen4Group.position.set(-1.36, 1.34, 0.02);
    screen4Group.rotation.y = 0.42;
    const s4Frame = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.78, 0.04), vipGoldMat);
    const s4Disp = new THREE.Mesh(
      new THREE.PlaneGeometry(0.4, 0.72),
      new THREE.MeshStandardMaterial({
        map: holoTex,
        emissive: 0xffffff,
        emissiveMap: holoTex,
        emissiveIntensity: 0.85,
      })
    );
    s4Disp.position.z = 0.024;
    screen4Group.add(s4Frame, s4Disp);
    screen4Group.visible = false;
    station.add(screen4Group);
    this._endgameMeshes.set('pc_screen4', screen4Group);

    // 3. Poltrona Massaggiante Pelle VIP (corona e finiture oro sulla sedia)
    const chairVipGroup = new THREE.Group();
    const vipCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.12, 6), vipGoldMat);
    vipCrown.position.set(0, 1.42, -0.24);
    const vipTrimL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.76, 0.18), vipGoldMat);
    vipTrimL.position.set(-0.3, 0.9, -0.2);
    const vipTrimR = vipTrimL.clone();
    vipTrimR.position.x = 0.3;
    chairVipGroup.add(vipCrown, vipTrimL, vipTrimR);
    chairVipGroup.visible = false;
    chair.add(chairVipGroup);
    this._endgameMeshes.set('pc_chair_massage', chairVipGroup);

    // === CONSOLE ACQUISTABILI IN 3D SULLA SCRIVANIA ===
    // 1. Nintendo Switch (Dock nero + Joy-Con Rosso & Blu)
    const switchGroup = new THREE.Group();
    switchGroup.position.set(-1.05, 0.87, -0.15);
    const swDock = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.12, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x1e222b, flatShading: true })
    );
    const joyL = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.13, 0.045),
      new THREE.MeshStandardMaterial({ color: 0x00b4ff, emissive: 0x004466, flatShading: true })
    );
    joyL.position.set(-0.125, 0.01, 0);
    const joyR = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.13, 0.045),
      new THREE.MeshStandardMaterial({ color: 0xff3b5c, emissive: 0x660015, flatShading: true })
    );
    joyR.position.set(0.125, 0.01, 0);
    switchGroup.add(swDock, joyL, joyR);
    switchGroup.visible = false;
    station.add(switchGroup);
    this._consoleMeshes.set('switch', switchGroup);

    // 2. PlayStation 5 (Torre bianca + nucleo nero + LED blu)
    const ps5Group = new THREE.Group();
    ps5Group.position.set(-1.08, 0.98, 0.18);
    const ps5Core = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.36, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x11131a, flatShading: true })
    );
    const ps5PlateL = new THREE.Mesh(
      new THREE.BoxGeometry(0.025, 0.38, 0.26),
      new THREE.MeshStandardMaterial({ color: 0xf4f6fa, flatShading: true })
    );
    ps5PlateL.position.x = -0.055;
    const ps5PlateR = ps5PlateL.clone();
    ps5PlateR.position.x = 0.055;
    const ps5Led = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.32, 0.02),
      new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x2563eb, emissiveIntensity: 1.5 })
    );
    ps5Led.position.set(0, 0, 0.125);
    ps5Group.add(ps5Core, ps5PlateL, ps5PlateR, ps5Led);
    ps5Group.visible = false;
    station.add(ps5Group);
    this._consoleMeshes.set('ps5', ps5Group);

    // 3. Steam Deck (Console portatile con schermo acceso appoggiata sul lato destro)
    const deckGroup = new THREE.Group();
    deckGroup.position.set(0.62, 0.85, 0.24);
    deckGroup.rotation.y = -0.35;
    deckGroup.rotation.x = -0.25;
    const deckBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.13, 0.045),
      new THREE.MeshStandardMaterial({ color: 0x1b1d26, flatShading: true })
    );
    const deckScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.18, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x38f2ff, emissive: 0x0ea5e9, emissiveIntensity: 1.1 })
    );
    deckScreen.position.z = 0.024;
    deckGroup.add(deckBody, deckScreen);
    deckGroup.visible = false;
    station.add(deckGroup);
    this._consoleMeshes.set('steamdeck', deckGroup);

    this.group.add(station);
    // v5.66.0: le console vanno sulla loro scrivania, separata dal PC.
    this._buildConsoleDesk([switchGroup, ps5Group, deckGroup]);

    // Contratto interattivo della postazione PC
    const pcInteractable = {
      stationType: 'pc',
      name: 'Postazione del Berò',
      getPrompt: (gameState, isTouch = false) => {
        if (gameState.isJuventusMatchActive?.()) {
          return '⚫⚪ Gioca la Juventus, corri alla TV in Camera!';
        }
        const done = gameState.todayFlags?.nerdedPc && gameState.todayFlags?.checkedDiscord;
        if (done) {
          return isTouch
            ? 'Postazione del Berò · Posta e app'
            : '[E] o [Click] Postazione del Berò (Posta e app)';
        }
        return isTouch
          ? 'Postazione del Berò · Accendi il PC'
          : '[E] o [Click] Accendi la Postazione del Berò';
      },
      interact: () => this.callbacks.onOpenPc?.(),
    };

    for (const mesh of [deskTop, monitorLeft, monitorRight, curvedDisplay, caseBody, backrest]) {
      mesh.traverse((child) => {
        if (child.isMesh) {
          child.userData.interactable = pcInteractable;
          this.interactableMeshes.push(child);
        }
      });
    }

    // Collider 2D per scrivania + sedia sul lato Est della camera
    this.colliders.push({
      minX: 3.15,
      maxX: 5.45,
      minZ: 9.15,
      maxZ: 12.05,
    });
  }

  /**
   * 🎮 Angolo Console (v5.66.0): scrivania sul muro Est, tra il PC e l'angolo Sud-Est (x 4,65–5,25, z 12,3–14,2).
   * Le console comprate (Switch, PS5, Steam Deck) si spostano qui dal PC; TV piccola, joypad e insegna.
   */
  _buildConsoleDesk([switchGroup, ps5Group, deckGroup]) {
    const desk = new THREE.Group();
    desk.position.set(4.95, 0, 13.25);
    desk.rotation.y = -Math.PI / 2; // +Z locale verso il centro della stanza (-X mondo)
    const wood = new THREE.MeshStandardMaterial({ color: 0x1d1a24, roughness: 0.55, metalness: 0.2 });
    const metal = new THREE.MeshStandardMaterial({ color: 0x2b2f3a, roughness: 0.4, metalness: 0.7 });
    const neon = new THREE.MeshStandardMaterial({ color: 0xff2fd0, emissive: 0xff2fd0, emissiveIntensity: 1.4 });
    const parts = [];
    const add = (geo, mat, x, y, z) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      desk.add(m);
      parts.push(m);
      return m;
    };
    add(new THREE.BoxGeometry(1.8, 0.06, 0.58), wood, 0, 0.74, 0);
    for (const x of [-0.84, 0.84]) add(new THREE.BoxGeometry(0.06, 0.72, 0.52), metal, x, 0.36, 0);
    add(new THREE.BoxGeometry(1.62, 0.04, 0.46), metal, 0, 0.22, -0.02); // ripiano basso
    add(new THREE.BoxGeometry(1.82, 0.025, 0.025), neon, 0, 0.72, 0.29);

    // TV da gioco con schermata accesa
    add(new THREE.BoxGeometry(0.06, 0.32, 0.06), metal, 0, 0.93, -0.18);
    add(new THREE.BoxGeometry(0.98, 0.58, 0.05), new THREE.MeshStandardMaterial({ color: 0x0c0d12, roughness: 0.3 }), 0, 1.36, -0.2);
    // v5.68.0: schermata animata, l'avventura di Zelda in sottofondo (ridisegnata in update)
    const cv = document.createElement('canvas');
    cv.width = 512;
    cv.height = 288;
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    this._consoleTv = { cv, ctx: cv.getContext('2d'), tex, acc: 1 };
    this._drawConsoleTv(0);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.52), new THREE.MeshBasicMaterial({ map: tex }));
    screen.position.set(0, 1.36, -0.174);
    desk.add(screen);
    parts.push(screen);

    // Joypad sul ripiano
    const pad = add(new THREE.BoxGeometry(0.16, 0.035, 0.09), new THREE.MeshStandardMaterial({ color: 0xf4f6fa, roughness: 0.5 }), 0.18, 0.79, 0.16);
    pad.rotation.y = 0.3;

    // Console (stessi modelli di prima, un po' più grandi)
    const place = (grp, x, y, z, ry = 0) => {
      if (!grp) return;
      desk.add(grp);
      grp.position.set(x, y, z);
      grp.rotation.set(0, ry, 0);
      grp.scale.setScalar(1.35);
      grp.traverse((ch) => ch.isMesh && parts.push(ch));
    };
    place(switchGroup, -0.44, 0.86, 0.06);
    place(ps5Group, -0.4, 0.36, -0.02); // sul ripiano basso
    place(deckGroup, 0.68, 0.8, 0.14, 0.25);
    if (deckGroup) deckGroup.rotation.x = -0.5;

    // Insegna al neon sopra la TV
    const scv = document.createElement('canvas');
    scv.width = 512;
    scv.height = 96;
    const sctx = scv.getContext('2d');
    sctx.font = 'bold 46px system-ui, sans-serif';
    sctx.textAlign = 'center';
    sctx.textBaseline = 'middle';
    sctx.shadowColor = '#ff2fd0';
    sctx.shadowBlur = 18;
    sctx.fillStyle = '#ffd6f6';
    sctx.fillText('ANGOLO CONSOLE', 256, 50);
    const stex = new THREE.CanvasTexture(scv);
    stex.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.2), new THREE.MeshBasicMaterial({ map: stex, transparent: true }));
    sign.position.set(0, 1.86, -0.27);
    desk.add(sign);

    const interactable = {
      stationType: 'consoles',
      name: 'Angolo Console',
      getPrompt: (gameState, isTouch = false) => {
        if (gameState.isJuventusMatchActive?.()) return '⚫⚪ Gioca la Juventus, corri alla TV in Camera!';
        return isTouch ? 'Angolo Console · Switch, PS5, Steam Deck' : '[E] o [Click] Angolo Console (Switch, PS5, Steam Deck)';
      },
      interact: () => this.callbacks.onOpenConsoles?.(),
    };
    for (const m of parts) {
      m.userData.interactable = interactable;
      this.interactableMeshes.push(m);
    }
    this.group.add(desk);
    this.colliders.push({ minX: 4.6, maxX: 5.45, minZ: 12.3, maxZ: 14.22 });
  }

  /** v5.68.0: TV dell'Angolo Console = scena di Zelda che si muove + scritta che lampeggia. */
  _drawConsoleTv(t) {
    const tv = this._consoleTv;
    if (!tv) return;
    const { ctx } = tv;
    const w = 512;
    const h = 288;
    this._screens._drawZeldaHyrule(ctx, w, h, t);
    ctx.fillStyle = 'rgba(10, 6, 30, 0.55)';
    ctx.fillRect(0, h - 46, w, 46);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('🎮 PLAYER 1', 150, h - 23);
    if (Math.floor(t * 1.6) % 2 === 0) {
      ctx.fillStyle = '#ffe066';
      ctx.fillText('PREMI START', 362, h - 23);
    }
    tv.tex.needsUpdate = true;
  }

  /** v5.59.0: mostra il Letto King al posto di quello normale. */
  setKingBed(on) {
    if (!this._kingBed || this._kingBedOn === on) return;
    this._kingBedOn = on;
    this._kingBed.visible = on;
    for (const m of this._bedStd) m.visible = !on;
  }

  _buildBedAndNightstand() {
    // Letto di Berò sul lato Ovest della camera (x = -3.8, z = 11.4)
    const bed = new THREE.Group();
    bed.position.set(-3.8, 0, 11.4);

    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x4b2a19,
      roughness: 0.6,
      flatShading: true,
    });
    const mattressMat = new THREE.MeshStandardMaterial({
      color: 0xf4f1ea,
      roughness: 0.85,
      flatShading: true,
    });
    const blanketMat = new THREE.MeshStandardMaterial({
      color: 0x3b2d6e,
      roughness: 0.85,
      flatShading: true,
    });

    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.34, 1.65), woodMat);
    frame.position.set(0, 0.17, 0);
    frame.castShadow = true;
    frame.receiveShadow = true;
    bed.add(frame);

    const headboard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.05, 1.72), woodMat);
    headboard.position.set(-1.05, 0.56, 0);
    headboard.castShadow = true;
    bed.add(headboard);

    const mattress = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.24, 1.54), mattressMat);
    mattress.position.set(0.04, 0.44, 0);
    bed.add(mattress);

    const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.27, 1.58), blanketMat);
    blanket.position.set(0.32, 0.46, 0);
    blanket.castShadow = true;
    bed.add(blanket);

    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.72), mattressMat);
    pillow.position.set(-0.68, 0.61, 0);
    pillow.rotation.z = -0.15;
    bed.add(pillow);

    // Comodino con sveglia digitale rossa
    const nightstand = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.54, 0.55), woodMat);
    nightstand.position.set(-0.82, 0.27, -1.25);
    nightstand.castShadow = true;
    bed.add(nightstand);

    this._alarmMat = new THREE.MeshStandardMaterial({
      color: 0xff3b5c,
      emissive: 0xff244c,
      emissiveIntensity: 1.4,
    });
    const alarmClock = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.14), this._alarmMat);
    alarmClock.position.set(-0.82, 0.6, -1.25);
    bed.add(alarmClock);

    this.group.add(bed);

    const bedInteractable = {
      stationType: 'bed',
      name: 'Letto del Berò',
      getPrompt: (gameState, isTouch = false) => {
        if (gameState.isJuventusMatchActive?.()) {
          return '⚫⚪ Gioca la Juventus, corri a guardarla!';
        }
        if (gameState.inpsAlert?.active || gameState.dadAlert?.active) {
          return isTouch
            ? 'NASCONDITI A LETTO!'
            : '[E] o [Click] TUFFATI SOTTO LE COPERTE E FAI FINTA DI DORMIRE!';
        }
        return isTouch
          ? `Letto · Dormi (vai al Giorno ${gameState.dayNumber + 1})`
          : `[E] o [Click] Vai a dormire → Giorno ${gameState.dayNumber + 1}`;
      },
      interact: () => this.callbacks.onSleep?.(),
    };

    for (const mesh of [frame, headboard, mattress, blanket, nightstand, alarmClock]) {
      mesh.userData.interactable = bedInteractable;
      this.interactableMeshes.push(mesh);
    }

    // === LETTO KING (v5.59.0) ===
    // Stesso posto e stesso ingombro del letto normale: baldacchino d'oro, testiera di velluto,
    // coperta rossa e corona. Si accende con setKingBed(true) dopo l'acquisto nel Negozio.
    this._bedStd = [frame, headboard, mattress, blanket, pillow];
    const king = new THREE.Group();
    king.position.set(0, 0, 0.05);
    king.visible = false;
    const goldM = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.28, emissive: 0x3a2800, emissiveIntensity: 0.35 });
    const velvetM = new THREE.MeshStandardMaterial({ color: 0x5b0f2e, roughness: 0.9, flatShading: true });
    const redM = new THREE.MeshStandardMaterial({ color: 0xb4122d, roughness: 0.8, flatShading: true });
    const kb = (geo, m, x, y, z) => {
      const mesh = new THREE.Mesh(geo, m);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      king.add(mesh);
      return mesh;
    };
    const kFrame = kb(new THREE.BoxGeometry(2.36, 0.36, 2.0), woodMat, 0.02, 0.18, 0);
    const kHead = kb(new THREE.BoxGeometry(0.2, 1.7, 2.06), velvetM, -1.12, 0.85, 0);
    for (let i = -2; i <= 2; i += 1) kb(new THREE.SphereGeometry(0.05, 6, 5), goldM, -1.01, 1.0 + (i % 2 ? 0.3 : 0), i * 0.38);
    const kMatt = kb(new THREE.BoxGeometry(2.24, 0.28, 1.9), mattressMat, 0.04, 0.5, 0);
    const kBlanket = kb(new THREE.BoxGeometry(1.5, 0.31, 1.94), redM, 0.42, 0.52, 0);
    kb(new THREE.BoxGeometry(0.12, 0.33, 1.96), goldM, 1.18, 0.52, 0);
    for (const z of [-0.45, 0.45]) {
      const p = kb(new THREE.BoxGeometry(0.42, 0.16, 0.8), mattressMat, -0.74, 0.72, z);
      p.rotation.z = -0.15;
    }
    for (const [x, z] of [[-1.12, -0.98], [-1.12, 0.98], [1.15, -0.98], [1.15, 0.98]]) kb(new THREE.CylinderGeometry(0.05, 0.06, 2.6, 8), goldM, x, 1.3, z);
    for (const z of [-0.98, 0.98]) kb(new THREE.BoxGeometry(2.36, 0.08, 0.08), goldM, 0.02, 2.6, z);
    for (const x of [-1.12, 1.15]) kb(new THREE.BoxGeometry(0.08, 0.08, 2.04), goldM, x, 2.6, 0);
    const canopyM = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.9, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
    kb(new THREE.BoxGeometry(2.3, 0.04, 2.0), canopyM, 0.02, 2.66, 0);
    // Corona sulla testiera
    const crown = new THREE.Group();
    crown.position.set(-1.12, 1.95, 0);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.14, 10, 1, true), goldM);
    crown.add(ring);
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 5), goldM);
      tip.position.set(Math.cos(a) * 0.2, 0.14, Math.sin(a) * 0.2);
      crown.add(tip);
    }
    king.add(crown);
    bed.add(king);
    this._kingBed = king;
    for (const mesh of [kFrame, kHead, kMatt, kBlanket]) {
      mesh.userData.interactable = bedInteractable;
      this.interactableMeshes.push(mesh);
    }

    this.colliders.push({
      minX: -5.3,
      maxX: -2.55,
      minZ: 9.75,
      maxZ: 12.45,
    });

    // === SEGNALINO MISSIONE STILE GTA SAN ANDREAS (VISIBILE DURANTE FUGA DAL BABBO / INPS) ===
    // Posizionato proprio accanto al letto (-1.95, 0, 10.6), dentro la zona di salvezza (x < -1.2, z > 9.4)!
    const gtaMarker = new THREE.Group();
    gtaMarker.position.set(-1.95, 0, 10.6);

    this._gtaBeamMat = new THREE.MeshBasicMaterial({
      color: 0xff2a3c,
      transparent: true,
      opacity: 0.44,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.88, 0.88, 3.8, 24, 1, true),
      this._gtaBeamMat
    );
    beam.position.y = 1.9;
    gtaMarker.add(beam);

    const floorRing = new THREE.Mesh(
      new THREE.RingGeometry(0.68, 1.0, 28),
      new THREE.MeshBasicMaterial({
        color: 0xff4757,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      })
    );
    floorRing.rotation.x = -Math.PI / 2;
    floorRing.position.y = 0.04;
    gtaMarker.add(floorRing);

    const arrowMat = new THREE.MeshStandardMaterial({
      color: 0xffd43b,
      emissive: 0xff3b30,
      emissiveIntensity: 1.4,
      roughness: 0.2,
      flatShading: true,
    });
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.72, 4), arrowMat);
    arrow.rotation.x = Math.PI; // Punta verso il basso sul checkpoint!
    arrow.position.y = 2.45;
    gtaMarker.add(arrow);
    this._gtaArrow = arrow;

    const beaconLight = new THREE.PointLight(0xff2a3c, 16, 7.5, 1.5);
    beaconLight.position.y = 1.5;
    gtaMarker.add(beaconLight);

    gtaMarker.visible = false;
    this.group.add(gtaMarker);
    this._gtaMarker = gtaMarker;
  }

  _buildDoorwaySigns() {
    // Arco porta tra Camera di Berò (z > 6.5) e Cucina/Casinò (z < 6.5)
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0xd9a841,
      roughness: 0.35,
      metalness: 0.7,
      flatShading: true,
    });

    for (const x of [-1.65, 1.65]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.4, 0.42), frameMat);
      post.position.set(x, 1.7, 6.5);
      this.group.add(post);
    }

    const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.26, 0.44), frameMat);
    lintel.position.set(0, 3.45, 6.5);
    this.group.add(lintel);

    // Cartello lato Camera -> Cucina / Sala Giochi
    const toKitchenTex = createDoorSignTexture(
      '🍳 CUCINA / SALA GIOCHI →',
      'MENÙ FRIGGITORA · SALA GIOCHI A SINISTRA',
      '#f4c44e'
    );
    const toKitchenSign = new THREE.Mesh(
      new THREE.BoxGeometry(3.0, 0.54, 0.1),
      new THREE.MeshStandardMaterial({
        map: toKitchenTex,
        emissive: 0xffffff,
        emissiveMap: toKitchenTex,
        emissiveIntensity: 0.55,
      })
    );
    // Camera alta 4.2m, stipite fino a 3.58m: 3.89 ± 0.27 = 3.62..4.16 (zero collisione!)
    toKitchenSign.position.set(0, 3.89, 6.68);
    this.group.add(toKitchenSign);

    // Cartello lato Cucina -> Camera del Berò
    const toBedroomTex = createDoorSignTexture(
      '🖥️ CAMERA DEL BERÒ',
      'PC GAMING · TV · LETTO',
      '#38e8ff'
    );
    const toBedroomSign = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.72, 0.1),
      new THREE.MeshStandardMaterial({
        map: toBedroomTex,
        emissive: 0xffffff,
        emissiveMap: toBedroomTex,
        emissiveIntensity: 0.55,
      })
    );
    // Cucina alta 5.6m, stipite fino a 3.58m: 4.18 ± 0.36 = 3.82..4.54 (sopra lo stipite come Sala Giochi!)
    toBedroomSign.position.set(0, 4.18, 6.32);
    toBedroomSign.rotation.y = Math.PI;
    this.group.add(toBedroomSign);
  }

  _buildRoomUpgrades() {
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x151520, roughness: 0.35, metalness: 0.5, flatShading: true });

    // 1. Mini-Frigo da Gaming (accanto alla scrivania: 4.5, 0, 8.2)
    const fridge = new THREE.Group();
    fridge.position.set(4.5, 0, 8.2);
    const fBody = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.96, 0.62), darkMat);
    fBody.position.y = 0.48;
    fBody.castShadow = true;
    fridge.add(fBody);
    const fGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(0.52, 0.78),
      new THREE.MeshStandardMaterial({ color: 0x38f2ff, emissive: 0x0ea5e9, emissiveIntensity: 0.65, transparent: true, opacity: 0.85 })
    );
    fGlass.position.set(-0.33, 0.48, 0);
    fGlass.rotation.y = -Math.PI / 2;
    fridge.add(fGlass);
    // Lattine colorate dentro il mini-frigo
    for (const [cy, cz, col] of [[0.32, -0.12, 0x2ed573], [0.32, 0.12, 0xe84365], [0.64, -0.1, 0xf4c44e], [0.64, 0.12, 0x38bdf8]]) {
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.14, 8), new THREE.MeshStandardMaterial({ color: col }));
      can.position.set(-0.24, cy, cz);
      fridge.add(can);
    }
    fridge.visible = false;
    const fridgeInteractable = {
      stationType: 'minifridge',
      name: 'Mini-Frigo del Berò',
      getPrompt: (gameState, isTouch = false) => {
        if (!gameState.hasKongStrongUnlocked?.()) {
          return isTouch
            ? '🧊 Mini-Frigo · Porta Walter Lv.2'
            : '[E] o [Click] 🧊 Mini-Frigo (porta Walter al Lv.2 per la Kong Strong)';
        }
        if (gameState.todayFlags?.kongStrongActive) {
          return isTouch
            ? '⚡ Kong Strong già attiva oggi (+25%)'
            : '[E] o [Click] ⚡ Mini-Frigo · Kong Strong già attiva oggi (+25% velocità)';
        }
        if (!gameState.todayFlags?.kongFridgeTaken) {
          return isTouch
            ? '🥫 Prendi Kong Strong gratis!'
            : '[E] o [Click] 🥫 Mini-Frigo · Prendi una Kong Strong (+25% velocità oggi)';
        }
        const qty = gameState.inventory?.kongStrong || 0;
        return qty > 0
          ? isTouch
            ? `🥫 Bevi Kong Strong (x${qty})`
            : `[E] o [Click] 🥫 Mini-Frigo · Bevi Kong Strong dall’inventario (x${qty})`
          : isTouch
            ? '🥫 Mini-Frigo · Kong Strong finita oggi'
            : '[E] o [Click] 🥫 Mini-Frigo · Gratis già presa oggi (comprane in Negozio)';
      },
      interact: () => this.callbacks.onOpenMiniFridge?.(),
    };
    for (const m of [fBody, fGlass]) {
      m.userData.interactable = fridgeInteractable;
      this.interactableMeshes.push(m);
    }
    this.group.add(fridge);
    this._upgradeMeshes.set('minifridge', fridge);

    // 2. Impianto Audio Dolby & Subwoofer (casse ai lati della scrivania)
    const dolby = new THREE.Group();
    const coneMat = new THREE.MeshStandardMaterial({ color: 0xf4c44e, emissive: 0x7c4a00, emissiveIntensity: 0.6 });
    for (const sz of [8.95, 12.25]) {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.35, 0.34), darkMat);
      tower.position.set(4.65, 0.68, sz);
      tower.castShadow = true;
      dolby.add(tower);
      for (const cy of [0.42, 0.82, 1.12]) {
        const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.03, 10), coneMat);
        cone.rotation.z = Math.PI / 2;
        cone.position.set(4.48, cy, sz);
        dolby.add(cone);
      }
    }
    dolby.visible = false;
    this.group.add(dolby);
    this._upgradeMeshes.set('dolby', dolby);

    // 3. Tappeto LED RGB Pro (cornice neon intorno al tappeto centrale)
    const ledRug = new THREE.Group();
    this._ledRugMat = new THREE.MeshStandardMaterial({
      color: 0x38f2ff,
      emissive: 0x00d4ff,
      emissiveIntensity: 1.8,
    });
    const northEdge = new THREE.Mesh(new THREE.BoxGeometry(4.32, 0.04, 0.08), this._ledRugMat);
    northEdge.position.set(0, 0.025, 8.9);
    const southEdge = northEdge.clone();
    southEdge.position.z = 12.3;
    // v5.78.1: lati Est/Ovest incastrati tra Nord e Sud (z 8.941..12.259) così non si sovrappongono nei 4 angoli
    const westEdge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 3.318), this._ledRugMat);
    westEdge.position.set(-2.12, 0.025, 10.6);
    const eastEdge = westEdge.clone();
    eastEdge.position.x = 2.12;
    ledRug.add(northEdge, southEdge, westEdge, eastEdge);
    ledRug.visible = false;
    this.group.add(ledRug);
    this._upgradeMeshes.set('ledrug', ledRug);

    // 4. TV di Berò sulla parete Nord-Ovest camera (-3.55, 2.05, 6.72):
    // TV Base 42" SEMPRE presente dal Giorno 1 + Upgrade OLED 85" 4K quando acquistato!
    this._juveLiveTex = createJuveTvTexture();

    // Mobiletto porta-TV sotto lo schermo
    const tvStand = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.56, 0.44),
      new THREE.MeshStandardMaterial({ color: 0x24192e, roughness: 0.65, flatShading: true })
    );
    tvStand.position.set(-3.55, 0.28, 6.86);
    tvStand.castShadow = true;
    tvStand.receiveShadow = true;
    this.group.add(tvStand);

    const tvInteractable = {
      stationType: 'tv',
      name: 'TV del Berò',
      getPrompt: (gameState, isTouch = false) => {
        if (gameState.isJuventusMatchActive?.()) {
          return isTouch
            ? '📺 GUARDA LA JUVENTUS!'
            : `[E] o [Click] 📺 GUARDA JUVENTUS vs ${gameState.juveMatch.opponent}!`;
        }
        if (gameState.juveMatch && !gameState.todayFlags?.juveWatched) {
          return isTouch
            ? `📺 TV · Juve alle ${gameState.juveMatch.kickoffLabel}`
            : `[E] o [Click] TV del Berò (Juve stasera alle ${gameState.juveMatch.kickoffLabel})`;
        }
        return isTouch ? '📺 TV del Berò' : '[E] o [Click] Guarda la TV del Berò';
      },
      interact: () => this.callbacks.onWatchTv?.(),
    };

    // 4a. TV Base 42" (schermo dinamico: F1, MotoGP, Film o Partita Juventus LIVE!)
    const tvLiveTex = this._screens.textures.tv;
    const baseTvGroup = new THREE.Group();
    baseTvGroup.position.set(-3.55, 2.0, 6.72);
    const baseTvFrame = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.98, 0.08), darkMat);
    this._baseTvScreenMat = new THREE.MeshStandardMaterial({
      map: tvLiveTex,
      emissive: 0xffffff,
      emissiveMap: tvLiveTex,
      emissiveIntensity: 0.72,
      roughness: 0.22,
    });
    const baseTvScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 0.84), this._baseTvScreenMat);
    baseTvScreen.position.z = 0.045;
    baseTvGroup.add(baseTvFrame, baseTvScreen);
    this.group.add(baseTvGroup);
    this._baseTvGroup = baseTvGroup;

    // 4b. TV 85" OLED a Parete (sostituisce la base quando sbloccata nello shop!)
    const tvGroup = new THREE.Group();
    tvGroup.position.set(-3.55, 2.15, 6.72);
    const tvFrame = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.42, 0.08), darkMat);
    this._tv85ScreenMat = new THREE.MeshStandardMaterial({
      map: tvLiveTex,
      emissive: 0xffffff,
      emissiveMap: tvLiveTex,
      emissiveIntensity: 0.82,
      roughness: 0.18,
    });
    const tvScreen = new THREE.Mesh(new THREE.PlaneGeometry(2.36, 1.28), this._tv85ScreenMat);
    tvScreen.position.z = 0.045;
    tvGroup.add(tvFrame, tvScreen);
    tvGroup.visible = false;
    this.group.add(tvGroup);
    this._upgradeMeshes.set('tv85', tvGroup);

    for (const mesh of [tvStand, baseTvFrame, baseTvScreen, tvFrame, tvScreen]) {
      mesh.userData.interactable = tvInteractable;
      this.interactableMeshes.push(mesh);
    }

    // 4c. Radio Hi-Fi 3D del Berò sul lato destro del mobiletto TV (-2.88, 0.56, 6.88)
    const radioGroup = new THREE.Group();
    radioGroup.position.set(-2.88, 0.56, 6.88);
    radioGroup.rotation.y = 0.22;

    const rWoodMat = new THREE.MeshStandardMaterial({
      color: 0x6c3d1e,
      roughness: 0.52,
      flatShading: true,
    });
    const rFrontMat = new THREE.MeshStandardMaterial({
      color: 0x161822,
      roughness: 0.4,
      metalness: 0.45,
    });
    const rChromeMat = new THREE.MeshStandardMaterial({
      color: 0xdbe2ee,
      roughness: 0.2,
      metalness: 0.9,
    });
    this._radioDialMat = new THREE.MeshStandardMaterial({
      color: 0xffd56b,
      emissive: 0xff9f1c,
      emissiveIntensity: 1.15,
      roughness: 0.25,
    });
    this._radioLedMat = new THREE.MeshStandardMaterial({
      color: 0x2ed573,
      emissive: 0x22c55e,
      emissiveIntensity: 1.6,
    });

    const rBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.25, 0.22), rWoodMat);
    rBody.position.y = 0.135;
    rBody.castShadow = true;
    const rFront = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.02), rFrontMat);
    rFront.position.set(0, 0.135, 0.105);
    const rDial = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.065, 0.014), this._radioDialMat);
    rDial.position.set(-0.06, 0.175, 0.116);
    const rNeedle = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 0.055, 0.018),
      new THREE.MeshStandardMaterial({ color: 0xff3b5c, emissive: 0xff244c, emissiveIntensity: 0.9 })
    );
    rNeedle.position.set(-0.04, 0.175, 0.12);
    const rSpeaker = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.08, 0.012),
      new THREE.MeshStandardMaterial({ color: 0x2a2420, roughness: 0.9 })
    );
    rSpeaker.position.set(-0.06, 0.085, 0.116);
    const rKnob1 = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.028, 12), rChromeMat);
    rKnob1.rotation.x = Math.PI / 2;
    rKnob1.position.set(0.14, 0.17, 0.122);
    const rKnob2 = rKnob1.clone();
    rKnob2.position.set(0.14, 0.09, 0.122);
    const rLed = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), this._radioLedMat);
    rLed.position.set(0.14, 0.215, 0.118);
    const rAntenna = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.008, 0.48, 6), rChromeMat);
    rAntenna.position.set(0.18, 0.44, -0.05);
    rAntenna.rotation.z = -0.26;

    radioGroup.add(rBody, rFront, rDial, rNeedle, rSpeaker, rKnob1, rKnob2, rLed, rAntenna);
    radioGroup.visible = false;
    this.group.add(radioGroup);
    this._radioGroup = radioGroup;

    const radioInteractable = {
      stationType: 'radio',
      name: 'Radio Hi-Fi del Berò',
      getPrompt: (gameState, isTouch = false) => {
        if (gameState.isJuventusMatchActive?.()) {
          return '⚫⚪ Gioca la Juventus, corri alla TV!';
        }
        return isTouch
          ? '📻 Radio Hi-Fi · Cambia Musica / Stazione'
          : '[E] o [Click] 📻 Radio Hi-Fi del Berò (Canzoni & Stazioni Online)';
      },
      interact: () => this.callbacks.onOpenRadio?.(),
    };
    for (const mesh of [rBody, rFront, rDial, rSpeaker, rKnob1, rKnob2]) {
      mesh.userData.interactable = radioInteractable;
      this.interactableMeshes.push(mesh);
    }

    // 4d. Condizionatore Inverter 32°C 3D sulla parete Nord sopra la TV + Termostato ad altezza occhi
    this._acOnTex = createAcDisplayTexture(true);
    this._acOffTex = createAcDisplayTexture(false);

    const acGroup = new THREE.Group();

    const acBodyMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.32,
      metalness: 0.18,
      flatShading: true,
    });
    const acDarkMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.5,
      metalness: 0.35,
    });

    // Unità split da parete sopra la TV (-3.55, 3.46, 6.72)
    const splitUnit = new THREE.Group();
    splitUnit.position.set(-3.55, 3.46, 6.72);
    const acChassis = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.34, 0.24), acBodyMat);
    acChassis.castShadow = true;
    const acVentSlot = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.08, 0.04), acDarkMat);
    acVentSlot.position.set(0, -0.1, 0.11);
    const acFlap = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.025, 0.08), acBodyMat);
    acFlap.position.set(0, -0.13, 0.14);
    this._acFlap = acFlap;

    this._acDisplayMat = new THREE.MeshStandardMaterial({
      map: this._acOffTex,
      emissive: 0xffffff,
      emissiveMap: this._acOffTex,
      emissiveIntensity: 0.75,
      roughness: 0.25,
    });
    const acDisplay = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.15), this._acDisplayMat);
    acDisplay.position.set(0.28, 0.04, 0.123);

    const acHeatLight = new THREE.PointLight(0xff7b29, 0, 8.5, 1.5);
    acHeatLight.position.set(0, -0.35, 0.7);
    this._acHeatLight = acHeatLight;

    splitUnit.add(acChassis, acVentSlot, acFlap, acDisplay, acHeatLight);
    acGroup.add(splitUnit);

    // Termostato 32°C a parete ad altezza occhi (-2.18, 1.48, 6.56) per cliccarlo comodamente!
    const thermGroup = new THREE.Group();
    thermGroup.position.set(-2.18, 1.48, 6.56);
    const thermBox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.05), acBodyMat);
    this._acThermDisplayMat = new THREE.MeshStandardMaterial({
      map: this._acOffTex,
      emissive: 0xffffff,
      emissiveMap: this._acOffTex,
      emissiveIntensity: 0.85,
      roughness: 0.25,
    });
    const thermScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.11), this._acThermDisplayMat);
    thermScreen.position.set(0, 0.025, 0.028);
    thermGroup.add(thermBox, thermScreen);
    acGroup.add(thermGroup);

    acGroup.visible = false;
    this.group.add(acGroup);
    this._acGroup = acGroup;

    const acInteractable = {
      stationType: 'ac',
      name: 'Condizionatore 32°C',
      getPrompt: (gameState, isTouch = false) => {
        if (gameState.isJuventusMatchActive?.()) {
          return '⚫⚪ Gioca la Juventus, corri alla TV!';
        }
        const on = gameState.isAcHeaterActive?.();
        if (on) {
          return isTouch
            ? '🌡️ Condizionatore 32°C (ACCESO) · Spegni'
            : '[E] o [Click] 🌡️ Condizionatore 32°C (ACCESO 24/7 · +10% Camera) — Spegni';
        }
        return isTouch
          ? '❄️ Condizionatore (SPENTO) · Accendi 32°C'
          : '[E] o [Click] ❄️ Condizionatore (SPENTO) — Accendi 24/7 a 32°C (+10% Camera)';
      },
      interact: () => this.callbacks.onToggleAcHeater?.(),
    };
    for (const mesh of [acChassis, acDisplay, thermBox, thermScreen]) {
      mesh.userData.interactable = acInteractable;
      this.interactableMeshes.push(mesh);
    }

    // === SEGNALINO 3D WAYPOINT STILE GTA PER LA PARTITA DELLA JUVENTUS ALLA TV ===
    const juveMarker = new THREE.Group();
    juveMarker.position.set(-3.55, 0, 8.15);

    this._juveBeamMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const jBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.84, 0.84, 3.7, 24, 1, true),
      this._juveBeamMat
    );
    jBeam.position.y = 1.85;
    juveMarker.add(jBeam);

    const jRingOuter = new THREE.Mesh(
      new THREE.RingGeometry(0.68, 0.96, 28),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.95,
      })
    );
    jRingOuter.rotation.x = -Math.PI / 2;
    jRingOuter.position.y = 0.04;
    juveMarker.add(jRingOuter);

    const jRingInner = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.66, 28),
      new THREE.MeshBasicMaterial({
        color: 0x111116,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
      })
    );
    jRingInner.rotation.x = -Math.PI / 2;
    jRingInner.position.y = 0.045;
    juveMarker.add(jRingInner);

    const jArrow = new THREE.Mesh(
      new THREE.ConeGeometry(0.36, 0.68, 4),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xffd43b,
        emissiveIntensity: 1.35,
        roughness: 0.2,
        flatShading: true,
      })
    );
    jArrow.rotation.x = Math.PI;
    jArrow.position.y = 2.4;
    juveMarker.add(jArrow);
    this._juveArrow = jArrow;

    const jLight = new THREE.PointLight(0xffffff, 14, 7.5, 1.5);
    jLight.position.y = 1.6;
    juveMarker.add(jLight);

    juveMarker.visible = false;
    this.group.add(juveMarker);
    this._juveMarker = juveMarker;

    // 5. Mensola Souvenir Vacanze & Espositore Carte sulla parete Sud (-1.3, 1.32, 14.28)
    const shelfMat = new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.6, flatShading: true });
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.07, 0.34), shelfMat);
    shelf.position.set(-1.3, 1.32, 14.28);
    this.group.add(shelf);

    // Souvenir Ibiza: Palma Neon 3D
    const ibizaGroup = new THREE.Group();
    ibizaGroup.position.set(-2.25, 1.36, 14.25); // v5.116.0: quattro souvenir sulla mensola
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.045, 0.32, 6),
      new THREE.MeshStandardMaterial({ color: 0x9c6644, flatShading: true })
    );
    trunk.position.y = 0.16;
    const crownIbiza = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.18, 6),
      new THREE.MeshStandardMaterial({ color: 0x2ed573, emissive: 0x16a34a, emissiveIntensity: 0.75, flatShading: true })
    );
    crownIbiza.position.y = 0.36;
    ibizaGroup.add(trunk, crownIbiza);
    ibizaGroup.visible = false;
    this.group.add(ibizaGroup);
    this._souvenirMeshes.set('ibiza', ibizaGroup);

    // Souvenir Giappone: Lanterna Rossa di Tokyo
    const japanGroup = new THREE.Group();
    japanGroup.position.set(-1.77, 1.36, 14.25);
    const lantern = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0xff3b5c, emissive: 0xd92638, emissiveIntensity: 1.1, flatShading: true })
    );
    lantern.scale.set(0.85, 1.25, 0.85);
    lantern.position.y = 0.22;
    const capJ = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 8), darkMat);
    capJ.position.y = 0.39;
    japanGroup.add(lantern, capJ);
    japanGroup.visible = false;
    this.group.add(japanGroup);
    this._souvenirMeshes.set('giappone', japanGroup);

    // Souvenir Maldive: Globo Isola d'Oro
    const maldiveGroup = new THREE.Group();
    maldiveGroup.position.set(-1.29, 1.36, 14.25);
    const globe = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.15, 1),
      new THREE.MeshStandardMaterial({ color: 0x38e8ff, emissive: 0x0ea5e9, emissiveIntensity: 0.85, flatShading: true })
    );
    globe.position.y = 0.22;
    const ringM = new THREE.Mesh(
      new THREE.TorusGeometry(0.2, 0.025, 6, 12),
      new THREE.MeshStandardMaterial({ color: 0xffd147, metalness: 0.85, roughness: 0.2 })
    );
    ringM.position.y = 0.22;
    ringM.rotation.x = 1.1;
    maldiveGroup.add(globe, ringM);
    maldiveGroup.visible = false;
    this.group.add(maldiveGroup);
    this._souvenirMeshes.set('maldive', maldiveGroup);

    // Souvenir Las Vegas (v5.116.0): insegna a rombo al neon con due dadi davanti (solo emissivi)
    const vegasGroup = new THREE.Group();
    vegasGroup.position.set(-0.81, 1.36, 14.25);
    const vegasPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.024, 0.16, 6),
      new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.3 })
    );
    vegasPole.position.y = 0.08;
    const vegasSign = new THREE.Mesh(
      new THREE.BoxGeometry(0.2, 0.2, 0.03),
      new THREE.MeshStandardMaterial({ color: 0xff3fa4, emissive: 0xff2d95, emissiveIntensity: 1.05, roughness: 0.35 })
    );
    vegasSign.position.y = 0.27;
    vegasSign.rotation.z = Math.PI / 4;
    const vegasRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.16, 0.014, 4, 4),
      new THREE.MeshStandardMaterial({ color: 0xffd147, emissive: 0xffb703, emissiveIntensity: 0.9, metalness: 0.7, roughness: 0.25 })
    );
    vegasRim.position.set(0, 0.27, 0.005);
    const vegasStar = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.045, 0),
      new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff3b0, emissiveIntensity: 1.2 })
    );
    vegasStar.position.set(0, 0.27, 0.03);
    const diceMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0xef4444, emissiveIntensity: 0.18, roughness: 0.4 });
    const die1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), diceMat);
    die1.position.set(-0.08, 0.03, 0.07);
    die1.rotation.y = 0.4;
    const die2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), diceMat);
    die2.position.set(0.07, 0.03, 0.08);
    die2.rotation.y = -0.3;
    vegasGroup.add(vegasPole, vegasSign, vegasRim, vegasStar, die1, die2);
    vegasGroup.visible = false;
    this.group.add(vegasGroup);
    this._souvenirMeshes.set('vegas', vegasGroup);

    // Espositore Carte Olografiche 3D (visibile quando hai >= 6 carte diverse nell'album!)
    const cardStand = new THREE.Group();
    cardStand.position.set(-0.32, 1.36, 14.25);
    for (const [cx, col] of [[-0.1, 0xc084fc], [0, 0xffd147], [0.1, 0x38bdf8]]) {
      const cardMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.17, 0.015),
        new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.55, metalness: 0.7, roughness: 0.2 })
      );
      cardMesh.position.set(cx, 0.11, 0);
      cardMesh.rotation.y = cx * 1.4;
      cardStand.add(cardMesh);
    }
    cardStand.visible = false;
    this.group.add(cardStand);
    this._cardStandMesh = cardStand;

    this._buildShowcase();

    // 6. Stemma 3D Supersonic Legend (SSL) sul muro Est direttamente sopra il PC (5.4, 2.84, 10.6)
    const sslGroup = new THREE.Group();
    sslGroup.position.set(5.4, 2.84, 10.6);
    sslGroup.rotation.y = -Math.PI / 2;

    const sslFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.88, 1.42, 0.08),
      new THREE.MeshStandardMaterial({
        color: 0x16171a,
        emissive: 0x7e22ce,
        emissiveIntensity: 0.25,
        metalness: 0.75,
        roughness: 0.28,
      })
    );
    const sslTex = createSslCrestTexture();
    this._sslCrestMat = new THREE.MeshStandardMaterial({
      map: sslTex,
      emissive: 0xffffff,
      emissiveMap: sslTex,
      emissiveIntensity: 0.45,
      roughness: 0.35,
    });
    const sslFace = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 1.3), this._sslCrestMat);
    sslFace.position.z = 0.046;
    sslGroup.add(sslFrame, sslFace);
    sslGroup.visible = false;
    this.group.add(sslGroup);
    this._sslCrestGroup = sslGroup;

    const sslInteractable = {
      stationType: 'trophy',
      name: 'Stemma Supersonic Legend (SSL)',
      getPrompt: (_gs, isTouch = false) =>
        isTouch
          ? '🌟 Stemma SSL · Rocket League (+25% permanente su RL)'
          : '🌟 Stemma Supersonic Legend (SSL) · Grado massimo su Rocket League (+25% permanente) · [E] Dettagli',
      interact: (gs) =>
        gs?.notify?.(
          '🌟 Stemma Supersonic Legend (SSL): conquistato sul campo su Rocket League! Garantisce +25% permanente sulle vincite RL.',
          'info'
        ),
    };
    for (const mesh of [sslFrame, sslFace]) {
      mesh.userData.interactable = sslInteractable;
      this.interactableMeshes.push(mesh);
    }

    // 7. Armadio & Specchio del Berò 3D (Parete Nord-Est vuota: 3.05, 0, 6.82 — guarda +Z in Camera!)
    // Zero sovrapposizioni: porta finisce a x = 1.77, mini-frigo a (4.5, 8.2), PC desk a z >= 9.15.
    const wardrobe = new THREE.Group();
    wardrobe.position.set(3.05, 0, 6.82);

    const wWoodMat = new THREE.MeshStandardMaterial({
      color: 0x2c1a2e,
      roughness: 0.45,
      metalness: 0.18,
      flatShading: true,
    });
    const wTrimMat = new THREE.MeshStandardMaterial({
      color: 0xf4c44e,
      emissive: 0x7c4a00,
      emissiveIntensity: 0.35,
      metalness: 0.88,
      roughness: 0.2,
    });
    const wMirrorMat = new THREE.MeshStandardMaterial({
      color: 0xdbeafe,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.28,
      metalness: 0.92,
      roughness: 0.08,
    });

    const wBody = new THREE.Mesh(new THREE.BoxGeometry(1.48, 2.24, 0.52), wWoodMat);
    wBody.position.y = 1.12;
    wBody.castShadow = true;
    wBody.receiveShadow = true;
    const wCrown = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.1, 0.6), wWoodMat);
    wCrown.position.y = 2.29;
    const wTrimTop = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.04, 0.56), wTrimMat);
    wTrimTop.position.y = 2.22;
    const wDoorSeam = new THREE.Mesh(
      new THREE.BoxGeometry(0.025, 2.08, 0.02),
      new THREE.MeshStandardMaterial({ color: 0x120a18 })
    );
    wDoorSeam.position.set(0, 1.12, 0.265);

    const wMirrorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.74, 0.03), wTrimMat);
    wMirrorFrame.position.set(-0.34, 1.16, 0.265);
    const wMirror = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 1.66), wMirrorMat);
    wMirror.position.set(-0.34, 1.16, 0.283);

    const wHandleL = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.34, 8), wTrimMat);
    wHandleL.position.set(-0.07, 1.12, 0.29);
    const wHandleR = wHandleL.clone();
    wHandleR.position.x = 0.07;

    const wPlaqueTex = createDoorSignTexture('👔 ARMADIO DEL BERÒ', 'OUTFIT · CAPPELLI · PET 3D', '#f4c44e');
    const wPlaque = new THREE.Mesh(
      new THREE.BoxGeometry(1.36, 0.28, 0.05),
      new THREE.MeshStandardMaterial({
        map: wPlaqueTex,
        emissive: 0xffffff,
        emissiveMap: wPlaqueTex,
        emissiveIntensity: 0.45,
      })
    );
    wPlaque.position.set(0, 2.5, 0.22);

    wardrobe.add(wBody, wCrown, wTrimTop, wDoorSeam, wMirrorFrame, wMirror, wHandleL, wHandleR, wPlaque);
    wardrobe.visible = false;
    this.group.add(wardrobe);
    this._wardrobeGroup = wardrobe;

    const wardrobeInteractable = {
      stationType: 'wardrobe',
      name: 'Armadio del Berò',
      getPrompt: (gameState, isTouch = false) => {
        if (gameState.isJuventusMatchActive?.()) {
          return '⚫⚪ Gioca la Juventus, corri alla TV!';
        }
        return isTouch
          ? '👔 Armadio del Berò · Cambia Look 3D'
          : '[E] o [Click] 👔 Apri Armadio & Specchio del Berò (Stile Avatar 3D)';
      },
      interact: () => this.callbacks.onOpenWardrobe?.(),
    };
    for (const mesh of [wBody, wMirrorFrame, wMirror, wPlaque]) {
      mesh.userData.interactable = wardrobeInteractable;
      this.interactableMeshes.push(mesh);
    }

    this.colliders.push({
      minX: 2.28,
      maxX: 3.82,
      minZ: 6.52,
      maxZ: 7.16,
    });
  }

  _buildAviatorCabinet() {
    // === CABINATO AVIATOR DEL BERÒ (Parete Ovest, tra TV e letto: -5.0, 0, 8.6 — guarda +X) ===
    // Sempre presente: Aviator è un gioco fisso, senza limite giornaliero.
    const cab = new THREE.Group();
    cab.position.set(-5.0, 0, 8.6);
    cab.rotation.y = Math.PI / 2;

    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x9b1c2c, roughness: 0.42, metalness: 0.2, flatShading: true });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x14161d, roughness: 0.6, flatShading: true });
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xf4c44e,
      emissive: 0x7c4a00,
      emissiveIntensity: 0.4,
      metalness: 0.85,
      roughness: 0.22,
    });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.62, 0.6), bodyMat);
    body.position.y = 0.81;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.08, 0.34), darkMat);
    panel.position.set(0, 1.0, 0.36);
    panel.rotation.x = 0.28;
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 8), darkMat);
    stick.position.set(-0.16, 1.1, 0.38);
    const knob = new THREE.Mesh(
      new THREE.SphereGeometry(0.04, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xff3b5c, emissive: 0x660015, roughness: 0.3 })
    );
    knob.position.set(-0.16, 1.17, 0.38);
    const cashBtn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 0.03, 16),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x15803d, emissiveIntensity: 0.9 })
    );
    cashBtn.position.set(0.14, 1.07, 0.38);
    cashBtn.rotation.x = 0.28;

    // Schermo con l'aeroplanino rosso disegnato su canvas
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 192);
    g.addColorStop(0, '#0b1020');
    g.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 192);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    for (let x = 0; x <= 256; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 192);
      ctx.stroke();
    }
    ctx.strokeStyle = '#ff3b5c';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(16, 170);
    ctx.quadraticCurveTo(150, 160, 200, 60);
    ctx.stroke();
    ctx.fillStyle = '#ff3b5c';
    ctx.beginPath();
    ctx.moveTo(228, 44);
    ctx.lineTo(192, 56);
    ctx.lineTo(200, 70);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('AVIATOR', 128, 40);
    const screenTex = new THREE.CanvasTexture(canvas);
    screenTex.colorSpace = THREE.SRGBColorSpace;
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.56, 0.42),
      new THREE.MeshStandardMaterial({ map: screenTex, emissive: 0xffffff, emissiveMap: screenTex, emissiveIntensity: 0.85 })
    );
    screen.position.set(0, 1.34, 0.305);

    const marquee = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.16, 0.5), trimMat);
    marquee.position.set(0, 1.7, 0.02);

    cab.add(body, panel, stick, knob, cashBtn, screen, marquee);
    for (const m of cab.children) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
    this.group.add(cab);

    const aviatorInteractable = {
      stationType: 'aviator',
      name: 'Cabinato Aviator del Berò',
      getPrompt: (gameState, isTouch = false) => {
        const info = gameState.getGameRankInfo?.('aviator');
        const rank = info ? ` · Rank ${info.rank}` : '';
        return isTouch ? `✈️ Aviator${rank}` : `[E] o [Click] ✈️ Gioca ad Aviator${rank}`;
      },
      interact: () => this.callbacks.onOpenAviator?.(),
    };
    for (const mesh of cab.children) {
      mesh.userData.interactable = aviatorInteractable;
      this.interactableMeshes.push(mesh);
    }

    this.colliders.push({
      minX: -5.45,
      maxX: -4.55,
      minZ: 8.2,
      maxZ: 9.0,
    });
  }

  _buildPrestigeTrophies() {
    // === ESPOSITORE TROFEI & STATUE VICINO ALLA FINESTRA (Parete Ovest Sud: -4.95, 0, 13.52) ===
    // Si sblocca in automatico non appena il giocatore possiede almeno 1 statua o trofeo!
    // Zero sovrapposizioni: letto finisce a z = 12.45, finestra a z in [10.3..12.5], mensola Sud a x >= -2.55.
    const cabinet = new THREE.Group();
    cabinet.position.set(-4.95, 0, 13.52);
    cabinet.rotation.y = Math.PI / 2; // +Z locale guarda verso +X (dentro la Camera!)

    const woodMat = new THREE.MeshStandardMaterial({
      color: 0x24152e,
      roughness: 0.45,
      metalness: 0.25,
      flatShading: true,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffd54f,
      emissive: 0x8a5800,
      emissiveIntensity: 0.38,
      roughness: 0.18,
      metalness: 0.92,
    });
    const marbleMat = new THREE.MeshStandardMaterial({
      color: 0x1b132b,
      roughness: 0.35,
      metalness: 0.3,
    });
    const velvetMat = new THREE.MeshStandardMaterial({
      color: 0x8f1833,
      roughness: 0.85,
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xcbeeff,
      roughness: 0.08,
      metalness: 0.25,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    });
    const gemRedMat = new THREE.MeshStandardMaterial({
      color: 0xff2a55,
      emissive: 0xb91c1c,
      emissiveIntensity: 0.8,
      roughness: 0.1,
    });
    const gemBlueMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.8,
      roughness: 0.1,
    });

    // Mobiletto base + schienale + 2 ripiani in velluto bordeaux + teca in vetro e ottone
    const cabBase = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.54, 0.56), woodMat);
    cabBase.position.set(0, 0.27, 0);
    cabBase.castShadow = true;
    cabBase.receiveShadow = true;
    cabinet.add(cabBase);

    const lowerVelvet = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.03, 0.48), velvetMat);
    lowerVelvet.position.set(0, 0.555, 0);
    cabinet.add(lowerVelvet);

    const upperShelf = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.05, 0.48), woodMat);
    upperShelf.position.set(0, 1.12, 0);
    cabinet.add(upperShelf);

    const upperVelvet = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.025, 0.46), velvetMat);
    upperVelvet.position.set(0, 1.155, 0);
    cabinet.add(upperVelvet);

    const backBoard = new THREE.Mesh(new THREE.BoxGeometry(1.62, 1.32, 0.05), marbleMat);
    backBoard.position.set(0, 1.2, -0.25);
    cabinet.add(backBoard);

    const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 0.6), woodMat);
    cabRoof.position.set(0, 1.84, 0);
    cabRoof.castShadow = true;
    cabinet.add(cabRoof);

    // 4 montanti dorati della vetrina
    for (const [px, pz] of [
      [-0.78, -0.24],
      [0.78, -0.24],
      [-0.78, 0.24],
      [0.78, 0.24],
    ]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.32, 0.05), goldMat);
      post.position.set(px, 1.2, pz);
      cabinet.add(post);
    }

    // Vetri trasparenti della teca
    const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.52, 1.26), glassMat);
    frontGlass.position.set(0, 1.2, 0.26);
    const leftGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 1.26), glassMat);
    leftGlass.position.set(-0.8, 1.2, 0);
    leftGlass.rotation.y = -Math.PI / 2;
    const rightGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 1.26), glassMat);
    rightGlass.position.set(0.8, 1.2, 0);
    rightGlass.rotation.y = Math.PI / 2;
    cabinet.add(frontGlass, leftGlass, rightGlass);

    // Targhetta dorata in cima alla vetrina
    const plaqueTex = createDoorSignTexture('🏆 ESPOSITORE TROFEI', 'STATUE & PREMI DEL BERÒ', '#f4c44e');
    const plaque = new THREE.Mesh(
      new THREE.BoxGeometry(1.36, 0.28, 0.05),
      new THREE.MeshStandardMaterial({
        map: plaqueTex,
        emissive: 0xffffff,
        emissiveMap: plaqueTex,
        emissiveIntensity: 0.48,
      })
    );
    plaque.position.set(0, 2.02, 0.16);
    cabinet.add(plaque);

    // Faretto caldo interno vetrina
    const spotLight = new THREE.PointLight(0xffdf80, 9, 5.0, 1.6);
    spotLight.position.set(0, 1.72, 0.12);
    cabinet.add(spotLight);

    const trophyHitboxMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const attachTrophyTooltip = (targetGroup, hitW, hitH, hitD, hitY, meta) => {
      const hitMesh = new THREE.Mesh(new THREE.BoxGeometry(hitW, hitH, hitD), trophyHitboxMat);
      hitMesh.position.set(0, hitY, 0);
      targetGroup.add(hitMesh);

      const interactable = {
        stationType: 'trophy',
        name: meta.name,
        getPrompt: (_gs, isTouch = false) =>
          isTouch
            ? `${meta.icon} ${meta.name} · ${meta.summary}`
            : `${meta.icon} ${meta.name} — ${meta.summary} · [E] Dettagli`,
        interact: (gs) => gs?.notify?.(`${meta.icon} ${meta.name}: ${meta.detail}`, 'info'),
      };

      targetGroup.traverse((child) => {
        if (child.isMesh) {
          child.userData.interactable = interactable;
          this.interactableMeshes.push(child);
        }
      });
    };

    // === RIPIANO SUPERIORE (y = 1.17): STATUE PRESTIGIO & ENDGAME ===
    // 1. Statuetta 3D del Polpo d'Oro (Prestigio ⭐1) — baia sinistra (-0.50)
    const polpo = new THREE.Group();
    polpo.position.set(-0.5, 1.17, 0);
    const pBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.06, 12), marbleMat);
    pBase.position.y = 0.03;
    const pHead = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), goldMat);
    pHead.position.y = 0.2;
    pHead.scale.set(1, 1.18, 1);
    polpo.add(pBase, pHead);

    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      const tent = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.01, 0.14, 6), goldMat);
      tent.position.set(Math.cos(a) * 0.1, 0.1, Math.sin(a) * 0.1);
      tent.rotation.z = -Math.cos(a) * 0.65;
      tent.rotation.x = Math.sin(a) * 0.65;
      polpo.add(tent);
    }
    for (const ex of [-0.04, 0.04]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), gemBlueMat);
      eye.position.set(ex, 0.19, 0.1);
      polpo.add(eye);
    }
    polpo.visible = false;
    cabinet.add(polpo);
    this._prestigePolpoGroup = polpo;
    attachTrophyTooltip(polpo, 0.44, 0.5, 0.42, 0.24, {
      icon: '🐙',
      name: "Statuetta del Polpo d'Oro",
      summary: 'Prestigio ⭐1 · 0% commissioni PolpoCoin',
      detail: 'Sbloccata al Prestigio 1! Elimina per sempre le commissioni di compravendita su PolpoCoin.',
    });

    // 2. Corona Reale 3D Fluttuante (Prestigio ⭐⭐⭐⭐⭐ 5) — baia centrale (0.0)
    const crownPed = new THREE.Group();
    crownPed.position.set(0.0, 1.17, 0);
    const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.07, 12), velvetMat);
    cushion.position.y = 0.035;
    crownPed.add(cushion);

    const crownPivot = new THREE.Group();
    crownPivot.position.y = 0.24;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.135, 0.095, 16, 1, true), goldMat);
    crownPivot.add(band);
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.11, 4), goldMat);
      spike.position.set(Math.cos(a) * 0.14, 0.085, Math.sin(a) * 0.14);
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), i % 2 === 0 ? gemRedMat : gemBlueMat);
      gem.position.set(Math.cos(a) * 0.155, 0.0, Math.sin(a) * 0.155);
      crownPivot.add(spike, gem);
    }
    crownPed.add(crownPivot);
    crownPed.visible = false;
    cabinet.add(crownPed);
    this._prestigeCrownGroup = crownPed;
    this._prestigeCrownPivot = crownPivot;
    attachTrophyTooltip(crownPed, 0.44, 0.5, 0.42, 0.24, {
      icon: '👑',
      name: 'Corona Reale del Berò',
      summary: 'Prestigio ⭐3 · 02:00 ogni sera & Nottata senza malus',
      detail: 'Sbloccata al Prestigio 3! Puoi stare sveglio fino alle 02:00 tutte le sere e fare Nottata senza malus morale.',
    });

    // 3. Mini-Statua d'Oro del Berò (Endgame gold_statue) — baia destra (+0.50)
    const miniStatue = new THREE.Group();
    miniStatue.position.set(0.5, 1.17, 0);
    const msBase = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.06, 8), marbleMat);
    msBase.position.y = 0.03;
    const msTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.22, 8), goldMat);
    msTorso.position.y = 0.17;
    const msHead = new THREE.Mesh(new THREE.IcosahedronGeometry(0.065, 1), goldMat);
    msHead.position.y = 0.34;
    const msCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.042, 0.05, 6), goldMat);
    msCrown.position.y = 0.42;
    const msHalo = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.012, 6, 16), goldMat);
    msHalo.position.set(0, 0.34, -0.04);
    miniStatue.add(msBase, msTorso, msHead, msCrown, msHalo);
    miniStatue.visible = false;
    cabinet.add(miniStatue);
    this._miniGoldStatueGroup = miniStatue;
    attachTrophyTooltip(miniStatue, 0.44, 0.52, 0.42, 0.26, {
      icon: '🗿',
      name: "Statua d'Oro del Berò",
      summary: 'Premio Endgame Leggendario · +10% vincite',
      detail: 'Miniatura ufficiale della statua monumentale in oro massiccio del Berò (+10% su tutte le vincite).',
    });

    // === RIPIANO INFERIORE (y = 0.58): I 4 TROFEI DELLO SHOP (spostati via dal centro della Cucina!) ===
    const ciabattaGroup = new THREE.Group();
    ciabattaGroup.position.set(-0.54, 0.64, 0);
    const ciabatta = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.1, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, flatShading: true })
    );
    ciabattaGroup.add(ciabatta);
    ciabattaGroup.visible = false;
    cabinet.add(ciabattaGroup);
    this._trophyMeshes.set('ciabatte', ciabattaGroup);
    attachTrophyTooltip(ciabattaGroup, 0.32, 0.36, 0.38, 0.08, {
      icon: '🩴',
      name: 'Ciabatte Deluxe del Berò',
      summary: 'Trofeo Negozio · +4% vincite',
      detail: 'Le leggendarie Ciabatte Deluxe in memory foam: comfort supremo in casa e +4% sulle vincite.',
    });

    const pillowGroup = new THREE.Group();
    pillowGroup.position.set(-0.18, 0.65, 0);
    const pillow = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.12, 0.22),
      new THREE.MeshStandardMaterial({ color: 0xe63946, flatShading: true })
    );
    pillowGroup.add(pillow);
    pillowGroup.visible = false;
    cabinet.add(pillowGroup);
    this._trophyMeshes.set('sedia-oro', pillowGroup);
    attachTrophyTooltip(pillowGroup, 0.32, 0.36, 0.38, 0.08, {
      icon: '💺',
      name: "Cuscino Sedia Ergonomica d'Oro",
      summary: 'Trofeo Negozio · +6% vincite',
      detail: 'Trofeo dedicato alla postazione del Berò: schiena dritta in ranked e +6% sulle vincite.',
    });

    const padella = new THREE.Group();
    const panBody = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.05, 10), goldMat);
    const panHandle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.2), goldMat);
    panHandle.position.z = 0.16;
    padella.add(panBody, panHandle);
    padella.position.set(0.18, 0.66, 0);
    padella.rotation.x = -0.35;
    padella.visible = false;
    cabinet.add(padella);
    this._trophyMeshes.set('padella', padella);
    attachTrophyTooltip(padella, 0.32, 0.36, 0.38, 0.06, {
      icon: '🍳',
      name: "Padella d'Oro della Friggitora",
      summary: 'Trofeo Negozio · +8% vincite',
      detail: 'Forse il cimelio più sacro della casa: benedetta dall’olio bollente, garantisce +8% sulle vincite.',
    });

    const diplomaGroup = new THREE.Group();
    diplomaGroup.position.set(0.54, 0.72, 0);
    const diploma = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), goldMat);
    diplomaGroup.add(diploma);
    diplomaGroup.visible = false;
    cabinet.add(diplomaGroup);
    this._trophyMeshes.set('diploma', diplomaGroup);
    attachTrophyTooltip(diplomaGroup, 0.32, 0.38, 0.38, 0.02, {
      icon: '🎓',
      name: 'Diploma Supremo del Berò',
      summary: 'Trofeo Negozio · +10% vincite',
      detail: 'Laurea ad honorem in Pronostici & Menù della Friggitora: +10% fisso sulle vincite.',
    });

    cabinet.visible = false;
    this.group.add(cabinet);
    this._trophyCabinetGroup = cabinet;

    // Collider compatto nell'angolo Sud-Ovest (fuori dal passaggio centrale e dal letto!)
    this.colliders.push({
      minX: -5.35,
      maxX: -4.55,
      minZ: 12.62,
      maxZ: 14.42,
    });

    // === STELE OLOGRAFICA DEL PATRON (Ascensione 🔱 I+) nell'angolo Sud-Est libero (3.25, 0, 13.75) ===
    const stele = new THREE.Group();
    // v5.68.0: volante in alto a destra dell'Angolo Console (prima a terra davanti alle console)
    stele.position.set(4.98, 1.18, 14.0);
    stele.scale.setScalar(0.72);
    const steleBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.72, 8), marbleMat);
    steleBase.position.y = 0.36;
    steleBase.castShadow = true;
    const steleRim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.035, 6, 16), goldMat);
    steleRim.rotation.x = Math.PI / 2;
    steleRim.position.y = 0.73;
    // Senza piedistallo: la Stele galleggia.
    steleBase.visible = false;
    steleRim.visible = false;
    stele.add(steleBase, steleRim);

    const crystalMat = new THREE.MeshStandardMaterial({
      color: 0xffe066,
      emissive: 0x38e8ff,
      emissiveIntensity: 0.75,
      metalness: 0.85,
      roughness: 0.12,
    });
    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), crystalMat);
    crystal.scale.set(0.85, 1.5, 0.85);
    crystal.position.y = 1.38;
    stele.add(crystal);
    this._patronSteleCrystal = crystal;

    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.018, 6, 20), goldMat);
    ring1.position.y = 1.38;
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.014, 6, 20), gemBlueMat);
    ring2.position.y = 1.38;
    ring2.rotation.x = Math.PI / 3;
    stele.add(ring1, ring2);
    this._patronSteleRings = [ring1, ring2];

    // v5.97.0: modellini dei Mega-Acquisti di secondo livello che girano intorno al cristallo (solo emissivi).
    const orbit = new THREE.Group();
    orbit.position.y = 1.38;
    stele.add(orbit);
    this._patronOrbit = orbit;
    this._patronEmblems = {};
    const em = (hex) => new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.65, metalness: 0.6, roughness: 0.3, flatShading: true });
    const fleet = new THREE.Group(); // tre scafi
    for (let i = 0; i < 3; i += 1) {
      const hull = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.06), em(0xf8fafc));
      hull.position.set((i - 1) * 0.05, (i % 2) * 0.05, (i - 1) * 0.04);
      const sail = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.1, 3), em(0x38bdf8));
      sail.position.set(hull.position.x, hull.position.y + 0.07, hull.position.z);
      fleet.add(hull, sail);
    }
    const chain = new THREE.Group(); // cappello da chef
    const hatBase = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 10), em(0xffffff));
    const hatTop = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), em(0xfff7ed));
    hatTop.position.y = 0.07;
    chain.add(hatBase, hatTop);
    const curva = new THREE.Group(); // scudo bianconero
    const shieldW = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.15, 0.02), em(0xf5f5f5));
    shieldW.position.x = -0.03;
    const shieldB = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.15, 0.02), em(0x111111));
    shieldB.position.x = 0.03;
    curva.add(shieldW, shieldB);
    const crown = new THREE.Group(); // corona
    const crownBand = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 12, 1, true), em(0xfacc15));
    crown.add(crownBand);
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.06, 4), em(0xfde047));
      tip.position.set(Math.cos(a) * 0.07, 0.05, Math.sin(a) * 0.07);
      crown.add(tip);
    }
    const emblems = { viareggio_fleet: fleet, friggitora_chain: chain, juve_curva: curva, versilia_crown: crown };
    Object.values(emblems).forEach((g, i) => {
      const a = (i / 4) * Math.PI * 2;
      g.position.set(Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62);
      g.visible = false;
      orbit.add(g);
    });
    this._patronEmblems = emblems;

    const steleLight = new THREE.PointLight(0x38e8ff, 12, 6.0, 1.5);
    steleLight.position.y = 1.45;
    stele.add(steleLight);

    stele.visible = false;
    this.group.add(stele);
    this._patronSteleGroup = stele;
    attachTrophyTooltip(stele, 0.95, 1.9, 0.95, 0.95, {
      icon: '🔱',
      name: 'Stele Olografica del Patron',
      summary: 'Ascensione 🔱 I+ · Reliquia Eterna del Casinò',
      detail: 'Simbolo del Grado di Ascensione del Patron: testimonia il superamento del Prestigio 5 e i talenti eterni sbloccati!',
    });
  }

  setWindowSkyColor(color) {
    if (this._windowSkyMat) {
      this._windowSkyMat.color.copy(color);
    }
  }

  /**
   * 🏆 Vetrina del Campione (v5.73.0): due mensole sotto quella dei souvenir (muro Sud, x −2,55…−0,05),
   * 7 pezzi a mensola, visibili solo se comprati. Solo emissivi, nessuna luce nuova.
   */
  _buildShowcase() {
    const S = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: 0.55, flatShading: true });
    const goldEdge = new THREE.MeshStandardMaterial({ color: 0xf4c44e, metalness: 0.8, roughness: 0.25, emissive: 0x6b4a10, emissiveIntensity: 0.35 });
    const led = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x9b7bff, emissiveIntensity: 1.4 });
    const parts = [];
    const shelfYs = [0.95, 0.56];
    for (const y of shelfYs) {
      const board = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.06, 0.32), wood);
      board.position.set(-1.3, y, 14.3);
      const edge = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.025, 0.02), goldEdge);
      edge.position.set(-1.3, y + 0.005, 14.135);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.012, 0.02), led);
      strip.position.set(-1.3, y - 0.036, 14.2);
      S.add(board, edge, strip);
      parts.push(board, edge);
    }
    // Montanti laterali dorati che tengono le tre mensole (anche quella dei souvenir)
    for (const x of [-2.57, -0.03]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.95, 0.3), goldEdge);
      post.position.set(x, 0.88, 14.31);
      S.add(post);
      parts.push(post);
    }

    const M = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.45, flatShading: true, ...extra });
    const glow = (color, k = 1) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: k, roughness: 0.3 });
    const box = (w, h, d, mat, x = 0, y = 0, z = 0) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      return m;
    };
    const cyl = (rt, rb, h, mat, x = 0, y = 0, z = 0, seg = 8) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
      m.position.set(x, y, z);
      return m;
    };
    const ball = (r, mat, x = 0, y = 0, z = 0) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), mat);
      m.position.set(x, y, z);
      return m;
    };
    const base = (g, color = 0x111111) => g.add(cyl(0.075, 0.08, 0.02, M(color, { metalness: 0.5 }), 0, 0.01, 0, 12));
    // Statuetta: base, gambe, corpo, testa, capelli (spikes = punte)
    const figure = ({ body, legs, skin = 0xf1c27d, hair, spikes = 0, cloak = null, hood = null, aura = null, extra = null }) => {
      const g = new THREE.Group();
      base(g);
      g.add(box(0.03, 0.09, 0.03, M(legs), -0.022, 0.065, 0));
      g.add(box(0.03, 0.09, 0.03, M(legs), 0.022, 0.065, 0));
      g.add(box(0.08, 0.1, 0.05, M(body), 0, 0.16, 0));
      g.add(box(0.022, 0.09, 0.022, M(body), -0.052, 0.16, 0));
      g.add(box(0.022, 0.09, 0.022, M(body), 0.052, 0.16, 0));
      if (cloak) g.add(box(0.1, 0.16, 0.015, M(cloak), 0, 0.13, 0.03));
      g.add(ball(0.04, M(skin), 0, 0.245, 0));
      if (hood) {
        const h = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.09, 8), M(hood));
        h.position.set(0, 0.27, 0.005);
        g.add(h);
      } else if (hair != null) {
        g.add(ball(0.042, M(hair, spikes ? { emissive: hair, emissiveIntensity: aura ? 0.6 : 0.1 } : {}), 0, 0.258, 0.006));
        for (let i = 0; i < spikes; i += 1) {
          const a = (i / spikes) * Math.PI * 2;
          const sp = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.06, 5), M(hair, aura ? { emissive: hair, emissiveIntensity: 0.6 } : {}));
          sp.position.set(Math.cos(a) * 0.03, 0.29, Math.sin(a) * 0.03 + 0.01);
          sp.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6);
          g.add(sp);
        }
      }
      if (aura) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.008, 6, 18), glow(aura, 1.3));
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.03;
        g.add(ring);
      }
      if (extra) extra(g);
      return g;
    };

    const builders = {
      thor_hammer: () => {
        const g = new THREE.Group();
        base(g, 0x1f2937);
        g.add(box(0.15, 0.08, 0.09, M(0x9ca3af, { metalness: 0.85, roughness: 0.25 }), 0, 0.06, 0));
        g.add(cyl(0.014, 0.014, 0.2, M(0x5b3a1e), 0, 0.2, 0));
        g.add(box(0.04, 0.02, 0.02, M(0x5b3a1e), 0, 0.31, 0));
        g.add(ball(0.012, glow(0x7dd3fc, 1.6), 0.08, 0.1, 0.05));
        return g;
      },
      helmet_hamilton: () => {
        const g = new THREE.Group();
        base(g);
        const shell = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 10), M(0xfacc15, { metalness: 0.4, roughness: 0.2 }));
        shell.scale.set(1, 1.05, 1.15);
        shell.position.y = 0.11;
        g.add(shell);
        g.add(box(0.15, 0.03, 0.02, M(0x7c3aed), 0, 0.15, 0.0));
        g.add(box(0.13, 0.04, 0.02, M(0x0f172a, { metalness: 0.9, roughness: 0.1 }), 0, 0.11, -0.1));
        return g;
      },
      helmet_leclerc: () => {
        const g = new THREE.Group();
        base(g);
        const shell = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 10), M(0xdc2626, { metalness: 0.4, roughness: 0.2 }));
        shell.scale.set(1, 1.05, 1.15);
        shell.position.y = 0.11;
        g.add(shell);
        g.add(box(0.17, 0.025, 0.02, M(0x1d4ed8), 0, 0.165, 0));
        g.add(box(0.17, 0.015, 0.02, M(0xffffff), 0, 0.145, 0));
        g.add(box(0.13, 0.04, 0.02, M(0x0f172a, { metalness: 0.9, roughness: 0.1 }), 0, 0.11, -0.1));
        return g;
      },
      tallneck: () => {
        const g = new THREE.Group();
        base(g, 0x374151);
        for (const [x, z] of [[-0.035, -0.03], [0.035, -0.03], [-0.035, 0.03], [0.035, 0.03]]) g.add(cyl(0.008, 0.01, 0.1, M(0x6b7280), x, 0.07, z, 5));
        g.add(box(0.1, 0.04, 0.08, M(0x4b5563), 0, 0.13, 0));
        g.add(cyl(0.012, 0.016, 0.2, M(0x9ca3af), 0, 0.25, 0, 6));
        g.add(cyl(0.06, 0.06, 0.018, M(0x374151, { metalness: 0.6 }), 0, 0.36, 0, 14));
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.006, 6, 16), glow(0x38bdf8, 1.5));
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.37;
        g.add(ring);
        return g;
      },
      batmobile: () => {
        const g = new THREE.Group();
        const dark = M(0x111214, { metalness: 0.5, roughness: 0.5 });
        g.add(box(0.11, 0.035, 0.26, dark, 0, 0.05, 0));
        const nose = box(0.09, 0.03, 0.08, dark, 0, 0.075, -0.1);
        nose.rotation.x = 0.35;
        g.add(nose);
        g.add(box(0.08, 0.04, 0.1, dark, 0, 0.085, 0.03));
        g.add(box(0.012, 0.035, 0.06, dark, -0.045, 0.09, 0.11));
        g.add(box(0.012, 0.035, 0.06, dark, 0.045, 0.09, 0.11));
        const tire = M(0x050505);
        for (const [x, z, r] of [[-0.07, -0.08, 0.03], [0.07, -0.08, 0.03], [-0.075, 0.08, 0.042], [0.075, 0.08, 0.042]]) {
          const w = cyl(r, r, 0.035, tire, x, r, z, 10);
          w.rotation.z = Math.PI / 2;
          g.add(w);
        }
        g.add(box(0.03, 0.012, 0.01, glow(0xf97316, 1.2), 0, 0.06, 0.131));
        return g;
      },
      fig_minato: () => figure({ body: 0x2f5d3a, legs: 0x1e3a8a, hair: 0xfde047, spikes: 6, cloak: 0xf8fafc }),
      fig_naruto: () => figure({ body: 0xf97316, legs: 0xf97316, hair: 0xfacc15, spikes: 7, extra: (g) => g.add(box(0.085, 0.012, 0.01, M(0x94a3b8, { metalness: 0.8 }), 0, 0.262, -0.04)) }),
      fig_sololeveling: () =>
        figure({ body: 0x111111, legs: 0x111111, hair: 0x0b0b0b, cloak: 0x1f1f2e, aura: 0x8b5cf6, extra: (g) => { g.add(ball(0.007, glow(0xa855f7, 2), -0.014, 0.25, -0.036)); g.add(ball(0.007, glow(0xa855f7, 2), 0.014, 0.25, -0.036)); } }),
      fig_kakashi: () =>
        figure({ body: 0x3f6212, legs: 0x1e3a8a, hair: 0xd1d5db, spikes: 4, extra: (g) => { g.add(box(0.07, 0.03, 0.01, M(0x1e3a8a), 0, 0.23, -0.036)); g.add(box(0.035, 0.045, 0.012, M(0xf97316), 0.06, 0.18, -0.03)); } }),
      fig_goku: () => figure({ body: 0xf97316, legs: 0xf97316, hair: 0xfacc15, spikes: 8, aura: 0xfde047, extra: (g) => g.add(box(0.082, 0.018, 0.052, M(0x1d4ed8), 0, 0.12, 0)) }),
      funko_pop: () => {
        const g = new THREE.Group();
        g.add(box(0.13, 0.19, 0.11, M(0x1e3a8a, { emissive: 0x1e3a8a, emissiveIntensity: 0.2 }), 0.06, 0.095, 0.02));
        g.add(box(0.11, 0.15, 0.005, M(0xbfdbfe, { transparent: true, opacity: 0.35 }), 0.06, 0.1, -0.035));
        const pop = new THREE.Group();
        pop.position.set(-0.06, 0, 0);
        pop.add(box(0.05, 0.07, 0.04, M(0x16a34a), 0, 0.035, 0));
        pop.add(box(0.1, 0.09, 0.085, M(0xf1c27d), 0, 0.115, 0));
        pop.add(box(0.105, 0.03, 0.09, M(0x3f2a1d), 0, 0.16, 0.002));
        pop.add(box(0.018, 0.022, 0.005, M(0x000000), -0.022, 0.115, -0.044));
        pop.add(box(0.018, 0.022, 0.005, M(0x000000), 0.022, 0.115, -0.044));
        g.add(pop);
        return g;
      },
      fig_ezio: () => figure({ body: 0xf8fafc, legs: 0x334155, hood: 0xf1f5f9, cloak: 0xb91c1c, extra: (g) => g.add(box(0.085, 0.02, 0.055, M(0xb91c1c), 0, 0.14, 0)) }),
      fig_altair: () => figure({ body: 0xe5e7eb, legs: 0xd1d5db, hood: 0xe5e7eb, extra: (g) => { g.add(box(0.085, 0.02, 0.055, M(0x7f1d1d), 0, 0.14, 0)); g.add(box(0.008, 0.05, 0.008, M(0xcbd5e1, { metalness: 0.9 }), -0.065, 0.11, -0.01)); } }),
      sl_dagger: () => {
        const g = new THREE.Group();
        g.add(box(0.16, 0.02, 0.07, M(0x1f2937), 0, 0.01, 0));
        g.add(box(0.012, 0.06, 0.012, M(0x1f2937), -0.05, 0.05, 0));
        g.add(box(0.012, 0.06, 0.012, M(0x1f2937), 0.05, 0.05, 0));
        const knife = new THREE.Group();
        knife.position.y = 0.09;
        knife.rotation.z = 0.08;
        knife.add(box(0.16, 0.022, 0.006, glow(0x4c1d95, 0.9), 0.03, 0, 0));
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.04, 4), glow(0x6d28d9, 1));
        tip.rotation.z = -Math.PI / 2;
        tip.position.x = 0.13;
        knife.add(tip);
        knife.add(box(0.012, 0.045, 0.012, M(0x111111), -0.055, 0, 0));
        knife.add(box(0.06, 0.016, 0.014, M(0x111111), -0.09, 0, 0));
        g.add(knife);
        return g;
      },
    };

    SHOWCASE_ITEMS.forEach((it, i) => {
      const build = builders[it.id];
      if (!build) return;
      const row = Math.floor(i / 7);
      const col = i % 7;
      const g = build();
      g.position.set(-2.32 + col * 0.34, shelfYs[row] + 0.03, 14.28);
      // i modelli hanno il davanti verso −Z: guardano già la stanza
      g.visible = false;
      S.add(g);
      this._showcaseMeshes.set(it.id, g);
    });

    const interactable = {
      stationType: 'showcase',
      name: 'Vetrina del Campione',
      getPrompt: (gameState, isTouch = false) => {
        const n = gameState.showcaseOwned?.length || 0;
        const tail = `${n}/${SHOWCASE_ITEMS.length}${n ? ` · +${gameState.getShowcaseBonusPct?.() || 0}% bonus totale` : ''}`;
        return isTouch ? `🏆 Vetrina del Campione · ${tail}` : `[E] o [Click] 🏆 Vetrina del Campione (${tail})`;
      },
      interact: () => this.callbacks.onOpenShowcase?.(),
    };
    for (const m of parts) {
      m.userData.interactable = interactable;
      this.interactableMeshes.push(m);
    }
    this.group.add(S);
  }

  syncConsoles(gameState) {
    if (!gameState) return;
    for (const [id, mesh] of this._showcaseMeshes.entries()) {
      mesh.visible = Boolean(gameState.hasShowcaseItem?.(id));
    }
    for (const [id, mesh] of this._consoleMeshes.entries()) {
      mesh.visible = gameState.hasConsole(id);
    }
    for (const [id, mesh] of this._upgradeMeshes.entries()) {
      mesh.visible =
        id === 'minifridge'
          ? Boolean(gameState.hasRoomUpgrade(id) || gameState.hasKongStrongUnlocked?.())
          : gameState.hasRoomUpgrade(id);
    }
    if (this._baseTvGroup) {
      this._baseTvGroup.visible = !gameState.hasRoomUpgrade('tv85');
    }
    for (const [id, mesh] of this._endgameMeshes.entries()) {
      mesh.visible = gameState.hasEndgameUpgrade(id);
    }
    for (const [id, mesh] of this._souvenirMeshes.entries()) {
      mesh.visible = gameState.hasVacation(id);
    }
    if (this._cardStandMesh) {
      this._cardStandMesh.visible = gameState.getUniqueCardsCount() >= 6;
    }
    if (this._sslCrestGroup) {
      this._sslCrestGroup.visible = Boolean(gameState.rocketLeague?.reachedSsl);
    }
    const hasPolpo = gameState.hasPrestige ? gameState.hasPrestige(1) : false;
    const hasCrown = gameState.hasPrestige ? gameState.hasPrestige(3) : false;
    const hasGoldStatue = Boolean(gameState.hasEndgameUpgrade?.('gold_statue'));
    let hasAnyShopTrophy = false;
    for (const [id, mesh] of this._trophyMeshes.entries()) {
      const owned = Boolean(gameState.hasTrophy?.(id));
      mesh.visible = owned;
      if (owned) hasAnyShopTrophy = true;
    }
    if (this._prestigePolpoGroup) {
      this._prestigePolpoGroup.visible = hasPolpo;
    }
    if (this._prestigeCrownGroup) {
      this._prestigeCrownGroup.visible = hasCrown;
    }
    if (this._miniGoldStatueGroup) {
      this._miniGoldStatueGroup.visible = hasGoldStatue;
    }
    // L'espositore vicino alla finestra si sblocca in automatico appena possiedi almeno 1 statua/trofeo!
    if (this._trophyCabinetGroup) {
      this._trophyCabinetGroup.visible = hasPolpo || hasCrown || hasGoldStatue || hasAnyShopTrophy;
    }
    if (this._patronSteleGroup) {
      this._patronSteleGroup.visible = Boolean(gameState.hasAscension?.(1));
    }
    for (const [id, g] of Object.entries(this._patronEmblems || {})) {
      g.visible = Boolean(gameState.patronPurchases?.includes?.(id));
    }
    if (this._radioGroup) {
      this._radioGroup.visible = Boolean(gameState.hasRadio);
    }
    if (this._wardrobeGroup) {
      this._wardrobeGroup.visible = Boolean(gameState.hasWardrobe);
    }
    if (this._acGroup) {
      this._acGroup.visible = Boolean(gameState.hasAcHeater);
      const isOn = Boolean(gameState.isAcHeaterActive?.());
      if (isOn !== this._acIsOn) {
        this._acIsOn = isOn;
        const tex = isOn ? this._acOnTex : this._acOffTex;
        if (this._acDisplayMat) {
          this._acDisplayMat.map = tex;
          this._acDisplayMat.emissiveMap = tex;
          this._acDisplayMat.emissiveIntensity = isOn ? 1.05 : 0.45;
          this._acDisplayMat.needsUpdate = true;
        }
        if (this._acThermDisplayMat) {
          this._acThermDisplayMat.map = tex;
          this._acThermDisplayMat.emissiveMap = tex;
          this._acThermDisplayMat.emissiveIntensity = isOn ? 1.05 : 0.45;
          this._acThermDisplayMat.needsUpdate = true;
        }
      }
      if (this._acHeatLight) {
        this._acHeatLight.intensity = isOn ? 9.5 : 0;
      }
    }
  }

  /**
   * v5.109.1: lo specchio disegna in un'immagine a parte, che vuole un'altra versione degli shader di ogni
   * materiale: compilarle tutte al primo sguardo faceva scattare il gioco (~100 ms). Qui si preparano in
   * background all'avvio, con l'immagine dello specchio come destinazione.
   */
  async warmUpMirror(renderer, scene, camera) {
    const m = this._mirrorGlass;
    if (!m || !renderer?.compileAsync) return;
    const rc = m.getReflectionCamera(camera);
    const prev = renderer.getRenderTarget();
    let job;
    renderer.setRenderTarget(m.getRenderTarget());
    try {
      job = renderer.compileAsync(scene, rc);
    } finally {
      renderer.setRenderTarget(prev);
    }
    await job;
    // Un disegno di prova dello specchio, visto da dove sta il riflesso di chi gli sta davanti:
    // carica subito oggetti e immagine dello specchio (altrimenti ~25 ms al primo sguardo).
    const rt = m.getRenderTarget();
    renderer.initRenderTarget?.(rt);
    rc.position.set(1.5, 1.6, 16.6);
    rc.lookAt(1.5, 1.4, 0);
    rc.updateMatrixWorld();
    const before = renderer.getRenderTarget();
    m.visible = false;
    try {
      renderer.setRenderTarget(rt);
      renderer.render(scene, rc);
    } finally {
      renderer.setRenderTarget(before);
      m.visible = true;
    }
  }

  update(dt, gameState) {
    this._time += dt;
    if (this._consoleTv) {
      this._consoleTv.acc += dt;
      if (this._consoleTv.acc >= 0.1 && screenReady(this._consoleTv.tex)) {
        this._consoleTv.acc = 0;
        this._drawConsoleTv(this._time);
      }
    }

    // Ventole RGB del PC da gaming che girano
    for (const fan of this._pcFans) {
      fan.rotation.z += dt * 7.5;
    }

    // Leggero ciclo colore RGB della postazione e del Tappeto LED
    const hue = (this._time * 0.08) % 1;
    for (const light of this._rgbLights) {
      light.color.setHSL(hue, 0.85, 0.55);
    }
    if (this._calLeds?.visible) {
      for (const l of this._calLedMats) l.mat.color.setHSL((this._time * 0.12 + l.off) % 1, 0.95, 0.55);
    }
    if (this._ledRugMat) {
      this._ledRugMat.color.setHSL((hue + 0.35) % 1, 0.9, 0.6);
      this._ledRugMat.emissive.setHSL((hue + 0.35) % 1, 0.9, 0.5);
    }

    // Sveglia lampeggiante sul comodino
    if (this._alarmMat) {
      this._alarmMat.emissiveIntensity = 0.8 + 0.8 * Math.sin(this._time * 4.5);
    }
    if (this._sslCrestMat && this._sslCrestGroup?.visible) {
      this._sslCrestMat.emissiveIntensity = 0.44 + 0.08 * Math.sin(this._time * 2.6);
    }
    if (this._trophyCabinetGroup?.visible) {
      if (this._prestigePolpoGroup?.visible) {
        this._prestigePolpoGroup.rotation.y += dt * 0.65;
      }
      if (this._prestigeCrownPivot && this._prestigeCrownGroup?.visible) {
        this._prestigeCrownPivot.rotation.y += dt * 1.1;
        this._prestigeCrownPivot.position.y = 0.24 + Math.sin(this._time * 2.4) * 0.04;
      }
      if (this._miniGoldStatueGroup?.visible) {
        this._miniGoldStatueGroup.rotation.y += dt * 0.55;
      }
      for (const mesh of this._trophyMeshes.values()) {
        if (mesh.visible) mesh.rotation.y += dt * 0.7;
      }
    }
    if (this._patronSteleGroup?.visible && this._patronSteleCrystal) {
      this._patronSteleCrystal.rotation.y += dt * 1.25;
      if (this._patronOrbit) this._patronOrbit.rotation.y -= dt * 0.55;
      this._patronSteleCrystal.position.y = 1.38 + Math.sin(this._time * 2.2) * 0.08;
      if (this._patronSteleRings[0]) {
        this._patronSteleRings[0].rotation.x += dt * 0.9;
        this._patronSteleRings[0].rotation.y += dt * 0.6;
      }
      if (this._patronSteleRings[1]) {
        this._patronSteleRings[1].rotation.z -= dt * 0.85;
        this._patronSteleRings[1].rotation.y -= dt * 0.5;
      }
    }
    if (this._radioGroup?.visible && this._radioDialMat && this._radioLedMat) {
      this._radioDialMat.emissiveIntensity = 1.0 + 0.25 * Math.sin(this._time * 3.8);
      this._radioLedMat.emissiveIntensity = 1.25 + 0.55 * Math.sin(this._time * 6.2);
    }
    if (this._acGroup?.visible && this._acFlap) {
      const targetRot = this._acIsOn ? 0.55 + 0.16 * Math.sin(this._time * 1.4) : 0.0;
      this._acFlap.rotation.x += (targetRot - this._acFlap.rotation.x) * Math.min(1, dt * 6);
    }

    // Segnalino 3D stile GTA San Andreas sul letto durante la fuga dal Babbo o INPS
    if (this._gtaMarker) {
      const alertActive = Boolean(gameState?.dadAlert?.active || gameState?.inpsAlert?.active);
      this._gtaMarker.visible = alertActive;
      if (alertActive) {
        if (this._gtaBeamMat) {
          this._gtaBeamMat.opacity = 0.34 + 0.18 * Math.sin(this._time * 8.0);
        }
        if (this._gtaArrow) {
          this._gtaArrow.position.y = 2.35 + 0.26 * Math.sin(this._time * 6.5);
          this._gtaArrow.rotation.y += dt * 3.2;
        }
      }
    }

    // Aggiorna tutti gli schermi dinamici (TV + 4 monitor PC)
    this._screens?.update(dt, gameState);

    // Segnalino 3D stile GTA alla TV quando gioca la Juventus (lo schermo TV mostra la partita LIVE coi colori reali!)
    const juveLive = Boolean(gameState?.isJuventusMatchActive?.());
    if (this._juveMarker) {
      this._juveMarker.visible = juveLive;
      if (juveLive) {
        const pulse = Math.sin(this._time * 7.5);
        if (this._juveBeamMat) {
          this._juveBeamMat.opacity = 0.32 + 0.16 * pulse;
        }
        if (this._juveArrow) {
          this._juveArrow.position.y = 2.32 + 0.24 * Math.sin(this._time * 6.0);
          this._juveArrow.rotation.y += dt * 3.0;
        }
        const tvGlow = 0.88 + 0.24 * pulse;
        if (this._baseTvScreenMat) this._baseTvScreenMat.emissiveIntensity = tvGlow;
        if (this._tv85ScreenMat) this._tv85ScreenMat.emissiveIntensity = tvGlow;
      } else {
        if (this._baseTvScreenMat) this._baseTvScreenMat.emissiveIntensity = 0.72;
        if (this._tv85ScreenMat) this._tv85ScreenMat.emissiveIntensity = 0.82;
      }
    }
  }

  dispose() {
    this._screens?.dispose();
    this._juveLiveTex?.dispose();
    this._baseTvIdleTex?.dispose();
    this._tv85IdleTex?.dispose();
    this._acOnTex?.dispose();
    this._acOffTex?.dispose();
    disposeObject3D(this.group);
    this.interactableMeshes.length = 0;
    this.colliders.length = 0;
    this._pcFans.length = 0;
    this._rgbLights.length = 0;
    this._trophyMeshes.clear();
  }
}
