import * as THREE from 'three';
import { createHdBannerTexture } from '../utils/BannerTextureBuilder.js';
import { MAFFUCCI_PEOPLE, MAFFUCCI_TASKS } from '../MaffucciCatalog.js';
import { DUDU_MAX, DUDU_TRAITS, duduName } from '../CapoCatalog.js';
import { buildDudu, animateDudu, setDuduTag, faceDuduTag } from './DuduBuilder.js';
import { formatNum } from '../utils/MoneyFormat.js';
import { buildMaffucciLife, updateMaffucciLife, buildTraigoForklift } from './MaffucciLife.js';
import { PICKET_SPOTS, buildPicketSign } from './DuduHouse.js';

// === IL MAFFUCCI 3D (v5.35.0, contenuto DEV) ===
// Zona lontana dalla casa (origine x = 500, la nebbia la nasconde): parcheggio, strada d'arrivo,
// serra con le file di vasi, lavori e persone, uffici con reception e Sala del Consiglio
// (tavolo da 20 con il Capo del Maffucci al centro).

export const MAFFUCCI_ORIGIN = new THREE.Vector3(500, 0, 0);
export const MAFFUCCI_BOUNDS = { minX: 470, maxX: 562, minZ: -30, maxZ: 40 };
/** Dove scendi dal mezzo (coordinate mondo) e dove guardi. */
export const MAFFUCCI_ARRIVAL = { x: 500 + 4, z: 26, yaw: 0 };
/** Strada d'arrivo (coordinate locali della zona): dal fondo della strada al parcheggio. */
export const MAFFUCCI_ROAD = { startX: -60, endX: -2, z: 30 };

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, flatShading: true, ...extra });

function signTexture(title, subtitle, accent) {
  return createHdBannerTexture({ title, subtitle, accentHex: accent, style: 'standard', width: 1024, height: 240 });
}

/** Persona low-poly. `seated` la mette seduta. */
export function buildPerson({ shirt = 0x3b82f6, pants = 0x1f2937, skin = 0xf1c7a0, hair = 0x3f2a1d, longHair = false, apron = null, seated = false, suit = false } = {}) {
  const g = new THREE.Group();
  const shirtM = mat(shirt);
  const pantsM = mat(pants);
  const skinM = mat(skin, { roughness: 0.65 });
  const hairM = mat(hair);
  const legY = seated ? 0.45 : 0.4;
  const legs = [];
  for (const sx of [-0.12, 0.12]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.17, seated ? 0.2 : 0.8, seated ? 0.62 : 0.17), pantsM);
    if (seated) {
      leg.position.set(sx, legY, 0.22);
      g.add(leg);
    } else {
      // v5.58.0: gamba appesa all'anca, così chi cammina la muove
      const hip = new THREE.Group();
      hip.position.set(sx, 0.8, 0);
      leg.position.y = -0.4;
      hip.add(leg);
      g.add(hip);
      legs.push(hip);
    }
    if (seated) {
      const shin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.45, 0.16), pantsM);
      shin.position.set(sx, 0.22, 0.5);
      g.add(shin);
    }
  }
  const torsoY = seated ? 0.9 : 1.15;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.28), shirtM);
  torso.position.y = torsoY;
  g.add(torso);
  if (suit) {
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.4, 0.02), mat(0x991b1b));
    tie.position.set(0, torsoY + 0.05, 0.15);
    g.add(tie);
  }
  if (apron) {
    const ap = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.62, 0.04), mat(apron));
    ap.position.set(0, torsoY - 0.08, 0.16);
    g.add(ap);
  }
  const armM = shirtM;
  const arms = [];
  for (const sx of [-0.32, 0.32]) {
    const pivot = new THREE.Group();
    pivot.position.set(sx, torsoY + 0.3, 0);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.6, 0.13), armM);
    arm.position.y = -0.28;
    pivot.add(arm);
    g.add(pivot);
    arms.push(pivot);
  }
  const headPivot = new THREE.Group();
  headPivot.position.y = torsoY + 0.58;
  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), skinM);
  headPivot.add(head);
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.215, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), hairM);
  top.position.y = 0.03;
  headPivot.add(top);
  if (longHair) {
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.42, 0.12), hairM);
    back.position.set(0, -0.12, -0.14);
    headPivot.add(back);
  }
  g.add(headPivot);
  g.userData.arms = arms;
  g.userData.legs = legs;
  g.userData.head = headPivot;
  return g;
}

