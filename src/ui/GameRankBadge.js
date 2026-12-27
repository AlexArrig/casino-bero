import { rankPerkInfo } from '../game/GameBalance.js';

// Riquadro del rank di un gioco: rank attuale, rank massimo, moltiplicatore delle vincite
// e partite che mancano al prossimo rank (niente probabilità).

function playsWord(key, n) {
  if (key === 'poker') return n === 1 ? 'mano' : 'mani';
  if (key === 'plinko') return n === 1 ? 'lancio' : 'lanci';
  return n === 1 ? 'partita' : 'partite';
}

export function rankBadgeHtml(gameState, key, mode) {
  const info = gameState?.getGameRankInfo?.(key, mode);
  if (!info) return '';
  const span = info.nextXp != null ? info.nextXp - info.prevXp : 1;
  const pct = info.nextXp != null ? Math.min(100, Math.max(0, ((info.xp - info.prevXp) / span) * 100)) : 100;
  const effect =
    key === 'poker'
      ? 'più sali, più gli avversari vedono alla leggera'
      : `vincite ×${info.mult.toFixed(2)}`;
  const next =
    info.nextXp != null
      ? `prossimo rank tra ${info.playsToNext} ${playsWord(key, info.playsToNext)}${info.boosted ? ' ⚡' : ''}`
      : 'rank massimo: sali di Ascensione per andare oltre';
  const perk = rankPerkInfo(key, info.rank);
  const perkHtml = perk
    ? `<div class="game-rank-perk">🎁 ${perk.now}${perk.next && info.rank < info.max ? ` <span>· ${perk.next}</span>` : ''}</div>`
    : '';
  return `
    <div class="game-rank-badge" title="${info.boosted ? '⚡ Gioco in promozione: il rank sale più in fretta' : ''}">
      <div class="game-rank-row">
        <strong>🏅 Rank ${info.rank}/${info.max}</strong>
        <span>${effect}</span>
      </div>
      <div class="game-rank-bar"><div style="width:${pct.toFixed(1)}%"></div></div>
      <div class="game-rank-next">${next}</div>
      ${perkHtml}
    </div>
  `;
}

/** Versione su una riga, per le schede compatte (Versilia). */
export function rankInlineHtml(gameState, key) {
  const info = gameState?.getGameRankInfo?.(key);
  if (!info) return '';
  return `<br/><small>🏅 Rank ${info.rank}/${info.max} · vincite ×${info.mult.toFixed(2)}</small>`;
}
