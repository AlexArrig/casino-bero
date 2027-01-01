# Missioni · Ascensione XI

Gradi: ✅ dipende solo dal giocatore · 🟡 a fortuna ma già forzata · 🔴 può bloccare · ⚠️ bloccata da condizioni del giocatore (infortunio, mezzi, Sospetto).

**Epoca:** 🏭 L’Epoca del Padrone (v5.118.0), regola “Bilancio del Padrone”: le settimane della Serra in quota rendono il doppio e danno +1 👔 Influenza, ma la quota sale di un quinto (`quotaMult` 1,2). Tocca solo le missioni del Capo (settimane in quota).

## Storia, Prove del Patron, arco del Maffucci e Stagioni del Capo

Come al grado X (`ascensione-10.md`): stessa scala (`storyScale` ferma a ×1,5 oltre il X), stesse Prove a rotazione. Cambia solo la quota delle settimane del Capo (+20%, vedi sotto).

## Prova dell’Impero · 🏭 Il Maffucci (al posto della Prova della Serra)

Dal grado XI la quinta Prova è quella dell’Impero (`getSerraTrialStatus` → `getEmpireTrialStatus`), solo nei gradi con un acquisto (al XII, finché non c’è la Fase 2, torna la Prova della Serra). Si chiude comprando il Maffucci: +4 🪙.

| Capitolo | Requisito | Grado | Perché / forzatura |
|---|---|---|---|
| 1 · Il Padrone sei tu | Diventa Il Maffucci (2 Mandati chiusi) | ✅ | Già fatto da chi arriva al XI da Il Maffucci (il capitolo passa da solo al caricamento e alla promozione). Chi non lo è ancora chiude le Stagioni: tutte azioni sue. |
| 2 · Le chiavi dell’Attico | Sali all’Attico del Padrone | ⚠️ | Serve andare al Maffucci (un mezzo). Con questa missione l’incidente col Liberty dura 7 giorni invece di 30 (`SCOOTER_CRASH_QUEST_KEYS`). |
| 2 | Guarda la Plancia dell’Impero | ⚠️ | Stessa cosa: la Plancia sta nell’Attico (aprire l’app non conta). |
| 3 · Il Bilancio del Padrone | Chiudi 3 settimane della Serra in quota | 🟡 | La quota è +20% per l’Epoca. Misura su un salvataggio da Mandato IV: 7 × produzione del giorno = 1,21 × la quota con i livelli dei Dudu (1,14 senza). Aiutano i livelli dei Dudu, il ramo 🌿 della Plancia (+2% a livello, fuori dalla quota) e i giorni in ufficio. La previsione 🔮 dell’app Serra dice se la settimana ce la fa. |
| 3 | Investi 3 👔 Influenza nella Plancia | ✅ | L’Influenza la danno le Stagioni chiuse da Il Maffucci (1, d’Oro 3) e ogni settimana in quota in quest’Epoca (+1). Chi aveva già Stagioni da Il Maffucci l’ha ricevuta con la v5.117.0. |
| 4 · Il Consiglio d’Amministrazione | Chiudi 1 Stagione del Capo | ✅ | Azioni del giocatore (come la vecchia Prova della Serra). |
| 4 | Rispondi bene a 2 domande del Consiglio | ✅ | Consiglio ogni Domenica, aperto anche in Primavera dal Mandato II. Conta ogni domanda vinta (`answerCapoCouncil`), non serve il 3 su 3. |
| 5 · Il Maffucci è tuo | Compra il Maffucci (prezzo scalato + 5 👔) | ✅ | Prezzo base 5.000.000 € con `getScaledPrice`, come i Mega-Acquisti del Patron; al XI le settimane in quota rendono il doppio. I premi dei capitoli 1–4 aiutano. |

Nessun requisito 🔴. Nuovi requisiti dell’Impero: aggiungerli qui, al riepilogo e in `QuestHints.js`.
