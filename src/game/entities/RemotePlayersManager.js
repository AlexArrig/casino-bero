import * as THREE from 'three';
import { disposeObject3D } from '../../core/Engine.js';
import { toRoman } from '../AscensionCatalog.js';
import { getEmoteById, sanitizeAvatarPayload } from '../AvatarCatalog.js';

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

  ctx.font = '800 40px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = data.ascension > 0 ? '#9ef5ff' : '#fff5d6';
  ctx.fillText(nameLine.slice(0, 28), w / 2, h * 0.36);

  ctx.font = '700 28px "Segoe UI", system-ui, sans-serif';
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
  }

  _getJuveTex() {
    if (!this._sharedJuveTex) this._sharedJuveTex = createJuveShirtTexture();
    return this._sharedJuveTex;
  }

  _getIbizaTex() {
    if (!this._sharedIbizaTex) this._sharedIbizaTex = createIbizaShirtTexture();
    return this._sharedIbizaTex;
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
      this.world?.interactableMeshes?.push(...av.interactMeshes);
    }

    av.targetPos.set(normalized.x ?? 0, normalized.y ?? 0, normalized.z ?? 0);
    av.targetYaw = (normalized.yaw ?? 0) + Math.PI;
    av.moving = Boolean(normalized.moving);
    av.sprinting = Boolean(normalized.sprinting);
    av.grounded = normalized.grounded !== false;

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
      (prev.ascension >= 1) !== (normalized.ascension >= 1);

    av.data = normalized;

    if (tagChanged) {
      renderNametagTexture(av.tagCanvas, normalized, av.emoteTimer > 0 ? av.emoteBubble : '');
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
    if (av.shirtMat && (av.shirtMat.map === this._sharedJuveTex || av.shirtMat.map === this._sharedIbizaTex)) {
      av.shirtMat.map = null;
    }
    disposeObject3D(av.group);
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

  getAvatarWorldPosition(playerId) {
    const av = this._avatars.get(playerId);
    if (!av || !av.group.visible) return null;
    return av.group.position.clone().add(new THREE.Vector3(0, 1.85, 0));
  }

  _syncAvatarVisibility(av) {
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
      av.hairMat.emissive.setHex(cfg.hr === 'neon' ? 0x06b6d4 : 0x000000);
      av.hairMat.emissiveIntensity = cfg.hr === 'neon' ? 0.55 : 0;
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
    } else if (effectiveHat === 'royal_crown') {
      const crown = new THREE.Group();
      crown.position.y = 0.3;
      const crownBand = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.085, 10), goldMat);
      crown.add(crownBand);
      const gemMat = new THREE.MeshStandardMaterial({ color: 0xff2a55, emissive: 0xb91c1c, emissiveIntensity: 0.8 });
      for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.095, 4), goldMat);
        spike.position.set(Math.cos(a) * 0.125, 0.075, Math.sin(a) * 0.125);
        const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), gemMat);
        gem.position.set(Math.cos(a) * 0.145, 0, Math.sin(a) * 0.145);
        crown.add(spike, gem);
      }
      av.hatSlot.add(crown);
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
    if (cfg.g === 'shades' || cfg.g === 'gold_shades') {
      const frameMat =
        cfg.g === 'gold_shades'
          ? goldMat
          : new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2, metalness: 0.4 });
      const lensMat = new THREE.MeshStandardMaterial({ color: 0x090b10, roughness: 0.1, metalness: 0.85 });
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.028, 0.04), frameMat);
      bridge.position.set(0, 0.035, 0.195);
      const lensL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.075, 0.03), lensMat);
      lensL.position.set(-0.085, 0.015, 0.198);
      const lensR = lensL.clone();
      lensR.position.x = 0.085;
      av.glassesSlot.add(bridge, lensL, lensR);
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
      } else if (effectiveAura === 'patron_aura') {
        const outer = new THREE.Mesh(
          new THREE.RingGeometry(0.38, 0.54, 24),
          new THREE.MeshBasicMaterial({ color: 0x38e8ff, side: THREE.DoubleSide, transparent: true, opacity: 0.8 })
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
      shirtDecorSlot,
      hatSlot,
      glassesSlot,
      auraSlot,
      petSlot,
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
      if (!av.group.visible) continue;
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
          renderNametagTexture(av.tagCanvas, av.data, '');
          av.tagTexture.needsUpdate = true;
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
      } else {
        av.headGroup.rotation.y *= 0.8;
        av.bodyRoot.rotation.x *= 0.8;
        av.bodyRoot.rotation.z *= 0.8;
      }

      if (av.auraSpinGroup) {
        av.auraSpinGroup.rotation.y += dt * 1.5;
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
    this._sharedJuveTex = null;
    this._sharedIbizaTex = null;
    this.scene.remove(this.root);
    disposeObject3D(this.root);
  }
}
