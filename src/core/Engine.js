import * as THREE from 'three';

const MAX_DELTA_SECONDS = 0.05;

/**
 * Libera ricorsivamente geometrie, materiali e texture di un Object3D.
 * @param {THREE.Object3D} root
 */
export function disposeObject3D(root) {
  if (!root) return;

  root.traverse((obj) => {
    if (obj.geometry && typeof obj.geometry.dispose === 'function') {
      obj.geometry.dispose();
    }

    if (obj.material) {
      const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const material of materials) {
        if (!material) continue;
        for (const key of Object.keys(material)) {
          const value = material[key];
          if (value && value.isTexture && typeof value.dispose === 'function') {
            value.dispose();
          }
        }
        if (typeof material.dispose === 'function') {
          material.dispose();
        }
      }
    }
  });
}

export class Engine {
  /**
   * @param {HTMLElement} container
   */
  constructor(container) {
    this.container = container;
    this.scene = null;
    this.camera = null;
    this.renderer = null;

    this._rafId = null;
    this._running = false;
    this._lastTimestamp = 0;
    this._updateCallbacks = new Set();

    // FPS tracking
    this._fpsFrames = 0;
    this._fpsElapsed = 0;
    this.fps = 60;

    this._onResize = this._handleResize.bind(this);
    this._onDelayedResize = this._handleDelayedResize.bind(this);
    this._resizeTimeout = null;
    this._onTick = this._tick.bind(this);
    // v5.92.0: sotto le schermate la scena si ridisegna meno spesso (renderInterval in secondi, 0 = ogni fotogramma)
    this.renderInterval = 0;
    this._renderAcc = 0;
    this._renderCount = 0;
    this._isMobile = Boolean(
      window.matchMedia?.('(pointer: coarse)').matches ||
        navigator.maxTouchPoints > 0 ||
        'ontouchstart' in window
    );
    this._graphicsQuality = 'high';
  }

  _getMaxPixelRatio() {
    if (this._graphicsQuality === 'battery') return 1;
    return this._isMobile ? 1.5 : 2;
  }

  setGraphicsQuality(quality) {
    this._graphicsQuality = quality === 'battery' ? 'battery' : 'high';
    if (!this.renderer) return;
    this.renderer.shadowMap.enabled = this._graphicsQuality !== 'battery';
    this.renderer.shadowMap.needsUpdate = true;
    this._handleResize();
  }

  _getResponsiveFov(width, height) {
    return height > width ? 78 : 70;
  }

