import * as THREE from 'three';
import { buildDudu, setDuduTag, faceDuduTag, animateDudu } from './DuduBuilder.js';
import { duduName } from '../CapoCatalog.js';

/**
 * 🌕 La Luna camminabile (v6.8.0, finale di Maffucci Lunare). Costruita a richiesta al primo lancio, lontano da tutto
 * (`MOON_ORIGIN`), senza luci nuove: suolo grigio con i crateri, stelle (un solo Points), la Terra nel cielo, il modulo
 * del Missile Maffucci (capsula interagibile per tornare), la bandiera del Maffucci, il geranio lunare sotto la cupola e i
 * tre Dudu astronauti. Tele disegnate una volta. Coordinate: locali + MOON_ORIGIN.x.
 */
export const MOON_ORIGIN = { x: -3000, z: 0 };
export const MOON_BOUNDS = { minX: MOON_ORIGIN.x - 38, maxX: MOON_ORIGIN.x + 38, minZ: -38, maxZ: 38 };
export const MOON_ARRIVAL = { x: MOON_ORIGIN.x + 0, z: 5.5, yaw: 0 };

function mat(color, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...extra });
}

function flatTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Piccolo generatore pseudo-casuale con seme: la Luna è uguale per tutti. */
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export class MoonZone {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.group = new THREE.Group();
    this.group.position.set(MOON_ORIGIN.x, 0, MOON_ORIGIN.z);
    this.colliders = [];
    this.interactableMeshes = [];
    this._crew = [];
    this._t = 0;
    this._build();
  }

  _col(minX, maxX, minZ, maxZ) {
    this.colliders.push({ minX: minX + MOON_ORIGIN.x, maxX: maxX + MOON_ORIGIN.x, minZ, maxZ });
  }

  _build() {
    const g = this.group;
    const rand = rng(30);
    // Suolo: piatto dove si cammina, colline basse oltre i bordi
    const ground = new THREE.PlaneGeometry(220, 220, 44, 44);
    const pos = ground.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const r = Math.hypot(x, y);
      const hill = r > 44 ? (r - 44) * 0.12 * (0.6 + rand() * 0.8) : 0;
      pos.setZ(i, hill + (r > 44 ? rand() * 0.6 : 0));
    }
    ground.computeVertexNormals();
    const soil = new THREE.Mesh(ground, mat(0x8b8d92, { flatShading: true, roughness: 1 }));
    soil.rotation.x = -Math.PI / 2;
    g.add(soil);
    // Crateri (anelli schiacciati e fondo più scuro), fuori dal sentiero tra modulo e bandiera
    const rimM = mat(0x9ca3af, { flatShading: true, roughness: 1 });
    const floorM = mat(0x6b7280, { roughness: 1 });
    const craters = [
      [-16, -10, 3.2], [14, -14, 2.4], [-22, 12, 4.2], [20, 10, 3], [4, -26, 5], [-6, 24, 2.2], [27, -3, 1.8], [-28, -20, 2.8],
    ];
    for (const [x, z, r] of craters) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.18, 5, 18), rimM);
      rim.rotation.x = -Math.PI / 2;
      rim.scale.z = 0.5;
      rim.position.set(x, 0.02, z);
      g.add(rim);
      const f = new THREE.Mesh(new THREE.CircleGeometry(r * 0.95, 18), floorM);
      f.rotation.x = -Math.PI / 2;
      f.position.set(x, 0.015, z);
      g.add(f);
    }
    // Sassi
    const rockGeo = new THREE.DodecahedronGeometry(0.35, 0);
    const rockM = mat(0x7c7f86, { flatShading: true });
    const rocks = new THREE.InstancedMesh(rockGeo, rockM, 60);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    for (let i = 0; i < 60; i++) {
      let x;
      let z;
      do {
        x = (rand() - 0.5) * 70;
        z = (rand() - 0.5) * 70;
      } while (Math.hypot(x, z - 2) < 9);
      const s = 0.4 + rand() * 1.4;
      q.setFromEuler(new THREE.Euler(rand() * 3, rand() * 3, rand() * 3));
      m4.compose(new THREE.Vector3(x, 0.05, z), q, new THREE.Vector3(s, s * 0.6, s));
      rocks.setMatrixAt(i, m4);
    }
    g.add(rocks);

    // Stelle: un solo Points su una sfera (dentro il far della telecamera, 100 m), senza nebbia
    const starPos = new Float32Array(1400 * 3);
    for (let i = 0; i < 1400; i++) {
      const u = rand() * 2 - 1;
      const a = rand() * Math.PI * 2;
      const rr = Math.sqrt(1 - u * u);
      const y = Math.abs(u) * 0.95 + 0.05;
      starPos[i * 3] = Math.cos(a) * rr * 92;
      starPos[i * 3 + 1] = y * 92 - 6;
      starPos[i * 3 + 2] = Math.sin(a) * rr * 92;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this._stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.45, sizeAttenuation: true, fog: false }));
    g.add(this._stars);

    // La Terra nel cielo, verso Nord (−Z), blu con i continenti
    const earthTex = flatTex(512, 256, (c) => {
      c.fillStyle = '#1d4ed8';
      c.fillRect(0, 0, 512, 256);
      const r2 = rng(7);
      c.fillStyle = '#15803d';
      for (let i = 0; i < 26; i++) {
        c.beginPath();
        c.ellipse(r2() * 512, 40 + r2() * 176, 14 + r2() * 46, 10 + r2() * 26, r2() * 3, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = 'rgba(255,255,255,0.75)';
      for (let i = 0; i < 30; i++) {
        c.beginPath();
        c.ellipse(r2() * 512, r2() * 256, 18 + r2() * 40, 4 + r2() * 8, 0, 0, Math.PI * 2);
        c.fill();
      }
      c.fillRect(0, 0, 512, 14);
      c.fillRect(0, 242, 512, 14);
    });
    this._earth = new THREE.Mesh(
      new THREE.SphereGeometry(7, 32, 20),
      new THREE.MeshBasicMaterial({ map: earthTex, fog: false })
    );
    this._earth.position.set(-14, 34, -72);
    g.add(this._earth);
    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(7.6, 32, 20),
      new THREE.MeshBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.18, fog: false, side: THREE.BackSide })
    );
    this._earth.add(glow);

    // Modulo del Missile Maffucci: capsula sulle zampe, appena a Nord dell'arrivo
    const foilM = mat(0xeab308, { metalness: 0.8, roughness: 0.35, emissive: 0x713f12, emissiveIntensity: 0.35 });
    const whiteM = mat(0xf8fafc, { roughness: 0.4, metalness: 0.2 });
    const darkM = mat(0x1f2937, { metalness: 0.5, roughness: 0.5 });
    const lander = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.8, 1.2, 8), foilM);
    base.position.y = 1.5;
    lander.add(base);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.3, 2.4, 20), whiteM);
    cap.position.y = 3.3;
    lander.add(cap);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.32, 0.3, 20), mat(0x16a34a, { emissive: 0x052e16, emissiveIntensity: 0.5 }));
    band.position.y = 2.2;
    lander.add(band);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.9, 6), darkM);
      leg.position.set(Math.cos(a) * 1.9, 0.75, Math.sin(a) * 1.9);
      leg.rotation.z = Math.cos(a) * 0.5;
      leg.rotation.x = -Math.sin(a) * 0.5;
      lander.add(leg);
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.08, 10), darkM);
      foot.position.set(Math.cos(a) * 2.35, 0.04, Math.sin(a) * 2.35);
      lander.add(foot);
    }
    const hatchTex = flatTex(256, 256, (c) => {
      c.fillStyle = '#93c5fd';
      c.fillRect(0, 0, 256, 256);
      c.fillStyle = '#1e3a8a';
      c.font = 'bold 44px sans-serif';
      c.textAlign = 'center';
      c.fillText('MAFFUCCI', 128, 150);
    });
    const hatch = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshStandardMaterial({ map: hatchTex, emissive: 0xffffff, emissiveMap: hatchTex, emissiveIntensity: 0.6 })
    );
    hatch.position.set(0, 1.55, 1.78);
    lander.add(hatch);
    // scaletta
    for (let i = 0; i < 4; i++) {
      const rung = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.05), darkM);
      rung.position.set(0, 0.2 + i * 0.25, 2.05);
      lander.add(rung);
    }
    lander.position.set(0, 0, -1.5);
    g.add(lander);
    this._col(-2.1, 2.1, -3.6, 0.6);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.6, 1), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(0, 1.4, 0.55);
    g.add(hit);
    const capsuleInteract = {
      stationType: 'moon_capsule',
      name: 'Capsula del Missile Maffucci',
      getPrompt: (gs, isTouch = false) => (isTouch ? '🚀 Torna in Versilia' : '[E] o [Click] 🚀 Sali sulla capsula e torna in Versilia'),
      interact: () => this.callbacks.onMoonCapsule?.(),
    };
    for (const m of [hit, hatch]) {
      m.userData.interactable = capsuleInteract;
      this.interactableMeshes.push(m);
    }

    // Bandiera del Maffucci
    const flagTex = flatTex(512, 320, (c) => {
      c.fillStyle = '#15803d';
      c.fillRect(0, 0, 512, 320);
      c.fillStyle = '#facc15';
      c.fillRect(0, 0, 512, 18);
      c.fillRect(0, 302, 512, 18);
      c.fillStyle = '#f8fafc';
      c.textAlign = 'center';
      c.font = 'bold 120px sans-serif';
      c.fillText('🌿', 256, 160);
      c.font = 'bold 56px sans-serif';
      c.fillText('MAFFUCCI', 256, 250);
    });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 8), mat(0xe5e7eb, { metalness: 0.8, roughness: 0.3 }));
    pole.position.set(5.5, 1.6, -3);
    g.add(pole);
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.7, 6), pole.material);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(6.35, 3.12, -3);
    g.add(bar);
    const flag = new THREE.Mesh(
      new THREE.PlaneGeometry(1.7, 1.06),
      new THREE.MeshStandardMaterial({ map: flagTex, emissive: 0xffffff, emissiveMap: flagTex, emissiveIntensity: 0.35, side: THREE.DoubleSide })
    );
    flag.position.set(6.35, 2.58, -3);
    g.add(flag);
    this._col(5.35, 5.65, -3.15, -2.85);

    // Il geranio lunare sotto la cupola di vetro
    const dome = new THREE.Group();
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.4, 14), mat(0xc2410c));
    pot.position.y = 0.55;
    dome.add(pot);
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1, 0.35, 20), mat(0x475569, { metalness: 0.6, roughness: 0.4 }));
    stand.position.y = 0.17;
    dome.add(stand);
    const leafM = mat(0x16a34a, { emissive: 0x052e16, emissiveIntensity: 0.4 });
    const petalM = mat(0xef4444, { emissive: 0x7f1d1d, emissiveIntensity: 0.6 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), leafM);
      leaf.position.set(Math.cos(a) * 0.2, 0.85, Math.sin(a) * 0.2);
      leaf.scale.y = 0.5;
      dome.add(leaf);
    }
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), petalM);
      fl.position.set(Math.cos(a) * 0.12, 1.05 + (i % 2) * 0.06, Math.sin(a) * 0.12);
      dome.add(fl);
    }
    const glass = new THREE.Mesh(
      new THREE.SphereGeometry(0.85, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xbfdbfe, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1, depthWrite: false })
    );
    glass.position.y = 0.35;
    dome.add(glass);
    dome.position.set(-5, 0, -2.5);
    g.add(dome);
    this._col(-6, -4, -3.5, -1.5);

    // Cartello «Qui il Babbo non arriva»
    const signTex = flatTex(512, 200, (c) => {
      c.fillStyle = '#0f172a';
      c.fillRect(0, 0, 512, 200);
      c.strokeStyle = '#facc15';
      c.lineWidth = 6;
      c.strokeRect(6, 6, 500, 188);
      c.fillStyle = '#f8fafc';
      c.textAlign = 'center';
      c.font = 'bold 40px sans-serif';
      c.fillText('🌕 MARE DELLA TRANQUILLITÀ', 256, 78);
      c.fillStyle = '#facc15';
      c.font = 'bold 30px sans-serif';
      c.fillText('Base del Berò · qui il Babbo non arriva', 256, 140);
    });
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6, 1),
      new THREE.MeshStandardMaterial({ map: signTex, emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: 0.55 })
    );
    sign.position.set(-3.2, 1.5, 7.5);
    sign.rotation.y = Math.PI * 0.85;
    g.add(sign);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.1, 0.1), darkM);
    post.position.set(-3.2, 0.55, 7.55);
    g.add(post);

    // 🌅 Il lettino del Risveglio (v6.9.0): materassino e coperta accanto al modulo, guarda la Terra
    const bed = new THREE.Group();
    const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.18, 2.1), mat(0x1e3a8a, { roughness: 0.8 }));
    mattress.position.y = 0.09;
    bed.add(mattress);
    const blanket = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.08, 1.3), mat(0xf97316, { roughness: 0.9, emissive: 0x431407, emissiveIntensity: 0.3 }));
    blanket.position.set(0, 0.22, 0.38);
    bed.add(blanket);
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.14, 0.38), mat(0xf8fafc));
    pillow.position.set(0, 0.25, -0.78);
    bed.add(pillow);
    const moonLamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfde68a, emissiveIntensity: 1.2 }));
    moonLamp.position.set(0.75, 0.2, -0.85);
    bed.add(moonLamp);
    bed.position.set(-3.4, 0, 1.6);
    bed.rotation.y = 0.35;
    g.add(bed);
    const bedHit = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 2.4), new THREE.MeshBasicMaterial({ visible: false }));
    bedHit.position.copy(bed.position).setY(0.45);
    bedHit.rotation.y = bed.rotation.y;
    g.add(bedHit);
    const sleepInteract = {
      stationType: 'moon_sleep',
      name: 'Lettino sotto la Terra',
      getPrompt: (gs, isTouch = false) => (isTouch ? '🌅 Addormentati' : '[E] o [Click] 🌅 Addormentati sotto la Terra'),
      interact: () => this.callbacks.onMoonSleep?.(),
    };
    for (const m of [bedHit, mattress, blanket]) {
      m.userData.interactable = sleepInteract;
      this.interactableMeshes.push(m);
    }

    // I tre Dudu astronauti (rifatti da sync quando cambiano equipaggio o livelli)
    this._crewGroup = new THREE.Group();
    g.add(this._crewGroup);
    this._crewKey = '';
    this._helmetM = new THREE.MeshStandardMaterial({ color: 0xdbeafe, transparent: true, opacity: 0.3, roughness: 0.05, depthWrite: false });
    this._collarM = mat(0xe5e7eb, { metalness: 0.4, roughness: 0.4 });
  }

  /** Equipaggio dalla partita: Dudu Uno + i due scelti. */
  sync(gs) {
    const a = gs?.getMoonStatus?.()?.astro;
    const crew = a?.crew?.length ? a.crew : [{ n: 1, level: 5 }];
    const key = crew.map((x) => `${x.n}:${x.level}`).join(',');
    if (key === this._crewKey) return;
    this._crewKey = key;
    for (const d of this._crew) {
      this._crewGroup.remove(d);
      d.traverse((o) => {
        if (!o.isMesh) return;
        o.geometry?.dispose?.();
        if (o.material !== this._helmetM && o.material !== this._collarM) (Array.isArray(o.material) ? o.material : [o.material]).forEach((mm) => { mm.map?.dispose?.(); mm.dispose?.(); });
      });
    }
    this._crew = [];
    const spots = [
      [4.2, -1.4, -0.6],
      [-3.2, -4.6, 0.5],
      [2.2, 3.5, Math.PI],
    ];
    crew.slice(0, 3).forEach((x, i) => {
      const d = buildDudu(x.n, { look: 0 });
      if (d.userData.head) d.userData.head.add(new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), this._helmetM));
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 8, 16), this._collarM);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 1.5;
      d.add(collar);
      const [sx, sz, yaw] = spots[i];
      d.position.set(sx, 0, sz);
      d.rotation.y = yaw;
      d.userData.baseY = 0;
      setDuduTag(d, duduName(x.n).toUpperCase(), '🧑‍🚀 Astronauta sulla Luna');
      this._crewGroup.add(d);
      this._crew.push(d);
    });
  }

  update(dt, playerPos) {
    this._t += dt;
    this._earth.rotation.y += dt * 0.04;
    this._crew.forEach((d, i) => {
      animateDudu(d, this._t + i, 'cards');
      // saltelli lenti, come sulla Luna
      d.position.y = Math.max(0, Math.sin(this._t * 1.3 + i * 2.1)) * 0.5;
      if (playerPos) faceDuduTag(d, playerPos);
    });
  }
}
