# Missioni · Riepilogo dei blocchi (analisi su v5.105.1, corretti in v5.106.0 e v5.108.2)

> **v5.122.0:** grado XV in `ascensione-15.md` (🌅 Il Sogno di Vita del Berò, finale) e il giro dal XVI, nessun 🔴.
>
> **v5.121.0:** grado XIV in `ascensione-14.md` (⚫ La Juve in Champions), nessun 🔴; partite e vittoria della Juve con l’amichevole e la spinta della Prova della Juve.
>
> **v5.120.0:** grado XIII in `ascensione-13.md` (🍳 Le Friggitorie del Berò), nessun 🔴; piatti e Triplete hanno la stessa spinta della storia.
>
> **v5.119.0:** grado XII in `ascensione-12.md` (⛽ L’IP di Marika), nessun 🔴; il Gratta d’Oro accorcia l’incidente e la colazione può farla Marika in Camera.
>
> **v5.118.0:** grado XI in `ascensione-11.md`: la Prova dell’Impero (🏭 Il Maffucci) sostituisce la Prova della Serra, nessun 🔴; Attico e Plancia accorciano l’incidente col Liberty come Gratta d’Oro e lavaggio.
>
> **v5.108.2:** trovato da un tester un blocco che l’analisi non aveva visto (punto 10): in malattia, infortunio o incidente il mattino offre solo “Resta a casa”, quindi niente Mossa del Giaguaro, ferie e scelte del Capo per tutto il riposo. Corretto.
>
> **Stato v5.106.0:** tutti i 9 punti qui sotto sono corretti. L’unico ⚠️ rimasto è la Prova del Mare con il Sospetto al massimo, che si sblocca da sola con un turno in serra (e ora le Vacanze lo dicono). I file per grado mostrano già i gradi dopo le correzioni.

Analisi di tutti i requisiti di Storia (5 Atti × 5 Prestigi, Ascensione 0–X), Prove del Patron (fisse e a rotazione), Prova della Serra, arco del Maffucci e Stagioni del Capo. Dettaglio per grado in `ascensione-0.md` … `ascensione-10.md`.

Gradi: ✅ dipende solo dal giocatore · 🟡 a fortuna ma già forzata · 🔴 può bloccare · ⚠️ bloccata da condizioni del giocatore.

## 🔴 Blocchi veri (dal grado VI, Prove a rotazione)

| # | Dove | Requisito | Perché si blocca | Proposta | Stato |
|---|---|---|---|---|---|
| 1 | 🏠 Prova della Casa (`rot_house`), VI–X | Paga 3 bollette | La bolletta ENEL forzata (`_ensureQuestBill`) guarda solo i capitoli, non `asc_bill`. Con il talento **Esenzione Fiscale** non arriva nessuna bolletta: la Prova non si chiude mai. Senza il talento si chiude, ma piano (bollette settimanali). | Far guardare `_ensureQuestBill` anche ad `asc_bill`. Con Esenzione Fiscale: contare il requisito già fatto (come nella storia) oppure non pescare la Prova (`available`). | ✔️ Fatto: `_ensureQuestBill` guarda anche `asc_bill`; con Esenzione Fiscale il requisito è già fatto (`asc(..., { free })`). |
| 2 | 🤝 Prova degli Amici (`rot_friends`), VI–X | Bevi 2 volte con un amico | `getFriendDrink` rifiuta gli amici al Lv.5 (“Siete già amici per la vita”). Chi ha tutti gli amici conosciuti al massimo non può più bere con nessuno. | Permettere il bicchiere anche al Lv.5 (senza XP) oppure `available` = c’è almeno un amico conosciuto sotto il Lv.5. | ✔️ Fatto: `getFriendDrink` accetta gli amici al Lv.5. |

## ⚠️ Bloccati da una condizione del giocatore

Il caso più pesante è l’**incidente col Liberty** (`scooter_crash`, 30 giorni): `canGoOutToVersilia` e il lavaggio rifiutano tutto per un mese. Probabilità 5% a turno col Liberty, 18% con le gomme Slick. La visita di Marika in Camera copre già IP e livello di Marika, ma non il resto.

