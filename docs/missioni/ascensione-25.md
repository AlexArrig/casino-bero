# Missioni · Ascensione XXV (Maffucci S.p.A. · finale, Maffucci S.p.A. nell’S&P 500)

Gradi: ✅ dipende solo dal giocatore · 🟡 a fortuna ma già forzata · 🔴 può bloccare · ⚠️ bloccata da condizioni del giocatore (infortunio, mezzi, Sospetto).

**Epoca:** 🏙️ L’Epoca del Gruppo (v6.3.0), regola “Il Gruppo”: le campagne rendono una volta e mezza (`campaignGainMult` 1,5), ma Serre Globali attacca più forte (`attackMult` 1,25). Titolo dell’Epoca: Signore di Wall Street.

## Storia, Prove del Patron, arco del Maffucci e Stagioni del Capo

Come al grado X (`ascensione-10.md`): stessa scala, stesse Prove a rotazione.

## Prova della S.p.A. · 🏙️ Maffucci S.p.A. nell’S&P 500 (finale)

Si chiude firmando l’acquisto di Serre Globali: +4 🪙, il maxischermo di Times Square sul tetto della Sede e la scena del finale. Misura su un salvataggio finto al XXV: chiusa in 2–3 settimane di gioco.

| Capitolo | Requisito | Grado | Perché / forzatura |
|---|---|---|---|
| 1 · Tutta la Versilia | Porta la quota di mercato a 75 | 🟡 | Campagne ×1,5 con l’Epoca; attacco a metà con la missione. In prova 62 → 76 con le tre campagne di una settimana. |
| 1 | Fai 3 campagne | ✅ | Una settimana. |
| 2 · Il titolo che vola | Porta MAFF a 140 | 🟡 | Forzato dal requisito `spaPrice` (in prova 7 giorni da ~100). |
| 2 | Incassa 2 dividendi | ✅ | Due settimane in quota. |
| 3 · L’ultima assemblea | Tieni 2 assemblee | ⚠️→✅ | In videochiamata se non si può viaggiare. |
| 3 | Porta il Morale dei Dudu a 90 | ✅ | Come al XX. |
| 3 | Rispondi bene a 3 domande del Consiglio | ✅ | Un Consiglio a settimana. |
| 4 · Times Square | Firma (prezzo scalato + 13 👔, dalla v6.3.1) | ✅ | Prezzo base 25.000.000 €. |

Nessun requisito 🔴.

## Finale (per sempre)

- Titolo 🏙️ **Presidente di Maffucci S.p.A.** (`spa_president`, in `getVipTitleById`), messo attivo.
- Dividendo della Domenica × `SPA_FINALE.dividendMult` 2.
- +`SPA_FINALE.passivePct` 5% di bonus passivo fuori dal tetto (`getSpaFinalePassivePct` in `getPassiveBonusPct`).
- Serre Globali è del Maffucci: quota di mercato a 90, niente più attacchi la Domenica, niente più quote di Serre Globali.
- `_logProgress('spaFinale')`.

## Dal grado XXVI

Nessuna Prova nuova: torna la Prova della Serra. Epoche a giro con `k = grado − 26`: una regola di sempre (`RULE_ORDER[k % 5]`) + a turno una dell’Impero, della Ribellione o della S.p.A. (`[EMPIRE, REBELLION, SPA][k % 3][k % 5]`). Dalla v6.3.1 nel giro solo regole che fanno ancora qualcosa dopo i finali (`LATE_RULE_LISTS`: niente Sindacato, Tutti Insieme, Mercato e Gruppo). Esempi: XXVI mare + Padrone, XXVII Dudu + Contratto, XXVIII Friggitora + Borsa, XXIX Polpo + IP, XXX Re + Concorrenza, XXXI mare + Soci.
