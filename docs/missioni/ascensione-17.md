# Missioni · Ascensione XVII (e dal XVIII)

Gradi: ✅ dipende solo dal giocatore · 🟡 a fortuna ma già forzata · 🔴 può bloccare · ⚠️ bloccata da condizioni del giocatore (infortunio, mezzi, Sospetto).

**Epoca:** 🤝 L’Epoca del Contratto (v5.124.0), regola “Il Contratto”: ogni livello di 💶 Aumento toglie il 30% in meno dagli utili della settimana (`raiseCutMult` 0,7: −4,2% a livello invece di −6%), ma la 🍕 Pizza per tutti costa il doppio (`pizzaPriceMult` 2).

## Storia, Prove del Patron, arco del Maffucci e Stagioni del Capo

Come al grado X (`ascensione-10.md`): stessa scala, stesse Prove a rotazione.

## Morale, scioperi e richieste

Morale e scioperi come al XVI (`ascensione-16.md`). Nuove dal XVII, e poi per sempre, le **📝 richieste dei Dudu** (`DUDU_DEMAND`): una alla volta nell’app 🌿 Serra, al massimo una nuova al giorno (`_rollDuduDemand` nel nuovo giorno; la prima arriva subito), mai la stessa due volte di fila. Accolta: Morale +10 e conta `demand`; rifiutata: Morale −8. Costano soldi scalati (caffè, tende, armadietti), 2 🎖️, 1 👔, la pausa di oggi, oppure niente (tutti al lavoro preferito).

## Prova della Ribellione · 🤝 Il contratto

Si chiude firmando il contratto: +4 🪙 e il contratto incorniciato nella Casa dei Dudu. Misura su un salvataggio finto al XVII: prezzo 3,93 Bln €, 8 👔.

| Capitolo | Requisito | Grado | Perché / forzatura |
|---|---|---|---|
| 1 · Il quaderno delle richieste | Aumento dei Dudu al Lv.2 | ✅ | Un Aumento a settimana; l’Aumento resta tra Prestigio e Ascensione, e al picchetto se ne può dare uno in più. Con il livello 0 servono 2 settimane. |
| 1 | Accogli 1 richiesta | ✅ | La prima richiesta arriva subito; se costa troppo si rifiuta e domani ne arriva un’altra. |
| 2 · La settimana serena | Chiudi 1 settimana con il Morale a 70 o più | ✅ | Contato al bilancio della Domenica (`_rebWeekReset`). Pizza, Festa, pausa e richieste accolte bastano a tenerlo su. |
| 2 | Fai 1 Festa in serra | ✅ | Una a settimana, 3 🎖️. |
| 3 · Il tavolo delle trattative | Accogli 3 richieste in tutto | ✅ | Una nuova al giorno. |
| 3 | Chiudi 2 settimane della Serra in quota | ✅ | I giorni di sciopero sono tolti dalla quota. |
| 3 | Rispondi bene a 2 domande del Consiglio | ✅ | Come al XI. |
| 4 · Il contratto | Firma il contratto (prezzo scalato + 8 👔) | ✅ | Prezzo base 6.000.000 €. |

Nessun requisito 🔴.

## Dal grado XVIII (fino alle Fasi 3–5)

- Morale, scioperi e richieste restano, senza Prova nuova: la Prova della Serra torna al posto della Prova dell’Impero.
- Epoche a giro come prima (indice `(grado − 16) % 5`).
