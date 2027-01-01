# L'Impero del Maffucci — Ascensione XI–XV

> Documento di lavoro (gennaio 2027, gioco alla `v5.117.0`). Dati dei tester letti dal database in sola lettura e resi anonimi. Seguito di `docs/progressione-endgame.md` (Fasi 0–5, chiuse in v5.99.0).

---

## 1. Dove siamo

Fino al grado X la progressione è scritta: Epoche VI–X, Prove a rotazione, Costellazione, Reliquie Mitiche, Gran Maestro, Capo della Serra con i Mandati. Dal XI c'è solo il "giro":
- stesse missioni del X, con `storyScale` ferma a ×1,5;
- Epoche a due regole ripescate (`getEpochFor`);
- Mandato III del Capo, con i testi da padrone (`byMandate[2]`) ma niente di nuovo.

Il Berò diventa **Il Maffucci** chiudendo 2 Mandati (`isCapoKing`). Dopo non c'è una storia.

## 2. Cosa dicono i dati (`progressLog`, dalla v5.94.0)

| Tester | Grado | Cosa si vede |
|---|---|---|
| T1 | XI, Prestigio 0, Mandato III | IX in ~110 minuti, X in ~120. Al XI resta al Prestigio 0 fino al giorno 210 e chiude 10 Stagioni in ~85 minuti (~12 minuti l'una): Il Maffucci dopo ~35 minuti dall'inizio del grado. Poi macina il Mandato III. |
| T2 | V | Ascensioni IV–V in ~3,5 ore l'una, Prestigi da 15–70 minuti. |
| altri | 0–III | pochi dati nel registro |

**Cosa se ne ricava:**
1. Il Capo è diventato il vero anello dell'endgame: le Stagioni si chiudono in fretta e restano l'unica cosa nuova.
2. Dopo Il Maffucci il Capo gira a vuoto: niente da comprare, niente storia.
3. Un'Ascensione ad alto grado dura ancora ~2 ore (obiettivo del piano di dicembre: 4–6).
4. Un salvataggio aveva `prestigeStars` 6: al Prestigio 5 il capitolo 5 chiuso lasciava rifare il Prestigio invece di ascendere. Corretto in v5.117.0 (`canPrestige` e tetto al caricamento).

## 3. La storia: l'Impero del Maffucci

Il padrone allarga l'impero, un acquisto per grado. Ogni grado ha un'Epoca fissa con una regola nuova, un acquisto da chiudere (la **Prova dell'Impero**, 3–5 capitoli come le Stagioni) e un pezzo della zona 3D.

| Grado | Epoca | Acquisto | Sistema (riusa il già fatto) | Premio |
|---|---|---|---|---|
| XI | 🏭 L'Epoca del Padrone | Il Maffucci intero | Plancia dell'Impero e Influenza 👔; le Stagioni dopo Il Maffucci danno Influenza | Attico del Padrone, titolo |
| XII | ⛽ L'Epoca dell'IP | Il distributore IP, con Marika socia | rendita settimanale dell'IP; Gratta d'Oro, lavaggio, benzina di famiglia, XP di Marika | vernice, pezzo dell'Attico |
| XIII | 🍳 L'Epoca della Friggitoria | Friggitorie in franchising in Versilia (un locale a capitolo) | piatto del locale dal menù del giorno (`DailyMenuSystem`): i piatti indovinati portano clienti | tema della casa, aura |
| XIV | ⚫⚪ L'Epoca della Juve | La Juventus del Berò al 100% | estende `JUVE_CLUB` (`LifeState`): Champions, stadio al massimo | Armadio, titolo |
| XV | 🏝️ L'Epoca della Versilia | La Versilia | serra di soli Dudu (20 Dudu, nessun umano: il sogno del Berò) e **finale** "Il Sogno di Vita del Berò" | titolo unico, Attico e trono al massimo, scena |

- **Regole delle Epoche XI–XV**: una nuova per acquisto, come `EPOCH_RULES` (effetti in GameState, da tarare). Esempio XI "Bilancio del Padrone": stipendi dei Dudu a settimana, ma le piante rendono soldi. Dal XVI il giro delle regole riparte (`(lv − 16) % 5`). Finché un grado non ha la sua Epoca resta quella a giro di oggi.
- **Prova dell'Impero** (dal XI, al posto della Prova della Serra): chiudi l'acquisto del grado. Chi arriva al XI senza essere Il Maffucci ha come primo capitolo "Diventa Il Maffucci". I 🪙 arrivano a fine acquisto, come `SERRA_TRIAL`.
- **Influenza 👔** (v5.117.0): `capo.influence`, data da `_capoSeasonClosed` quando sei già Il Maffucci (`EMPIRE_INFLUENCE` 1 a Stagione, 3 la d'Oro), recuperata una volta dal registro (`_ensureInfluenceRetro`). Si spende negli acquisti dell'Impero insieme ai soldi (`getScaledPrice`).
- **Finale al XV**: scena in `StoryEventModal`, titolo unico, `_logProgress('empire')`. Poi si continua all'infinito.

## 4. Zona 3D: l'Attico del Padrone

- Secondo piano degli uffici del Maffucci, con l'ascensore che c'è già (`UPSTAIRS`, `floorY`, collider con `floor: 2`), costruito solo con la zona (`_ensureMaffucci`).
- **Plancia dell'Impero**: mappa della Versilia su canvas che si accende a ogni acquisto, ridisegnata solo quando cambia qualcosa (0,1 ms); il punto in corso pulsa con un anello 3D, così la tela non va alla scheda video a ciclo.
- Fatto nella v5.118.0 (`entities/EmpireAttic.js`): porta d'oro sul muro Ovest del 1° piano (z −5) → Attico a `floorY` 7,95 (`Player.floorLevel` 2), pareti di vetro a Sud e a Est, scrivania del Padrone, insegna sul tetto, un piedistallo per acquisto (trofeo d'oro quando è tuo).
- Un pezzo d'arredo o trofeo per acquisto, solo emissivi, nessuna luce nuova.
- Un richiamo in casa: insegna del Maffucci in Camera.

## 5. Fasi

| Fase | Contenuto | Stato |
|---|---|---|
| 0 | Questo documento, tetto al Prestigio 5, Influenza dalle Stagioni dopo Il Maffucci | ✔️ v5.117.0 |
| 1 | `EmpireCatalog.js` (dati), `EmpireState.js` (`empireMethods` in GameState), salvataggio `empire` tenuto tra Prestigio e Ascensione, Prova dell'Impero, Epoca XI, Attico con la Plancia, app 🏛️ Impero (vista `empire` del MaffucciModal da `ui/EmpireView.js`), Da Fare, indizi in `QuestHints.js`. Missioni in `docs/missioni/ascensione-11.md` | ✔️ v5.118.0 |
| 2 | XII · L’IP di Marika: 4 capitoli (colazioni, Marika Lv.4, Gratta d’Oro, settimane, Consiglio), Epoca “Il Pieno dell’IP”, ramo ⛽ Pompe dell’IP, rendita ogni Lunedì, pompa d’oro nell’Attico. Missioni in `docs/missioni/ascensione-12.md` | ✔️ v5.119.0 |
| 3 | XIII · Le Friggitorie del Berò: 4 capitoli (piatti, Friggitora Lv.4, Triplete, settimane, Consiglio), Epoca “Il Franchising”, ramo 🍳 Locali in Versilia, incasso a ogni piatto indovinato (3 al giorno), padella d’oro nell’Attico. Missioni in `docs/missioni/ascensione-13.md` | ✔️ v5.120.0 |
| 4 | XIV · La Juve in Champions: 4 capitoli (51% delle quote, partite, stadio al livello 2, una vittoria, Juve al 100%, Plancia), Epoca “La Curva”, ramo 📣 Curva Sud, dividendi della Juve doppi per sempre, coppa d’oro nell’Attico. Missioni in `docs/missioni/ascensione-14.md` | ✔️ v5.121.0 |
| 5 | XV · Il Sogno di Vita del Berò: 4 capitoli (20 Dudu, Stagione, gite, Plancia, settimane, Consiglio), Epoca “Il Sogno”, ramo 🏖️ Stabilimenti della Versilia, finale con titolo per sempre e +5% di bonus passivo, ombrellone d’oro nell’Attico; dal XVI Epoche a giro con una regola dell’Impero. Missioni in `docs/missioni/ascensione-15.md` | ✔️ v5.122.0 |
| 6 | Archi dopo il XV, da progettare: 🔥 La Ribellione dei Dudu, 📈 Maffucci S.p.A. (il Maffucci in borsa contro i giganti), 🌙 Berò sulla Luna | idee |

Ogni fase è una versione a sé. Prima di ogni rilascio: analisi delle missioni del grado in `docs/missioni/ascensione-1x.md` (✅/🟡/🔴/⚠️ come gli altri file).

## 6. Come capire se funziona

- Minuti per grado e per acquisto dal `progressLog` (nuova voce `empire`).
- Influenza non spesa a fine grado: vicino a zero.
- Dopo Il Maffucci il Mandato III non è più l'unica cosa che si fa.

**Cosa non si tocca:** Prestigio 0–5, Ascensione I–X, tempi e quote dei minigiochi.
