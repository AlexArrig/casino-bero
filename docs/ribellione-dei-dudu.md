# La Ribellione dei Dudu — Ascensione XVI–XX

> Documento di lavoro (gennaio 2027, gioco alla `v5.122.0`). Seguito di `docs/impero-del-maffucci.md` (gradi XI–XV, chiuso in v5.122.0).

---

## 1. Dove siamo

L'Impero del Maffucci finisce al XV con "Il Sogno di Vita del Berò": la Versilia comprata, una serra di soli Dudu, titolo e +5% di bonus passivo per sempre. Dal XVI c'è solo il giro:
- Epoche a due regole, una di prima e una dell'Impero (`getEpochFor`, indice `grado − 16`);
- la Prova della Serra al posto della Prova dell'Impero;
- l'Influenza 👔 serve solo a portare al massimo i rami della Plancia.

Il Capo è l'anello dell'endgame: dopo Il Maffucci e l'Impero i Dudu sono venti, lavorano da soli, e nessuno chiede niente al Berò. La Ribellione dà loro una voce.

## 2. Tono (regola fissa)

- I Dudu sono i personaggi più simpatici della serra e restano così. Lo sciopero è una vertenza giusta: paghe, pause, rispetto.
- Il Berò è stato operaio: capisce i Dudu. Nessuna strada per "reprimere", nessuna violenza. Si vince trattandoli bene.
- Niente stereotipi, né nei testi né nei modelli (i Dudu 3D di `DuduBuilder.js` non cambiano aspetto).
- Il gigante è un'azienda inventata, **Serre Globali S.p.A.**: nessun marchio vero, nessun nome di persona vera.
- Testi in italiano corretto, "del Berò", nessuna percentuale di probabilità in UI (il rischio di sciopero si mostra a parole: "tranquilli", "mugugni", "aria di sciopero").

## 3. La storia

| Grado | Prova | Storia in breve |
|---|---|---|
| XVI | 📣 Il primo sciopero | I Dudu lavorano per venti e il Berò se li è dimenticati sulla poltrona. Una mattina trova i cancelli chiusi e Dudu Uno al megafono. Si apre la Casa dei Dudu, si tratta al picchetto. |
| XVII | 🤝 Il contratto | Finito lo sciopero, i Dudu vogliono un contratto vero: aumenti, pause, richieste settimanali. Il Berò impara a dire sì. |
| XVIII | 🏢 Arriva il gigante | Serre Globali S.p.A. vuole comprare il Maffucci e spedisce volantini ai Dudu con promesse finte. Il Berò deve tenere unita la serra e rifiutare l'offerta. |
| XIX | ✊ La serra unita | Il gigante fa pressione e il Berò sceglie da che parte stare: sciopera con i Dudu davanti agli uffici del gigante, con il suo cartello. |
| XX | 🌿 La Cooperativa dei Dudu | Il Maffucci diventa una cooperativa: Dudu Uno presidente, il Berò socio alla pari. **Finale.** L'ultima riga annuncia che Serre Globali tornerà: gancio per Maffucci S.p.A. |

## 4. Morale dei Dudu 😊 (dal XVI, da Il Maffucci)

Salvato in `capo.duduMorale` (0–100, parte da 60), conservato con il Capo tra Prestigio e Ascensione.

**Scende** a ogni giorno chiuso (`_capoCloseDay`): fatica −3, −1 in più se la quota della settimana è sopra la produzione normale dei Dudu. Le Epoche possono cambiarlo (sotto).

**Sale** con azioni sempre disponibili dall'app 🌿 Serra:

| Azione | Limite | Costo | Morale |
|---|---|---|---|
| 🍕 Pizza per tutti | 1 al giorno | `getScaledPrice(800)` | +8 |
| ☕ Giornata di pausa | 1 al giorno | produzione di oggi a metà | +15 |
| 💶 Aumento | livelli 1–5, uno a settimana | quota degli utili della settimana (−6% a livello) | +1 al giorno a livello |
| 🎉 Festa in serra | 1 a settimana | 🎖️ 3 Medaglie | +20 |

**Effetti:**
- Da 70 in su: +10% di piante, solo con `levels` in `getCapoDuduProduction` (fuori dalla quota, come gli altri bonus dei Dudu).
- Sotto 30: rischio di sciopero a ogni nuovo giorno (più basso il Morale, più alto il rischio).
- A 0: sciopero sicuro il giorno dopo.

## 5. Sciopero e picchetto

- Stato in `capo.strike` { day, reason, days }. I Dudu smettono di lavorare: produzione dei Dudu a 0.
- **I giorni di sciopero si tolgono dalla quota della settimana** (quota × giorni di lavoro / 7): la settimana non si perde per colpa dello sciopero.
- Avvisi: voce Da Fare in cima, messaggio di Dudu Uno, banner nel mattino.
- **Picchetto in persona:** al Maffucci i Dudu stanno davanti all'ingresso della serra con i cartelli, Dudu Uno al megafono (pool `_dudus` di `MaffucciZone`, spostati da `syncCapo`). Parlando con Dudu Uno si sceglie tra 2–3 proposte:
  - 💶 Aumento subito (un livello, anche se questa settimana era già preso);
  - 🎉 Festa pagata in euro (`getScaledPrice`) invece che in Medaglie;
  - 🤝 Parola del Berò (costa 👔 Influenza).
  Ogni proposta riporta il Morale ad almeno 55 e chiude lo sciopero.
