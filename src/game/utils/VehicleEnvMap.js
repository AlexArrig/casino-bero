import * as THREE from 'three';

/**
 * v5.107.0: riflessi da garage per Jeep e Liberty. Un'immagine panoramica disegnata su canvas
 * (pavimento scuro, muri, file di neon al soffitto, una finestra calda) usata come envMap solo dai
 * materiali dei mezzi: il renderer la prepara una volta (PMREM), nessuna luce in più.
 */
let shared = null;

export function getVehicleEnvMap() {
  if (shared) return shared;
  if (typeof document === 'undefined') return null;
  const w = 512;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  // Soffitto chiaro → muri → pavimento scuro
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#d9dde4');
  sky.addColorStop(0.32, '#7b828e');
  sky.addColorStop(0.5, '#4b5160');
  sky.addColorStop(0.56, '#2a2d35');
  sky.addColorStop(1, '#101114');
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  // File di neon al soffitto
  g.fillStyle = '#ffffff';
  for (let i = 0; i < 8; i += 1) {
    const x = (i + 0.5) * (w / 8);
    g.fillRect(x - 26, 30, 52, 7);
    g.fillRect(x - 20, 62, 40, 5);
  }
  // Finestra calda e porta del garage
  const win = g.createLinearGradient(0, 80, 0, 128);
  win.addColorStop(0, '#ffe7b8');
  win.addColorStop(1, '#f5a65b');
  g.fillStyle = win;
  g.fillRect(w * 0.12, 84, 70, 40);
  g.fillStyle = '#c9d4e6';
  g.fillRect(w * 0.6, 78, 120, 52);
  g.fillStyle = 'rgba(0,0,0,0.25)';
  for (let y = 82; y < 130; y += 8) g.fillRect(w * 0.6, y, 120, 2);
  // Riflesso del pavimento
  g.fillStyle = 'rgba(255,255,255,0.06)';
  g.fillRect(0, 150, w, 10);
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  shared = tex;
  return tex;
}

/** Mette i riflessi del garage su un materiale (Standard o Physical). */
export function withVehicleEnv(mat, intensity = 1) {
  const env = getVehicleEnvMap();
  if (env && mat) {
    mat.envMap = env;
    mat.envMapIntensity = intensity;
    mat.needsUpdate = true;
  }
  return mat;
}

/** Battistrada (bumpMap) per gomme fatte con Torus/Lathe: righe lungo u, solo nella fascia centrale di v. */
export function createTreadTexture({ band = [0.3, 0.7], repeat = 28 } = {}) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#000000';
  const y0 = Math.round(band[0] * 64);
  const y1 = Math.round(band[1] * 64);
  // Tasselli a V
  for (let y = y0; y < y1; y += 2) {
    const t = (y - y0) / Math.max(1, y1 - y0);
    const off = Math.abs(t - 0.5) * 18;
    g.fillRect(20 + off, y, 9, 2);
  }
  g.fillRect(0, Math.round((y0 + y1) / 2), 64, 2);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(repeat, 1);
  return tex;
}