| # | Dove | Requisito | Condizione | Proposta | Stato |
|---|---|---|---|---|---|
| 3 | Storia Atto 1 cap3 (Prestigio 0) e Atto 3 cap3 (Prestigio 2), tutti i gradi | Gratta N Gratta e Vinci d’Oro all’IP | Incidente: 30 giorni senza IP | Durante l’incidente far comprare il Gratta d’Oro a Marika quando passa in Camera (o dal telefono). | ✔️ Fatto con la soluzione unica (incidente a 7 giorni). |
| 4 | Storia Atto 3 cap2 (P2), tutti i gradi · Prova del Mare I–V | Lava la Jeep | Incidente (30 giorni) e Jeep dal meccanico | Durante l’incidente permettere il lavaggio in Garage (la Jeep è a casa), anche con la Carta del Maffucci. | ✔️ Fatto con la soluzione unica (incidente a 7 giorni). |
| 5 | Storia Atto 3 cap3 (P2), tutti i gradi | Ruota VIP e Tavolo High-Roller | Sala VIP = `canGoOutToVersilia`: incidente (30 giorni) | Sala VIP aperta dal telefono anche durante l’incidente. | ✔️ Fatto con la soluzione unica (incidente a 7 giorni). |
| 6 | Prova del Mare, I–V | Fai 3 Vacanze da Sogno | Con il Sospetto del Capo al massimo le vacanze non si prenotano (un turno in serra lo fa scendere). In infortunio valgono le Gite. | Basso: si sblocca da solo lavorando. Al massimo un avviso “Vai a lavoro per prenotare”. | ✔️ Fatto: avviso nelle Vacanze con la Prova del Mare aperta. |

Una soluzione unica per 3, 4 e 5: **accorciare l’incidente quando una missione aperta chiede di uscire** (per esempio da 30 a 7 giorni con `questNeeds('plays_scratch', 'story_wash', 'asc_wash', 'plays_vipWheel', 'plays_vipHighRoller')`), come già si fa con Marika.

## ⚠️ Riposo che toglie le scelte del mattino (v5.108.2)

| # | Dove | Requisito | Condizione | Correzione | Stato |
|---|---|---|---|---|---|
| 10 | Storia Atto 2 cap4 (Prestigio 1), tutti i gradi · Atto 2 cap4 delle versioni Patron · Capo della Serra (Primavera, Estate) | Fai la Mossa del Giaguaro · Prenditi giorni di ferie · Vai in ufficio da Capo · Resta a casa da Capo | Malattia (fino a 7 giorni), infortunio (14, 10 con le carte dei fiori, 21 col pugno all’ascensore), incidente (30): il mattino mostra solo “Resta a casa e ritira l’indennità”. | `_questLeaveCap`: con `questNeeds('giaguaro', 'daysOff')` o, da Capo, `capoNeeds('office', 'homeDays')` il riposo dura al massimo `LEAVE_QUEST_DAYS` 2 (un giorno a casa), sia quando inizia sia se è già in corso. | ✔️ Fatto |

**Perché l’analisi di prima non l’aveva visto:** ogni requisito era valutato da solo, guardando se l’azione esiste e se c’è una forzatura. Il riposo era trattato solo come qualcosa che aiuta (“i giorni in serra contano anche in malattia”) e come blocco di uscita per l’incidente. Non era stato controllato che cosa resta della schermata del mattino durante il riposo. Ricontrollato ora requisito per requisito con malattia, infortunio e incidente:

