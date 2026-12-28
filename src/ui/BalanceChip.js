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
  chip.innerHTML = chipHtml(getMoney());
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

/** Riscrive tutti i riquadri del saldo aperti. */
export function refreshBalanceChips() {
  const money = getMoney();
  const values = document.querySelectorAll('.game-balance-chip .gb-value');
  if (!values.length) {
    lastShown = money;
    return;
  }
  const text = `${formatNum(money)} €`;
  const dir = lastShown == null || money === lastShown ? '' : money > lastShown ? 'up' : 'down';
  lastShown = money;
  values.forEach((el) => {
    if (el.textContent === text) return;
    el.textContent = text;
    if (!dir) return;
    const chip = el.parentElement;
    chip.classList.remove('gb-up', 'gb-down');
    void chip.offsetWidth;
    chip.classList.add(dir === 'up' ? 'gb-up' : 'gb-down');
  });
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
