// Testi del Capo della Serra condivisi tra mattino e app Serra (v5.55.0).
import { formatNum } from '../game/utils/MoneyFormat.js';

/** Riga della previsione della settimana (con <br> davanti) o stringa vuota. */
export function capoForecastText(st) {
  const fc = st?.forecast;
  if (!fc) return '';
  if (fc.missing <= 0) return '<br>🔮 A questo ritmo la quota c’è anche restando a casa.';
  if (fc.enough) return `<br>🔮 Per la quota ti servono circa <strong>${fc.officeDays} ${fc.officeDays === 1 ? 'giorno' : 'giorni'} in ufficio</strong> questa settimana.`;
  return `<br>🔮 Anche andando sempre in ufficio la quota è dura${fc.notBest ? ': metti i Dudu al loro lavoro preferito' : ''}.`;
}

/** Avviso del Richiamo del Consiglio. */
export function capoRecallText(risk) {
  if (!risk) return '';
  if (risk.last)
    return risk.fixable
      ? '⚠️ <strong>Stasera c’è il bilancio e il Consiglio è nervoso:</strong> se chiudi così arriva il Richiamo (utili dimezzati, niente Medaglie). Vai in ufficio o fatti vedere quando passa il Consiglio.'
      : '⚠️ <strong>Stasera c’è il bilancio e il Consiglio resta nervoso:</strong> rischi il Richiamo (utili dimezzati, niente Medaglie).';
  return '⚠️ <strong>Domani sera c’è il bilancio:</strong> se domani resti a casa arriva il Richiamo del Consiglio (utili dimezzati, niente Medaglie). Meglio farsi vedere.';
}