export class MaffucciZone {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.group = new THREE.Group();
    this.group.position.copy(MAFFUCCI_ORIGIN);
    this.colliders = [];
    this.interactableMeshes = [];
    this._people = [];
    this._peopleById = {};
    this._time = 0;
    this._councilDoor = null;
    this._parkedScooter = null;
    this._parkedJeep = null;
  }

  init({ scooterTemplate = null, jeepTemplate = null, friggitoraTemplate = null } = {}) {
    this._buildGround();
    this._buildRoad();
    this._buildGreenhouse();
    this._buildOffices();
    this._buildParking(scooterTemplate, jeepTemplate);
    this._buildLights();
    this._life = buildMaffucciLife(this, { buildPerson, friggitoraTemplate });
  }

  /** Collider in coordinate mondo a partire da coordinate locali. */
  _col(minX, maxX, minZ, maxZ, extra = {}) {
    this.colliders.push({ minX: minX + MAFFUCCI_ORIGIN.x, maxX: maxX + MAFFUCCI_ORIGIN.x, minZ, maxZ, ...extra });
  }

  _interact(meshes, interactable) {
    for (const m of [].concat(meshes)) {
      m.userData.interactable = interactable;
      this.interactableMeshes.push(m);
    }
  }

  _buildGround() {
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(520, 260), mat(0x5c8f3a, { roughness: 1 }));
    grass.rotation.x = -Math.PI / 2;
    grass.position.set(-90, 0.004, 10);
    this.group.add(grass);
    // Cortile in ghiaia tra serra e uffici
    const yard = new THREE.Mesh(new THREE.PlaneGeometry(96, 70), mat(0xb9ab8f, { roughness: 1 }));
    yard.rotation.x = -Math.PI / 2;
    yard.position.set(16, 0.016, 5);
    this.group.add(yard);
    // Montagne Apuane sullo sfondo
    const mountM = mat(0x6b7a8f, { roughness: 1 });
    const snowM = mat(0xe5e7eb, { roughness: 1 });
    for (let i = 0; i < 9; i += 1) {
      const h = 40 + ((i * 37) % 30);
      const mtn = new THREE.Mesh(new THREE.ConeGeometry(38 + (i % 3) * 8, h, 5), mountM);
      mtn.position.set(-120 + i * 34, h / 2 - 2, -150 - (i % 2) * 20);
      this.group.add(mtn);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(9 + (i % 3) * 2, h * 0.22, 5), snowM);
      cap.position.set(mtn.position.x, h - 2 - h * 0.11, mtn.position.z);
      this.group.add(cap);
    }
  }

  _buildRoad() {
    const { startX, endX, z } = MAFFUCCI_ROAD;
    const len = endX - startX + 20;
    const road = new THREE.Mesh(new THREE.PlaneGeometry(len, 7), mat(0x2b2d33, { roughness: 0.95 }));
    road.rotation.x = -Math.PI / 2;
    road.position.set((startX + endX) / 2 - 10, 0.03, z);
    this.group.add(road);
    const lineM = new THREE.MeshBasicMaterial({ color: 0xf3f4f6 });
    for (let x = startX; x < endX; x += 6) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.18), lineM);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(x, 0.062, z);
      this.group.add(dash);
    }
    // Cipressi e pini lungo la strada
    const trunkM = mat(0x5b3a1e);
    const cypM = mat(0x24502c);
    const pineM = mat(0x3f6f2f);
    for (let x = startX; x < endX - 10; x += 9) {
      for (const side of [-1, 1]) {
        const tz = z + side * (6 + ((x * 7) % 3));
        const tree = new THREE.Group();
        const isPine = Math.abs(Math.round(x / 9)) % 3 === 0;
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, isPine ? 4 : 1.2, 6), trunkM);
        trunk.position.y = isPine ? 2 : 0.6;
        tree.add(trunk);
        const crown = isPine
          ? new THREE.Mesh(new THREE.SphereGeometry(2.2, 7, 5), pineM)
          : new THREE.Mesh(new THREE.ConeGeometry(0.9, 6, 7), cypM);
        crown.position.y = isPine ? 4.6 : 4;
        if (isPine) crown.scale.y = 0.55;
        tree.add(crown);
        tree.position.set(x, 0, tz);
        this.group.add(tree);
      }
    }
    // Cartello d'ingresso
    const tex = signTexture('🌱 MAFFUCCI', 'SERRE & UFFICI · VERSILIA', '#4ade80');
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(5, 1.2, 0.1),
      new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.35 })
    );
    sign.position.set(-14, 2.6, z - 4.6);
    this.group.add(sign);
    for (const px of [-16.3, -11.7]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.6, 6), mat(0x9ca3af));
      pole.position.set(px, 1.3, z - 4.6);
      this.group.add(pole);
    }
  }

  _buildGreenhouse() {
    // Serra: x ∈ [-22, 22], z ∈ [-24, 8]; porta a sud (x ∈ [-3, 3])
    const minX = -22;
    const maxX = 22;
    const minZ = -24;
    const maxZ = 8;
    const h = 5.5;
    const glassM = new THREE.MeshStandardMaterial({ color: 0xd6f5ff, transparent: true, opacity: 0.22, roughness: 0.1, metalness: 0.1, side: THREE.DoubleSide, depthWrite: false });
    const frameM = mat(0xe5e7eb, { metalness: 0.4, roughness: 0.4, emissive: 0x4b5563, emissiveIntensity: 0.35 });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(maxX - minX, maxZ - minZ), mat(0x8a7a62, { roughness: 1 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0.03, (minZ + maxZ) / 2);
    this.group.add(floor);

    const wall = (w, x, z, rotY) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glassM);
      m.position.set(x, h / 2, z);
      m.rotation.y = rotY;
      this.group.add(m);
    };
    wall(maxZ - minZ, minX, (minZ + maxZ) / 2, Math.PI / 2);
    wall(maxZ - minZ, maxX, (minZ + maxZ) / 2, -Math.PI / 2);
    wall(maxX - minX, 0, minZ, 0);
    wall(19, -12.5, maxZ, Math.PI);
    wall(19, 12.5, maxZ, Math.PI);
    // Tetto a falde
    const roofM = new THREE.MeshStandardMaterial({ color: 0xf0fdff, emissive: 0x9fd3e0, emissiveIntensity: 0.12, transparent: true, opacity: 0.14, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false });
    for (const side of [-1, 1]) {
      const roof = new THREE.Mesh(new THREE.PlaneGeometry(22.3, maxZ - minZ).rotateX(-Math.PI / 2), roofM);
      roof.position.set(side * 11, h + 1.6, (minZ + maxZ) / 2);
      roof.rotation.z = -side * 0.1445;
      this.group.add(roof);
    }
    // Montanti
    for (let x = minX; x <= maxX; x += 4) {
      for (const z of [minZ, maxZ]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, h, 0.12), frameM);
        post.position.set(x, h / 2, z);
        this.group.add(post);
      }
    }
    for (let z = minZ; z <= maxZ; z += 4) {
      for (const x of [minX, maxX]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, h, 0.12), frameM);
        post.position.set(x, h / 2, z);
        this.group.add(post);
      }
    }
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, maxZ - minZ), frameM);
    ridge.position.set(0, h + 3.2, (minZ + maxZ) / 2);
    this.group.add(ridge);

    // Collisioni dei vetri (porta aperta al centro del lato sud)
    this._col(minX - 0.3, minX + 0.1, minZ, maxZ);
    this._col(maxX - 0.1, maxX + 0.3, minZ, maxZ);
    this._col(minX, maxX, minZ - 0.3, minZ + 0.1);
    this._col(minX, -3, maxZ - 0.1, maxZ + 0.3);
    this._col(3, maxX, maxZ - 0.1, maxZ + 0.3);

    // Insegna sopra la porta
    const tex = signTexture('🌸 SERRA DEL MAFFUCCI', 'GERANI · CICLAMINI · STELLE DI NATALE', '#f472b6');
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(6, 1.3, 0.1),
      new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.4 })
    );
    sign.position.set(0, 4.6, maxZ + 0.15);
    this.group.add(sign);

    // File di bancali con i vasi (due per lato, corridoio centrale libero)
    const benchM = mat(0x6b7280, { metalness: 0.3 });
    const potM = mat(0xb45309);
    const leafM = mat(0x2f7d32);
    const flowerColors = [0xef4444, 0xf472b6, 0xfacc15, 0xffffff, 0xa855f7];
    const flowerMats = flowerColors.map((c) => mat(c, { roughness: 0.6 }));
    for (const bx of [-16, -8.5, 8.5, 16]) {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 22), benchM);
      bench.position.set(bx, 0.85, -9);
      this.group.add(bench);
      for (const lx of [-1.1, 1.1]) {
        for (const lz of [-19.5, -9, 1.5]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 0.08), benchM);
          leg.position.set(bx + lx, 0.42, lz);
          this.group.add(leg);
        }
      }
      let k = 0;
      for (let pz = -19.4; pz <= 1.4; pz += 1.05) {
        for (const px of [-0.8, 0, 0.8]) {
          const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.24, 7), potM);
          pot.position.set(bx + px, 1.03, pz);
          this.group.add(pot);
          const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 0), leafM);
          leaf.position.set(bx + px, 1.25, pz);
          this.group.add(leaf);
          const fl = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 0), flowerMats[(k + Math.round(bx)) % flowerMats.length]);
          fl.position.set(bx + px, 1.38, pz);
          this.group.add(fl);
          k += 1;
        }
      }
      this._col(bx - 1.35, bx + 1.35, -20.2, 2.2);
    }

    // === LAVORI IN SERRA ===
    const taskPos = {
      water: { x: -12.2, z: 4.6 },
      pallets: { x: 12.5, z: -21.2 },
      vents: { x: -20.6, z: -10 },
      labels: { x: 0, z: -21.5 },
    };
    this._taskPos = taskPos;
    for (const t of MAFFUCCI_TASKS) {
      const p = taskPos[t.id];
      const g = new THREE.Group();
      g.position.set(p.x, 0, p.z);
      let target;
      if (t.id === 'water') {
        const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 14), mat(0x16a34a));
        reel.rotation.z = Math.PI / 2;
        reel.position.y = 0.6;
        const stand = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.6, 0.5), mat(0x374151));
        stand.position.y = 0.3;
        g.add(reel, stand);
        target = reel;
      } else if (t.id === 'pallets') {
        // v5.101.0: il Traigo 48 15, il muletto del Berò
        const fork = buildTraigoForklift();
        g.add(fork.group);
        this._traigoBeacon = fork.beacon;
        const body = fork.target;
        for (let i = 0; i < 3; i += 1) {
          const pal = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.15, 1.0), mat(0xa16207));
          pal.position.set(2.4, 0.08 + i * 0.16, -0.4);
          g.add(pal);
        }
        this._col(p.x - 0.7, p.x + 3.1, p.z - 2.0, p.z + 1.05);
        target = body;
      } else if (t.id === 'vents') {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 6), mat(0x9ca3af));
        pole.position.y = 1.2;
        const crank = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.05, 6, 14), mat(0xdc2626));
        crank.position.set(0.12, 1.3, 0);
        crank.rotation.y = Math.PI / 2;
        g.add(pole, crank);
        target = crank;
        this._crank = crank;
      } else {
        const table = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 1.0), mat(0xd6b88a));
        table.position.y = 0.9;
        g.add(table);
        for (let i = 0; i < 6; i += 1) {
          const tag = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.1), mat(0xfde047));
          tag.position.set(-0.9 + i * 0.36, 0.95, 0.1);
          g.add(tag);
        }
        this._col(p.x - 1.25, p.x + 1.25, p.z - 0.55, p.z + 0.55);
        target = table;
      }
      const icon = new THREE.Mesh(
        new THREE.BoxGeometry(1.7, 0.42, 0.05),
        new THREE.MeshStandardMaterial({ map: signTexture(`${t.icon} ${t.name.toUpperCase()}`, 'LAVORO IN SERRA · [E]', '#4ade80'), emissive: 0xffffff, emissiveIntensity: 0.3 })
      );
      icon.material.emissiveMap = icon.material.map;
      icon.position.set(0, 2.5, 0);
      if (t.id === 'vents') icon.rotation.y = Math.PI / 2;
      g.add(icon);
      this.group.add(g);
      this._interact([target, icon], {
        stationType: 'maffucci_task',
        name: t.name,
        getPrompt: (gs, isTouch = false) => {
          const st = gs.getMaffucciTaskState(t.id);
          if (st?.doneToday) return `${t.icon} ${t.name} · fatto oggi`;
          return isTouch ? `${t.icon} ${t.name}` : `[E] o [Click] ${t.icon} ${t.name} (+${formatNum(st?.pay)} €)`;
        },
        interact: () => this.callbacks.onTask?.(t.id),
      });
    }

    // Tavolo dell'invasatura (corridoio centrale)
    const pottingM = mat(0x92400e);
    const potTable = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.1, 3.6), pottingM);
    potTable.position.set(0, 0.92, -8);
    this.group.add(potTable);
    const soil = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 0.9), mat(0x3f2a1d));
    soil.position.set(0, 1.03, -9.2);
    this.group.add(soil);
    for (let i = 0; i < 5; i += 1) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.11, 0.2, 7), potM);
      pot.position.set(-0.3 + (i % 2) * 0.6, 1.07, -7.6 + i * 0.45);
      this.group.add(pot);
    }
    this._col(-0.75, 0.75, -9.85, -6.15);

    // === PERSONE DELLA SERRA ===
    const spots = {
      dudu: { x: -9.6, z: 2.6, ry: -2.4 },
      op_mirko: { x: 10.4, z: -18.8, ry: Math.PI / 2, shirt: 0xf97316, pants: 0x1e3a8a },
      op_sandro: { x: -11.4, z: 3.4, ry: -0.6, shirt: 0x0ea5e9, pants: 0x374151, hair: 0x9ca3af },
      op_gino: { x: 17.6, z: 4.6, ry: -2.6, shirt: 0x65a30d, pants: 0x292524, hair: 0xd1d5db },
      inv_giulia: { x: -1.3, z: -8.8, ry: Math.PI / 2, shirt: 0xec4899, pants: 0x1f2937, longHair: true, apron: 0x16a34a, hair: 0x5b3a1e },
      inv_sara: { x: 1.3, z: -7.4, ry: -Math.PI / 2, shirt: 0xa855f7, pants: 0x1f2937, longHair: true, apron: 0x16a34a, hair: 0x111827 },
      inv_elena: { x: 1.3, z: -9.4, ry: -Math.PI / 2, shirt: 0xfacc15, pants: 0x1f2937, longHair: true, apron: 0x16a34a, hair: 0xa16207 },
    };
    for (const person of MAFFUCCI_PEOPLE) {
      const s = spots[person.id];
      if (!s) continue;
      const npc = person.dudu
        ? buildDudu(1, { withTag: false })
        : buildPerson({ shirt: s.shirt, pants: s.pants, hair: s.hair ?? 0x3f2a1d, longHair: s.longHair, apron: s.apron });
      this._peopleById[person.id] = npc;
      npc.position.set(s.x, 0, s.z);
      npc.rotation.y = s.ry;
      npc.userData.baseRy = s.ry;
      this.group.add(npc);
      this._people.push(npc);
      const tag = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.36, 0.04),
        new THREE.MeshStandardMaterial({ map: signTexture(person.name.toUpperCase(), person.role.toUpperCase(), person.kind === 'potter' ? '#f472b6' : '#38bdf8'), emissive: 0xffffff, emissiveIntensity: 0.35 })
      );
      tag.material.emissiveMap = tag.material.map;
      tag.position.y = 2.25;
      npc.add(tag);
      npc.userData.tag = tag;
      const hit = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.8, 0.7), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.y = 0.9;
      npc.add(hit);
      this._interact([hit, tag], {
        stationType: 'maffucci_talk',
        name: person.name,
        getPrompt: (gs, isTouch = false) => (isTouch ? `🗣️ Parla con ${person.name}` : `[E] o [Click] 🗣️ Parla con ${person.name} (${person.role})`),
        interact: () => this.callbacks.onTalk?.(person.id),
      });
      this._col(s.x - 0.35, s.x + 0.35, s.z - 0.35, s.z + 0.35, { isActive: () => npc.visible });
    }
    this._buildDuduPool();
  }

  /**
   * Dudu Due… Dudu Venti (v5.46.0): costruiti una volta sola e nascosti, si accendono con le
   * assunzioni del Capo della Serra e si mettono al lavoro che gli hai dato dall'app Serra.
   */
  _buildDuduPool() {
    this._dudus = [];
    for (let n = 2; n <= DUDU_MAX; n += 1) {
      const d = buildDudu(n, { look: n % 4 });
      d.visible = false;
      this.group.add(d);
      const hit = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.8, 0.7), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.y = 0.9;
      d.add(hit);
      this._interact([hit, d.userData.tag], {
        stationType: 'maffucci_talk',
        name: duduName(n),
        getPrompt: (gs, isTouch = false) => (isTouch ? `🗣️ Parla con ${duduName(n)}` : `[E] o [Click] 🗣️ Parla con ${duduName(n)}`),
        interact: () => this.callbacks.onTalkDudu?.(n),
      });
      const col = { minX: 0, maxX: 0, minZ: 0, maxZ: 0, isActive: () => d.visible };
      this.colliders.push(col);
      d.userData.col = col;
      d.userData.sign = d.add(buildPicketSign()) && d.children[d.children.length - 1];
      d.userData.sign.visible = false;
      this._dudus.push(d);
    }
  }

  /** Dudu visibili, al loro lavoro, e colleghi andati via (uno a ogni Dudu assunto). */
  syncCapo(gameState) {
    this._attic?.sync(gameState); // 🏙️ Attico del Padrone (v5.118.0)
    const reb = this._duduHouse?.sync(gameState); // ✊ Casa dei Dudu e picchetto (v5.123.0)
    this._spaHq?.sync(gameState); // 📈 Sede della S.p.A. (v5.128.0)
    this._lunarBase?.sync(gameState); // 🚀 base di lancio (v6.5.0)
    const picket = Boolean(reb?.strike);
    if (!this._dudus) return;
    const active = gameState?.isCapoActive?.();
    const list = active ? gameState.capo?.dudus || [] : [];
    const retired = new Set(active ? gameState.getCapoRetiredIds() : []);
    for (const [id, npc] of Object.entries(this._peopleById)) npc.visible = !retired.has(id) && !(picket && id === 'dudu');
    const perTask = {};
    let pk = 0;
    for (const d of this._dudus) {
      const info = list.find((x) => x.n === d.userData.duduN);
      d.visible = Boolean(info);
      if (d.userData.sign) d.userData.sign.visible = picket;
      if (!info) continue;
      if (picket) {
        // ✊ Sciopero: tutti al picchetto davanti alla serra, col cartello, girati verso il parcheggio
        const spot = PICKET_SPOTS[pk % PICKET_SPOTS.length];
        pk += 1;
        d.position.set(spot.x, 0, spot.z);
        d.rotation.y = 0;
        const px = spot.x + MAFFUCCI_ORIGIN.x;
        Object.assign(d.userData.col, { minX: px - 0.3, maxX: px + 0.3, minZ: spot.z - 0.3, maxZ: spot.z + 0.3 });
        setDuduTag(d, duduName(info.n).toUpperCase(), '✊ In sciopero');
        continue;
      }
      const base = this._taskPos[info.task] || this._taskPos.water;
      const k = (perTask[info.task] = (perTask[info.task] || 0) + 1);
      const ang = k * 1.3;
      const r = 1.9 + Math.floor((k - 1) / 4) * 0.9;
      const x = base.x + Math.cos(ang) * r;
      const z = base.z + Math.sin(ang) * r;
      d.position.set(x, 0, z);
      d.rotation.y = Math.atan2(base.x - x, base.z - z);
      const wx = x + MAFFUCCI_ORIGIN.x;
      Object.assign(d.userData.col, { minX: wx - 0.3, maxX: wx + 0.3, minZ: z - 0.3, maxZ: z + 0.3 });
      const trait = DUDU_TRAITS[info.trait];
      const stars = (info.level || 1) > 1 ? ` ${'★'.repeat(info.level - 1)}` : '';
      setDuduTag(d, duduName(info.n).toUpperCase() + stars, trait ? `${trait.icon} ${trait.name}` : '');
    }
  }

  _buildOffices() {
    // Uffici: x ∈ [30, 58], z ∈ [-24, 8]; ingresso a ovest (z ∈ [-2, 2]); sala del Consiglio da x = 40
    const minX = 30;
    const maxX = 58;
    const minZ = -24;
    const maxZ = 8;
    const h = 4.2;
    const wallM = mat(0xf5f0e6, { roughness: 0.9 });
    const trimM = mat(0x166534);
    const floorM = mat(0x9a8478, { roughness: 0.7 });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(maxX - minX, maxZ - minZ), floorM);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set((minX + maxX) / 2, 0.03, (minZ + maxZ) / 2);
    this.group.add(floor);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(maxX - minX, maxZ - minZ), mat(0xffffff, { emissive: 0xe8e2d4, emissiveIntensity: 0.55 }));
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set((minX + maxX) / 2, h - 0.03, (minZ + maxZ) / 2);
    this.group.add(ceil);
    const box = (w, d, x, z, m = wallM, hh = h) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), m);
      b.position.set(x, hh / 2, z);
      this.group.add(b);
      return b;
    };
    // Muri esterni (porta a ovest tra z -2 e 2)
    box(maxX - minX, 0.3, (minX + maxX) / 2, minZ);
    box(maxX - minX, 0.3, (minX + maxX) / 2, maxZ);
    box(0.3, maxZ - minZ, maxX, (minZ + maxZ) / 2);
    box(0.3, 22, minX, -13);
    box(0.3, 6, minX, 5);
    this._col(minX, maxX, minZ - 0.15, minZ + 0.15);
    this._col(minX, maxX, maxZ - 0.15, maxZ + 0.15);
    this._col(maxX - 0.15, maxX + 0.15, minZ, maxZ);
    this._col(minX - 0.15, minX + 0.15, minZ, -2);
    this._col(minX - 0.15, minX + 0.15, 2, maxZ);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(maxX - minX + 0.4, 0.3, maxZ - minZ + 0.4), trimM);
    stripe.position.set((minX + maxX) / 2, h + 0.15, (minZ + maxZ) / 2);
    this.group.add(stripe);
    const tex = signTexture('🏢 UFFICI MAFFUCCI', 'RECEPTION · CONSIGLIO', '#4ade80');
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(5.5, 1.2, 0.1),
      new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.4 })
    );
    sign.rotation.y = -Math.PI / 2;
    sign.position.set(minX - 0.25, 3.3, 0);
    this.group.add(sign);

    // Reception
    const desk = box(1.0, 3.2, 35.5, -4.5, mat(0x7c2d12), 1.1);
    this._col(35, 36, -6.1, -2.9);
    const recept = buildPerson({ shirt: 0xffffff, pants: 0x111827, longHair: true, hair: 0x7c2d12 });
    recept.position.set(36.6, 0, -4.5);
    recept.rotation.y = -Math.PI / 2;
    recept.userData.baseRy = -Math.PI / 2;
    this.group.add(recept);
    this._people.push(recept);
    const plant = new THREE.Mesh(new THREE.IcosahedronGeometry(0.5, 0), mat(0x2f7d32));
    plant.position.set(31, 0.7, 6.5);
    this.group.add(plant);
    this._interact([desk], {
      stationType: 'maffucci_reception',
      name: 'Reception',
      getPrompt: (gs, isTouch = false) => (isTouch ? '🛎️ Reception' : '[E] o [Click] 🛎️ Presentati alla reception'),
      interact: () => this.callbacks.onReception?.(),
    });

    // Ufficio del Capo (v5.47.0): scrivania e poltrona nell'angolo Sud-Ovest degli uffici (solo arredo dalla v5.51.0).
    const capoDesk = box(1.6, 0.8, 32.6, -21.6, mat(0x5b3714), 0.8);
    this._col(31.8, 33.4, -22.0, -21.2);
    const armM = mat(0x7c3aed, { roughness: 0.9 });
    const arm = new THREE.Group();
    arm.position.set(32.6, 0, -19.9);
    arm.rotation.y = Math.PI;
    const aSeat = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.45, 0.85), armM);
    aSeat.position.y = 0.42;
    arm.add(aSeat);
    const aBack = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.2), armM);
    aBack.position.set(0, 0.95, 0.38);
    arm.add(aBack);
    this.group.add(arm);
    this._col(32.1, 33.1, -20.4, -19.4);
    const capoSign = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.5, 0.05),
      new THREE.MeshStandardMaterial({ map: signTexture('UFFICIO DEL CAPO', 'NON DISTURBARE', '#fbbf24'), emissive: 0xffffff, emissiveIntensity: 0.3 })
    );
    capoSign.material.emissiveMap = capoSign.material.map;
    capoSign.position.set(32.6, 2.6, minZ + 0.2);
    this.group.add(capoSign);
    // Monitor sulla scrivania (un Excel acceso, per far vedere che si lavora)
    const mon = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45, 0.05), new THREE.MeshStandardMaterial({ color: 0x217346, emissive: 0x217346, emissiveIntensity: 0.6 }));
    mon.position.set(32.6, 1.12, -21.85);
    this.group.add(mon);
    // v5.53.0: l'ufficio torna utile. Scrivania = firma le carte, poltrona = aspetta il Consiglio.
    this._interact([capoDesk, mon], {
      stationType: 'maffucci_capo_desk',
      name: 'Scrivania del Capo',
      getPrompt: (gs, isTouch = false) =>
        gs.isCapoActive?.() ? (isTouch ? '🖋️ Firma le carte' : '[E] o [Click] 🖋️ Firma le carte del giorno') : '🖥️ Ufficio del Capo · non disturbare',
      interact: () => this.callbacks.onCapoOffice?.('sign'),
    });
    this._interact([aSeat, aBack], {
      stationType: 'maffucci_capo_wait',
      name: 'Poltrona del Capo',
      getPrompt: (gs, isTouch = false) =>
        gs.isCapoActive?.() ? (isTouch ? '⏳ Aspetta il Consiglio' : '[E] o [Click] ⏳ Siediti e aspetta che passi il Consiglio') : '🛋️ La poltrona del Capo',
      interact: () => this.callbacks.onCapoOffice?.('wait'),
    });

    // Parete della Sala del Consiglio (x = 40) con porta centrale
    box(0.25, 23, 40, -12.5);
    box(0.25, 6.5, 40, 4.75);
    this._col(39.85, 40.15, minZ, -1);
    this._col(39.85, 40.15, 1.5, maxZ);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.15, 2.4, 2.5), mat(0x78350f));
    door.position.set(40, 1.2, 0.25);
    this.group.add(door);
    this._councilDoor = door;
    this._col(39.8, 40.2, -1, 1.5, { isActive: () => door.visible });
    const doorSign = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.5, 2.2),
      new THREE.MeshStandardMaterial({ map: signTexture('SALA DEL CONSIGLIO', 'RISERVATO', '#fbbf24'), emissive: 0xffffff, emissiveIntensity: 0.3 })
    );
    doorSign.material.emissiveMap = doorSign.material.map;
    doorSign.position.set(39.85, 2.8, 0.25);
    this.group.add(doorSign);
    this._interact([door, doorSign], {
      stationType: 'maffucci_door',
      name: 'Sala del Consiglio',
      getPrompt: (gs) => (gs.maffucci?.chapter >= 5 ? '🚪 La porta è aperta' : '🔒 Sala del Consiglio · prima passa dalla reception'),
      interact: () => this.callbacks.onCouncilDoor?.(),
    });

    // Tavolo del Consiglio: lungo x, 20 posti (10 per lato), Capo del Maffucci al centro del lato nord.
    const tableZ = -9;
    const tableM = mat(0x3b2416, { roughness: 0.45 });
    const table = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.12, 2.4), tableM);
    table.position.set(49, 0.82, tableZ);
    this.group.add(table);
    for (const lx of [42.4, 55.6]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.8, 1.8), tableM);
      leg.position.set(lx, 0.4, tableZ);
      this.group.add(leg);
    }
    this._col(41.7, 56.3, tableZ - 1.25, tableZ + 1.25);
    const chairM = mat(0x111827);
    const suitColors = [0x1f2937, 0x334155, 0x3f3f46, 0x1e3a8a, 0x44403c];
    const hairColors = [0x111827, 0x9ca3af, 0x5b3a1e, 0xd1d5db, 0x3f2a1d];
    let idx = 0;
    for (const side of [-1, 1]) {
      for (let i = 0; i < 10; i += 1) {
        const cx = 42.9 + i * 1.35;
        const cz = tableZ + side * 1.75;
        const chair = new THREE.Group();
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.08, 0.6), chairM);
        seat.position.y = 0.48;
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.8, 0.08), chairM);
        back.position.set(0, 0.9, -0.28);
        chair.add(seat, back);
        chair.position.set(cx, 0, cz);
        chair.rotation.y = side < 0 ? 0 : Math.PI;
        this.group.add(chair);
        const isBossSeat = side < 0 && i === 4;
        const isBeroSeat = side > 0 && i === 4;
        if (isBeroSeat) {
          // La sedia vuota davanti al Capo: è la tua.
          this._beroChair = chair;
          const hit = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.4, 0.8), new THREE.MeshBasicMaterial({ visible: false }));
          hit.position.y = 0.7;
          chair.add(hit);
          this._interact([hit], {
            stationType: 'maffucci_council',
            name: 'Il tuo posto',
            getPrompt: (gs, isTouch = false) => (isTouch ? '👔 Siediti al Consiglio' : '[E] o [Click] 👔 Siediti al tavolo del Consiglio'),
            interact: () => this.callbacks.onCouncil?.(),
          });
          continue;
        }
        const npc = buildPerson({
          shirt: isBossSeat ? 0x0f172a : suitColors[idx % suitColors.length],
          pants: 0x111827,
          hair: isBossSeat ? 0xe5e7eb : hairColors[idx % hairColors.length],
          longHair: idx % 4 === 1,
          seated: true,
          suit: true,
        });
        npc.position.set(cx, 0, cz + (side < 0 ? 0.05 : -0.05));
        npc.rotation.y = side < 0 ? 0 : Math.PI;
        npc.userData.baseRy = npc.rotation.y;
        npc.userData.seated = true;
        this.group.add(npc);
        this._people.push(npc);
        if (isBossSeat) {
          this._boss = npc;
          const tag = new THREE.Mesh(
            new THREE.BoxGeometry(1.9, 0.42, 0.04),
            new THREE.MeshStandardMaterial({ map: signTexture('IL CAPO DEL MAFFUCCI', 'PRESIDENTE DEL CONSIGLIO', '#fbbf24'), emissive: 0xffffff, emissiveIntensity: 0.4 })
          );
          tag.material.emissiveMap = tag.material.map;
          tag.position.y = 2.0;
          npc.add(tag);
        }
        idx += 1;
      }
    }
    // Quadro e piante in sala
    const frame = new THREE.Mesh(new THREE.BoxGeometry(4, 2, 0.08), mat(0x854d0e));
    frame.position.set(49, 2.5, minZ + 0.2);
    this.group.add(frame);
    // Il dipinto sta in MaffucciLife (v5.58.0)
  }

  _buildParking(scooterTemplate, jeepTemplate) {
    const park = new THREE.Mesh(new THREE.PlaneGeometry(22, 14), mat(0x3a3d44, { roughness: 0.95 }));
    park.rotation.x = -Math.PI / 2;
    park.position.set(2, 0.046, 29);
    this.group.add(park);
    const lineM = new THREE.MeshBasicMaterial({ color: 0xffffff });
    for (let x = -6; x <= 10; x += 4) {
      const l = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 4.5), lineM);
      l.rotation.x = -Math.PI / 2;
      l.position.set(x, 0.062, 25);
      this.group.add(l);
    }
    const homeInteract = {
      stationType: 'maffucci_home',
      name: 'Torna a casa',
      getPrompt: (gs, isTouch = false) => (isTouch ? '🏠 Torna a casa' : '[E] o [Click] 🏠 Risali sul mezzo e torna a casa'),
      interact: () => this.callbacks.onGoHome?.(),
    };
    if (scooterTemplate) {
      const sc = scooterTemplate.clone(true);
      sc.visible = false;
      sc.position.set(0, 0, 25);
      sc.rotation.y = Math.PI;
      this.group.add(sc);
      this._parkedScooter = sc;
      this._interact(sc.children.filter((c) => c.isMesh), homeInteract);
    }
    if (jeepTemplate) {
      const jp = jeepTemplate.clone(true);
      jp.visible = false;
      jp.position.set(-2.5, 0, 24.5);
      jp.rotation.y = Math.PI;
      this.group.add(jp);
      this._parkedJeep = jp;
      const meshes = [];
      jp.traverse((o) => o.isMesh && meshes.push(o));
      this._interact(meshes, homeInteract);
    }
    this._col(-4.8, -0.2, 22.3, 26.7, { isActive: () => Boolean(this._parkedJeep?.visible) });
  }

  _buildLights() {
    // Luce di serra e uffici (sempre accese: il numero di luci della scena non cambia mai).
    const sun = new THREE.PointLight(0xfff5d6, 260, 140, 1.2);
    sun.position.set(0, 28, 10);
    this.group.add(sun);
    const office = new THREE.PointLight(0xfff1d6, 40, 30, 1.4);
    office.position.set(49, 3.8, -6);
    this.group.add(office);
  }

  /** Mezzo parcheggiato davanti alla serra. */
  setParkedVehicle(vehicle) {
    if (this._parkedScooter) this._parkedScooter.visible = vehicle === 'scooter';
    if (this._parkedJeep) this._parkedJeep.visible = vehicle === 'jeep';
  }

  update(dt, gameState, playerPos) {
    this._time += dt;
    const ch = gameState?.maffucci?.chapter || 1;
    if (this._councilDoor) this._councilDoor.visible = ch < 5;
    if (this._crank) this._crank.rotation.x += dt * 0.6;
    updateMaffucciLife(this._life, dt, this._time, gameState?.currentMinutes);
    this._attic?.update(dt, playerPos);
    this._duduHouse?.update(dt, playerPos);
    this._spaHq?.update(dt, playerPos);
    this._lunarBase?.update(dt, playerPos);
    // Le persone si girano verso di te quando sei vicino.
    const ox = MAFFUCCI_ORIGIN.x;
    for (const npc of this._people) {
      const head = npc.userData.head;
      const wx = npc.position.x + ox;
      const near = playerPos && Math.hypot(playerPos.x - wx, playerPos.z - npc.position.z) < 4.5;
      if (near && !npc.userData.seated) {
        const target = Math.atan2(playerPos.x - wx, playerPos.z - npc.position.z);
        let diff = target - npc.rotation.y;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        npc.rotation.y += diff * Math.min(1, dt * 4);
      }
      if (head) head.rotation.y = Math.sin(this._time * 0.7 + npc.position.x) * 0.25;
      const arms = npc.userData.arms;
      if (arms?.length === 2 && !npc.userData.seated) {
        arms[0].rotation.x = Math.sin(this._time * 2 + npc.position.z) * 0.35;
        arms[1].rotation.x = -Math.sin(this._time * 2 + npc.position.z) * 0.35;
      }
    }
    for (const d of this._dudus || []) {
      if (!d.visible) continue;
      animateDudu(d, this._time, 'work');
      faceDuduTag(d, playerPos);
    }
  }
}
