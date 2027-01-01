# Missioni · Ascensione XIII

Gradi: ✅ dipende solo dal giocatore · 🟡 a fortuna ma già forzata · 🔴 può bloccare · ⚠️ bloccata da condizioni del giocatore (infortunio, mezzi, Sospetto).

**Epoca:** 🍳 L’Epoca delle Friggitorie (v5.120.0), regola “Il Franchising”: ogni piatto indovinato dà +1 👔 Influenza, fino a 2 a settimana; i Power-Up costano la metà in più (`getPowerUpPrice` × 1,5). I Power-Up non servono a nessuna missione.

## Storia, Prove del Patron, arco del Maffucci e Stagioni del Capo

Come al grado X (`ascensione-10.md`): stessa scala, stesse Prove a rotazione.

## Prova dell’Impero · 🍳 Le Friggitorie del Berò

Si chiude comprando le Friggitorie: +4 🪙 e l’**incasso dei locali** per sempre (`getFranchiseIncome` = `getScaledReward(2.500)` × Locali in Versilia, a ogni piatto indovinato, fino a 3 al giorno in `todayFlags.franchiseToday`, da `_empireOnMealWin` in `placeMealBet`). Misura su un salvataggio finto al XIII: prezzo 205 Mld €, incasso 141 Mln € a piatto con 2 livelli di Locali.

| Capitolo | Requisito | Grado | Perché / forzatura |
|---|---|---|---|
| 1 · Il primo locale a Viareggio | Indovina 8 piatti della Friggitora (le serie contano di più) | 🟡 | Forzata: con `emp_mealWin` un piatto sbagliato diventa giusto nel 35% dei casi (`getMealQuestLuck`) e il menù non spinge i piatti mai visti (`_mealGuessQuestActive`). Si ferma se la Friggitora è via o la cucina è rotta (si chiama il Sandro). |
| 1 | Porta la Friggitora al Lv.4 | ✅ | 18 di esperienza a piatto indovinato; l’esperienza resta dall’Ascensione. |
| 2 · La ricetta della casa | Fai 1 Triplete | 🟡 | Forzata: con `emp_triplete` la spinta sale al 60%, come la missione della storia. |
| 2 | Investi 2 👔 Influenza nella Plancia | ✅ | Influenza dalle Stagioni e dai piatti dell’Epoca. |
| 3 · Il franchising | Chiudi 2 settimane della Serra in quota | ✅ | Quota normale. |
| 3 | Rispondi bene a 2 domande del Consiglio | ✅ | Come al XI. |
| 4 · Le insegne si accendono | Compra le Friggitorie (prezzo scalato + 7 👔) | ✅ | Prezzo base 5.000.000 €. |

Nessun requisito 🔴.
