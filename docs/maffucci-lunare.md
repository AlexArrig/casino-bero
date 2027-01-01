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

### 🚀 Missile Maffucci (dal XXVII, v6.5.0)

- Circa 10 pezzi in fila (`MISSILE_PARTS`), uno a settimana, mai al mattino, pagati in euro scalati più 🎖️ o 👔.
- Si costruiscono al cantiere del Maffucci (+60 min), oppure dal telefono (+15 min) solo con un incidente, in malattia o senza mezzi.
- 10 pezzi (`MISSILE_PARTS`): rampa, torre e motori dal XXVII; serbatoi, primo e secondo stadio dal XXVIII; computer di bordo e capsula dal XXIX; scudo termico e paracadute dal XXX. Costano da 3 a 15 milioni € base scalati più 2 🎖️ (le Medaglie arrivano a 2 a settimana).
- Ogni pezzo alza il valore di Maffucci S.p.A. di 220 unità (`MISSILE.companyValuePerPart`), e quindi il patrimonio del Berò. In prova, con 3 pezzi: dal 36° al 9° posto in 3 settimane.
- **Sistemato nella Fase 3 (v6.6.0):** con 6 pezzi il 1° posto chiedeva un calore di ~0,44 (circa tre mesi di soli scandali). La spinta sono le interviste in copertina.

### 🥇 Il 1° posto e le interviste (dal XXVIII, v6.6.0)

- **Intervista in copertina:** una a settimana dal telefono, mai al mattino, 1.500.000 € base scalati e 45 minuti. Ogni intervista alza il valore del marchio Maffucci di 500 unità (`RICH_INTERVIEW.brandValue`), che entrano nel valore di Maffucci S.p.A. come i pezzi del missile.
- **1° posto:** la prima volta che il Berò arriva in cima, titolo per sempre 🥇 L’uomo più ricco del mondo (`rich_first`) e una scena. La Prova del XXVIII lo chiede, ma il titolo arriva anche prima se ci si arriva prima.
- **Ritmo misurato:** dal 9° al 1° posto in 25 giorni (con 6 pezzi e 4 interviste), capitoli chiusi il 25° giorno, 13 👔 dall’arco con la regola della Copertina.

### 🧑‍🚀 Dudu astronauti (dal XXIX, v6.7.0)

- **Equipaggio:** Dudu Uno più 2 Dudu della Serra, scelti nell’app 🚀 Luna. Si può cambiare quando si vuole: i livelli restano al Dudu.
- **Addestramento:** una sessione al giorno al banco dell’istruttore del centro di addestramento (+30 min), in videochiamata solo con un incidente, in malattia o senza mezzi (+15 min). Sale l’astronauta più indietro, fino al livello 5.
- **Bonus:** +1% di piante a livello dell’equipaggio (fino a +15%), solo con `levels`, fuori dalla quota.
- **Influenza:** +1 👔 a livello salito, fino a 2 a settimana. Da primo in classifica, anche l’intervista in copertina vale +1 👔: i sorpassi sono finiti e l’arco ha ancora la sua fonte.
- **Ritmo misurato:** capitoli in 14 giorni, 10 👔 in 3 settimane, anche addestrando un giorno sì e uno no.

### 🌕 Il lancio e la Luna (XXX, v6.8.0)

- **Finale:** la firma dell’ultima Prova (pulsante «Lancia») fa partire il Missile Maffucci dalla rampa del Maffucci: conto alla rovescia, fiamme, fumo, telecamera che sale col missile, dissolvenza. Si può saltare.
- **La Luna:** una zona a parte, costruita al primo lancio e lontana da tutto. Suolo coi crateri, stelle, la Terra nel cielo, il modulo con la capsula, la bandiera del Maffucci, il geranio lunare sotto la cupola e i tre Dudu astronauti. Niente luci nuove: 93 oggetti, 1,15 ms di disegno.
- **Gravità bassa:** 4 invece di 18, salti di quasi 5 metri (3 secondi in aria).
- **Stato:** sulla Luna il Berò è come al Maffucci: niente Babbo, INPS né eventi. La capsula riporta al piazzale della base di lancio; dormendo ci si risveglia a casa.
- **Premi:** titolo 🌕 Il Berò della Luna e +5% di bonus passivo fuori dal tetto, per sempre.
- **Gite:** dopo il finale, una gita sulla Luna al giorno, partenza entro le 18:00, 3 ore, dalla rampa o dall’app 🚀 Luna.
- **Influenza al XXX:** le fonti sono le interviste da primo in classifica e i dividendi (~6 👔 in 3 settimane): il lancio costa 6 👔.

## Filo della storia

