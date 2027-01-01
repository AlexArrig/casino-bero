# Missioni · Ascensione XX (finale della Ribellione) e dal XXI

Gradi: ✅ dipende solo dal giocatore · 🟡 a fortuna ma già forzata · 🔴 può bloccare · ⚠️ bloccata da condizioni del giocatore (infortunio, mezzi, Sospetto).

**Epoca:** 🌿 L’Epoca della Cooperativa (v5.127.0), regola “La Cooperativa”: le richieste accolte valgono di più (`demandGainMult` 1,5: Morale +15 invece di +10), ma la Festa in serra costa 2 🎖️ in più (`partyMedalsExtra`, 5 🎖️ in tutto). Titolo dell’Epoca: Socio fondatore.

## Storia, Prove del Patron, arco del Maffucci e Stagioni del Capo

Come al grado X (`ascensione-10.md`): stessa scala, stesse Prove a rotazione.

## Prova della Ribellione · 🌿 La Cooperativa dei Dudu (finale)

Si chiude firmando la Cooperativa: +4 🪙, la targa della Cooperativa sulla Casa dei Dudu e il finale (`_rebellionFinale`, chiamato da `buyEmpireAcquisition` quando la Prova ha `finale` e `arc: 'rebellion'`). Misura su un salvataggio finto al XX: prezzo 52,4 Bln €, 15 👔.

| Capitolo | Requisito | Grado | Perché / forzatura |
|---|---|---|---|
| 1 · L’assemblea | Vai nella Casa dei Dudu | ✅ | Conta a ogni ingresso (`house`); `reb_house` accorcia l’incidente col Liberty. |
| 1 | Porta il Morale dei Dudu a 85 | ✅ | Pizza, pausa, Festa, richieste (+15 con l’Epoca), Aumento. |
| 2 · Lo statuto | Accogli 3 richieste dei Dudu | ✅ | Una nuova al giorno, la gratuita non costa niente. |
| 2 | Chiudi 2 settimane col Morale a 70 o più | ✅ | Contate al bilancio della Domenica (`happyWeek`). |
| 3 · L’ultimo Consiglio | Porta il Morale dei Dudu a 90 | ✅ | Come sopra; la fatica al giorno è 3 meno il livello dell’Aumento. |
| 3 | Chiudi 2 settimane della Serra in quota | ✅ | Come al XI. |
| 3 | Rispondi bene a 3 domande del Consiglio | ✅ | Un Consiglio a settimana da 3 domande. |
| 4 · La firma | Firma la Cooperativa (prezzo scalato + 15 👔) | ✅ | Prezzo base 10.000.000 €. |

Nessun requisito 🔴.

## Finale

- Titolo per sempre 🌿 **Socio della Cooperativa** (`dudu_coop`, costruito in `getVipTitleById`), messo subito come titolo attivo.
- `isDuduCoop()` vero per sempre: niente più scioperi (`_rebellionNewDay` si ferma dopo richieste e volantini), Serre Globali se ne va (`isGiantHere` falso: niente volantini, offerte, ufficio vendite), +10% di piante (`COOP_FINALE.prodPct` in `_rebProdMult`, solo con `levels`: fuori dalla quota). Lo sciopero in corso, il volantino e l’offerta vengono chiusi alla firma.
- Morale, azioni e richieste restano: con il Morale a 70 o più il +10% dei Dudu contenti continua.
- Ultima riga della scena: una lettera di Serre Globali S.p.A. (“Ci rivedremo”), gancio per il prossimo arco.

## Dal grado XXI

- Nessun acquisto: torna la Prova della Serra.
- Epoche a giro da `grado − 21`: una regola di `RULE_ORDER` (mare, Dudu, Friggitora, Polpo, Re) più una dell’Impero ai gradi dispari dal XXI (XXI, XXIII, …) o della Ribellione ai pari. Le regole della Ribellione legate a scioperi e volantini, dopo la Cooperativa, non hanno effetto; “La Concorrenza” vale ancora (fatica +2, piante +15%).
