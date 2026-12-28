import * as THREE from 'three';

// === TRAFFICO SULLA STRADA DEL MAFFUCCI (v5.52.0) ===
// Auto che girano sulle vie vere (sempre sulla loro corsia, a destra), pedoni a lato della strada
// e cartelli di STOP dove una via secondaria sbuca su una più grande. Tutto in coordinate mondo:
// le vie arrivano già convertite da MaffucciRoute. Si aggiorna solo mentre si guida.

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, flatShading: true, ...extra });
const CAR_COLORS = [0xd9d9d9, 0x1f2937, 0xb91c1c, 0x1d4ed8, 0xf5f5f4, 0x6b7280, 0x065f46, 0xca8a04, 0x7c2d12, 0x0e7490];
const SHIRTS = [0xef4444, 0x3b82f6, 0x22c55e, 0xf59e0b, 0xa855f7, 0xf8fafc, 0x0f172a, 0x14b8a6, 0xec4899];
const SKINS = [0xf4c29f, 0xe0ac69, 0x8d5524, 0xc68642, 0xffdbac];

/** Polilinea con distanza progressiva: punto, direzione e lato destro a una certa distanza. */
class Polyline {
  constructor(pts, hw, rank, id) {
    this.pts = pts;
    this.hw = hw;
    this.rank = rank;
    this.id = id;
    this.cum = [0];
    for (let i = 1; i < pts.length; i += 1) this.cum.push(this.cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    this.length = this.cum[this.cum.length - 1];
  }

  sample(d) {
    const a = Math.max(0, Math.min(this.length, d));
    let i = 1;
    while (i < this.pts.length - 1 && this.cum[i] < a) i += 1;
    const [ax, az] = this.pts[i - 1];
    const [bx, bz] = this.pts[i];
    const seg = this.cum[i] - this.cum[i - 1] || 1;
    const t = (a - this.cum[i - 1]) / seg;
    return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, tx: (bx - ax) / seg, tz: (bz - az) / seg };
  }
}

/** Lato destro rispetto alla direzione (fx, fz): con y in alto è (−fz, fx). */
const rightOf = (fx, fz) => [-fz, fx];

function buildCar(color) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.62, 3.9), mat(color, { metalness: 0.35, roughness: 0.45 }));
  body.position.y = 0.6;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.56, 2.0), mat(0x1c2f42, { metalness: 0.7, roughness: 0.15 }));
  cabin.position.set(0, 1.18, -0.25);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 1.7), mat(color, { metalness: 0.35, roughness: 0.45 }));
  roof.position.set(0, 1.49, -0.3);
  g.add(body, cabin, roof);
  const wheelGeo = new THREE.CylinderGeometry(0.33, 0.33, 0.24, 10).rotateZ(Math.PI / 2);
  const wheelMat = mat(0x111111);
  for (const [x, z] of [[-0.82, 1.25], [0.82, 1.25], [-0.82, -1.25], [0.82, -1.25]]) {
    const w = new THREE.Mesh(wheelGeo, wheelMat);
    w.position.set(x, 0.33, z);
    g.add(w);
  }
  const lights = new THREE.MeshStandardMaterial({ color: 0xfff7d6, emissive: 0xfff2b0, emissiveIntensity: 0.9 });
  const tail = new THREE.MeshStandardMaterial({ color: 0x7f1d1d, emissive: 0xdc2626, emissiveIntensity: 0.7 });
  for (const x of [-0.6, 0.6]) {
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.05), lights);
    h.position.set(x, 0.72, 1.96);
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.05), tail);
    t.position.set(x, 0.72, -1.96);
    g.add(h, t);
  }
  return g;
}

