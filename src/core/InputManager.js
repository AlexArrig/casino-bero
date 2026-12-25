export class InputManager {
  /**
   * @param {HTMLElement} targetElement Elemento su cui attivare PointerLock (es. canvas)
   */
  constructor(targetElement) {
    this.targetElement = targetElement;
    this.keys = new Set();
    this.isPointerLocked = false;

    this._lookDeltaX = 0;
    this._lookDeltaY = 0;
    this._listeners = new Map();

    this._onKeyDown = this._handleKeyDown.bind(this);
    this._onKeyUp = this._handleKeyUp.bind(this);
    this._onMouseMove = this._handleMouseMove.bind(this);
    this._onMouseDown = this._handleMouseDown.bind(this);
    this._onPointerLockChange = this._handlePointerLockChange.bind(this);
    this._onWindowBlur = this._handleWindowBlur.bind(this);
  }

  init() {
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('mousemove', this._onMouseMove);
    window.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('blur', this._onWindowBlur);
    document.addEventListener('pointerlockchange', this._onPointerLockChange);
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

  requestPointerLock() {
    if (!this.targetElement || this.isPointerLocked) return;
    if (typeof this.targetElement.requestPointerLock === 'function') {
      const promise = this.targetElement.requestPointerLock();
      if (promise && typeof promise.catch === 'function') {
        promise.catch(() => {
          // Ignora errori transitori di pointer lock rifiutato dal browser
        });
      }
    }
  }

  exitPointerLock() {
    if (document.pointerLockElement && typeof document.exitPointerLock === 'function') {
      document.exitPointerLock();
    }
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

    const length = Math.hypot(x, z);
    if (length > 1) {
      x /= length;
      z /= length;
    }
    return { x, z };
  }

  isSprinting() {
    return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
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

    if (this.isPointerLocked) {
      if (event.code === 'KeyE') {
        this._emit('interact');
      } else if (event.code === 'KeyR') {
        this._emit('reloadChips');
      }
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
    if (!this.isPointerLocked) return;
    if (event.button === 0) {
      this._emit('interact');
    }
  }

  _handlePointerLockChange() {
    const locked = document.pointerLockElement === this.targetElement;
    this.isPointerLocked = locked;
    if (!locked) {
      this.keys.clear();
      this._lookDeltaX = 0;
      this._lookDeltaY = 0;
    }
    this._emit('pointerLockChange', locked);
  }

  _handleWindowBlur() {
    this.keys.clear();
    this._lookDeltaX = 0;
    this._lookDeltaY = 0;
  }

  dispose() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('mousemove', this._onMouseMove);
    window.removeEventListener('mousedown', this._onMouseDown);
    window.removeEventListener('blur', this._onWindowBlur);
    document.removeEventListener('pointerlockchange', this._onPointerLockChange);
    this.keys.clear();
    this._listeners.clear();
  }
}
