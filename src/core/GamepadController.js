import { GameMode } from '../game/GameState.js';

const MOVE_DEADZONE = 0.16;
const LOOK_DEADZONE = 0.15;
const NAV_DEADZONE = 0.55;
const NAV_INITIAL_DELAY = 0.32;
const NAV_REPEAT_DELAY = 0.14;

function applyDeadzone(val, dz) {
  if (Math.abs(val) < dz) return 0;
  const sign = Math.sign(val);
  return sign * ((Math.abs(val) - dz) / (1 - dz));
}

function isElementVisible(el) {
  if (!el || el.disabled) return false;
  if (el.offsetParent === null && getComputedStyle(el).position !== 'fixed') return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

/**
 * Supporto completo Controller / Gamepad (Xbox, PlayStation, Switch Pro, Bluetooth mobile):
 * - Esplorazione 3D: Stick SX (movimento), Stick DX (visuale), L1/L2/L3 (corsa), A/✕ (salto),
 *   X/▢ o R2 (interagisci), Y/△ (telefono), D-Pad (scorciatoie), Start (pausa).
 * - Modali & Menu: D-Pad / Stick SX (navigazione focus), Stick DX (scroll), L1/R1 (cambia tab),
 *   A/✕ (conferma / clicca), B/○ (indietro / chiudi), Start (avvia / riprendi).
 * - Vibrazione dual-rumble su vincite, jackpot ed eventi.
 */
export class GamepadController {
  /**
   * @param {import('./InputManager.js').InputManager} input
   * @param {{
   *   onConnectionChange?: (connected: boolean, name: string) => void,
   *   onAction?: (action: string) => void,
   * }} callbacks
   */
  constructor(input, callbacks = {}) {
    this.input = input;
    this.callbacks = callbacks;

    this.isConnected = false;
    this.gamepadIndex = null;
    this.gamepadName = '';
    this.lookSensitivity = 1.0;

    this._prevButtons = [];
    this._focusedEl = null;
    this._lastModalRoot = null;
    this._navHoldDir = 0;
    this._navTimer = 0;

    this._onConnected = (e) => {
      const gp = e.gamepad;
      if (!gp) return;
      this.gamepadIndex = gp.index;
      this.gamepadName = gp.id || 'Controller';
      if (!this.isConnected) {
        this.isConnected = true;
        this.callbacks.onConnectionChange?.(true, this.gamepadName);
      }
    };

    this._onDisconnected = (e) => {
      if (this.gamepadIndex === e.gamepad?.index) {
        this.gamepadIndex = null;
        this.gamepadName = '';
        this.input.setGamepadMove(0, 0, false);
        this._clearFocus();
        // Controlla se c'è un altro controller collegato
        const fallback = this._findActiveGamepad();
        if (fallback) {
          this.gamepadIndex = fallback.index;
          this.gamepadName = fallback.id || 'Controller';
        } else if (this.isConnected) {
          this.isConnected = false;
          this.callbacks.onConnectionChange?.(false, '');
        }
      }
    };
  }

  init() {
    window.addEventListener('gamepadconnected', this._onConnected);
    window.addEventListener('gamepaddisconnected', this._onDisconnected);
  }

  setSensitivity(mult = 1.0) {
    this.lookSensitivity = Math.max(0.5, Math.min(2.2, Number(mult) || 1.0));
  }

  _findActiveGamepad() {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
      return null;
    }
    const pads = navigator.getGamepads();
    if (!pads) return null;
    if (this.gamepadIndex !== null && pads[this.gamepadIndex]?.connected) {
      return pads[this.gamepadIndex];
    }
    for (let i = 0; i < pads.length; i += 1) {
      if (pads[i]?.connected) {
        this.gamepadIndex = pads[i].index;
        return pads[i];
      }
    }
    return null;
  }

  rumble(durationMs = 120, weak = 0.35, strong = 0.25) {
    const gp = this._findActiveGamepad();
    const actuator = gp?.vibrationActuator;
    if (!actuator || typeof actuator.playEffect !== 'function') return;
    try {
      actuator
        .playEffect('dual-rumble', {
          startDelay: 0,
          duration: Math.max(30, Math.min(600, durationMs)),
          weakMagnitude: Math.max(0, Math.min(1, weak)),
          strongMagnitude: Math.max(0, Math.min(1, strong)),
        })
        .catch(() => {});
    } catch {
      // Alcuni browser o pad non supportano dual-rumble
    }
  }

  _clearFocus() {
    if (this._focusedEl) {
      this._focusedEl.classList.remove('gamepad-focus');
      this._focusedEl = null;
    }
  }

  _getActiveUiContainer() {
    const updateOverlay = document.querySelector('.update-overlay');
    if (updateOverlay) return updateOverlay;

    const modals = Array.from(document.querySelectorAll('.modal-backdrop:not(.hidden)'));
    if (modals.length > 0) return modals[modals.length - 1];

    const overlay = document.querySelector('.overlay-backdrop:not(.hidden)');
    if (overlay) return overlay;

    return null;
  }

  _getFocusableElements(container) {
    if (!container) return [];
    const selector = 'button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled])';
    return Array.from(container.querySelectorAll(selector)).filter(isElementVisible);
  }

  _setFocusElement(el) {
    if (this._focusedEl && this._focusedEl !== el) {
      this._focusedEl.classList.remove('gamepad-focus');
    }
    this._focusedEl = el || null;
    if (this._focusedEl) {
      this._focusedEl.classList.add('gamepad-focus');
      try {
        this._focusedEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      } catch {
        // ignore
      }
    }
  }

  _stepFocus(container, delta) {
    const list = this._getFocusableElements(container);
    if (list.length === 0) {
      this._clearFocus();
      return;
    }
    const curIdx = this._focusedEl ? list.indexOf(this._focusedEl) : -1;
    let nextIdx;
    if (curIdx === -1) {
      // Prima scelta: preferisci un pulsante non-close se presente
      const firstPrimary = list.findIndex((el) => !el.classList.contains('modal-close'));
      nextIdx = firstPrimary >= 0 ? firstPrimary : 0;
    } else {
      nextIdx = (curIdx + delta + list.length) % list.length;
    }
    this._setFocusElement(list[nextIdx]);
  }

  _switchModalTab(container, delta) {
    if (!container) return;
    const tabs = Array.from(container.querySelectorAll('.meal-tab:not([disabled])')).filter(
      isElementVisible
    );
    if (tabs.length < 2) return;
    const activeIdx = tabs.findIndex((t) => t.classList.contains('active'));
    const nextIdx = activeIdx >= 0 ? (activeIdx + delta + tabs.length) % tabs.length : 0;
    tabs[nextIdx].click();
    this._clearFocus();
  }

  _activateFocused(container) {
    const list = this._getFocusableElements(container);
    if (list.length === 0) return;
    if (!this._focusedEl || !list.includes(this._focusedEl)) {
      const preferred =
        list.find((el) => el.classList.contains('btn-primary')) ||
        list.find((el) => !el.classList.contains('modal-close')) ||
        list[0];
      this._setFocusElement(preferred);
    }
    const target = this._focusedEl;
    if (!target) return;

    if (target.tagName === 'INPUT' || target.tagName === 'SELECT') {
      target.focus();
      target.click();
      return;
    }

    // Dispatchea sia pointerdown (per minigiochi reattivi come Aviator / Switch / Muletto) che click
    try {
      target.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 1 })
      );
    } catch {
      // Fallback per ambienti senza PointerEvent
    }
    target.click();
  }

  update(dt, gameMode) {
    const gp = this._findActiveGamepad();
    if (!gp) {
      if (this.isConnected) {
        this.isConnected = false;
        this.gamepadName = '';
        this.input.setGamepadMove(0, 0, false);
        this._clearFocus();
        this.callbacks.onConnectionChange?.(false, '');
      }
      return;
    }

    if (!this.isConnected) {
      this.isConnected = true;
      this.gamepadName = gp.id || 'Controller';
      this.callbacks.onConnectionChange?.(true, this.gamepadName);
    }

    const buttons = gp.buttons || [];
    const pressed = buttons.map((b) => Boolean(b && (b.pressed || b.value > 0.45)));
    const justPressed = (idx) => Boolean(pressed[idx] && !this._prevButtons[idx]);

    const axes = gp.axes || [];
    const lx = applyDeadzone(axes[0] || 0, MOVE_DEADZONE);
    const ly = applyDeadzone(axes[1] || 0, MOVE_DEADZONE);
    const rx = applyDeadzone(axes[2] || 0, LOOK_DEADZONE);
    const ry = applyDeadzone(axes[3] || 0, LOOK_DEADZONE);

    if (gameMode === GameMode.PLAYING) {
      this._clearFocus();
      this._lastModalRoot = null;
      this._navHoldDir = 0;

      // Movimento (Stick Sinistro) + Sprint (L1 / L2 / L3)
      const sprint = Boolean(pressed[4] || pressed[6] || pressed[10]);
      this.input.setGamepadMove(lx, -ly, sprint);

      // Visuale 3D (Stick Destro con curva quadratica fluida)
      if (rx !== 0 || ry !== 0) {
        const magX = Math.pow(Math.abs(rx), 1.45) * Math.sign(rx);
        const magY = Math.pow(Math.abs(ry), 1.45) * Math.sign(ry);
        const lookScale = 920 * dt * this.lookSensitivity;
        this.input.addLookDelta(magX * lookScale, magY * lookScale);
      }

      // Pulsanti azione in 3D
      if (justPressed(0)) {
        // A / ✕ -> Salta!
        this.input.queueJump();
      }
      if (justPressed(2) || justPressed(7)) {
        // X / ▢ o R2 / RT -> Interagisci
        this.input.triggerAction('interact');
      }
      if (justPressed(3)) {
        // Y / △ -> Smartphone del Berò
        this.callbacks.onAction?.('phone');
      }
      if (justPressed(9)) {
        // Start / Options -> Pausa
        this.callbacks.onAction?.('pause');
      }
      if (justPressed(8)) {
        // Select / Share -> Carriera & Quest Log
        this.callbacks.onAction?.('career');
      }
      // D-Pad scorciatoie rapide
      if (justPressed(12)) this.callbacks.onAction?.('menu');
      if (justPressed(13)) this.callbacks.onAction?.('shop');
      if (justPressed(14)) this.callbacks.onAction?.('pc');
      if (justPressed(15)) this.callbacks.onAction?.('versilia');
    } else {
      // Modalità MENU / PAUSED / MODAL: navigazione UI con controller!
      this.input.setGamepadMove(0, 0, false);
      const container = this._getActiveUiContainer();

      if (container !== this._lastModalRoot) {
        this._clearFocus();
        this._lastModalRoot = container;
      }

      if (container) {
        // Se il DOM è stato ri-renderizzato, riallinea il focus
        if (this._focusedEl && !container.contains(this._focusedEl)) {
          this._focusedEl = null;
        }

        // Scroll del modal-body con Stick Destro
        if (Math.abs(ry) > 0.12) {
          const scrollable = container.querySelector('.modal-body') || container;
          scrollable.scrollTop += ry * 520 * dt;
        }

        // Direzione navigazione (D-Pad o Stick Sinistro)
        let dir = 0;
        if (pressed[13] || pressed[15] || (axes[1] || 0) > NAV_DEADZONE || (axes[0] || 0) > NAV_DEADZONE) {
          dir = 1;
        } else if (
          pressed[12] ||
          pressed[14] ||
          (axes[1] || 0) < -NAV_DEADZONE ||
          (axes[0] || 0) < -NAV_DEADZONE
        ) {
          dir = -1;
        }

        if (dir !== 0) {
          if (dir !== this._navHoldDir) {
            this._navHoldDir = dir;
            this._navTimer = NAV_INITIAL_DELAY;
            this._stepFocus(container, dir);
          } else {
            this._navTimer -= dt;
            if (this._navTimer <= 0) {
              this._navTimer = NAV_REPEAT_DELAY;
              this._stepFocus(container, dir);
            }
          }
        } else {
          this._navHoldDir = 0;
          this._navTimer = 0;
        }

        // L1 / R1 cambia tab del modale
        if (justPressed(4)) this._switchModalTab(container, -1);
        if (justPressed(5)) this._switchModalTab(container, 1);

        // A / ✕ conferma / clicca
        if (justPressed(0)) {
          this._activateFocused(container);
        }
      }

      // B / ○ chiude modale / torna indietro
      if (justPressed(1)) {
        this.callbacks.onAction?.('back');
      }
      // Start dal menu/pausa avvia o riprende subito
      if (justPressed(9) && (gameMode === GameMode.MENU || gameMode === GameMode.PAUSED)) {
        this.callbacks.onAction?.('startOrResume');
      }
    }

    this._prevButtons = pressed;
  }

  dispose() {
    window.removeEventListener('gamepadconnected', this._onConnected);
    window.removeEventListener('gamepaddisconnected', this._onDisconnected);
    this._clearFocus();
    this.input.setGamepadMove(0, 0, false);
  }
}
