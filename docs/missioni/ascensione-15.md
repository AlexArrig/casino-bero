# Missioni · Ascensione XV (e dal XVI)

Gradi: ✅ dipende solo dal giocatore · 🟡 a fortuna ma già forzata · 🔴 può bloccare · ⚠️ bloccata da condizioni del giocatore (infortunio, mezzi, Sospetto).

**Epoca:** 🌅 L’Epoca del Sogno (v5.122.0), regola “Il Sogno”: ogni gita o vacanza dà +1 👔 Influenza, fino a 2 a settimana; le vacanze costano la metà in più (`getVacationPrice` × 1,5).

## Storia, Prove del Patron, arco del Maffucci e Stagioni del Capo

Come al grado X (`ascensione-10.md`): stessa scala, stesse Prove a rotazione.

## Prova dell’Impero · 🌅 Il Sogno di Vita del Berò (finale)

Si chiude comprando la Versilia: +4 🪙, il **finale** (popup “Il Sogno di Vita del Berò”, `_empireFinale`), il titolo per sempre 🌅 Il Berò dei Sogni (`vipTitles` `empire_dream`, messo attivo) e **+5% di bonus passivo per sempre**, fuori dal tetto (`getEmpireFinalePassivePct` in `getPassiveBonusPct`). Ramo nuovo 🏖️ Stabilimenti della Versilia: +10% a livello su rendita dell’IP, incasso delle Friggitorie e dividendi della Juve. Misura su un salvataggio finto al XV: prezzo 819 Mld €.

| Capitolo | Requisito | Grado | Perché / forzatura |
|---|---|---|---|
| 1 · La serra dei soli Dudu | Porta la serra a 20 Dudu | ✅ | Assunzioni con le 🎖️ Medaglie (massimo 8 a Dudu); letto da `capo.dudus`, quindi chi li ha già lo trova fatto. |
| 1 | Chiudi 1 Stagione da Il Maffucci | ✅ | Come al XI. |
| 2 · Il lungomare | Fai 3 gite o vacanze | ✅ | Una gita al giorno (📱 Vacanze), anche in malattia. ⚠️ Con il Sospetto al massimo le vacanze sono chiuse, ma le gite no. |
| 2 | Investi 3 👔 Influenza nella Plancia | ✅ | Influenza dalle Stagioni e dalle gite dell’Epoca. |
| 3 · L’ultimo Consiglio | Chiudi 2 settimane della Serra in quota | ✅ | Quota normale. |
| 3 | Rispondi bene a 3 domande del Consiglio | ✅ | Come al XI. |
| 4 · Il Sogno di Vita del Berò | Compra la Versilia (prezzo scalato + 10 👔) | ✅ | Prezzo base 5.000.000 €. |

Nessun requisito 🔴.

## Dal grado XVI

- Nessun acquisto nuovo: la Prova della Serra torna al posto della Prova dell’Impero (`getSerraTrialStatus`).
- Epoche a giro (`getEpochFor`): una regola di prima (`sea`, `dudu`, `friggitora`, `polpo`, `king`) e una dell’Impero (`padrone`, `ip`, `franchising`, `juve`, `versilia`), indice `(grado − 16) % 5`. Così l’Influenza continua ad arrivare e serve a portare al massimo i rami della Plancia.
- L’app 🏛️ Impero dice che il sogno è compiuto e che nuove storie sono in arrivo (Ribellione dei Dudu, Maffucci S.p.A., Berò sulla Luna: da progettare).
