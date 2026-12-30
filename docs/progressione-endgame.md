# Progressione dopo l'Ascensione V — analisi e piano

> Documento di lavoro (dicembre 2026, gioco alla `v5.93.1`). Dati dei tester letti dal database in sola lettura e resi anonimi (P1…P8). Niente è stato modificato.

---

## 1. Cosa dicono i dati dei tester

8 salvataggi nel cloud (su 10 amici: 2 non hanno un account o non hanno mai salvato).

| Tester | Grado | Prestigio | Ore di gioco | Ore per Ascensione | Note |
|---|---|---|---|---|---|
| P1 | 🔱 IX | 0 | 20 | **~2,2** | 48 🪙 non spesi, 20 Benedizioni, 88/88 carte, rank fino a 34; Capo ma ancora **Mandato I, Stagione 1** |
| P2 | 🔱 IV | 0 | 16 | ~4 | 12 amici, 22 pezzi dell'Armadio, gioca quasi solo Slot e Padella |
| P3 | 🔱 III | 1 | 8 | ~2,7 | 502 lanci di Plinko nel giro in corso |
| P4 | 🔱 I | 2 | 12 | — | 745 giri di Roulette nel giro in corso |
| P5 | 🔱 I | 0 | 4 | ~4 | giorno 60, molti giochi diversi |
| P6 | — | 3 | 8 | — | |
| P7 | — | 2 | 2 | — | |
| P8 | — | 1 | 4 | — | |

**Cosa se ne ricava:**
1. **La prima parte funziona**: tutti arrivano al Prestigio 1–3 in poche ore e chi continua arriva all'Ascensione.
2. **Ogni Ascensione dopo la prima dura 2–4 ore** e diventa sempre più corta. P1 ha fatto 8 Ascensioni in circa 16 ore.
3. **Il Capo della Serra viene saltato**: P1 è Capo dal grado V ma non ha chiuso nemmeno la prima Stagione. Il Capo non serve per salire di grado e non dà niente al giro dell'Ascensione, quindi chi corre lo ignora.
4. **I punti 🪙 si accumulano**: P1 ha 48 🪙 fermi; tutto quello che può comprare l'ha già.
5. **Ognuno ripete un solo gioco** (Plinko, Roulette, Slot): conviene, e niente chiede di variare.

Limite dei dati: il salvataggio non tiene la storia (quando è stato fatto ogni Prestigio). Le ore per Ascensione sono medie. Vedi Fase 0.

---

## 2. Perché dopo il V ci si annoia (dalle formule)

| Sistema | Smette di crescere | Effetto |
|---|---|---|
| Richieste della storia (`storyScale`) | grado IV (×2,5 fisso) | dal IV al IX ogni giro chiede le stesse cose |
| Giorni minimi per Atto | non crescono mai; Reliquie ed Editti li tagliano | giro di ~23–28 giorni di gioco, sempre più veloce |
| Prove del Patron | IV (contatori ×2,5, rank fermi a 8/9) | le stesse 4 Prove a ogni grado |
| Mega-Acquisti | sempre gli stessi 4 | ricomprati uguali |
| Talenti (12 🪙) | presi verso il III | niente da scegliere |
| Reliquie (50 livelli + 5 Leggendarie) | piene verso VI–VII | la scelta a ogni Prestigio non conta più |
| Carte | tutti i set aperti all'Ascensione II | |
| Temi della casa, Armadio | II | |
| Obiettivi | V | |
| Rank dei giochi | perk fino al 10, massimo 32 al VI | oltre il 10 cresce solo la quota; Blackjack ~2,1× la puntata al rank 30 |
| Soldi | mai un limite | prezzi e premi crescono insieme; Crazy Time da solo copre gli obiettivi di vincita |
| Punti 🪙 | ~22 a giro, fino a ~37 | unica spesa: Benedizione (+5% fisso, nessuna decisione) |
| **Capo della Serra** | **contenuto lungo: Stagione ≥ 21 giorni, Mandato ≥ 105 giorni** | **scollegato**: nessun 🪙, nessun effetto sull'Ascensione |

