import * as THREE from 'three';

export class AssetLoader {
  constructor() {
    this.manager = new THREE.LoadingManager();
    this.textureLoader = new THREE.TextureLoader(this.manager);
    this.cache = new Map();
    this._progressHandler = null;

    this.manager.onProgress = (_url, itemsLoaded, itemsTotal) => {
      if (this._progressHandler && itemsTotal > 0) {
        this._progressHandler(itemsLoaded / itemsTotal);
      }
    };
  }

  /**
   * Carica una lista di asset esterni ({ key, type: 'texture', url, srgb? }).
   * Durante la prototipazione procedurale gestisce comunque il ciclo di bootstrap.
   * @param {Array<{ key: string, type: string, url: string, srgb?: boolean }>} manifest
   * @param {(progress: number) => void} [onProgress]
   */
  async loadManifest(manifest = [], onProgress = null) {
    this._progressHandler = onProgress;

    if (!manifest.length) {
      if (onProgress) onProgress(1);
      return this.cache;
    }

    const tasks = manifest.map((entry) => {
      if (entry.type === 'texture') {
        return this.loadTexture(entry.key, entry.url, entry.srgb !== false);
      }
      return Promise.resolve(null);
    });

    await Promise.all(tasks);
    if (onProgress) onProgress(1);
    return this.cache;
  }

  loadTexture(key, url, srgb = true) {
    if (this.cache.has(key)) {
      return Promise.resolve(this.cache.get(key));
    }

    return new Promise((resolve, reject) => {
      this.textureLoader.load(
        url,
        (texture) => {
          if (srgb) {
            texture.colorSpace = THREE.SRGBColorSpace;
          }
          this.cache.set(key, texture);
          resolve(texture);
        },
        undefined,
        (error) => reject(error)
      );
    });
  }

  get(key) {
    return this.cache.get(key);
  }

  dispose() {
    for (const asset of this.cache.values()) {
      if (asset && typeof asset.dispose === 'function') {
        asset.dispose();
      }
    }
    this.cache.clear();
  }
}
