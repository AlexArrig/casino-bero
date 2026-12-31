import * as THREE from 'three';
import { disposeObject3D } from '../../core/Engine.js';
import { toRoman } from '../AscensionCatalog.js';
import { epochColorFor } from '../EpochCatalog.js';
import { getEmoteById, sanitizeAvatarPayload } from '../AvatarCatalog.js';

export const SELF_ID = '__self__';
/** v5.109.0: il riflesso del Berò nello specchio della Camera (layer 1: lo vede solo lo specchio). */
export const MIRROR_ID = '__mirror__';
export const MIRROR_LAYER = 1;

const SHIRT_PALETTE = [
  0x3b82f6, // Blu gaming
  0xe11d48, // Rosso Versilia
  0x10b981, // Verde smeraldo
  0xf59e0b, // Oro Berò
  0x8b5cf6, // Viola neon
  0x06b6d4, // Ciano turbo
  0xf97316, // Arancio tramonto
  0xec4899, // Magenta arcade
];

const HAIR_PALETTE = [0x2a1b12, 0x4b2f21, 0x16161d, 0x7c4d25, 0x9b7236];

const HAIR_COLOR_MAP = {
  dark: 0x16161d,
  brown: 0x4b2f21,
  blonde: 0xd4a338,
  silver: 0xcbd5e1,
  neon: 0x22d3ee,
  super_gold: 0xfde047,
};

function hashString(str) {
  let h = 2166136261;
  const s = String(str || 'bero');
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function shortestAngleDelta(from, to) {
  let diff = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

function isInsideBedroom(x, z) {
  return z > 6.5 && x >= -5.6 && x <= 5.6;
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function createJuveShirtTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  for (let i = 0; i < 8; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? '#f8fafc' : '#11131a';
    ctx.fillRect(i * 16, 0, 16, 128);
  }
  ctx.fillStyle = '#ffd54f';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★', 96, 36);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createIbizaShirtTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f43f5e';
  ctx.fillRect(0, 0, 128, 128);
  const colors = ['#22d3ee', '#fde047', '#4ade80', '#ffffff'];
  for (let i = 0; i < 14; i += 1) {
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.arc(((i * 37) % 112) + 8, ((i * 53) % 112) + 8, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGiaguaroShirtTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#d97706';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 18; i += 1) {
    const x = ((i * 31) % 112) + 8;
    const y = ((i * 47) % 112) + 8;
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.arc(x, y, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(x, y, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function renderNametagTexture(canvas, data, emoteBubble = '') {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const badges = [];
  if (data.ascension > 0) badges.push(`🔱 ${toRoman(data.ascension)}`);
  if (data.prestige > 0) badges.push(`⭐${data.prestige}`);
  const badgeStr = badges.length > 0 ? ` · ${badges.join(' ')}` : '';
  const nameLine = `${data.username}${badgeStr}`;
  const hasBubble = Boolean(emoteBubble);
  const subLine = hasBubble
    ? emoteBubble
    : data.activity
      ? data.activity
      : data.vipTitle
        ? data.vipTitle
        : `Giorno ${data.dayNumber || 1}`;

  drawRoundedRect(ctx, 18, 12, w - 36, h - 24, 24);
  ctx.fillStyle = data.ascension > 0 ? 'rgba(18, 12, 34, 0.88)' : 'rgba(14, 14, 24, 0.84)';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = hasBubble
    ? '#2ed573'
    : data.ascension > 0
      ? '#38e8ff'
      : data.prestige >= 5
        ? '#ffd54f'
        : 'rgba(244, 196, 78, 0.78)';
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = '800 40px "Segoe UI", system-ui, sans-serif, "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji"';
  ctx.fillStyle = data.ascension > 0 ? '#9ef5ff' : '#fff5d6';
  ctx.fillText(nameLine.slice(0, 28), w / 2, h * 0.36);

  ctx.font = '700 28px "Segoe UI", system-ui, sans-serif, "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji"';
  ctx.fillStyle = hasBubble ? '#7bed9f' : data.activity ? '#ffd54f' : '#d7d1e8';
  ctx.fillText(subLine.slice(0, 34), w / 2, h * 0.7);
}

function clearGroupChildren(grp) {
  while (grp.children.length > 0) {
    const child = grp.children[0];
    grp.remove(child);
    disposeObject3D(child);
  }
}

/**
 * Gestisce gli avatar 3D low-poly degli altri giocatori online nella stanza condivisa,
 * completi di outfit, cappelli, occhiali, aure 3D e pet fluttuanti sulla spalla.
 */
/**
 * 🛹 Hoverboard RGB (v5.64.0): tavola volante con bordo luminoso. rgbMats riceve i materiali che cambiano
 * colore (aggiornati da chi la usa). La tavola sta con la faccia superiore a y = HOVER_LIFT.
 */
export const HOVER_LIFT = 0.2;
export function buildHoverboardMesh(rgbMats = []) {
  const grp = new THREE.Group();
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.35, metalness: 0.55 });
  const rgbMat = new THREE.MeshStandardMaterial({ color: 0x38e8ff, emissive: 0x38e8ff, emissiveIntensity: 1.6 });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0x38e8ff, transparent: true, opacity: 0.35, depthWrite: false });
  rgbMats.push(rgbMat, glowMat);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.05, 0.95), deckMat);
  deck.position.y = HOVER_LIFT - 0.025;
  const noseF = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.05, 14, 1, false, 0, Math.PI), deckMat);
  noseF.rotation.y = -Math.PI / 2;
  noseF.position.set(0, HOVER_LIFT - 0.025, 0.475);
  const noseB = noseF.clone();
  noseB.rotation.y = Math.PI / 2;
  noseB.position.z = -0.475;
  const stripL = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.03, 0.95), rgbMat);
  stripL.position.set(-0.235, HOVER_LIFT - 0.03, 0);
  const stripR = stripL.clone();
  stripR.position.x = 0.235;
  const under = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.02, 0.7), rgbMat);
  under.position.y = HOVER_LIFT - 0.06;
  const glow = new THREE.Mesh(new THREE.CircleGeometry(0.55, 20), glowMat);
  glow.rotation.x = -Math.PI / 2;
  glow.scale.set(0.75, 1.2, 1);
  glow.position.y = 0.012;
  grp.add(deck, noseF, noseB, stripL, stripR, under, glow);
  return grp;
}

export class RemotePlayersManager {
  /**
   * @param {THREE.Scene} scene
   * @param {import('../World.js').World} world
   * @param {{ onWavePlayer?: (player: object) => void }} [callbacks]
   */
  constructor(scene, world, callbacks = {}) {
    this.scene = scene;
    this.world = world;
    this.callbacks = callbacks;

    this.root = new THREE.Group();
    this.root.name = 'RemotePlayersRoot';
    this.scene.add(this.root);

    this.visibilityMode = 'all'; // 'all' | 'common' | 'off'
    this._avatars = new Map();
    this._time = 0;

    this._sharedJuveTex = null;
    this._sharedIbizaTex = null;
    this._sharedGiaguaroTex = null;
  }

  _getJuveTex() {
    if (!this._sharedJuveTex) this._sharedJuveTex = createJuveShirtTexture();
    return this._sharedJuveTex;
  }

  _getIbizaTex() {
    if (!this._sharedIbizaTex) this._sharedIbizaTex = createIbizaShirtTexture();
    return this._sharedIbizaTex;
  }

  _getGiaguaroTex() {
    if (!this._sharedGiaguaroTex) this._sharedGiaguaroTex = createGiaguaroShirtTexture();
    return this._sharedGiaguaroTex;
  }

  setVisibilityMode(mode) {
    this.visibilityMode = mode === 'off' || mode === 'common' ? mode : 'all';
    for (const av of this._avatars.values()) {
      this._syncAvatarVisibility(av);
    }
  }

  syncPlayerList(remotePlayersMap) {
    const activeIds = new Set(remotePlayersMap.keys());
    for (const id of [...this._avatars.keys()]) {
      if (id === SELF_ID || id === MIRROR_ID) continue;
      if (!activeIds.has(id)) {
        this.removePlayer(id);
      }
    }
    for (const data of remotePlayersMap.values()) {
      this.upsertPlayer(data);
    }
  }

