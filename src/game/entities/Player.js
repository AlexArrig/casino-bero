import * as THREE from 'three';

const RAYCAST_CENTER = new THREE.Vector2(0, 0);
/** v5.111.0: in casa i piedi non salgono oltre questa quota (occhi sotto il soffitto da 4,2 m). */
const HOME_MAX_FEET = 2.37;

export class Player {
  /**
   * @param {THREE.PerspectiveCamera} camera
   * @param {import('../core/InputManager.js').InputManager} input
   * @param {import('./World.js').World} world
   */
  constructor(camera, input, world) {
    this.camera = camera;
    this.input = input;
    this.world = world;

    // Il giocatore si sveglia in Camera di Berò guardando verso il PC 3-schermi e la porta della Cucina-Casinò
    this.position = new THREE.Vector3(-0.3, 0, 12.2);
    this.eyeHeight = 1.68;
    this.hoverLift = 0; // 🛹 Hoverboard RGB (v5.64.0): quanto sei sollevato da terra
    /** Quota del pavimento su cui stai (v5.59.0: piano di sopra degli uffici del Maffucci). */
    this.floorY = 0;
    this.radius = 0.45;
    this.walkSpeed = 4.5;
    this.sprintSpeed = 8.3;
    this.jumpSpeed = 6.2;
    this.gravity = 18.0;
    /** 🦘 Doppio salto (v5.110.0): main.js dice se si può (Ascensione I+ e opzione accesa). */
    this.canDoubleJump = () => false;
    this.onDoubleJump = null;
    this.doubleJumpSpeed = 5.4;
    this._doubleJumpUsed = false;
    this.verticalVelocity = 0;
    this.isGrounded = true;
    this.stamina = 100;
    this.maxStamina = 100;
    this.staminaExhausted = false;
    this.isActuallySprinting = false;
    this.lookSensitivity = 0.0021;
    this.interactDistance = 3.5;

    this.yaw = -0.18;
    this.pitch = -0.04;
    this._bobTimer = 0;

    this.raycaster = new THREE.Raycaster();
    this.raycaster.far = this.interactDistance;
    this.focusedInteractable = null;

    this._forward = new THREE.Vector3();
    this._right = new THREE.Vector3();

    // Terza persona durante le emote (v5.45.0)
    this.thirdPersonTime = 0;
    this._orbitYaw = 0;
    this._orbitPitch = 0;
    this._orbitDist = 0;
  }

  /** Passa in terza persona per `seconds`: la telecamera parte davanti al Berò e gira col mouse. */
  startThirdPerson(seconds) {
    this.thirdPersonTime = Math.max(0, Number(seconds) || 0);
    this._orbitYaw = this.yaw + Math.PI;
    this._orbitPitch = 0.28;
    this._orbitDist = 0.6;
  }

  isThirdPerson() {
    return this.thirdPersonTime > 0;
  }

  stopThirdPerson() {
    this.thirdPersonTime = 0;
    this._syncCamera(0);
  }

  _updateThirdPerson(dt) {
    const look = this.input.consumeLookDelta();
    this._orbitYaw -= look.x * this.lookSensitivity;
    // Pitch > 0 = telecamera più in alto che guarda giù.
    this._orbitPitch = Math.max(-0.3, Math.min(1.1, this._orbitPitch + look.y * this.lookSensitivity));
    // La telecamera si allontana piano fino a 3,2 m, ma si ferma prima di un muro.
    this._orbitDist = Math.min(3.2, this._orbitDist + dt * 6);
    const headY = this.position.y + 1.25;
    const cp = Math.cos(this._orbitPitch);
    const dirX = -Math.sin(this._orbitYaw) * cp;
    const dirZ = -Math.cos(this._orbitYaw) * cp;
    const up = Math.sin(this._orbitPitch);
    let dist = 0;
    for (let d = 0.2; d <= this._orbitDist + 1e-6; d += 0.1) {
      const x = this.position.x - dirX * d;
      const z = this.position.z - dirZ * d;
      const r = this.world.resolveCollisions(x, z, 0.2, this.floorLevel);
      if (Math.abs(r.x - x) > 0.01 || Math.abs(r.z - z) > 0.01) break;
      dist = d;
    }
    this.camera.position.set(
      this.position.x - dirX * dist,
      Math.max(0.35, headY + up * dist),
      this.position.z - dirZ * dist
    );
    this.camera.lookAt(this.position.x, headY, this.position.z);
  }

