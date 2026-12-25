import * as THREE from 'three';

const RAYCAST_CENTER = new THREE.Vector2(0, 0);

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
    this.radius = 0.45;
    this.walkSpeed = 4.5;
    this.sprintSpeed = 8.3;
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
  }

  init() {
    this._syncCamera(0);
  }

  teleportToBedroom() {
    this.position.set(-0.3, 0, 12.2);
    this.yaw = -0.18;
    this.pitch = -0.04;
    this._bobTimer = 0;
    this._syncCamera(0);
  }

  teleportToKitchen() {
    this.position.set(0, 0, 4.6);
    this.yaw = 0;
    this.pitch = -0.04;
    this._bobTimer = 0;
    this._syncCamera(0);
  }

  update(dt, isPlaying) {
    if (!isPlaying) {
      this.focusedInteractable = null;
      return;
    }

    // Rotazione camera (prima persona)
    const look = this.input.consumeLookDelta();
    this.yaw -= look.x * this.lookSensitivity;
    this.pitch -= look.y * this.lookSensitivity;
    this.pitch = Math.max(-1.35, Math.min(1.35, this.pitch));

    // Movimento WASD sul piano XZ + Stamina del Berò
    const move = this.input.getMoveVector();
    const isMoving = move.x !== 0 || move.z !== 0;
    const wantsSprint = this.input.isSprinting() && isMoving;

    if (wantsSprint && !this.staminaExhausted && this.stamina > 0) {
      this.isActuallySprinting = true;
      this.stamina = Math.max(0, this.stamina - dt * 34);
      if (this.stamina <= 0) {
        this.staminaExhausted = true;
        this.isActuallySprinting = false;
      }
    } else {
      this.isActuallySprinting = false;
      this.stamina = Math.min(this.maxStamina, this.stamina + dt * (isMoving ? 18 : 28));
      if (this.staminaExhausted && this.stamina >= 25) {
        this.staminaExhausted = false;
      }
    }

    const speed = this.isActuallySprinting ? this.sprintSpeed : this.walkSpeed;

    this._forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    this._right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    const dx = (this._forward.x * move.z + this._right.x * move.x) * speed * dt;
    const dz = (this._forward.z * move.z + this._right.z * move.x) * speed * dt;

    if (dx !== 0 || dz !== 0) {
      const resolved = this.world.resolveCollisions(
        this.position.x + dx,
        this.position.z + dz,
        this.radius
      );
      this.position.x = resolved.x;
      this.position.z = resolved.z;
      this._bobTimer += dt * (this.isActuallySprinting ? 14 : 9);
    } else {
      // Riporta dolcemente il bobbing verso 0
      this._bobTimer = 0;
    }

    const bobOffset = dx !== 0 || dz !== 0 ? Math.sin(this._bobTimer) * 0.032 : 0;
    this._syncCamera(bobOffset);
    this._updateFocusedInteractable();
  }

  _syncCamera(bobOffset) {
    this.camera.position.set(this.position.x, this.eyeHeight + bobOffset, this.position.z);
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;
  }

  _updateFocusedInteractable() {
    this.raycaster.setFromCamera(RAYCAST_CENTER, this.camera);
    const hits = this.raycaster.intersectObjects(this.world.interactableMeshes, false);

    if (hits.length > 0 && hits[0].object?.userData?.interactable) {
      this.focusedInteractable = hits[0].object.userData.interactable;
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
