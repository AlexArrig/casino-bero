// 🎤 TV del Karaoke in Cucina (v5.104.0), dal progetto di un tester (KaraokeTV.mjs + karaoke.lrc).
// Segue la Radio del Berò: legge il punto del brano dal lettore della Radio (niente secondo audio),
// quindi pausa, salti e cambio brano restano in sincronia. Testi in src/game/data/karaoke/<file>.lrc,
// con lo stesso nome del file MP3 (dio-be.mp3 → dio-be.lrc), caricati solo quando servono.
// Formato: una riga per frase con [mm:ss.xx] e <mm:ss.xx> prima di ogni parola; una riga col solo tempo
// spegne la frase (pausa). Il canvas si ridisegna solo al cambio di parola/secondo e solo se la TV si vede.
import * as THREE from 'three';
import { screenReady } from '../utils/ScreenCulling.js';

const LYRICS = import.meta.glob('../data/karaoke/*.lrc', { query: '?raw', import: 'default' });

/**
 * Tempi assoluti in secondi: ogni parola dura fino alla successiva.
 * Note tra parentesi quadre ([Instrumental Break], [Final Chorus]) = pausa senza testo.
 * LRC semplice (un tempo a riga): le parole si accendono una alla volta su una stima del tempo della frase.
 */
export function parseLRC(source) {
  const stamp = /[[<](\d+):(\d{2}(?:\.\d+)?)[\]>]/g;
  const seconds = (m) => Number(m[1]) * 60 + Number(m[2]);
  const rows = [];
  for (const line of String(source || '').split(/\r?\n/)) {
    const tags = [...line.matchAll(stamp)];
    if (!tags.length) continue;
    const words = [];
    tags.forEach((m, i) => {
      const text = line.slice(m.index + m[0].length, tags[i + 1]?.index).replace(/\[[^\]]*\]/g, '').trim();
      if (text) words.push({ time: seconds(m), text });
    });
    const plain = tags.length === 1 && words.length === 1 && /\s/.test(words[0].text);
    rows.push({ time: seconds(tags[0]), words, plain });
  }
  rows.sort((a, b) => a.time - b.time);
  rows.forEach((row, i) => {
    if (!row.plain) return;
    const parts = row.words[0].text.split(/\s+/);
    const gap = (rows[i + 1]?.time ?? row.time + 4) - row.time;
    const span = Math.max(0.6, Math.min(gap * 0.88, parts.length * 0.42));
    row.words = parts.map((text, k) => ({ time: row.time + (span * k) / parts.length, text }));
  });
  return rows;
}

/** [riga, parola] in corso al tempo t (−1 se prima dell'inizio). */
export function locate(rows, t) {
  let lo = 0;
  let hi = rows.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (rows[mid].time <= t) lo = mid + 1;
    else hi = mid;
  }
  const i = lo - 1;
  return [i, rows[i]?.words.findLastIndex((w) => w.time <= t) ?? -1];
}