  init() {
    this._syncCamera(0);
  }

  teleportToBedroom() {
    this.floorY = 0;
    this.position.set(-0.3, 0, 12.2);
    this.verticalVelocity = 0;
    this.isGrounded = true;
    this.yaw = -0.18;
    this.pitch = -0.04;
    this._bobTimer = 0;
    this._syncCamera(0);
  }

  /** "Va' qui" del Quest Log: davanti a un gioco, già girato verso di lui. */
  /** Piano su cui stai: 0 a terra, 1 al piano di sopra. */
  get floorLevel() {
    return this.floorY > 6 ? 2 : this.floorY > 1 ? 1 : 0; // 2 = Attico del Padrone (v5.118.0)
  }

  teleportTo(x, z, yaw, floorY = 0) {
    this.floorY = floorY;
    this.position.set(x, floorY, z);
    this.verticalVelocity = 0;
    this.isGrounded = true;
    this.yaw = yaw;
    this.pitch = -0.08;
    this._bobTimer = 0;
    this._syncCamera(0);
  }

  teleportToKitchen() {
    this.floorY = 0;
    this.position.set(0, 0, 4.6);
    this.verticalVelocity = 0;
    this.isGrounded = true;
    this.yaw = 0;
    this.pitch = -0.04;
    this._bobTimer = 0;
    this._syncCamera(0);
  }

