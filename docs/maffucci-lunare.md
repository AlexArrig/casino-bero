# 🌕 Maffucci Lunare — Ascensione XXVI–XXX

Dopo Maffucci S.p.A. (XXI–XXV) il Berò è **Presidente di Maffucci S.p.A.**: MAFF è nell’S&P 500 e Serre Globali è del Maffucci. Nel nuovo arco il Berò diventa l’uomo più ricco del mondo, il Maffucci diventa un’azienda lunare e, al XXX, il Berò va sulla Luna con il **Missile Maffucci**.

Lo schema è quello dei tre archi di prima: una Prova per grado, un’Epoca fissa per grado, il finale al XXX e il giro delle Epoche dal XXXI.

## Tono e regole fisse

- **Cornice reale:** la Luna, il Mare della Tranquillità, la Terra vista dalla Luna e il primo allunaggio sono storia pubblica e si possono citare, ma solo come cornice.
- **Niente nomi veri:** mai persone, aziende, riviste o agenzie spaziali vere. La classifica è «la classifica dei più ricchi del mondo», con 20 rivali inventati e comici. Il missile parte dal Maffucci, in Versilia.
- **Cosa si mostra:** in UI niente probabilità. Posizione e patrimonio invece sì, perché sono dati del gioco.
- **I Dudu:** restano soci alla pari, e gli astronauti sono loro.
- **Influenza:** un arco che spende 👔 ha la sua fonte di 👔 (regola della v6.3.1). Qui la fonte sono i sorpassi in classifica, +1 👔 l’uno, fino a 2 a settimana. A questi si aggiungono i dividendi di MAFF (+1 👔 l’uno).

## Sistemi

### 💰 Classifica dei più ricchi (dal XXVI, v6.4.0)

- **Unità:** un’«unità» di patrimonio vale `getScaledPrice(RICH_LIST.unitBase)`, così la classifica segue la scala del grado.
- **Patrimonio:** saldo + quote di MAFF × il valore di Maffucci S.p.A. (800 unità con MAFF a 100) + gli acquisti e le firme fatti, al prezzo base.
- **Posizione:** ⌈(`top` × calore / patrimonio)²⌉, con `top` 4.500 e un massimo di 999. I rivali con un nome sono i primi 20; oltre il 20° posto la posizione è una stima.
- **Calore:** sale dell’1% ogni Domenica (i rivali crescono). Con una missione sulla classifica scende dello 0,8% al giorno, perché un rivale ha uno scandalo (testo in `RICH_SCANDALS`). Non scende mai sotto 0,4: è la forzatura contro i vicoli ciechi.
- **Posizione migliore:** i requisiti usano `moon.bestRank`, che non peggiora mai, anche spendendo.
- **Influenza:** +1 👔 per ogni rivale con un nome superato e per ogni tacca passata (95, 90, … 25), fino a 2 a settimana (`moon.passWeek`).

### 🚀 Missile Maffucci (dal XXVII, Fase 2)

- Circa 10 pezzi in fila (`MISSILE_PARTS`), uno a settimana, mai al mattino, pagati in euro scalati più 🎖️ o 👔.
- Si costruiscono al cantiere del Maffucci (+60 min), oppure dal telefono (+15 min) solo con un incidente, in malattia o senza mezzi.
- **Da sistemare nella Fase 2:** dai primi 10 in su la classifica sale troppo piano con le sole quote di MAFF. Ogni pezzo del missile alzerà anche il valore dell’azienda.

### 🧑‍🚀 Dudu astronauti (dal XXIX, Fase 4)

- Equipaggio: Dudu Uno più 2 Dudu della Serra.
- Una sessione di addestramento al giorno, +1 livello, fino al livello 5.
- +1% di produzione a livello, solo con `levels`.

## Filo della storia

| Grado | Prova | Epoca fissa (regola) | Pezzo in 3D |
|---|---|---|---|
| XXVI | 💰 La classifica dei più ricchi | 💰 «I Paperoni»: gli scandali dei rivali pesano il doppio, ma la Domenica i rivali crescono il doppio | copertina incorniciata nella Sede (muro Est) |
| XXVII | 🌕 Nasce Maffucci Lunare | 🏗️ «Il Cantiere» | rampa e torre al Maffucci |
| XXVIII | 🥇 L’uomo più ricco del mondo (titolo per sempre) | 📰 «La Copertina» | primo e secondo stadio |
| XXIX | 🧑‍🚀 Gli astronauti | 🧑‍🚀 «L’Addestramento» | centro di addestramento con la centrifuga |
| XXX | 🚀 Il Missile Maffucci (finale: lancio e Luna camminabile) | 🌕 «La Luna» | la Luna |

**Dal XXXI:** giro delle Epoche con `k = grado − 31`, con una lista della Luna in `LATE_RULE_LISTS` che contiene solo le regole ancora vive dopo il finale. Torna la Prova della Serra.

## Codice

- `src/game/LunarCatalog.js`: solo dati. Contiene `MOON_MIN_ASCENSION` 26, `RICH_LIST`, `RICH_RIVALS`, `RICH_SCANDALS` e `MOON_TRIALS` (`arc: 'moon'`).
- `src/game/LunarState.js`: `sanitizeMoon` e `moonMethods`.
  - `isMoonOpen` = grado ≥ 26 e Presidente.
  - `getRichWorth`, `getMoonStatus`, `_moonRankSync`, `_moonNewDay` (dal nuovo giorno dopo `_spaNewDay`), `_moonCloseWeek` (da `_capoCloseWeek` dopo `_spaCloseWeek`), `enterMoonApp`, `devMoonWeek`.
- `src/ui/LunarView.js`: vista `moon` del `MaffucciModal`, aperta dall’app 🚀 Luna e dai pulsanti nella Borsa e nell’Impero.
- Requisito `kind: 'richRank'` in `_empireReq`; indizi `moon_*` in `QuestHints.js`.

## Fasi

| Fase | Versione | Contenuto | Stato |
|---|---|---|---|
| 0 | con la 1 | questo documento | ✔️ v6.4.0 |
| 1 | v6.4.0 | XXVI: classifica, patrimonio, rivali, 👔 dei sorpassi, app 🚀 Luna, copertina, Epoca «I Paperoni», Prova | ✔️ v6.4.0 |
| 2 | v6.5.0 | XXVII: Maffucci Lunare, missile a pezzi, rampa e torre, «Il Cantiere» | |
| 3 | v6.6.0 | XXVIII: 1° posto e titolo, stadi in 3D, «La Copertina» | |
| 4 | v6.7.0 | XXIX: Dudu astronauti, addestramento, centrifuga, «L’Addestramento» | |
| 5 | v6.8.0 | XXX: conto alla rovescia, lancio, Luna camminabile, finale, giro dal XXXI | |
