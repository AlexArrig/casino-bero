# 🌅 Il Risveglio — dopo l’Ascensione XXX

Maffucci Lunare finisce col Berò sulla Luna. Il gioco si chiama *Il Sogno di Vita del Berò*: sulla Luna il Berò si addormenta sotto la Terra e si sveglia nel suo letto, al giorno 1, con la Friggitora che urla. Era tutto un sogno.

È un **reset totale e facoltativo**, e il reset è il finale della storia. Chi non vuole svegliarsi continua coi gradi a giro come prima.

## Tono e regole fisse

- Il sogno è del Berò: niente spiegazioni «tecniche», niente colpi di scena tristi. Si ride, e ci si ricorda.
- I minigiochi e i loro RTP non si toccano: né i Ricordi né i Sogni strani cambiano le quote.
- Niente probabilità in UI. Cifre con `formatNum`, prezzi con `getScaledPrice`, premi con `getScaledReward`.
- Ogni cosa che cambia le missioni (Sogni strani, déjà‑vu) va controllata contro i vicoli ciechi, come in `docs/missioni/riepilogo.md`.

## Cosa si azzera e cosa resta

**Resta:**
- la memoria del Berò: `dream` (risvegli, Ricordi, déjà‑vu, Sala dei Sogni);
- obiettivi e titoli (col titolo nuovo 🌅 Il Berò che si è svegliato);
- l’Armadio: tutto quello che hai e che indossi, e l’armadio stesso;
- record personali, tempo di gioco, miglior serie di vincite, registro dei progressi;
- Calendario e sfide del giorno (seguono i giorni veri), Posta letta, preferenze della Radio, impostazioni.

**Si azzera tutto il resto:** saldo (150 €) e giorno 1, gradi e Prestigio, Talenti e Punti Patron, Leggenda, Costellazione, Gran Maestro, il Maffucci e il Capo, Impero, Ribellione, S.p.A. e Luna, NPC e amici, Ricettario, Carte, rank dei giochi, mezzi, Perk, Temi della Casa. La guida del primo giorno resta chiusa.

**Rete di sicurezza:**
- il Risveglio si fa solo dalla Luna, dal lettino accanto al modulo;
- riepilogo e conferma in due passi;
- prima del reset, copia del salvataggio in `localStorage` (`casino_bero_dream_backup_v1`), recuperabile a mano;
- il cloud riceve subito il salvataggio nuovo, come dopo un’Ascensione.

## Sistemi

### 🌅 Il Risveglio (v6.9.0)

- `gameState.dream` = { count, memories, spent, perks, hall, runDays, runPlay0 }, dentro ogni `kept`.
- `canAwaken()`: grado ≥ 30, Missile partito, sulla Luna.
- Ricordi del giro: 10 + 2 per ogni grado oltre il XXX (al massimo +20).
- Sala dei Sogni: mensola sul muro Sud della Camera, accanto allo specchio, con una palla di neve lunare per ogni sogno finito; toccandola si apre l’elenco (giorni, tempo di gioco, grado raggiunto, Ricordi).
- Sequenza: dissolvenza sulla Luna, reset, Camera al giorno 1, mattino, poi la scena «Era tutto un sogno».

### 💭 Ricordi e déjà‑vu (v6.10.0)

Fatto così (costi in Ricordi per livello):

| Déjà‑vu | Livelli | Effetto |
|---|---|---|
| 💶 Salvadanaio del sogno | 3 · 6 · 10 | +50 / 100 / 200% di soldi di partenza a ogni giro nuovo |
| 📖 Storia già vista | 4 · 7 · 11 | giorni minimi dei capitoli −10 / 20 / 30% |
| 🎮 Mani che ricordano | 4 · 7 · 11 | rank dei giochi dal 10 / 20 / 30% delle partite del sogno prima |
| 🛵 Chiavi nel cassetto | 4 | Liberty dal giorno 1 (anche dopo Prestigio e Ascensione) |
| 🤝 Facce note | 5 · 8 | amici già conosciuti / al Lv.2 |
| 📒 Sapori già sentiti | 6 | il Ricettario ricorda i piatti del sogno prima |
| 🃏 Carte in tasca | 5 · 8 | 1 / 3 copie di ogni carta |
| 🌿 La serra la conosco | 8 | arco del Maffucci dal grado III |

Tutto al massimo costa 101 Ricordi (un Risveglio ne dà 10–30). Quelli d’inizio giro valgono dal Risveglio dopo, o subito se comprati nella prima settimana del sogno.

Idea di partenza:

Circa 8 vantaggi permanenti a livelli, pagati in Ricordi, che accorciano il giro senza toccare le quote: indizio in più sul primo pasto, soldi di partenza, giorni dei capitoli più corti, rank dei giochi che ripartono in parte, Liberty in garage dal giorno 1, amici già conosciuti, arco del Maffucci che apre prima, una carta a set. Obiettivo: un giro coi déjà‑vu al massimo dura tra metà e due terzi del primo.

