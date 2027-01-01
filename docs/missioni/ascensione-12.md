# Missioni · Ascensione XII

Gradi: ✅ dipende solo dal giocatore · 🟡 a fortuna ma già forzata · 🔴 può bloccare · ⚠️ bloccata da condizioni del giocatore (infortunio, mezzi, Sospetto).

**Epoca:** ⛽ L’Epoca dell’IP (v5.119.0), regola “Il Pieno dell’IP”: la colazione da Marika (all’IP o in Camera) dà +1 👔 Influenza, fino a 2 a settimana; ogni viaggio al Maffucci costa il pieno (`getScaledPrice(2000)`, mai più del saldo). Non blocca niente: il pieno si paga anche col saldo basso.

## Storia, Prove del Patron, arco del Maffucci e Stagioni del Capo

Come al grado X (`ascensione-10.md`): stessa scala, stesse Prove a rotazione. La quota delle settimane è quella normale (la regola del Padrone vale solo al XI).

## Prova dell’Impero · ⛽ L’IP di Marika

Si chiude comprando l’IP: +4 🪙 e la **rendita dell’IP** ogni Lunedì per sempre (`getIpRent` = `getScaledReward(40.000)` × Pompe dell’IP, pagata da `_empireNewDay`). Misura su un salvataggio finto al XII: prezzo 102 Mld €, rendita 1,13 Mld € a settimana con 2 livelli di Pompe.

| Capitolo | Requisito | Grado | Perché / forzatura |
|---|---|---|---|
| 1 · La colazione del socio | Fai colazione all’IP da Marika 3 volte | ✅ | 1 al giorno. Bloccato in casa per l’incidente col Liberty, Marika viene in Camera (forzata da `emp_ipVisit`) e conta uguale. |
| 1 | Porta Marika al Lv.4 | ✅ | L’esperienza resta dall’Ascensione (la azzera solo il Prestigio): caffè 32, Gratta d’Oro 24 al giorno; in Camera la visita di Marika è forzata anche da `emp_marika`. |
| 2 · Gli affari della pompa | Gratta 4 Gratta e Vinci d’Oro all’IP | ⚠️ | 1 al giorno, serve uscire di casa: con la missione l’incidente col Liberty dura 7 giorni (`SCOOTER_CRASH_QUEST_KEYS`). |
| 2 | Investi 2 👔 Influenza nella Plancia | ✅ | Influenza dalle Stagioni chiuse e dalle colazioni dell’Epoca. |
| 3 · Il socio di Marika | Chiudi 2 settimane della Serra in quota | ✅ | Quota normale al XII. |
| 3 | Rispondi bene a 2 domande del Consiglio | ✅ | Come al XI. |
| 4 · L’IP è vostro | Compra l’IP (prezzo scalato + 6 👔) | ✅ | Prezzo base 5.000.000 € come il Maffucci. |

Nessun requisito 🔴.
