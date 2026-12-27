import * as THREE from 'three';
import { disposeObject3D } from '../../core/Engine.js';
import { toRoman } from '../AscensionCatalog.js';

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

function renderNametagTexture(canvas, data, waveActive = false) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const badges = [];
  if (data.ascension > 0) badges.push(`🔱 ${toRoman(data.ascension)}`);
  if (data.prestige > 0) badges.push(`⭐${data.prestige}`);
  const badgeStr = badges.length > 0 ? ` · ${badges.join(' ')}` : '';
  const nameLine = `${data.username}${badgeStr}`;
  const subLine = waveActive
    ? '👋 Ti sta salutando!'
    : data.activity
      ? data.activity
      : data.vipTitle
        ? data.vipTitle
        : `Giorno ${data.dayNumber || 1}`;

  // Pill principale
  drawRoundedRect(ctx, 18, 12, w - 36, h - 24, 24);
  ctx.fillStyle = data.ascension > 0 ? 'rgba(18, 12, 34, 0.88)' : 'rgba(14, 14, 24, 0.84)';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = waveActive
    ? '#2ed573'
    : data.ascension > 0
      ? '#38e8ff'
      : data.prestige >= 5
        ? '#ffd54f'
        : 'rgba(244, 196, 78, 0.78)';
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Nome + badge
  ctx.font = '800 40px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = data.ascension > 0 ? '#9ef5ff' : '#fff5d6';
  ctx.fillText(nameLine.slice(0, 28), w / 2, h * 0.36);

  // Sottotitolo attività / titolo VIP
  ctx.font = '700 28px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = waveActive ? '#7bed9f' : data.activity ? '#ffd54f' : '#d7d1e8';
  ctx.fillText(subLine.slice(0, 32), w / 2, h * 0.7);
}

