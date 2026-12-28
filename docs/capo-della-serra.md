# Il Capo che non c'è — Analisi completa del post-promozione

> Documento di progetto, implementato a fasi dalla v5.46.0 alla v5.50.0 (completo). Riguarda ciò che arriva dopo il capitolo m5 dell'Arco del Maffucci
> (Ascensione V, oggi solo per chi ha il flag `dev`). Va letto insieme a `CLAUDE.md`.

---

## 0. Riassunto in 10 righe

- L'Ex Capo della Serra della Serra viene **licenziato** perché manda sempre tutti a casa e non controlla mai nessuno.
- Il Consiglio del Maffucci promuove il Berò perché **"almeno ogni tanto si presenta"**.
- L'obiettivo del Berò da Capo resta **lavorare il meno possibile**. Deve far rispettare la quota di produzione al
  Consiglio senza farsi beccare: due barre, **Produzione** e **Sospetto**.
- Il sogno del Berò è una serra dove lavorano **solo dei Dudu** (Dudu Uno, Dudu Due, …). La "Duduizzazione" della
  serra è la barra di avanzamento di tutta la fase.
- La struttura sono **5 Stagioni** (Primavera → Stagione d'Oro), ognuna di 5 capitoli, come gli Atti. Ogni Stagione
  chiusa è un **Mandato** del Capo.
- Due sistemi nuovi:
  - il **Mazzo delle Scuse**, un gioco di carte al Consiglio della settimana;
  - i **Privilegi del Capo**, vantaggi permanenti pagati in Medaglie del Consiglio.
- La casa diventa una **Reggia**: le 4 stanze cambiano solo arredamento (stessa pianta, il multiplayer resta
  allineato) e si aggiunge un'**Ala Reale** nello spazio oggi vuoto a Est della Camera, allargata di poco.
- Chi non è ancora Re vede il portone d'oro chiuso. Entra come **ospite** quando un Re online tiene la "Corte aperta".
- Le stanze non restano vuote:
  - i Dudu "in trasferta" alla Reggia;
  - la **Galleria dei Ritratti vivi**, gli amici offline che rifanno la loro ultima attività.
- Minigiochi:
  - tutti quelli di oggi restano;
  - 4 diventano **Reali** nell'Ala;
  - 4 sono nuovi, a tema "non lavorare": Pisolino Furtivo, Fingi di Lavorare, Torre di Bancali, Il Bugiardo del
    Consiglio;
  - più il **Banco del Re**, dove il Berò fa il banco.

---

## 1. Dove siamo oggi (stato del codice)

| Pezzo | Dove | Stato |
|---|---|---|
| Ascensione I–V, Talenti, Patti, Temi, Prove, Mega-Acquisti | `AscensionCatalog.js`, `PatronTrialsCatalog.js` | Completo |
| Leggenda del Patron (Reliquie, Editti) dal grado III | `LegendCatalog.js`, `LegendPanel.js` | Completo |
| Gradi oltre il V | `getAscensionRank` (econ ×6,25 a grado) | Solo numeri, niente contenuti |
| Arco del Maffucci m1–m5 | `MaffucciCatalog.js`, `MaffucciZone.js`, `MaffucciRoute.js`, `MaffucciModal.js` | Solo dev. Finisce con `isCapo = true`, poi il vuoto |
| Persone in serra | `MAFFUCCI_PEOPLE` (Mirko e gli altri, nomi inventati) | Solo dialoghi |
| Lavori in serra | `MAFFUCCI_TASKS` (4 lavori, paga fissa) | Si rifanno uno al giorno per la paga |

**Il buco:** dopo il V non c'è un ciclo di gioco nuovo. Il Maffucci non si può aprire a tutti finché il Capo della
Serra non ha un gioco suo.

---

## 2. La storia riscritta: "Il Capo che non c'è"

### 2.1 Il colpo di scena

- **Prima (oggi):** il Capo della Serra *vuole licenziarsi* e il Consiglio chiama il Berò per un colloquio.
- **Dopo:** il Capo della Serra viene **licenziato in tronco**:
  - ogni volta che passava in serra mandava tutti a casa;
  - non controllava mai nessuno;
  - la produzione è crollata.
- Il Consiglio cerca qualcuno "che almeno ogni tanto si presenti". Dai registri delle presenze risulta che il Berò, ogni
  tanto, si presenta: è il candidato perfetto.
- Il Berò non ha nessuna intenzione di lavorare di più. Il suo piano: diventare Capo, assumere solo Dudu e fare
  quello che faceva l'Ex Capo della Serra, ma **senza farsi beccare**.

### 2.2 Capitoli m1–m5 (testi da riscrivere, meccaniche quasi uguali)

| Cap. | Titolo proposto | Cosa succede | Requisito (già esistente) |
|---|---|---|---|
| m1 | 📞 "Il Capo è stato licenziato" | La chiamata non viene più dal Capo ma dalla segreteria del Consiglio: "Il Capo non c'è più, si presenti lei" | Vai al Maffucci (`arrived`) |
| m2 | 🌱 "Ogni tanto si presenta" | Il Consiglio vuole vedere se il Berò sa almeno dove sono le serre | 4 lavori diversi (`tasks`) |
| m3 | 🗣️ "Le voci della serra" | Parlando con chi lavora lì si scopre perché l'Ex Capo della Serra è stato cacciato. **Entra in scena Dudu**, il collega preferito del Berò | Parla con le persone (`people` / `info`) |
| m4 | 🏢 "Il colloquio" | Alla reception: le risposte del Berò sono tutte scuse, ma la segretaria le scambia per "visione manageriale" | Reception (`reception`) |
| m5 | 👑 "Promosso perché c'era" | Al Consiglio l'Ex Capo della Serra esce con lo scatolone e il Berò viene nominato Capo. Il discorso del Berò (`MAFFUCCI_COUNCIL_SPEECH`) diventa la sua promessa: "Con me la serra non si ferma mai… perché io non ci sono mai, quindi non posso fermarla" | Consiglio (`council`) |

Da cambiare: `MAFFUCCI_CALL`, testi di `MAFFUCCI_CHAPTERS`, `MAFFUCCI_COUNCIL_SPEECH` e le battute di
`MAFFUCCI_PEOPLE` che parlano del Capo. Requisiti e salvataggi restano compatibili: le chiavi non cambiano.

### 2.3 Dudu

- **Dudu** è il collega del Berò in serra, quello che gli sta più simpatico. È il primo e unico Dudu all'inizio:
  **Dudu Uno**, "l'originale".
- **Il sogno del Berò:** una serra dove lavorano solo Dudu. Ogni volta che il Berò "assume", arriva un nuovo Dudu:
  Dudu Due, Dudu Tre, … fino a **Dudu Venti** (stesso numero di posti del Consiglio, che in 3D c'è già).
- **Gli altri colleghi non vengono cacciati:** vanno in pensione, si trasferiscono, vincono al Gratta e Vinci d'Oro IP,
  aprono un chiosco. Ognuno con una scenetta.
- **Il finale della Stagione d'Oro:** "La Serra dei Dudu", con 20 Dudu in serra e il Berò sul trono a casa.

**Si può fare? Sì, ed è semplice.**
- Un Dudu è un modello 3D di base, lo stesso per tutti, con il **numero sulla schiena** come una maglia da calcio e un
  dettaglio diverso a scelta (cappellino, occhiali, guanti, colore della pettorina).
- I nomi sono generati: `Dudu ${numeroInLettere(n)}` (Uno, Due, Tre, …, Venti). Oltre il venti si va avanti con i
  numeri.
- Ogni Dudu ha un **tratto** estratto all'assunzione e salvato (vedi §5.3), così non sono tutti uguali da giocare.
- **Com'è Dudu (deciso):** un ragazzo giovane nordafricano, con la pelle scura. È simpatico e gli piace davvero lavorare
  in serra. Nel modello basta il tono della pelle più scuro, senza caricature né altri tratti esagerati. Tutti i Dudu
  hanno lo stesso aspetto di base, sempre giovani, sorridenti e contenti di lavorare: è proprio per questo che sono il
  sogno del Berò.

---

## 3. Il ciclo di gioco: "La Settimana del Capo"

### 3.1 Le tre risorse

| Risorsa | Cosa misura | Sale con | Scende con |
|---|---|---|---|
| 🌿 **Produzione** (quota settimanale) | Le piante pronte da consegnare | Dudu al lavoro, serre migliorate, ordini completati | Guasti, siccità, Dudu a dormire |
| 👁️ **Sospetto del Consiglio** (0–100) | Quanto il Consiglio si è accorto che non ci sei | Giorni di assenza, ordini mancati, Pisolini scoperti | Presenze in serra, Scuse al Consiglio, Privilegi |
| 🎖️ **Medaglie del Consiglio** | Valuta permanente del Capo | Settimane chiuse in quota, capitoli, Consiglio vinto | Si spendono in Privilegi e carte |

Per non mostrare probabilità in UI il Sospetto si vede come un **occhio che si apre**, a 5 stati (chiuso, socchiuso,
…, spalancato), mai come numero.

### 3.2 La giornata del Capo

La routine del mattino (`MorningModal`) cambia solo da Capo:

| Scelta | Effetto |
|---|---|
| 🏢 **Vai in ufficio** | Presenza piena: il Sospetto scende molto, ma la mattina è persa (+ore, come il lavoro di oggi) |
| 👋 **Passa a farti vedere** | Visita di 20 minuti in serra: il Sospetto scende un po'. *È la mossa del Berò: "ogni tanto si presenta"* |
| 📱 **Gestisci dal telefono** | Resti alla Reggia e dai ordini ai Dudu dall'app 🌿 Serra del telefono. Il Sospetto sale piano |
| 🤒 **Malattia / Ferie / Giaguaro** | Restano come oggi. La voce dell'INPS c'è ancora: anche il Capo si mette in malattia |

**La Finestra della Presenza (la meccanica centrale):**
- Ogni giorno, a un'ora a caso, un consigliere passa in serra. Se il Berò c'è in quel momento, anche solo per 5 minuti,
  la presenza vale **triplo**.
- Un collega (Mirko, finché non va in pensione, poi Dudu Uno) manda su WhatsApp un indizio non preciso:
  "il Consiglio passa nel pomeriggio".
- L'arte del Capo è presentarsi al momento giusto e non un minuto di più.
- Con il Privilegio *Amico in Comune* l'indizio diventa preciso.

### 3.3 L'Ispettore del Consiglio

- **Quando arriva:** quando il Sospetto passa una soglia, l'**Ispettore del Consiglio** arriva alla Reggia senza
  avvisare. È la versione da Capo della Visita Fiscale INPS e del Babbo, con il codice di inseguimento che esiste già.
- **Come si salva il Berò:** deve arrivare alla **Scrivania dell'Alibi**, un finto ufficio nella Sala del Trono con un
  PC che mostra fogli Excel, prima che l'Ispettore lo trovi.
- **Se ce la fa:** il Sospetto scende.
- **Se lo beccano:** multa scalata (`getScaledPrice`), Sospetto alto e una carta Scusa bruciata.
- `questNeeds` alza la probabilità dell'Ispettore solo quando un capitolo lo chiede, come per Babbo e INPS.
- **Deciso:** la Visita Fiscale INPS **resta**. Da Capo però non arriva più un medico qualunque: a controllarti viene di
  persona il **Direttore dell'INPS** (nuovo modello e nuove battute, stesso inseguimento). L'Ispettore del Consiglio è un
  rischio diverso: arriva per il Sospetto, non per la malattia.

### 3.4 Il Consiglio della settimana (Domenica sera)

- **Il bilancio:** si controlla la quota di Produzione della settimana. Se è raggiunta arrivano gli Utili della Serra
  (soldi scalati) e le Medaglie; se non lo è, sale il Sospetto.
- **Le Scuse:** poi si gioca il **Mazzo delle Scuse** (§4.1).
- **Il resoconto:** chiude la settimana con la scena del Consiglio nella zona 3D che c'è già (tavolo da 20).

---

## 4. Struttura: le 5 Stagioni del Capo

| Stagione | Tema | Novità sbloccata |
|---|---|---|
| 🌱 **Primavera** | Il primo giorno da Capo: il Consiglio guarda tutto | Produzione e Sospetto, Finestra della Presenza, prime assunzioni di Dudu, Reggia (tema), Ala Reale (Sala del Trono) |
| ☀️ **Estate** | Siccità, turisti, la Fiera dei Fiori | Ispettore del Consiglio, Mazzo delle Scuse, Pisolino Furtivo, Sala dei Banchetti |
| 🍂 **Autunno** | Il raccolto grosso e la prima Ispezione vera | Fingi di Lavorare, Banco del Re, Giardino d'Inverno, giochi Reali |
| ❄️ **Inverno** | Serre al freddo, bollette enormi, lo "sciopero dei gerani" | Torre di Bancali, Il Bugiardo del Consiglio, Corte aperta agli ospiti |
| 👑 **Stagione d'Oro** | Il Berò compra il Maffucci | Finale "La Serra dei Dudu", trono massimo, titolo "Re della Serra" |

- **Capitoli:** ogni Stagione ha 5 capitoli (`s1c1` … `s5c5`), con requisiti, indizi `questHintFor`, "📍 Va' qui" e premi
  come gli Atti.
- **Mandati:** a fine Stagione si chiude un **Mandato**. Produzione e Sospetto ripartono, e la quota cresce con il
  Mandato. Restano Dudu, Medaglie, Scuse, Privilegi e Reggia.
- **Dopo la Stagione d'Oro:** si va avanti con il **Mandato II, III, …**, con quote più alte e un Dudu raro nuovo per
  Mandato (Dudu d'Oro, Dudu Cromato…).
- **Legame coi gradi oltre il V:** ogni nuovo Mandato dopo il primo si apre salendo di un grado di Ascensione. Così i
  gradi VI, VII… finalmente contano: ascendere = nuovo Mandato.
- **Tempi:** circa 4 settimane di gioco a Stagione, tarati con `getStoryDaysMultiplier`.

### 4.1 Il Mazzo delle Scuse 🃏 (la novità vera)

Un piccolo gioco di carte a turni, senza puntate: è progressione, non azzardo, quindi niente RTP da tarare.

- **Le domande:** il Consiglio fa 3 **Domande**, una per consigliere seduto (facce inventate). Ogni domanda ha un
  **tipo** (Assenza · Produzione · Spese · Ritardi) e una **forza**.
- **La mano:** il Berò pesca 5 carte dal suo mazzo (12–20 carte) e per ogni domanda ne gioca 1 o 2.
  - Una carta del tipo giusto vale la sua forza piena.
  - Una carta di tipo sbagliato vale la metà.
  - **Combo:** 2 carte della stessa famiglia di fila valgono doppio (es. "Mezzi": *Il Liberty non parte* +
    *La Jeep dal meccanico*).
- **L'esito:** se il Berò batte la domanda, il Sospetto scende e arrivano le Medaglie. Se perde, il Sospetto sale e la
  carta va "sprecata" fino al prossimo Consiglio.
- **Le carte (esempi):**

  | Carta | Tipo | Famiglia |
  |---|---|---|
  | Riunione col fornitore | Assenza | Lavoro finto |
  | Ero in serra 4, non mi avete visto | Assenza | Serra |
  | Il Liberty non parte | Ritardi | Mezzi |
  | La Jeep dal meccanico | Ritardi | Mezzi |
  | Visita del commercialista | Spese | Burocrazia |
  | Dudu ha fatto tutto lui | Produzione | Dudu |
  | La PEC non è arrivata | Ritardi | Burocrazia |
  | Formazione obbligatoria online | Assenza | Lavoro finto |

- **Livelli:** ogni carta ha 3 livelli. Si migliorano con le Medaglie o fondendo 2 copie uguali.
- **Da dove arrivano:** dai capitoli, dal Pisolino Furtivo (premi speciali), dal negozio delle Medaglie e dalle carte
  rare dei Dudu (§5.3).
- **UI:** `ScuseModal.js`, con le carte disegnate a canvas come le carte da Briscola (`BriscolaRenderer` come
  riferimento).

### 4.2 I Privilegi del Capo (vantaggi permanenti)

Un albero di 12 Privilegi in 3 rami, pagati in Medaglie. Restano per sempre.

| 🛋️ Ramo Delega | 🕶️ Ramo Alibi | 👑 Ramo Lusso |
|---|---|---|
| **Vice di fiducia:** Dudu Uno fa un lavoro al giorno al posto tuo | **Amico in Comune:** l'indizio della Finestra della Presenza diventa preciso | **Trono imbottito:** +morale ogni mattina alla Reggia |
| **Turni dei Dudu:** un Dudu in più lavora di notte | **Ufficio con la tenda:** il Pisolino in ufficio non alza il Sospetto | **Cuoco di Corte:** i piatti della Friggitora valgono di più nella settimana in quota |
| **Il Dudu capo-turno:** i Dudu sbagliano meno | **Badge clonato:** una presenza a settimana senza muoversi da casa | **Corte numerosa:** più Dudu in trasferta alla Reggia (§6.4) |
| **Muletto automatico:** la Torre di Bancali parte con 2 bancali | **Foto ritoccate:** la prima Ispezione della Stagione salta | **Banco d'oro:** il Banco del Re accetta più bot al tavolo |

---

## 5. La serra da Capo

### 5.1 Cosa cambia nella zona 3D del Maffucci

- **Ufficio del Capo** (nuovo, negli uffici che ci sono già): scrivania, finestra sulla serra, poltrona con la tenda.
- **Lavagna della Serra:** quota della settimana, Dudu al lavoro e ordini, visibile in 3D come il tabellone del jackpot
  della Slot.
- **I Dudu** lavorano davvero ai punti dei lavori (`MAFFUCCI_TASKS`) con le animazioni di oggi: annaffiare, muletto,
  finestre, cartellini.
- **Gli altri colleghi** spariscono uno alla volta con la loro scenetta, man mano che arrivano i Dudu.

### 5.2 Ordini

- Ogni giorno arrivano 1–3 **ordini** dai vivai della Versilia (nomi inventati): quantità, tipo di pianta, scadenza.
- Si assegnano dall'app 🌿 Serra del telefono, **senza andare in serra**, e completarli alza la Produzione.
- Un ordine scaduto alza il Sospetto.

### 5.3 I Dudu: tratti

Ogni Dudu assunto estrae un tratto, salvato con lui. Esempi:

| Tratto | Effetto |
|---|---|
| 🐢 Lento ma preciso | Produce meno, ma non sbaglia mai un ordine |
| 🚜 Re del muletto | Doppio sui bancali |
| 😴 Dormiglione | Produce poco, ma regala una carta Scusa "Dudu ha fatto tutto lui" |
| 📣 Chiacchierone | Abbassa il Sospetto: racconta al Consiglio che il Berò c'era |
| 🌸 Pollice verde | Più Produzione nelle Stagioni calde |
| 🧊 Uomo dell'Inverno | Più Produzione in Inverno |

Dudu Uno (l'originale) ha un tratto fisso e unico: **"Il Dudu vero"**. Gli altri Dudu lavorano di più quando c'è lui.

### 5.4 Assunzioni

- **Quando:** un'assunzione a capitolo, più quelle comprate con gli Utili della Serra (prezzo scalato con
  `getScaledPrice`).
- **Avanzamento:** il numero di Dudu (1 → 20) è anche la barra visibile dell'avanzamento di tutta la fase.

---

## 6. La Reggia del Berò

### 6.1 Principio: stessa pianta, arredamento da Re

Il multiplayer manda solo coordinate (`x`, `y`, `z`, `yaw` in `LobbyClient.sendState`): se due giocatori vedono pareti
diverse, gli avatar camminano nel vuoto o dentro i muri. Per questo:

- **Le 4 stanze di oggi** (Sala Giochi, Cucina, Camera, Garage) **non cambiano coordinate né collisioni**. Diventano Reggia con un nuovo tema `royal_palace` in `HOUSE_THEMES`:
  - marmi, colonne dorate, arazzi del Berò, lampadari;
  - tappeto rosso dalla Camera al Trono.

  È quello che fanno già `gold_marble` e `cyber_versilia` in `World.applyHouseTheme`: il multiplayer funziona già così.
- **Un Re vede la Reggia, un amico al P2 la casa normale**, e si vedono negli stessi punti.
- **Oggetti aggiunti al tema:** solo decorazioni senza collisione (lampadari, arazzi, statue a muro), così nessuno
  inciampa in cose che l'altro non vede. Gli arredi con collisione stanno solo nell'Ala Reale, uguale per tutti.

### 6.2 L'allargamento: l'Ala Reale

**Lo spazio c'è già.** A Est della Camera c'è un blocco vuoto chiuso, `x 5,5 → 19,5`, `z 6,5 → 14,5`. Oggi è solo un
collider pieno in `World._buildKitchenCasinoRoom`. Lo si apre e lo si allarga di poco (3,3 m verso Est, oltre il muro
del Garage).

```text
              z = -9.5 ┌──────────────────────────────┬─────────────┐
                       │                              │   GARAGE    │ z = -5.8
                       │                              │ x 11.5–19.2 │
                       │           CUCINA             │             │
   SALA GIOCHI         │       x -8.5 → 11.5          ├──┬──────────┴───────┐ z = 1.2
   x -26.5 → -8.5      │                              │  │ GIARDINO         │
                       │                              │  │ D'INVERNO        │
                       │                              │  │ x 11.5 → 22.5    │
              z = 6.5  ├───────┬──────[porta]─────[🚪]┴──┴──────[varco]─────┤ z = 6.5
                       │CAMERA │    SALA DEL TRONO     │ SALA DEI BANCHETTI │
                       │ -5.5→ │    x 5.5 → 14.5       │  x 14.5 → 22.5     │
                       │  5.5  │                       │                    │
              z = 14.5 └───────┴───────────────────────┴────────────────────┘
                                                                     x = 22.5
```

| Stanza | Misure | Superficie | Cosa c'è |
|---|---|---|---|
| 👑 **Sala del Trono** | x 5,5 → 14,5 · z 6,5 → 14,5 | 9 × 8 m | Trono del Berò (muro Est), **Scrivania dell'Alibi**, **Galleria dei Ritratti vivi** (muro Sud), tappeto rosso |
| 🍷 **Sala dei Banchetti** | x 14,5 → 22,5 · z 6,5 → 14,5 | 8 × 8 m | **Banco del Re** (2 tavoli), i 4 **giochi Reali**, tavola imbandita con i Dudu in trasferta |
| 🌿 **Giardino d'Inverno** | x 11,5 → 22,5 · z 1,2 → 6,5 | 11 × 5,3 m | Serra privata del Berò: **Pisolino Furtivo** (amaca), **Torre di Bancali** (mini-muletto), fontana, Dudu che annaffiano |

**In totale si aggiungono circa 194 m²** a una casa di circa 900 m²: abbastanza per tutto, senza essere dispersivo.

**Percorso ad anello:**
- Cucina → (portone d'oro sul muro Sud della Cucina, tra la porta della Camera e il divano del Negozio, `x ≈ 8`) →
  Sala del Trono → Sala dei Banchetti;
- Sala dei Banchetti → (varco sul lato Nord, `x ≈ 18`) → Giardino d'Inverno;
- Giardino d'Inverno → (porta sul muro Sud del Garage, `x ≈ 13`, lontana da Jeep e Liberty) → Garage → Cucina.

In questo modo non si torna mai indietro per la stessa strada.

**La Camera del Berò resta chiusa verso l'Ala** (il muro Est con il PC non si tocca): così la modalità
"Solo Aree Comuni" funziona come oggi, e l'Ala Reale conta come area comune.

**Da aggiornare:** collider in `World.js`, `isInsideBedroom` (invariato), radar in `HUD.js` (3 rettangoli nuovi con il
lucchetto se chiusa), `questPlaceFor` per i "📍 Va' qui" nell'Ala, `CLAUDE.md` §4 con le coordinate.

**Luci:** ogni Point Light nuova va nella radice o passa da `_installLightProxies`. Il numero totale di luci non deve
cambiare tra stati (regola della `v5.44`), quindi si preferiscono gli emissivi.

### 6.3 Chi entra nell'Ala Reale

- **Il Re** (chi ha `isCapo`) entra sempre. Dentro vede i suoi arredi comprati (trono di livello 1–5, lampadari,
  fontana).
- **Chi non è Re:**
  - vede il **portone d'oro chiuso**, con la scritta "Ala Reale del Berò" e, sopra, i nomi dei Re online;
  - dal radar l'Ala si vede con il lucchetto;
  - il portone, a porte chiuse, è anche un obiettivo da raggiungere.
- **La Corte aperta:**
  - un Re online può aprire la Corte dal telefono (👑 Corte aperta / chiusa);
  - finché almeno un Re online ha la Corte aperta, il portone si apre per tutti e gli altri entrano come
    **🎩 Ospiti**;
  - gli ospiti possono:
    - sedersi al Banco del Re;
    - guardare la Galleria dei Ritratti;
    - fare la foto sul trono (emote dedicata);
  - i giochi Reali e la Scrivania dell'Alibi restano solo per i Re.
- **Cosa vede un ospite:** l'Ala nella **versione base**, uguale per tutti: con più Re online, ognuno ha i suoi arredi
  in personale. Le posizioni coincidono comunque, perché le collisioni dell'Ala sono identiche per tutti.
- **Server:**
  - nuovo campo `isCapo` e `court` nello stato mandato a `LobbyRoom`;
  - nuovo messaggio `{ type: 'court', open }`;
  - il server tiene il conto dei Re con la Corte aperta e lo manda a tutti nel `welcome` e quando cambia.

### 6.4 Le stanze non restano vuote

1. **Dudu in trasferta.**
   - Il Berò porta i Dudu "a lavorare alla Reggia". Loro ciondolano:
     - giocano a carte sulla tavola dei Banchetti;
     - dormono sul divano;
     - spostano vasi senza senso;
     - annaffiano la fontana.
   - Sono 3 all'inizio, fino a 8 con *Corte numerosa*. Sono cloni a basso costo: niente luci, animazioni semplici,
     come le Friggitore del P5.
   - Li vede anche l'ospite: per lui sono i Dudu del Re che lo ha fatto entrare.
2. **Galleria dei Ritratti vivi.**
   - Sul muro Sud della Sala del Trono ci sono 8 cornici dorate. In ognuna c'è un amico **offline** come mini-avatar 3D
     (stesso builder di `RemotePlayersManager`), che rifà in loop la sua ultima attività: alla Slot, a tavola, a
     dormire.
   - Sotto c'è una targhetta: nome (senza `@`), grado, saldo con `formatNum`, record migliore.
   - Si ordinano per ultimo accesso.
   - **Server:** `LobbyRoom` salva in `ctx.storage` l'ultimo stato di ogni giocatore che si disconnette (nome, avatar,
     prestigio, ascensione, saldo, attività, ora) e lo manda nel `welcome` (massimo 30, più recenti di 14 giorni).
   - Chi ha `multiplayerMode: 'off'` non viene salvato.
3. **Il Consiglio in visita:** nelle settimane di Sospetto alto un consigliere passeggia nella Sala del Trono. È un NPC
   che, se ti vede giocare, fa salire un po' il Sospetto. È rischio che si vede, non solo arredo.

---

## 7. Minigiochi

### 7.1 Cosa resta

- **Tutti i minigiochi di oggi restano dove sono**, uguali per chi è prima della promozione. Rank, Maestro, Ruota Pazza
  e Record non cambiano.
- **Da Capo** quattro giochi hanno in più la **versione Reale** nell'Ala, con un tavolo a parte e lo **stesso rank** del
  gioco base (`gameRankXp`), così chi è al rank 10 non riparte da zero.

### 7.2 I giochi Reali (Sala dei Banchetti)

| Gioco | Versione Reale | Note di bilanciamento |
|---|---|---|
| 🎰 Slot | **Slot del Re:** rulli 5×5, 9 linee, jackpot della Reggia | Stessa curva di `SLOT_ADVANCED`, più linee = più minuti |
| 🎡 Roulette | **Roulette Imperiale:** due ruote insieme; se escono lo stesso colore, il numero d'oro vale su entrambe | Ritarare per restare su `gameTargetRtp` |
| ✈️ Aviator | **Aviator Reale:** fino a 6 aerei e il **Volo della Corona** (raro, tutti gli aerei liberi sopra 3x come il Volo d'Oro di oggi) | Stesso metodo della `v5.45.3`: la curva sopra la soglia, mai schiacciata sulla soglia |
| ♠️ Poker | **Tavolo del Re:** 9 posti, buy-in alti, Mano fortunata più frequente al tavolo del Re | `pokerLuckyEvery` con un fattore Reale |

Ogni gioco Reale ha una puntata in più sopra il MAX di oggi (×3), solo per i Re.

### 7.3 Il Banco del Re ♠️ (colpo di scena)

- **L'idea:** **il Berò fa il banco.** Apre un tavolo di Blackjack o di Dadi e i bot (o gli ospiti) puntano contro di
  lui.
- **Come si guadagna:** il Re mette il fondo del banco. Ogni mano i bot puntano, il banco paga le vincite e incassa le
  perdite.
- **Bilanciamento:** il guadagno atteso del banco segue lo stesso modello dei giochi (`tableRtp` sui minuti), con
  varianza alta (una mano buona dei bot svuota il banco). Va aggiunto al simulatore.
- **Ospiti al Banco:**
  - un ospite gioca contro il banco del Re con **i suoi soldi e la sua economia**: puntate scalate sul suo
    moltiplicatore, come ogni gioco;
  - il Re riceve una **commissione** calcolata sulla propria economia;
  - **non passano mai soldi tra giocatori:** ognuno ha moltiplicatori di Prestigio diversi, e gli account doppi
    potrebbero sfruttarli.
- **Server:** messaggio `bank_table` (apri, chiudi, posto preso) via `LobbyRoom`. Le carte le estrae il client del Re e
  le manda agli ospiti; il risultato dell'ospite lo calcola il client dell'ospite con il suo seed (anti-trucco di base:
  i soldi non dipendono mai dall'altro client).

### 7.4 I giochi nuovi a tema "non lavorare"

| Gioco | Dove | Come si gioca | Modello |
|---|---|---|---|
| 😴 **Pisolino Furtivo** | Giardino d'Inverno (amaca) e Ufficio del Capo | Il Berò si addormenta e il moltiplicatore sale. Prima che entri qualcuno bisogna "svegliarsi" (incassare). Se ti beccano perdi la puntata | Come l'Aviator: `aviatorCrashPoint` con la sua curva. **Regola della `v5.29`:** i rumori (passi, porta, tosse) sono solo spettacolo e **non** devono dipendere dal punto in cui ti beccano, altrimenti si sfruttano |
| 🕵️ **Fingi di Lavorare** | Ufficio del Capo | L'Ispettore passa davanti alla porta: in mezzo secondo bisogna premere l'azione giusta (alza il telefono, apri Excel, prendi un vaso). 10 passaggi, sempre più veloci | Gioco d'abilità: bot novizio / medio / bravo nel simulatore, obiettivo sul medio come Balilla e Freccette |
| 🚜 **Torre di Bancali** | Giardino d'Inverno (mini-muletto) | Si impilano bancali che oscillano. Ogni piano alza il moltiplicatore, si incassa quando si vuole, se la torre crolla si perde | Abilità più fortuna: oscillazione che sale col piano, rank che la riduce (come `dartsSwayScale`) |
| 🃏 **Il Bugiardo del Consiglio** | Sala dei Banchetti | Bluff a dadi contro 3 consiglieri bot: dichiari, rilanci o dai del bugiardo | Bot tarati con un parametro "prudenza", obiettivo sul giocatore medio |

Ogni gioco nuovo ha tutto quello che hanno gli altri:
- tempi e quote in `GameBalance.js` (`GAME_MINUTES`, `RANK_RULES`, `MASTER_PERKS`);
- riquadro Rank;
- Record del Gruppo;
- `fitGameSheet` e riquadro del Saldo;
- grido di vittoria grande (`_maybeAnnounceBigWin`);
- `rankPlayWeight`;
- `balance-sim.mjs`.

**Legami col Capo:**
- giocare al Pisolino o a Fingi di Lavorare **nell'Ufficio del Capo** conta come **presenza in serra**: il Berò va in
  ufficio… a dormire;
- vincere al Bugiardo del Consiglio dà una carta Scusa rara una volta al giorno.

---

## 8. Dati e codice

### 8.1 File nuovi

| File | Contenuto |
|---|---|
| `src/game/CapoCatalog.js` | Stagioni e capitoli, quote per Mandato, ordini, tratti dei Dudu, nomi `Dudu Uno…`, Privilegi, soglie del Sospetto |
| `src/game/ScuseCatalog.js` | Carte Scusa (tipo, famiglia, forza per livello), domande del Consiglio |
| `src/game/entities/RoyalWing.js` | Ala Reale 3D: Sala del Trono, Banchetti, Giardino, portoni, Galleria dei Ritratti |
| `src/game/entities/DuduBuilder.js` | Modello del Dudu con numero sulla schiena, varianti e animazioni (annaffia, muletto, dorme, carte) |
| `src/ui/CapoModal.js` | App 🌿 Serra del telefono: quota, Dudu, ordini, Privilegi |
| `src/ui/ScuseModal.js` | Consiglio della settimana e Mazzo delle Scuse |
| `src/ui/CapoGamesModal.js` | Pisolino Furtivo, Fingi di Lavorare, Torre di Bancali, Bugiardo del Consiglio |
| `src/ui/RoyalGamesModal.js` | Giochi Reali e Banco del Re |

### 8.2 Salvataggio

Nuovo blocco `gameState.capo`, conservato tra Prestigio e Ascensione come `maffucci`:

```js
capo: {
  season: 1, chapter: 1, mandate: 1,
  week: { start: dayNumber, production: 0, quota: 0, presences: 0 },
  suspicion: 0,
  medals: 0,
  dudus: [{ n: 1, trait: 'original', look: 0 }],
  privileges: { delega_vice: 1 },
  deck: { riunione_fornitore: 1, liberty_non_parte: 2 },
  reggia: { throne: 1, chandeliers: 0, fountain: 0 },
  courtOpen: false,
  stats: { naps: 0, inspectionsDodged: 0, councilsWon: 0 },
}
```

- `_sanitizeCapo` come `_sanitizeMaffucci`.
- Il blocco va anche nel cloud save.
- `capoVersion` serve per le migrazioni future.

### 8.3 Server (`worker/index.js` · `LobbyRoom`)

- Stato: più `isCapo` e `court` (booleani).
- Messaggi nuovi:
  - `court` (Corte aperta/chiusa);
  - `bank_table` (Banco del Re);
  - `portraits` (nel `welcome`, letti da `ctx.storage`).
- Ritratti salvati alla disconnessione, massimo 30 e 14 giorni, mai per chi è in Modalità Solo.

---

## 9. Fasi di lavoro

| Fase | Contenuto | Versione indicativa |
|---|---|---|
| **1** | Storia m1–m5 riscritta · `CapoCatalog` · Produzione, Sospetto, Finestra della Presenza · app 🌿 Serra · Dudu Uno e le prime assunzioni (`DuduBuilder`) · tema `royal_palace` · Ala Reale (Sala del Trono aperta, il resto in costruzione) · Primavera completa | v5.46 |
| **2** | Ispettore del Consiglio e Scrivania dell'Alibi · Mazzo delle Scuse e Consiglio della settimana · Pisolino Furtivo · Sala dei Banchetti · Estate | v5.47 |
| **3** | Fingi di Lavorare · Banco del Re (bot) · giochi Reali · Giardino d'Inverno · Autunno | v5.48 |
| **4** | Torre di Bancali · Bugiardo del Consiglio · Corte aperta e ospiti · Galleria dei Ritratti (server) · Banco del Re con ospiti · Inverno | v5.49 |
| **5** | Stagione d'Oro, finale "La Serra dei Dudu", Mandati II+ legati ai gradi oltre il V · apertura a tutti (via il flag `dev`) | v5.50 |

Finché non si arriva alla Fase 5 tutto resta dietro il flag `dev`, come il Maffucci oggi. Dal pannello 🧪 Dev si
simulano Stagione, Sospetto e numero di Dudu, come la simulazione della Cucina del Prestigio.

---

## 10. Decisioni prese

1. **Dudu:** ragazzo giovane nordafricano, con la pelle scura, simpatico, a cui piace lavorare in serra (§2.3).
2. **Il vecchio Capo:** si chiama **Ex Capo della Serra**, senza un nome proprio.
3. **INPS:** la Visita Fiscale resta. Da Capo a controllarti viene il **Direttore dell'INPS** (§3.3).
4. **Banco del Re:** non passano mai soldi tra giocatori, ognuno vince e perde nella sua economia (§7.3).
5. **Mandati oltre la Stagione d'Oro:** ogni nuovo Mandato si apre salendo di un grado di Ascensione (§4).
