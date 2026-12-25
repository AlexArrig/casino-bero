# GEMINI.md — Browser Game 3D con Three.js

## 1. Contesto e Obiettivo del Progetto

Questo repository contiene **Casino Bero**, un browser game 3D sviluppato in Three.js e Vite, pensato per girare interamente lato client (zero server backend) ed essere pubblicato gratuitamente come sito statico su Cloudflare Pages.

> **Nota per l'agente:** Questo file definisce le regole base del progetto. Le meccaniche specifiche, lo stile visivo e i dettagli di gameplay verranno definiti ed estesi iterativamente dall'utente in chat. Prima di implementare nuove feature complesse, proponi sempre un breve piano di implementazione.

---

## 2. Stack Tecnologico

- **Bundler / Dev Server:** Vite (Vanilla JavaScript).
- **Motore 3D:** `three` (ultima versione stabile).
- **UI / HUD:** HTML/CSS leggero sovrapposto al `<canvas>` (niente framework pesanti se non strettamente necessari).
- **Asset 3D / Audio:** Formati ottimizzati per il web (`.glb` con compressione Draco se pesanti, texture `.webp` / `.ktx2`, audio `.ogg` / `.mp3`). In fase di prototipazione usa geometrie procedurali Three.js prima di introdurre asset esterni.
- **Hosting:** Static build (`dist/`), compatibile con Cloudflare Pages, Vercel e GitHub Pages.

---

## 3. Struttura del Repository

Mantieni il codice modulare e separato per responsabilità:

```text
/
├── public/                 # Asset statici (modelli .glb, texture, suoni)
├── src/
│   ├── main.js             # Entry point, bootstrap del gioco
│   ├── core/
│   │   ├── Engine.js       # Renderer, Scene, Camera, Resize, Game Loop
│   │   ├── InputManager.js # Tastiera, Mouse, PointerLock / Touch
│   │   └── AssetLoader.js  # Caricamento asincrono con progress bar
│   ├── game/
│   │   ├── GameState.js    # Stato globale (MENU, PLAYING, PAUSED, GAMEOVER)
│   │   ├── World.js        # Luci, ambiente, terreno/mappa, fisica base
│   │   └── entities/       # Player, postazioni di gioco, oggetti interattivi
│   ├── ui/
│   │   └── HUD.js          # Gestione overlay HTML (punteggio, menu, FPS)
│   └── style.css           # Stili full-screen canvas + HUD
├── index.html
├── package.json
├── vite.config.js          # Base path configurabile per deploy statico
├── GEMINI.md               # Questo file di regole
└── README.md               # Istruzioni di avvio e link al gioco pubblicato
```

---

## 4. Standard di Sviluppo Three.js & Performance

- **Game Loop Deterministico:** Usa `requestAnimationFrame` con calcolo del `deltaTime` limitato (es. `Math.min(delta, 0.05)`) per evitare salti fisici quando la scheda del browser va in background.
- **Gestione Risorse & Memoria:** Quando rimuovi oggetti dalla scena, chiama sempre `.dispose()` su `geometry`, `material` e `texture` per evitare memory leak WebGL.
- **Rendering & Responsività:**
  - Imposta `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))` per bilanciare nitidezza e prestazioni.
  - Gestisci sempre l'evento `window.resize` aggiornando `camera.aspect`, `camera.updateProjectionMatrix()` e `renderer.setSize()`.
  - Abilita `antialias: true` e gestisci correttamente il tone mapping (`THREE.ACESFilmicToneMapping`) e lo spazio colore (`THREE.SRGBColorSpace`).
- **Controlli e Accessibilità:** Disaccoppia sempre gli input dalla logica di movimento (usa `InputManager`) così da poter aggiungere facilmente supporto mobile/gamepad in seguito.
- **Nessun codice monolitico:** Non scrivere tutto in `main.js`. Ogni entità o sistema deve avere il proprio modulo con metodi chiari (`init`, `update(dt)`, `dispose`).

---

## 5. Flusso di Lavoro dell'Agente

- **Esplora → Pianifica → Esegui:** Prima di scrivere o modificare più file, riassumi brevemente cosa stai per fare e quali file toccherai.
- **Verifica prima di concludere:** Dopo ogni modifica significativa, esegui `npm run build` per verificare che non ci siano errori di bundling, import rotti o problemi di sintassi.
- **Prototipazione incrementale:** Costruisci prima un Vertical Slice giocabile (scena, luci, player, movimento, obiettivo base) e solo dopo aggiungi rifiniture grafiche, particelle e audio.
- **Aggiornamento documentazione:** Se introduci nuovi comandi, dipendenze o meccaniche chiave, aggiorna `README.md`.

---

## 6. Git & Pubblicazione Gratuita (Zero Server)

- **Commit:** Usa messaggi chiari e concisi in stile Conventional Commits (`feat:`, `fix:`, `refactor:`, `chore:`). Non committare mai `node_modules/` o `dist/`.
- **Configurazione Vite per deploy:** Assicurati che `vite.config.js` usi `base: './'` in modo che i percorsi relativi agli asset in `public/` funzionino su qualsiasi host statico.
- **Target di deploy:** Cloudflare Pages (build command `npm run build`, output directory `dist`).
- **Repository:** `https://github.com/AlexArrig/casino-bero.git`

---

## 7. Specifiche del Gioco

- **Genere / Concept:** Casinò 3D esplorabile con mini-giochi (Slot Machine, Roulette, Blackjack…)
- **Visuale / Camera:** Prima persona (FPS exploration)
- **Stile Visivo:** Low-poly stilizzato (geometrie procedurali Three.js)
- **Controlli principali:** `WASD` / Frecce per muoversi, Mouse (PointerLock) per guardarsi intorno, `E` / Click per interagire, `Esc` per pausa
- **Target di deploy scelto:** Cloudflare Pages