**La diagnosi in una riga:** dopo il V il giro dell'Ascensione è una ruota che gira sempre più veloce e sempre uguale. Il Capo, l'unico contenuto lungo e nuovo, corre su un binario a parte.

**Una coincidenza utile:** una Stagione del Capo dura almeno 21 giorni di gioco, un'Ascensione ad alto grado circa 23–28. Hanno già lo stesso ritmo: basta collegarle.

---

## 3. Principi del piano

1. **Prestigio 0–5 e Ascensione I–V restano come sono.** Si tocca solo quello che parte dal V e oltre, più correzioni piccole.
2. **Ogni grado deve portare qualcosa di nuovo da vedere**, non solo numeri più grandi.
3. **Una decisione vera a ogni giro** (cosa scegliere, cosa rischiare), non una spesa automatica.
4. **I sistemi già fatti si danno una mano**: Capo, amici, carte, quiz, Juve, Schedina, rank entrano nel giro dell'Ascensione.
5. **Il ritmo rallenta piano, non di colpo**: un'Ascensione ad alto grado intorno alle 4–6 ore, non 2.
6. **Niente cifre in UI senza `formatNum`, premi con `getScaledReward`/`getScaledPrice`, niente percentuali di probabilità.**

---

## 4. Piano a fasi

### Fase 0 — Correzioni e misure (piccola, subito)
- **Storia della progressione nel salvataggio**: `progressLog` con ore di gioco e giorno a ogni Prestigio, Ascensione, Stagione e Mandato chiusi. Serve per misurare il ritmo vero dei tester prima e dopo ogni fase.
- **Settimana del Capo dopo un Prestigio**: `capo.weekStart` resta mentre i giorni ripartono da 1; la settimana in corso può durare fino a ~10 giorni (stesso tipo di bug del quiz della `v5.93.1`). Rifarla sul giorno nuovo.
- **Quote oltre il rank 10**: tetto morbido alla crescita (il Blackjack non deve diventare l'unico gioco sensato). I rank alti diventano premi della Fase 4.
- **Cifre enormi**: dal grado IX–X alcuni prezzi superano il numero intero esatto di JavaScript. Controllo su salvataggio e classifica (arrotondare, mai `NaN`), prova con un salvataggio finto al grado XII.
- **Reliquie al massimo**: se tutte le proposte sono già al Lv.5, la scelta diventa 🪙 invece di andare persa.

### Fase 1 — La Serra entra nell'Ascensione (il cuore del piano)
Dal grado **V** in su:
- **Quinta Prova del Patron: "La Prova della Serra"** = chiudi una Stagione del Capo in questa Ascensione. Senza, non si sale di grado.
- **Il Mandato non aspetta più il grado**: finita la Stagione d'Oro, il Mandato dopo si apre subito (oggi serve un grado più alto, ma con la Prova il vincolo si gira).
- **Premi della Stagione verso il Patron**: 🪙 a fine Stagione (di più se chiusa senza richiami), e la scelta di una Reliquia.
- **Ritmo**: Stagione ≥ 21 giorni ≈ un'Ascensione ad alto grado. Il giro dura poco di più, ma ogni grado porta una Stagione nuova (Primavera → Estate → Autunno → Inverno → d'Oro, poi il Mandato dopo con il Dudu raro).
- Per chi è già oltre il V (P1): la Prova parte dalla Stagione in corso, niente blocchi retroattivi.

Risultato atteso: dal V in poi ogni grado ha una storia (la Stagione), un Dudu nuovo ogni tanto, il Consiglio, l'Ispettore. Tutto già fatto e già provato, ora con un motivo per giocarlo.

### Fase 2 — Ogni grado ha un'identità (Epoche) — fatta in v5.96.0
Gradi VI–X con nome, icona e una **regola del grado** (un modificatore obbligatorio, come un Patto ma uno per grado). Esempi da tarare:

| Grado | Nome | Regola del grado (esempio) | Premio |
|---|---|---|---|
| VI | L'Epoca del Mare | le vacanze valgono doppio per la storia, ma costano di più | tema della casa "Darsena di Viareggio", aura blu |
| VII | L'Epoca dei Dudu | i Dudu producono di più, l'Ispettore passa più spesso | titolo, Armadio "Divisa d'Oro della Serra" |
| VIII | L'Epoca della Friggitora | piatti più ricchi, la Friggitora cambia idea più spesso | tema "Trattoria Stellata", pet |
| IX | L'Epoca del Polpo | PolpoCoin più mosso, Torneo del Polpo ogni settimana | aura viola, vernice Jeep |
| X | L'Epoca del Re | Corte sempre aperta, Consiglio più duro | trono 3D al massimo, titolo "Re dei Re" |
| XI+ | Epoche a giro | regola pescata tra quelle passate, combinate a due | cornici e titoli con il numero |

Più: obiettivi per VI, VIII, X, per Stagioni e Mandati; aura 3D che cambia colore a ogni grado (visibile anche agli amici online).

### Fase 3 — Prove a rotazione e Mega-Acquisti nuovi — fatta in v5.97.0
- Dal VI: **2 Prove fisse + 2 pescate** da un elenco di ~16 che usa tutti i sistemi:
  amici a Lv.5, un Set d'Oro di carte, quiz della sera vinto, Tredici alla Schedina, Scudetto della Juventus del Berò, RLCS, Gran Maestro in un gioco, serie 🔥 da 25, Crazy Time senza scarti, Triplete di fila, ecc.
- **Varietà dei giochi**: una Prova pescata chiede sempre giochi che hai giocato meno (contro il "solo Plinko").
- **Difficoltà**: `storyScale` continua a salire piano oltre il IV (per esempio +5% a grado, con tetto alto), così il giro non si accorcia ancora.
- **Mega-Acquisti di secondo livello** dal VI (Yacht → Flotta, Ristorante → Catena, ecc.): vantaggio nuovo e un oggetto 3D in casa.

### Fase 4 — Cose su cui spendere i 🪙 — fatta in v5.98.0
- **Costellazione del Patron** (dal VI): secondo albero con nodi che si escludono a coppie (per esempio "Serra o Sala Giochi"), cambiabile a ogni Ascensione. Una scelta vera a ogni giro.
- **Reliquie Lv.6–10** dal VI e **Reliquie Mitiche** (una per Epoca).
- **Rank Gran Maestro**: ai rank 15, 20, 25, 30 un premio per gioco (cornice, titolo, effetto, una comodità come la Raffica ×20). Non più quota.
- La Benedizione resta come pozzo infinito.

### Fase 5 — Lungo termine e gruppo (facoltativa) — fatta in v5.99.0
- Classifica per grado e per Mandato (oggi la classifica guarda soprattutto i soldi, che crescono con l'economia).
- Sfida della settimana uguale per tutti (seme del server, già esiste `weekly_seed`).
- La Corte del Re: premi per chi va a trovare un Re online.

---

## 5. Ordine consigliato e misure di successo

| Ordine | Fase | Grandezza | Perché prima |
|---|---|---|---|
| 1 | Fase 0 | piccola | serve per misurare il resto, e chiude due bug |
| 2 | Fase 1 | media | dà subito contenuto vero dal V, riusando il Capo già fatto |
| 3 | Fase 2 | media | identità e premi visibili, poco rischio |
| 4 | Fase 3 | media-grande | varietà dentro il giro |
| 5 | Fase 4 | grande | profondità per chi è oltre il X |
| 6 | Fase 5 | a scelta | |

**Come capire se funziona** (con il `progressLog` della Fase 0):
- ore per Ascensione dal VI in poi: da ~2 a 4–6;
- Stagioni del Capo chiuse dai tester oltre il V: almeno una per grado;
- giochi diversi giocati per giro: in crescita;
- 🪙 non spesi a fine giro: vicino a zero.

**Cosa non tocca il piano:** Prestigio 0–5, Ascensione I–IV, tempi e quote dei minigiochi (a parte il tetto dei rank oltre il 10), guida del primo giorno.
