import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createHdBannerTexture } from '../utils/BannerTextureBuilder.js';
import { ROUTE_PATH, ROUTE_ROADS, ROUTE_BUILDINGS, ROUTE_LANDUSE } from '../data/maffucciRoute.js';
import { RouteTraffic } from './RouteTraffic.js';

// === LA STRADA VERA CASA → MAFFUCCI (v5.36.0) ===
// Vie ed edifici reali (OpenStreetMap) in scala 1:1, ruotati di 180° perché l'ultimo tratto
// entri da ovest nella strada del Maffucci (MaffucciZone). La rotazione non specchia: destra e
// sinistra restano quelle vere. Si guida davvero: W/S gas e freno, A/D sterzo, Shift turbo.

/** Punto mondo dove la strada vera si attacca a quella del Maffucci. */
export const ROUTE_JOIN = { x: 440, z: 30 };
/** Cancello del parcheggio (arrivo al Maffucci). */
export const MAFFUCCI_GATE = { x: 494, z: 30 };
const END = ROUTE_PATH[ROUTE_PATH.length - 1];
/** Da metri OSM (x est, z sud) a coordinate mondo. */
export const routeToWorld = ([x, z]) => [ROUTE_JOIN.x + (END[0] - x), ROUTE_JOIN.z + (END[1] - z)];

/** Zona del Maffucci (dove la strada vera non mette edifici: c'è già la serra del gioco). */
const ZONE_BOX = { minX: 452, maxX: 600, minZ: -40, maxZ: 46 };
const inZone = ([x, z]) => x > ZONE_BOX.minX && x < ZONE_BOX.maxX && z > ZONE_BOX.minZ && z < ZONE_BOX.maxZ;

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...extra });

const DRIVE = {
  jeep: { max: 16, accel: 6.5, brake: 14, reverse: 4.5, steer: 1.5, back: 7.2, height: 2.4, halfWidth: 1.0 },
  scooter: { max: 12.5, accel: 5.5, brake: 12, reverse: 2.5, steer: 1.9, back: 5.2, height: 2.3, halfWidth: 0.45 },
};

function segDistance(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const len2 = dx * dx + dz * dz || 1;
  let t = ((px - ax) * dx + (pz - az) * dz) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + t * dx;
  const cz = az + t * dz;
  return { d: Math.hypot(px - cx, pz - cz), cx, cz, t };
}

