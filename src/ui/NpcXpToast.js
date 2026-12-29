import { NPC_PROFILES } from '../game/ExpansionCatalog.js';

/**
 * v5.61.0: barra dell'esperienza degli NPC (Friggitora, Polpo, Marika).
 * Quando guadagni esperienza compare in basso a sinistra per qualche secondo: la barra si riempie
 * dal vecchio al nuovo valore, "+N XP" sale in alto e al passaggio di livello lampeggia d'oro.
 */
const SHOW_MS = 3200;

export function installNpcXpToast(gameState) {
  const host = document.createElement('div');
  host.className = 'npc-xp-host';
  document.body.appendChild(host);
  const cards = new Map(); // npcId → { el, timer, pending }

  const fill = (el, pct, animate = true) => {
    const bar = el.querySelector('.npc-xp-fill');
    if (!bar) return;
    bar.style.transition = animate ? 'width 0.9s cubic-bezier(.2,.8,.2,1)' : 'none';
    bar.style.width = `${Math.max(0, Math.min(100, pct))}%`;
  };

  const setText = (el, prog) => {
    el.querySelector('.npc-xp-lv').textContent = `Lv.${prog.level}${prog.level >= 5 ? ' · MAX' : ''}`;
    el.querySelector('.npc-xp-num').textContent = prog.level >= 5 ? 'MAX' : `${prog.intoLevel}/${prog.needed} XP`;
  };

  const floatGain = (el, amount) => {
    const f = document.createElement('div');
    f.className = 'npc-xp-gain';
    f.textContent = `+${amount} XP`;
    el.appendChild(f);
    setTimeout(() => f.remove(), 1400);
  };

  gameState.on('npcXp', ({ npcId, amount, before, after, levelUp, name, icon }) => {
    // v5.72.0: anche gli amici (nome e icona arrivano con l'evento)
    const npc = NPC_PROFILES.find((n) => n.id === npcId) || (name ? { id: npcId, name, icon: icon || '🤝' } : null);
    if (!npc) return;
    let card = cards.get(npcId);
    if (!card) {
      const el = document.createElement('div');
      el.className = 'npc-xp-card';
      el.innerHTML = `
        <div class="npc-xp-icon">${npc.icon}</div>
        <div class="npc-xp-main">
          <div class="npc-xp-top"><span class="npc-xp-name">${npc.name}</span><span class="npc-xp-lv"></span></div>
          <div class="npc-xp-bar"><div class="npc-xp-fill"></div></div>
          <div class="npc-xp-num"></div>
        </div>`;
      host.appendChild(el);
      card = { el, timer: null };
      cards.set(npcId, card);
      setText(el, before);
      fill(el, before.level >= 5 ? 100 : before.pct, false);
      requestAnimationFrame(() => el.classList.add('show'));
    }
    const { el } = card;
    clearTimeout(card.timer);
    floatGain(el, amount);
    if (levelUp) {
      // Riempie il livello vecchio, lampeggia d'oro, poi riparte dal nuovo.
      fill(el, 100);
      setTimeout(() => {
        el.classList.add('level-up');
        setText(el, after);
        fill(el, 0, false);
        requestAnimationFrame(() => fill(el, after.level >= 5 ? 100 : after.pct));
        setTimeout(() => el.classList.remove('level-up'), 1300);
      }, 950);
    } else {
      setText(el, after);
      fill(el, after.level >= 5 ? 100 : after.pct);
    }
    card.timer = setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => {
        el.remove();
        if (cards.get(npcId) === card) cards.delete(npcId);
      }, 350);
    }, SHOW_MS + (levelUp ? 1200 : 0));
  });
}