function buildWalker(i) {
  const g = new THREE.Group();
  const skin = mat(SKINS[i % SKINS.length]);
  const shirt = mat(SHIRTS[(i * 3) % SHIRTS.length]);
  const pants = mat([0x1f2538, 0x3f3f46, 0x1e3a8a, 0x57534e][i % 4]);
  const legs = [];
  for (const x of [-0.11, 0.11]) {
    const p = new THREE.Group();
    p.position.set(x, 0.82, 0);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.8, 0.18), pants);
    leg.position.y = -0.4;
    p.add(leg);
    g.add(p);
    legs.push(p);
  }
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.26), shirt);
  torso.position.y = 1.13;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.32, 0.3), skin);
  head.position.y = 1.62;
  const hair = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.32), mat([0x2b1b0e, 0x111111, 0x9ca3af, 0xd6a75b][i % 4]));
  hair.position.y = 1.8;
  g.add(torso, head, hair);
  const arms = [];
  for (const x of [-0.3, 0.3]) {
    const p = new THREE.Group();
    p.position.set(x, 1.4, 0);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.58, 0.14), shirt);
    arm.position.y = -0.29;
    p.add(arm);
    g.add(p);
    arms.push(p);
  }
  return { g, legs, arms };
}

function buildStopSign() {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.2, 6), mat(0x9ca3af, { metalness: 0.6 }));
  pole.position.y = 1.1;
  g.add(pole);
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#ffffff';
  x.beginPath();
  for (let k = 0; k < 8; k += 1) {
    const a = Math.PI / 8 + (k * Math.PI) / 4;
    x.lineTo(64 + Math.cos(a) * 63, 64 + Math.sin(a) * 63);
  }
  x.fill();
  x.fillStyle = '#c1121f';
  x.beginPath();
  for (let k = 0; k < 8; k += 1) {
    const a = Math.PI / 8 + (k * Math.PI) / 4;
    x.lineTo(64 + Math.cos(a) * 57, 64 + Math.sin(a) * 57);
  }
  x.fill();
  x.fillStyle = '#ffffff';
  x.font = 'bold 40px Arial';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText('STOP', 64, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.38, 8), new THREE.MeshStandardMaterial({ map: tex, transparent: true, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.25 }));
  face.rotation.z = Math.PI / 8;
  face.position.set(0, 2.1, 0.03);
  const back = new THREE.Mesh(new THREE.CircleGeometry(0.38, 8), mat(0x9ca3af));
  back.rotation.set(0, Math.PI, Math.PI / 8);
  back.position.set(0, 2.1, 0.0);
  g.add(face, back);
  return g;
}

export class RouteTraffic {
  /**
   * @param {{ pts: number[][], w: number, main: number }[]} roads vie in coordinate mondo
   * @param {number[][]} path percorso principale (mondo), per mettere i pedoni dove si passa
   * @param {(x: number, z: number) => number} hwAt mezza larghezza della strada in un punto
   */
  constructor(roads, path, hwAt) {
    this.hwAt = hwAt || (() => 4);
    this.group = new THREE.Group();
    this.group.name = 'RouteTraffic';
    this.lines = roads.map((r, i) => new Polyline(r.pts, r.w / 2, (r.main ? 100 : 0) + r.w, i));
    this.path = new Polyline(path, 3, 0, -1);
    this.cars = [];
    this.walkers = [];
    /** Linee di STOP: { x, z, fx, fz, hw } (centro della corsia, verso di arrivo). */
    this.stops = [];
    /** Incroci: lì non si controlla il contromano (si attraversa o si gira). */
    this.junctions = [];
  }

  init() {
    this._findJunctions();
    this._buildStops();
    this._buildCars();
    this._buildWalkers();
  }

  _findJunctions() {
    const near = (p, line) => {
      let best = Infinity;
      for (let i = 1; i < line.pts.length; i += 1) {
        const [ax, az] = line.pts[i - 1];
        const [bx, bz] = line.pts[i];
        const dx = bx - ax;
        const dz = bz - az;
        const t = Math.max(0, Math.min(1, ((p[0] - ax) * dx + (p[1] - az) * dz) / (dx * dx + dz * dz || 1)));
        best = Math.min(best, Math.hypot(p[0] - (ax + dx * t), p[1] - (az + dz * t)));
      }
      return best;
    };
    this._junctionInfo = [];
    for (const a of this.lines) {
      a.pts.forEach((p, idx) => {
        for (const b of this.lines) {
          if (b === a) continue;
          if (near(p, b) > b.hw + 1) continue;
          this.junctions.push(p);
          // La via meno importante si ferma allo stop.
          if (b.rank > a.rank || (b.rank === a.rank && b.id < a.id)) this._junctionInfo.push({ line: a, idx, other: b });
          break;
        }
      });
    }
  }

