# Missioni · Ascensione XXIV (Maffucci S.p.A. · La scalata)

Gradi: ✅ dipende solo dal giocatore · 🟡 a fortuna ma già forzata · 🔴 può bloccare · ⚠️ bloccata da condizioni del giocatore (infortunio, mezzi, Sospetto).

**Epoca:** ⚔️ L’Epoca della Scalata (v6.2.0), regola “La Scalata”: le quote di MAFF costano una volta e mezza (`sharePriceMult` 1,5), ma il titolo vale di più (`fairMult` 1,1 sul valore giusto). Titolo dell’Epoca: Difensore della Maggioranza.

## Storia, Prove del Patron, arco del Maffucci e Stagioni del Capo

Come al grado X (`ascensione-10.md`): stessa scala, stesse Prove a rotazione.

## Novità del grado: ⚔️ la scalata

- **Aumento di capitale** (una volta, al primo sguardo dal XXIV dopo la quotazione, `spa.diluted`): quote del Berò, base della quotazione e Cooperativa × 0,6 (40 → 24). Il dividendo resta uguale (si divide per la base nuova).
- **Serre Globali** compra 1–2 quote libere a ogni nuovo giorno (`spa.sg`), fino al tetto di 40: restano sempre abbastanza quote per tornare al 51% (Berò + Cooperativa + mercato ≥ 60).
- **Domenica** (`_spaTakeoverWeek`): senza patto, con il Morale sotto 70, un Dudu stanco vende una quota della Cooperativa a Serre Globali; con Berò + Cooperativa ≥ 51 conta una settimana di maggioranza (stat `majority`), sennò avviso.
- 🤝 **Patto dei soci** (`signSpaPact`, una volta, 5 👔, Morale +5, mai al mattino): la Cooperativa non vende più.
- Da Fare in cima «Serre Globali scala Maffucci S.p.A.» quando la maggioranza è sotto 51.
- A scalata respinta (Prova firmata) Serre Globali rivende tutto: `spa.sg` torna 0 e non compra più.
- Prova in browser, caso peggiore (40 giorni senza comprare): Serre Globali al 40%, Berò + Cooperativa 51, 9 quote libere.

## Prova della S.p.A. · ⚔️ La scalata

Si chiude firmando: +4 🪙 e la cassaforte delle azioni accanto alla reception della Sede. Misura su un salvataggio finto al XXIV: chiusa in 2 settimane di gioco.

| Capitolo | Requisito | Grado | Perché / forzatura |
|---|---|---|---|
| 1 · Qualcuno compra | Porta le tue quote al 28% | ✅ | Dopo l’aumento di capitale il Berò ha ~25%: 3 giorni di acquisti. Le quote libere non finiscono (tetto di Serre Globali). |
| 1 | Fai 2 campagne | ✅ | Come al XXIII. |
| 2 · Il patto dei soci | Firma il patto dei soci | ✅ | 5 👔. |
| 2 | Tieni 1 assemblea dei soci | ⚠️→✅ | In videochiamata se non si può viaggiare. |
| 3 · La maggioranza | Chiudi 2 settimane con Berò + Cooperativa ≥ 51% | ✅ | Con le quote del capitolo 1 si è già sopra (25 + 3 + 24 = 52); il patto tiene ferma la Cooperativa. |
| 3 | Porta MAFF a 120 | 🟡 | Forzato dal requisito `spaPrice` (+ `fairMult` dell’Epoca). |
| 3 | Rispondi bene a 2 domande del Consiglio | ✅ | Un Consiglio a settimana. |
| 4 · Scalata respinta | Firma (prezzo scalato + 15 👔) | ✅ | Prezzo base 18.000.000 €. |

Nessun requisito 🔴.

## Dal grado XXV

Finché non c’è la Fase 5: nessuna Prova nuova, torna la Prova della Serra, Epoche a giro da `grado − 21`. Serre Globali non compra più.
