# Maffucci S.p.A. — Ascensione XXI–XXV

> Documento di lavoro (gennaio 2027, gioco alla `v5.127.0`). Seguito di `docs/ribellione-dei-dudu.md` (gradi XVI–XX, chiuso in v5.127.0).

---

## 1. Dove siamo

La Ribellione dei Dudu finisce al XX con la Cooperativa: Dudu Uno presidente, il Berò socio alla pari, niente più scioperi. Sotto la torta c’è una lettera di Serre Globali S.p.A.: “Ci rivedremo. Il mercato è grande.”

Dal XXI oggi c’è solo il giro delle Epoche. Maffucci S.p.A. porta il Maffucci in Borsa per battere Serre Globali con le sue stesse armi.

## 2. Tono (regola fissa)

- Serre Globali S.p.A. resta un’azienda inventata e comica.
- **Borsa vera come cornice:** il Maffucci si quota a **Wall Street** (New York) con il titolo `MAFF`; il traguardo è **entrare nell’S&P 500**.
  - Si possono citare luoghi e cose pubbliche: la campanella di Wall Street, il toro di Bowling Green, Times Square, il Nasdaq o il Dow in un titolo del TG, il volo per New York.
  - Nessun valore vero: mai il valore dell’S&P 500 né prezzi di aziende reali. Si mostra solo il prezzo di `MAFF`, inventato.
  - Nessuna azienda vera come personaggio o come titolo da comprare, nessuna persona reale.
  - Nessun consiglio d’investimento: una riga in piccolo nella schermata della Borsa dice che è un gioco e i numeri sono inventati.
- I Dudu restano soci alla pari della Cooperativa.
- In UI niente probabilità. Il prezzo di `MAFF` e la variazione del giorno si mostrano: sono dati del gioco, come il PolpoCoin.

## 3. La storia

| Grado | Prova | Storia in breve |
|---|---|---|
| XXI | 🔔 La quotazione a Wall Street | La Cooperativa compra il terreno dove c’era l’ufficio di Serre Globali e ci costruisce la Sede. Il Berò vola a New York e suona la campanella: `MAFF` è quotato. |
| XXII | 💶 Il primo dividendo | Il titolo deve crescere e pagare: dividendi al Berò e alla Cooperativa. |
| XXIII | 📊 La guerra dei prezzi | Serre Globali torna con prezzi bassi e pubblicità: si combatte per la quota di mercato della Versilia. |
| XXIV | ⚔️ La scalata | Serre Globali compra di nascosto le azioni sul mercato. Il Berò e la Cooperativa difendono la maggioranza. |
| XXV | 🏙️ Maffucci S.p.A. nell’S&P 500 | Il Maffucci compra Serre Globali ed entra nell’S&P 500. **Finale.** |

## 4. 📈 Le azioni del Maffucci (dal XXI)

Stato in `gameState.spa` (salvato, tenuto tra Prestigio e Ascensione).

- **Quotazione:** con la campanella di Wall Street (`ringSpaBell`, una volta sola) il titolo parte da 100 punti. Il Berò ha il 40%, la Cooperativa il 40%, il mercato il 20%.
- **Prezzo:** a ogni nuovo giorno si avvicina al suo **valore giusto** (un po’ al giorno) più un po’ di rumore, con un tetto al movimento del giorno. Il valore giusto sale con le settimane della Serra in quota di fila e con il Morale dei Dudu (dal XXIII anche con la quota di mercato). Chi gioca bene lo vede salire, ma non all’infinito.
- **Forzatura:** con una missione che chiede un prezzo, il valore giusto è almeno il prezzo chiesto più un margine, e il titolo tende al rialzo.
- **Compra e vendi:** quote dell’1%, un’operazione al giorno, commissione del 2%. Prezzo di una quota = `getScaledPrice(base) × prezzo / 100`. Non si scende sotto il 20%.
- **Dividendo della Domenica:** solo con la settimana in quota, `getScaledReward(base)` × quote / 40 × prezzo / 100.
- **Perché non si sfrutta:** il prezzo cambia solo a nuovo giorno e quello di domani non si vede; commissione e un’operazione al giorno; non è un minigioco (RTP invariati).

## 4 bis. 🤝 Soci e assemblea (dal XXII)

A ogni dividendo anche la Cooperativa incassa il suo (Morale +3). Una volta a settimana si tiene l’assemblea dei soci al tavolo della sala dei soci, nella Sede (o in videochiamata se oggi non si può viaggiare): Morale +4.

> Dalla Fase 2 il gioco è passato alla **v6.0.0**: 128 versioni della 5 erano troppe. Le fasi dopo sono v6.1.0, v6.2.0, v6.3.0.

## 5. 📊 Sfida con Serre Globali (dal XXIII)

Quota di mercato `spa.market` (0–100, parte da 50). A ogni bilancio della Domenica Serre Globali attacca (testo) e toglie qualche punto; il Maffucci ne guadagna con la settimana in quota e il Morale alto. Campagne del Berò (📣 Pubblicità, 🚚 Consegne veloci, 🌱 Piante bio), una a settimana per tipo. Con una missione sulla quota l’attacco è più debole.

## 6. ⚔️ La scalata (XXIV)

Serre Globali compra le quote del mercato (`spa.sgShares`). Sotto il 51% di Berò + Cooperativa scatta l’avviso; si risponde comprando quote o con il patto dei soci (una volta, costa 👔). Serre Globali non passa mai il 49%: nessun vicolo cieco.

## 7. Epoche

| Grado | Epoca | Regola |
|---|---|---|
| XXI | 🔔 L’Epoca della Borsa | Il titolo si muove di più, ma i dividendi valgono una volta e mezza. |
| XXII | 💶 L’Epoca dei Soci | Il dividendo alza di più il Morale dei Dudu (+6 invece di +3), commissione doppia. |
| XXIII | 📊 L’Epoca del Mercato | Campagne a metà prezzo, attacchi più forti. |
| XXIV | ⚔️ L’Epoca della Scalata | Quote più care, valore giusto più alto. |
| XXV | 🏙️ L’Epoca del Gruppo | (finale) |

Dal XXVI il giro delle Epoche riparte da `grado − 26`, con una regola di sempre più, a turno, una dell’Impero, della Ribellione o della S.p.A.

## 8. 3D: la Sede della S.p.A.

Palazzo di vetro dove c’era l’ufficio vendite di Serre Globali, davanti al parcheggio verso gli uffici (`SpaHQ.js`, coordinate locali del Maffucci). Dentro il tabellone di `MAFF` su canvas (ridisegnato solo quando cambia, con `screenReady`, senza `shadowBlur`) e un pezzo per grado. Solo emissivi, nessuna luce nuova, collider con `isActive`.

## 9. Fasi

| Fase | Grado | Stato |
|---|---|---|
| 0 | documento | ✔️ v5.128.0 |
| 1 | XXI · titolo `MAFF`, campanella, Sede col tabellone, Epoca della Borsa | ✔️ v5.128.0 |
| 2 | XXII · dividendi ai soci, sala dei soci, assemblea | ✔️ v6.0.0 |
| 3 | XXIII · quota di mercato, campagne, attacchi, mappa del mercato | ✔️ v6.1.0 |
| 4 | XXIV · aumento di capitale, la scalata, patto dei soci, cassaforte | ✔️ v6.2.0 |
| 5 | XXV · finale (Serre Globali del Maffucci, S&P 500, Presidente), giro dal XXVI | ✔️ v6.3.0: completo |