  _buildStops() {
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xf3f4f6 });
    const seen = new Set();
    for (const { line, idx, other } of this._junctionInfo) {
      const at = line.cum[idx];
      for (const dir of [-1, 1]) {
        // Si arriva all'incrocio da prima (dir = +1, avanzando lungo la via) o da dopo (dir = −1).
        const back = other.hw + 1.6;
        const from = at - dir * back;
        const room = dir > 0 ? at : line.length - at;
        if (room < back + 3) continue;
        const s = line.sample(from);
        const fx = s.tx * dir;
        const fz = s.tz * dir;
        const [rx, rz] = rightOf(fx, fz);
        const key = `${Math.round(s.x)}:${Math.round(s.z)}:${dir}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const laneX = s.x + rx * line.hw * 0.5;
        const laneZ = s.z + rz * line.hw * 0.5;
        this.stops.push({ x: laneX, z: laneZ, fx, fz, hw: line.hw });
        const sign = buildStopSign();
        sign.position.set(s.x + rx * (line.hw + 0.8), 0, s.z + rz * (line.hw + 0.8));
        sign.rotation.y = Math.atan2(-fx, -fz); // guarda chi arriva
        this.group.add(sign);
        const strip = new THREE.Mesh(new THREE.PlaneGeometry(line.hw * 0.95, 0.4), lineMat);
        strip.rotation.x = -Math.PI / 2;
        strip.rotation.z = -Math.atan2(fz, fx);
        strip.position.set(laneX, 0.035, laneZ);
        this.group.add(strip);
      }
    }
  }

  _buildCars() {
    // Più auto sulle vie lunghe, l'Aurelia prima di tutte.
    const plan = [];
    for (const line of this.lines) {
      if (line.length < 120) continue;
      const n = Math.max(1, Math.round(line.length / (line.rank >= 100 ? 115 : 230)));
      for (let k = 0; k < n; k += 1) plan.push(line);
    }
    plan.forEach((line, i) => {
      const car = buildCar(CAR_COLORS[i % CAR_COLORS.length]);
      const c = {
        model: car,
        line,
        d: ((i * 0.618) % 1) * line.length,
        dir: i % 2 ? 1 : -1,
        cruise: 10 + ((i * 7) % 5),
        speed: 0,
      };
      this.group.add(car);
      this.cars.push(c);
      this._placeCar(c);
    });
  }

  _carFrame(c) {
    const s = c.line.sample(c.d);
    const fx = s.tx * c.dir;
    const fz = s.tz * c.dir;
    const [rx, rz] = rightOf(fx, fz);
    const off = c.line.hw * 0.5;
    return { x: s.x + rx * off, z: s.z + rz * off, fx, fz };
  }

  _placeCar(c) {
    const f = this._carFrame(c);
    c.x = f.x;
    c.z = f.z;
    c.fx = f.fx;
    c.fz = f.fz;
    c.model.position.set(f.x, 0, f.z);
    c.model.rotation.y = Math.atan2(f.fx, f.fz);
  }

  _buildWalkers() {
    // Pedoni sul bordo della strada lungo il percorso, avanti e indietro su un pezzetto.
    const n = 26;
    for (let i = 0; i < n; i += 1) {
      const w = buildWalker(i);
      const center = 20 + ((i + 0.5) / n) * (this.path.length - 90);
      const span = 14 + (i % 4) * 6;
      const side = i % 2 ? 1 : -1;
      const p = { ...w, d0: Math.max(4, center - span / 2), d1: Math.min(this.path.length - 4, center + span / 2), side, speed: 1.1 + (i % 3) * 0.2, phase: i };
      p.d = p.d0 + ((i * 0.37) % 1) * (p.d1 - p.d0);
      p.dir = i % 3 ? 1 : -1;
      this.group.add(w.g);
      const mid = this.path.sample((p.d0 + p.d1) / 2);
      p.hw = this.hwAt(mid.x, mid.z);
      this.walkers.push(p);
      this._placeWalker(p, 0);
    }
  }

  _placeWalker(p, t) {
    const s = this.path.sample(p.d);
    const fx = s.tx * p.dir;
    const fz = s.tz * p.dir;
    const [rx, rz] = rightOf(s.tx, s.tz);
    const off = p.hw + 1.9;
    p.g.position.set(s.x + rx * off * p.side, 0, s.z + rz * off * p.side);
    p.g.rotation.y = Math.atan2(fx, fz);
    const swing = Math.sin(t * 6 * p.speed + p.phase) * 0.5;
    p.legs[0].rotation.x = swing;
    p.legs[1].rotation.x = -swing;
    p.arms[0].rotation.x = -swing * 0.8;
    p.arms[1].rotation.x = swing * 0.8;
  }

  isNearJunction(x, z, r = 11) {
    for (const [jx, jz] of this.junctions) if (Math.abs(jx - x) < r && Math.abs(jz - z) < r && Math.hypot(jx - x, jz - z) < r) return true;
    return false;
  }

  /**
   * Aggiorna auto e pedoni. player = { x, z, fx, fz, speed, halfWidth }.
   * Restituisce un urto con un'auto, se c'è: { nx, nz } = verso dove spingere il giocatore.
   */
  update(dt, t, player) {
    let hit = null;
    for (const c of this.cars) {
      let want = c.cruise;
      // Coda: un'auto davanti sulla stessa corsia o il giocatore davanti → si rallenta.
      for (const o of this.cars) {
        if (o === c || o.line !== c.line || o.dir !== c.dir) continue;
        const ahead = (o.d - c.d) * c.dir;
        if (ahead > 0 && ahead < 10) want = Math.min(want, ahead < 6 ? 0 : o.speed);
      }
      if (player) {
        const dx = player.x - c.x;
        const dz = player.z - c.z;
        const along = dx * c.fx + dz * c.fz;
        const [rx, rz] = rightOf(c.fx, c.fz);
        const side = dx * rx + dz * rz;
        if (Math.abs(side) < 2.1 && along > 0 && along < 14) want = Math.min(want, along < 7 ? 0 : Math.max(0, player.speed * (player.fx * c.fx + player.fz * c.fz)));
        // Il giocatore che arriva da dietro sulla stessa corsia: l'auto accelera e se ne va.
        if (Math.abs(side) < 2.4 && along < 0 && along > -22 && player.fx * c.fx + player.fz * c.fz > 0.6) want = Math.max(want, 18);
        // Urto (rettangolo dell'auto allargato del mezzo del giocatore)
        if (Math.abs(side) < 0.9 + player.halfWidth && Math.abs(along) < 2.0 + player.halfWidth) {
          const len = Math.hypot(dx, dz) || 1;
          hit = { nx: dx / len, nz: dz / len };
        }
      }
      c.speed += Math.max(-12 * dt, Math.min(4 * dt, want - c.speed));
      c.d += c.speed * c.dir * dt;
      if (c.d > c.line.length - 3) {
        c.d = c.line.length - 3;
        c.dir = -1;
      } else if (c.d < 3) {
        c.d = 3;
        c.dir = 1;
      }
      this._placeCar(c);
    }
    for (const p of this.walkers) {
      p.d += p.speed * p.dir * dt;
      if (p.d > p.d1) {
        p.d = p.d1;
        p.dir = -1;
      } else if (p.d < p.d0) {
        p.d = p.d0;
        p.dir = 1;
      }
      this._placeWalker(p, t);
    }
    return hit;
  }
}
