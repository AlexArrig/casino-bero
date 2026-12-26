import { formatRecordScore, getRecordGameMeta } from '../game/RecordsCatalog.js';

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

let sharedCloudSync = null;

export function bindRecordsCloudSync(cloudSync) {
  sharedCloudSync = cloudSync;
}

export function getRecordsCloudSync() {
  return sharedCloudSync;
}

/**
 * Renderizza una scheda "🏆 Record del Gruppo" dentro un qualsiasi modale di gioco
 * in un container DOM fornito (caricamento asincrono live da D1 + record locale).
 */
export async function mountGameRecordsCard(targetEl, gameId, gameState) {
  if (!targetEl) return;
  const meta = getRecordGameMeta(gameId);
  const myLocal = gameState?.personalRecords?.[gameId] || null;
  const myUsername = sharedCloudSync?.getUsername?.() || null;

  targetEl.innerHTML = `
    <div class="records-card">
      <div class="records-card-head">
        <strong>🏆 Record del Gruppo — ${meta.icon} ${escapeHtml(meta.name)}</strong>
        <small>${escapeHtml(meta.metric)}</small>
      </div>
      <div class="morning-subcard" style="text-align:center">Caricamento record online...</div>
    </div>
  `;

  const res = sharedCloudSync
    ? await sharedCloudSync.fetchGameRecords(gameId)
    : { ok: false, records: [] };

  const rows = [...(res.records || [])];

  // Se l'utente ha un record locale migliore o non è loggato, mostralo in classifica locale!
  if (myLocal && myLocal.score > 0) {
    const labelName = myUsername || 'Tu (Locale)';
    const existing = rows.find((r) => r.username.toLowerCase() === labelName.toLowerCase());
    if (!existing) {
      rows.push({
        username: labelName,
        score: myLocal.score,
        detail: myLocal.detail || '',
        localOnly: !myUsername,
      });
    } else if (myLocal.score > existing.score) {
      existing.score = myLocal.score;
      existing.detail = myLocal.detail || existing.detail;
    }
    rows.sort((a, b) => b.score - a.score);
  }

  const listHtml =
    rows.length === 0
      ? `<div class="morning-subcard" style="text-align:center">Nessun record registrato ancora per <strong>${escapeHtml(meta.name)}</strong>! Fai una bella vincita per inaugurare il podio 🏆</div>`
      : rows
          .slice(0, 10)
          .map((r, i) => {
            const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `#${i + 1}`;
            const isMe =
              (myUsername && r.username.toLowerCase() === myUsername.toLowerCase()) || r.localOnly;
            return `
              <div class="lb-row ${isMe ? 'lb-me' : ''}">
                <div class="lb-rank">${medal}</div>
                <div class="lb-info">
                  <div class="lb-name">${r.localOnly ? escapeHtml(r.username) : `@${escapeHtml(r.username)}`}</div>
                  ${r.detail ? `<div class="lb-meta">${escapeHtml(r.detail)}</div>` : ''}
                </div>
                <div class="lb-score">${formatRecordScore(gameId, r.score)}</div>
              </div>
            `;
          })
          .join('');

  targetEl.innerHTML = `
    <div class="records-card">
      <div class="records-card-head">
        <strong>🏆 Record del Gruppo — ${meta.icon} ${escapeHtml(meta.name)}</strong>
        <small>${escapeHtml(meta.metric)}</small>
      </div>
      ${
        myLocal && myLocal.score > 0
          ? `<div class="records-my-best">Il tuo miglior score: <strong>${formatRecordScore(gameId, myLocal.score)}</strong>${myLocal.detail ? ` (${escapeHtml(myLocal.detail)})` : ''}</div>`
          : ''
      }
      <div class="lb-list">${listHtml}</div>
      ${
        !myUsername
          ? `<div class="modal-sub" style="text-align:center">☁️ Accedi al Cloud dallo Smartphone per pubblicare i tuoi record nella Hall of Fame del gruppo!</div>`
          : ''
      }
    </div>
  `;
}
