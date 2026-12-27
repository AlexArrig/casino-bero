// Evento "Paga la benzina a tutta la famiglia" (v5.30.0): una riga per parente.
// Compare quando la missione chiede la Carta del Maffucci e oggi non si può usare in altro modo.
import { MAFFUCCI_FAMILY } from '../game/GameState.js';

export function familyFuelHtml(gs) {
  const ff = gs.getFamilyFuel?.();
  if (!ff) return '';
  const rows = ff.options
    .map((id) => MAFFUCCI_FAMILY.find((p) => p.id === id))
    .filter(Boolean)
    .map((p) => {
      const paid = ff.paid.includes(p.id);
      return `
        <div class="shop-item ${paid ? 'unlocked' : ''}">
          <div class="shop-item-left">
            <span class="shop-icon">${p.icon}</span>
            <div><div class="shop-item-title">Paga la benzina ${p.label}</div></div>
          </div>
          ${
            paid
              ? '<span class="shop-badge-owned">PAGATA ✓</span>'
              : `<button type="button" class="shop-buy-btn maffucci" data-action="family-fuel" data-id="${p.id}">💳 0 €</button>`
          }
        </div>`;
    })
    .join('');
  return `
    <div class="shop-section-title">⛽ Paga la benzina a tutta la famiglia</div>
    <div class="morning-subcard">Oggi la Carta del Maffucci non la puoi usare per te, ma i parenti hanno il serbatoio a secco… Ogni pieno conta come un uso della Carta.</div>
    <div class="shop-list">${rows}</div>`;
}