| Grado | Prova | Epoca fissa (regola) | Pezzo in 3D |
|---|---|---|---|
| XXVI | 💰 La classifica dei più ricchi | 💰 «I Paperoni»: gli scandali dei rivali pesano il doppio, ma la Domenica i rivali crescono il doppio | copertina incorniciata nella Sede (muro Est) |
| XXVII | 🌕 Nasce Maffucci Lunare | 🏗️ «Il Cantiere»: i pezzi costano metà delle Medaglie, ma un’ora di lavoro in più | base di lancio a Est del parcheggio: piazzale, cantiere, rampa, torre e missile a pezzi |
| XXVIII | 🥇 L’uomo più ricco del mondo (titolo per sempre) | 📰 «La Copertina»: ogni rivale superato vale +1 👔 in più, ma la Domenica i rivali crescono il doppio | serbatoi, primo e secondo stadio; cartellone d’oro alla base di lancio |
| XXIX | 🧑‍🚀 Gli astronauti | 🧑‍🚀 «L’Addestramento»: ogni sessione vale due livelli, ma dura il doppio | centro di addestramento a Sud della base: centrifuga, hangar, astronauti col casco |
| XXX | 🚀 Il Missile Maffucci (finale: lancio e Luna camminabile) | 🌕 «La Luna»: i Dudu fanno +10% di piante, ma i pezzi costano una volta e mezza | il lancio e la Luna |

**Dal XXXI:** giro delle Epoche con `k = grado − 31`: una regola di sempre più, a turno, una dell’Impero, della Ribellione, della S.p.A. o della Luna. La lista della Luna ha solo regole ancora vive dopo il finale: «La Luna» (+10% di piante) e «La Gita» (+1 👔 a gita sulla Luna, fino a 2 a settimana, ma il viaggio dura il doppio). Né «Il Cantiere» né «La Copertina» né «L’Addestramento» entrano: dopo il finale non farebbero niente. Torna la Prova della Serra.

## Codice

- `src/game/LunarCatalog.js`: solo dati. Contiene `MOON_MIN_ASCENSION` 26, `RICH_LIST`, `RICH_RIVALS`, `RICH_SCANDALS` e `MOON_TRIALS` (`arc: 'moon'`).
- `src/game/LunarState.js`: `sanitizeMoon` e `moonMethods`.
  - `isMoonOpen` = grado ≥ 26 e Presidente.
  - `getRichWorth`, `getMoonStatus`, `_moonRankSync`, `_moonNewDay` (dal nuovo giorno dopo `_spaNewDay`), `_moonCloseWeek` (da `_capoCloseWeek` dopo `_spaCloseWeek`), `enterMoonApp`, `devMoonWeek`.
- `src/ui/LunarView.js`: vista `moon` del `MaffucciModal`, aperta dall’app 🚀 Luna e dai pulsanti nella Borsa e nell’Impero.
- Requisiti `kind: 'richRank'` e `kind: 'missile'` in `_empireReq`; indizi `moon_*` in `QuestHints.js`.
- `src/game/entities/LunarBase.js` (v6.5.0): `buildLunarBase(zone, root)` da `buildMaffucciLife` → `zone._lunarBase` { `sync`, `update`, `pieces` }; `LUNAR_BASE` = piazzale x 18–34, z 22–38 (locali), rampa a (27, 31), torre a x 32,2, baracca del cantiere a (21,5, 35) interagibile `lunar_site` → `onLunarSite` → `buildMissilePart()`; entrare nel piazzale → `onLunarBase` → `enterLunarBase()` (stat `moonSite`). 77 oggetti, ~0,2 ms di disegno guardandola dal parcheggio.

- `src/game/entities/MoonZone.js` (v6.8.0): la Luna, `MOON_ORIGIN` x −3000; `World._ensureMoon`, `isOnMoon`, `startMoonLaunch`/`updateMoonLaunch`/`skipMoonLaunch`/`getLaunchHud`; in `main.js` `runMoonLaunch`, `leaveMoonToVersilia`, gravità a ogni fotogramma.

## Fasi

| Fase | Versione | Contenuto | Stato |
|---|---|---|---|
| 0 | con la 1 | questo documento | ✔️ v6.4.0 |
| 1 | v6.4.0 | XXVI: classifica, patrimonio, rivali, 👔 dei sorpassi, app 🚀 Luna, copertina, Epoca «I Paperoni», Prova | ✔️ v6.4.0 |
| 2 | v6.5.0 | XXVII: Maffucci Lunare, missile a pezzi, rampa e torre, «Il Cantiere» | ✔️ v6.5.0 |
| 3 | v6.6.0 | XXVIII: 1° posto e titolo, interviste, stadi in 3D, cartellone d’oro, «La Copertina» | ✔️ v6.6.0 |
| 4 | v6.7.0 | XXIX: Dudu astronauti, addestramento, centrifuga, «L’Addestramento» | ✔️ v6.7.0 |
| 5 | v6.8.0 | XXX: conto alla rovescia, lancio, Luna camminabile, finale, giro dal XXXI | ✔️ v6.8.0 |