### 🌀 Sogni strani (v6.11.0)

Fatto così: si scelgono nel riepilogo del Risveglio e valgono per tutto il sogno dopo; i Ricordi di quel sogno sono × (1 + somma dei pesi).

| Sogno strano | Peso | Effetto |
|---|---|---|
| 👨 Il Babbo sempre in casa | +25% | Babbo tre volte più spesso, non si arrende dal Prestigio 4 |
| 🧾 Bollette pazze | +20% | bollette della corrente e bollo della Jeep doppi |
| 💸 Il Negozio caro | +15% | Power-Up ×1,5 |
| 🕵️ Sospetto a mille | +20% | aumenti del Sospetto del Capo ×1,5 |
| 🐙 Polpo nervoso | +15% | PolpoCoin si muove ×1,5 |
| ✊ Dudu permalosi | +20% | fatica del Morale +1 al giorno (dal XVI) |
| 📖 Sogno lungo | +25% | giorni minimi dei capitoli +25% |
| 🏖️ Vacanze care | +15% | vacanze e gite ×2 |

Tutti insieme: Ricordi ×2,55. Missioni: nessun vicolo cieco nuovo (il Sospetto al massimo si abbassa col turno in serra; le altre regole rendono solo le cose più care o più lente). «La Friggitora in ferie», «Solo Liberty» e «Sonno pesante» sono rimasti fuori: la Sala VIP chiede la Jeep e la nanna anticipata rischia di tagliare le serate (Juve, quiz del Giovedì).

Idea di partenza:

Modificatori scelti al Risveglio, per tutto il giro, che moltiplicano i Ricordi del giro dopo: la Friggitora in ferie, il Babbo sempre in casa, solo Liberty, bollette pazze, sonno pesante, Sospetto a mille, Polpo nervoso, Dudu permalosi. Mai sulle quote dei minigiochi; ognuno controllato sulle missioni.

### 🧠 Il mondo si ricorda (v6.12.0)

Fatto così: una riga «💭» in più (diversa dopo 1, 2 e 3+ risvegli) nelle scene: intro degli Atti, chiamata del Maffucci, promozione a Capo Operaio (Dudu Uno), primo sciopero, campanella di Wall Street, primo posto in classifica, arrivo sulla Luna, finali di Impero, Cooperativa e S.p.A., e al tavolo dei piatti con la Friggitora. Cartolina «Saluti dalla Luna!» col numero del sogno sopra la Sala dei Sogni.

Idea di partenza:

Dal secondo giro cambiano testi e scene chiave (campo `deja` accanto al testo di sempre): apertura del giorno 1, Cap.1 degli Atti, la Friggitora, Dudu Uno, la promozione a Capo, il primo sciopero, la campanella di Wall Street, il primo lancio, i finali degli archi. In Camera compare una cartolina della Luna.

### ✨ Il Sogno Lucido (v6.13.0)

Fatto così: dal terzo risveglio l’app 💭 Sogni si apre sul Sogno Lucido; tre finali (🌙 resto nel sogno, ☀️ mi sveglio davvero, 🚀 porto la Friggitora sulla Luna), una volta sola, titolo ✨ Il Berò Lucido. Classifica 💭 Sogni (risvegli, poi meno giorni fino alla Luna). Obiettivi: Era tutto un sogno, Il Berò Lucido, Sogni molto strani (4+ Sogni strani in un giro), Sogno veloce (meno di 150 giorni). Sala dei Sogni: anello viola per i giri coi Sogni strani, stella d’oro col Sogno Lucido.

Idea di partenza:

Al terzo risveglio il Berò capisce di sognare: capitolo segreto con tre scelte e titolo ✨ Il Berò Lucido. Classifica dei sogni (colonne D1 `dream_count` e `dream_best`), obiettivi, Sala dei Sogni completa.

## Fasi

| Fase | Versione | Contenuto | Stato |
|---|---|---|---|
| 0 | con la 1 | questo documento | ✔️ v6.9.0 |
| 1 | v6.9.0 | Il Risveglio: lettino, riepilogo e conferma, copia, reset, scena, titolo, Ricordi, Sala dei Sogni, app 💭 Sogni | ✔️ v6.9.0 |
| 2 | v6.10.0 | Ricordi e déjà‑vu | ✔️ v6.10.0 |
| 3 | v6.11.0 | Sogni strani | ✔️ v6.11.0 |
| 4 | v6.12.0 | Il mondo si ricorda | ✔️ v6.12.0 |
| 5 | v6.13.0 | Il Sogno Lucido, classifica, obiettivi | ✔️ v6.13.0 |
