// 🤝 Stile degli amici in visita (v5.75.0): stesso corpo dei giocatori (RemotePlayersManager.buildNpcAvatar),
// più un pezzo dell'Armadio e accessori/effetti che ha solo lui. Coordinate dell'avatar dei giocatori:
// gambe dal perno a y 0,72, busto al centro a y 1,04 (davanti z 0,14), braccia dal perno (±0,35, 1,30)
// con la mano a −0,5, testa al centro a y 1,56 (cubo da 0,36: faccia a z 0,18, cima a +0,18).
import * as THREE from 'three';

/** Pezzi dell'Armadio indossati da ogni amico (stessi id di AvatarCatalog). */
export const FRIEND_AVATARS = {
  alex: { g: 'none' },
  diego: { hr: 'dark' },
  mauro: { a: 'neon_rgb' },
  sandro: {},
  paolo: { g: 'cyber_visor' },
  tommaso: {},
  adriano: { a: 'gold_coins' },
  sonia: {},
  alessio: { g: 'shades' },
  gabnat: {},
  marco: { h: 'headset_rgb' },
  arianna: {},
  alberto: {},
  matteo: {},
  guiscardo: {},
  giordano: { h: 'chef_hat' },
  michele: {},
  walter: {},
  lelito: { hr: 'bald' },
  valerio: {},
  marika: {},
};

/** v5.103.0: Marika dell'IP (non è tra gli amici: World la costruisce a parte con lo stesso corpo). */
export const MARIKA_LOOK = { shirt: 0x1d4ed8, pants: 0x0f172a, hair: 0xfde047, shoes: 0xf8fafc, longHair: true };

const M = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, flatShading: true, ...extra });
const glow = (color, intensity = 0.9) => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 0.4 });

function box(w, h, d, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  return m;
}

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const spriteCache = new Map();
function emojiSprite(ch, size = 0.28) {
  if (!spriteCache.has(ch)) {
    spriteCache.set(
      ch,
      canvasTex(128, 128, (g) => {
        g.font = '96px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(ch, 64, 70);
      })
    );
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: spriteCache.get(ch), transparent: true, depthWrite: false }));
  s.scale.set(size, size, 1);
  return s;
}

/** Particelle che salgono e svaniscono (note, fumo, cuori, zeta). */
function floaters(parent, make, count, { y0 = 1.9, rise = 0.6, spread = 0.35, period = 2.4 } = {}) {
  const items = [];
  for (let i = 0; i < count; i += 1) {
    const o = make(i);
    parent.add(o);
    items.push({ o, off: (i / count) * period, a: Math.random() * Math.PI * 2 });
  }
  return (time) => {
    for (const it of items) {
      const p = ((time + it.off) % period) / period;
      it.o.position.set(Math.cos(it.a + p * 2) * spread, y0 + p * rise, Math.sin(it.a + p * 2) * spread * 0.6);
      const fade = p < 0.15 ? p / 0.15 : 1 - (p - 0.15) / 0.85;
      if (it.o.material) it.o.material.opacity = Math.max(0, fade);
      const sc = it.base ?? (it.base = it.o.scale.x);
      it.o.scale.setScalar(sc * (0.7 + p * 0.5));
      if (it.o.isSprite) it.o.scale.set(sc * (0.7 + p * 0.5), sc * (0.7 + p * 0.5), 1);
    }
  };
}

function longHair(av, color) {
  const mat = av.hairMat || M(color);
  const back = box(0.4, 0.46, 0.1, mat, 0, -0.1, -0.2);
  av.headGroup.add(back);
  for (const sx of [-0.2, 0.2]) av.headGroup.add(box(0.06, 0.32, 0.22, mat, sx, -0.04, -0.04));
}

/**
 * Aggiunge accessori ed effetti unici al modello di un amico.
 * @returns {{ tick?: (dt:number, time:number) => void, speed?: number }}
 */
