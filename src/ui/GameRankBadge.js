import { MASTER_PERKS, MASTER_RANK, rankPerkInfo } from '../game/GameBalance.js';

// Riquadro del rank di un gioco: rank attuale, rank massimo, moltiplicatore delle vincite
// e partite che mancano al prossimo rank (niente probabilità).

function playsWord(key, n) {
  if (key === 'poker') return n === 1 ? 'mano' : 'mani';
  if (key === 'plinko') return n === 1 ? 'lancio' : 'lanci';
  return n === 1 ? 'partita' : 'partite';
}

/** Righe "Missione" del gioco (capitolo in corso e Prove del Patron): niente Quest Log da aprire. */
export function gameQuestHtml(gameState, key) {
  const lines = gameState?.getGameQuestLines?.(key) || [];
  if (!lines.length) return '';
  return `<div class="game-quest-lines">${lines
    .map((l) => `<div class="game-quest-line">📜 <b>Missione</b> · ${l.label}${l.progress ? ` <strong>${l.progress}</strong>` : ''} <small>(${l.source})</small></div>`)
    .join('')}</div>`;
}

export function rankBadgeHtml(gameState, key, mode) {
  const info = gameState?.getGameRankInfo?.(key, mode);
  if (!info) return '';
  const span = info.nextXp != null ? info.nextXp - info.prevXp : 1;
  const pct = info.nextXp != null ? Math.min(100, Math.max(0, ((info.xp - info.prevXp) / span) * 100)) : 100;
  const effect =
    key === 'poker'
      ? 'avversari meno attenti'
      : key === 'darts'
        ? 'mirino più fermo'
        : `vincite ×${info.mult.toFixed(2)}`;
  const next =
    info.nextXp != null
      ? `prossimo tra ${info.playsToNext} ${playsWord(key, info.playsToNext)}${info.boosted ? ' ⚡' : ''}`
      : 'rank massimo (sali di Ascensione)';
  const perk = rankPerkInfo(key, info.rank);
  // Perk Maestro del Rank 10: obiettivo finché non lo raggiungi, poi attivo.
  const mp = MASTER_PERKS[key];
  const master = mp
    ? info.rank >= MASTER_RANK
      ? `<div class="master-perk on">🏅 Perk Maestro: <b>${mp.icon} ${mp.name}</b> · ${mp.desc}</div>`
      : `<div class="master-perk">🔒 Rank ${MASTER_RANK}: <b>${mp.icon} ${mp.name}</b> · ${mp.desc}</div>`
    : '';
  // Gran Maestro (v5.98.0): premi ai rank 15, 20, 25, 30 (dopo il Perk Maestro).
  const gmTier = gameState.getGrandMasterTier?.(key) || 0;
  const gmNext = gameState.getGrandMasterNext?.(key);
  const gm =
    info.rank >= MASTER_RANK && (gmTier || (gmNext && info.max >= gmNext.rank))
      ? `<div class="master-perk ${gmTier ? 'on' : ''}">${gmTier >= 4 ? '👑' : '🎖️'} Gran Maestro ${gmTier}/4${gmNext ? ` · 🔒 Rank ${gmNext.rank}: <b>${gmNext.text}</b>` : ' · tutti i premi presi'}</div>`
      : '';
  // Ruota Pazza di oggi su questo gioco: quante vincite potenziate restano.
  const cw = gameState.getCrazyWheelToday?.();
  const crazy =
    cw && cw.game === key && cw.winsLeft > 0
      ? `<div class="cw-badge">🎡 Crazy Time ×${cw.mult}: ancora ${cw.winsLeft} ${cw.winsLeft === 1 ? 'vincita potenziata' : 'vincite potenziate'} oggi</div>`
      : '';
  return `
    ${gameQuestHtml(gameState, key)}
    <div class="game-rank-badge" title="${info.boosted ? '⚡ Gioco in promozione: il rank sale più in fretta' : ''}">
      <div class="game-rank-row">
        <strong>🏅 Rank ${info.rank}/${info.max}</strong>
        <div class="game-rank-bar"><div style="width:${pct.toFixed(1)}%"></div></div>
        <span>${effect}</span>
      </div>
      <div class="game-rank-next">${next}${perk ? ` · <b>🎁 ${perk.now}</b>${perk.next && info.rank < info.max ? ` <span>(${perk.next})</span>` : ''}` : ''}</div>
      ${master}
      ${gm}
      ${crazy}
    </div>
  `;
}

/** Versione su una riga, per le schede compatte (Versilia). */
export function rankInlineHtml(gameState, key) {
  const info = gameState?.getGameRankInfo?.(key);
  if (!info) return '';
  return `<br/><small>🏅 Rank ${info.rank}/${info.max} · vincite ×${info.mult.toFixed(2)}</small>`;
}