  init() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x160c18);
    this.scene.fog = new THREE.FogExp2(0x160c18, 0.022);

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(
      this._getResponsiveFov(width, height),
      width / height,
      0.1,
      100
    );
    this.camera.rotation.order = 'YXZ';

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this._getMaxPixelRatio()));
    this.renderer.setSize(width, height);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap; // v5.114.3: PCFSoftShadowMap non c’è più in Three (ricadeva già qui, con un avviso)
    // v5.92.0: le ombre si ricalcolano un fotogramma sì e uno no (la casa è quasi tutta ferma)
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;

    this.container.appendChild(this.renderer.domElement);
    window.addEventListener('resize', this._onResize);
    window.addEventListener('orientationchange', this._onDelayedResize);
    document.addEventListener('fullscreenchange', this._onDelayedResize);
    document.addEventListener('webkitfullscreenchange', this._onDelayedResize);
    window.visualViewport?.addEventListener('resize', this._onResize);
    try {
      window.screen?.orientation?.addEventListener?.('change', this._onDelayedResize);
    } catch {
      // Ignora su browser senza supporto
    }
  }

  /**
   * Registra una funzione chiamata ad ogni frame con (dt, engine).
   * @param {(dt: number, engine: Engine) => void} callback
   * @returns {() => void} funzione di cleanup
   */
  onUpdate(callback) {
    this._updateCallbacks.add(callback);
    return () => this._updateCallbacks.delete(callback);
  }

  start() {
    if (this._running) return;
    this._running = true;
    this._lastTimestamp = performance.now();
    this._rafId = requestAnimationFrame(this._onTick);
  }

  stop() {
    this._running = false;
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
  }

  _tick(now) {
    if (!this._running) return;
    this._rafId = requestAnimationFrame(this._onTick);

    const rawDelta = (now - this._lastTimestamp) / 1000;
    this._lastTimestamp = now;
    const dt = Math.min(Math.max(rawDelta, 0), MAX_DELTA_SECONDS);

    // Aggiorna FPS ogni 0.25s
    this._fpsFrames += 1;
    this._fpsElapsed += rawDelta;
    if (this._fpsElapsed >= 0.25) {
      this.fps = Math.round(this._fpsFrames / this._fpsElapsed);
      this._fpsFrames = 0;
      this._fpsElapsed = 0;
    }

    for (const callback of this._updateCallbacks) {
      callback(dt, this);
    }

    if (this.renderInterval > 0) {
      this._renderAcc += rawDelta;
      if (this._renderAcc + 0.002 < this.renderInterval) return;
      this._renderAcc = 0;
    } else {
      this._renderAcc = 0;
    }
    this._renderCount += 1;
    if (this.renderInterval > 0 || this._renderCount % 2 === 0) this.renderer.shadowMap.needsUpdate = true;
    this.renderer.render(this.scene, this.camera);
  }

  /**
   * v5.100.0: shader e immagini della casa pronti prima di arrivarci. Senza, la prima volta che si guardava
   * una stanza il fotogramma aspettava compilazioni e caricamenti (36–190 ms di scatto).
   * Immagini a pezzi (circa 1 milione di pixel a fotogramma) per non bloccare l'avvio.
   */
  warmUp(extra = []) {
    const r = this.renderer;
    const scene = this.scene;
    const run = async () => {
      if (!r || !scene || !this.camera) return;
      try {
        await r.compileAsync(scene, this.camera);
        // v5.109.1: altri passaggi da preparare (es. lo specchio, che disegna in un'immagine a parte)
        for (const fn of extra) await fn(r, scene, this.camera);
      } catch {
        /* niente: si compila al primo disegno come prima */
      }
      const textures = new Set();
      scene.traverseVisible((o) => {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          if (!m) continue;
          for (const k in m) {
            const t = m[k];
            if (t?.isTexture && !t.isRenderTargetTexture && t.image) textures.add(t);
          }
        }
      });
      const list = [...textures];
      let i = 0;
      const step = () => {
        let px = 0;
        while (i < list.length && px < 1000000) {
          const t = list[i++];
          r.initTexture(t);
          px += (t.image.width || 256) * (t.image.height || 256);
        }
        if (i < list.length) setTimeout(step, 16);
      };
      step();
    };
    setTimeout(run, 400);
  }

  _handleDelayedResize() {
    this._handleResize();
    if (this._resizeTimeout) clearTimeout(this._resizeTimeout);
    this._resizeTimeout = setTimeout(() => {
      this._resizeTimeout = null;
      this._handleResize();
    }, 150);
  }

  _handleResize() {
    if (!this.camera || !this.renderer) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    if (width <= 0 || height <= 0) return;

    this.camera.fov = this._getResponsiveFov(width, height);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this._getMaxPixelRatio()));
    this.renderer.setSize(width, height);
    this._renderAcc = this.renderInterval; // ridisegna subito dopo il ridimensionamento
    this.renderer.shadowMap.needsUpdate = true;
  }

  dispose() {
    this.stop();
    if (this._resizeTimeout) {
      clearTimeout(this._resizeTimeout);
      this._resizeTimeout = null;
    }
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('orientationchange', this._onDelayedResize);
    document.removeEventListener('fullscreenchange', this._onDelayedResize);
    document.removeEventListener('webkitfullscreenchange', this._onDelayedResize);
    window.visualViewport?.removeEventListener('resize', this._onResize);
    try {
      window.screen?.orientation?.removeEventListener?.('change', this._onDelayedResize);
    } catch {
      // Ignora
    }
    this._updateCallbacks.clear();

    if (this.scene) {
      disposeObject3D(this.scene);
      this.scene.clear();
    }

    if (this.renderer) {
      this.renderer.dispose();
      if (this.renderer.domElement.parentElement) {
        this.renderer.domElement.parentElement.removeChild(this.renderer.domElement);
      }
    }

    this.scene = null;
    this.camera = null;
    this.renderer = null;
  }
}
