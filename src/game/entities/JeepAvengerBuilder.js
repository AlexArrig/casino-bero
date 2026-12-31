import * as THREE from 'three';
import { withVehicleEnv, createTreadTexture } from '../utils/VehicleEnvMap.js';

function createAvengerPlateTexture(text = 'AVENGER') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  // Sfondo bianco targa europea con bande laterali blu IT
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 60);

  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(4, 4, 24, 56);
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(16, 22, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('I', 16, 50);

  ctx.fillStyle = '#0f172a';
  ctx.font = '900 28px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 140, 34);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createJeepBadgeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 256, 64);
  ctx.fillStyle = '#e2e8f0';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 3;
  ctx.font = '900 44px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.strokeText('Jeep', 128, 34);
  ctx.fillText('Jeep', 128, 34);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAvengerWheelTexture(gold = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const cx = 128;
  const cy = 128;

  // Sfondo interno cerchio nero lucido
  ctx.fillStyle = '#11131a';
  ctx.beginPath();
  ctx.arc(cx, cy, 122, 0, Math.PI * 2);
  ctx.fill();

  // Disco freno + pinza visibili dietro i petali
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.arc(cx, cy, 74, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = gold ? '#facc15' : '#94a3b8';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx, cy, 114, 0, Math.PI * 2);
  ctx.stroke();

  // 5 petali diamantati bicolore tipici dei cerchi Jeep Avenger!
  const petals = 5;
  for (let i = 0; i < petals; i += 1) {
    const a = (i / petals) * Math.PI * 2 - Math.PI / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);

    // Petalo scuro con bordo diamantato argento o oro
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.bezierCurveTo(-36, -34, -46, -82, -16, -108);
    ctx.lineTo(16, -108);
    ctx.bezierCurveTo(46, -82, 36, -34, 0, -24);
    ctx.closePath();

    ctx.fillStyle = gold ? '#3b2b0a' : '#181b24';
    ctx.fill();
    ctx.lineWidth = 9;
    ctx.strokeStyle = gold ? '#ffd54f' : '#e5e7eb';
    ctx.stroke();

    // Riflesso metallico sul bordo esterno del petalo
    ctx.beginPath();
    ctx.arc(0, -84, 16, Math.PI * 1.15, Math.PI * 1.85);
    ctx.strokeStyle = gold ? '#fff3b0' : '#ffffff';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.restore();
  }

  // Mozzo centrale nero + bulloni + logo Jeep
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(cx, cy, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = gold ? '#ffd54f' : '#cbd5e1';
  ctx.lineWidth = 4;
  ctx.stroke();

  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    ctx.fillStyle = gold ? '#ffe066' : '#cbd5e1';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * 19, cy + Math.sin(a) * 19, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = gold ? '#ffd54f' : '#f8fafc';
  ctx.font = '900 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Jeep', cx, cy);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTailLightXTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#22060a';
  ctx.fillRect(0, 0, 128, 128);

  // Firma luminosa posteriore a "X" (Jerrycan tipica della Jeep Avenger)
  ctx.strokeStyle = '#ff2a3c';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(22, 24);
  ctx.lineTo(106, 104);
  ctx.moveTo(106, 24);
  ctx.lineTo(22, 104);
  ctx.stroke();

  ctx.strokeStyle = '#ff9aa2';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(22, 24);
  ctx.lineTo(106, 104);
  ctx.moveTo(106, 24);
  ctx.lineTo(22, 104);
  ctx.stroke();

  ctx.strokeStyle = '#7f1d1d';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 120, 120);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createJeepStickerCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  let lastText = null;
  const draw = (rawText) => {
    const label = String(rawText || 'VITA DA SOGNO').trim().toUpperCase();
    if (label === lastText) return;
    lastText = label;
    ctx.clearRect(0, 0, 512, 96);
    // Adesivo paraurti giallo/nero stile motorsport ben leggibile in 3D
    const bg = ctx.createLinearGradient(0, 0, 512, 96);
    bg.addColorStop(0, '#111827');
    bg.addColorStop(1, '#1e293b');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(4, 6, 504, 84, 14);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#facc15';
    ctx.stroke();

    ctx.fillStyle = '#fde047';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let fontSize = 38;
    ctx.font = `900 ${fontSize}px system-ui, -apple-system, sans-serif`;
    while (fontSize > 18 && ctx.measureText(label).width > 466) {
      fontSize -= 2;
      ctx.font = `900 ${fontSize}px system-ui, -apple-system, sans-serif`;
    }
    ctx.fillText(label, 256, 50);
    tex.needsUpdate = true;
  };
  draw('VITA DA SOGNO');
  return { tex, draw };
}

function createHoneycombTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0d0f14';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = '#262b36';
  ctx.lineWidth = 3;
  for (let y = 8; y < 96; y += 16) {
    for (let x = 8; x < 256; x += 22) {
      const ox = (Math.floor(y / 16) % 2) * 11;
      ctx.beginPath();
      ctx.moveTo(x + ox - 7, y);
      ctx.lineTo(x + ox - 3, y - 6);
      ctx.lineTo(x + ox + 4, y - 6);
      ctx.lineTo(x + ox + 8, y);
      ctx.lineTo(x + ox + 4, y + 6);
      ctx.lineTo(x + ox - 3, y + 6);
      ctx.closePath();
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Costruisce il modello 3D fedele della Jeep Avenger (di base color Sabbia #c5b6a3 + tetto bicolore nero)
 * con griglia 7 feritoie cromate, fari LED DRL, passaruota trapezoidali, cerchi diamantati a 5 petali,
 * interni visibili, fari posteriori a X e tutti i 5 kit di tuning 3D.
 */
export function buildJeepAvenger3D() {
  // v5.107.0: vernice con trasparente (clearcoat) e riflessi del garage
  const bodyMat = withVehicleEnv(
    new THREE.MeshPhysicalMaterial({
      color: 0xc5b6a3, // Sabbia (Stone Metallizzato) di serie!
      roughness: 0.26,
      metalness: 0.42,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
    }),
    0.95
  );
  const roofMat = withVehicleEnv(
    new THREE.MeshPhysicalMaterial({
      color: 0x16161d, // Tetto nero lucido bicolore di serie
      roughness: 0.22,
      metalness: 0.45,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
    }),
    0.9
  );
  const claddingMat = new THREE.MeshStandardMaterial({
    color: 0x1b1d24, // Plastica SUV nera opaca (paraurti, passaruota, minigonne)
    roughness: 0.78,
    metalness: 0.08,
  });
  const glossBlackMat = new THREE.MeshStandardMaterial({
    color: 0x101218,
    roughness: 0.16,
    metalness: 0.55,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe6eaf0,
    roughness: 0.16,
    metalness: 0.92,
  });
  const skidMat = new THREE.MeshStandardMaterial({
    color: 0xd0c6b8, // Skid-plate argento-sabbia satinato
    roughness: 0.35,
    metalness: 0.55,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x1c2f42,
    roughness: 0.08,
    metalness: 0.82,
    transparent: true,
    opacity: 0.84,
  });
  const interiorMat = new THREE.MeshStandardMaterial({
    color: 0x1e2028,
    roughness: 0.85,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff8e6,
    emissiveIntensity: 1.5,
  });
  const headlightDarkMat = new THREE.MeshStandardMaterial({
    color: 0x171b24,
    roughness: 0.18,
    metalness: 0.75,
  });
  // v5.107.0: battistrada in rilievo (bumpMap) sulle gomme con le spalle arrotondate
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x15171c,
    roughness: 0.88,
    metalness: 0.05,
    bumpMap: createTreadTexture({ band: [0.34, 0.66], repeat: 36 }),
    bumpScale: 2.5,
    side: THREE.DoubleSide,
  });
  for (const m of [glossBlackMat, chromeMat, skidMat, glassMat, headlightDarkMat]) withVehicleEnv(m, 1.1);

  const jeep = new THREE.Group();
  const tuningMeshes = new Map();
  const interactableTargets = [];

  // === 1. SCOCCA PRINCIPALE SCOLPITA (profilo laterale fedele Avenger) ===
  // Coordinate 2D dello Shape: X = lungo l'auto (-Z dietro .. +Z davanti), Y = altezza
  // Extrude lungo Z locale, poi ruotato di -90° su Y così +Z diventa il muso dell'auto!
  const bodyShape = new THREE.Shape();
  bodyShape.moveTo(-1.76, 0.42);  // Posteriore basso
  bodyShape.lineTo(1.80, 0.40);   // Sottoscocca fino al muso
  bodyShape.lineTo(1.86, 0.62);   // Paraurti anteriore
  bodyShape.lineTo(1.83, 0.94);   // Punta cofano / griglia alta
  bodyShape.lineTo(1.74, 1.03);   // Curva naso cofano
  bodyShape.lineTo(0.84, 1.08);   // Base parabrezza
  bodyShape.lineTo(-1.46, 1.09);  // Linea di cintura alta
  bodyShape.lineTo(-1.72, 1.03);  // Spalla posteriore
  bodyShape.lineTo(-1.82, 0.68);  // Portellone inferiore
  bodyShape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
    depth: 1.54,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.075,
    bevelThickness: 0.085,
  });
  bodyGeo.center();
  // Dopo center(), x è lunghezza (-1.9..+1.9), y è altezza, z è larghezza.
  // Ruotiamo -PI/2 su Y: +x originale -> +z finale (muso), z originale -> -x finale (larghezza)
  bodyGeo.rotateY(-Math.PI / 2);
  const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
  bodyMesh.position.set(0, 0.74, 0.02);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  jeep.add(bodyMesh);
  interactableTargets.push(bodyMesh);

  // Rilievo centrale scolpito sul cofano (power dome Jeep)
  const hoodDome = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.055, 0.94), bodyMat);
  hoodDome.position.set(0, 1.07, 1.24);
  hoodDome.rotation.x = 0.04;
  jeep.add(hoodDome);

  // === 2. CABINA VETRATA + TETTO BICOLORE + INTERNI ===
  const cabinShape = new THREE.Shape();
  cabinShape.moveTo(-1.54, 0.0);   // Base lunotto
  cabinShape.lineTo(0.86, 0.0);    // Base parabrezza
  cabinShape.lineTo(0.32, 0.50);   // Cima parabrezza inclinato
  cabinShape.lineTo(-1.14, 0.50);  // Tetto lungo
  cabinShape.lineTo(-1.54, 0.0);
  cabinShape.closePath();

  const cabinGeo = new THREE.ExtrudeGeometry(cabinShape, {
    depth: 1.32,
    bevelEnabled: true,
    bevelSegments: 2,
    steps: 1,
    bevelSize: 0.04,
    bevelThickness: 0.05,
  });
  cabinGeo.rotateY(-Math.PI / 2);
  cabinGeo.translate(0.66, 1.04, 0);
  const cabinMesh = new THREE.Mesh(cabinGeo, glassMat);
  cabinMesh.castShadow = true;
  jeep.add(cabinMesh);
  interactableTargets.push(cabinMesh);

  // Interni scuri visibili dietro il parabrezza (cruscotto, volante a +X, sedili)
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.2, 0.42), interiorMat);
  dash.position.set(0, 1.12, 0.52);
  const steeringWheel = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.022, 8, 16), glossBlackMat);
  steeringWheel.position.set(0.34, 1.24, 0.34);
  steeringWheel.rotation.x = 0.35;
  jeep.add(dash, steeringWheel);
  for (const sx of [-0.34, 0.34]) {
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.42, 0.12), interiorMat);
    seatBack.position.set(sx, 1.24, -0.18);
    seatBack.rotation.x = -0.15;
    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.1), interiorMat);
    headrest.position.set(sx, 1.48, -0.22);
    jeep.add(seatBack, headrest);
  }

  // Montanti neri / bicolore (A, B, C) e pannello tetto bicolore
  const roofPanel = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.085, 1.56), roofMat);
  roofPanel.position.set(0, 1.56, -0.44);
  roofPanel.castShadow = true;
  jeep.add(roofPanel);
  interactableTargets.push(roofPanel);

  // Spoiler integrato di serie in cima al portellone posteriore
  const factorySpoiler = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.06, 0.24), roofMat);
  factorySpoiler.position.set(0, 1.54, -1.26);
  factorySpoiler.rotation.x = 0.18;
  jeep.add(factorySpoiler);

  // Antenna Shark Fin sul tetto
  const sharkFin = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 4), glossBlackMat);
  sharkFin.position.set(0, 1.65, -0.92);
  sharkFin.rotation.x = -0.35;
  sharkFin.scale.set(0.6, 1, 1.8);
  jeep.add(sharkFin);

  // Cornici montanti laterali A, B, C
  for (const side of [-1, 1]) {
    const sx = side * 0.705;
    // Montante A (inclinato sul parabrezza)
    const pillarA = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.68, 0.08), roofMat);
    pillarA.position.set(sx, 1.30, 0.57);
    pillarA.rotation.x = -0.82;
    // Montante B (centrale tra i finestrini)
    const pillarB = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.48, 0.12), glossBlackMat);
    pillarB.position.set(sx, 1.31, -0.14);
    // Montante C (posteriore spesso con stile Avenger)
    const pillarC = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.56, 0.24), roofMat);
    pillarC.position.set(sx, 1.31, -1.22);
    pillarC.rotation.x = 0.55;
    // Arco tetto laterale
    const roofRail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.075, 1.48), roofMat);
    roofRail.position.set(sx, 1.54, -0.44);
    jeep.add(pillarA, pillarB, pillarC, roofRail);
  }

  // === 3. FRONTALE ICONICO JEEP AVENGER (7 FERITOIE CROMATE + DRL + SKID-PLATE) ===
  // Maschera nera frontale che contiene griglia e fari incassati
  const frontMask = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.24, 0.08), glossBlackMat);
  frontMask.position.set(0, 0.89, 1.91);
  jeep.add(frontMask);

  // 7 Feritoie verticali Jeep con cornici cromate!
  for (let i = 0; i < 7; i += 1) {
    const slotX = (i - 3) * 0.142;
    const chromeRim = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.195, 0.03), chromeMat);
    chromeRim.position.set(slotX, 0.89, 1.945);
    const slotHole = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.155, 0.036), glossBlackMat);
    slotHole.position.set(slotX, 0.89, 1.948);
    jeep.add(chromeRim, slotHole);
  }

  // Fari anteriori scuri incassati + sopracciglio DRL bianco luminoso (come in foto!)
  for (const side of [-1, 1]) {
    const hx = side * 0.65;
    const lampHousing = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.06), headlightDarkMat);
    lampHousing.position.set(hx, 0.86, 1.93);
    const drlBrow = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.042, 0.07), headlightMat);
    drlBrow.position.set(hx, 0.96, 1.94);
    const projector = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.04, 12), headlightMat);
    projector.rotation.x = Math.PI / 2;
    projector.position.set(hx, 0.85, 1.955);
    jeep.add(lampHousing, drlBrow, projector);
  }

  // Scritta "Jeep" sul bordo anteriore del cofano
  const jeepBadgeTex = createJeepBadgeTexture();
  const jeepBadgeMat = new THREE.MeshStandardMaterial({
    map: jeepBadgeTex,
    transparent: true,
    roughness: 0.2,
    metalness: 0.8,
  });
  const hoodBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.095), jeepBadgeMat);
  hoodBadge.position.set(0, 1.045, 1.84);
  hoodBadge.rotation.x = -1.15;
  jeep.add(hoodBadge);

  // Paraurti anteriore nero opaco + presa a nido d'ape + skid-plate argento/sabbia
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.34, 0.16), claddingMat);
  frontBumper.position.set(0, 0.47, 1.88);
  jeep.add(frontBumper);

  const honeycombTex = createHoneycombTexture();
  const lowerGrille = new THREE.Mesh(
    new THREE.PlaneGeometry(1.1, 0.21),
    new THREE.MeshStandardMaterial({ map: honeycombTex, roughness: 0.7 })
  );
  lowerGrille.position.set(0, 0.45, 1.965);
  jeep.add(lowerGrille);

  // Skid-plate inferiore satinato (tratto distintivo del paraurti Avenger)
  const frontSkid = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.07, 0.1), skidMat);
  frontSkid.position.set(0, 0.31, 1.93);
  jeep.add(frontSkid);

  // Fendinebbia laterali nel paraurti anteriore
  for (const side of [-1, 1]) {
    const fogPocket = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.05), glossBlackMat);
    fogPocket.position.set(side * 0.68, 0.51, 1.95);
    jeep.add(fogPocket);
  }

  // Targa anteriore AVENGER
  const plateTex = createAvengerPlateTexture('AVENGER');
  const plateMat = new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.35 });
  const frontPlate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.115, 0.02), plateMat);
  frontPlate.position.set(0, 0.64, 1.965);
  jeep.add(frontPlate);

  // === 4. POSTERIORE ICONICO AVENGER (FARI A "X" + TARGA + SKID-PLATE) ===
  const tailTex = createTailLightXTexture();
  const tailMat = new THREE.MeshStandardMaterial({
    map: tailTex,
    emissive: 0xff1e38,
    emissiveMap: tailTex,
    emissiveIntensity: 1.25,
    roughness: 0.2,
  });
  for (const side of [-1, 1]) {
    const tailLamp = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.24, 0.06), tailMat);
    tailLamp.position.set(side * 0.64, 0.90, -1.87);
    jeep.add(tailLamp);
  }
  const rearBadge = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.085), jeepBadgeMat);
  rearBadge.position.set(0, 0.92, -1.88);
  rearBadge.rotation.y = Math.PI;
  jeep.add(rearBadge);

  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.32, 0.16), claddingMat);
  rearBumper.position.set(0, 0.46, -1.84);
  const rearSkid = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.075, 0.08), skidMat);
  rearSkid.position.set(0, 0.32, -1.91);
  const rearPlate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.115, 0.02), plateMat);
  rearPlate.position.set(0, 0.62, -1.925);
  rearPlate.rotation.y = Math.PI;

  // Adesivo paraurti posteriore (e fascione anteriore basso) dinamico in tempo reale 3D!
  const stickerData = createJeepStickerCanvas();
  const stickerMat = new THREE.MeshStandardMaterial({
    map: stickerData.tex,
    emissive: 0xffffff,
    emissiveMap: stickerData.tex,
    emissiveIntensity: 0.42,
    roughness: 0.3,
  });
  const rearSticker = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.155, 0.018), stickerMat);
  rearSticker.position.set(0, 0.785, -1.905);
  rearSticker.rotation.y = Math.PI;
  // Anche una striscia adesiva in cima al parabrezza (fascia parasole sportiva, visibilissima entrando in Garage!)
  const windshieldSticker = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.145), stickerMat);
  windshieldSticker.position.set(0, 1.46, 0.42);
  windshieldSticker.rotation.x = -0.82;
  jeep.add(rearBumper, rearSkid, rearPlate, rearSticker, windshieldSticker);

  // === 5. FASCE LATERALI NERE, PASSARUOTA TRAPEZOIDALI JEEP, MANIGLIE & SPECCHIETTI ===
  for (const side of [-1, 1]) {
    const sx = side * 0.87;
    // Minigonna / fascia paracolpi bassa nera sulle portiere (come in foto!)
    const sideCladding = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.21, 1.56), claddingMat);
    sideCladding.position.set(sx, 0.45, 0.02);
    jeep.add(sideCladding);

    // Maniglia porta anteriore nera
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.045, 0.18), glossBlackMat);
    handle.position.set(side * 0.875, 0.94, 0.08);
    jeep.add(handle);

    // Specchietto laterale nero lucido bicolore + freccia LED
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.045, 0.06), glossBlackMat);
    arm.position.set(side * 0.86, 1.07, 0.56);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.115, 0.13), glossBlackMat);
    housing.position.set(side * 0.96, 1.09, 0.56);
    const turnLed = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.018, 0.02), headlightMat);
    turnLed.position.set(side * 0.97, 1.09, 0.628);
    jeep.add(arm, housing, turnLed);

    // Passaruota trapezoidali Jeep (anteriore z=+1.16, posteriore z=-1.12)
    for (const wz of [1.16, -1.12]) {
      // v5.107.0: passaruota curvi (arco di toro schiacciato) al posto dei tre blocchi
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.05, 8, 28, Math.PI * 0.92).rotateY(Math.PI / 2), claddingMat);
      arch.scale.x = 1.35;
      arch.rotation.x = Math.PI * 0.04;
      arch.position.set(side * 0.87, 0.38, wz);
      arch.castShadow = true;
      jeep.add(arch);
    }
  }

  // === 6. 4 RUOTE HD CON CERCHI DIAMANTATI A 5 PETALI AVENGER ===
  const wheelPositions = [
    [-0.86, 0.38, 1.16],
    [0.86, 0.38, 1.16],
    [-0.86, 0.38, -1.12],
    [0.86, 0.38, -1.12],
  ];

  const tireProfile = [
    [0.25, -0.12],
    [0.33, -0.13],
    [0.362, -0.125],
    [0.377, -0.105],
    [0.38, -0.065],
    [0.38, 0.065],
    [0.377, 0.105],
    [0.362, 0.125],
    [0.33, 0.13],
    [0.25, 0.12],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const tireGeo = new THREE.LatheGeometry(tireProfile, 48);
  tireGeo.rotateZ(Math.PI / 2);
  const rimCapGeo = new THREE.CylinderGeometry(0.255, 0.255, 0.275, 24);
  rimCapGeo.rotateZ(Math.PI / 2);

  const stockWheelTex = createAvengerWheelTexture(false);
  const stockRimSideMat = new THREE.MeshStandardMaterial({
    map: stockWheelTex,
    roughness: 0.26,
    metalness: 0.72,
  });
  const rimBarrelMat = new THREE.MeshStandardMaterial({
    color: 0x161922,
    roughness: 0.35,
    metalness: 0.7,
  });

  for (const [wx, wy, wz] of wheelPositions) {
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.position.set(wx, wy, wz);
    tire.castShadow = true;

    // Cerchio cilindrico con texture diamantata a 5 petali sulle facce esterne
    const rim = new THREE.Mesh(rimCapGeo, [rimBarrelMat, stockRimSideMat, stockRimSideMat]);
    rim.position.set(wx, wy, wz);
    jeep.add(tire, rim);
  }

  // === 7. TUTTI I 5 TUNING 3D PREMIUM ADATTATI ALLA NUOVA SCOCCA ===
  for (const m of [stockRimSideMat, rimBarrelMat]) withVehicleEnv(m, 1.1);
  const tuningGoldMat = new THREE.MeshStandardMaterial({
    color: 0xffd147,
    roughness: 0.18,
    metalness: 0.92,
  });
  const carbonMat = new THREE.MeshStandardMaterial({
    color: 0x181a24,
    roughness: 0.28,
    metalness: 0.72,
  });

  // 1. Cerchi in Lega Oro 20"
  const goldWheelsGroup = new THREE.Group();
  const goldWheelTex = createAvengerWheelTexture(true);
  const goldRimSideMat = new THREE.MeshStandardMaterial({
    map: goldWheelTex,
    roughness: 0.18,
    metalness: 0.9,
  });
  withVehicleEnv(goldRimSideMat, 1.3);
  withVehicleEnv(tuningGoldMat, 1.3);
  withVehicleEnv(carbonMat, 0.8);
  const goldRimGeo = new THREE.CylinderGeometry(0.268, 0.268, 0.288, 24);
  goldRimGeo.rotateZ(Math.PI / 2);
  for (const [wx, wy, wz] of wheelPositions) {
    const rim = new THREE.Mesh(goldRimGeo, [tuningGoldMat, goldRimSideMat, goldRimSideMat]);
    rim.position.set(wx, wy, wz);
    goldWheelsGroup.add(rim);
  }
  goldWheelsGroup.visible = false;
  jeep.add(goldWheelsGroup);
  tuningMeshes.set('wheels_gold', goldWheelsGroup);

  // 2. Spoiler Carbonio Sport (montato in cima al portellone posteriore)
  const spoilerGroup = new THREE.Group();
  const wing = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.055, 0.30), carbonMat);
  wing.position.set(0, 1.72, -1.48);
  wing.rotation.x = 0.18;
  for (const sx of [-0.52, 0.52]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.22, 0.14), carbonMat);
    strut.position.set(sx, 1.61, -1.40);
    spoilerGroup.add(strut);
  }
  spoilerGroup.add(wing);
  spoilerGroup.visible = false;
  jeep.add(spoilerGroup);
  tuningMeshes.set('spoiler', spoilerGroup);

  // 3. Neon Sottoscocca RGB
  const neonGroup = new THREE.Group();
  const neonMat = new THREE.MeshStandardMaterial({
    color: 0x38f2ff,
    emissive: 0x00d4ff,
    emissiveIntensity: 2.0,
  });
  for (const nx of [-0.82, 0.82]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, 2.95), neonMat);
    strip.position.set(nx, 0.24, 0.02);
    neonGroup.add(strip);
  }
  const frontStrip = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.045, 0.06), neonMat);
  frontStrip.position.set(0, 0.24, 1.72);
  const backStrip = frontStrip.clone();
  backStrip.position.z = -1.68;
  neonGroup.add(frontStrip, backStrip);
  neonGroup.visible = false;
  jeep.add(neonGroup);
  tuningMeshes.set('neon_under', neonGroup);

  // 4. Impianto Audio da Raduno sul tetto
  const audioGroup = new THREE.Group();
  const rack = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.075, 0.42), carbonMat);
  rack.position.set(0, 1.64, -0.45);
  audioGroup.add(rack);
  for (const ax of [-0.42, 0, 0.42]) {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.28), carbonMat);
    box.position.set(ax, 1.81, -0.45);
    const speakerCone = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.04, 12), tuningGoldMat);
    speakerCone.rotation.x = Math.PI / 2;
    speakerCone.position.set(ax, 1.81, -0.30);
    audioGroup.add(box, speakerCone);
  }
  audioGroup.visible = false;
  jeep.add(audioGroup);
  tuningMeshes.set('audio_rally', audioGroup);

  // 5. Mutande allo Specchietto (tanga da donna appeso allo specchietto lato guidatore +X)
  const tangaGroup = new THREE.Group();
  tangaGroup.position.set(0.98, 1.03, 0.56);
  const tangaMat = new THREE.MeshStandardMaterial({
    color: 0xff2e7a,
    emissive: 0x6b0b32,
    emissiveIntensity: 0.38,
    roughness: 0.55,
    side: THREE.DoubleSide,
  });
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.012, 6, 12), tangaMat);
  strap.position.y = -0.08;
  strap.rotation.y = Math.PI / 2;
  const triangle = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.14, 3), tangaMat);
  triangle.position.y = -0.17;
  triangle.rotation.x = Math.PI;
  tangaGroup.add(strap, triangle);
  tangaGroup.visible = false;
  jeep.add(tangaGroup);
  tuningMeshes.set('mirror_tanga', tangaGroup);

  return {
    jeep,
    bodyMat,
    roofMat,
    headlightMat,
    neonMat,
    tangaPivot: tangaGroup,
    tuningMeshes,
    interactableTargets,
    setSticker: stickerData.draw,
  };
}