/**
 * Gestisce gli avatar 3D low-poly degli altri giocatori online nella stanza condivisa.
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

    for (const [id, data] of remotePlayersMap.entries()) {
      this.upsertPlayer(data);
    }
  }

  upsertPlayer(data) {
    if (!data?.id) return;
    let av = this._avatars.get(data.id);
    if (!av) {
      av = this._createAvatar(data);
      this._avatars.set(data.id, av);
      this.root.add(av.group);
      this.world?.interactableMeshes?.push(...av.interactMeshes);
    }

    av.targetPos.set(data.x ?? 0, data.y ?? 0, data.z ?? 0);
    // In Player.js: forward = (-sin(yaw), -cos(yaw)); il modello locale guarda verso +Z, quindi rotY = yaw + Math.PI
    av.targetYaw = (data.yaw ?? 0) + Math.PI;
    av.moving = Boolean(data.moving);
    av.sprinting = Boolean(data.sprinting);
    av.grounded = data.grounded !== false;

    const prev = av.data;
    const tagChanged =
      prev.username !== data.username ||
      prev.prestige !== data.prestige ||
      prev.ascension !== data.ascension ||
      prev.vipTitle !== data.vipTitle ||
      prev.activity !== data.activity ||
      prev.dayNumber !== data.dayNumber;

    av.data = { ...data };

    if (tagChanged) {
      this._refreshTagAndFlex(av);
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
    disposeObject3D(av.group);
  }

  triggerWave(playerId) {
    const av = this._avatars.get(playerId);
    if (!av) return;
    av.waveTimer = 2.8;
    renderNametagTexture(av.tagCanvas, av.data, true);
    av.tagTexture.needsUpdate = true;
  }

  _syncAvatarVisibility(av) {
    if (this.visibilityMode === 'off') {
      av.group.visible = false;
      return;
    }
    if (this.visibilityMode === 'common') {
      const inBed = isInsideBedroom(av.group.position.x, av.group.position.z);
      av.group.visible = !inBed;
      return;
    }
    av.group.visible = true;
  }

  _refreshTagAndFlex(av) {
    const d = av.data;
    if (av.crownGroup) {
      av.crownGroup.visible = (d.prestige || 0) >= 5;
    }
    if (av.patronHalo) {
      av.patronHalo.visible = (d.ascension || 0) >= 1;
    }
    renderNametagTexture(av.tagCanvas, d, av.waveTimer > 0);
    av.tagTexture.needsUpdate = true;
  }

  _createAvatar(data) {
    const hash = hashString(data.username || data.id);
    const shirtColor = SHIRT_PALETTE[hash % SHIRT_PALETTE.length];
    const hairColor = HAIR_PALETTE[(hash >>> 3) % HAIR_PALETTE.length];

    const group = new THREE.Group();
    group.position.set(data.x ?? 0, data.y ?? 0, data.z ?? 0);
    group.rotation.y = (data.yaw ?? 0) + Math.PI;

    const shirtMat = new THREE.MeshStandardMaterial({
      color: shirtColor,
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
      color: hairColor,
      roughness: 0.72,
      flatShading: true,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x11131a });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffd54f,
      emissive: 0x8a5800,
      emissiveIntensity: 0.4,
      metalness: 0.88,
      roughness: 0.2,
    });

    const bodyRoot = new THREE.Group();
    group.add(bodyRoot);

    // Gambe articolate (pivot all'anca y = 0.72)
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

    // Torso / Felpa
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.64, 0.28), shirtMat);
    torso.position.y = 1.04;
    torso.castShadow = true;
    bodyRoot.add(torso);

    // Braccia articolate (pivot alla spalla y = 1.30)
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

    // Testa + Capelli + Occhi
    const headGroup = new THREE.Group();
    headGroup.position.y = 1.56;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.36), skinMat);
    head.castShadow = true;
    const hairTop = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.14, 0.39), hairMat);
    hairTop.position.y = 0.16;
    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.1), hairMat);
    hairBack.position.set(0, 0.04, -0.16);
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.03), eyeMat);
    eyeL.position.set(-0.08, 0.02, 0.185);
    const eyeR = eyeL.clone();
    eyeR.position.x = 0.08;
    headGroup.add(head, hairTop, hairBack, eyeL, eyeR);

    // Corona Reale (Prestigio ⭐5+)
    const crownGroup = new THREE.Group();
    crownGroup.position.y = 0.3;
    const crownBand = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.08, 8), goldMat);
    crownGroup.add(crownBand);
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.09, 4), goldMat);
      spike.position.set(Math.cos(a) * 0.11, 0.07, Math.sin(a) * 0.11);
      crownGroup.add(spike);
    }
    crownGroup.visible = (data.prestige || 0) >= 5;
    headGroup.add(crownGroup);

    bodyRoot.add(headGroup);

    // Aura Patron ai piedi (Ascensione 🔱 I+)
    const patronHalo = new THREE.Mesh(
      new THREE.RingGeometry(0.36, 0.52, 24),
      new THREE.MeshBasicMaterial({
        color: 0x38e8ff,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.75,
      })
    );
    patronHalo.rotation.x = -Math.PI / 2;
    patronHalo.position.y = 0.04;
    patronHalo.visible = (data.ascension || 0) >= 1;
    group.add(patronHalo);

    // Nametag Sprite fluttuante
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
    tagSprite.position.set(0, 2.28, 0);
    tagSprite.scale.set(1.65, 0.48, 1);
    group.add(tagSprite);

    // Hitbox interazione [E] Saluta amico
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
      crownGroup,
      patronHalo,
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
      waveTimer: 0,
    };

    const playerInteractable = {
      stationType: 'player',
      name: data.username,
      getPrompt: (_gs, isTouch = false) => {
        const d = avatarRef.data;
        const pBadge = d.prestige > 0 ? ` · ⭐${d.prestige}` : '';
        const aBadge = d.ascension > 0 ? ` · 🔱 ${toRoman(d.ascension)}` : '';
        const act = d.activity ? ` · ${d.activity}` : '';
        return isTouch
          ? `👤 ${d.username}${pBadge}${aBadge} · Saluta 👋`
          : `👤 ${d.username}${pBadge}${aBadge}${act} · [E] Saluta 👋`;
      },
      interact: () => {
        this.callbacks.onWavePlayer?.(avatarRef.data);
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

    for (const av of this._avatars.values()) {
      const prevX = av.group.position.x;
      const prevZ = av.group.position.z;

      av.group.position.lerp(av.targetPos, posLerp);
      av.group.rotation.y += shortestAngleDelta(av.group.rotation.y, av.targetYaw) * yawLerp;

      this._syncAvatarVisibility(av);

      const moveSpeed = Math.hypot(av.group.position.x - prevX, av.group.position.z - prevZ) / Math.max(dt, 0.001);
      const isMovingNow = av.moving || moveSpeed > 0.35;

      if (av.waveTimer > 0) {
        av.waveTimer = Math.max(0, av.waveTimer - dt);
        if (av.waveTimer === 0) {
          renderNametagTexture(av.tagCanvas, av.data, false);
          av.tagTexture.needsUpdate = true;
        }
      }

      if (isMovingNow && av.grounded) {
        av.animPhase += dt * (av.sprinting ? 13 : 8.5);
        const swing = Math.sin(av.animPhase) * (av.sprinting ? 0.72 : 0.48);
        av.leftLeg.rotation.x = swing;
        av.rightLeg.rotation.x = -swing;
        av.leftArm.rotation.x = -swing * 0.85;
        if (av.waveTimer <= 0) {
          av.rightArm.rotation.x = swing * 0.85;
          av.rightArm.rotation.z = 0;
        }
        av.bodyRoot.position.y = Math.abs(Math.sin(av.animPhase)) * 0.05;
      } else if (!av.grounded) {
        av.leftLeg.rotation.x = 0.35;
        av.rightLeg.rotation.x = -0.25;
        av.leftArm.rotation.x = -0.5;
        if (av.waveTimer <= 0) {
          av.rightArm.rotation.x = -0.5;
          av.rightArm.rotation.z = 0;
        }
        av.bodyRoot.position.y = 0;
      } else {
        av.leftLeg.rotation.x *= 0.82;
        av.rightLeg.rotation.x *= 0.82;
        av.leftArm.rotation.x *= 0.82;
        if (av.waveTimer <= 0) {
          av.rightArm.rotation.x *= 0.82;
          av.rightArm.rotation.z *= 0.82;
        }
        av.bodyRoot.position.y = Math.sin(this._time * 2.2 + av.animPhase) * 0.015;
      }

      // Animazione saluto mano alzata 👋
      if (av.waveTimer > 0) {
        av.rightArm.rotation.x = -2.45;
        av.rightArm.rotation.z = 0.35 + Math.sin(this._time * 16) * 0.32;
      }

      if (av.patronHalo?.visible) {
        av.patronHalo.rotation.z += dt * 1.4;
      }
    }
  }

  dispose() {
    for (const id of [...this._avatars.keys()]) {
      this.removePlayer(id);
    }
    this.scene.remove(this.root);
    disposeObject3D(this.root);
  }
}
