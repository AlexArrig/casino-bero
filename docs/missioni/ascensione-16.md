# Missioni · Ascensione XVI (e dal XVII)

Gradi: ✅ dipende solo dal giocatore · 🟡 a fortuna ma già forzata · 🔴 può bloccare · ⚠️ bloccata da condizioni del giocatore (infortunio, mezzi, Sospetto).

**Epoca:** 📣 L’Epoca del Sindacato (v5.123.0), regola “Il Sindacato”: ogni sciopero risolto al picchetto, in persona, dà +1 👔 Influenza; i Dudu si stancano prima (Morale −1 in più al giorno, `fatigueExtra`).

## Storia, Prove del Patron, arco del Maffucci e Stagioni del Capo

Come al grado X (`ascensione-10.md`): stessa scala, stesse Prove a rotazione.

## Morale dei Dudu e scioperi (dal XVI, da Il Maffucci)

- `rebellion.morale` 0–100 (parte da 60). Ogni giorno chiuso −3 (−4 nell’Epoca del Sindacato), −1 in meno a ogni livello di 💶 Aumento: dal Lv.4 non scende più.
- Azioni nell’app 🌿 Serra: 🍕 Pizza (1 al giorno, `getScaledPrice(800)`, +8), ☕ Pausa (1 al giorno, produzione di oggi a metà, +15), 💶 Aumento (uno a settimana, fino al Lv.5, utili della settimana −6% a livello, +5), 🎉 Festa (una a settimana, 3 🎖️, +20).
- Da 70 in su: piante +10% (solo con `levels`, fuori dalla quota).
- Sciopero: a ogni nuovo giorno sotto 30 (sicuro a 0), o forzato dalla missione. Produzione dei Dudu a 0, quota della settimana × (7 − giorni di sciopero) / 7. Dopo 3 giorni senza trattare i Dudu tornano da soli (Morale 40).
- Si chiude al picchetto davanti alla serra (Dudu Uno al megafono, Morale almeno 55) o per telefono dall’app 🌿 Serra (Morale almeno 45, la Festa e la parola costano di più). Tre proposte: 💶 un Aumento subito, 🎉 la Festa pagata in euro, 🤝 la parola del Berò (👔).

## Prova della Ribellione · 📣 Il primo sciopero

Si chiude firmando l’accordo: +4 🪙 e la bacheca sindacale nella Casa dei Dudu. Misura su un salvataggio finto al XVI: prezzo 1,64 Bln €, 6 👔.

| Capitolo | Requisito | Grado | Perché / forzatura |
|---|---|---|---|
| 1 · I cancelli chiusi | Entra nella Casa dei Dudu | ✅ | Casetta rossa a Ovest della serra, oltre il furgone. ⚠️ Serve arrivare al Maffucci (mezzo o bus del Capo). |
| 1 | Morale dei Dudu a 60 | ✅ | Parte da 60; Pizza, Pausa e Festa lo rialzano subito. |
| 2 · Il picchetto | Risolvi uno sciopero al picchetto | 🟡 | Con la missione aperta lo sciopero parte con `questChance` 0,6 a ogni nuovo giorno (entro ~2 giorni). ⚠️ Bloccato in casa: lo sciopero si chiude per telefono, ma il requisito vuole il picchetto; con questa missione l’incidente col Liberty dura al massimo 7 giorni (`SCOOTER_CRASH_QUEST_KEYS` ha `reb_house` e `reb_picket`) e lo sciopero aspetta (se passano 3 giorni i Dudu tornano e con la missione ne parte un altro). |
| 2 | Offri 1 Pizza per tutti | ✅ | Una al giorno, prezzo scalato. |
| 3 · Si torna a lavorare | Chiudi 1 settimana della Serra in quota | ✅ | I giorni di sciopero sono tolti dalla quota. |
| 3 | Rispondi bene a 2 domande del Consiglio | ✅ | Come al XI. |
| 4 · L’accordo | Firma l’accordo (prezzo scalato + 6 👔) | ✅ | Prezzo base 5.000.000 €. Influenza dalle Stagioni e dai picchetti dell’Epoca. |

Nessun requisito 🔴.

## Dal grado XVII (fino alle Fasi 2–5)

- Morale e scioperi restano, senza Prova nuova: la Prova della Serra torna al posto della Prova dell’Impero.
- Epoche a giro come dal XVI nella v5.122.0 (indice `(grado − 16) % 5`).
