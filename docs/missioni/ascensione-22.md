# Missioni · Ascensione XXII (Maffucci S.p.A. · Il primo dividendo)

Gradi: ✅ dipende solo dal giocatore · 🟡 a fortuna ma già forzata · 🔴 può bloccare · ⚠️ bloccata da condizioni del giocatore (infortunio, mezzi, Sospetto).

**Epoca:** 💶 L’Epoca dei Soci (v6.0.0), regola “I Soci”: il dividendo della Domenica alza di più il Morale dei Dudu (`coopMoraleMult` 2: +6 invece di +3), ma la commissione di MAFF è doppia (`feeMult` 2: 4%). Titolo dell’Epoca: Azionista del Maffucci.

## Storia, Prove del Patron, arco del Maffucci e Stagioni del Capo

Come al grado X (`ascensione-10.md`): stessa scala, stesse Prove a rotazione.

## Novità del grado

- 🤝 Dal XXII a ogni dividendo anche la Cooperativa dei Dudu incassa il suo: Morale +3 (`SPA_COOP_DIV`).
- 🪑 Assemblea dei soci (`holdSpaAssembly`): una a settimana (`spa.assemblyWeek` = `capo.weekIndex`), al tavolo della sala dei soci nella Sede (+40 min) o in videochiamata dall’app 📈 Borsa quando oggi non si può viaggiare (incidente, malattia, niente mezzi: +15 min). Morale +4, stat `assembly`. Mai al mattino.

## Prova della S.p.A. · 💶 Il primo dividendo

Si chiude firmando il bilancio: +4 🪙 e l’assegno gigante del primo dividendo sulla vetrata Nord della Sede. Misura su un salvataggio finto al XXII: capitoli chiusi con le azioni vere in 2 settimane di gioco.

| Capitolo | Requisito | Grado | Perché / forzatura |
|---|---|---|---|
| 1 · La cedola | Porta MAFF a 110 punti | 🟡 | Forzato: con il requisito `spaPrice` in corso il valore giusto è almeno 116 e c’è una spinta del 2% al giorno (in prova: 2 giorni da 100). |
| 1 | Porta il Morale dei Dudu a 75 | ✅ | Pizza, pausa, Festa, richieste, Aumento, dividendi, assemblee. |
| 2 · Ai soci | Incassa 2 dividendi di MAFF | ✅ | Uno a ogni settimana in quota. |
| 2 | Compra 2 quote di MAFF | ✅ | Un’operazione al giorno. |
| 3 · L’assemblea dei soci | Tieni 2 assemblee dei soci | ⚠️→✅ | Una a settimana; da casa in videochiamata se non si può viaggiare; `spa_assembly` accorcia l’incidente col Liberty. |
| 3 | Porta il Morale dei Dudu a 80 | ✅ | Come sopra. |
| 3 | Rispondi bene a 2 domande del Consiglio | ✅ | Un Consiglio a settimana. |
| 4 · Il bilancio | Firma il bilancio (prezzo scalato + 15 👔) | ✅ | Prezzo base 14.000.000 €. |

Nessun requisito 🔴.

## Dal grado XXIII

Finché non c’è la Fase 3: nessuna Prova nuova, torna la Prova della Serra, Epoche a giro da `grado − 21`. Dividendi della Cooperativa e assemblee restano.
