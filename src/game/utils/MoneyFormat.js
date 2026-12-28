/**
 * Cifre del Berò (v5.45.0): un solo modo di scrivere i soldi, anche quando diventano enormi.
 *
 * Sotto il milione le cifre restano intere con il punto delle migliaia ("123.456 €").
 * Dal milione in su si usa la scala lunga italiana con le sigle sotto (3 cifre significative):
 * "1,25 Mln €", "80 Mld €", "4,7 Bld €". Oltre l'ultima sigla si passa a "×10^n".
 *
 * Per ora lo usano gli avvisi di vincita agli altri; è pensato per sostituire, un pezzo alla volta,
 * tutti i `toLocaleString('it-IT')` sparsi nella UI.
 */

/** Sigle della scala lunga italiana, dalla più piccola. `name` = parola intera (singolare / plurale). */
export const MONEY_UNITS = [
  { exp: 6, short: 'Mln', one: 'milione', many: 'milioni' },
  { exp: 9, short: 'Mld', one: 'miliardo', many: 'miliardi' },
  { exp: 12, short: 'Bln', one: 'bilione', many: 'bilioni' },
  { exp: 15, short: 'Bld', one: 'biliardo', many: 'biliardi' },
  { exp: 18, short: 'Trl', one: 'trilione', many: 'trilioni' },
  { exp: 21, short: 'Trd', one: 'triliardo', many: 'triliardi' },
  { exp: 24, short: 'Qdl', one: 'quadrilione', many: 'quadrilioni' },
  { exp: 27, short: 'Qdd', one: 'quadriliardo', many: 'quadriliardi' },
  { exp: 30, short: 'Qnl', one: 'quintilione', many: 'quintilioni' },
  { exp: 33, short: 'Qnd', one: 'quintiliardo', many: 'quintiliardi' },
];

/** Numero intero con il punto delle migliaia, anche a 4 cifre ("1.150"). */
export function formatInt(n) {
  const v = Math.round(Number(n) || 0);
  const sign = v < 0 ? '-' : '';
  return sign + String(Math.abs(v)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/** Al massimo `digits` cifre significative, con la virgola e senza zeri inutili ("1,25", "80", "812"). */
function significant(x, digits = 3) {
  const intDigits = Math.max(1, Math.floor(Math.log10(Math.abs(x))) + 1);
  const decimals = Math.max(0, digits - intDigits);
  const txt = x.toFixed(decimals);
  // Toglie solo gli zeri dopo la virgola: "1,50" → "1,5", ma "1000" resta "1000".
  return (decimals > 0 ? txt.replace(/\.?0+$/, '') : txt).replace('.', ',');
}

/**
 * Cifra compatta: "123.456", "1,25 Mln", "80 Mld"…
 * @param {number} n
 * @param {{ words?: boolean }} [opts] words: parola intera invece della sigla ("80 miliardi")
 */
export function formatCompact(n, { words = false } = {}) {
  const v = Number(n) || 0;
  const abs = Math.abs(v);
  if (Math.round(abs) < 1e6) return formatInt(v);
  const sign = v < 0 ? '-' : '';
  let i = MONEY_UNITS.length - 1;
  while (i > 0 && abs < 10 ** MONEY_UNITS[i].exp) i -= 1;
  // Se l'arrotondamento arriva a 1000 (999,6 Mld) si passa alla sigla dopo (1 Bln).
  if (Number(significant(abs / 10 ** MONEY_UNITS[i].exp).replace(',', '.')) >= 1000) i += 1;
  if (i < MONEY_UNITS.length) {
    const u = MONEY_UNITS[i];
    const num = significant(abs / 10 ** u.exp);
    const label = words ? (num === '1' ? u.one : u.many) : u.short;
    return `${sign}${num} ${label}`;
  }
  let exp = Math.floor(Math.log10(abs));
  if (Number(significant(abs / 10 ** exp).replace(',', '.')) >= 10) exp += 1;
  return `${sign}${significant(abs / 10 ** exp)}×10^${exp}`;
}

/** Soldi compatti con l'euro: "1.150 €", "80 Mld €". */
export function formatMoney(n, opts) {
  return `${formatCompact(n, opts)} €`;
}

/**
 * Sostituto di `valore.toLocaleString('it-IT')` per tutta la UI (v5.45.1).
 * Sotto il milione scrive come prima (fino a 3 decimali, con la virgola) ma mette il punto
 * delle migliaia anche a 4 cifre; dal milione in su usa le sigle ("80 Mld").
 * Se non riceve un numero (per esempio una data) lascia fare a toLocaleString.
 */
export function formatNum(value) {
  if (typeof value !== 'number') {
    if (value instanceof Number) return formatNum(value.valueOf());
    if (value != null && typeof value.toLocaleString === 'function') return value.toLocaleString('it-IT');
    return String(value ?? '');
  }
  if (!Number.isFinite(value)) return String(value);
  if (Math.round(Math.abs(value)) >= 1e6) return formatCompact(value);
  const rounded = Math.round(value * 1000) / 1000;
  const sign = rounded < 0 ? '-' : '';
  const [intPart, frac = ''] = Math.abs(rounded).toFixed(3).split('.');
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const decimals = frac.replace(/0+$/, '');
  return `${sign}${grouped}${decimals ? `,${decimals}` : ''}`;
}