/** Nome del testo dal file del brano: './audio/dio-be.mp3?v=2' → 'dio-be'. */
export function lyricsKeyFor(src) {
  const m = String(src || '').match(/([^/?#]+)\.mp3/i);
  return m ? m[1] : null;
}

const W = 1280;
const H = 720;
const FONT = '"Segoe UI", Arial, sans-serif';
const fmtTime = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function createKaraokeTV({ width = 4 } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.generateMipmaps = false;
  map.minFilter = THREE.LinearFilter;

  const height = (width * 9) / 16;
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x15111f, roughness: 0.4, metalness: 0.3 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf0be4a, roughness: 0.3, metalness: 0.75, emissive: 0x5a3c08, emissiveIntensity: 0.35 });
  const frame = new THREE.Mesh(new THREE.BoxGeometry(width + 0.22, height + 0.22, 0.12), frameMat);
  group.add(frame);
  // cornice d'oro art déco
  const t = 0.05;
  for (const [w, h, x, y] of [
    [width + 0.3, t, 0, height / 2 + 0.13],
    [width + 0.3, t, 0, -height / 2 - 0.13],
    [t, height + 0.3, width / 2 + 0.13, 0],
    [t, height + 0.3, -width / 2 - 0.13, 0],
  ]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.14), goldMat);
    bar.position.set(x, y, 0.01);
    group.add(bar);
  }
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
  screen.position.z = 0.065;
  group.add(screen);

  const lyricsCache = new Map(); // chiave → righe | 'loading' | null (nessun testo)
  let last = '';

  function lyricsFor(key) {
    if (!key) return null;
    if (lyricsCache.has(key)) return lyricsCache.get(key);
    const loader = LYRICS[`../data/karaoke/${key}.lrc`];
    if (!loader) {
      lyricsCache.set(key, null);
      return null;
    }
    lyricsCache.set(key, 'loading');
    loader()
      .then((text) => lyricsCache.set(key, parseLRC(text)))
      .catch(() => lyricsCache.set(key, null))
      .finally(() => {
        last = '';
      });
    return 'loading';
  }

  function background() {
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#2a1248');
    bg.addColorStop(1, '#060c21');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(240,190,74,0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(18, 18, W - 36, H - 36);
    ctx.textBaseline = 'middle';
  }

  function header(title) {
    ctx.textAlign = 'left';
    ctx.font = `bold 40px ${FONT}`;
    ctx.fillStyle = '#56e6d8';
    ctx.fillText('🎤 KARAOKE DEL BERÒ', 56, 70);
    if (title) {
      ctx.textAlign = 'right';
      ctx.font = `bold 38px ${FONT}`;
      ctx.fillStyle = '#f0be4a';
      ctx.fillText(title, W - 56, 70);
    }
    ctx.textAlign = 'left';
  }

  function center(text, y, size, color) {
    ctx.textAlign = 'center';
    ctx.font = `bold ${size}px ${FONT}`;
    ctx.fillStyle = color;
    const w = ctx.measureText(text).width;
    const s = Math.min(1, (W - 140) / w);
    ctx.save();
    ctx.translate(W / 2, y);
    ctx.scale(s, s);
    ctx.fillText(text, 0, 0);
    ctx.restore();
    ctx.textAlign = 'left';
  }

  /** Riga di parole: già cantate in oro, quella in corso in giallo acceso, le altre del colore dato. */
  function drawLine(row, y, size, color, active = -2) {
    if (!row?.words.length) return;
    ctx.font = `bold ${size}px ${FONT}`;
    const widths = row.words.map((w) => ctx.measureText(w.text).width);
    const gap = ctx.measureText(' ').width;
    const total = widths.reduce((a, b) => a + b, 0) + gap * (widths.length - 1);
    const scale = Math.min(1, (W - 130) / total);
    ctx.save();
    ctx.translate(W / 2, y);
    ctx.scale(scale, scale);
    let x = -total / 2;
    row.words.forEach((w, k) => {
      if (k === active) {
        ctx.shadowColor = '#ffda67';
        ctx.shadowBlur = 24;
        ctx.fillStyle = '#ffe58a';
      } else {
        ctx.shadowBlur = 0;
        ctx.fillStyle = active > -2 && k < active ? '#f0be4a' : color;
      }
      ctx.fillText(w.text, x, 0);
      x += widths[k] + gap;
    });
    ctx.restore();
  }

  function progress(time, duration) {
    if (!(duration > 0)) return;
    const x0 = 120;
    const x1 = W - 120;
    const y = H - 62;
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(x0, y - 4, x1 - x0, 8);
    ctx.fillStyle = '#56e6d8';
    ctx.fillRect(x0, y - 4, (x1 - x0) * Math.min(1, time / duration), 8);
    ctx.font = `24px ${FONT}`;
    ctx.fillStyle = '#bdb7db';
    ctx.textAlign = 'right';
    ctx.fillText(fmtTime(time), x0 - 14, y);
    ctx.textAlign = 'left';
    ctx.fillText(fmtTime(duration), x1 + 14, y);
  }

  /**
   * state = { unlocked, status, track: { name, icon, src } | null, time, duration, offset }
   * (da SoundManager.getKaraokeState).
   */
  function update(state) {
    const st = state || {};
    const track = st.track;
    const key = track ? lyricsKeyFor(track.src) : null;
    const rows = lyricsFor(key);
    let mode;
    let i = -1;
    let k = -1;
    if (!st.unlocked) mode = 'locked';
    else if (!track || st.status === 'idle' || st.status === 'error') mode = 'off';
    else if (rows === 'loading') mode = 'loading';
    else if (!rows) mode = 'noLyrics';
    else {
      mode = 'lyrics';
      [i, k] = locate(rows, (st.time || 0) + (st.offset || 0));
    }
    const sec = Math.floor(st.time || 0);
    const stateKey = `${mode}|${st.group || ''}|${track?.src || ''}|${st.status}|${i}/${k}|${mode === 'off' || mode === 'locked' ? '' : sec}`;
    if (stateKey === last) return;
    if (!screenReady(map)) return; // ridisegna appena torna in vista
    last = stateKey;
    background();
    const title = track ? `${track.icon || '♪'} ${track.name}` : '';
    header(title);
    if (st.group) center(st.group, 122, 30, '#f0be4a'); // v5.115.0: Karaoke di gruppo
    if (mode === 'locked') {
      center('📻 Compra la Radio del Berò nel Negozio', H / 2 - 30, 60, '#ffffff');
      center('e canta qui le canzoni della Soundtrack', H / 2 + 50, 40, '#bdb7db');
    } else if (mode === 'off') {
      center('🎶 Metti una canzone alla Radio', H / 2 - 30, 64, '#ffffff');
      center('i testi scorrono qui, parola per parola', H / 2 + 50, 40, '#bdb7db');
    } else if (mode === 'loading') {
      center('♪', H / 2, 90, '#ffda67');
    } else if (mode === 'noLyrics') {
      center(title, H / 2 - 40, 72, '#ffffff');
      center('Testo del karaoke non ancora disponibile', H / 2 + 50, 38, '#978bab');
      progress(st.time || 0, st.duration || 0);
    } else {
      if (st.status === 'paused') center('⏸ In pausa', st.group ? 166 : 150, 34, '#56e6d8');
      drawLine(rows[i - 1], 215, 54, '#8f84a6');
      drawLine(rows[i], 360, 92, '#ffffff', k);
      drawLine(rows[i + 1], 505, 58, '#bdb7db');
      if (!rows[i]?.words.length) {
        // pausa strumentale: anticipa la frase dopo
        const next = rows.slice(i + 1).find((r) => r.words.length);
        center('♪ ♪ ♪', 360, 80, '#ffda67');
        if (next && next.time - (st.time || 0) < 4 && next.time > (st.time || 0)) center(`tra ${Math.ceil(next.time - (st.time || 0))}…`, 440, 34, '#56e6d8');
      }
      progress(st.time || 0, st.duration || 0);
    }
    map.needsUpdate = true;
  }

  return {
    group,
    screen,
    update,
    dispose() {
      group.removeFromParent();
      group.traverse((o) => {
        o.geometry?.dispose?.();
        o.material?.dispose?.();
      });
      map.dispose();
    },
  };
}
