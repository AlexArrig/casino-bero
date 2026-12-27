import * as THREE from 'three';

function hexToRgba(hex, alpha = 1) {
  const clean = String(hex || '#f4c44e').replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = Number.parseInt(full, 16);
  if (!Number.isFinite(num)) return `rgba(244, 196, 78, ${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function drawRoundedRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawDiamond(ctx, cx, cy, size, fillStyle) {
  ctx.save();
  ctx.fillStyle = fillStyle;
  ctx.beginPath();
  ctx.moveTo(cx, cy - size);
  ctx.lineTo(cx + size, cy);
  ctx.lineTo(cx, cy + size);
  ctx.lineTo(cx - size, cy);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function fitFontSize(ctx, text, maxPx, minPx, maxWidth, weight = '800') {
  let size = maxPx;
  while (size > minPx) {
    ctx.font = `${weight} ${size}px "Segoe UI", system-ui, -apple-system, sans-serif`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  }
  return size;
}

/**
 * Genera una texture 3D HD in stile insegna casinò Art-Deco di lusso:
 * gradiente profondo, trama geometrica, riflesso vetro, doppia cornice metallica con borchie,
 * divisore dorato e tipografia con bagliore e ombreggiatura nitida.
 *
 * @param {object} opts
 * @param {string} opts.title
 * @param {string} [opts.subtitle]
 * @param {string} [opts.accentHex]
 * @param {'standard'|'hero'} [opts.style]
 * @param {number} [opts.width]
 * @param {number} [opts.height]
 */
export function createHdBannerTexture({
  title,
  subtitle = '',
  accentHex = '#f4c44e',
  style = 'standard',
  width = 1024,
  height = 256,
}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  const isHero = style === 'hero';
  const accent = accentHex || '#f4c44e';

  // 1. Sfondo velluto scuro con gradiente profondo + alone radiale superiore
  const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
  bgGrad.addColorStop(0, isHero ? '#210d30' : '#140c24');
  bgGrad.addColorStop(0.5, isHero ? '#12071c' : '#0d0919');
  bgGrad.addColorStop(1, '#080510');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  const spotGrad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.14,
    12,
    width * 0.5,
    height * 0.35,
    width * 0.52
  );
  spotGrad.addColorStop(0, hexToRgba(accent, isHero ? 0.34 : 0.24));
  spotGrad.addColorStop(0.55, hexToRgba(accent, 0.08));
  spotGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = spotGrad;
  ctx.fillRect(0, 0, width, height);

  // 2. Trama Art-Deco diagonale leggera (stile casinò vintage di lusso)
  ctx.save();
  ctx.strokeStyle = hexToRgba(accent, 0.075);
  ctx.lineWidth = 2;
  const step = 38;
  for (let x = -height; x < width + height; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + height, height);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x + height, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  ctx.restore();

  // 3. Riflesso glass/lacca nella metà superiore
  ctx.save();
  const sheen = ctx.createLinearGradient(0, 0, 0, height * 0.55);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.11)');
  sheen.addColorStop(0.65, 'rgba(255, 255, 255, 0.03)');
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(16, 16, width - 32, height * 0.52);
  ctx.restore();

  // 4. Doppia cornice smussata con bagliore neon + filetto interno dorato
  const padOut = 12;
  const padIn = 26;

  ctx.save();
  drawRoundedRectPath(ctx, padOut, padOut, width - padOut * 2, height - padOut * 2, 18);
  ctx.strokeStyle = accent;
  ctx.lineWidth = isHero ? 8 : 7;
  ctx.shadowColor = hexToRgba(accent, 0.85);
  ctx.shadowBlur = isHero ? 24 : 16;
  ctx.stroke();
  ctx.restore();

  ctx.save();
  drawRoundedRectPath(ctx, padIn, padIn, width - padIn * 2, height - padIn * 2, 11);
  ctx.strokeStyle = isHero ? 'rgba(255, 232, 148, 0.72)' : hexToRgba(accent, 0.45);
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();

  // Borchie / rombi dorati agli angoli
  const cornerInset = 32;
  const diamondSize = isHero ? 9 : 7;
  for (const [cx, cy] of [
    [cornerInset, cornerInset],
    [width - cornerInset, cornerInset],
    [cornerInset, height - cornerInset],
    [width - cornerInset, height - cornerInset],
  ]) {
    drawDiamond(ctx, cx, cy, diamondSize, '#ffe799');
  }

  // Lampadine marquee per l'insegna principale CASINÒ BERÒ
  if (isHero) {
    ctx.save();
    const bulbInset = 20;
    const hCount = 22;
    const vCount = 5;
    const drawBulb = (bx, by) => {
      ctx.fillStyle = '#fff5cc';
      ctx.shadowColor = '#ffd54f';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(bx, by, 4.2, 0, Math.PI * 2);
      ctx.fill();
    };
    for (let i = 1; i < hCount; i += 1) {
      const bx = bulbInset + ((width - bulbInset * 2) * i) / hCount;
      drawBulb(bx, bulbInset);
      drawBulb(bx, height - bulbInset);
    }
    for (let j = 1; j < vCount; j += 1) {
      const by = bulbInset + ((height - bulbInset * 2) * j) / vCount;
      drawBulb(bulbInset, by);
      drawBulb(width - bulbInset, by);
    }
    ctx.restore();
  }

  // 5. Testo principale + sottotitolo con gradiente metallico e ombreggiatura nitida
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const maxTextW = width - 130;
  const hasSubtitle = Boolean(subtitle && String(subtitle).trim().length > 0);
  const titleY = hasSubtitle ? height * (isHero ? 0.41 : 0.4) : height * 0.52;

  const titleMaxPx = isHero ? 94 : hasSubtitle ? 68 : 96;
  const titleSize = fitFontSize(ctx, String(title), titleMaxPx, 30, maxTextW, '900');

  ctx.save();
  ctx.font = `900 ${titleSize}px "Segoe UI", system-ui, -apple-system, sans-serif`;

  // Ombra profonda per stacco nitido
  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 5;

  const titleGrad = ctx.createLinearGradient(0, titleY - titleSize * 0.55, 0, titleY + titleSize * 0.55);
  titleGrad.addColorStop(0, '#fffbe6');
  titleGrad.addColorStop(0.45, '#ffe07d');
  titleGrad.addColorStop(1, '#e6a629');
  ctx.fillStyle = titleGrad;
  ctx.fillText(String(title), width / 2, titleY);

  // Leggero contorno dorato/bagliore sul titolo
  ctx.shadowColor = hexToRgba(accent, 0.65);
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = 'rgba(255, 245, 200, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.strokeText(String(title), width / 2, titleY);
  ctx.restore();

  if (hasSubtitle) {
    // Divisore orizzontale dorato con diamante centrale
    const divY = height * (isHero ? 0.62 : 0.61);
    const divHalf = Math.min(width * 0.34, 340);
    ctx.save();
    const lineGrad = ctx.createLinearGradient(width / 2 - divHalf, divY, width / 2 + divHalf, divY);
    lineGrad.addColorStop(0, 'rgba(255, 224, 130, 0)');
    lineGrad.addColorStop(0.25, hexToRgba(accent, 0.78));
    lineGrad.addColorStop(0.5, '#fff0b3');
    lineGrad.addColorStop(0.75, hexToRgba(accent, 0.78));
    lineGrad.addColorStop(1, 'rgba(255, 224, 130, 0)');
    ctx.strokeStyle = lineGrad;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(width / 2 - divHalf, divY);
    ctx.lineTo(width / 2 + divHalf, divY);
    ctx.stroke();
    drawDiamond(ctx, width / 2, divY, 6, '#ffe799');
    ctx.restore();

    const subText = String(subtitle);
    const subMaxPx = isHero ? 34 : 33;
    const subSize = fitFontSize(ctx, subText, subMaxPx, 18, maxTextW, '700');
    const subY = height * (isHero ? 0.78 : 0.77);

    ctx.save();
    ctx.font = `700 ${subSize}px "Segoe UI", system-ui, -apple-system, sans-serif`;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = isHero ? '#ff9db0' : '#f1ebff';
    ctx.fillText(subText, width / 2, subY);
    ctx.restore();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