export function addFriendExtras(model, id, look = {}) {
  const av = model.userData.av;
  if (!av) return {};
  const head = av.headGroup;
  const body = av.bodyRoot;
  const [armL, armR] = [av.leftArm, av.rightArm];
  const hand = (arm, obj, z = 0.08) => {
    obj.position.add(new THREE.Vector3(0, -0.56, z));
    arm.add(obj);
    return obj;
  };
  if (look.longHair) longHair(av, look.hair);
  const ticks = [];
  let speed = 1;

  switch (id) {
    case 'alex': {
      // Portatile sotto il braccio, occhiali da programmatore e tazzine di caffè che fumano.
      const lap = new THREE.Group();
      lap.add(box(0.05, 0.26, 0.36, M(0x9ca3af, { metalness: 0.6, roughness: 0.3 })));
      lap.add(box(0.052, 0.06, 0.06, glow(0x60a5fa, 1.2), 0, 0.02, 0));
      lap.position.set(-0.36, 1.0, 0.02);
      body.add(lap);
      const frameM = M(0x111111);
      for (const sx of [-0.08, 0.08]) {
        head.add(box(0.11, 0.08, 0.02, frameM, sx, 0.02, 0.19));
        head.add(box(0.08, 0.05, 0.005, new THREE.MeshStandardMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.45 }), sx, 0.02, 0.2));
      }
      ticks.push(floaters(body, () => emojiSprite('☕', 0.16), 2, { y0: 1.95, rise: 0.45, period: 3.2 }));
      break;
    }
    case 'diego': {
      // Chitarra elettrica rossa sulla schiena con la tracolla, note che escono.
      const gtr = new THREE.Group();
      const red = M(0xdc2626, { metalness: 0.3, roughness: 0.35, flatShading: false });
      const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 18), red);
      b1.rotation.x = Math.PI / 2;
      const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 18), red);
      b2.rotation.x = Math.PI / 2;
      b2.position.y = 0.2;
      gtr.add(b1, b2, box(0.06, 0.6, 0.03, M(0x78350f), 0, 0.55, 0), box(0.1, 0.12, 0.035, M(0x111111), 0, 0.88, 0));
      gtr.add(box(0.14, 0.05, 0.065, M(0xf5f5f5), 0, -0.02, 0));
      gtr.position.set(0.05, 0.86, -0.2);
      gtr.rotation.z = 0.55;
      body.add(gtr);
      const strap = box(0.06, 0.82, 0.02, M(0x1c1917), 0, 1.06, 0.15);
      strap.rotation.z = 0.75;
      body.add(strap);
      ticks.push(floaters(body, (i) => emojiSprite(i % 2 ? '🎵' : '🎶', 0.26), 3, { y0: 1.85, rise: 0.7, period: 2.6 }));
      break;
    }
    case 'mauro': {
      // Cappellino da festa a righe e coriandoli che gli girano intorno.
      const tex = canvasTex(64, 64, (g) => {
        for (let i = 0; i < 8; i += 1) {
          g.fillStyle = i % 2 ? '#facc15' : '#ec4899';
          g.fillRect(0, i * 8, 64, 8);
        }
      });
      const hat = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.34, 16), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }));
      hat.position.set(0.05, 0.4, 0);
      hat.rotation.z = -0.2;
      const pom = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), glow(0x22d3ee, 0.8));
      pom.position.set(0.085, 0.58, 0);
      head.add(hat, pom);
      const conf = new THREE.Group();
      const colors = [0xef4444, 0xfacc15, 0x22c55e, 0x3b82f6, 0xec4899, 0xa855f7];
      for (let i = 0; i < 14; i += 1) {
        const p = box(0.05, 0.05, 0.005, new THREE.MeshBasicMaterial({ color: colors[i % colors.length], side: THREE.DoubleSide }));
        p.userData.a = (i / 14) * Math.PI * 2;
        p.userData.h = 0.4 + (i % 5) * 0.32;
        conf.add(p);
      }
      model.add(conf);
      ticks.push((t) => {
        for (const p of conf.children) {
          const a = p.userData.a + t * 1.2;
          p.position.set(Math.cos(a) * 0.62, p.userData.h + Math.sin(t * 2 + a) * 0.08, Math.sin(a) * 0.62);
          p.rotation.set(t * 3 + a, t * 2, 0);
        }
      });
      break;
    }
    case 'sandro': {
      // Salopette da idraulico e chiave inglese.
      const blue = M(0x1d4ed8);
      body.add(box(0.44, 0.34, 0.02, blue, 0, 0.92, 0.145));
      for (const sx of [-0.15, 0.15]) body.add(box(0.06, 0.36, 0.02, blue, sx, 1.2, 0.145));
      for (const sx of [-0.15, 0.15]) body.add(box(0.05, 0.05, 0.02, glow(0xfacc15, 0.4), sx, 1.06, 0.16));
      const wrench = new THREE.Group();
      const steel = M(0x9ca3af, { metalness: 0.8, roughness: 0.3 });
      wrench.add(box(0.04, 0.32, 0.03, steel, 0, -0.12, 0), box(0.12, 0.06, 0.03, steel, 0.02, -0.3, 0));
      hand(armR, wrench, 0.04);
      body.add(box(0.12, 0.1, 0.04, M(0x92400e), -0.2, 0.84, 0.15));
      break;
    }
    case 'paolo': {
      // Sfera olografica dell'AI che gli gira intorno alla testa.
      const orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.1, 1), new THREE.MeshBasicMaterial({ color: 0x22d3ee, wireframe: true }));
      const core = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 8), glow(0x67e8f9, 1.4));
      const holo = new THREE.Group();
      holo.add(orb, core);
      model.add(holo);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.008, 6, 48), new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.55 }));
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.05;
      model.add(ring);
      ticks.push((t) => {
        holo.position.set(Math.cos(t * 1.4) * 0.42, 1.95 + Math.sin(t * 2.2) * 0.06, Math.sin(t * 1.4) * 0.42);
        orb.rotation.set(t, t * 1.3, 0);
        ring.material.opacity = 0.35 + Math.sin(t * 3) * 0.2;
      });
      break;
    }
    case 'tommaso': {
      // Ciabatte, busta di patatine e la nuvoletta del sonno.
      av.shoeMat.color.setHex(0x7c2d12);
      const bag = new THREE.Group();
      bag.add(box(0.16, 0.22, 0.06, M(0xfacc15, { roughness: 0.3, metalness: 0.4 })), box(0.1, 0.06, 0.062, M(0xdc2626), 0, 0.02, 0));
      hand(armL, bag, 0.06);
      body.add(box(0.5, 0.06, 0.29, M(0x9ca3af), 0, 0.78, 0));
      ticks.push(floaters(model, () => emojiSprite('💤', 0.28), 2, { y0: 1.95, rise: 0.5, period: 3.4 }));
      break;
    }
    case 'adriano': {
      // Giacca scura coi revers, catena d'oro e una rosa rossa.
      const jacket = M(0x111827);
      for (const sx of [-1, 1]) {
        const lap = box(0.16, 0.5, 0.02, jacket, sx * 0.17, 1.08, 0.145);
        lap.rotation.z = sx * -0.18;
        body.add(lap);
      }
      const chain = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.012, 6, 20, Math.PI), M(0xfacc15, { metalness: 0.9, roughness: 0.2 }));
      chain.rotation.z = Math.PI;
      chain.position.set(0, 1.32, 0.15);
      body.add(chain);
      const rose = new THREE.Group();
      const bloom = new THREE.Mesh(new THREE.IcosahedronGeometry(0.06, 0), M(0xdc2626));
      bloom.position.y = 0.16;
      rose.add(bloom, box(0.015, 0.22, 0.015, M(0x15803d), 0, 0.04, 0));
      hand(armR, rose, 0.08);
      ticks.push(floaters(model, () => emojiSprite('✨', 0.14), 3, { y0: 1.3, rise: 0.8, spread: 0.45, period: 2.2 }));
      break;
    }
    case 'sonia': {
      // Corona di foglie e un broccolo in mano.
      const leafM = M(0x22c55e);
      const crown = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 6, 20), M(0x15803d));
      crown.rotation.x = Math.PI / 2;
      crown.position.y = 0.2;
      head.add(crown);
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        const leaf = box(0.07, 0.03, 0.1, leafM, Math.cos(a) * 0.2, 0.23, Math.sin(a) * 0.2);
        leaf.rotation.y = -a;
        leaf.rotation.x = 0.5;
        head.add(leaf);
      }
      const broc = new THREE.Group();
      broc.add(box(0.05, 0.12, 0.05, M(0x84cc16), 0, -0.02, 0));
      for (const [x, y, z] of [[0, 0.09, 0], [0.05, 0.06, 0.02], [-0.05, 0.06, 0.02], [0, 0.07, -0.04]]) {
        const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.05, 0), M(0x15803d));
        f.position.set(x, y, z);
        broc.add(f);
      }
      hand(armL, broc, 0.06);
      ticks.push(floaters(model, () => emojiSprite('🌱', 0.16), 2, { y0: 1.6, rise: 0.4, period: 3 }));
      break;
    }
    case 'alessio': {
      // Visiera verde da croupier, fiches in mano e una carta che gli gira intorno.
      const visorM = new THREE.MeshStandardMaterial({ color: 0x16a34a, transparent: true, opacity: 0.8, roughness: 0.3 });
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.012, 16, 1, false, -Math.PI / 2, Math.PI), visorM);
      brim.position.set(0, 0.13, 0.13);
      head.add(brim, box(0.39, 0.05, 0.39, M(0x14532d), 0, 0.12, 0));
      const chips = new THREE.Group();
      [0xdc2626, 0x111827, 0x2563eb, 0xf8fafc].forEach((col, i) => {
        const chip = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.018, 14), M(col));
        chip.position.y = i * 0.02;
        chips.add(chip);
      });
      hand(armL, chips, 0.08);
      const card = emojiSprite('🂡', 0.26);
      model.add(card);
      ticks.push((t) => card.position.set(Math.cos(t * 1.6) * 0.5, 1.55 + Math.sin(t * 2.4) * 0.08, Math.sin(t * 1.6) * 0.5));
      break;
    }
    case 'gabnat': {
      // Il cuore tra i due lo mette World sul gruppo della coppia (vedi addCoupleHeart).
      break;
    }
    case 'marco': {
      // Console portatile accesa tra le mani.
      const con = new THREE.Group();
      con.add(box(0.22, 0.11, 0.03, M(0x1f2937)), box(0.12, 0.07, 0.032, glow(0x4ade80, 1.1), 0, 0, 0.001));
      con.add(box(0.04, 0.04, 0.034, M(0xef4444), -0.08, 0, 0), box(0.04, 0.04, 0.034, M(0x3b82f6), 0.08, 0, 0));
      con.rotation.x = -1.2;
      hand(armR, con, 0.12);
      ticks.push(floaters(model, () => emojiSprite('👾', 0.16), 2, { y0: 1.9, rise: 0.45, period: 2.8 }));
      break;
    }
    case 'arianna': {
      // Fiocco rosa tra i capelli, smalto in mano, brillantini rosa.
      const pink = M(0xec4899);
      head.add(box(0.12, 0.08, 0.05, pink, 0.13, 0.2, -0.05), box(0.12, 0.08, 0.05, pink, 0.25, 0.2, -0.05), box(0.05, 0.06, 0.06, M(0xbe185d), 0.19, 0.2, -0.05));
      const pol = new THREE.Group();
      pol.add(box(0.06, 0.08, 0.06, new THREE.MeshStandardMaterial({ color: 0xf472b6, transparent: true, opacity: 0.85 })), box(0.03, 0.06, 0.03, M(0x111111), 0, 0.07, 0));
      hand(armL, pol, 0.06);
      ticks.push(floaters(model, () => emojiSprite('💖', 0.14), 3, { y0: 1.2, rise: 0.9, spread: 0.45, period: 2.6 }));
      break;
    }
    case 'alberto': {
      // Sigaretta accesa in bocca e nuvolette di fumo.
      const cig = new THREE.Group();
      cig.add(box(0.11, 0.022, 0.022, M(0xf5f5f4), 0.055, 0, 0), box(0.025, 0.024, 0.024, M(0xd97706), 0, 0, 0));
      const tip = box(0.015, 0.024, 0.024, glow(0xf97316, 2), 0.115, 0, 0);
      cig.add(tip);
      cig.position.set(0.05, -0.07, 0.2);
      cig.rotation.y = -0.6;
      head.add(cig);
      const smokeM = () => new THREE.MeshBasicMaterial({ color: 0xd1d5db, transparent: true, opacity: 0.5, depthWrite: false });
      const puff = floaters(head, () => new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), smokeM()), 5, { y0: -0.02, rise: 0.6, spread: 0.12, period: 2.4 });
      ticks.push((t) => {
        puff(t);
        tip.material.emissiveIntensity = 1.5 + Math.sin(t * 5) * 0.7;
      });
      break;
    }
    case 'matteo': {
      // Barbone, mantello col cappuccio e bastone da eremita.
      const beardM = M(look.hair ?? 0x6b4f2a);
      head.add(box(0.3, 0.24, 0.06, beardM, 0, -0.17, 0.17), box(0.2, 0.12, 0.05, beardM, 0, -0.32, 0.15));
      const cloakM = M(0x57534e);
      body.add(box(0.6, 1.0, 0.06, cloakM, 0, 0.86, -0.18));
      head.add(box(0.44, 0.3, 0.3, cloakM, 0, 0.1, -0.1));
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.4, 6), M(0x78350f));
      stick.position.set(0, -0.15, 0.04);
      hand(armR, stick, 0.04);
      break;
    }
    case 'guiscardo': {
      // Dipendente McDonald's (v5.79.0): cappellino rosso/nero con la M gialla, targhetta e sacchetto del Mc.
      const mcRed = M(0xb91c1c);
      const mcDark = M(0x1f2937);
      head.add(
        box(0.41, 0.13, 0.41, mcDark, 0, 0.19, 0),
        box(0.38, 0.028, 0.22, mcRed, 0, 0.135, 0.24)
      );
      const mTex = canvasTex(64, 64, (g) => {
        g.fillStyle = '#1f2937';
        g.fillRect(0, 0, 64, 64);
        g.fillStyle = '#facc15';
        g.font = 'bold 48px sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('M', 32, 36);
      });
      const logo = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.12), new THREE.MeshStandardMaterial({ map: mTex }));
      logo.position.set(0, 0.2, 0.21);
      head.add(logo);
      // Targhetta gialla sulla polo rossa
      body.add(box(0.12, 0.06, 0.015, M(0xfacc15), 0.12, 1.18, 0.15));
      // Sacchetto di carta McDonald's in mano
      const bagTex = canvasTex(64, 64, (g) => {
        g.fillStyle = '#c29b61';
        g.fillRect(0, 0, 64, 64);
        g.fillStyle = '#dc2626';
        g.fillRect(0, 0, 64, 14);
        g.fillStyle = '#facc15';
        g.font = 'bold 34px sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('M', 32, 40);
      });
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.26, 0.1), new THREE.MeshStandardMaterial({ map: bagTex, roughness: 0.8 }));
      hand(armL, bag, 0.06);
      ticks.push(floaters(body, (i) => emojiSprite(i % 2 ? '🍔' : '🍟', 0.2), 3, { y0: 1.9, rise: 0.55, period: 2.6 }));
      break;
    }
    case 'giordano': {
      // Grembiule bianco e una pizza fumante sulla mano.
      body.add(box(0.44, 0.56, 0.02, M(0xf8fafc), 0, 0.98, 0.145));
      const pizza = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.025, 20), M(0xd97706));
      const sauce = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.028, 20), M(0xdc2626));
      pizza.add(base, sauce);
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.032, 8), M(i % 2 ? 0xfef3c7 : 0x166534));
        ch.position.set(Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1);
        pizza.add(ch);
      }
      pizza.position.set(0, -0.6, 0.18);
      armL.add(pizza);
      ticks.push(floaters(armL, () => new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false })), 4, { y0: -0.55, rise: 0.35, spread: 0.08, period: 1.8 }));
      break;
    }
    case 'michele': {
      // Il Billy: cappellino blu da baseball in testa, pettorina da gara e passo da corsa.
      const capBlue = M(0x2563eb);
      const brimBlue = M(0x1d4ed8);
      head.add(
        box(0.41, 0.14, 0.41, capBlue, 0, 0.19, 0),
        box(0.36, 0.05, 0.36, capBlue, 0, 0.27, 0),
        box(0.05, 0.025, 0.05, brimBlue, 0, 0.3, 0),
        box(0.38, 0.028, 0.22, brimBlue, 0, 0.135, 0.24)
      );
      const bib = new THREE.Mesh(
        new THREE.PlaneGeometry(0.26, 0.2),
        new THREE.MeshStandardMaterial({
          map: canvasTex(128, 96, (g, w, h) => {
            g.fillStyle = '#ffffff';
            g.fillRect(0, 0, w, h);
            g.fillStyle = '#111827';
            g.font = 'bold 60px sans-serif';
            g.textAlign = 'center';
            g.fillText('42', w / 2, 70);
          }),
        })
      );
      bib.position.set(0, 1.04, 0.142);
      body.add(bib);
      av.shoeMat.color.setHex(0x22d3ee);
      speed = 1.9;
      break;
    }
    case 'walter': {
      // Gilet da cassiere con il cartellino e il cestino della spesa.
      const vest = M(0x0f172a);
      for (const sx of [-1, 1]) body.add(box(0.2, 0.62, 0.3, vest, sx * 0.17, 1.04, 0));
      body.add(box(0.53, 0.05, 0.3, M(0xfacc15), 0, 0.82, 0));
      body.add(box(0.1, 0.06, 0.01, M(0xf8fafc), -0.14, 1.2, 0.155));
      const basket = new THREE.Group();
      const red = M(0xdc2626);
      basket.add(box(0.26, 0.04, 0.18, red, 0, -0.1, 0));
      for (const [x, z, w, d] of [[0, 0.09, 0.26, 0.02], [0, -0.09, 0.26, 0.02], [0.13, 0, 0.02, 0.18], [-0.13, 0, 0.02, 0.18]]) basket.add(box(w, 0.14, d, red, x, -0.04, z));
      basket.add(box(0.02, 0.18, 0.02, M(0x111827), 0, 0.08, 0));
      basket.add(box(0.07, 0.08, 0.07, M(0xfacc15), -0.05, -0.02, 0), box(0.06, 0.1, 0.06, M(0x22c55e), 0.06, -0.02, 0));
      hand(armL, basket, 0.04);
      break;
    }
    case 'lelito': {
      // Cugino del Berò: occhi rossi socchiusi, cannetta accesa e nuvolette di fumo rilassate.
      const redEye = glow(0xef4444, 0.85);
      const pupilM = M(0x111111);
      const lidM = av.skinMat || M(0xf2c6a0);
      for (const sx of [-0.08, 0.08]) {
        head.add(
          box(0.07, 0.045, 0.02, redEye, sx, 0.015, 0.192),
          box(0.024, 0.024, 0.022, pupilM, sx, 0.012, 0.198),
          box(0.076, 0.022, 0.026, lidM, sx, 0.04, 0.194)
        );
      }
      const joint = new THREE.Group();
      joint.add(
        box(0.12, 0.024, 0.024, M(0xfafaf9), 0.06, 0, 0),
        box(0.026, 0.022, 0.022, M(0x15803d), 0, 0, 0)
      );
      const ember = box(0.018, 0.026, 0.026, glow(0xf97316, 2), 0.125, 0, 0);
      joint.add(ember);
      joint.position.set(0.05, -0.075, 0.2);
      joint.rotation.y = -0.55;
      head.add(joint);
      const smokeM = () => new THREE.MeshBasicMaterial({ color: 0xbbf7d0, transparent: true, opacity: 0.48, depthWrite: false });
      const puff = floaters(head, () => new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), smokeM()), 5, { y0: 0.0, rise: 0.65, spread: 0.16, period: 2.8 });
      const leaves = floaters(body, () => emojiSprite('🌿', 0.2), 2, { y0: 1.9, rise: 0.5, period: 3.4 });
      ticks.push((t) => {
        puff(t);
        leaves(t);
        ember.material.emissiveIntensity = 1.4 + Math.sin(t * 4) * 0.7;
      });
      speed = 0.78;
      break;
    }
    case 'marika': {
      // Bionda con la frangia, guance rosa e rossetto, vassoio della colazione e un'aura di cuoricini che le gira intorno.
      const blond = av.hairMat || M(0xfde047);
      head.add(box(0.4, 0.08, 0.06, blond, 0, 0.15, 0.17), box(0.1, 0.12, 0.08, blond, -0.14, 0.24, -0.02));
      const blush = M(0xf9a8d4, { emissive: 0xf472b6, emissiveIntensity: 0.25 });
      head.add(box(0.06, 0.035, 0.01, blush, -0.11, -0.04, 0.185), box(0.06, 0.035, 0.01, blush, 0.11, -0.04, 0.185));
      head.add(box(0.08, 0.025, 0.01, M(0xdc2626), 0, -0.1, 0.186));
      // fiocco rosso
      const red = M(0xe11d48);
      head.add(box(0.1, 0.07, 0.05, red, -0.11, 0.2, -0.16), box(0.1, 0.07, 0.05, red, 0.01, 0.2, -0.16), box(0.04, 0.05, 0.06, M(0x9f1239), -0.05, 0.2, -0.16));
      // vassoio: cappuccino e cornetto
      const tray = new THREE.Group();
      tray.add(box(0.3, 0.02, 0.2, M(0xd6d3d1)));
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.032, 0.07, 12), M(0xffffff));
      cup.position.set(-0.07, 0.045, 0);
      const foam = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.005, 12), M(0xe7c9a0));
      foam.position.set(-0.07, 0.081, 0);
      const croissant = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.022, 6, 10, Math.PI * 1.2), M(0xd97706));
      croissant.rotation.x = -Math.PI / 2;
      croissant.position.set(0.07, 0.03, 0);
      tray.add(cup, foam, croissant);
      tray.rotation.x = Math.PI / 2;
      hand(armR, tray, 0.12);
      // aura di cuoricini: un giro che ruota e cuori che salgono
      const ring = new THREE.Group();
      const hearts = [];
      for (let i = 0; i < 8; i += 1) {
        const h = emojiSprite(i % 2 ? '💕' : '❤️', 0.2);
        hearts.push({ h, a: (i / 8) * Math.PI * 2 });
        ring.add(h);
      }
      model.add(ring);
      const rise = floaters(model, () => emojiSprite('💖', 0.16), 4, { y0: 1.4, rise: 1, spread: 0.5, period: 2.8 });
      ticks.push((t) => {
        for (const { h, a } of hearts) {
          const ang = a + t * 0.9;
          h.position.set(Math.cos(ang) * 0.72, 1.05 + Math.sin(t * 2 + a * 2) * 0.18, Math.sin(ang) * 0.72);
          const s = 0.18 + Math.abs(Math.sin(t * 3 + a)) * 0.06;
          h.scale.set(s, s, 1);
        }
        rise(t);
      });
      break;
    }
    case 'valerio': {
      // Capelli arancioni folti, carota vegana in mano e nuvolette verdi.
      const ginger = M(0xf97316);
      head.add(
        box(0.42, 0.12, 0.42, ginger, 0, 0.2, 0),
        box(0.32, 0.08, 0.1, ginger, 0, 0.16, 0.18),
        box(0.14, 0.09, 0.14, ginger, -0.1, 0.26, 0.06),
        box(0.14, 0.08, 0.14, ginger, 0.1, 0.25, -0.04)
      );
      const carrot = new THREE.Group();
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.22, 10), M(0xf97316));
      cone.rotation.x = Math.PI;
      cone.position.y = 0.04;
      const top = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.08, 8), M(0x16a34a));
      top.position.y = 0.17;
      carrot.add(cone, top);
      hand(armR, carrot, 0.08);
      ticks.push(floaters(body, (i) => emojiSprite(i % 2 ? '🥕' : '🥦', 0.2), 3, { y0: 1.9, rise: 0.55, period: 2.6 }));
      break;
    }
    default:
      break;
  }
  return { speed, tick: ticks.length ? (dt, t) => ticks.forEach((fn) => fn(t)) : null };
}

/** Coppia: un cuore che pulsa tra i due. */
export function addCoupleHeart(group) {
  const heart = emojiSprite('❤️', 0.3);
  heart.position.set(0, 2.05, 0);
  group.add(heart);
  return (dt, t) => {
    const s = 0.28 + Math.abs(Math.sin(t * 3)) * 0.08;
    heart.scale.set(s, s, 1);
    heart.position.y = 2.05 + Math.sin(t * 1.5) * 0.05;
  };
}