  update(dt, isPlaying, speedMultiplier = 1) {
    if (!isPlaying) {
      this.focusedInteractable = null;
      return;
    }

    if (this.thirdPersonTime > 0) {
      this.focusedInteractable = null;
      const mv = this.input.getMoveVector();
      this.thirdPersonTime = Math.max(0, this.thirdPersonTime - dt);
      // Muoversi o saltare chiude l'emote e torna in prima persona.
      if (mv.x !== 0 || mv.z !== 0 || this.thirdPersonTime === 0) {
        this.thirdPersonTime = 0;
        this.onThirdPersonEnd?.();
        this._syncCamera(0);
      } else {
        this._updateThirdPerson(dt);
        return;
      }
    }

    // Rotazione camera (prima persona)
    const look = this.input.consumeLookDelta();
    this.yaw -= look.x * this.lookSensitivity;
    this.pitch -= look.y * this.lookSensitivity;
    this.pitch = Math.max(-1.35, Math.min(1.35, this.pitch));

    // Salto con Space o pulsante touch
    if (this.input.consumeJump()) {
      if (this.isGrounded) {
        this.verticalVelocity = this.jumpSpeed;
        this.isGrounded = false;
        this._doubleJumpUsed = false;
      } else if (!this._doubleJumpUsed && this.canDoubleJump()) {
        // 🦘 secondo salto a mezz'aria: riparte da fermo verso l'alto, una volta per salto
        this.verticalVelocity = this.doubleJumpSpeed;
        this._doubleJumpUsed = true;
        this.onDoubleJump?.();
      }
    }

    // 🧗 v5.111.0: in casa il "pavimento" può essere il piano di un oggetto (scrivania, letto, tavolo)
    const atHome = this.position.x < 300 && this.position.x > -1000 && this.floorY === 0; // 🌕 sulla Luna (x < −1000) niente mobili
    const base = atHome
      ? Math.max(this.floorY, this.world.getGroundHeight?.(this.position.x, this.position.z, this.radius, this.position.y) ?? 0)
      : this.floorY;
    if (this.isGrounded && this.position.y > base + 0.01) {
      this.isGrounded = false; // sei sceso dal bordo: si cade
      this.verticalVelocity = Math.min(this.verticalVelocity, 0);
    }
    if (!this.isGrounded || this.position.y > base) {
      this.verticalVelocity -= this.gravity * dt;
      this.position.y += this.verticalVelocity * dt;
      if (atHome && this.position.y > HOME_MAX_FEET) {
        this.position.y = HOME_MAX_FEET; // testa contro il soffitto
        this.verticalVelocity = Math.min(this.verticalVelocity, 0);
      }
      if (this.position.y <= base) {
        this.position.y = base;
        this.verticalVelocity = 0;
        this.isGrounded = true;
        this._doubleJumpUsed = false;
      }
    }

    // Movimento WASD sul piano XZ + Stamina del Berò
    const move = this.input.getMoveVector();
    const isMoving = move.x !== 0 || move.z !== 0;
    const wantsSprint = this.input.isSprinting() && isMoving;
    const hasSpeedBoost = speedMultiplier > 1.01;

    if (wantsSprint && !this.staminaExhausted && this.stamina > 0) {
      this.isActuallySprinting = true;
      this.stamina = Math.max(0, this.stamina - dt * (hasSpeedBoost ? 24 : 34));
      if (this.stamina <= 0) {
        this.staminaExhausted = true;
        this.isActuallySprinting = false;
      }
    } else {
      this.isActuallySprinting = false;
      const regenRate = hasSpeedBoost ? (isMoving ? 24 : 36) : isMoving ? 18 : 28;
      this.stamina = Math.min(this.maxStamina, this.stamina + dt * regenRate);
      if (this.staminaExhausted && this.stamina >= 25) {
        this.staminaExhausted = false;
      }
    }

    const baseSpeed = this.isActuallySprinting ? this.sprintSpeed : this.walkSpeed;
    const speed = baseSpeed * Math.max(0.5, Number(speedMultiplier) || 1);

    this._forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    this._right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    const dx = (this._forward.x * move.z + this._right.x * move.x) * speed * dt;
    const dz = (this._forward.z * move.z + this._right.z * move.x) * speed * dt;

    if (dx !== 0 || dz !== 0) {
      const resolved = this.world.resolveCollisions(
        this.position.x + dx,
        this.position.z + dz,
        this.radius,
        this.floorLevel,
        this.position.y
      );
      this.position.x = resolved.x;
      this.position.z = resolved.z;
      if (this.isGrounded) {
        this._bobTimer += dt * (this.isActuallySprinting ? 14 : 9);
      }
    } else {
      // Riporta dolcemente il bobbing verso 0
      this._bobTimer = 0;
    }

    const bobOffset = this.isGrounded && (dx !== 0 || dz !== 0) ? Math.sin(this._bobTimer) * 0.032 : 0;
    this._syncCamera(bobOffset);
    this._updateFocusedInteractable();
  }

  _syncCamera(bobOffset) {
    // Sull'hoverboard niente passi: si ondeggia piano.
    const bob = this.hoverLift > 0.05 ? Math.sin(performance.now() / 380) * 0.018 : bobOffset;
    this.camera.position.set(
      this.position.x,
      this.eyeHeight + this.hoverLift + this.position.y + bob,
      this.position.z
    );
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
  }

  _isMeshVisible(obj) {
    let cur = obj;
    while (cur) {
      if (!cur.visible) return false;
      cur = cur.parent;
    }
    return true;
  }

  _updateFocusedInteractable() {
    this.raycaster.setFromCamera(RAYCAST_CENTER, this.camera);
    const hits = this.raycaster.intersectObjects(this.world.interactableMeshes, false);

    const visibleHit = hits.find((h) => h.object?.userData?.interactable && this._isMeshVisible(h.object));
    if (visibleHit) {
      this.focusedInteractable = visibleHit.object.userData.interactable;
    } else {
      this.focusedInteractable = null;
    }
  }

  triggerInteract(gameState) {
    if (this.focusedInteractable && typeof this.focusedInteractable.interact === 'function') {
      this.focusedInteractable.interact(gameState);
    }
  }

  dispose() {
    this.focusedInteractable = null;
  }
}