export class MaffucciRoute {
  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'MaffucciRoute';
    /** Segmenti guidabili in coordinate mondo: { ax, az, bx, bz, hw } */
    this.segments = [];
    /** Percorso principale in coordinate mondo, con la distanza progressiva. */
    this.path = ROUTE_PATH.map(routeToWorld);
    // Ultimo tratto: dalla strada vera al cancello del parcheggio del Maffucci.
    this.path.push([MAFFUCCI_GATE.x, MAFFUCCI_GATE.z]);
    this.pathDist = [0];
    for (let i = 1; i < this.path.length; i += 1) {
      const [ax, az] = this.path[i - 1];
      const [bx, bz] = this.path[i];
      this.pathDist.push(this.pathDist[i - 1] + Math.hypot(bx - ax, bz - az));
    }
    this.length = this.pathDist[this.pathDist.length - 1];
    /** Casa (partenza) e cancello del Maffucci (arrivo), coordinate mondo. */
    this.home = this.path[0];
  }

  init() {
    this._buildGround();
    this._buildRoads();
    this._buildBuildings();
    this._buildTrees();
    this._buildSigns();
    // Traffico, pedoni e STOP (v5.52.0)
    this.traffic = new RouteTraffic(
      ROUTE_ROADS.map((r) => ({ ...r, pts: r.pts.map(routeToWorld) })),
      this.path,
      (x, z) => this.distanceToRoad(x, z).hw
    );
    this.traffic.init();
    this.group.add(this.traffic.group);
  }

  _buildGround() {
    const xs = this.path.map((p) => p[0]);
    const zs = this.path.map((p) => p[1]);
    const minX = Math.min(...xs) - 180;
    const maxX = Math.max(...xs) + 180;
    const minZ = Math.min(...zs) - 180;
    const maxZ = Math.max(...zs) + 180;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(maxX - minX, maxZ - minZ), mat(0x5f8f3c, { roughness: 1 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.set((minX + maxX) / 2, -0.03, (minZ + maxZ) / 2);
    this.group.add(ground);
    // Campi di serre (landuse) e prati
    const geos = { gh: [], grass: [] };
    for (const lu of ROUTE_LANDUSE) {
      const pts = lu.pts.map(routeToWorld);
      if (pts.length < 3) continue;
      const shape = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
      const g = new THREE.ShapeGeometry(shape);
      g.rotateX(-Math.PI / 2);
      g.translate(0, -0.015, 0);
      geos[lu.t === 'grass' ? 'grass' : 'gh'].push(g);
    }
    if (geos.gh.length) this.group.add(new THREE.Mesh(mergeGeometries(geos.gh), mat(0xc9bf9f, { roughness: 1 })));
    if (geos.grass.length) this.group.add(new THREE.Mesh(mergeGeometries(geos.grass), mat(0x6fa346, { roughness: 1 })));
  }

  _buildRoads() {
    const asphalt = [];
    const lines = [];
    const addRibbon = (pts, w, y, list) => {
      for (let i = 1; i < pts.length; i += 1) {
        const [ax, az] = pts[i - 1];
        const [bx, bz] = pts[i];
        const len = Math.hypot(bx - ax, bz - az);
        if (len < 0.05) continue;
        const g = new THREE.PlaneGeometry(len, w);
        g.rotateX(-Math.PI / 2);
        g.rotateY(-Math.atan2(bz - az, bx - ax));
        g.translate((ax + bx) / 2, y, (az + bz) / 2);
        list.push(g);
        // Raccordo tondo agli angoli
        const c = new THREE.CircleGeometry(w / 2, 12);
        c.rotateX(-Math.PI / 2);
        c.translate(bx, y - 0.001, bz);
        list.push(c);
      }
    };
    for (const road of ROUTE_ROADS) {
      const pts = road.pts.map(routeToWorld);
      addRibbon(pts, road.w, 0.012, asphalt);
      for (let i = 1; i < pts.length; i += 1) {
        this.segments.push({ ax: pts[i - 1][0], az: pts[i - 1][1], bx: pts[i][0], bz: pts[i][1], hw: road.w / 2 });
      }
      // Linea di mezzeria tratteggiata sulle strade principali (Aurelia)
      if (road.main) {
        for (let i = 1; i < pts.length; i += 1) {
          const [ax, az] = pts[i - 1];
          const [bx, bz] = pts[i];
          const len = Math.hypot(bx - ax, bz - az);
          const ang = Math.atan2(bz - az, bx - ax);
          for (let s = 1.5; s < len - 1.5; s += 7) {
            const g = new THREE.PlaneGeometry(3, 0.16);
            g.rotateX(-Math.PI / 2);
            g.rotateY(-ang);
            g.translate(ax + ((bx - ax) * s) / len, 0.03, az + ((bz - az) * s) / len);
            lines.push(g);
          }
        }
      }
    }
    // Raccordo con la strada del Maffucci (fino al parcheggio)
    this.segments.push({ ax: ROUTE_JOIN.x - 2, az: ROUTE_JOIN.z, bx: 500, bz: ROUTE_JOIN.z, hw: 3.5 });
    this.group.add(new THREE.Mesh(mergeGeometries(asphalt), mat(0x2f3137, { roughness: 0.95, flatShading: false })));
    if (lines.length) this.group.add(new THREE.Mesh(mergeGeometries(lines), new THREE.MeshBasicMaterial({ color: 0xf3f4f6 })));
  }

  /** Un edificio (punti mondo) tocca una strada guidabile? */
  _blocksRoad(pts) {
    const inside = (px, pz) => {
      let hit = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i, i += 1) {
        const [xi, zi] = pts[i];
        const [xj, zj] = pts[j];
        if (zi > pz !== zj > pz && px < ((xj - xi) * (pz - zi)) / (zj - zi) + xi) hit = !hit;
      }
      return hit;
    };
    for (const s of this.segments) {
      for (const [px, pz] of pts) if (segDistance(px, pz, s.ax, s.az, s.bx, s.bz).d < s.hw + 0.8) return true;
      const len = Math.hypot(s.bx - s.ax, s.bz - s.az);
      const steps = Math.max(1, Math.ceil(len / 1.5));
      for (let k = 0; k <= steps; k += 1) {
        if (inside(s.ax + ((s.bx - s.ax) * k) / steps, s.az + ((s.bz - s.az) * k) / steps)) return true;
      }
    }
    return false;
  }

  _buildBuildings() {
    const groups = { house: [], house2: [], house3: [], glass: [], roof: [] };
    let n = 0;
    for (const b of ROUTE_BUILDINGS) {
      const pts = b.pts.map(routeToWorld);
      const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length;
      const cz = pts.reduce((a, p) => a + p[1], 0) / pts.length;
      if (inZone([cx, cz])) continue;
      // v5.58.0: niente case sull'asfalto (una sbarrava l'ultimo tratto prima del Maffucci).
      if (this._blocksRoad(pts)) continue;
      const shape = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
      let g;
      try {
        g = new THREE.ExtrudeGeometry(shape, { depth: b.h, bevelEnabled: false });
      } catch {
        continue;
      }
      g.rotateX(-Math.PI / 2);
      if (b.gh) {
        groups.glass.push(g);
      } else {
        groups[['house', 'house2', 'house3'][n % 3]].push(g);
        // Tetto in coppi: lastra sottile appena sopra
        const roof = new THREE.ShapeGeometry(shape);
        roof.rotateX(-Math.PI / 2);
        roof.translate(0, b.h + 0.02, 0);
        groups.roof.push(roof);
      }
      n += 1;
    }
    const mats = {
      house: mat(0xefe2c4),
      house2: mat(0xf2d0a4),
      house3: mat(0xe6e1d6),
      glass: new THREE.MeshStandardMaterial({ color: 0xd9f2e6, transparent: true, opacity: 0.45, roughness: 0.2, metalness: 0.1 }),
      roof: mat(0xb4583a),
    };
    for (const [k, list] of Object.entries(groups)) {
      if (!list.length) continue;
      this.group.add(new THREE.Mesh(mergeGeometries(list), mats[k]));
    }
  }

  _buildTrees() {
    // Pini marittimi e cipressi dove non ci sono strade né case (posizioni fisse, sempre uguali).
    const blocked = ROUTE_BUILDINGS.map((b) => {
      const pts = b.pts.map(routeToWorld);
      const xs = pts.map((p) => p[0]);
      const zs = pts.map((p) => p[1]);
      return { minX: Math.min(...xs) - 2, maxX: Math.max(...xs) + 2, minZ: Math.min(...zs) - 2, maxZ: Math.max(...zs) + 2 };
    });
    const spots = [];
    let seed = 12345;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let i = 0; i < this.path.length - 1 && spots.length < 260; i += 1) {
      const [ax, az] = this.path[i];
      const [bx, bz] = this.path[i + 1];
      const len = Math.hypot(bx - ax, bz - az);
      for (let s = 0; s < len; s += 6) {
        for (const side of [-1, 1]) {
          const off = 7 + rnd() * 26;
          const nx = -(bz - az) / len;
          const nz = (bx - ax) / len;
          const x = ax + ((bx - ax) * s) / len + nx * side * off;
          const z = az + ((bz - az) * s) / len + nz * side * off;
          if (rnd() < 0.55 || inZone([x, z])) continue;
          if (this.distanceToRoad(x, z).d < 4.5) continue;
          if (blocked.some((r) => x > r.minX && x < r.maxX && z > r.minZ && z < r.maxZ)) continue;
          spots.push([x, z, rnd()]);
        }
      }
    }
    const trunkGeo = new THREE.CylinderGeometry(0.22, 0.3, 1, 6);
    const pineGeo = new THREE.SphereGeometry(1, 7, 5);
    const cypGeo = new THREE.ConeGeometry(1, 1, 7);
    const pines = spots.filter((s) => s[2] < 0.6);
    const cyps = spots.filter((s) => s[2] >= 0.6);
    const trunks = new THREE.InstancedMesh(trunkGeo, mat(0x5b3a1e), spots.length);
    const pineMesh = new THREE.InstancedMesh(pineGeo, mat(0x3f6f2f), pines.length);
    const cypMesh = new THREE.InstancedMesh(cypGeo, mat(0x24502c), cyps.length);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    spots.forEach(([x, z, r], i) => {
      const pine = r < 0.6;
      const th = pine ? 5 + r * 3 : 1.4;
      m.compose(new THREE.Vector3(x, th / 2, z), q, new THREE.Vector3(1, th, 1));
      trunks.setMatrixAt(i, m);
    });
    pines.forEach(([x, z, r], i) => {
      const th = 5 + r * 3;
      m.compose(new THREE.Vector3(x, th + 0.6, z), q, new THREE.Vector3(3 + r * 2, 1.3, 3 + r * 2));
      pineMesh.setMatrixAt(i, m);
    });
    cyps.forEach(([x, z, r], i) => {
      const h = 6 + r * 4;
      m.compose(new THREE.Vector3(x, 1.2 + h / 2, z), q, new THREE.Vector3(0.95, h, 0.95));
      cypMesh.setMatrixAt(i, m);
    });
    this.group.add(trunks, pineMesh, cypMesh);
  }

  _buildSigns() {
    const sign = (title, subtitle, accent, [x, z], ang) => {
      const tex = createHdBannerTexture({ title, subtitle, accentHex: accent, style: 'standard', width: 1024, height: 240 });
      const g = new THREE.Group();
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(4.4, 1.05, 0.1),
        new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.4 })
      );
      board.position.y = 2.5;
      g.add(board);
      for (const px of [-1.9, 1.9]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.5, 6), mat(0x9ca3af));
        pole.position.set(px, 1.25, 0);
        g.add(pole);
      }
      g.position.set(x, 0, z);
      g.rotation.y = ang;
      this.group.add(g);
    };
    const [hx, hz] = this.path[0];
    const [nx, nz] = this.path[1];
    const a0 = Math.atan2(nx - hx, nz - hz);
    sign('🏠 CASA DEL BERÒ', 'PARTENZA · GARAGE', '#facc15', [hx - Math.cos(a0) * 5, hz + Math.sin(a0) * 5], a0 + Math.PI);
    sign('🌱 MAFFUCCI', 'SERRE & UFFICI · 200 m', '#4ade80', [ROUTE_JOIN.x - 6, ROUTE_JOIN.z - 6], Math.PI / 2);
  }

  /** Strada più vicina a (x, z). */
  distanceToRoad(x, z) {
    let best = { d: Infinity, cx: x, cz: z, hw: 3 };
    for (const s of this.segments) {
      const r = segDistance(x, z, s.ax, s.az, s.bx, s.bz);
      if (r.d - s.hw < best.d - best.hw) best = { ...r, hw: s.hw };
    }
    return best;
  }

  /**
   * Corsia (v5.52.0): per chi va nella direzione (fx, fz), quanto è a destra della mezzeria
   * (lat > 0 = corsia giusta) e il lato destro (rx, rz). Le strade sono tutte a doppio senso.
   */
  laneInfo(x, z, fx, fz) {
    let best = null;
    for (const s of this.segments) {
      const r = segDistance(x, z, s.ax, s.az, s.bx, s.bz);
      if (!best || r.d - s.hw < best.r.d - best.s.hw) best = { r, s };
    }
    if (!best) return null;
    const { r, s } = best;
    const len = Math.hypot(s.bx - s.ax, s.bz - s.az) || 1;
    let tx = (s.bx - s.ax) / len;
    let tz = (s.bz - s.az) / len;
    if (tx * fx + tz * fz < 0) {
      tx = -tx;
      tz = -tz;
    }
    const rx = -tz;
    const rz = tx;
    return { lat: (x - r.cx) * rx + (z - r.cz) * rz, rx, rz, hw: s.hw };
  }

  /** Metri percorsi lungo il percorso principale dal punto più vicino. */
  progressAt(x, z) {
    let best = { d: Infinity, along: 0, i: 0 };
    for (let i = 1; i < this.path.length; i += 1) {
      const [ax, az] = this.path[i - 1];
      const [bx, bz] = this.path[i];
      const r = segDistance(x, z, ax, az, bx, bz);
      if (r.d < best.d) best = { d: r.d, along: this.pathDist[i - 1] + r.t * (this.pathDist[i] - this.pathDist[i - 1]), i };
    }
    return best;
  }

  /** Punto del percorso a una certa distanza dalla partenza. */
  pointAt(along) {
    const a = Math.max(0, Math.min(this.length, along));
    for (let i = 1; i < this.path.length; i += 1) {
      if (a <= this.pathDist[i]) {
        const t = (a - this.pathDist[i - 1]) / (this.pathDist[i] - this.pathDist[i - 1] || 1);
        const [ax, az] = this.path[i - 1];
        const [bx, bz] = this.path[i];
        return [ax + (bx - ax) * t, az + (bz - az) * t];
      }
    }
    return this.path[this.path.length - 1];
  }

  static driveSpec(vehicle) {
    return DRIVE[vehicle] || DRIVE.scooter;
  }
}
