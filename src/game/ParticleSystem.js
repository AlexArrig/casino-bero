import * as THREE from 'three';

const CONFETTI_COLORS = [0xf4c44e, 0xe84365, 0x2ed573, 0x38bdf8, 0xc084fc];

export class ParticleSystem {
  /**
   * @param {THREE.Scene} scene
   */
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this._confetti = [];
    this._steam = [];
    this._steamOrigin = null;
    this._steamTimer = 0;

    this._confettiGeo = new THREE.BoxGeometry(0.11, 0.04, 0.11);
    this._steamGeo = new THREE.IcosahedronGeometry(0.14, 0);
    this._confettiMats = CONFETTI_COLORS.map(
      (color) => new THREE.MeshBasicMaterial({ color })
    );
    this._steamMat = new THREE.MeshBasicMaterial({
      color: 0xf4f0ff,
      transparent: true,
      opacity: 0.45,
    });
  }

  init(steamOrigin = null) {
    this._steamOrigin = steamOrigin ? steamOrigin.clone() : null;
    this.scene.add(this.group);
  }

  /** Sposta il vapore della padella (cucina del Prestigio, v5.44.0). */
  setSteamOrigin(v) {
    if (v) this._steamOrigin = v.clone();
  }

  spawnConfetti(origin, count = 34) {
    const pos = origin || new THREE.Vector3(0, 2.2, 0);
    for (let i = 0; i < count; i += 1) {
      const mat = this._confettiMats[i % this._confettiMats.length];
      const mesh = new THREE.Mesh(this._confettiGeo, mat);
      mesh.position.set(
        pos.x + (Math.random() - 0.5) * 0.8,
        pos.y + Math.random() * 0.4,
        pos.z + (Math.random() - 0.5) * 0.8
      );
      this.group.add(mesh);

      const angle = Math.random() * Math.PI * 2;
      const speed = 1.4 + Math.random() * 2.8;
      this._confetti.push({
        mesh,
        vx: Math.cos(angle) * speed,
        vy: 2.6 + Math.random() * 3.0,
        vz: Math.sin(angle) * speed,
        rx: (Math.random() - 0.5) * 10,
        ry: (Math.random() - 0.5) * 10,
        life: 1.6 + Math.random() * 0.9,
      });
    }
  }

  update(dt) {
    // Vapore continuo dalle padelle della Friggitora
    if (this._steamOrigin) {
      this._steamTimer += dt;
      if (this._steamTimer >= 0.24 && this._steam.length < 18) {
        this._steamTimer = 0;
        const mesh = new THREE.Mesh(this._steamGeo, this._steamMat);
        mesh.position.set(
          this._steamOrigin.x + (Math.random() - 0.5) * 0.45,
          this._steamOrigin.y,
          this._steamOrigin.z + (Math.random() - 0.5) * 0.35
        );
        mesh.scale.setScalar(0.5);
        this.group.add(mesh);
        this._steam.push({
          mesh,
          vy: 0.65 + Math.random() * 0.35,
          vx: (Math.random() - 0.5) * 0.18,
          age: 0,
          maxAge: 1.9,
        });
      }
    }

    for (let i = this._steam.length - 1; i >= 0; i -= 1) {
      const p = this._steam[i];
      p.age += dt;
      if (p.age >= p.maxAge) {
        this.group.remove(p.mesh);
        this._steam.splice(i, 1);
        continue;
      }
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.x += p.vx * dt;
      const t = p.age / p.maxAge;
      p.mesh.scale.setScalar(0.5 + t * 1.4);
    }

    // Coriandoli festivi
    for (let i = this._confetti.length - 1; i >= 0; i -= 1) {
      const c = this._confetti[i];
      c.life -= dt;
      if (c.life <= 0) {
        this.group.remove(c.mesh);
        this._confetti.splice(i, 1);
        continue;
      }
      c.vy -= 7.2 * dt;
      c.mesh.position.x += c.vx * dt;
      c.mesh.position.y += c.vy * dt;
      c.mesh.position.z += c.vz * dt;
      c.mesh.rotation.x += c.rx * dt;
      c.mesh.rotation.y += c.ry * dt;
    }
  }

  dispose() {
    for (const c of this._confetti) this.group.remove(c.mesh);
    for (const s of this._steam) this.group.remove(s.mesh);
    this._confetti.length = 0;
    this._steam.length = 0;

    this._confettiGeo.dispose();
    this._steamGeo.dispose();
    this._steamMat.dispose();
    for (const mat of this._confettiMats) mat.dispose();
    this.scene.remove(this.group);
  }
}