  upsertPlayer(data) {
    if (!data?.id) return;
    const normalized = {
      ...data,
      avatar: sanitizeAvatarPayload(data.avatar),
    };
    let av = this._avatars.get(normalized.id);
    if (!av) {
      av = this._createAvatar(normalized);
      this._avatars.set(normalized.id, av);
      this.root.add(av.group);
      if (normalized.id === SELF_ID) av.isSelf = true;
      else if (normalized.id === MIRROR_ID) {
        av.isSelf = true;
        av.isMirror = true;
        av.group.remove(av.tagSprite);
        for (const m of av.interactMeshes) m.userData.interactable = null;
        av.group.children.filter((c) => c.geometry && c.material?.opacity === 0).forEach((c) => av.group.remove(c));
      } else this.world?.interactableMeshes?.push(...av.interactMeshes);
    }

    av.targetPos.set(normalized.x ?? 0, normalized.y ?? 0, normalized.z ?? 0);
    av.targetYaw = (normalized.yaw ?? 0) + Math.PI;
    av.moving = Boolean(normalized.moving);
    av.sprinting = Boolean(normalized.sprinting);
    av.grounded = normalized.grounded !== false;
    av.hover = Boolean(normalized.hover);

    const prev = av.data;
    const tagChanged =
      prev.username !== normalized.username ||
      prev.prestige !== normalized.prestige ||
      prev.ascension !== normalized.ascension ||
      prev.vipTitle !== normalized.vipTitle ||
      prev.activity !== normalized.activity ||
      prev.dayNumber !== normalized.dayNumber;

    const prevAv = prev.avatar || {};
    const nextAv = normalized.avatar;
    const cosmeticsChanged =
      prevAv.s !== nextAv.s ||
      prevAv.h !== nextAv.h ||
      prevAv.g !== nextAv.g ||
      prevAv.a !== nextAv.a ||
      prevAv.p !== nextAv.p ||
      prevAv.hr !== nextAv.hr ||
      (prev.prestige >= 5) !== (normalized.prestige >= 5) ||
      (prev.ascension >= 1) !== (normalized.ascension >= 1) ||
      epochColorFor(prev.ascension || 0) !== epochColorFor(normalized.ascension || 0); // Sigillo del Patron col colore dell'Epoca

    av.data = normalized;

    if (tagChanged) {
      renderNametagTexture(
        av.tagCanvas,
        normalized,
        av.emoteTimer > 0 ? av.emoteBubble : av.chatTimer > 0 ? av.chatBubble : ''
      );
      av.tagTexture.needsUpdate = true;
    }
    if (cosmeticsChanged) {
      this._applyCosmetics(av);
    }
    this._syncAvatarVisibility(av);
  }

  removePlayer(id) {
    const av = this._avatars.get(id);
    if (!av) return;
    this._avatars.delete(id);

    if (this.world?.interactableMeshes) {
      const toRemove = new Set(av.interactMeshes);
      for (let i = this.world.interactableMeshes.length - 1; i >= 0; i -= 1) {
        if (toRemove.has(this.world.interactableMeshes[i])) {
          this.world.interactableMeshes.splice(i, 1);
        }
      }
    }

    this.root.remove(av.group);
    av.tagTexture?.dispose();
    // Stacca le texture condivise prima del dispose
    if (
      av.shirtMat &&
      (av.shirtMat.map === this._sharedJuveTex ||
        av.shirtMat.map === this._sharedIbizaTex ||
        av.shirtMat.map === this._sharedGiaguaroTex)
    ) {
      av.shirtMat.map = null;
    }
    disposeObject3D(av.group);
  }

  /**
   * Il tuo avatar per le emote in terza persona (v5.45.0): compare dove sei, fa l'emote e sparisce.
   * Non va sul radar e non si può ispezionare.
   * @returns {number} durata dell'emote in secondi
   */
  playSelfEmote(data, emoteId) {
    this.upsertPlayer({ ...data, id: SELF_ID, moving: false, sprinting: false, grounded: true });
    const av = this._avatars.get(SELF_ID);
    if (!av) return 0;
    av.group.position.copy(av.targetPos);
    av.group.rotation.y = av.targetYaw;
    this.triggerEmote(SELF_ID, emoteId);
    av.emoteTimer = 5; // un po' più lunga di quella degli altri, per guardarsi intorno
    av.group.visible = true;
    return av.emoteTimer;
  }

  /**
   * Il Berò seduto sul mezzo del viaggio al Maffucci (v5.52.0): il tuo avatar con i vestiti
   * dell'Armadio, in posa da guida. Va attaccato al modello del mezzo (muso verso +Z).
   */
  buildRiderAvatar(data, vehicle = 'scooter') {
    const av = this._createAvatar({ ...data, id: '__rider__', x: 0, y: 0, z: 0, yaw: 0 });
    const g = av.group;
    g.remove(av.tagSprite);
    for (const m of av.interactMeshes) m.userData.interactable = null;
    g.children.filter((c) => c.geometry && c.material?.opacity === 0).forEach((c) => g.remove(c));
    av.auraSlot.visible = false;
    av.petSlot.visible = false;
    g.rotation.set(0, 0, 0);
    if (vehicle === 'jeep') {
      // Al volante, a sinistra (+X nel modello della Jeep), un po' più piccolo per stare nell'abitacolo.
      const sc = 0.62;
      g.scale.setScalar(sc);
      g.position.set(0.34, 0.9 - 0.72 * sc, -0.02);
      av.leftLeg.rotation.x = -1.45;
      av.rightLeg.rotation.x = -1.45;
      av.leftArm.rotation.x = -1.05;
      av.rightArm.rotation.x = -1.05;
      av.leftArm.rotation.z = -0.12;
      av.rightArm.rotation.z = 0.12;
    } else {
      const sc = 0.82;
      g.scale.setScalar(sc);
      g.position.set(0, 0.86 - 0.72 * sc, -0.3);
      av.leftLeg.rotation.x = -0.7;
      av.rightLeg.rotation.x = -0.7;
      av.leftLeg.rotation.z = 0.12;
      av.rightLeg.rotation.z = -0.12;
      av.leftArm.rotation.x = -1.15;
      av.rightArm.rotation.x = -1.15;
      av.leftArm.rotation.z = -0.25;
      av.rightArm.rotation.z = 0.25;
      av.bodyRoot.rotation.x = 0.08;
    }
    return g;
  }

  /**
   * v5.75.0: avatar degli amici in visita, uguale a quello dei giocatori (stesso corpo e stesso Armadio).
   * Niente nametag, niente hitbox né profilo: il mondo ci mette il suo cartellino e il suo "Parla con".
   * look: { shirt, pants, hair } colori da usare quando l'Armadio non dice altro; avatar: { s, h, g, a, p, hr }.
   * Restituisce un gruppo che guarda +Z con userData.legs / arms / head / av.
   */
  buildNpcAvatar(id, look = {}, avatar = {}) {
    const av = this._createAvatar({ id: `npc_${id}`, username: id, x: 0, y: 0, z: 0, yaw: 0, avatar });
    const g = av.group;
    g.remove(av.tagSprite);
    av.tagTexture.dispose();
    for (const m of av.interactMeshes) m.userData.interactable = null;
    g.children.filter((ch) => ch.geometry && ch.material?.opacity === 0).forEach((ch) => g.remove(ch));
    g.rotation.set(0, 0, 0);
    const cfg = sanitizeAvatarPayload(avatar);
    if (cfg.s === 'auto' && look.shirt != null) av.shirtMat.color.setHex(look.shirt);
    if (cfg.hr === 'auto' && look.hair != null) av.hairMat.color.setHex(look.hair);
    if (look.pants != null) av.pantsMat.color.setHex(look.pants);
    if (look.shoes != null) av.shoeMat.color.setHex(look.shoes);
    g.userData.legs = [av.leftLeg, av.rightLeg];
    g.userData.arms = [av.leftArm, av.rightArm];
    g.userData.head = av.headGroup;
    g.userData.av = av;
    g.userData.tickCosmetics = (dt, time) => {
      if (av.auraSpinGroup) av.auraSpinGroup.rotation.y += dt * 1.5;
      if (av.petObj) {
        av.petObj.position.y = Math.sin(time * 3.1 + av.animPhase) * 0.09;
        av.petObj.rotation.y += dt * 1.3;
      }
      if (av.rgbMaterials.length) {
        const hue = (time * 0.24) % 1;
        for (const mat of av.rgbMaterials) {
          mat.color.setHSL(hue, 0.92, 0.58);
          if (mat.emissive) mat.emissive.setHSL(hue, 0.92, 0.48);
        }
      }
    };
    return g;
  }

