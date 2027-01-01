# Missioni · Ascensione XIV

Gradi: ✅ dipende solo dal giocatore · 🟡 a fortuna ma già forzata · 🔴 può bloccare · ⚠️ bloccata da condizioni del giocatore (infortunio, mezzi, Sospetto).

**Epoca:** ⚫ L’Epoca della Juve (v5.121.0), regola “La Curva”: ogni vittoria della Juve guardata dà +1 👔 Influenza, fino a 2 a settimana; mercato e stadio della Juventus del Berò costano la metà in più (`_juveClubPrice`). Le quote della Juve non cambiano (non c’entrano con i minigiochi).

## Storia, Prove del Patron, arco del Maffucci e Stagioni del Capo

Come al grado X (`ascensione-10.md`): stessa scala, stesse Prove a rotazione.

## Prova dell’Impero · ⚫ La Juve in Champions

Si chiude comprando la Champions: +4 🪙 e **dividendi della Juve × 2** per sempre (`getEmpireJuveDividendMult` = Champions × Curva Sud, usato in `_juveDividendFor`). La Juventus del Berò si apre da Capo (sempre vero al XIV). Quote, stadio e livelli dello stadio sono già salvati in `life.juve` e restano tra Prestigio e Ascensione: chi aveva già la Juve al 100% trova i capitoli 1–3 in parte fatti. Misura su un salvataggio finto al XIV: prezzo 410 Mld €, dividendo di una settimana con 2 vittorie da 1,15 a 2,3 Mld € (×2,4 con 2 livelli di Curva Sud).

| Capitolo | Requisito | Grado | Perché / forzatura |
|---|---|---|---|
| 1 · Il Presidente | Arriva al 51% delle quote della Juve | ✅ | Pacchetti da 5% in 📱 Juve Club, prezzo scalato. |
| 1 | Guarda 2 partite della Juve | 🟡 | Partite nel weekend; con `emp_juve` arriva un’amichevole entro due giorni (`_ensureJuveFriendly`), mai di Giovedì. |
| 2 · Lo stadio del Padrone | Rifai lo stadio fino al livello 2 | ✅ | Da Presidente; nell’Epoca costa la metà in più. |
| 2 | Guarda 1 vittoria della Juve | 🟡 | Forzata: con `emp_juveWin` la Juve vince più spesso (`JUVE_QUEST_WIN_SHIFT`, le quote si ricalcolano) e arriva l’amichevole. |
| 3 · La Juve al 100% | Compra il 100% della Juve | ✅ | Prezzo delle quote che sale con la quota. |
| 3 | Investi 2 👔 Influenza nella Plancia | ✅ | Influenza dalle Stagioni e dalle vittorie dell’Epoca. |
| 4 · Le notti di Champions | Compra la Champions (prezzo scalato + 8 👔) | ✅ | Prezzo base 5.000.000 €. |

Nessun requisito 🔴.
