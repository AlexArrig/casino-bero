import * as THREE from 'three';
import { buildPerson } from './MaffucciZone.js';

// === I DUDU (v5.46.0) ===
// Dudu è il collega preferito del Berò: un ragazzo giovane nordafricano, con la pelle scura,
// simpatico e contento di lavorare in serra. Tutti i Dudu hanno lo stesso aspetto di base
// (niente caricature): polo verde della serra, numero sulla schiena e un dettaglio diverso
// a seconda di `look` (niente, cappellino verde, cappellino arancio, bandana).

const DUDU_SKIN = 0x5b3a22;
const DUDU_HAIR = 0x141110;
const DUDU_SHIRT = 0x15803d;
const DUDU_PANTS = 0x1f2937;
const LOOK_COLORS = [null, 0x166534, 0xea580c, 0xdc2626];

function numberTexture(n) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#15803d';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#fefce8';
  ctx.font = `bold ${n >= 10 ? 70 : 88}px Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(n), 64, 70);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Cartellino sopra la testa (canvas piccolo, ridisegnabile con setDuduTag). */
function makeTag() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 0.375),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide })
  );
  m.userData.canvas = c;
  m.userData.tex = tex;
  return m;
}

export function setDuduTag(group, title, subtitle = '') {
  const tag = group?.userData?.tag;
  if (!tag) return;
  const key = `${title}|${subtitle}`;
  if (tag.userData.key === key) return;
  tag.userData.key = key;
  const c = tag.userData.canvas;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);
  ctx.fillStyle = 'rgba(6, 40, 20, 0.82)';
  ctx.beginPath();
  ctx.roundRect(4, 4, c.width - 8, c.height - 8, 28);
  ctx.fill();
  ctx.strokeStyle = '#4ade80';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 46px Arial, sans-serif';
  ctx.fillText(title, c.width / 2, subtitle ? 58 : 80);
  if (subtitle) {
    ctx.fillStyle = '#bbf7d0';
    ctx.font = '30px Arial, sans-serif';
    ctx.fillText(subtitle, c.width / 2, 100);
  }
  tag.userData.tex.needsUpdate = true;
}

/** Un Dudu con il suo numero sulla schiena. */
export function buildDudu(n = 1, { look = 0, withTag = true } = {}) {
  const g = buildPerson({ shirt: DUDU_SHIRT, pants: DUDU_PANTS, skin: DUDU_SKIN, hair: DUDU_HAIR });
  // Numero sulla schiena (la persona guarda +Z: la schiena è verso -Z).
  const back = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshBasicMaterial({ map: numberTexture(n) }));
  back.position.set(0, 1.2, -0.145);
  back.rotation.y = Math.PI;
  g.add(back);
  // Piccolo logo della serra sul petto.
  const logo = new THREE.Mesh(new THREE.CircleGeometry(0.06, 10), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  logo.position.set(0.12, 1.3, 0.145);
  g.add(logo);
  const lookColor = LOOK_COLORS[look % LOOK_COLORS.length];
  const head = g.userData.head;
  if (lookColor && head) {
    const m = new THREE.MeshStandardMaterial({ color: lookColor, roughness: 0.7 });
    if (look % 4 === 3) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.218, 0.218, 0.06, 14, 1, true), m);
      band.position.y = 0.06;
      head.add(band);
    } else {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.222, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), m);
      cap.position.y = 0.04;
      head.add(cap);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.025, 0.18), m);
      visor.position.set(0, 0.05, 0.22);
      head.add(visor);
    }
  }
  if (withTag) {
    const tag = makeTag();
    tag.position.y = 2.3;
    g.add(tag);
    g.userData.tag = tag;
  }
  g.userData.isDudu = true;
  g.userData.duduN = n;
  return g;
}

/** Animazioni semplici: `work` (braccia), `sleep` (sdraiato sul fianco), `cards` (seduto, mano che gioca). */
/** Il cartellino si gira sempre verso il giocatore (si legge dritto da ogni lato). */
const _tmp = new THREE.Vector3();
export function faceDuduTag(g, playerPos) {
  const tag = g?.userData?.tag;
  if (!tag || !playerPos) return;
  tag.getWorldPosition(_tmp);
  tag.lookAt(playerPos.x, _tmp.y, playerPos.z);
}

export function animateDudu(g, t, mode = 'work') {
  const arms = g?.userData?.arms;
  const head = g?.userData?.head;
  const phase = (g?.userData?.duduN || 1) * 1.7;
  if (mode === 'sleep') {
    if (head) head.rotation.z = 0.25 + Math.sin(t * 0.8 + phase) * 0.04;
    return;
  }
  if (arms?.length === 2) {
    const sp = mode === 'cards' ? 1.2 : 2.4;
    const amp = mode === 'cards' ? 0.25 : 0.45;
    arms[0].rotation.x = -0.4 + Math.sin(t * sp + phase) * amp;
    arms[1].rotation.x = -0.4 - Math.sin(t * sp + phase) * amp;
  }
  if (head) head.rotation.y = Math.sin(t * 0.6 + phase) * 0.3;
}
