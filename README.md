# Casinò Berò — Camera, Serra & Menù della Friggitora

Browser game 3D in stile **low-poly** sviluppato con **Three.js** e **Vite**, interamente lato client (zero server backend) e giocabile sia da **desktop** che da **mobile**.

**Gioca online:** https://casino-bero.alexarrig.workers.dev

## Concept & Gameplay Loop
Vivi il sogno di vita del **Berò** — tra la sua camera da gaming da sogno, il lavoro sul muletto in una serra di fiori, la **Mossa del Giaguaro**, le console, la **Jeep Avenger** e i piatti preparati ogni giorno da sua madre, **La Friggitora**:

- **Sistema Giorni & Orari (`Giorno 1, Giorno 2...`):** ogni giorno inizia alle `07:30` nel letto in **Camera di Berò** prima di alzarti:
  - **📱 Scrolla Instagram** e **👀 Guarda le Donnine**: azioni mattutine sotto le coperte che danno bonus morale sulle vincite del giorno.
  - **🚜 Vai a Lavoro (Muletto in Serra di Fiori — 7 giorni su 7):**
    - `~20%` **🤒 Malattia** per il resto della settimana (a casa con mutua).
    - `~12%` **🩹 Infortunio** col muletto per 2 settimane (14 giorni a casa con INAIL).
    - `~68%` **💶 Turno completato (`+80 €`)**: il **Pranzo viene saltato** (dato dal lavoro) e torni a casa alle `16:30`.
  - **🐆 Mossa del Giaguaro:** fai finta di non sentire le sveglie, salti il lavoro, ti svegli alle `12:30` e non perdi il Pranzo della Friggitora!
- **Camera di Berò 3D:** collegata via porta alla Cucina/Casinò, include la **postazione gaming ad alto livello** (2 schermi orizzontali sotto + 1 schermo curvo sopra puntato verso la sedia ergonomica + PC tower RGB con ventole rotanti) per **Nerdare / aprire Discord** e il **Letto** per passare al giorno successivo.
- **Cucina / Casinò della Friggitora:** scommetti su **Pranzo**, **Merenda** e **Cena** — con **Finocchini gratinati** e **Pollo alla griglia e patate novelle** sempre presenti tra i piatti del giorno!
- **Negozio dei Sogni del Berò, Concessionaria & Console:**
  - **🚙 Jeep Avenger:** `27.000 €` in contanti oppure **`45.000 €` a rate** (`250 €/giorno`, anticipo `0 €`), con modello 3D esposto in sala, `+50%` vincite e `+30 €` extra in serra!
  - **🎮 Console giocabili (visibili in 3D in Camera):** **Nintendo Switch** (*Corsa col Muletto in Serra*), **PlayStation 5** (*Rigori del Berò*), **Steam Deck** (*Riflessi della Friggitora*, giocabile anche sotto le coperte!).
  - **☁️ Login, Classifica Amici & Bacheca (Cloudflare D1):** registrati o accedi per salvare nel cloud, competere nella classifica globale (*Patrimonio*, *Giorni a Casa*, *Mosse del Giaguaro*) e lasciare messaggi sulla Bacheca Amici.
  - **🚗 Garage Esterno & Tuning Jeep Avenger:** esci dal lato Est della cucina per vedere e personalizzare colore, tetto e adesivo della tua Jeep Avenger in 3D!
  - **👩 La Friggitora 3D, ♠️ Texas Hold'em (Tavolo da 6 con Il Polpo & La Friggitora), 🎡 Roulette del Berò & 🃏 Blackjack del Divano:** personaggi 3D, particelle vapore/coriandoli, audio procedurale Web Audio API e tutti i tavoli casinò giocabili!
  - **📱 Smartphone del Berò, 🎟️ Gratta & Vinci & ➕ Piatti degli Amici:** HUD ultra-pulito con launcher Smartphone (`P` su desktop), Gratta & Vinci grattabile col dito (1 gratis al giorno), piatti personalizzati proposti dagli amici su D1, upgrade 3D della Camera (*Mini-Frigo*, *Dolby*, *Tappeto LED RGB*, *TV 85"*), ciclo luce Giorno/Tramonto/Sera, modalità **PWA installabile** e selettore sensibilità touch / risparmio batteria.
  - **🎲 Eventi Casuali & Obiettivi:** *Domenica dalla Nonna*, *Offerta Finocchini*, *Mini-gioco Serra con Finta Caduta*, *Chiamata del Capo della Serra*, *Visita Fiscale INPS* a tempo (corri al letto!) e 8 obiettivi con premi in `€`.
  - **⚡ Power-Up & Trofei 3D:** *Annusa il Corridoio*, *WhatsApp a Berò*, *Olio Bollente 2x*, *Polizza Divano* e Premi sul piedistallo 3D.

## Comandi di Sviluppo

```bash
npm install
npm run dev
npm run build
npm run deploy
```
