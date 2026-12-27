// Evidenzia con bordo giallo e ⭐ i pulsanti che fanno avanzare il capitolo in corso (v5.19.0).
// Legge gameState.getQuestTargets() e confronta con data-app, data-folder-apps, data-action e data-tab.

function tokensOf(el) {
  const out = [];
  if (el.dataset.app) out.push(`app:${el.dataset.app}`);
  if (el.dataset.folderApps) for (const a of el.dataset.folderApps.split(' ')) out.push(`app:${a}`);
  if (el.dataset.action) out.push(`act:${el.dataset.action}`);
  if (el.dataset.tab) out.push(`tab:${el.dataset.tab}`);
  return out;
}

/** Applica gli evidenziatori dentro root e li tiene aggiornati quando le schermate cambiano. */
export function installQuestHighlighter(root, gameState) {
  if (!root || !gameState?.getQuestTargets) return () => {};
  let pending = false;
  const apply = () => {
    pending = false;
    const targets = gameState.getQuestTargets();
    root.querySelectorAll('[data-app], [data-folder-apps], [data-action], [data-tab], [data-quest-on]').forEach((el) => {
      const on = el.dataset.questOn === '1' || (targets.size > 0 && tokensOf(el).some((t) => targets.has(t)));
      if (el.classList.contains('quest-hint') !== on) el.classList.toggle('quest-hint', on);
    });
  };
  const schedule = () => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(apply);
  };
  new MutationObserver(schedule).observe(root, { childList: true, subtree: true });
  gameState.on?.('stateChange', schedule);
  schedule();
  return schedule;
}