- **Telefonata a Dudu Uno** dalla Rubrica (`callNpc`), per chi non può viaggiare: stesse proposte ma costano di più e il Morale torna solo a 45. Niente vicoli ciechi.
- **Forzatura:** con `questNeeds('reb_strike', 'reb_picket')` e nessuno sciopero in corso, lo sciopero parte entro 2 giorni (come l'amichevole della Juve).
- Dopo la Cooperativa (finale) niente più scioperi.

## 6. Prove della Ribellione (stesso motore della Prova dell'Impero)

Le Prove stanno in `RebellionCatalog.js` nella forma di `EMPIRE_ACQUISITIONS` e `empireAcquisitionFor(grado)` le trova dal XVI. Titolo della Prova: "La Prova della Ribellione". L'ultimo capitolo di ogni grado si chiude con una firma (soldi scalati + 👔), come l'acquisto dell'Impero: +4 🪙 e il pezzo della Casa dei Dudu.

| Grado | Capitoli (requisiti) | Epoca fissa e regola | Premio |
|---|---|---|---|
| XVI | 1 entra nella Casa dei Dudu · Morale 60 · 2 risolvi uno sciopero al picchetto · 1 Pizza · 3 1 settimana in quota · 2 domande del Consiglio · 4 firma l'accordo | 📣 L'Epoca del Sindacato: +1 👔 a sciopero risolto in persona, Morale −1 al giorno in più | bacheca sindacale nella Casa |
| XVII | 1 Aumento Lv.2 · 1 richiesta accolta · 2 settimana chiusa col Morale ≥ 70 · Festa · 3 3 richieste in tutto · 2 settimane in quota · Consiglio · 4 firma il contratto | 🤝 L'Epoca del Contratto: Aumenti −30% sugli utili, Pizza ×2 | il contratto incorniciato |
| XVIII | 1 rispondi a 2 volantini · 20 Dudu · 2 2 settimane col Morale ≥ 60 · Stagione · 3 rifiuta l'offerta del gigante · Consiglio · 4 firma il patto | 🏢 L'Epoca della Concorrenza: Morale −2 al giorno in più, piante +15% (solo con `levels`) | volantino strappato incorniciato |
| XIX | 1 picchetto davanti all'ufficio vendite di Serre Globali · Morale 70 · 2 3 picchetti in tutto · 2 richieste accolte · 3 Morale 80 · 2 settimane in quota · Consiglio · 4 firma lo striscione | ✊ L'Epoca Tutti Insieme: in sciopero la produzione va a metà invece che a zero, ma i volantini pesano di più | striscione della serra unita |
| XX | 1 assemblea nella Casa · Morale 85 · 2 3 richieste accolte · 2 settimane col Morale ≥ 70 · 3 Morale 90 · 2 settimane in quota · 3 domande del Consiglio · 4 firma la Cooperativa | 🌿 L'Epoca della Cooperativa: richieste accolte +15 invece di +10, Festa 2 🎖️ in più | **finale** (targa della Cooperativa) |

**Finale (XX):** scena "La Cooperativa dei Dudu" (Dudu Uno presidente, il Berò socio alla pari, la Friggitora con la torta), titolo per sempre 🌿 **Socio della Cooperativa**, +10% di piante per sempre (con `levels`), niente più scioperi. Ultima riga: Serre Globali S.p.A. tornerà.

**Dal XXI:** giro delle Epoche da `grado − 21`: una regola di prima (`RULE_ORDER`) più, a gradi alterni, una dell'Impero (`EMPIRE_RULE_ORDER`) o della Ribellione (`REBELLION_RULE_ORDER`). Niente Prova nuova, torna la Prova della Serra.

## 7. Zona 3D: Casa dei Dudu

- Casetta rossa a Ovest della serra, oltre il furgone (x −29,6…−22, z 11–19 locali, porta a Est): il pollaio sta fuori dai confini camminabili.
- `src/game/entities/DuduHouse.js`, costruito da `buildMaffucciLife` come l'Attico (`zone._duduHouse`, `sync(gs)` da `syncCapo`, `update` dal suo `update`), visibile dal XVI da Il Maffucci.
- Dentro: panche dell'assemblea, bacheca del Morale su canvas (ridisegnata solo quando cambia, `screenReady`, niente `shadowBlur`), un pezzo per grado sui muri. Solo emissivi, niente luci nuove, collider con `isActive`.
- Entrare conta `house` (requisito `reb_house`).
- Picchetto: cartelli (una mesh riusata) in mano ai Dudu davanti alla serra durante lo sciopero; al XIX anche davanti all'ufficio vendite di Serre Globali (`GIANT_OFFICE`, x 40–48, z 24–30, davanti al parcheggio), che chiude quando si firma lo striscione.

## 8. Fasi

| Fase | Contenuto | Stato |
|---|---|---|
| 0 | Questo documento | ✔️ |
| 1 | Morale, azioni, sciopero, picchetto, telefonata a Dudu Uno, Casa dei Dudu base, Prova ed Epoca del XVI | ✔️ v5.123.0 |
| 2 | XVII · il contratto (richieste, Aumento a livelli) | ✔️ v5.124.0 |
| 3 | XVIII · il gigante (volantini, offerta da rifiutare) | ✔️ v5.125.0 |
| 4 | XIX · la serra unita (picchetto davanti agli uffici del gigante) | ✔️ v5.126.0 |
| 5 | XX · finale della Cooperativa e giro dal XXI | ✔️ v5.127.0 |

Ogni fase è una versione a sé con il suo `docs/missioni/ascensione-NN.md` (✅/🟡/🔴 e la forzatura di ogni requisito a fortuna). I minigiochi non si toccano: `node tools/balance-sim.mjs` deve uscire con 0.
