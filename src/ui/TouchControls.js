export class TouchControls {
  /**
   * @param {HTMLElement} container
   * @param {import('../core/InputManager.js').InputManager} input
   */
  constructor(container, input) {
    this.container = container;
    this.input = input;

    this.root = null;
    this._lookLayer = null;
    this._joystickBase = null;
    this._joystickKnob = null;
    this._interactBtn = null;
    this._interactLabel = null;
    this._refillBtn = null;
    this._sprintBtn = null;
    this._jumpBtn = null;

    this._visible = false;
    this._joystickPointerId = null;
    this._joystickCenter = { x: 0, y: 0 };
    this._joystickMaxRadius = 46;

    this._lookPointerId = null;
    this._lookLast = { x: 0, y: 0 };
    this._lookTotalMove = 0;
    this._baseLookSensitivity = 2.15;
    this._lookSensitivity = 2.15;

    this._handlers = [];
  }

  setSensitivity(multiplier = 1.0) {
    this._lookSensitivity = this._baseLookSensitivity * Math.max(0.5, Math.min(2.2, multiplier));
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'touch-controls hidden';
    this.root.innerHTML = `
      <div class="touch-look-zone" data-ref="lookZone"></div>
      <div class="touch-joystick-zone" data-ref="joystickBase">
        <div class="touch-joystick-ring">
          <div class="touch-joystick-knob" data-ref="joystickKnob"></div>
        </div>
      </div>
      <div class="touch-actions">
        <button type="button" class="touch-btn touch-btn-refill hidden" data-ref="refillBtn">
          💸 Mamma
        </button>
        <button type="button" class="touch-btn touch-btn-jump" data-ref="jumpBtn">
          ⬆️ SALTA
        </button>
        <button type="button" class="touch-btn touch-btn-sprint" data-ref="sprintBtn">
          ⚡ CORRI
        </button>
        <button type="button" class="touch-btn touch-btn-interact" data-ref="interactBtn">
          <span class="touch-btn-title" data-ref="interactLabel">GIOCA</span>
        </button>
      </div>
    `;

    this.container.appendChild(this.root);

    this._lookLayer = this.root.querySelector('[data-ref="lookZone"]');
    this._joystickBase = this.root.querySelector('[data-ref="joystickBase"]');
    this._joystickKnob = this.root.querySelector('[data-ref="joystickKnob"]');
    this._interactBtn = this.root.querySelector('[data-ref="interactBtn"]');
    this._interactLabel = this.root.querySelector('[data-ref="interactLabel"]');
    this._refillBtn = this.root.querySelector('[data-ref="refillBtn"]');
    this._sprintBtn = this.root.querySelector('[data-ref="sprintBtn"]');
    this._jumpBtn = this.root.querySelector('[data-ref="jumpBtn"]');

    this._bind(this._joystickBase, 'pointerdown', (e) => this._onJoystickDown(e));
    this._bind(this._joystickBase, 'pointermove', (e) => this._onJoystickMove(e));
    this._bind(this._joystickBase, 'pointerup', (e) => this._onJoystickUp(e));
    this._bind(this._joystickBase, 'pointercancel', (e) => this._onJoystickUp(e));
    this._bind(this._joystickBase, 'lostpointercapture', () => this._resetJoystick());

    this._bind(this._lookLayer, 'pointerdown', (e) => this._onLookDown(e));
    this._bind(this._lookLayer, 'pointermove', (e) => this._onLookMove(e));
    this._bind(this._lookLayer, 'pointerup', (e) => this._onLookUp(e));
    this._bind(this._lookLayer, 'pointercancel', (e) => this._onLookCancel(e));
    this._bind(this._lookLayer, 'lostpointercapture', () => this._resetLook());

    // v5.86.0: si aprono al rilascio (click), non alla pressione: aprendo la finestra alla pressione
    // il "click" che il telefono manda al rilascio finiva sullo sfondo della finestra e la richiudeva.
    for (const [btn, action] of [[this._interactBtn, 'interact'], [this._refillBtn, 'reloadChips']]) {
      this._bind(btn, 'pointerdown', (e) => {
        e.stopPropagation();
        btn.classList.add('pressed');
      });
      const release = () => btn.classList.remove('pressed');
      this._bind(btn, 'pointerup', release);
      this._bind(btn, 'pointercancel', release);
      this._bind(btn, 'pointerleave', release);
      this._bind(btn, 'click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        release();
        this.input.triggerAction(action);
      });
    }

    this._bind(this._jumpBtn, 'pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this._jumpBtn?.classList.add('active');
      this.input.queueJump();
      setTimeout(() => this._jumpBtn?.classList.remove('active'), 140);
    });

    const endSprint = () => {
      this._sprintBtn?.classList.remove('active');
      this.input.setTouchSprint(false);
    };
    this._bind(this._sprintBtn, 'pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this._sprintBtn?.classList.add('active');
      this.input.setTouchSprint(true);
    });
    this._bind(this._sprintBtn, 'pointerup', endSprint);
    this._bind(this._sprintBtn, 'pointercancel', endSprint);
    this._bind(this._sprintBtn, 'pointerleave', endSprint);
  }

  _bind(target, event, handler) {
    target.addEventListener(event, handler);
    this._handlers.push({ target, event, handler });
  }

  setVisible(visible) {
    this._visible = Boolean(visible);
    if (!this.root) return;
    this.root.classList.toggle('hidden', !this._visible);
    if (!this._visible) {
      this._resetJoystick();
      this._resetLook();
      this._sprintBtn?.classList.remove('active');
      this.input.setTouchSprint(false);
    }
  }

  setInteractState(hasTarget, label = 'GIOCA') {
    if (!this._interactBtn || !this._interactLabel) return;
    this._interactBtn.classList.toggle('ready', Boolean(hasTarget));
    this._interactLabel.textContent = label;
  }

  setRefillVisible(visible) {
    if (!this._refillBtn) return;
    this._refillBtn.classList.toggle('hidden', !visible);
  }

  _onJoystickDown(event) {
    if (!this._visible || this._joystickPointerId !== null) return;
    event.preventDefault();
    event.stopPropagation();

    this._joystickPointerId = event.pointerId;
    if (typeof this._joystickBase.setPointerCapture === 'function') {
      try {
        this._joystickBase.setPointerCapture(event.pointerId);
      } catch {
        // Ignora se non supportato
      }
    }

    const rect = this._joystickBase.getBoundingClientRect();
    this._joystickCenter.x = rect.left + rect.width / 2;
    this._joystickCenter.y = rect.top + rect.height / 2;
    this._joystickMaxRadius = Math.max(36, Math.min(84, rect.width * 0.36));

    this._joystickBase.classList.add('active');
    this._updateJoystickFromPoint(event.clientX, event.clientY);
  }

  _onJoystickMove(event) {
    if (event.pointerId !== this._joystickPointerId) return;
    event.preventDefault();
    this._updateJoystickFromPoint(event.clientX, event.clientY);
  }

  _onJoystickUp(event) {
    if (event.pointerId !== this._joystickPointerId) return;
    event.preventDefault();
    this._resetJoystick();
  }

  _updateJoystickFromPoint(clientX, clientY) {
    let dx = clientX - this._joystickCenter.x;
    let dy = clientY - this._joystickCenter.y;
    const dist = Math.hypot(dx, dy);
    const maxR = this._joystickMaxRadius;

    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }

    if (this._joystickKnob) {
      this._joystickKnob.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    }

    const normX = dx / maxR;
    const normZ = -dy / maxR;
    const magnitude = Math.min(1, dist / maxR);
    // Deadzone leggera per evitare micro-drift
    if (magnitude < 0.1) {
      this.input.setVirtualMove(0, 0, false);
    } else {
      this.input.setVirtualMove(normX, normZ, magnitude > 0.85);
    }
  }

  _resetJoystick() {
    this._joystickPointerId = null;
    this._joystickBase?.classList.remove('active');
    if (this._joystickKnob) {
      this._joystickKnob.style.transform = 'translate3d(0, 0, 0)';
    }
    this.input.setVirtualMove(0, 0, false);
  }

  _onLookDown(event) {
    if (!this._visible || this._lookPointerId !== null) return;
    event.preventDefault();

    this._lookPointerId = event.pointerId;
    this._lookLast.x = event.clientX;
    this._lookLast.y = event.clientY;
    this._lookTotalMove = 0;

    if (typeof this._lookLayer.setPointerCapture === 'function') {
      try {
        this._lookLayer.setPointerCapture(event.pointerId);
      } catch {
        // Ignora se non supportato
      }
    }
  }

  _onLookMove(event) {
    if (event.pointerId !== this._lookPointerId) return;
    event.preventDefault();

    const dx = event.clientX - this._lookLast.x;
    const dy = event.clientY - this._lookLast.y;
    this._lookLast.x = event.clientX;
    this._lookLast.y = event.clientY;
    this._lookTotalMove += Math.hypot(dx, dy);

    this.input.addLookDelta(dx * this._lookSensitivity, dy * this._lookSensitivity);
  }

  _onLookUp(event) {
    if (event.pointerId !== this._lookPointerId) return;
    event.preventDefault();
    const wasTap = this._lookTotalMove < 10;
    this._resetLook();
    if (wasTap) {
      this.input.triggerAction('interact');
    }
  }

  _onLookCancel(event) {
    if (event.pointerId !== this._lookPointerId) return;
    this._resetLook();
  }

  _resetLook() {
    this._lookPointerId = null;
    this._lookTotalMove = 0;
  }

  dispose() {
    this._resetJoystick();
    this._resetLook();
    for (const { target, event, handler } of this._handlers) {
      target.removeEventListener(event, handler);
    }
    this._handlers.length = 0;
    if (this.root && this.root.parentElement) {
      this.root.parentElement.removeChild(this.root);
    }
    this.root = null;
  }
}