  /**
   * v5.109.0: il tuo riflesso nello specchio della Camera. data = come playSelfEmote (con moving), null = spento.
   * Sta solo sul layer MIRROR_LAYER: la telecamera del gioco non lo vede, quella dello specchio sì.
   */
  setMirrorSelf(data) {
    let av = this._avatars.get(MIRROR_ID);
    if (!data) {
      if (av) {
        av.mirrorOn = false;
        av.group.visible = false;
      }
      return;
    }
    const fresh = !av || !av.mirrorOn;
    this.upsertPlayer({ ...data, id: MIRROR_ID, sprinting: false, grounded: true });
    av = this._avatars.get(MIRROR_ID);
    if (!av) return;
    av.mirrorOn = true;
    if (fresh || av.group.position.distanceToSquared(av.targetPos) > 4) {
      av.group.position.copy(av.targetPos);
      av.group.rotation.y = av.targetYaw;
    }
    av.group.visible = true;
    // anche i pezzi dell'Armadio aggiunti dopo (aure, pet) vanno sul layer dello specchio
    av.group.traverse((o) => o.layers.set(MIRROR_LAYER));
  }

  /** Ferma subito l'emote del tuo avatar (quando ti muovi). */
  stopSelfEmote() {
    const av = this._avatars.get(SELF_ID);
    if (av && av.emoteTimer > 0) av.emoteTimer = 0.0001;
  }

  triggerWave(playerId) {
    this.triggerEmote(playerId, 'wave', '👋 Ti sta salutando!');
  }

  triggerEmote(playerId, emoteId = 'wave', customBubble = '') {
    const av = this._avatars.get(playerId);
    if (!av) return null;
    const meta = getEmoteById(emoteId);
    av.emoteId = meta ? meta.id : 'wave';
    av.emoteTimer = 3.4;
    av.emoteBubble = customBubble || meta?.bubble || '👋 Ciao raga!';
    renderNametagTexture(av.tagCanvas, av.data, av.emoteBubble);
    av.tagTexture.needsUpdate = true;
    return av.group.position.clone().add(new THREE.Vector3(0, 1.8, 0));
  }

  /** Fumetto della chat sopra il nametag (non tocca le animazioni). */
  showChatBubble(playerId, text) {
    const av = this._avatars.get(playerId);
    if (!av) return;
    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    if (!clean) return;
    av.chatBubble = `💬 ${clean.length > 31 ? `${clean.slice(0, 30)}…` : clean}`;
    av.chatTimer = 6;
    if (!(av.emoteTimer > 0)) {
      renderNametagTexture(av.tagCanvas, av.data, av.chatBubble);
      av.tagTexture.needsUpdate = true;
    }
  }

  getAvatarWorldPosition(playerId) {
    const av = this._avatars.get(playerId);
    if (!av || !av.group.visible) return null;
    return av.group.position.clone().add(new THREE.Vector3(0, 1.85, 0));
  }

  _syncAvatarVisibility(av) {
    if (av.isMirror) {
      av.group.visible = Boolean(av.mirrorOn);
      return;
    }
    if (av.isSelf) {
      av.group.visible = av.emoteTimer > 0;
      return;
    }
    if (this.visibilityMode === 'off') {
      av.group.visible = false;
      return;
    }
    if (this.visibilityMode === 'common') {
      av.group.visible = !isInsideBedroom(av.group.position.x, av.group.position.z);
      return;
    }
    av.group.visible = true;
  }

