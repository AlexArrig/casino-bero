# Missioni · Ascensione XXI (Maffucci S.p.A. · La quotazione a Wall Street)

Gradi: ✅ dipende solo dal giocatore · 🟡 a fortuna ma già forzata · 🔴 può bloccare · ⚠️ bloccata da condizioni del giocatore (infortunio, mezzi, Sospetto).

**Epoca:** 🔔 L’Epoca della Borsa (v5.128.0), regola “La Borsa”: MAFF si muove di più ogni giorno (`noiseMult` e `dayCapMult` 1,5), ma i dividendi della Domenica valgono una volta e mezza (`dividendMult` 1,5). Titolo dell’Epoca: Quotato a Wall Street.

## Storia, Prove del Patron, arco del Maffucci e Stagioni del Capo

Come al grado X (`ascensione-10.md`): stessa scala, stesse Prove a rotazione.

## Prova della S.p.A. · 🔔 La quotazione a Wall Street

Si apre da Il Maffucci (`isSpaOpen`: grado ≥ 21, Capo e `isCapoKing`), come l’Impero e la Ribellione. Si chiude firmando la quotazione: +4 🪙 e la campanella d’oro nella Sede della S.p.A. Misura su un salvataggio finto al XXI: prezzo 125,8 Bld €, 15 👔.

| Capitolo | Requisito | Grado | Perché / forzatura |
|---|---|---|---|
| 1 · La Sede | Entra nella Sede della S.p.A. al Maffucci | ✅ | Conta a ogni ingresso (`hq`); `spa_hq` accorcia l’incidente col Liberty. La Sede è davanti al parcheggio, verso gli uffici, dove c’era Serre Globali. |
| 2 · La campanella | Vola a New York e suona la campanella di Wall Street | ✅ | Dall’app 📈 Borsa, una volta sola: non al mattino, non con la Juve, partenza entro le 15:00, volo 25.000 € base, +4 ore. Si può fare da casa anche da infortunato. |
| 2 | Compra 2 quote di MAFF | ✅ | Un’operazione al giorno, dopo la campanella: due giorni. |
| 3 · Il primo bilancio | Chiudi 2 settimane della Serra in quota | ✅ | Come al XI. |
| 3 | Incassa 1 dividendo di MAFF la Domenica | ✅ | Arriva a ogni settimana in quota dopo la campanella: le settimane sopra lo danno. |
| 4 · La quotazione | Firma la quotazione (prezzo scalato + 15 👔) | ✅ | Prezzo base 12.000.000 €. |

Nessun requisito 🔴.

## Il titolo MAFF

- Prezzo in punti, 100 alla campanella. A ogni nuovo giorno si avvicina del 10% al **valore giusto** (100 × (1 + 0,04 × settimane in quota di fila, fino a 10) × 1,12 con il Morale a 70 o più, × 0,88 sotto 40), più un rumore di ±3% e con un tetto dell’8% al giorno (con l’Epoca ±4,5% e 12%). Minimo 40 punti.
- Simulazione (60 giorni): chi tiene la Serra in quota e i Dudu contenti arriva in media a ~143 punti, con un massimo intorno a 168; chi gioca a metà resta intorno a 104; chi compra e vende a caso perde in media (commissione del 2%).
- Quote: il Berò parte col 40% (non si vende: niente soldi gratis), la Cooperativa ha il 40%, il mercato il 20%. Compra o vendi l’1% al giorno: prezzo `getScaledPrice(200.000)` × prezzo / 100, commissione compresa.
- Dividendo della Domenica, solo con la settimana in quota: `getScaledReward(20.000)` × quote / 40 × prezzo / 100 (× 1,5 con l’Epoca).
- Requisito `kind: 'spaPrice'` (prezzo di adesso, per i gradi dopo): con la missione il valore giusto è almeno il prezzo chiesto + 6 e c’è una spinta del 2% al giorno (in media 4 giorni da 100 a 110).

## Dal grado XXII

Finché non c’è la Fase 2: nessuna Prova nuova, torna la Prova della Serra, Epoche a giro da `grado − 21`. MAFF continua a muoversi e a pagare dividendi.
