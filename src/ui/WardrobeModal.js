import { AVATAR_ITEMS, AVATAR_SLOTS, getAvatarItem } from '../game/AvatarCatalog.js';
import { toRoman } from '../game/AscensionCatalog.js';
import { epochColorFor } from '../game/EpochCatalog.js';
import { WARDROBE_ITEM } from '../game/ShopCatalog.js';
import { formatNum } from '../game/utils/MoneyFormat.js';

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const HAIR_HEX = {
  auto: '#4b2f21',
  dark: '#16161d',
  brown: '#4b2f21',
  blonde: '#d4a338',
  silver: '#cbd5e1',
  neon: '#22d3ee',
  super_gold: '#fde047',
};

export class WardrobeModal {
  /**
   * @param {HTMLElement} container
   * @param {import('../game/GameState.js').GameState} gameState
   * @param {import('../core/CloudSync.js').CloudSync} cloudSync
   * @param {{ onClose: () => void }} callbacks
   */
  constructor(container, gameState, cloudSync, callbacks) {
    this.container = container;
    this.gameState = gameState;
    this.cloudSync = cloudSync;
    this.callbacks = callbacks;

    this.root = null;
    this.isOpen = false;
    this.activeTab = 'shirt';
    this._animRaf = null;
  }

  init() {
    this.root = document.createElement('div');
    this.root.className = 'modal-backdrop hidden';
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.close();
    });
    this.container.appendChild(this.root);
  }

  open(tab = 'shirt') {
    this.activeTab = AVATAR_ITEMS[tab] ? tab : 'shirt';
    this.isOpen = true;
    this.root.classList.remove('hidden');
    this.render(false);
    this._startPreviewLoop();
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this._stopPreviewLoop();
    this.root.classList.add('hidden');
    this.callbacks.onClose?.();
  }

  _startPreviewLoop() {
    this._stopPreviewLoop();
    const tick = (ts) => {
      if (!this.isOpen) return;
      this._drawPreview(ts * 0.001);
      this._animRaf = requestAnimationFrame(tick);
    };
    this._animRaf = requestAnimationFrame(tick);
  }

  _stopPreviewLoop() {
    if (this._animRaf) {
      cancelAnimationFrame(this._animRaf);
      this._animRaf = null;
    }
  }

  _drawPreview(t) {
    const canvas = this.root?.querySelector('[data-ref="avatarPreview"]');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    // v5.70.0: disegno in coordinate fisse 220×196, risoluzione vera presa dalla misura a schermo (avatar grande stile loadout)
    const w = 220;
    const h = 196;
    const shown = canvas.getBoundingClientRect().width || w;
    const scale = Math.max(1, Math.min(6, Math.round(((shown * (window.devicePixelRatio || 1)) / w) * 4) / 4));
    if (canvas.width !== Math.round(w * scale)) {
      canvas.width = Math.round(w * scale);
      canvas.height = Math.round(h * scale);
    }
    const zoom = 1.14; // personaggio più grande nel riquadro (anello ai piedi dentro)
    ctx.setTransform(scale * zoom, 0, 0, scale * zoom, -(zoom - 1) * 110 * scale, -(zoom - 1) * 118 * scale);
    const gs = this.gameState;
    const av = gs.getPublicAvatarPayload();
    const cx = w / 2;

    // Sfondo studio casinò
    const bg = ctx.createRadialGradient(cx, h * 0.45, 14, cx, h * 0.5, w * 0.62);
    bg.addColorStop(0, '#2a1842');
    bg.addColorStop(1, '#0e0918');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Aura ai piedi
    const effAura = av.a !== 'none' ? av.a : (gs.ascensionLevel || 0) >= 1 ? 'patron_aura' : 'none';
    const footY = 176;
    if (effAura !== 'none') {
      ctx.save();
      if (effAura === 'flow_fire') {
        ctx.strokeStyle = '#ff6b1a';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.ellipse(cx, footY, 44 + Math.sin(t * 5) * 3, 12, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (effAura === 'neon_rgb') {
        ctx.strokeStyle = `hsl(${(t * 90) % 360}, 92%, 60%)`;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.ellipse(cx, footY, 46, 13, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (effAura === 'gold_coins') {
        for (let i = 0; i < 6; i += 1) {
          const a = t * 2 + (i / 6) * Math.PI * 2;
          const ox = cx + Math.cos(a) * 46;
          const oy = footY - 2 + Math.sin(a) * 11;
          ctx.fillStyle = '#ffd54f';
          ctx.beginPath();
          ctx.arc(ox, oy, 5.5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (effAura === 'triplete_aura') {
        ctx.strokeStyle = '#22c55e';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(cx, footY, 46, 12, 0, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 3; i += 1) {
          const a = t * 2.2 + (i / 3) * Math.PI * 2;
          ctx.fillStyle = '#ffd54f';
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a) * 46, footY - 4 + Math.sin(a) * 11, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (effAura === 'mercoldi_aura') {
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(cx, footY, 47, 12, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#ffd54f';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(cx, footY, 34, 8, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (effAura === 'master_chef_aura') {
        ctx.strokeStyle = `hsl(${(t * 110) % 360}, 95%, 62%)`;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.ellipse(cx, footY, 48, 13, 0, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = 0; i < 6; i += 1) {
          const a = t * 2.6 + (i / 6) * Math.PI * 2;
          ctx.fillStyle = '#fde047';
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a) * 48, footY - 5 + Math.sin(a) * 12, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (effAura === 'onda_aura' || effAura === 'polpo_ink_aura' || effAura === 'corona_aura' || effAura === 'serra_aura') {
        const col = { onda_aura: '#22d3ee', polpo_ink_aura: '#a855f7', corona_aura: '#facc15', serra_aura: '#4ade80' }[effAura];
        ctx.strokeStyle = col;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(cx, footY, 47, 12 + (effAura === 'onda_aura' ? Math.sin(t * 3) * 2 : 0), 0, 0, Math.PI * 2);
        ctx.stroke();
        const n = effAura === 'polpo_ink_aura' ? 8 : 5;
        for (let i = 0; i < n; i += 1) {
          const a = t * 2 + (i / n) * Math.PI * 2;
          ctx.fillStyle = effAura === 'corona_aura' ? '#ffd54f' : '#ffffff';
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a) * 47, footY - 3 + Math.sin(a) * 11, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (effAura === 'patron_aura') {
        ctx.strokeStyle = '#' + epochColorFor(gs.ascensionLevel || 0).toString(16).padStart(6, '0');
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(cx, footY, 48, 13, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#ffd54f';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(cx, footY, 34, 9, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    } else {
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.beginPath();
      ctx.ellipse(cx, footY, 36, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const bob = Math.sin(t * 2.5) * 2.2;

    // Gambe & scarpe
    ctx.fillStyle = '#1f2538';
    ctx.fillRect(cx - 19, 132 + bob, 14, 38);
    ctx.fillRect(cx + 5, 132 + bob, 14, 38);
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(cx - 21, 166 + bob, 18, 9);
    ctx.fillRect(cx + 3, 166 + bob, 18, 9);

    // Torso & maniche
    const shirtItem = getAvatarItem('shirt', av.s);
    const shirtBase = shirtItem?.color || '#3b82f6';
    const torsoX = cx - 24;
    const torsoY = 82 + bob;
    const torsoW = 48;
    const torsoH = 52;

    ctx.fillStyle = av.s === 'gaming_rgb' ? '#1b1938' : shirtBase;
    ctx.fillRect(torsoX - 12, torsoY + 2, 11, 38);
    ctx.fillRect(torsoX + torsoW + 1, torsoY + 2, 11, 38);
    ctx.fillStyle = '#f4c29f';
    ctx.fillRect(torsoX - 11, torsoY + 39, 9, 9);
    ctx.fillRect(torsoX + torsoW + 2, torsoY + 39, 9, 9);

    if (av.s === 'juve10') {
      for (let i = 0; i < 6; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? '#f8fafc' : '#11131a';
        ctx.fillRect(torsoX + i * 8, torsoY, 8, torsoH);
      }
      ctx.fillStyle = '#ffd54f';
      ctx.font = 'bold 12px sans-serif';
      ctx.fillText('★', cx + 10, torsoY + 18);
    } else if (av.s === 'ibiza') {
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(torsoX, torsoY, torsoW, torsoH);
      const cols = ['#22d3ee', '#fde047', '#4ade80'];
      for (let i = 0; i < 7; i += 1) {
        ctx.fillStyle = cols[i % cols.length];
        ctx.beginPath();
        ctx.arc(torsoX + 8 + ((i * 15) % 34), torsoY + 10 + ((i * 17) % 34), 4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (av.s === 'giaguaro_suit') {
      ctx.fillStyle = '#d97706';
      ctx.fillRect(torsoX, torsoY, torsoW, torsoH);
      for (let i = 0; i < 9; i += 1) {
        ctx.fillStyle = '#18181b';
        ctx.beginPath();
        ctx.arc(torsoX + 7 + ((i * 13) % 34), torsoY + 8 + ((i * 17) % 36), 4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (av.s === 'chef_coat') {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(torsoX, torsoY, torsoW, torsoH);
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(torsoX + 10, torsoY, 28, 7);
      ctx.fillStyle = '#ffd54f';
      for (const yOff of [14, 26, 38]) {
        ctx.fillRect(cx - 8, torsoY + yOff, 4, 4);
        ctx.fillRect(cx + 4, torsoY + yOff, 4, 4);
      }
    } else if (av.s === 'spettri_armor') {
      ctx.fillStyle = '#3b0764';
      ctx.fillRect(torsoX, torsoY, torsoW, torsoH);
      ctx.fillStyle = '#c084fc';
      ctx.fillRect(torsoX - 4, torsoY, 15, 9);
      ctx.fillRect(torsoX + torsoW - 11, torsoY, 15, 9);
      ctx.beginPath();
      ctx.arc(cx, torsoY + 22, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (av.s === 'prestige3_tux') {
      ctx.fillStyle = '#7f1d1d';
      ctx.fillRect(torsoX, torsoY, torsoW, torsoH);
      ctx.fillStyle = '#ffd54f';
      ctx.fillRect(torsoX + 4, torsoY + 8, 8, 36);
      ctx.beginPath();
      ctx.arc(cx + 12, torsoY + 16, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = av.s === 'gaming_rgb' ? '#1b1938' : shirtBase;
      ctx.fillRect(torsoX, torsoY, torsoW, torsoH);
      if (av.s === 'serra') {
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(torsoX, torsoY + 14, torsoW, 6);
        ctx.fillRect(torsoX, torsoY + 34, torsoW, 6);
      } else if (av.s === 'gaming_rgb') {
        ctx.fillStyle = `hsl(${(t * 95) % 360}, 92%, 60%)`;
        ctx.fillRect(torsoX, torsoY + 12, torsoW, 4);
        ctx.fillRect(cx - 2, torsoY + 2, 4, torsoH - 4);
      } else if (av.s === 'vip_gold') {
        ctx.fillStyle = '#ffd54f';
        ctx.fillRect(cx - 7, torsoY + 6, 14, 6);
        ctx.fillRect(cx - 12, torsoY + 14, 5, 30);
        ctx.fillRect(cx + 7, torsoY + 14, 5, 30);
      } else if (av.s === 'juve_scarf') {
        // v5.60.0: sciarpa a strisce bianconere sul cappotto nero
        for (let i = 0; i < 6; i += 1) {
          ctx.fillStyle = i % 2 === 0 ? '#f8fafc' : '#0a0a0a';
          ctx.fillRect(torsoX + i * 8, torsoY, 8, 8);
          ctx.fillRect(cx + 4, torsoY + 8 + i * 5, 9, 5);
        }
      } else if (av.s === 'camo_suit') {
        const spots = ['#2f3a22', '#6b7a45', '#3b2f1e'];
        [[4, 6, 14, 8], [26, 4, 12, 9], [12, 22, 16, 8], [30, 28, 13, 9], [4, 38, 12, 8], [20, 42, 14, 7]].forEach(([x, y, sw, sh], i) => {
          ctx.fillStyle = spots[i % 3];
          ctx.fillRect(torsoX + x, torsoY + y, sw, sh);
        });
      } else if (av.s === 'patron_diamond') {
        ctx.fillStyle = '#ffe066';
        ctx.fillRect(torsoX - 3, torsoY, 14, 7);
        ctx.fillRect(torsoX + torsoW - 11, torsoY, 14, 7);
        ctx.beginPath();
        ctx.arc(cx, torsoY + 22, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Testa + Capelli (o Pelato lucido!) + Occhi
    const headX = cx - 17;
    const headY = 44 + bob;
    ctx.fillStyle = '#f4c29f';
    ctx.fillRect(headX, headY, 34, 34);
    if (av.hr === 'bald') {
      // Riflesso testa lucida pelata!
      ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
      ctx.beginPath();
      ctx.ellipse(cx - 6, headY + 6, 7, 3, -0.3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = HAIR_HEX[av.hr] || '#4b2f21';
      ctx.fillRect(headX - 2, headY - 4, 38, 12);
    }
    ctx.fillStyle = '#11131a';
    ctx.fillRect(cx - 9, headY + 14, 5, 5);
    ctx.fillRect(cx + 4, headY + 14, 5, 5);

    // Occhiali
    if (av.g === 'shades' || av.g === 'gold_shades') {
      ctx.fillStyle = av.g === 'gold_shades' ? '#ffd54f' : '#0f172a';
      ctx.fillRect(cx - 16, headY + 12, 32, 3);
      ctx.fillStyle = '#090b10';
      ctx.fillRect(cx - 14, headY + 13, 11, 8);
      ctx.fillRect(cx + 3, headY + 13, 11, 8);
    } else if (av.g === 'jeep_aviator') {
      ctx.fillStyle = '#b45309';
      ctx.fillRect(cx - 16, headY + 12, 32, 2.5);
      ctx.fillStyle = '#d97706';
      ctx.beginPath();
      ctx.arc(cx - 8, headY + 17, 6, 0, Math.PI * 2);
      ctx.arc(cx + 8, headY + 17, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (av.g === 'maffucci_monocle') {
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx + 8, headY + 16, 6.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillRect(cx + 14, headY + 18, 2, 16);
    } else if (av.g === 'asc2_cyber') {
      ctx.fillStyle = 'rgba(244, 114, 182, 0.9)';
      ctx.fillRect(cx - 18, headY + 11, 36, 7);
      ctx.fillStyle = '#38e8ff';
      ctx.fillRect(cx - 19, headY + 18, 38, 3);
    } else if (av.g === 'cyber_visor') {
      ctx.fillStyle = 'rgba(56, 232, 255, 0.9)';
      ctx.fillRect(cx - 17, headY + 12, 34, 9);
    }

    // Cappello
    const effHat =
      av.h !== 'none'
        ? av.h
        : (gs.ascensionLevel || 0) >= 1
          ? 'patron_halo'
          : (gs.prestigeStars || 0) >= 3
            ? 'royal_crown'
            : 'none';

    if (effHat === 'cap_versilia') {
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(headX - 2, headY - 10, 38, 14);
      ctx.fillRect(headX + 6, headY + 1, 34, 5);
    } else if (effHat === 'helmet_serra') {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(cx, headY + 3, 21, Math.PI, 0);
      ctx.fill();
      ctx.fillRect(headX - 6, headY + 1, 46, 5);
    } else if (effHat === 'headset_rgb') {
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, headY + 12, 21, Math.PI, 0);
      ctx.stroke();
      const led = `hsl(${(t * 95) % 360}, 92%, 60%)`;
      ctx.fillStyle = led;
      ctx.fillRect(headX - 7, headY + 8, 7, 16);
      ctx.fillRect(headX + 34, headY + 8, 7, 16);
    } else if (effHat === 'chef_hat') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(headX + 1, headY - 14, 32, 16);
      ctx.beginPath();
      ctx.arc(cx, headY - 18, 18, 0, Math.PI * 2);
      ctx.fill();
    } else if (effHat === 'royal_crown') {
      ctx.fillStyle = '#ffd54f';
      ctx.beginPath();
      ctx.moveTo(cx - 14, headY - 2);
      ctx.lineTo(cx - 14, headY - 18);
      ctx.lineTo(cx - 5, headY - 10);
      ctx.lineTo(cx, headY - 21);
      ctx.lineTo(cx + 5, headY - 10);
      ctx.lineTo(cx + 14, headY - 18);
      ctx.lineTo(cx + 14, headY - 2);
      ctx.closePath();
      ctx.fill();
    } else if (effHat === 'bucket_versilia') {
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(headX - 1, headY - 12, 36, 14);
      ctx.fillStyle = '#0284c7';
      ctx.fillRect(headX - 1, headY - 3, 36, 4);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(headX - 8, headY + 1, 50, 5);
    } else if (effHat === 'night_owl_hood') {
      ctx.fillStyle = '#312e81';
      ctx.fillRect(headX - 3, headY - 12, 40, 18);
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(cx - 7, headY - 3, 3.5, 0, Math.PI * 2);
      ctx.arc(cx + 7, headY - 3, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (effHat === 'racing_helmet') {
      // v5.60.0: casco rosso con fascia gialla e visiera scura
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(headX - 4, headY - 8, 42, 30);
      ctx.fillRect(headX - 4, headY + 22, 8, 12);
      ctx.fillRect(headX + 30, headY + 22, 8, 12);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(cx - 4, headY - 8, 8, 30);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(headX + 2, headY + 10, 30, 9);
    } else if (effHat === 'ssl_tiara') {
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(cx - 18, headY - 11, 36, 6);
      ctx.fillStyle = '#e879f9';
      ctx.beginPath();
      ctx.arc(cx, headY - 10, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (effHat === 'patron_halo') {
      ctx.strokeStyle = '#38e8ff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(cx, headY - 14 + Math.sin(t * 3) * 2, 20, 6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Pet sulla spalla
    if (av.p !== 'none') {
      const px = cx + 56;
      const py = 62 + Math.sin(t * 3.2) * 7;
      if (av.p === 'mini_polpo' || av.p === 'golden_polpo') {
        ctx.fillStyle = av.p === 'golden_polpo' ? '#ffd54f' : '#9333ea';
        ctx.beginPath();
        ctx.arc(px, py, 12, 0, Math.PI * 2);
        ctx.fill();
        for (let i = -2; i <= 2; i += 1) {
          ctx.fillRect(px + i * 4 - 1.5, py + 9, 3, 9);
        }
        ctx.fillStyle = av.p === 'golden_polpo' ? '#38bdf8' : '#ffe066';
        ctx.fillRect(px - 5, py - 2, 3, 3);
        ctx.fillRect(px + 2, py - 2, 3, 3);
      } else if (av.p === 'mini_pan') {
        ctx.fillStyle = '#ffd54f';
        ctx.beginPath();
        ctx.arc(px, py, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(px + 9, py - 2, 13, 4);
        ctx.fillStyle = '#ff6b1a';
        ctx.beginPath();
        ctx.arc(px, py, 7, 0, Math.PI * 2);
        ctx.fill();
      } else if (av.p === 'mini_jeep') {
        ctx.fillStyle = '#c5b6a3';
        ctx.fillRect(px - 14, py - 5, 28, 12);
        ctx.fillStyle = '#161820';
        ctx.fillRect(px - 9, py - 12, 18, 8);
        ctx.fillRect(px - 12, py + 6, 7, 5);
        ctx.fillRect(px + 5, py + 6, 7, 5);
      } else if (av.p === 'patron_crystal') {
        ctx.fillStyle = '#38e8ff';
        ctx.beginPath();
        ctx.moveTo(px, py - 14);
        ctx.lineTo(px + 9, py);
        ctx.lineTo(px, py + 14);
        ctx.lineTo(px - 9, py);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ffd54f';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(px, py, 14, 5, 0.3, 0, Math.PI * 2);
        ctx.stroke();
      } else if (av.p === 'mini_ball') {
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(px, py, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#11131a';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    }
  }

  render(preserveScroll = false) {
    if (!this.isOpen || !this.root) return;

    const prevBody = preserveScroll ? this.root.querySelector('.wardrobe-list') : null;
    const savedScrollTop = prevBody ? prevBody.scrollTop : 0;

    const gs = this.gameState;
    const eq = gs.avatarEquipped || {};
    const username = this.cloudSync?.getUsername() || 'Ospite';

    if (!gs.hasWardrobe) {
      const wPrice = gs.getTechPrice(WARDROBE_ITEM.price);
      const canBuy = gs.money >= wPrice;
      this.root.innerHTML = `
        <div class="modal-sheet">
          <div class="modal-header">
            <div>
              <div class="modal-kicker">Camera del Berò · Stile Avatar 3D</div>
              <h2 class="modal-title">🔒 Armadio non ancora acquistato</h2>
              <div class="modal-sub">Saldo: <strong>${formatNum(gs.money)} €</strong></div>
            </div>
            <button type="button" class="modal-close" data-action="close" aria-label="Chiudi">✕</button>
          </div>
          <div class="modal-body">
            <div class="morning-subcard">
              ${WARDROBE_ITEM.icon} <strong>${WARDROBE_ITEM.name}</strong><br/>
              ${WARDROBE_ITEM.description}
            </div>
            <div class="result-actions">
              <button type="button" class="btn-primary" data-action="buy-wardrobe-here" ${canBuy ? '' : 'disabled'}>
                👔 Compra Armadio (${formatNum(wPrice)} €)
              </button>
              <button type="button" class="btn-secondary" data-action="close">Chiudi</button>
            </div>
          </div>
        </div>
      `;
      this.root.querySelectorAll('[data-action="close"]').forEach((b) =>
        b.addEventListener('click', () => this.close())
      );
      this.root.querySelector('[data-action="buy-wardrobe-here"]')?.addEventListener('click', () => {
        const res = this.gameState.buyWardrobe();
        if (!res.ok && res.message) this.gameState.notify(res.message, 'error');
        this.render(false);
      });
      return;
    }

    const items = AVATAR_ITEMS[this.activeTab] || [];
    const colStats = gs.getAvatarCollectionStats();

    const tabsHtml = AVATAR_SLOTS.map(
      (slot) => `
        <button type="button" class="stake-btn ${this.activeTab === slot.id ? 'active' : ''}" data-tab="${slot.id}">
          ${slot.icon} ${slot.label}
        </button>
      `
    ).join('');

    const itemsHtml = items
      .map((item) => {
        const isEquipped = eq[this.activeTab] === item.id;
        const lockReason = gs.getAvatarItemLockReason(item);
        const unlocked = gs.isAvatarItemUnlocked(this.activeTab, item);
        const price = gs.getAvatarPrice(item.price || 0);
        const isRewardItem = Boolean(
          item.reqAchievement || item.reqChapter || item.minPrestige || item.minAscension
        );
        const canAfford = gs.money >= price;

        let badge = '';
        let btnHtml = '';

        if (isEquipped) {
          badge = '<span class="shop-owned">INDOSSATO ✓</span>';
          btnHtml = `<button type="button" class="shop-buy-btn" disabled>Attivo ✓</button>`;
        } else if (lockReason) {
          badge = `<span class="shop-bonus">🔒 PREMIO</span>`;
          btnHtml = `<button type="button" class="shop-buy-btn" disabled>Bloccato</button>`;
        } else if (unlocked) {
          badge = isRewardItem
            ? '<span class="shop-owned">PREMIO SBLOCCATO ✓</span>'
            : item.price > 0
              ? '<span class="shop-owned">POSSEDUTO</span>'
              : '<span class="shop-bonus">BASE</span>';
          btnHtml = `<button type="button" class="shop-buy-btn play" data-equip="${item.id}">Indossa</button>`;
        } else {
          btnHtml = `<button type="button" class="shop-buy-btn trophy" data-equip="${item.id}" ${canAfford ? '' : 'disabled'}>${formatNum(price)} €</button>`;
        }

        const unlockLine = lockReason
          ? `<div class="shop-item-desc" style="color:#fde047;margin-top:3px">🔒 ${escapeHtml(lockReason)}</div>`
          : '';

        return `
          <div class="shop-item ${isEquipped ? 'unlocked' : ''}">
            <div class="shop-item-left">
              <span class="shop-icon">${item.icon}</span>
              <div>
                <div class="shop-item-title">${escapeHtml(item.name)} ${badge}</div>
                <div class="shop-item-desc">${escapeHtml(item.desc)}</div>
                ${unlockLine}
              </div>
            </div>
            ${btnHtml}
          </div>
        `;
      })
      .join('');

    this.root.innerHTML = `
      <div class="modal-sheet wardrobe-sheet">
        <div class="modal-header">
          <div>
            <div class="modal-kicker">Stanza Condivisa · Personalizzazione 3D Live</div>
            <h2 class="modal-title">👔 Armadio & Stile del Berò</h2>
            <div class="modal-sub">
              Saldo: <strong>${formatNum(gs.money)} €</strong> · Sbloccati: <strong>${colStats.unlocked}/${colStats.total}</strong> · Si conservano tra Prestigio e Ascensione!
            </div>
          </div>
          <button type="button" class="modal-close" data-action="close" aria-label="Chiudi">✕</button>
        </div>

        <div class="modal-body">
          <div class="wardrobe-preview-card loadout">
            <canvas width="220" height="196" class="wardrobe-canvas" data-ref="avatarPreview"></canvas>
            <div class="wardrobe-preview-info">
              <div class="wardrobe-preview-name">${escapeHtml(username)}</div>
              <div class="wardrobe-preview-meta">
                ${gs.ascensionLevel > 0 ? `🔱 ${toRoman(gs.ascensionLevel)} · ` : ''}${gs.prestigeStars > 0 ? `⭐ Prestigio ${gs.prestigeStars}` : `Giorno ${gs.dayNumber}`}
              </div>
              <div class="wardrobe-preview-note">
                Ogni modifica è visibile in <strong>tempo reale</strong> a tutti gli amici nella Stanza Condivisa!
              </div>
            </div>
          </div>

          <div class="wardrobe-side">
            <div class="wardrobe-tabs wardrobe-tabs-grid">${tabsHtml}</div>
            <div class="shop-list wardrobe-list">${itemsHtml}</div>
          </div>

          <div class="result-actions">
            <button type="button" class="btn-primary" data-action="close">Fatto</button>
          </div>
        </div>
      </div>
    `;

    this._drawPreview(performance.now() * 0.001);

    const newBody = this.root.querySelector('.wardrobe-list');
    if (preserveScroll && newBody) {
      newBody.scrollTop = savedScrollTop;
    }

    this.root.querySelectorAll('[data-action="close"]').forEach((b) =>
      b.addEventListener('click', () => this.close())
    );
    this.root.querySelectorAll('[data-tab]').forEach((b) =>
      b.addEventListener('click', () => {
        this.activeTab = b.dataset.tab;
        this.render(false);
      })
    );
    this.root.querySelectorAll('[data-equip]').forEach((b) =>
      b.addEventListener('click', () => {
        const res = this.gameState.buyOrEquipAvatarItem(this.activeTab, b.dataset.equip);
        if (!res.ok && res.message) {
          this.gameState.notify(res.message, 'error');
        }
        this.render(true);
      })
    );
  }

  dispose() {
    this._stopPreviewLoop();
    if (this.root && this.root.parentElement) {
      this.root.parentElement.removeChild(this.root);
    }
    this.root = null;
  }
}
