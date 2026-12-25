# Casinò Berò — Il Menù della Friggitora

Browser game 3D in stile **low-poly** sviluppato con **Three.js** e **Vite**, interamente lato client (zero server backend) e giocabile sia da **desktop** che da **mobile**.

**Gioca online:** https://casino-bero.alexarrig.workers.dev

## Concept & Gameplay
Parodia goliardica dedicata a **Nicola ("Berò")** — 38 anni, anti-lavoro assoluto — e ai piatti preparati ogni giorno da sua madre, **La Friggitora**:

- **Menù del Giorno Reale (deterministico):** ogni giorno reale (`Europe/Rome`) genera i 3 piatti vincenti della Friggitora (**Pranzo**, **Merenda** e **Cena**) scelti tra classici toscani e italiani (*Pollo alla griglia e patate novelle*, *Finocchini gratinati*, *Tortelli al ragù*, *Pasta al pesto*, *Ribollita*, *Schiacciata con la finocchiona*, *Fritto misto della Friggitora*, ecc.).
- **Giornate Extra:** completato il menù reale di oggi (+25% bonus + Streak giornaliero), puoi avviare giornate simulate infinite per continuare a scommettere e accumulare soldi.
- **Power-Up & Premi Anti-Lavoro:** al **Negozio di Berò** puoi comprare power-up consumabili (*Annusa il Corridoio*, *WhatsApp a Berò*, *Olio Bollente 2x*, *Polizza Divano*) e trofei collezionabili (*Ciabatte Deluxe*, *Console del Salotto*, *Padella d'Oro*, *Diploma Anti-Lavoro*) che aumentano le vincite e compaiono fisicamente in 3D al centro della sala.
- **Slot della Friggitora:** 2 slot machine 3D a tema sul lato della sala per fare qualche giro extra.

## Comandi di Sviluppo

```bash
# Installa le dipendenze
npm install

# Avvia il dev server locale
npm run dev

# Genera la build statica di produzione in dist/
npm run build

# Compila e pubblica su Cloudflare Workers Static Assets
npm run deploy
```

## Controlli

### Desktop
| Tasto | Azione |
| --- | --- |
| `W` `A` `S` `D` / Frecce | Movimento nella sala 3D |
| `Shift` | Camminata veloce |
| `Mouse` | Visuale in prima persona (PointerLock) |
| `E` o `Click sinistro` | Interagisci con il tavolo / postazione |
| `M` / `B` | Apri subito il Menù del Giorno / Negozio di Berò |
| `R` | Chiedi la Paghetta della Mamma (`+50 €` sotto `20 €`) |
| `F` | Mostra/nascondi contatore FPS |
| `Esc` | Chiudi modale o apri pausa |

### Mobile / Touch
| Controllo | Azione |
| --- | --- |
| Joystick virtuale (in basso a sinistra) | Cammina (a fondo corsa attiva la corsa) |
| Trascinamento su schermo | Ruota la visuale in prima persona |
| Pulsante `SCOMMETTI` / `NEGOZIO` / `GIOCA` | Interagisci con la postazione inquadrata |
| Barra rapida in alto (`🍝 🥪 🍗` / `🛋️ Shop`) | Apri subito il Menù del Giorno o il Negozio |
| Pulsante `+50 € Mamma` | Appare automaticamente sotto i `20 €` |
| Pulsante `⏸` | Menu di pausa |

## Deploy Gratuito su Cloudflare

Il progetto è configurato con [cloudflare.config.ts](./cloudflare.config.ts) per **Cloudflare Workers Static Assets** (piano gratuito):

```bash
# Primo accesso (una sola volta)
npx cf auth login

# Build + pubblicazione diretta su https://casino-bero.alexarrig.workers.dev
npm run deploy
```