- **Bloccati dal riposo (corretti qui):** Mossa del Giaguaro, ferie, ufficio e “Resta a casa” da Capo.
- **Bloccati dall’incidente (già corretti in v5.106.0):** Gratta d’Oro, lavaggio, Sala VIP (7 giorni). IP e livello di Marika: Marika viene in Camera.
- **Vacanze da Sogno:** chiuse in malattia, infortunio e incidente, ma le Gite in giornata si possono fare e contano per Vacanze/Gite e per la Prova del Mare.
- **Liberi durante il riposo:** cose sotto le coperte, PC, TV, Radio, giochi, piatti, Juve, Schedina, PolpoCoin, carte, amici, bollette, benzina alla famiglia, viaggio al Maffucci e Consiglio, giorni in serra (contano anche quelli di riposo).

## ⚠️ Regola dell’Epoca che spegne un requisito (v5.113.1)

| # | Dove | Requisito | Condizione | Correzione | Stato |
|---|---|---|---|---|---|
| 11 | Capo della Serra, Inverno cap3 “La Corte Aperta” (ogni Mandato), con l’Epoca del Re (grado X, e dal XI quando torna la regola `king`) | Apri la Corte in 2 giorni diversi | Con l’Epoca del Re la Corte è sempre aperta (`isCapoCourtOpen`), ma il conteggio guardava solo `capo.courtOpen`: il pulsante diceva “Chiudi la Corte” e cliccarlo non cambiava niente, il requisito restava a 0. | `_capoCloseDay` conta con `isCapoCourtOpen()`; `isCapoCourtForced()`: `setCapoCourt` conta subito il giorno e l’app Serra mostra la riga dell’Epoca al posto del pulsante. | ✔️ Fatto |

**Perché l’analisi non l’aveva visto:** le regole delle Epoche erano controllate solo come “aiuti” o malus; non era stato controllato che una regola che forza uno stato (Corte aperta) passasse anche dai contatori dei capitoli.

## 🟡 A fortuna e non forzate (non bloccano, ma rallentano)

| # | Dove | Requisito | Ora | Proposta | Stato |
|---|---|---|---|---|---|
| 7 | ⚫⚪ Prova della Juve (`rot_juve`), VI–X | Guarda 1 vittoria della Juventus | Le partite arrivano forzate (amichevole), la vittoria no: in media 2 partite. | Con `asc_juveWin` spostare le probabilità dell’amichevole verso la Juve. | ✔️ Fatto: `JUVE_QUEST_WIN_SHIFT` 0,2 (vittoria da 0,48 a 0,68, quote ricalcolate). |
| 8 | 🐙 Prova del Polpo (`rot_polpo`), VI–X | Vendi PolpoCoin in guadagno 2 volte | La spinta del mercato (`_rollNextPolpoTrend`) guarda solo `story_coinProfit`; qui il rialzo esce al 34%. | Aggiungere `asc_coinProfit` alla stessa spinta. | ✔️ Fatto: `asc_coinProfit` nella spinta (rialzo ~70%). |
| 9 | 🤝 Prova degli Amici, VI–X | Guadagna 180 XP con gli amici | Visite a caso (~0,75 al giorno), nessuna spinta con la missione. | Con `asc_friendXp` alzare `slotChance` delle visite. | ✔️ Fatto: `FRIEND_VISIT.questBoost` 4 (visite da ~0,65 a ~1 al giorno). |

## Cose già a posto (forzature verificate)

- **Piatti** (`meal_wins`, `asc_mealWin`): 35% di “la Friggitora cambia idea”. **Triplete**: 60%. **Piatti nuovi**: vincitore spinto verso i mai visti, numero tagliato sul Ricettario che resta.
- **Juventus**: amichevole entro dopodomani, mai di Giovedì. **Schedina, Raid, Torneo del Polpo, Quiz**: limiti di giorno/settimana, al massimo una settimana di attesa.
- **Bollette** (storia): bolletta ENEL. **Benzina della famiglia** (`story_maffucci`): ogni 3 giorni. **Ferie**: +1 giorno a turno. **Babbo/INPS**: arrivo veloce, il Babbo torna apposta dal Prestigio 4. **Compleanno**: Festa a sorpresa. **PolpoCoin in guadagno** (storia): rialzo. **Marika e IP da infortunato**: Marika in Camera.
- **Capo della Serra**: Ispettore forzato con la missione; Consiglio, Corte, Banco, Torre, Keno, Limbo e Dice dipendono dal giocatore (i colpi a fortuna si ritentano). Arco del Maffucci e Prova della Serra: solo azioni.
- **Epoca della Friggitora (VIII)**: a volte un piatto indovinato diventa perso, ma le vittorie date dalla forzatura non vengono toccate: rallenta, non blocca.

