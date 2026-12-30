// Leggenda del Patron (v5.32.0): scelta di Reliquie/Editto e collezione delle Reliquie.
import {
  EDICTS,
  LEGEND_MIN_ASCENSION,
  LEGENDARY_RELICS,
  MYTHIC_RELICS,
  relicUpgradeCost,
  RELIC_REROLL_COST,

  RELICS,
  describeEffects,
  describeEffectsTone,
  getEdictById,
  getRelicById,
  relicEffects,
} from '../game/LegendCatalog.js';
import { toRoman } from '../game/AscensionCatalog.js';

const effLines = (effects) =>
  describeEffectsTone(effects)
    .map((e) => `<span class="legend-eff ${e.good ? 'pos' : 'neg'}">${e.text}</span>`)
    .join('');

/** Scelta in sospeso + Editto in vigore (in cima alla scheda Capitoli). */
export function legendChoiceHtml(gs) {
  const info = gs.getLegendInfo();
  if (!info.unlocked) return '';
  const p = info.pending;
  let html = '';
  if (p && p.relicLeft > 0 && p.relicOptions?.length) {
    const cards = p.relicOptions
      .map((id) => {
        const r = getRelicById(id);
        const lv = gs.legend?.relics?.[id] || 0;
        const legendary = LEGENDARY_RELICS.some((x) => x.id === id);
        const nextEff = relicEffects(id, lv + 1);
        return `
          <button type="button" class="legend-card ${legendary ? 'legendary' : ''}" data-action="legend-relic" data-id="${id}">
            <span class="legend-card-icon">${r.icon}</span>
            <strong>${r.name}</strong>
            <small>${legendary ? '👑 Leggendaria' : lv ? `Livello ${lv} → ${lv + 1}` : 'Nuova · Livello 1'}</small>
            <span class="legend-effs">${effLines(nextEff)}</span>
          </button>`;
      })
      .join('');
    html += `
      <div class="legend-box">
        <div class="legend-title">🌌 ${p.legendary ? 'Reliquia LEGGENDARIA dei Dieci Atti' : 'Scegli una Reliquia'}${p.relicLeft > 1 ? ` <span class="shop-bonus">ancora ${p.relicLeft}${p.legendaryLeft > 1 ? ` · 👑 ${p.legendaryLeft}` : ''}</span>` : ''}</div>
        <div class="legend-sub">${p.retro ? `🎁 Recupero dei gradi già fatti: ${p.retro} Reliquie (1 per ogni Prestigio e Ascensione dal grado ${toRoman(LEGEND_MIN_ASCENSION)}, una Leggendaria per ogni grado completato). ` : ''}Le Reliquie restano per sempre, anche dopo l’Ascensione. Riprendere la stessa la fa salire di livello.</div>
        <div class="legend-cards">${cards}</div>
        ${p.relicLeft > 3 && !p.legendary ? `<button type="button" class="btn-secondary legend-reroll" data-action="legend-auto">🎲 Assegna a caso le ${p.relicLeft} Reliquie rimaste</button>` : ''}
        <button type="button" class="btn-secondary legend-reroll" data-action="legend-reroll" ${(gs.patronPoints || 0) < RELIC_REROLL_COST ? 'disabled' : ''}>🔄 Cambia le 3 Reliquie (${RELIC_REROLL_COST} 🪙 · ne hai ${gs.patronPoints || 0})</button>
      </div>`;
  }
  if (p && p.edictOptions?.length) {
    const cards = p.edictOptions
      .map((id) => {
        const e = getEdictById(id);
        return `
          <button type="button" class="legend-card edict" data-action="legend-edict" data-id="${id}">
            <span class="legend-card-icon">${e.icon}</span>
            <strong>${e.name}</strong>
            <span class="legend-effs">${effLines(e.effects)}</span>
          </button>`;
      })
      .join('');
    html += `
      <div class="legend-box">
        <div class="legend-title">📜 Scegli l’Editto di questo Atto</div>
        <div class="legend-sub">L’Editto cambia le regole fino al prossimo Prestigio: un vantaggio e uno svantaggio.</div>
        <div class="legend-cards">${cards}</div>
      </div>`;
  }
  if (info.edict) {
    html += `<div class="morning-subcard legend-edict-line">📜 <strong>Editto in vigore:</strong> ${info.edict.icon} ${info.edict.name} · ${describeEffects(info.edict.effects).join(' · ')}</div>`;
  }
  return html;
}

