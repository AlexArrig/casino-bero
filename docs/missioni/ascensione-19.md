# Missioni · Ascensione XIX (e dal XX)

Gradi: ✅ dipende solo dal giocatore · 🟡 a fortuna ma già forzata · 🔴 può bloccare · ⚠️ bloccata da condizioni del giocatore (infortunio, mezzi, Sospetto).

**Epoca:** ✊ L’Epoca Tutti Insieme (v5.126.0), regola “Tutti Insieme”: in sciopero metà dei Dudu resta in serra con il Berò (`strikeProdMult` 0,5 in `_rebDayProdMult`, invece di 0), ma i volantini fanno più male (`leafletLossMult` 1,5: Morale −9 invece di −6).

## Storia, Prove del Patron, arco del Maffucci e Stagioni del Capo

Come al grado X (`ascensione-10.md`): stessa scala, stesse Prove a rotazione.

## Morale, scioperi, richieste, Serre Globali

Come al XVIII (`ascensione-16.md`, `ascensione-17.md`, `ascensione-18.md`). Nuovo dal XIX il **🪧 picchetto del Berò** davanti all’ufficio vendite di Serre Globali (`UNITED_PICKET`, `joinUnitedPicket`): uno al giorno (`todayFlags.rebUnited`), non durante uno sciopero dei Dudu.

- **In persona:** al Maffucci, l’ufficio grigio davanti al parcheggio verso gli uffici (`GIANT_OFFICE`), oppure dall’app 🌿 Serra quando sei al Maffucci: +60 minuti, Morale +5.
- **Da casa:** solo se oggi non si può viaggiare (incidente col Liberty, malattia o infortunio, nessun mezzo): vocale di sostegno dall’app 🌿 Serra, +20 minuti, Morale +3. Conta lo stesso.
- Firmato lo striscione, Serre Globali chiude l’ufficio (`isUnitedPicketOpen` falso).

## Prova della Ribellione · ✊ La serra unita

Si chiude firmando lo striscione: +4 🪙 e lo striscione nella Casa dei Dudu. Misura su un salvataggio finto al XIX: prezzo 21 Bln €, 12 👔.

| Capitolo | Requisito | Grado | Perché / forzatura |
|---|---|---|---|
| 1 · Dalla stessa parte | Fai 1 picchetto davanti a Serre Globali | ✅ | Uno al giorno; da casa se non si può viaggiare (`reb_unitedPicket` in `SCOOTER_CRASH_QUEST_KEYS` accorcia anche l’incidente). |
| 1 | Porta il Morale dei Dudu a 70 | ✅ | Pizza, pausa, Festa, richieste, picchetti. |
| 2 · Il secondo picchetto | Fai 3 picchetti in tutto | ✅ | 2 giorni in più. |
| 2 | Accogli 2 richieste dei Dudu | ✅ | Una nuova al giorno; la gratuita (tutti al lavoro preferito) non costa niente. Al posto di “Investi 👔”: con tutti i rami della Plancia al massimo sarebbe stato un vicolo cieco. |
| 3 · La serra unita | Porta il Morale dei Dudu a 80 | ✅ | Come sopra. |
| 3 | Chiudi 2 settimane della Serra in quota | ✅ | Con l’Epoca gli scioperi tengono metà produzione. |
| 3 | Rispondi bene a 2 domande del Consiglio | ✅ | Come al XI. |
| 4 · Lo striscione | Firma lo striscione (prezzo scalato + 12 👔) | ✅ | Prezzo base 8.000.000 €. |

Nessun requisito 🔴.

## Dal grado XX (fino alla Fase 5)

- Morale, scioperi, richieste e volantini restano; il picchetto davanti a Serre Globali anche, se lo striscione non è firmato.
- Epoche a giro come prima (indice `(grado − 16) % 5`).

## Sistemato in passato

- Nella Casa dei Dudu c’era un lampione della zona piantato in mezzo alla stanza (dalla v5.123.0): spostato fuori a (−20,6, 10,4).
