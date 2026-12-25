# Casino Bero

Browser game 3D in stile **low-poly** sviluppato con **Three.js** e **Vite**, interamente lato client (zero server backend).

Esplora la sala del casinò in prima persona e prova le postazioni di gioco (Slot Machine 3D già giocabile nel prototipo iniziale; tavoli di Roulette e Blackjack predisposti per le prossime iterazioni).

## Comandi di Sviluppo

```bash
# Installa le dipendenze
npm install

# Avvia il dev server locale
npm run dev

# Genera la build statica di produzione in dist/
npm run build

# Anteprima locale della build di produzione
npm run preview
```

## Controlli

| Tasto | Azione |
| --- | --- |
| `W` `A` `S` `D` / Frecce | Movimento nella sala |
| `Shift` | Camminata veloce |
| `Mouse` | Visuale in prima persona (PointerLock) |
| `E` o `Click sinistro` | Interagisci con la postazione inquadrata |
| `R` | Ricarica fiches di emergenza (quando a 0) |
| `F` | Mostra/nascondi contatore FPS |
| `Esc` | Menu di pausa |

## Struttura del Progetto

```text
/
├── public/                 # Asset statici (.glb, texture, suoni)
├── src/
│   ├── main.js             # Bootstrap del gioco
│   ├── core/
│   │   ├── Engine.js       # Renderer, Scene, Camera, Resize, Game Loop
│   │   ├── InputManager.js # Tastiera, Mouse e PointerLock
│   │   └── AssetLoader.js  # Caricamento asincrono con progress bar
│   ├── game/
│   │   ├── GameState.js    # Stati globali e saldo fiches
│   │   ├── World.js        # Sala casinò low-poly, luci, collisioni
│   │   └── entities/
│   │       ├── Player.js       # Controller FPS e raycast interazioni
│   │       ├── SlotMachine.js  # Slot Machine 3D interattiva
│   │       └── CasinoTable.js  # Tavoli low-poly (Roulette, Blackjack)
│   ├── ui/
│   │   └── HUD.js          # Overlay menu, mirino, fiches, toast, pausa
│   └── style.css           # Stili canvas full-screen e HUD
├── index.html
├── package.json
├── vite.config.js
└── GEMINI.md
```

## Deploy Gratuito su Cloudflare Pages

1. Accedi a **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**.
2. Seleziona il repository `AlexArrig/casino-bero`.
3. Imposta:
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Avvia il deploy.