/** Collezione Reliquie + regole (scheda Ascensione). */
export function legendCollectionHtml(gs) {
  const info = gs.getLegendInfo();
  const asc = gs.ascensionLevel || 0;
  if (!info.unlocked) {
    return `
      <div class="shop-section-title" style="margin-top:10px">🌌 Leggenda del Patron</div>
      <div class="morning-subcard">🔒 Si apre all’Ascensione 🔱 ${toRoman(LEGEND_MIN_ASCENSION)}: a ogni Prestigio scegli 2 Reliquie permanenti e l’Editto dell’Atto, e al Prestigio 5 una Reliquia Leggendaria.</div>`;
  }
  const owned = info.relics;
  const total = gs.getLegendTotals?.() || {};
  const all = [...RELICS, ...LEGENDARY_RELICS, ...MYTHIC_RELICS];
  const rows = all
    .map((r) => {
      const lv = gs.legend?.relics?.[r.id] || 0;
      const mythic = MYTHIC_RELICS.includes(r);
      const legendary = LEGENDARY_RELICS.includes(r) || mythic;
      if (!lv) {
        if (mythic) return `<div class="legend-relic locked"><span class="legend-card-icon">✨</span><div><strong>Reliquia Mitica</strong><small>Arriva chiudendo il grado 🔱 ${toRoman(r.epoch)}</small></div></div>`;
        return `<div class="legend-relic locked"><span class="legend-card-icon">${legendary ? '❔' : r.icon}</span><div><strong>${legendary ? 'Reliquia Leggendaria' : r.name}</strong><small>${legendary ? 'Si sceglie arrivando al Prestigio 5' : 'Non ancora trovata'}</small></div></div>`;
      }
      const max = legendary ? 1 : gs.getRelicMaxLevel();
      const upCost = relicUpgradeCost(lv);
      const canUp = !legendary && lv < max;
      return `
        <div class="legend-relic ${legendary ? 'legendary' : ''}">
          <span class="legend-card-icon">${r.icon}</span>
          <div>
            <strong>${r.name}</strong> <span class="shop-bonus">${mythic ? '✨ Mitica' : legendary ? '👑' : `Lv.${lv}/${max}`}</span>
            <span class="legend-effs">${effLines(relicEffects(r.id, lv))}</span>
          </div>
          ${canUp ? `<button type="button" class="btn-secondary" data-action="legend-upgrade" data-id="${r.id}" ${(gs.patronPoints || 0) < upCost ? 'disabled' : ''}>⬆️ ${upCost} 🪙</button>` : ''}
        </div>`;
    })
    .join('');
  const totalTxt = describeEffects(total);
  return `
    <div class="shop-section-title" style="margin-top:10px">🌌 Leggenda del Patron — Reliquie ${owned.length}/${all.length}</div>
    <div class="morning-subcard">
      Dall’Ascensione 🔱 ${toRoman(LEGEND_MIN_ASCENSION)} ogni Prestigio ti fa scegliere <strong>2 Reliquie</strong> e <strong>l’Editto del nuovo Atto</strong>. Arrivando al <strong>Prestigio 5</strong> la scelta è tra Reliquie <strong>Leggendarie</strong>. Spendi i 🪙 per cambiare le Reliquie proposte o potenziarle.
      ${totalTxt.length ? `<br/>✨ <strong>Effetti attivi (Grado ${toRoman(asc)}):</strong> ${totalTxt.join(' · ')}` : ''}
    </div>
    <div class="legend-relics">${rows}</div>
    <div class="shop-section-title" style="margin-top:8px">📜 Gli Editti possibili</div>
    <div class="legend-relics">${EDICTS.map((e) => `<div class="legend-relic ${info.edict?.id === e.id ? 'legendary' : ''}"><span class="legend-card-icon">${e.icon}</span><div><strong>${e.name}</strong>${info.edict?.id === e.id ? ' <span class="shop-bonus">IN VIGORE</span>' : ''}<span class="legend-effs">${effLines(e.effects)}</span></div></div>`).join('')}</div>`;
}