  _applyCosmetics(av) {
    const d = av.data;
    const cfg = sanitizeAvatarPayload(d.avatar);
    const hash = hashString(d.username || d.id);

    av.rgbMaterials = [];
    av.auraSpinGroup = null;
    av.petObj = null;

    // 1. CAPELLI (o Pelato con testa lucida!)
    const isBald = cfg.hr === 'bald';
    if (av.hairTop) av.hairTop.visible = !isBald;
    if (av.hairBack) av.hairBack.visible = !isBald;
    if (av.baldShine) av.baldShine.visible = isBald;
    if (!isBald) {
      const hairHex =
        cfg.hr !== 'auto' && HAIR_COLOR_MAP[cfg.hr]
          ? HAIR_COLOR_MAP[cfg.hr]
          : HAIR_PALETTE[(hash >>> 3) % HAIR_PALETTE.length];
      av.hairMat.color.setHex(hairHex);
      if (cfg.hr === 'neon') {
        av.hairMat.emissive.setHex(0x06b6d4);
        av.hairMat.emissiveIntensity = 0.55;
      } else if (cfg.hr === 'super_gold') {
        av.hairMat.emissive.setHex(0xf59e0b);
        av.hairMat.emissiveIntensity = 0.72;
      } else {
        av.hairMat.emissive.setHex(0x000000);
        av.hairMat.emissiveIntensity = 0;
      }
    }

    // 2. OUTFIT / FELPA
    clearGroupChildren(av.shirtDecorSlot);
    av.shirtMat.map = null;
    av.shirtMat.emissive.setHex(0x000000);
    av.shirtMat.emissiveIntensity = 0;
    av.shirtMat.metalness = 0.05;
    av.shirtMat.roughness = 0.65;

    if (cfg.s === 'divano') {
      av.shirtMat.color.setHex(0x2563eb);
    } else if (cfg.s === 'serra') {
      av.shirtMat.color.setHex(0xeab308);
      const stripeMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        emissive: 0x94a3b8,
        emissiveIntensity: 0.45,
        metalness: 0.6,
        roughness: 0.25,
      });
      for (const yOff of [-0.14, 0.08]) {
        const band = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.07, 0.31), stripeMat);
        band.position.y = yOff;
        av.shirtDecorSlot.add(band);
      }
    } else if (cfg.s === 'juve10') {
      av.shirtMat.color.setHex(0xffffff);
      av.shirtMat.map = this._getJuveTex();
    } else if (cfg.s === 'ibiza') {
      av.shirtMat.color.setHex(0xffffff);
      av.shirtMat.map = this._getIbizaTex();
    } else if (cfg.s === 'gaming_rgb') {
      av.shirtMat.color.setHex(0x1b1938);
      const rgbMat = new THREE.MeshStandardMaterial({
        color: 0x38e8ff,
        emissive: 0x38e8ff,
        emissiveIntensity: 1.4,
      });
      av.rgbMaterials.push(rgbMat);
      const chestV1 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.045, 0.31), rgbMat);
      chestV1.position.y = 0.14;
      const chestV2 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.56, 0.31), rgbMat);
      av.shirtDecorSlot.add(chestV1, chestV2);
    } else if (cfg.s === 'vip_gold') {
      av.shirtMat.color.setHex(0x14131c);
      av.shirtMat.roughness = 0.38;
      const goldTrim = new THREE.MeshStandardMaterial({
        color: 0xffd54f,
        emissive: 0x8a5800,
        emissiveIntensity: 0.35,
        metalness: 0.9,
        roughness: 0.2,
      });
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.04), goldTrim);
      tie.position.set(0, 0.24, 0.155);
      const lapelL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.03), goldTrim);
      lapelL.position.set(-0.11, 0.06, 0.15);
      lapelL.rotation.z = -0.15;
      const lapelR = lapelL.clone();
      lapelR.position.x = 0.11;
      lapelR.rotation.z = 0.15;
      av.shirtDecorSlot.add(tie, lapelL, lapelR);
    } else if (cfg.s === 'capo_suit') {
      // Completo da Capo (v5.56.0): giacca verde serra, cravatta e risvolti d'oro.
      av.shirtMat.color.setHex(0x14532d);
      av.shirtMat.roughness = 0.42;
      const goldTrim = new THREE.MeshStandardMaterial({ color: 0xffd54f, emissive: 0x8a5800, emissiveIntensity: 0.3, metalness: 0.9, roughness: 0.2 });
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.3, 0.035), goldTrim);
      tie.position.set(0, 0.1, 0.155);
      const lapelL = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.38, 0.03), new THREE.MeshStandardMaterial({ color: 0x0b2e1a, roughness: 0.5 }));
      lapelL.position.set(-0.1, 0.08, 0.15);
      lapelL.rotation.z = -0.15;
      const lapelR = lapelL.clone();
      lapelR.position.x = 0.1;
      lapelR.rotation.z = 0.15;
      const leaf = new THREE.Mesh(new THREE.OctahedronGeometry(0.035, 0), new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x166534, emissiveIntensity: 0.6 }));
      leaf.position.set(-0.13, 0.2, 0.16);
      av.shirtDecorSlot.add(tie, lapelL, lapelR, leaf);
    } else if (cfg.s === 'juve_scarf') {
      // Sciarpa Bianconera del Presidente (v5.60.0)
      av.shirtMat.color.setHex(0x111827);
      av.shirtMat.roughness = 0.55;
      const white = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 });
      const black = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.8 });
      for (let i = 0; i < 6; i += 1) {
        const ring = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.34), i % 2 ? black : white);
        ring.position.set(-0.125 + i * 0.05, 0.27, 0);
        av.shirtDecorSlot.add(ring);
      }
      for (let i = 0; i < 5; i += 1) {
        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 0.03), i % 2 ? black : white);
        tail.position.set(0.08, 0.18 - i * 0.07, 0.165);
        av.shirtDecorSlot.add(tail);
      }
    } else if (cfg.s === 'camo_suit') {
      // Mimetica del Commando (v5.60.0)
      av.shirtMat.color.setHex(0x4d5d3a);
      av.shirtMat.roughness = 0.85;
      const spots = [0x2f3a22, 0x6b7a45, 0x3b2f1e];
      const pos = [[-0.12, 0.18], [0.1, 0.08], [-0.05, -0.08], [0.14, -0.16], [-0.15, -0.2], [0.02, 0.24]];
      pos.forEach(([x, y], i) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(0.11 + (i % 2) * 0.05, 0.07, 0.02), new THREE.MeshStandardMaterial({ color: spots[i % 3], roughness: 0.9 }));
        m.position.set(x, y, 0.158);
        m.rotation.z = (i - 2) * 0.3;
        av.shirtDecorSlot.add(m);
      });
    } else if (cfg.s === 'giaguaro_suit') {
      av.shirtMat.color.setHex(0xffffff);
      av.shirtMat.map = this._getGiaguaroTex();
    } else if (cfg.s === 'chef_coat') {
      av.shirtMat.color.setHex(0xf8fafc);
      const btnMat = new THREE.MeshStandardMaterial({ color: 0xffd54f, metalness: 0.88, roughness: 0.2 });
      const scarfMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.7 });
      const scarf = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.09, 0.31), scarfMat);
      scarf.position.y = 0.26;
      av.shirtDecorSlot.add(scarf);
      for (const yOff of [0.1, -0.04, -0.18]) {
        for (const xOff of [-0.07, 0.07]) {
          const btn = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), btnMat);
          btn.position.set(xOff, yOff, 0.152);
          av.shirtDecorSlot.add(btn);
        }
      }
    } else if (cfg.s === 'spettri_armor') {
      av.shirtMat.color.setHex(0x3b0764);
      av.shirtMat.metalness = 0.55;
      av.shirtMat.roughness = 0.32;
      const runeMat = new THREE.MeshStandardMaterial({
        color: 0xc084fc,
        emissive: 0x9333ea,
        emissiveIntensity: 1.25,
      });
      const chestRune = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), runeMat);
      chestRune.position.set(0, 0.08, 0.16);
      const pauldronL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.34), runeMat);
      pauldronL.position.set(-0.27, 0.27, 0);
      const pauldronR = pauldronL.clone();
      pauldronR.position.x = 0.27;
      av.shirtDecorSlot.add(chestRune, pauldronL, pauldronR);
    } else if (cfg.s === 'prestige3_tux') {
      av.shirtMat.color.setHex(0x7f1d1d);
      av.shirtMat.roughness = 0.45;
      const goldTrim = new THREE.MeshStandardMaterial({
        color: 0xffd54f,
        emissive: 0x8a5800,
        emissiveIntensity: 0.35,
        metalness: 0.9,
        roughness: 0.2,
      });
      const sash = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.62, 0.31), goldTrim);
      sash.rotation.z = -0.35;
      const medal = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.025, 10), goldTrim);
      medal.rotation.x = Math.PI / 2;
      medal.position.set(0.12, 0.14, 0.158);
      av.shirtDecorSlot.add(sash, medal);
    } else if (cfg.s === 'patron_diamond') {
      av.shirtMat.color.setHex(0x0ea5e9);
      av.shirtMat.emissive.setHex(0x0284c7);
      av.shirtMat.emissiveIntensity = 0.55;
      av.shirtMat.metalness = 0.78;
      av.shirtMat.roughness = 0.18;
      const goldTrim = new THREE.MeshStandardMaterial({
        color: 0xffe066,
        emissive: 0xb45309,
        emissiveIntensity: 0.45,
        metalness: 0.92,
        roughness: 0.16,
      });
      const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), goldTrim);
      crest.position.set(0, 0.1, 0.165);
      const shoulderL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.32), goldTrim);
      shoulderL.position.set(-0.26, 0.29, 0);
      const shoulderR = shoulderL.clone();
      shoulderR.position.x = 0.26;
      av.shirtDecorSlot.add(crest, shoulderL, shoulderR);
    } else {
      av.shirtMat.color.setHex(SHIRT_PALETTE[hash % SHIRT_PALETTE.length]);
    }
    av.shirtMat.needsUpdate = true;

    // 3. CAPPELLO / ACCESSORIO TESTA
    clearGroupChildren(av.hatSlot);
    const effectiveHat =
      cfg.h !== 'none'
        ? cfg.h
        : (d.ascension || 0) >= 1
          ? 'patron_halo'
          : (d.prestige || 0) >= 5
            ? 'royal_crown'
            : 'none';

    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffd54f,
      emissive: 0x8a5800,
      emissiveIntensity: 0.4,
      metalness: 0.88,
      roughness: 0.2,
    });

    if (effectiveHat === 'cap_versilia') {
      const capMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.6, flatShading: true });
      const dome = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.14, 0.41), capMat);
      dome.position.y = 0.22;
      const bill = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.045, 0.24), capMat);
      bill.position.set(0, 0.17, 0.24);
      av.hatSlot.add(dome, bill);
    } else if (effectiveHat === 'cal_loyal_cap') {
      const capMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.55, flatShading: true });
      const dome = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.14, 0.41), capMat);
      dome.position.y = 0.22;
      const bill = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.045, 0.24), goldMat);
      bill.position.set(0, 0.17, 0.24);
      const badge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.01), goldMat);
      badge.position.set(0, 0.23, 0.208);
      const button = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), goldMat);
      button.position.y = 0.3;
      av.hatSlot.add(dome, bill, badge, button);
    } else if (effectiveHat === 'helmet_serra') {
      const helmMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, flatShading: true });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), helmMat);
      dome.position.y = 0.15;
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.28, 0.04, 12), helmMat);
      brim.position.y = 0.17;
      av.hatSlot.add(dome, brim);
    } else if (effectiveHat === 'headset_rgb') {
      const blackMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.4 });
      const rgbMat = new THREE.MeshStandardMaterial({ color: 0x38e8ff, emissive: 0x38e8ff, emissiveIntensity: 1.5 });
      av.rgbMaterials.push(rgbMat);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.028, 6, 14, Math.PI), blackMat);
      band.position.y = 0.07;
      const cupL = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.06, 10), blackMat);
      cupL.rotation.z = Math.PI / 2;
      cupL.position.set(-0.21, 0.01, 0);
      const ledL = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.014, 6, 12), rgbMat);
      ledL.rotation.y = Math.PI / 2;
      ledL.position.set(-0.245, 0.01, 0);
      const cupR = cupL.clone();
      cupR.position.x = 0.21;
      const ledR = ledL.clone();
      ledR.position.x = 0.245;
      const mic = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.2), blackMat);
      mic.position.set(-0.18, -0.07, 0.14);
      av.hatSlot.add(band, cupL, ledL, cupR, ledR, mic);
    } else if (effectiveHat === 'chef_hat') {
      const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85, flatShading: true });
      const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.14, 10), whiteMat);
      cuff.position.y = 0.24;
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), whiteMat);
      puff.scale.set(1.05, 0.9, 1.05);
      puff.position.y = 0.42;
      av.hatSlot.add(cuff, puff);
    } else if (effectiveHat === 'royal_crown' || effectiveHat === 'serra_crown') {
      const crown = new THREE.Group();
      crown.position.y = 0.3;
      const crownBand = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.085, 10), goldMat);
      crown.add(crownBand);
      const gemMat =
        effectiveHat === 'serra_crown'
          ? new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x15803d, emissiveIntensity: 0.9 })
          : new THREE.MeshStandardMaterial({ color: 0xff2a55, emissive: 0xb91c1c, emissiveIntensity: 0.8 });
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.095, 4), goldMat);
        spike.position.set(Math.cos(a) * 0.125, 0.075, Math.sin(a) * 0.125);
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), gemMat);
        gem.position.set(Math.cos(a) * 0.145, 0, Math.sin(a) * 0.145);
        crown.add(spike, gem);
      }
      av.hatSlot.add(crown);
    } else if (effectiveHat === 'bucket_versilia') {
      const bucketMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.72, flatShading: true });
      const bandMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.6 });
      const crownB = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 0.17, 12), bucketMat);
      crownB.position.y = 0.25;
      const bandB = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.045, 12), bandMat);
      bandB.position.y = 0.19;
      const brimB = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.31, 0.06, 12), bucketMat);
      brimB.position.y = 0.15;
      av.hatSlot.add(crownB, bandB, brimB);
    } else if (effectiveHat === 'night_owl_hood') {
      const hoodMat = new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.75, flatShading: true });
      const glowEye = new THREE.MeshBasicMaterial({ color: 0xfde047 });
      const hoodTop = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.42), hoodMat);
      hoodTop.position.y = 0.22;
      const earL = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.14, 4), hoodMat);
      earL.position.set(-0.15, 0.35, 0.05);
      const earR = earL.clone();
      earR.position.x = 0.15;
      const oEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), glowEye);
      oEyeL.position.set(-0.08, 0.22, 0.215);
      const oEyeR = oEyeL.clone();
      oEyeR.position.x = 0.08;
      av.hatSlot.add(hoodTop, earL, earR, oEyeL, oEyeR);
    } else if (effectiveHat === 'racing_helmet') {
      // Casco da Pilota (v5.60.0)
      const shellM = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.25, metalness: 0.3 });
      const stripeM = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3 });
      const visorM = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.6 });
      const shell = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.46), shellM);
      shell.position.y = 0.17;
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.06, 0.4), shellM);
      top.position.y = 0.31;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.31, 0.47), stripeM);
      stripe.position.y = 0.2;
      const cheekL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.44), shellM);
      cheekL.position.set(-0.225, -0.02, -0.01);
      const cheekR = cheekL.clone();
      cheekR.position.x = 0.225;
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.09, 0.03), visorM);
      visor.position.set(0, 0.07, 0.235);
      av.hatSlot.add(shell, top, stripe, cheekL, cheekR, visor);
    } else if (effectiveHat === 'ssl_tiara') {
      const whiteMetal = new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0xe2e8f0, emissiveIntensity: 0.4, metalness: 0.7, roughness: 0.2 });
      const sslGem = new THREE.MeshStandardMaterial({ color: 0xe879f9, emissive: 0xc026d3, emissiveIntensity: 1.5 });
      const centerGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), sslGem);
      centerGem.position.set(0, 0.31, 0.17);
      const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.04), whiteMetal);
      wingL.position.set(-0.14, 0.33, 0.14);
      wingL.rotation.z = 0.35;
      const wingR = wingL.clone();
      wingR.position.x = 0.14;
      wingR.rotation.z = -0.35;
      av.hatSlot.add(centerGem, wingL, wingR);
    } else if (effectiveHat === 'patron_halo') {
      const haloMat = new THREE.MeshStandardMaterial({
        color: 0x38e8ff,
        emissive: 0x38e8ff,
        emissiveIntensity: 1.5,
      });
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.024, 8, 20), haloMat);
      halo.rotation.x = Math.PI / 2;
      halo.position.y = 0.38;
      av.hatSlot.add(halo);
    }

    // 4. OCCHIALI
    clearGroupChildren(av.glassesSlot);
    if (cfg.g === 'shades' || cfg.g === 'gold_shades' || cfg.g === 'capo_shades') {
      const frameMat =
        cfg.g === 'gold_shades'
          ? goldMat
          : cfg.g === 'capo_shades'
            ? new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.25, metalness: 0.6 })
            : new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2, metalness: 0.4 });
      const lensMat = new THREE.MeshStandardMaterial({ color: 0x090b10, roughness: 0.1, metalness: 0.85 });
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.028, 0.04), frameMat);
      bridge.position.set(0, 0.035, 0.195);
      const lensL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.075, 0.03), lensMat);
      lensL.position.set(-0.085, 0.015, 0.198);
      const lensR = lensL.clone();
      lensR.position.x = 0.085;
      av.glassesSlot.add(bridge, lensL, lensR);
    } else if (cfg.g === 'cal_rgb_glasses') {
      const frameMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2, metalness: 0.5 });
      const lensMat = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x22d3ee, emissiveIntensity: 1.3, transparent: true, opacity: 0.9 });
      av.rgbMaterials.push(lensMat);
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.03, 0.04), frameMat);
      bridge.position.set(0, 0.04, 0.195);
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.07, 0.025), lensMat);
      lens.position.set(0, 0.012, 0.2);
      av.glassesSlot.add(bridge, lens);
    } else if (cfg.g === 'jeep_aviator') {
      const frameMat = new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.85, roughness: 0.22 });
      const lensMat = new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0x78350f, emissiveIntensity: 0.35, metalness: 0.9, roughness: 0.12 });
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.025, 0.035), frameMat);
      bridge.position.set(0, 0.045, 0.195);
      const lL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.055, 0.025, 8), lensMat);
      lL.rotation.x = Math.PI / 2;
      lL.position.set(-0.085, 0.01, 0.198);
      const lR = lL.clone();
      lR.position.x = 0.085;
      av.glassesSlot.add(bridge, lL, lR);
    } else if (cfg.g === 'maffucci_monocle') {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.012, 6, 16), goldMat);
      ring.position.set(0.085, 0.02, 0.198);
      const lens = new THREE.Mesh(
        new THREE.CircleGeometry(0.055, 14),
        new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.35 })
      );
      lens.position.set(0.085, 0.02, 0.197);
      const chain = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.18, 0.012), goldMat);
      chain.position.set(0.145, -0.07, 0.192);
      av.glassesSlot.add(ring, lens, chain);
    } else if (cfg.g === 'asc2_cyber') {
      const v1 = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, 0.075, 0.06),
        new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xdb2777, emissiveIntensity: 1.5, transparent: true, opacity: 0.9 })
      );
      v1.position.set(0, 0.03, 0.195);
      const v2 = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.025, 0.065),
        new THREE.MeshStandardMaterial({ color: 0x38e8ff, emissive: 0x06b6d4, emissiveIntensity: 1.7 })
      );
      v2.position.set(0, -0.015, 0.2);
      av.glassesSlot.add(v1, v2);
    } else if (cfg.g === 'cyber_visor') {
      const visorMat = new THREE.MeshStandardMaterial({
        color: 0x38e8ff,
        emissive: 0x06b6d4,
        emissiveIntensity: 1.4,
        transparent: true,
        opacity: 0.88,
      });
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.09, 0.06), visorMat);
      visor.position.set(0, 0.02, 0.195);
      av.glassesSlot.add(visor);
    }

    // 5. AURA AI PIEDI
    clearGroupChildren(av.auraSlot);
    const effectiveAura = cfg.a !== 'none' ? cfg.a : (d.ascension || 0) >= 1 ? 'patron_aura' : 'none';
    if (effectiveAura !== 'none') {
      const spinGrp = new THREE.Group();
      av.auraSlot.add(spinGrp);
      av.auraSpinGroup = spinGrp;

      if (effectiveAura === 'flow_fire') {
        const fireMat = new THREE.MeshBasicMaterial({
          color: 0xff6b1a,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.82,
        });
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.54, 20), fireMat);
        ring.rotation.x = -Math.PI / 2;
        spinGrp.add(ring);
        const emberMat = new THREE.MeshBasicMaterial({ color: 0xffd54f });
        for (let i = 0; i < 6; i += 1) {
          const a = (i / 6) * Math.PI * 2;
          const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), emberMat);
          spark.position.set(Math.cos(a) * 0.48, 0.12 + (i % 2) * 0.1, Math.sin(a) * 0.48);
          spinGrp.add(spark);
        }
      } else if (effectiveAura === 'neon_rgb') {
        const rgbMat = new THREE.MeshBasicMaterial({
          color: 0xa855f7,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.85,
        });
        av.rgbMaterials.push(rgbMat);
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.52, 24), rgbMat);
        ring.rotation.x = -Math.PI / 2;
        spinGrp.add(ring);
      } else if (effectiveAura === 'gold_coins') {
        const coinGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.022, 10);
        for (let i = 0; i < 6; i += 1) {
          const a = (i / 6) * Math.PI * 2;
          const coin = new THREE.Mesh(coinGeo, goldMat);
          coin.rotation.x = Math.PI / 2;
          coin.position.set(Math.cos(a) * 0.52, 0.16, Math.sin(a) * 0.52);
          spinGrp.add(coin);
        }
      } else if (effectiveAura === 'serra_aura') {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.38, 0.5, 24),
          new THREE.MeshBasicMaterial({ color: 0x4ade80, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
        );
        ring.rotation.x = -Math.PI / 2;
        spinGrp.add(ring);
        const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x166534, emissiveIntensity: 0.7, flatShading: true });
        for (let i = 0; i < 5; i += 1) {
          const a = (i / 5) * Math.PI * 2;
          const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 4), leafMat);
          leaf.position.set(Math.cos(a) * 0.5, 0.22, Math.sin(a) * 0.5);
          leaf.rotation.z = Math.PI / 2.6;
          spinGrp.add(leaf);
        }
      } else if (effectiveAura === 'triplete_aura') {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.36, 0.52, 24),
          new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide, transparent: true, opacity: 0.82 })
        );
        ring.rotation.x = -Math.PI / 2;
        spinGrp.add(ring);
        for (let i = 0; i < 3; i += 1) {
          const a = (i / 3) * Math.PI * 2;
          const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), goldMat);
          star.position.set(Math.cos(a) * 0.5, 0.2, Math.sin(a) * 0.5);
          spinGrp.add(star);
        }
      } else if (effectiveAura === 'mercoldi_aura') {
        const outer = new THREE.Mesh(
          new THREE.RingGeometry(0.38, 0.54, 24),
          new THREE.MeshBasicMaterial({ color: 0xc084fc, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
        );
        outer.rotation.x = -Math.PI / 2;
        const inner = new THREE.Mesh(
          new THREE.RingGeometry(0.24, 0.32, 12),
          new THREE.MeshBasicMaterial({ color: 0xffd54f, side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
        );
        inner.rotation.x = -Math.PI / 2;
        inner.position.y = 0.01;
        spinGrp.add(outer, inner);
      } else if (effectiveAura === 'master_chef_aura') {
        const rgbMat = new THREE.MeshBasicMaterial({
          color: 0xfde047,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.85,
        });
        av.rgbMaterials.push(rgbMat);
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.38, 0.56, 28), rgbMat);
        ring.rotation.x = -Math.PI / 2;
        spinGrp.add(ring);
        for (let i = 0; i < 8; i += 1) {
          const a = (i / 8) * Math.PI * 2;
          const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), goldMat);
          star.position.set(Math.cos(a) * 0.54, 0.18 + (i % 2) * 0.14, Math.sin(a) * 0.54);
          spinGrp.add(star);
        }
      } else if (effectiveAura === 'onda_aura' || effectiveAura === 'polpo_ink_aura' || effectiveAura === 'corona_aura') {
        // Aure delle Epoche (v5.96.0): anello + pezzi che girano, solo materiali base (niente luci).
        const col = effectiveAura === 'onda_aura' ? 0x22d3ee : effectiveAura === 'polpo_ink_aura' ? 0xa855f7 : 0xfacc15;
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.36, 0.52, 28),
          new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: 0.78 })
        );
        ring.rotation.x = -Math.PI / 2;
        spinGrp.add(ring);
        const n = effectiveAura === 'polpo_ink_aura' ? 8 : effectiveAura === 'corona_aura' ? 5 : 10;
        const bitMat = effectiveAura === 'corona_aura' ? goldMat : new THREE.MeshBasicMaterial({ color: effectiveAura === 'onda_aura' ? 0xe0f7ff : 0xd8b4fe });
        for (let i = 0; i < n; i += 1) {
          const a = (i / n) * Math.PI * 2;
          const geo = effectiveAura === 'corona_aura'
            ? new THREE.ConeGeometry(0.06, 0.16, 4)
            : effectiveAura === 'polpo_ink_aura'
              ? new THREE.CylinderGeometry(0.02, 0.008, 0.2, 5)
              : new THREE.SphereGeometry(0.04, 6, 5);
          const bit = new THREE.Mesh(geo, bitMat);
          bit.position.set(Math.cos(a) * 0.5, 0.1 + (effectiveAura === 'onda_aura' ? (i % 2) * 0.08 : 0.04), Math.sin(a) * 0.5);
          spinGrp.add(bit);
        }
      } else if (effectiveAura === 'patron_aura') {
        const outer = new THREE.Mesh(
          new THREE.RingGeometry(0.38, 0.54, 24),
          new THREE.MeshBasicMaterial({ color: epochColorFor(d.ascension || 0), side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
        );
        outer.rotation.x = -Math.PI / 2;
        const inner = new THREE.Mesh(
          new THREE.RingGeometry(0.24, 0.31, 6),
          new THREE.MeshBasicMaterial({ color: 0xffd54f, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
        );
        inner.rotation.x = -Math.PI / 2;
        inner.position.y = 0.01;
        spinGrp.add(outer, inner);
      }
    }

    // 6. PET 3D FLUTTUANTE SULLA SPALLA
    clearGroupChildren(av.petSlot);
    if (cfg.p !== 'none') {
      const petGrp = new THREE.Group();
      if (cfg.p === 'mini_polpo' || cfg.p === 'golden_polpo') {
        const isGold = cfg.p === 'golden_polpo';
        const pMat = isGold
          ? goldMat
          : new THREE.MeshStandardMaterial({ color: 0x9333ea, roughness: 0.42, flatShading: true });
        const eyeMat = new THREE.MeshBasicMaterial({ color: isGold ? 0x38bdf8 : 0xffe066 });
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), pMat);
        head.scale.set(1, 1.15, 1);
        petGrp.add(head);
        for (let i = 0; i < 6; i += 1) {
          const a = (i / 6) * Math.PI * 2;
          const tent = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.008, 0.12, 5), pMat);
          tent.position.set(Math.cos(a) * 0.08, -0.09, Math.sin(a) * 0.08);
          tent.rotation.z = -Math.cos(a) * 0.5;
          tent.rotation.x = Math.sin(a) * 0.5;
          petGrp.add(tent);
        }
        for (const ex of [-0.04, 0.04]) {
          const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), eyeMat);
          eye.position.set(ex, 0.01, 0.095);
          petGrp.add(eye);
        }
      } else if (cfg.p === 'cal_mini_friggitora') {
        const skin = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.7, flatShading: true });
        const dress = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6, flatShading: true });
        const apron = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8, flatShading: true });
        const hair = new THREE.MeshStandardMaterial({ color: 0x3f2a1d, roughness: 0.8, flatShading: true });
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.16, 8), dress);
        body.position.y = -0.05;
        const ap = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 0.02), apron);
        ap.position.set(0, -0.05, 0.075);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), skin);
        head.position.y = 0.07;
        const bun = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), hair);
        bun.position.set(0, 0.125, -0.02);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), hair);
        cap.position.y = 0.075;
        const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
        for (const ex of [-0.022, 0.022]) {
          const eye = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 5), eyeMat);
          eye.position.set(ex, 0.075, 0.056);
          petGrp.add(eye);
        }
        const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.038, 0.015, 10), new THREE.MeshStandardMaterial({ color: 0x27272a, metalness: 0.7, roughness: 0.3 }));
        pan.position.set(0.1, -0.02, 0.04);
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.07), new THREE.MeshStandardMaterial({ color: 0x27272a }));
        handle.position.set(0.1, -0.02, -0.01);
        const oil = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.006, 10), new THREE.MeshStandardMaterial({ color: 0xff9f1c, emissive: 0xff6b1a, emissiveIntensity: 0.8 }));
        oil.position.set(0.1, -0.01, 0.04);
        petGrp.add(body, ap, head, bun, cap, pan, handle, oil);
      } else if (cfg.p === 'mini_pan') {
        const panBody = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.045, 10), goldMat);
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.025, 0.18), goldMat);
        handle.position.z = 0.16;
        const oil = new THREE.Mesh(
          new THREE.CylinderGeometry(0.095, 0.095, 0.015, 10),
          new THREE.MeshStandardMaterial({ color: 0xff9f1c, emissive: 0xff6b1a, emissiveIntensity: 0.9 })
        );
        oil.position.y = 0.022;
        petGrp.add(panBody, handle, oil);
        petGrp.rotation.x = 0.35;
      } else if (cfg.p === 'mini_jeep') {
        const sandMat = new THREE.MeshStandardMaterial({ color: 0xc5b6a3, roughness: 0.35, metalness: 0.25, flatShading: true });
        const roofMat = new THREE.MeshStandardMaterial({ color: 0x161820, roughness: 0.4, flatShading: true });
        const lightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.28), sandMat);
        const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.15), roofMat);
        cabin.position.set(0, 0.07, -0.02);
        const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.025, 0.02), lightMat);
        hlL.position.set(-0.055, 0.01, 0.145);
        const hlR = hlL.clone();
        hlR.position.x = 0.055;
        petGrp.add(body, cabin, hlL, hlR);
        for (const [wx, wz] of [[-0.095, 0.08], [0.095, 0.08], [-0.095, -0.08], [0.095, -0.08]]) {
          const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.028, 8), roofMat);
          wh.rotation.z = Math.PI / 2;
          wh.position.set(wx, -0.04, wz);
          petGrp.add(wh);
        }
      } else if (cfg.p === 'patron_crystal') {
        const cMat = new THREE.MeshStandardMaterial({ color: 0xffe066, emissive: 0x38e8ff, emissiveIntensity: 0.9, metalness: 0.85, roughness: 0.12 });
        const crys = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), cMat);
        crys.scale.set(0.8, 1.45, 0.8);
        const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.014, 6, 16), goldMat);
        r1.rotation.x = Math.PI / 3;
        const r2 = new THREE.Mesh(
          new THREE.TorusGeometry(0.19, 0.012, 6, 16),
          new THREE.MeshBasicMaterial({ color: 0x38e8ff })
        );
        r2.rotation.y = Math.PI / 3;
        petGrp.add(crys, r1, r2);
      } else if (cfg.p === 'mini_ball') {
        const ball = new THREE.Mesh(
          new THREE.IcosahedronGeometry(0.12, 1),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4, flatShading: true })
        );
        const stripe = new THREE.Mesh(
          new THREE.TorusGeometry(0.118, 0.018, 5, 10),
          new THREE.MeshBasicMaterial({ color: 0x11131a })
        );
        petGrp.add(ball, stripe);
      }
      av.petSlot.add(petGrp);
      av.petObj = petGrp;
    }
  }

  _createAvatar(data) {
    const hash = hashString(data.username || data.id);
    const group = new THREE.Group();
    group.position.set(data.x ?? 0, data.y ?? 0, data.z ?? 0);
    group.rotation.y = (data.yaw ?? 0) + Math.PI;

    const shirtMat = new THREE.MeshStandardMaterial({
      color: SHIRT_PALETTE[hash % SHIRT_PALETTE.length],
      roughness: 0.65,
      flatShading: true,
    });
    const pantsMat = new THREE.MeshStandardMaterial({
      color: 0x1f2538,
      roughness: 0.78,
      flatShading: true,
    });
    const shoeMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.5,
      flatShading: true,
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xf4c29f,
      roughness: 0.65,
      flatShading: true,
    });
    const hairMat = new THREE.MeshStandardMaterial({
      color: HAIR_PALETTE[(hash >>> 3) % HAIR_PALETTE.length],
      roughness: 0.72,
      flatShading: true,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x11131a });

    const bodyRoot = new THREE.Group();
    group.add(bodyRoot);

    const makeLeg = (xOff) => {
      const pivot = new THREE.Group();
      pivot.position.set(xOff, 0.72, 0);
      const legMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.64, 0.2), pantsMat);
      legMesh.position.y = -0.32;
      legMesh.castShadow = true;
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.3), shoeMat);
      shoe.position.set(0, -0.66, 0.05);
      pivot.add(legMesh, shoe);
      bodyRoot.add(pivot);
      return pivot;
    };
    const leftLeg = makeLeg(-0.13);
    const rightLeg = makeLeg(0.13);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.64, 0.28), shirtMat);
    torso.position.y = 1.04;
    torso.castShadow = true;
    bodyRoot.add(torso);

    const shirtDecorSlot = new THREE.Group();
    shirtDecorSlot.position.y = 1.04;
    bodyRoot.add(shirtDecorSlot);

    const makeArm = (xOff) => {
      const pivot = new THREE.Group();
      pivot.position.set(xOff, 1.3, 0);
      const sleeve = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.5, 0.16), shirtMat);
      sleeve.position.y = -0.22;
      sleeve.castShadow = true;
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.13), skinMat);
      hand.position.y = -0.5;
      pivot.add(sleeve, hand);
      bodyRoot.add(pivot);
      return pivot;
    };
    const leftArm = makeArm(-0.35);
    const rightArm = makeArm(0.35);

    const headGroup = new THREE.Group();
    headGroup.position.y = 1.56;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.36), skinMat);
    head.castShadow = true;
    const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.14, 0.39), hairMat);
    hairTop.position.y = 0.16;
    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.1), hairMat);
    hairBack.position.set(0, 0.04, -0.16);
    const baldShine = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 })
    );
    baldShine.scale.set(1.4, 0.25, 0.9);
    baldShine.position.set(-0.06, 0.185, 0.08);
    baldShine.visible = false;
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.03), eyeMat);
    eyeL.position.set(-0.08, 0.02, 0.185);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.08;
    headGroup.add(head, hairTop, hairBack, baldShine, eyeL, eyeR);

    const hatSlot = new THREE.Group();
    const glassesSlot = new THREE.Group();
    headGroup.add(hatSlot, glassesSlot);
    bodyRoot.add(headGroup);

    const auraSlot = new THREE.Group();
    auraSlot.position.y = 0.04;
    group.add(auraSlot);

    const petSlot = new THREE.Group();
    petSlot.position.set(0.64, 1.66, 0.12);
    group.add(petSlot);

    const hoverRgb = [];
    const hoverSlot = buildHoverboardMesh(hoverRgb);
    hoverSlot.visible = false;
    group.add(hoverSlot);

    const tagCanvas = document.createElement('canvas');
    tagCanvas.width = 512;
    tagCanvas.height = 148;
    renderNametagTexture(tagCanvas, data, false);
    const tagTexture = new THREE.CanvasTexture(tagCanvas);
    tagTexture.colorSpace = THREE.SRGBColorSpace;
    const tagMat = new THREE.SpriteMaterial({
      map: tagTexture,
      transparent: true,
      depthTest: true,
      depthWrite: false,
    });
    const tagSprite = new THREE.Sprite(tagMat);
    tagSprite.position.set(0, 2.34, 0);
    tagSprite.scale.set(1.65, 0.48, 1);
    group.add(tagSprite);

    const hitbox = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 1.85, 0.6),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    hitbox.position.y = 0.95;
    group.add(hitbox);

    const avatarRef = {
      id: data.id,
      data: { ...data },
      group,
      bodyRoot,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      headGroup,
      hairTop,
      hairBack,
      baldShine,
      shirtMat,
      hairMat,
      pantsMat,
      skinMat,
      shoeMat,
      shirtDecorSlot,
      hatSlot,
      glassesSlot,
      auraSlot,
      petSlot,
      hoverSlot,
      hoverRgb,
      hover: Boolean(data.hover),
      _lift: 0,
      rgbMaterials: [],
      auraSpinGroup: null,
      petObj: null,
      tagCanvas,
      tagTexture,
      tagSprite,
      interactMeshes: [hitbox, torso, head],
      targetPos: new THREE.Vector3(data.x ?? 0, data.y ?? 0, data.z ?? 0),
      targetYaw: (data.yaw ?? 0) + Math.PI,
      moving: Boolean(data.moving),
      sprinting: Boolean(data.sprinting),
      grounded: data.grounded !== false,
      animPhase: Math.random() * Math.PI * 2,
      emoteId: null,
      emoteTimer: 0,
      emoteBubble: '',
    };

    this._applyCosmetics(avatarRef);

    const playerInteractable = {
      stationType: 'player',
      name: data.username,
      getPrompt: (_gs, isTouch = false) => {
        const d = avatarRef.data;
        const pBadge = d.prestige > 0 ? ` · ⭐${d.prestige}` : '';
        const aBadge = d.ascension > 0 ? ` · 🔱 ${toRoman(d.ascension)}` : '';
        const act = d.activity ? ` · ${d.activity}` : '';
        return isTouch
          ? `👤 ${d.username}${pBadge}${aBadge} · Profilo & Saluta`
          : `👤 ${d.username}${pBadge}${aBadge}${act} · [E] Profilo & Saluta 👋`;
      },
      interact: () => {
        if (typeof this.callbacks.onInspectPlayer === 'function') {
          this.callbacks.onInspectPlayer(avatarRef.data);
        } else {
          this.callbacks.onWavePlayer?.(avatarRef.data);
        }
      },
    };

    for (const m of avatarRef.interactMeshes) {
      m.userData.interactable = playerInteractable;
    }

    return avatarRef;
  }

  getRadarPlayers() {
    const out = [];
    for (const av of this._avatars.values()) {
      if (!av.group.visible || av.isSelf) continue;
      out.push({
        x: av.group.position.x,
        z: av.group.position.z,
        username: av.data.username,
        ascension: av.data.ascension || 0,
      });
    }
    return out;
  }

  update(dt) {
    this._time += dt;
    const posLerp = Math.min(1, 1 - Math.exp(-dt * 12));
    const yawLerp = Math.min(1, 1 - Math.exp(-dt * 14));
    const rgbHue = (this._time * 0.24) % 1;

    for (const av of this._avatars.values()) {
      const prevX = av.group.position.x;
      const prevZ = av.group.position.z;

      av.group.position.lerp(av.targetPos, posLerp);
      av.bodyRoot.position.y -= av._lift || 0;
      av._lift = 0;
      av.group.rotation.y += shortestAngleDelta(av.group.rotation.y, av.targetYaw) * yawLerp;

      this._syncAvatarVisibility(av);

      const moveSpeed = Math.hypot(av.group.position.x - prevX, av.group.position.z - prevZ) / Math.max(dt, 0.001);
      const isMovingNow = av.moving || moveSpeed > 0.35;

      if (av.emoteTimer > 0) {
        av.emoteTimer = Math.max(0, av.emoteTimer - dt);
        if (av.emoteTimer === 0) {
          av.emoteId = null;
          av.emoteBubble = '';
          av.headGroup.rotation.set(0, 0, 0);
          av.bodyRoot.rotation.set(0, 0, 0);
          renderNametagTexture(av.tagCanvas, av.data, av.chatTimer > 0 ? av.chatBubble : '');
          av.tagTexture.needsUpdate = true;
        }
      }
      if (av.chatTimer > 0) {
        av.chatTimer = Math.max(0, av.chatTimer - dt);
        if (av.chatTimer === 0) {
          av.chatBubble = '';
          if (!(av.emoteTimer > 0)) {
            renderNametagTexture(av.tagCanvas, av.data, '');
            av.tagTexture.needsUpdate = true;
          }
        }
      }

      const activeEmote = av.emoteTimer > 0 ? av.emoteId : null;

      if (isMovingNow && av.grounded) {
        av.animPhase += dt * (av.sprinting ? 13 : 8.5);
        const swing = Math.sin(av.animPhase) * (av.sprinting ? 0.72 : 0.48);
        av.leftLeg.rotation.x = swing;
        av.rightLeg.rotation.x = -swing;
        if (!activeEmote) {
          av.leftArm.rotation.x = -swing * 0.85;
          av.leftArm.rotation.z = 0;
          av.rightArm.rotation.x = swing * 0.85;
          av.rightArm.rotation.z = 0;
          av.bodyRoot.position.y = Math.abs(Math.sin(av.animPhase)) * 0.05;
        }
      } else if (!av.grounded) {
        av.leftLeg.rotation.x = 0.35;
        av.rightLeg.rotation.x = -0.25;
        if (!activeEmote) {
          av.leftArm.rotation.x = -0.5;
          av.leftArm.rotation.z = 0;
          av.rightArm.rotation.x = -0.5;
          av.rightArm.rotation.z = 0;
          av.bodyRoot.position.y = 0;
        }
      } else {
        av.leftLeg.rotation.x *= 0.82;
        av.rightLeg.rotation.x *= 0.82;
        if (!activeEmote) {
          av.leftArm.rotation.x *= 0.82;
          av.leftArm.rotation.z *= 0.82;
          av.rightArm.rotation.x *= 0.82;
          av.rightArm.rotation.z *= 0.82;
          av.bodyRoot.position.y = Math.sin(this._time * 2.2 + av.animPhase) * 0.015;
        }
      }

      // Animazioni 3D dedicati per ciascuna delle 5 Emote!
      if (activeEmote === 'wave') {
        av.rightArm.rotation.x = -2.45;
        av.rightArm.rotation.z = 0.35 + Math.sin(this._time * 16) * 0.34;
        av.headGroup.rotation.set(0, 0, 0);
        av.bodyRoot.rotation.set(0, 0, 0);
      } else if (activeEmote === 'cheer') {
        av.leftArm.rotation.x = -2.85;
        av.rightArm.rotation.x = -2.85;
        av.leftArm.rotation.z = -0.22 + Math.sin(this._time * 14) * 0.14;
        av.rightArm.rotation.z = 0.22 - Math.sin(this._time * 14) * 0.14;
        av.bodyRoot.position.y = Math.abs(Math.sin(this._time * 9)) * 0.22;
        av.bodyRoot.rotation.set(0, 0, 0);
      } else if (activeEmote === 'monty') {
        av.headGroup.rotation.y = Math.sin(this._time * 18) * 0.38;
        av.leftArm.rotation.x = -1.1;
        av.rightArm.rotation.x = -1.1;
        av.leftArm.rotation.z = 0.45;
        av.rightArm.rotation.z = -0.45;
        av.bodyRoot.position.y = 0;
      } else if (activeEmote === 'giaguaro') {
        av.bodyRoot.rotation.x = 0.28;
        av.bodyRoot.position.y = -0.1 + Math.abs(Math.sin(this._time * 6)) * 0.06;
        av.leftArm.rotation.x = -1.35 + Math.sin(this._time * 10) * 0.25;
        av.rightArm.rotation.x = -1.35 - Math.sin(this._time * 10) * 0.25;
        av.leftArm.rotation.z = 0.15;
        av.rightArm.rotation.z = -0.15;
      } else if (activeEmote === 'dance') {
        const beat = this._time * 11;
        av.bodyRoot.position.y = Math.abs(Math.sin(beat)) * 0.14;
        av.bodyRoot.rotation.z = Math.sin(beat * 0.5) * 0.12;
        av.leftArm.rotation.x = -1.8 + Math.sin(beat) * 0.7;
        av.rightArm.rotation.x = -1.8 - Math.sin(beat) * 0.7;
        av.leftArm.rotation.z = -0.35;
        av.rightArm.rotation.z = 0.35;
        if (!isMovingNow) {
          av.leftLeg.rotation.x = Math.sin(beat) * 0.35;
          av.rightLeg.rotation.x = -Math.sin(beat) * 0.35;
        }
      } else if (activeEmote === 'cheers') {
        // 🍻 Brindisi: braccio destro alzato che oscilla, piccolo saltello.
        av.rightArm.rotation.x = -2.2 + Math.sin(this._time * 5) * 0.18;
        av.rightArm.rotation.z = 0.15;
        av.leftArm.rotation.x = -0.4;
        av.bodyRoot.position.y = Math.abs(Math.sin(this._time * 4)) * 0.06;
        av.headGroup.rotation.x = -0.18;
      } else if (activeEmote === 'polpo') {
        // 🐙 Ballo del Polpo: tutto il corpo ondeggia, braccia a onda.
        const w = this._time * 6;
        av.bodyRoot.rotation.z = Math.sin(w) * 0.22;
        av.bodyRoot.position.y = Math.abs(Math.sin(w)) * 0.08;
        av.leftArm.rotation.x = -1.3;
        av.rightArm.rotation.x = -1.3;
        av.leftArm.rotation.z = -0.9 + Math.sin(w + 1) * 0.6;
        av.rightArm.rotation.z = 0.9 + Math.sin(w + 2.4) * 0.6;
        av.headGroup.rotation.y = Math.sin(w * 0.5) * 0.3;
      } else if (activeEmote === 'money') {
        // 💸 Pioggia di Soldi: lancia banconote in aria a braccia alterne.
        const t = this._time * 9;
        av.leftArm.rotation.x = -2.6 + Math.max(0, Math.sin(t)) * 1.2;
        av.rightArm.rotation.x = -2.6 + Math.max(0, Math.sin(t + Math.PI)) * 1.2;
        av.leftArm.rotation.z = -0.3;
        av.rightArm.rotation.z = 0.3;
        av.bodyRoot.position.y = Math.abs(Math.sin(t * 0.5)) * 0.05;
      } else {
        av.headGroup.rotation.y *= 0.8;
        av.bodyRoot.rotation.x *= 0.8;
        av.bodyRoot.rotation.z *= 0.8;
      }

      if (av.auraSpinGroup) {
        av.auraSpinGroup.rotation.y += dt * 1.5;
      }

      // 🛹 Hoverboard: corpo sollevato, gambe ferme, tavola che ondeggia.
      av.hoverSlot.visible = av.hover;
      if (av.hover) {
        const bob = Math.sin(this._time * 2.6 + av.animPhase) * 0.025;
        av.hoverSlot.position.y = bob;
        av.hoverSlot.rotation.z = Math.sin(this._time * 1.7 + av.animPhase) * 0.04;
        av._lift = HOVER_LIFT + bob;
        av.bodyRoot.position.y += av._lift;
        av.leftLeg.rotation.x = 0.12;
        av.rightLeg.rotation.x = -0.12;
        for (const mat of av.hoverRgb) {
          mat.color.setHSL(rgbHue, 0.95, 0.58);
          if (mat.emissive) mat.emissive.setHSL(rgbHue, 0.95, 0.5);
        }
      }

      if (av.petObj) {
        av.petObj.position.y = Math.sin(this._time * 3.1 + av.animPhase) * 0.09;
        av.petObj.rotation.y += dt * 1.3;
      }

      for (const mat of av.rgbMaterials) {
        mat.color.setHSL(rgbHue, 0.92, 0.58);
        if (mat.emissive) mat.emissive.setHSL(rgbHue, 0.92, 0.48);
      }
    }
  }

  dispose() {
    for (const id of [...this._avatars.keys()]) {
      this.removePlayer(id);
    }
    this._sharedJuveTex?.dispose();
    this._sharedIbizaTex?.dispose();
    this._sharedGiaguaroTex?.dispose();
    this._sharedJuveTex = null;
    this._sharedIbizaTex = null;
    this._sharedGiaguaroTex = null;
    this.scene.remove(this.root);
    disposeObject3D(this.root);
  }
}
