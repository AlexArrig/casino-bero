# Missioni · Ascensione XXIII (Maffucci S.p.A. · La guerra dei prezzi)

Gradi: ✅ dipende solo dal giocatore · 🟡 a fortuna ma già forzata · 🔴 può bloccare · ⚠️ bloccata da condizioni del giocatore (infortunio, mezzi, Sospetto).

**Epoca:** 📊 L’Epoca del Mercato (v6.1.0), regola “Il Mercato”: le campagne costano la metà (`campaignCostMult` 0,5: euro dimezzati, Medaglie e 👔 arrotondati in su, minimo 1), ma Serre Globali attacca più forte (`attackMult` 1,5). Titolo dell’Epoca: Padrone del Mercato.

## Storia, Prove del Patron, arco del Maffucci e Stagioni del Capo

Come al grado X (`ascensione-10.md`): stessa scala, stesse Prove a rotazione.

## Novità del grado: 📊 la quota di mercato

- `spa.market` su 100 (parte da 50 al primo sguardo dal XXIII, dopo la quotazione; minimo 20, massimo 90). Muove il valore giusto di MAFF: × (1 + 0,006 × (quota − 50)).
- 📣 Campagne (`doSpaCampaign`), una a settimana per tipo, mai al mattino: Pubblicità in TV (80.000 € base, +4), Consegne veloci (2 🎖️, +3), Piante bio (1 👔, +5). Sopra 50 rendono meno (× max(0,4, 1 − (quota − 50) / 60)).
- 🏢 Ogni Domenica (`_spaMarketWeek` in `_spaCloseWeek`) Serre Globali toglie 2–5 punti (× 1,5 con l’Epoca, × 0,5 con la missione sulla quota); la settimana in quota ridà +4 e il Morale ≥ 70 +2 (con lo stesso rallentamento).
- Sotto 30 voce Da Fare «Serre Globali si prende il mercato».
- Prova senza giocare (8 settimane, niente campagne né quota): 50 → 24; la quota non va mai sotto 20.

## Prova della S.p.A. · 📊 La guerra dei prezzi

Si chiude firmando il bilancio della guerra: +4 🪙 e la cornice d’oro intorno alla mappa del mercato della Versilia, sulla vetrata Sud della Sede. Misura su un salvataggio finto al XXIII: chiusa in 2 settimane di gioco.

| Capitolo | Requisito | Grado | Perché / forzatura |
|---|---|---|---|
| 1 · Il primo spot | Fai 2 campagne | ✅ | Tre tipi, una a settimana ciascuno: subito. |
| 1 | Porta la quota di mercato a 55 | ✅ | Due campagne bastano (in prova 57). |
| 2 · Piante vere | Fai 5 campagne in tutto | ✅ | Due settimane. |
| 2 | Chiudi 2 settimane della Serra in quota | ✅ | Come al XI. |
| 3 · La Versilia è verde | Porta la quota di mercato a 70 | 🟡 | Attacco a metà con la missione; in prova 75 dopo due settimane. |
| 3 | Porta MAFF a 115 punti | 🟡 | Forzato dal requisito `spaPrice` (in prova 4 giorni). |
| 3 | Rispondi bene a 2 domande del Consiglio | ✅ | Un Consiglio a settimana. |
| 4 · Il bilancio della guerra | Firma (prezzo scalato + 15 👔) | ✅ | Prezzo base 16.000.000 €. |

Nessun requisito 🔴.

## Dal grado XXIV

Finché non c’è la Fase 4: nessuna Prova nuova, torna la Prova della Serra, Epoche a giro da `grado − 21`. La quota di mercato, le campagne e gli attacchi restano.
