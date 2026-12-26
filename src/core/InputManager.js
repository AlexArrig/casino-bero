export function detectTouchDevice() {
  if (typeof window === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isMobileUa = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  const isIpadDesktopUa =
    navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1;
  const hasFinePointer = Boolean(window.matchMedia?.('(pointer: fine)').matches);
  const hasHover = Boolean(window.matchMedia?.('(hover: hover)').matches);
  const primaryCoarse = Boolean(window.matchMedia?.('(pointer: coarse)').matches);

  // Su PC desktop/laptop con mouse o trackpad (anche con schermo touchscreen o maxTouchPoints > 0)
  // usa sempre i controlli PC e NON mostrare i controlli touch mobile!
  if (!isMobileUa && !isIpadDesktopUa && hasFinePointer && hasHover) {
    return false;
  }
  return Boolean(isMobileUa || isIpadDesktopUa || (primaryCoarse && !hasHover));
}

export class InputManager {
  /**
   * @param {HTMLElement} targetElement Elemento su cui attivare PointerLock (es. canvas)
   */
  constructor(targetElement) {
    this.targetElement = targetElement;
    this.isTouchDevice = detectTouchDevice();
    this.keys = new Set();
    this.isPointerLocked = false;

    this._lookDeltaX = 0;
    this._lookDeltaY = 0;
    this._virtualMove = { x: 0, z: 0, sprint: false };
    this._gamepadMove = { x: 0, z: 0, sprint: false };
    this._touchSprintBtn = false;
    this._jumpQueued = false;
    this._listeners = new Map();

    this._onKeyDown = this._handleKeyDown.bind(this);
    this._onKeyUp = this._handleKeyUp.bind(this);
    this._onMouseMove = this._handleMouseMove.bind(this);
    this._onMouseDown = this._handleMouseDown.bind(this);
    this._onPointerLockChange = this._handlePointerLockChange.bind(this);
    this._onPointerLockError = this._handlePointerLockError.bind(this);
    this._onWindowBlur = this._handleWindowBlur.bind(this);
  }

  init() {
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('mousemove', this._onMouseMove);
    window.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('blur', this._onWindowBlur);
    document.addEventListener('pointerlockchange', this._onPointerLockChange);
    document.addEventListener('pointerlockerror', this._onPointerLockError);
  }

  /**
   * Sottoscrive un evento disaccoppiato ('interact', 'reloadChips', 'toggleFps', 'pointerLockChange').
   * @param {string} event
   * @param {(payload?: any) => void} handler
   * @returns {() => void}
   */
  on(event, handler) {
    if (!this._listeners.has(event)) {
      this._listeners.set(event, new Set());
    }
    this._listeners.get(event).add(handler);
    return () => this._listeners.get(event)?.delete(handler);
  }

  _emit(event, payload) {
    const handlers = this._listeners.get(event);
    if (!handlers) return;
    for (const handler of handlers) {
      handler(payload);
    }
  }

  supportsPointerLock() {
    return Boolean(this.targetElement && typeof this.targetElement.requestPointerLock === 'function');
  }

  requestPointerLock() {
    if (!this.supportsPointerLock() || this.isPointerLocked) return false;
    try {
      const promise = this.targetElement.requestPointerLock();
      if (promise && typeof promise.catch === 'function') {
        promise.catch(() => {
          this._emit('pointerLockError');
        });
      }
      return true;
    } catch {
      this._emit('pointerLockError');
      return false;
    }
  }

  exitPointerLock() {
    if (document.pointerLockElement && typeof document.exitPointerLock === 'function') {
      document.exitPointerLock();
    }
  }

  /**
   * Imposta il vettore di movimento dal joystick virtuale mobile.
   * @param {number} x [-1, 1] destra/sinistra
   * @param {number} z [-1, 1] avanti/indietro
   * @param {boolean} [sprint]
   */
  setVirtualMove(x, z, sprint = false) {
    this._virtualMove.x = Math.max(-1, Math.min(1, x));
    this._virtualMove.z = Math.max(-1, Math.min(1, z));
    this._virtualMove.sprint = Boolean(sprint);
  }

  setGamepadMove(x, z, sprint = false) {
    this._gamepadMove.x = Math.max(-1, Math.min(1, x));
    this._gamepadMove.z = Math.max(-1, Math.min(1, z));
    this._gamepadMove.sprint = Boolean(sprint);
  }

  setTouchSprint(active) {
    this._touchSprintBtn = Boolean(active);
  }

  queueJump() {
    this._jumpQueued = true;
  }

  consumeJump() {
    const queued = this._jumpQueued;
    this._jumpQueued = false;
    return queued;
  }

  /**
   * Aggiunge un delta di rotazione camera (usato dal touch-look mobile).
   */
  addLookDelta(dx, dy) {
    this._lookDeltaX += Math.max(-140, Math.min(140, dx));
    this._lookDeltaY += Math.max(-140, Math.min(140, dy));
  }

  /**
   * Invia un'azione disaccoppiata (usata dai pulsanti touch).
   */
  triggerAction(action) {
    this._emit(action);
  }

  resetInputs() {
    this.keys.clear();
    this._lookDeltaX = 0;
    this._lookDeltaY = 0;
    this._virtualMove.x = 0;
    this._virtualMove.z = 0;
    this._virtualMove.sprint = false;
    this._gamepadMove.x = 0;
    this._gamepadMove.z = 0;
    this._gamepadMove.sprint = false;
    this._touchSprintBtn = false;
    this._jumpQueued = false;
  }

  /**
   * Restituisce il vettore di movimento normalizzato (x: destra/sinistra, z: avanti/indietro).
   */
  getMoveVector() {
    let x = 0;
    let z = 0;

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) z += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) z -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;

    if (x === 0 && z === 0) {
      x = this._gamepadMove.x || this._virtualMove.x;
      z = this._gamepadMove.z || this._virtualMove.z;
    }

    const length = Math.hypot(x, z);
    if (length > 1) {
      x /= length;
      z /= length;
    }
    return { x, z };
  }

  isSprinting() {
    return (
      this.keys.has('ShiftLeft') ||
      this.keys.has('ShiftRight') ||
      this._virtualMove.sprint ||
      this._gamepadMove.sprint ||
      this._touchSprintBtn
    );
  }

  consumeLookDelta() {
    const delta = { x: this._lookDeltaX, y: this._lookDeltaY };
    this._lookDeltaX = 0;
    this._lookDeltaY = 0;
    return delta;
  }

  _handleKeyDown(event) {
    if (event.repeat) return;

    this.keys.add(event.code);

    if (event.code === 'Space') {
      if (this.isPointerLocked) {
        event.preventDefault();
      }
      this._jumpQueued = true;
    } else if (event.code === 'KeyE') {
      this._emit('interact');
    } else if (event.code === 'KeyR') {
      this._emit('reloadChips');
    }

    if (event.code === 'KeyF') {
      this._emit('toggleFps');
    }
  }

  _handleKeyUp(event) {
    this.keys.delete(event.code);
  }

  _handleMouseMove(event) {
    if (!this.isPointerLocked) return;
    // Limita eventuali picchi spuri di movementX/Y nei browser Chromium
    const dx = Math.max(-120, Math.min(120, event.movementX || 0));
    const dy = Math.max(-120, Math.min(120, event.movementY || 0));
    this._lookDeltaX += dx;
    this._lookDeltaY += dy;
  }

  _handleMouseDown(event) {
    if (event.button !== 0) return;
    if (this.isPointerLocked) {
      this._emit('interact');
    } else if (event.target === this.targetElement) {
      this._emit('canvasClickUnlocked');
    }
  }

  _handlePointerLockChange() {
    const locked = document.pointerLockElement === this.targetElement;
    this.isPointerLocked = locked;
    if (!locked) {
      this.resetInputs();
    }
    this._emit('pointerLockChange', locked);
  }

  _handlePointerLockError() {
    this._emit('pointerLockError');
  }

  _handleWindowBlur() {
    this.resetInputs();
  }

  dispose() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('mousemove', this._onMouseMove);
    window.removeEventListener('mousedown', this._onMouseDown);
    window.removeEventListener('blur', this._onWindowBlur);
    document.removeEventListener('pointerlockchange', this._onPointerLockChange);
    document.removeEventListener('pointerlockerror', this._onPointerLockError);
    this.resetInputs();
    this._listeners.clear();
  }
}
