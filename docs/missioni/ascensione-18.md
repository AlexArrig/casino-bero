# Missioni · Ascensione XVIII (e dal XIX)

Gradi: ✅ dipende solo dal giocatore · 🟡 a fortuna ma già forzata · 🔴 può bloccare · ⚠️ bloccata da condizioni del giocatore (infortunio, mezzi, Sospetto).

**Epoca:** 🏢 L’Epoca della Concorrenza (v5.125.0), regola “La Concorrenza”: i Dudu si stancano di più (fatica +2 al giorno, `fatigueExtra`), ma le piante salgono del 15% (`duduProdMult` 1,15, solo con `levels`: fuori dalla quota).

## Storia, Prove del Patron, arco del Maffucci e Stagioni del Capo

Come al grado X (`ascensione-10.md`): stessa scala, stesse Prove a rotazione.

## Morale, scioperi, richieste e Serre Globali

Morale, scioperi (`ascensione-16.md`) e richieste (`ascensione-17.md`) come prima. Nuovo dal XVIII, e poi per sempre, **🏢 Serre Globali S.p.A.** (`GIANT`, azienda inventata):

- **📄 Volantini:** a ogni nuovo giorno con probabilità `leafletChance` 0,2 (sempre, e subito dall’app, se la missione chiede `reb_leaflet`) arriva un volantino: Morale −6. Nell’app 🌿 Serra “Spiega ai Dudu cosa c’è dietro” lo rende (+6) e conta `leaflet`. Al massimo uno al giorno (`leafletDay`), uno alla volta.
- **💼 Offerta:** arriva solo quando il capitolo chiede `reb_refuse` (evento con l’assegno scalato, `getScaledPrice(90.000.000)`). Si può solo rifiutare: Morale +15, +2 👔, conta `refuse`.

## Prova della Ribellione · 🏢 Arriva il gigante

Si chiude firmando il patto della serra: +4 🪙 e il volantino strappato nella Casa dei Dudu. Misura su un salvataggio finto al XVIII: prezzo 9,18 Bln €, 10 👔.

| Capitolo | Requisito | Grado | Perché / forzatura |
|---|---|---|---|
| 1 · I volantini | Rispondi a 2 volantini | 🟡 | A fortuna, ma con la missione ne arriva uno al giorno: 2 giorni. |
| 1 | Tieni la serra a 20 Dudu | ✅ | Assunzioni con le Medaglie (al massimo 8 a Dudu); da Il Maffucci di solito ci sono già. |
| 2 · Tenere duro | Chiudi 2 settimane col Morale a 60 o più | ✅ | Contato al bilancio della Domenica (`steadyWeek` in `_rebWeekReset`). Con la fatica dell’Epoca servono Pizza, pausa o Aumento. |
| 2 | Chiudi 1 Stagione da Il Maffucci | ✅ | Come al XI. |
| 3 · L’offerta | Rifiuta l’offerta di Serre Globali | 🟡 | Arriva appena il capitolo la chiede (nuovo giorno o apertura dell’app Serra). |
| 3 | Rispondi bene a 2 domande del Consiglio | ✅ | Come al XI. |
| 4 · Il patto della serra | Firma il patto (prezzo scalato + 10 👔) | ✅ | Prezzo base 7.000.000 €. |

Nessun requisito 🔴.

## Dal grado XIX (fino alle Fasi 4–5)

- Morale, scioperi, richieste e volantini restano, senza Prova nuova: torna la Prova della Serra.
- Epoche a giro come prima (indice `(grado − 16) % 5`).