## Note di contorno

- Il Babbo arriva solo in Cucina e in Sala Giochi (`z < 4,5`): chi sta sempre in Camera non lo vede. Non è un blocco, ma l’indizio della missione può dirlo.
- Durante l’incidente col Liberty si può ancora andare al Maffucci (`travelToMaffucci` non controlla l’incidente), mentre IP e Versilia no. Non blocca niente, ma è incoerente.
- La bolletta ENEL della storia aspetta un saldo di almeno 1,5 × la bolletta: con il saldo a zero il requisito aspetta finché non si guadagna.

## 12. Influenza della S.p.A. (v6.3.1)

Dal XXI l’unica fonte di 👔 erano le Stagioni chiuse (circa 7 a Mandato, una ventina di settimane), ma le firme XXI–XXV e il patto ne chiedevano 85: chiusi i capitoli si restava fermi mesi. Ora 8/9/10/11/13 + patto 3 = 54, e ogni dividendo di MAFF dà +1 👔. Regola: un arco nuovo che spende 👔 deve avere la sua fonte di 👔.

## 13. Classifica dei più ricchi (v6.4.0)

La posizione in classifica dipende da MAFF e dalle quote, quindi può scendere. Per questo i requisiti usano la posizione migliore (`moon.bestRank`), che non peggiora mai. Con una missione sulla classifica, ogni giorno uno scandalo fa scendere i rivali (calore fino a 0,4): prima o poi si entra sempre. L’Influenza dell’arco viene dai sorpassi (fino a 2 a settimana) e dai dividendi di MAFF: la firma del XXVI si paga senza le Stagioni.

## 14. Missile Maffucci (v6.5.0)

Un pezzo a settimana al cantiere della base di lancio al Maffucci, come l’assemblea dei soci: in videochiamata con un incidente, in malattia o senza mezzi, e con la missione della base l’incidente dura 7 giorni. I pezzi costano 2 🎖️ (1 con l’Epoca del Cantiere), e le Medaglie arrivano a 2 a settimana: nessuna attesa. Ogni pezzo spinge anche la classifica.

## 15. Il 1° posto (v6.6.0)

Il 1° posto della classifica dipende da MAFF e dalle quote, e la Domenica i rivali crescono (il doppio con l’Epoca della Copertina). Forzature: con la missione gli scandali fanno scendere i rivali ogni giorno fino al calore 0,4, e l’intervista della settimana alza il marchio per sempre. Vale la posizione migliore (`moon.bestRank`). Misura: dal 9° al 1° posto in 25 giorni.

## 16. Dudu astronauti (v6.7.0)

Una sessione di addestramento al giorno al centro della base di lancio, come il missile: in videochiamata con un incidente, in malattia o senza mezzi, e con la missione del centro l’incidente dura 7 giorni (`moon_center` in `SCOOTER_CRASH_QUEST_KEYS`). Niente a fortuna. Il livello 3 per tutti chiede 9 livelli (5 sessioni con l’Epoca dell’Addestramento). L’Influenza viene dai livelli (fino a 2 a settimana), dai dividendi e dalle interviste da primo in classifica.

## 17. Il lancio e la Luna (v6.8.0)

Niente a fortuna. I due pezzi che mancano chiedono due settimane (uno a settimana, al cantiere o in videochiamata da infortunati). Gli astronauti arrivano di solito già al livello 5 dal XXIX; se no, una sessione al giorno. L’Influenza del lancio (6 👔) viene da interviste da primo e dividendi, circa 2 a settimana. Chi dorme sulla Luna si risveglia a casa; chi ricarica la pagina sulla Luna torna in garage.
