import { formatNum } from '../game/utils/MoneyFormat.js';

/**
 * Saldo sempre in vista nei giochi (v5.45.2).
 *
 * Un riquadro "💶 Saldo" compare da solo nell'intestazione di ogni scheda di gioco:
 * - le schede dei minigiochi (classe `game-sheet`, messa da fitGameSheet);
 * - le altre schermate da gioco che hanno `data-balance` sulla `.modal-sheet`
 *   (Menù dei piatti, Sala VIP, Gratta IP, Juve, Ruota Pazza, Grattino).
 * Si aggiorna in diretta a ogni cambio di saldo; quando sale o scende lampeggia verde o rosso.
 */

const SHEET_SELECTOR = '.modal-sheet.game-sheet, .modal-sheet[data-balance]';
let getMoney = () => 0;
let lastShown = null;
let heldMoney = null;

function displayedMoney() {
  return heldMoney !== null ? heldMoney : getMoney();
}

/** Congela il saldo mostrato durante animazioni (es. rulli della Slot) per non spoilerare il risultato. */
export function setBalanceDisplayHold(amount) {
  heldMoney = Number.isFinite(Number(amount)) ? Math.max(0, Math.round(Number(amount))) : null;
  anim = null;
  const val = displayedMoney();
  lastShown = val;
  setValues(`${formatNum(val)} €`);
}

export function releaseBalanceDisplayHold() {
  if (heldMoney === null) return;
  heldMoney = null;
  refreshBalanceChips();
}

function chipHtml(money) {
  return `<span class="gb-label">💶 Saldo</span><span class="gb-value">${formatNum(money)} €</span>`;
}

function attach(sheet) {
  if (sheet.querySelector(':scope .game-balance-chip')) return;
  const header = sheet.querySelector('.modal-header');
  if (!header) return;
  const chip = document.createElement('div');
  chip.className = 'game-balance-chip';
  chip.title = 'Saldo attuale';
  chip.innerHTML = chipHtml(displayedMoney());
  const actions = header.querySelector('.modal-header-actions');
  if (actions) {
    actions.prepend(chip);
    return;
  }
  // Intestazioni senza contenitore per i pulsanti: ne crea uno intorno alla ✕.
  const close = header.querySelector(':scope > .modal-close');
  const box = document.createElement('div');
  box.className = 'modal-header-actions';
  box.appendChild(chip);
  if (close) {
    header.insertBefore(box, close);
    box.appendChild(close);
  } else {
    header.appendChild(box);
  }
}

function scan(root) {
  root.querySelectorAll(SHEET_SELECTOR).forEach(attach);
}

// v5.63.0: quando il saldo sale, la cifra conta in su invece di saltare.
let anim = null; // { from, to, start, shown }
const COUNT_MS = 750;

function setValues(text) {
  document.querySelectorAll('.game-balance-chip .gb-value').forEach((el) => {
    if (el.textContent !== text) el.textContent = text;
  });
}

function flash(dir) {
  document.querySelectorAll('.game-balance-chip').forEach((chip) => {
    chip.classList.remove('gb-up', 'gb-down');
    void chip.offsetWidth;
    chip.classList.add(dir === 'up' ? 'gb-up' : 'gb-down');
  });
}

function runCount() {
  if (!anim) return;
  const t = Math.min(1, (performance.now() - anim.start) / COUNT_MS);
  anim.shown = anim.from + (anim.to - anim.from) * (1 - (1 - t) ** 3);
  setValues(`${formatNum(Math.round(anim.shown))} €`);
  if (t < 1) requestAnimationFrame(runCount);
  else anim = null;
}

/** Riscrive tutti i riquadri del saldo aperti. */
export function refreshBalanceChips() {
  const money = displayedMoney();
  const values = document.querySelectorAll('.game-balance-chip .gb-value');
  if (!values.length) {
    lastShown = money;
    anim = null;
    return;
  }
  if (anim && anim.to === money) return; // sta già contando fin lì
  const dir = lastShown == null || money === lastShown ? '' : money > lastShown ? 'up' : 'down';
  const from = anim ? anim.shown : lastShown;
  lastShown = money;
  if (dir === 'up' && Number.isFinite(from)) {
    const first = !anim;
    anim = { from, to: money, start: performance.now(), shown: from };
    if (first) requestAnimationFrame(runCount);
    flash('up');
    return;
  }
  anim = null;
  const text = `${formatNum(money)} €`;
  const changed = [...values].some((el) => el.textContent !== text);
  setValues(text);
  if (dir && changed) flash(dir);
}

/**
 * @param {HTMLElement} modalContainer contenitore delle schermate (modal-layer)
 * @param {{ money: number, on: Function }} gameState
 */
export function installBalanceChips(modalContainer, gameState) {
  if (!modalContainer) return;
  getMoney = () => Number(gameState.money) || 0;
  lastShown = getMoney();
  const mo = new MutationObserver(() => {
    scan(modalContainer);
    refreshBalanceChips();
  });
  mo.observe(modalContainer, { childList: true, subtree: true });
  scan(modalContainer);
  gameState.on?.('chipsChange', refreshBalanceChips);
  gameState.on?.('stateChange', refreshBalanceChips);
}
