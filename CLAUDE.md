# Casinò Berò — Contesto, Architettura e Regole del Progetto

> **Sincronizzazione modelli:** `GEMINI.md` e `CLAUDE.md` devono restare **sempre identici e sincronizzati** ad ogni modifica architetturale o di versione, così l'utente può passare liberamente tra modelli Gemini e Claude senza perdere contesto.

---

## 1. Panoramica & Infrastruttura Live

- **Nome progetto:** **Casinò Berò — Il Sogno di Vita del Berò**
- **Versione attuale:** `v5.46.0`
- **Repository locale:** `C:\Users\alexa\Desktop\casino-bero`
- **Repository GitHub:** `https://github.com/AlexArrig/casino-bero.git` (branch `main`)
- **URL Produzione:** `https://casino-bero.alexarrig.workers.dev`
- **Stack:**
  - **Frontend:** Vanilla JS (ES Modules) + **Three.js** (`^0.188.0`) + **Vite 8** (`@cloudflare/vite-plugin`), UI/HUD HTML+CSS leggero sopra `<canvas>`.
  - **Backend / Edge:** **Cloudflare Workers + Static Assets** configurato tramite `cloudflare.config.ts` (`cf/config`, CLI ufficiale `cf` v1.4.0 — NON usare Wrangler per deploy/build).
  - **Database:** **Cloudflare D1** (`casino-bero-db`, ID `ede0bd1a-e9c5-4bff-b3f1-0c96f49a96b9`, binding `env.DB`).
  - **Multiplayer Real-Time:** **Cloudflare Durable Object** `LobbyRoom` (storage `sqlite`, WebSocket Hibernation API, binding `env.LOBBY` + export `LobbyRoom` in `worker/index.js`).

### Comandi Essenziali (Windows PowerShell 5.1)
> **Nota shell Windows:** usare `;` e `$LASTEXITCODE` (mai `&&` / `||` in PowerShell 5.1), usare `npm.cmd` e `.\node_modules\.bin\cf.cmd`.

```powershell
# Build produzione (SSR Worker + Client Static Assets in .cloudflare/output/v1/)
npm.cmd run build

# Deploy produzione su Cloudflare Workers (dopo npm.cmd run build)
.\node_modules\.bin\cf.cmd deploy --prebuilt

# Nuove canzoni nella Radio (MP3 in canzoni-nuove\, poi tutto in automatico: versione, build, commit, deploy)
npm.cmd run canzoni

# Verifica live dopo ogni deploy
node -e "(async () => { console.log(await (await fetch('https://casino-bero.alexarrig.workers.dev/api/version')).json()); })()"
```

---

## 2. Regole Inderogabili (Persona, Copy, Qualità)

1. **Lingua:** Rispondere sempre in **italiano**, in modo conciso e pratico.
2. **Niente `@` davanti agli username:** Mai aggiungere la chiocciola `@` davanti ai nomi utente in nessuna UI, classifica, notifica o API (es. `AlexArrig`, mai `@AlexArrig`).
3. **Italiano corretto:** Usare sempre **`del Berò`** (`Camera del Berò`, `Negozio del Berò`, `TV del Berò`, `Garage del Berò`, `Letto del Berò`), mai `di Berò`.
4. **Termini vietati nel copy del gioco:**
   - MAI citare `"38"` / `"38 anni"`, `"anti-lavoro"`, `"zero CV"`.
   - MAI inserire contenuti discriminatori o insulti razziali.
   - Il benzinaio di Marika è sempre **`IP`** (mai `Q8` nei testi mostrati all'utente).
5. **Niente spoiler né percentuali di probabilità in UI:**
   - Non mostrare percentuali di probabilità/chance o contatori di pity nelle schermate di gioco (moltiplicatori, quote piatti e percentuali nel Changelog vanno invece tenuti).
   - **Indizi dei piatti (`menuCatalog.js`):** gli indizi WhatsApp/Discord devono **aiutare** (cottura, mare/terra, dolce/salato, profumo, stile) **senza mai nominare il piatto preciso né gli ingredienti diretti**.
6. **Versioning & Deploy Discipline:**
   - Ogni modifica deployata aggiorna sia `package.json` (`"version"`) che `src/game/ChangelogData.js` (`APP_VERSION` + nuova voce in `CHANGELOG_ENTRIES`).
   - Eseguire sempre `npm.cmd run build` + test/verifiche Node prima di fare commit (`Conventional Commits`) e deploy.
   - Non committare mai `node_modules/` o `dist/`.
   - Dopo il deploy, verificare sempre `/api/version` live e il bundle JS caricato in produzione.

---

## 3. Mappa Completa del Repository

```text
/
├── cloudflare.config.ts          # Config Cloudflare Workers: D1 (DB) + Durable Object (LobbyRoom / LOBBY)
├── vite.config.js                # Vite 8 + @cloudflare/vite-plugin (chunking three-vendor)
├── package.json                  # Versione corrente (5.46.0) + script build/deploy
├── GEMINI.md / CLAUDE.md         # Documentazione sincronizzata per modelli Gemini & Claude
├── docs/capo-della-serra.md     # Progetto del post-promozione a fasi (Fase 1 fatta in v5.46.0): Stagioni del Capo, Dudu, Reggia e Ala Reale, nuovi giochi
├── public/                       # Audio soundtrack MP3, voci del Berò in audio/voci/ (inps.mp3: `sound` 'inps' a inizio malattia/infortunio/incidente, volume legato alla barra della musica), emblema SSL, asset statici
├── canzoni-nuove/                # Cartella di appoggio: MP3 da aggiungere alla Radio (non versionati)
├── tools/
│   ├── add-songs.mjs             # Aggiunge gli MP3 di canzoni-nuove/ a src/game/data/soundtrack.json + versione/changelog
│   ├── pubblica-canzoni.ps1      # npm.cmd run canzoni: add-songs + build + commit + push + deploy + verifica
│   └── balance-sim.mjs           # Simulatore RTP dei minigiochi (legge src/game/GameBalance.js): node tools/balance-sim.mjs
├── worker/
│   └── index.js                  # API Worker (Auth PBKDF2, Recovery Codes, Admin AlexArrig, Cloud Save,
│                                 # Leaderboard, Weekly Seed, Wall, Custom Dishes, Records, Version,
│                                 # flag dev per utente: tabella user_flags, /api/auth/flags, /api/admin/set-dev)
│                                 # + export class LobbyRoom extends DurableObject (WebSocket Hub)
└── src/
    ├── main.js                   # Bootstrap, game loop, wiring modali, LobbyClient & RemotePlayersManager
    │                             # (`onGlobalKeyDown`: Tab/P telefono apri-chiudi, Esc chiude la schermata o mette in pausa)
    ├── style.css                 # Stili completi HUD, modali, mobile compact HUD, PokerStars, online badge
    ├── core/
    │   ├── Engine.js             # Renderer Three.js, ACESFilmic, resize, deterministic dt loop
    │   ├── InputManager.js       # Keyboard/Mouse PointerLock + Touch look/move/jump
    │   ├── GamepadController.js  # Supporto controller (Xbox/PS/Standard Gamepad API + rumble)
    │   ├── SettingsManager.js    # Scale UI separata Desktop/Mobile, qualità grafica, radar, multiplayerMode
    │   ├── SoundManager.js       # SFX WebAudio, musica anni '30 (slider volume), Radio MP3 + stazioni online, voci registrate `playVoiceClip` (abbassa musica/radio; dalla `v5.45.6` volume = barra musica × `RADIO_MAX_VOLUME` × allineamento dB: `VOICE_CLIPS` con `rmsDb` misurato, portato a `RADIO_SONGS_RMS_DB` −18,3 + `VOICE_HEADROOM_DB` 2; nuove voci: misurare il dB RMS e aggiungerle lì)
    │   ├── CloudSync.js          # Auth, cloud save debounced, leaderboard, records, recovery codes, admin API
    │   ├── LobbyClient.js        # Client WebSocket verso /api/lobby/ws con reconnect esponenziale e 10Hz sync
    │   └── VersionWatcher.js     # Polling /api/version; dalla v5.34.3 `onUpdateDetected` in main.js mostra solo un avviso
    │                             # e `installUpdateWhileSleeping` ricarica in `commitSleepToNextDay` (salva locale + cloud);
    │                             # nel menù iniziale (GameMode.MENU) ricarica subito
    ├── game/
    │   ├── GameBalance.js        # FONTE UNICA di tempi e quote dei minigiochi + bonus progressione ridotto nei minigiochi
    │   ├── GameState.js          # Stato globale completo, salvataggio v6, playtimeSeconds, Prestigio, Ascensione,
    │   │                         # economia moltiplicativa, eventi giornalieri, Juve, compleanni, Monty, Maffucci
    │   ├── World.js              # Mondo 3D a 4 stanze + luci ciclo giorno/notte + Temi Casa Ascensione + Babbo 3D
│   │                         # (`_installLightProxies`: le PointLight dentro gruppi nascondibili diventano copie sempre
│   │                         #  contate nella radice, intensità 0 se nascoste → il numero di luci non cambia mai,
│   │                         #  niente ricompilazione degli shader; nuove luci in gruppi che si nascondono vanno bene così)
    │   ├── DailyMenuSystem.js    # Generatore menù giornaliero (alta prob. piatti non scoperti, vongole dom., pizza, Matuffi ogni 14 giorni: `matuffiSlotForDay` → `meal.isMatuffi`, in `placeMealBet` il piatto scelto vince)
    │   ├── ShopCatalog.js        # Power-up, Console, Jeep Avenger (sabbia base), Liberty 150S, Condizionatore 32°C
    │   ├── MoneySinkCatalog.js   # Carte collezionabili, PolpoCoin, Vacanze, Vernici/Tuning Jeep, Statua d'Oro
    │   ├── ExpansionCatalog.js   # Tier Prestigio, Ricettario milestone, NPC, Schedina (LIFE_CHAPTERS storico)
│   ├── QuestHints.js         # Indizi missioni: requisito → percorso nel Quest Log + pulsanti da evidenziare (⭐) + `QUEST_PLACES`/`questPlaceFor` ("📍 Va' qui")
│   ├── StoryCatalog.js       # Storia a Atti: 5 Atti (Prestigio 0–4, ognuno = 2 dei 10 `LEGACY_ACTS` uniti da `mergeChapters`) × 5 capitoli, versione Patron in Ascensione
    │   ├── AscensionCatalog.js   # Ascensione Patron (P5+): 5 Gradi (`legacyAscension(k)` = 2k − 1 per le formule tarate sui vecchi 10), 9 Talenti permanenti, 3 Patti, Temi 3D, Mega-Item
    │   ├── LegendCatalog.js      # Leggenda del Patron (Ascensione III+): 10 Reliquie (Lv.1–5), 5 Leggendarie, 9 Editti dell'Atto
│   ├── PatronTrialsCatalog.js# Prove del Patron: 4 Prove per grado, ognuna chiusa dal suo Mega-Acquisto
│   ├── MaffucciCatalog.js    # Arco del Maffucci (dev): lavori, persone in serra (Dudu compreso), capitoli m1–m5, chiamata e discorso del Consiglio
│   ├── CapoCatalog.js        # Capo della Serra (dev, v5.46.0): nomi e caratteri dei Dudu, pensionamenti, Sospetto, finestre del Consiglio, quote, Stagioni/capitoli
    │   ├── AvatarCatalog.js      # Catalogo Armadio 3D: Outfit, Cappelli, Occhiali, Aure, Pet 3D & Capelli
    │   ├── AchievementsCatalog.js# Catalogo obiettivi con popup stile Steam in basso a destra
    │   ├── RecordsCatalog.js     # ID e metadati Hall of Fame / Record del Gruppo per gioco
    │   ├── RadioCatalog.js       # Stazioni radio online + Soundtrack letta da data/soundtrack.json (MP3 in public/audio/)
    │   ├── ChangelogData.js      # APP_VERSION + storico completo changelog
    │   ├── data/
    │   │   ├── menuCatalog.js    # 150 piatti (55 Pranzo, 40 Merenda, 55 Cena) + 20 spazzatura + indizi anti-spoiler
    │   │   ├── juveSquad2026.js  # Rosa Juventus 2026/27 di Luciano Spalletti + soprannomi social
    │   │   └── maffucciRoute.js   # Vie, edifici e serre da OpenStreetMap in metri relativi (niente GPS né nomi)
    │   ├── utils/
    │   │   ├── BannerTextureBuilder.js # Generatore texture 3D HD stile casinò Art-Deco per tutti i banner
    │   │   └── MoneyFormat.js    # Cifre del Berò (`v5.45.0`): `formatNum` (usato in tutta la UI, `v5.45.1`) /`formatMoney`/`formatCompact`/`formatInt`, scala lunga `MONEY_UNITS` (Mln, Mld, Bln, Bld, Trl, Trd, Qdl, Qdd, Qnl, Qnd, poi ×10^n)
    │   └── entities/
    │       ├── Player.js             # Controller FPS, stamina, salto, raycaster con check visibilità gerarchica
    │       ├── RemotePlayersManager.js # Avatar 3D low-poly animati, nametag live, corona P5, aura Ascensione, wave
    │       ├── BeroBedroom.js        # Camera del Berò, PC 4 schermi, TV, Radio, AC 32°C, Vetrina Trofei + tooltip
    │       ├── BedroomScreensRenderer.js # Schermi 2D->3D dinamici (F1/MotoGP/Film/Juve LIVE, RL/WoW/Zelda/CoD, Discord)
    │       ├── BettingStation.js     # Tavoli Pranzo/Merenda/Cena, Divano Negozio allineato a Est, cabinati Sala Giochi
    │       ├── KitchenCharacters.js  # La Friggitora, Tabellone Classifica 3D Live, tavoli Roulette/Blackjack/Poker
    │       ├── SlotMachine.js        # Slot Friggitora 3D con marquee HD
    │       ├── JeepAvengerBuilder.js # Modello 3D dettagliato Jeep Avenger + vernici + tuning
    │       ├── KitchenPrestige.js    # Cucina del Prestigio P1–P5 (isola, banconi, stellato, trono) + `KITCHEN_LAYOUTS` dei tavoli
    │       ├── MaffucciZone.js       # Zona 3D del Maffucci a x≈500 (strada, serra, uffici, Consiglio da 20, parcheggio)
    │       ├── MaffucciRoute.js      # Strada vera casa → Maffucci (OSM 1:1, ruotata di 180°), guida W/S/A/D, navigatore
    │       ├── DuduBuilder.js        # I Dudu 3D (`buildDudu(n, { look })`: pelle scura, polo della serra, numero sulla schiena, cartellino `setDuduTag`/`faceDuduTag`)
    │       └── RoyalWing.js          # Reggia del Berò: Sala del Trono (Ala Reale), portone d'oro, trono, Lavagna della Serra, arredo da Re (`decor`)
    └── ui/
        ├── HUD.js                # HUD, Radar 2D (4 stanze + amici online), Quest Log, Da Fare, Steam Achievements
        ├── PhoneModal.js         # Smartphone (Playtime live in cima, 3 app rapide + 6 cartelle PHONE_FOLDERS, Impostazioni, Stanza Condivisa, Estratto Conto)
        ├── AuthModal.js          # Login/Registrazione, Recupero Password via Codice, Cambio Password, Admin AlexArrig
        ├── PcModal.js            # PC (Rocket League, Nerda, Raid WoW, PEC, Discord, Console, AC 32°C)
        ├── MorningModal.js       # Routine mattutina (Lavoro, Ferie, Mossa del Giaguaro, Instagram, Donnine)
        ├── BettingModal.js       # Scommesse menù (3 puntate moltiplicative, Doppio Palato, animazione verdure)
        ├── ShopModal.js          # Negozio del Berò a 5 schede (Consumabili, Perk, Veicoli, Camera, Endgame), Consigliati, "Già tuoi" chiusi
        ├── BarGamesModal.js      # Plinko multi-patata/raffica, Arrenditi in Briscola/Balilla (`brisc-surrender`/`foos-surrender`: persa, conta come partita), Briscola con carte da poker (BriscolaRenderer, semi francesi su id italiani), Mines, Corsa, Dadi, Balilla, Freccette
        ├── CasinoGamesModal.js   # Roulette (probabilità reali + pity) & Blackjack (debuff Friggitora)
        ├── PokerModal.js         # BeròStars Texas Hold'em 6-Max (+8m/mano, tavoli scalati sulle puntate)
        ├── SlotModal.js          # Slot Friggitora 3 puntate
        ├── ConsoleGameModal.js   # Switch, PS5 + Aviator fisso (cabinato in Camera / Steam Deck, fino a x50)
    ├── GameRankBadge.js      # Riquadro Rank per gioco (rank, moltiplicatore, minuti al prossimo rank)
        ├── GameSheetFit.js       # Schede dei giochi sempre in pagina (fitGameSheet) + pulsante 🏆 Record nell'intestazione
        ├── JuveMatchModal.js     # Partita Juventus con scommesse 1X2/risultato esatto + inno Champions
        ├── TvHubModal.js         # TG Versilia (insider PolpoCoin) + Schedina Weekend
        ├── ProgressionModal.js   # Capitoli, Ricettario (150 piatti), Prestigio, Ascensione Patron (Talenti/Patti/Temi)
        ├── LegendPanel.js        # Scelta Reliquia/Editto (scheda Capitoli) e collezione Reliquie (scheda Ascensione)
        ├── LifestyleModal.js     # Schermate senza schede: PolpoCoin, Bollette (Carta del Maffucci), Vacanze, Sala VIP (Ruota, High-Roller, Torneo, Titoli, Giro al gruppo)
        ├── VersiliaModal.js      # IP da Marika (Gratta e Vinci d'Oro IP) e Officina Jeep; `open('vip')` passa alla Sala VIP
        ├── GarageModal.js        # Jeep Avenger (vernici + tuning) & Liberty 150S
        ├── SocialModal.js        # Classifica (`.social-tabs` in una riga, ordinamenti a chip `SORTS` + riga "Sei N°"), Sfide, Bacheca, Record
        ├── RadioModal.js         # Player Radio (Soundtrack Casinò Berò + replay/skip/shuffle + stazioni online)
        ├── WardrobeModal.js      # Armadio & Stile Avatar 3D (bloccato fino all'acquisto, anteprima animata, Pelato)
        ├── ChatPanel.js          # Chat della stanza hub (Invio/💬, storico 6h, fumetti sopra gli avatar)
        ├── PlayerInspectModal.js # Scheda live profilo amici (saldo, playtime, Jeep, Saluta & Giro al Bar 🍻)
        ├── ScratchCardModal.js   # Grattino giornaliero gratuito
        ├── FamilyFuel.js         # Righe "Paga la benzina allo zio/nonno…" (Bollette + mattino)
        ├── CrazyWheelModal.js    # Ruota Pazza del Berò (2 moltiplicatori, Giro Pazzo, ruota dei giochi animata)
        ├── CardsModal.js         # Bustine & Album carte collezionabili
        ├── BirthdayModal.js      # Evento compleanno amico (ogni 2-3 settimane) + Festa a sorpresa del Berò (saldo ×2)
        ├── DaySummaryModal.js    # Riepilogo giorno + Nottata (+3h fino alle 05:00)
        ├── WorkMiniGameModal.js  # Minigioco lavoro in serra / chiamata capo
        ├── ChangelogModal.js     # Modale Novità & Changelog
        ├── TouchControls.js      # Controlli touch mobile (joystick, salta, corri, interagisci)
        ├── QuestHighlighter.js   # Bordo giallo + ⭐ su app/cartelle/pulsanti delle missioni (MutationObserver sul modal-layer)
        ├── BalanceChip.js        # Saldo sempre in vista (`v5.45.2`): `installBalanceChips` mette `.game-balance-chip` nell'intestazione di ogni `.modal-sheet.game-sheet` (fitGameSheet) o `[data-balance]`, aggiornato da chipsChange/stateChange e `refreshBalanceChips()`
        ├── GameRecordsHelper.js  # Helper UI per scheda Record su ogni minigioco
        └── MaffucciModal.js      # Chiamata del Capo della Serra, viaggio, dialoghi, lavori, reception, Consiglio, app 🌿 Serra (`serra`, `capoHire`, `capoWeek`, `capoChapter`), pannello 🧪 Dev
```

---

## 4. Layout Spaziale 3D (Coordinate Mondo)

- **Sala Giochi (Ovest, estesa fin dietro la Camera):** `x ∈ [-26.5, -8.5]`, `z ∈ [-9.5, +14.5]`
  - Entrata + Tabellone Classifica Casinò 3D Live: `(-9.0, 0, 4.4)`
  - Parete Nord (`z ≈ -7.2`): Roulette, Blackjack, BeròStars Poker
  - Statua d'Oro del Berò (Endgame `gold_statue`, `World._buildGoldStatue`): centro sala `(-17.5, 0, 2.4)`, collider con `isActive` (solo se costruita), si gira verso il giocatore entro 9 m e saluta con il braccio (`_goldStatueWave`)
  - Parete Ovest (`x = -24.8`, guardano `+X`): Slot Friggitora (`z = -4`), Corsa Mezzi (`z = 0`), Calcio Balilla (`z = 4`), Padella Bomba (`z = 8`), Plinko Patate (`z = 12`)
  - Parete Sud (`z = 12.8`, guardano `-Z`): Freccette (`x = -20.8`), Briscola (`x = -16.0`), Dadi (`x = -11.2`)
- **Cucina (Centro):** `x ∈ [-8.5, +11.5]`, `z ∈ [-9.5, +6.5]`
  - La Friggitora & fornelli: `(-5.6, 0, -7.6)`
  - Tavoli Pranzo `(-4.3, -4.1)`, Merenda `(0, -4.4)`, Cena `(4.3, -4.1)` al Prestigio 0–3 (dal P1 si spostano: vedi `KITCHEN_LAYOUTS`)
  - Divano **Negozio del Berò**: `(10.65, 0, 3.0)`, `rotationY = -Math.PI / 2` (schienale a filo muro Est/Garage, tavolino verso la Cucina)
- **Camera del Berò (Sud):** `x ∈ [-5.5, +5.5]`, `z ∈ [+6.5, +14.5]`
  - PC Gaming (4 monitor, 4° verticale a `x = -1.36` locale): parete Est `(4.5, 0, 10.6)`
  - Letto del Berò: `(-3.8, 0, 11.4)` + checkpoint fuga Babbo/INPS `(-1.95, 0, 10.6)`
  - TV del Berò + Radio + Condizionatore 32°C: parete Nord-Ovest `(-3.55, y, 6.72)`
  - Armadio & Specchio del Berò 3D (acquistabile in Negozio a 4.500 € da P0): parete Nord-Est `(3.05, 0, 6.82)`
  - Espositore Trofei & Statue (auto-sbloccato con >=1 trofeo/statua, tooltip individuali su tutti i trofei): `(-4.95, 0, 13.52)`
  - Stele Olografica del Patron (Ascensione I+): `(3.25, 0, 13.75)`
  - Cabinato Aviator del Berò (sempre presente, guarda `+X`): parete Ovest `(-5.0, 0, 8.6)`
- **Garage (Est):** `x ∈ [+11.5, +19.2]`, `z ∈ [-5.8, +1.2]` (Jeep Avenger + Liberty 150S)
- **Ala Reale · Sala del Trono (`v5.46.0`, `RoyalWing.js`):** `x ∈ [+5.5, +14.5]`, `z ∈ [+6.5, +14.5]` (era spazio pieno a Est della Camera). Portone d'oro sul muro Sud della Cucina `x ∈ [7.2, 8.8]`, collider attivo se non sei Capo; trono `(13.1, 0, 10.5)` guarda Ovest, Lavagna della Serra sul muro Ovest, tavolo dei Dudu in trasferta `(7.4, 12.6)`; muro Est a `x = 14.5` con la porta "in costruzione" verso la futura Sala dei Banchetti (`x 14.5–22.5`). Geometria e collisioni uguali per tutti (multiplayer).

---

## 5. Meccaniche Chiave & Economia

- **Bilanciamento Minigiochi (`v5.7.0`):** tempi e quote stanno solo in `src/game/GameBalance.js`. Modello: `RTP = 0,98 + 0,01 × minuti di gioco` (giochi rapidi circa pari, giochi lunghi più redditizi). Nei minigiochi (console Switch/PS5/Steam Deck incluse, `v5.8.1`) i bonus vincita di Prestigio/Ascensione/Patti valgono un quinto (max +30%) tramite `gameState.getMinigameWinMultiplier()`. Balilla, Freccette (bot novizio/medio/bravo sulla fisica vera di `FoosballAndDartsEngines.js`, obiettivo sul medio) e Aviator (`aviatorCrashPoint`, `v5.8.0`) sono nello stesso modello; il Poker (`v5.9.0`) usa tavoli da `pokerTables(getGameBetPresets())`, piatti laterali veri in `PokerEngine` e bot tarati con `POKER_RULES.botTightnessShift` (obiettivo: guadagno a mano del giocatore medio = (targetRtp − 1) × puntata del tavolo, nessun moltiplicatore sulle vincite). Dalla `v5.10.0` anche Gratta e Vinci d’Oro IP, Ruota VIP e Tavolo High-Roller (`IP_SCRATCH`, `VIP_WHEEL`, `VIP_HIGH_ROLLER`) hanno costi scalati con `getScaledPrice` e premi come multipli del costo.
- **Rank per gioco (`v5.11.0`):** `RANK_RULES` in `GameBalance.js`. `gameState.gameRankXp` (partite per gioco, pesate con `rankPlayWeight` — Briscola classica 2 — conservate tra Prestigio/Ascensione, recuperate dalle `plays` del `ledger` per i vecchi salvataggi) cresce da `recordLedger` (Poker: una per mano; Plinko: una per lancio, raffica da 5/10 inclusa); soglie in `RANK_PLAYS_FOR_RANK2` × (rank − 1)^1,6. Rank 1 = ritorno 99%, rank 5 = `targetRtp`, poi lineare; rank massimo 10 + 2 per Ascensione; `RANK_XP_BOOST` ×1,5 sui giochi meno giocati. Vincite con `gameState.getGameWinMultiplier(gioco, modo)` (Mercoldì × `rankWinMultiplier`, il bonus di progressione vale solo sulla parte del rank); Poker via `pokerBotShift(rank)`. Riquadro UI in `src/ui/GameRankBadge.js`. Switch/PS5 restano senza rank.
- **Storia a Atti (`v5.12.0`):** `StoryCatalog.js` → `gameState.getStoryInfo()` / `getChapterStatuses()` (id `cap1..cap5` per ogni Atto, Cap.1 = scena d'apertura). Requisiti di azioni del giro: `storyStats` (azzerato a ogni Prestigio) riempito da `_installStoryHooks()` (metodi che restituiscono `{ ok: true }`), `trackStory()` (TV, Radio, Emote, Triplete) e `storyStats.plays` (partite per gioco da `addGameRankXp`); giorni minimi per Atto; i "giorni in serra" sono `getStorySerraDays()` = turni fatti + giorni di malattia/infortunio (`serraOff`); `storyScale(ascensione)` per la versione Patron. `hasStoryUnlock('cap2'|'cap3'|'cap4')` sostituisce i vecchi blocchi (sempre aperti da Prestigio 1). Migrazione con `storyVersion`. Capitoli più corti (`v5.45.7`): in `StoryCatalog.js` `n()` dà il 70% (`STORY_EFFORT`, arrotondato, minimo 2) delle quantità oltre 2, `days` × `STORY_DAYS_EFFORT` 0,8, `won` × 0,7, `gamesTried` × 0,8; i requisiti possono avere `hint(gs)` dinamico (usato da `tried_`: elenco dei giochi mancanti) che `getChapterStatuses` preferisce a `questHintFor`. Con missione piatti (`_mealGuessQuestActive`: `meal_wins`/`story_triplete` senza `new_dishes`) `generateGameDayMenu` riceve `favorNewWinner: false` (vincitore senza spinta verso i piatti mai visti, candidati 1,5 invece di 5).
- **Prove del Patron (`v5.13.0`):** `PatronTrialsCatalog.js` → `gameState.getPatronTrialStatuses()`. Contatori su tutta l'Ascensione in `ascStats` (riempiti da `trackStory`, conservati tra Prestigi, azzerati ad Ascensione). `buyPatronMegaItem` richiede la Prova completata, costa `getScaledPrice(basePrice)` e dà +1 🪙. `canAscend()` = Prestigio 10 + `arePatronTrialsDone()` (da grado I). Vantaggi: Yacht (Liberty + Jeep pagata a ogni Prestigio), Michelin (piatti ×1,25), Juve (Juve e Schedina ×2), Chiavi (`getStoryDaysMultiplier` 0,7 + premi capitoli ×2).
- **Rank che sbloccano i giochi (`v5.14.0`):** modello a due livelli in `GameBalance.js`: le tabelle sono tarate su `tableRtp(min) = 0,98 + 0,01 × min`, il rank porta le vincite fino a `gameTargetRtp(gioco) = tableRtp + 0,0005 × min²` (+ `RTP_BONUS` Briscola 0,2 / Balilla 0,12) al rank 5; oltre il 5 la salita è moltiplicata da `RANK_SLOPE` (Blackjack/Freccette 1,6, Balilla 1,3). `rankWinMultiplier` divide per `tableRtp`. Il Poker resta su `tableRtp` (bot già al limite). `RANK_PERKS` + helper (`slotMachinesForRank`, `diceTablesForRank`, `maxDiceForRank`, `minesHintsForRank`, `raceSpeedForRank`, `blackjackHandsForRank`, `rouletteBallsForRank`, `rankPerkInfo` per il riquadro): più istanze insieme costano puntata e minuti ciascuna ma valgono 1 partita di rank (`rankPlays: 0` dalla seconda). Slot Avanzata 3×3 / 5 linee (`SLOT_ADVANCED`, `gameState.spinSlotBatch`), Dadi a 3/4 dadi (`diceBetsFor`), Padella con caselle sicure ✨ (bonus fino al moltiplicatore del rank solo aprendole, incasso solo dopo almeno 1 casella coperta), Roulette 12 Rosse/12 Nere/1 Verde (`ROULETTE_POCKETS`), Poker `buyInPerStake` 10 + `botDelayMs`, Freccette con mira a mouse (`DARTS_AIM`, `dartsSway`/`dartsScatter` in `FoosballAndDartsEngines.js`). Le quote mostrate in UI includono il rank (`_rankQuote`).
- **Schede dei giochi in pagina (`v5.16.0`):** in ogni minigioco puntata e pulsante per giocare stanno in cima (`.game-action-bar`), poi risultato e tavolo. Dopo ogni `innerHTML` chiamare `fitGameSheet(this.root)` (da `GameSheetFit.js`): se la scheda non entra nell'altezza dello schermo abbassa `--ui-scale` solo su quella scheda (minimo 55% della scala scelta), e un `ResizeObserver` la riadatta quando il contenuto cresce; `registerGameSheet` in `init()` per il resize. Dalla `v5.28.0` `fitGameSheet` blocca la scheda per gioco (chiave = titolo + misura finestra): la scala non risale e l'altezza (`min-height`) non scende, così il pulsante per giocare non si sposta; lo Skip di Roulette/Slot sta al posto del pulsante per giocare (`.game-skip-btn`) e il risultato tiene il suo spazio con `.result-hold` (invisibile durante il giro e prima del primo). Saldo: niente più righe "Saldo:" nei sottotitoli dei giochi, lo mette da solo `BalanceChip.js` (nuove schermate di gioco senza `fitGameSheet`: aggiungere `data-balance` alla `.modal-sheet`). Record del Gruppo dal pulsante 🏆 dell'intestazione (`recordsHeaderButton`, classe `records-view` = può scorrere). Niente più schede Gioca/Record né selettore Roulette/Blackjack.
- **Smartphone (`v5.18.0`):** in `PhoneModal.js` le app stanno in `_appsRegistry()` (icona, nome, riga, badge; `soft` = avviso informativo che non sale sulla cartella; `locked` = app bloccata). Home = `PHONE_ROOT_APPS` (Menù, Gratta, Dormi, Negozio, Armadio, PolpoCoin, Bollette, Carte, Sala VIP) + `PHONE_FOLDERS` (Luoghi: IP/Officina/Vacanze · Carriera: Capitoli/Ricettario/Amici/Estratto · Svago: TV/Radio · Sistema: Cloud/Opzioni), vista `folder:<id>`; il tasto ← dalle viste interne torna alla cartella. Ogni app va gestita in `onOpenApp` di `main.js`. Niente giochi né Garage dal telefono.
- **Perk Maestro (`v5.24.0`):** `MASTER_PERKS` + `MASTER_RANK` (10) in `GameBalance.js`, `gameState.hasMasterPerk(gioco)`, riga 🔒/🏅 nel riquadro Rank. Padella: `minesBombChances` (probabilità vera date i numeri) fa crescere `m.perkMult` di 1/(1−p) a padella, così i numeri non regalano soldi. Slot: `SLOT_BIG_JACKPOT` + `getSlotBigJackpot()` / `_rollSlotBigJackpot` (dalla `v5.38.0` cresce con ogni giro perso: `_feedSlotBigJackpot` aggiunge `lossShare` 1,5% della puntata in `slotJackpotPool` (euro base, max `maxExtra`), visibile sempre in `SlotModal._bigJackpotHtml` e sul tabellone 3D `World._buildSlotJackpotBoard` sopra la slot; simbolo `BIG_JACKPOT_SYMBOL` 💰). Roulette `_goldPockets` (3, ×2), Plinko `golden` (1/30, ×2), Blackjack `bj-peek`, Dadi `todayFlags.luckyDieUsed`, Corsa metà puntata al 2°, Aviator `todayFlags.parachuteUsed`, Poker `tellRoll` < 0,6, Balilla `autoKeeper`, Freccette `steadyLast`, Briscola `_briscolaMemoryHtml`, Gratta IP `preReveal`, Ruota VIP seconda girata, High-Roller `getVipHighRollerSpec`. Balilla `aiSpeed` 0,45 e `FOOSBALL_MULT` 1,83; dalla `v5.27.0` `FOOSBALL_MODES` (`easy`: `aiSpeed` 0,3, `aiLag` 0,35 s, `ballScale` 0,85, `autoGoal` 0,1 = tiro dritto in porta che gli omini blu non prendono, quota fissa 1,1 con `rankWinMultiplier('foosball', r, { mode: 'easy' })` = 1; `medium` = quello di prima), `engine.mode`, scelta in `BarGamesModal` (`foos-mode`); dalla `v5.29.1` la ripresa verso la tua porta parte a `FOOSBALL_KICKOFF_SLOW` 0,16 con `ball.slow` (omini blu non la toccano finché non la tocchi tu o rimbalza sul fondo). Bolletta ENEL: `bills.scamDue` = 2 × `getWeeklyGamingBill()` messa da `_ensureQuestBill()` (nuovo giorno, riscatto capitolo, rientro da vacanza, fine di `_applySaveObject` = avvio/cloud) se il capitolo in corso ha `story_bill` da fare e non ci sono bollette pagabili (il bollo Jeep conta solo con la Jeep; senza Jeep `jeepDue` viene azzerato al caricamento), mai con `tax_exempt`; `payBill('scam')`; Benzina alla famiglia (`v5.30.0`): `_ensureFamilyFuel()` (stessi punti della Bolletta ENEL) se il capitolo ha `story_maffucci` da fare e `_maffucciUsableToday()` è falso (niente mezzi o bloccato in casa; il raffreddamento non conta) oppure, dalla `v5.31.1`, sono passati 3 giorni da `familyFuelLastDay` (salvato; dopo un Prestigio vale come passati) mette `todayFlags.familyFuel` = parenti mancanti + 2/3 da `MAFFUCCI_FAMILY`; `payFamilyFuel(id)` conta come uso (hook `maffucci`), +2% morale, +`MAFFUCCI_FAMILY_SUSPICION` 5; Freccette `DARTS_AIM` 0,08/0,06 e 3 soglie 70/100/140; dalla `v5.25.0` il rank delle Freccette non alza le quote (`rankWinMultiplier('darts')` = 1) ma riduce l'oscillazione del mirino con `dartsSwayScale(rank)` (−0,06 a rank, minimo 0,45, `engine.swayScale`). Suoni degli altri: `sound.playFromOthers` + `othersVolume` (barra nel telefono). Gite contano per `vac` (`storyStats.dayTrip`), `story_bill` fatto con `tax_exempt`.
- **Poker con la fortuna (`v5.43.0`, rifatto in `v5.43.2`):** `pokerTables(stakes, money)` = buy-in al `tableShareOfMoney` 10/20/50% del saldo (arrotondato a 2 cifre, mai sotto `stake × buyInPerStake`), tavolo micro con blind = stack / 20. Mano fortunata nascosta: `PokerEngine({ luckyEvery, handsSinceLucky })` conta le mani e, arrivata la volta, `_rigLuckyHand()` sceglie 2 carte (con `estimatePreflopStrength` ≥ `LUCKY_MIN_PREFLOP` 0,55, sennò chi gioca bene le passa) e le 5 comuni che battono ogni avversario, e le mette in cima al mazzo nell'ordine di uscita. `luckyEvery = pokerLuckyEvery(rank)` (50 al rank 1, 19 al 5, 11 al 10); contatore salvato in `gameState.pokerLuckHands`; `.ps-lucky-tag` "Era una Mano fortunata!" solo a mano finita. I bot non cambiano col rank (`POKER_RANK_RULES.shiftPerRank` 0). Bonus Piatto tolto. Obiettivi del medio `targetRtpRank1` 1,03 / `targetRtpRank5` 1,09. `GAME_MINUTES.poker` 5.
- **Cucina del Prestigio (`v5.44.0`):** `KitchenPrestige.js` costruisce un gruppo per P1–P5 (P0 = angolo fornelli di `KitchenExtras._momZone`, nascosto dal P1) e in `World.syncUnlocks` riceve `gameState.getKitchenPrestigeLevel()` (solo il Prestigio, max 5: a ogni Ascensione riparte da 0; `devKitchenPrestige` dal pannello 🧪 Dev, non salvato). `apply(level, this._mealStations, particles)` sposta i tavoli (`BettingStation.moveTo`), dal P4 li mette sul bancone (`setCounterMode`: tavolo nascosto, collisione spenta) e arricchisce i piatti (`setDishTier` 0–3), sposta il vapore (`ParticleSystem.setSteamOrigin`). Friggitore = cloni di `_momGroup` con `_momInteractable`; colliders con `isActive` sul livello; niente luci nuove (solo emissivi). Simulazione in `MaffucciModal._kitchenSimHtml` (`dev-kitchen`, callback `onKitchenPreview`). Dalla `v5.44.1` P1–P3 = bancone in fondo (`BACK_Z` −7,3) centrato sulla porta della Camera (x 0) con i tavoli davanti; P4/P5 bancone lungo a `LONG_Z` −6,6 con cucina di servizio sul retro (cappa divisa per lasciare libera l'insegna Casinò Berò); P5 = `_buildFloater` (2 Friggitore sospese agli angoli, braccio `mode: 'command'`, onde) + `_walkers` (copie che si muovono). Insegna animata per livello: `utils/FriggitoraLogo.js` (`LOGO_TIERS`, canvas ridisegnato ~10 volte al secondo solo per il livello visibile); il vecchio cartello `_momSign` è nascosto.
- **Ruota Pazza (`v5.23.0`):** `CRAZY_WHEEL` + `rollCrazyWheel(exclude)` in `GameBalance.js` (basso 2–10, alto 10–100 a passi di 5, alto con `highChance` 0,25, 11 giochi senza Poker/VIP/IP). `gameState.spinCrazyWheel()` (1 al giorno, non al mattino né con la Juve, niente stesso gioco di ieri) salva `crazyWheel` `{ day, low, high, isHigh, mult, game, winsLeft }`. `_applyCrazyWheelBonus(categoria, spent, won)` è chiamato solo da `recordLedger` (Aviator compreso, dal modale): sulle prime `boostedWins` (5) vincite nette dà vincita netta × (mult − 1) extra, con vincita netta al massimo `maxProfitPerStake` (2) × puntata. Il bonus non fa più un avviso a parte: lo salva in `_lastCrazyBonus` (sommato su più vincite dello stesso colpo) e ogni gioco lo legge con `gameState.takeCrazyBonus(gioco)` per scrivere nel messaggio di vincita la cifra già moltiplicata e il motivo (`_withCrazy` in `BarGamesModal`, `crazy` in `spinSlotBatch`). `discardCrazyWheel()` (`v5.33.0`): salta o scarta la Ruota di oggi (`discarded`, `winsLeft` 0); il gioco scartato non è escluso il giorno dopo. Ruota 3D in `KitchenExtras._buildCrazyWheel` `(-8.12, 0, 3.4)` guarda +X, `CrazyWheelModal.js` (dalla `v5.42.2` `SPIN_MS` 2700, girata ~9 s, pulsante `cw-skip` → `_showSpinResult`; la ruota gira dentro `.cw-wheel-clip` rotonda e ferma, altrimenti gli angoli del quadrato ruotato allargano la finestra), riga nel riquadro Rank (`GameRankBadge`) e voce Da Fare `crazy-wheel`.
- **Festa a sorpresa (`v5.34.0`):** `_ensureSurpriseParty()` (nuovo giorno e caricamento) se il capitolo ha `story_birthday` da fare, è mattina e oggi non c'è un compleanno vero mette `todayFlags.surpriseParty` `{ day, stage: 'dark' }`. `World._buildSurpriseParty` / `_updateSurpriseParty`: torta su piedistallo a `(0, 0, 2)` e 20 cloni di `KitchenExtras._momGroup` in due cerchi; con `dark` luci della casa al buio (`_applyPartyDarkness` + `_updateDayLighting`), entrando in Cucina dopo il mattino `startSurpriseParty()` → `party` (balli e coriandoli), evento `surprisePartyChange` → dopo 3,2 s `BirthdayModal.open({ surprise: true })`; `claimSurpriseBirthday()` raddoppia il saldo, +10% morale, conta come `birthday` (una volta per giro: il requisito chiede 1). Dalla `v5.34.1` dopo il regalo la scena resta 6 s solo se la festa è stata vista in questa sessione (`_partySeenLive`), e con `party` aperto un `setInterval` in `main.js` riapre il popup appena si torna a giocare. Gli agganci di `_installStoryHooks` accettano più chiavi: `bookVacation` conta `vacation` (Prova del Mare) e `vacTrip`.
- **Il Maffucci (`v5.35.0`, solo dev):** flag `dev` per utente in D1 (`user_flags`, assegnato dall'admin in `AuthModal`), letto con `cloudSync.refreshFlags()` → `gameState.setDevMode`. `isMaffucciArcOpen()` = dev e (Ascensione ≥ `MAFFUCCI_MIN_ASCENSION` 5 oppure `maffucci.devSim` dall'app 🧪 Dev). `gameState.maffucci` (salvato, conservato tra Prestigio/Ascensione): capitoli m1–m5 da `MaffucciCatalog.js` completati da `_checkMaffucciChapter()` (evento `maffucciChapter`, popup in coda in `main.js`), m5 = `isCapo`. Viaggio: Garage → `travelToMaffucci(vehicle)` (+25 min) → `world.startMaffucciDrive` (strada segnaposto, Salta) → zona `MaffucciZone` a `MAFFUCCI_ORIGIN` (500, 0, 0) con collisioni e luci proprie (`isInMaffucci` = x > 300); con `gameState.atMaffucci` niente Babbo/INPS/eventi; "Torna a casa" dal parcheggio. Dalla `v5.36.0` si guida sulla strada vera (`MaffucciRoute.js`, dati in `data/maffucciRoute.js` generati fuori dal repo: solo metri relativi alla partenza, niente coordinate GPS né nomi di vie): `routeToWorld` ruota di 180° (non specchia) e attacca l'ultimo tratto a `ROUTE_JOIN` (440, 30), arrivo a `MAFFUCCI_GATE` (494, 30); `updateMaffucciDrive(dt, camera, move, boost)` = gas/freno/sterzo, si resta sull'asfalto con `distanceToRoad`, navigatore da `getDriveHud()`, pulsanti touch in `main.js`; credito "© OpenStreetMap" obbligatorio (ODbL). Il gioco da Capo della Serra è da progettare.
- **Capo della Serra · Fase 1 (`v5.46.0`, solo dev):** `CapoCatalog.js` + `gameState.capo` (salvato, `_sanitizeCapo`, conservato tra Prestigio/Ascensione). `isCapoActive()` = arco aperto + `maffucci.isCapo` (m5). Mattino: `MorningModal._capoMorningHtml` → `capoGoToOffice()` (turno lavorato + `CAPO_OFFICE_PAY` scalato, presenza) o `capoStayHome()` (Giaguaro senza chiamata del capo). Finestra del Consiglio `_rollCapoWindow` (fasce `CAPO_WINDOW_BANDS`, detta dal messaggero `getCapoMessenger`: Mirko, poi Dudu Uno); presenza in serra con `_capoTrackPresence` (da `advanceClock`/`travelToMaffucci`). `_capoCloseDay` (a ogni nottata e giorno di vacanza) = produzione Dudu (`getCapoDuduProduction`: `prod` del carattere, ×2 sul `bestTask`, `teamBonus` di Dudu Uno) + Sospetto (`CAPO_SUSPICION`); Domenica `_capoCloseWeek` (quota `capoWeekQuota`, utili `CAPO_WEEK_PROFIT` scalati, Medaglie, richiamo sopra `weekRecall`). Assunzioni `hireCapoDudu` (costo `duduHireCost`, pensiona `CAPO_RETIREMENTS` in ordine → NPC nascosti in `MaffucciZone.syncCapo`). Capitoli della Stagione `_checkCapoChapter` → eventi `capoChapter`/`capoHire`/`capoWeek` in coda ai popup del Maffucci (`main.js`). App `serra` nel telefono, voce Da Fare `capo`, `World.syncCapo` a ogni `stateChange` (Reggia + Dudu). Arredo da Re = `RoyalWing.decor` (solo decorazioni, nessun collider). Pulsanti in 🧪 Dev: diventa Capo, Sospetto 0/50/90, +5 Medaglie, chiudi settimana, salta capitolo, ricomincia.
- **Gite in giornata (`v5.21.0`):** `DAY_TRIPS` in `MoneySinkCatalog.js` (6 località toscane: prezzo base, ore, `bonusPct` morale di oggi). `gameState.canTakeDayTrip()` (1 al giorno con `todayFlags.dayTripDone`, non al mattino, non con la Juve, entro `DAY_TRIP_LAST_DEPARTURE_MIN` 17:00) e `takeDayTrip(id)` (paga, `advanceClock(ore)`, `dailyBonusPct`). Si può fare anche in malattia/infortunio (`isOnMedicalLeave()`): in quel caso con `DAY_TRIP_INPS_CHANCE` arriva la multa `getScaledPrice(DAY_TRIP_INPS_FINE)` in `bills.inpsFineDue` (Bollette, `payBill('inps')`, conta in `getTotalBillsDue`) e la telefonata del Capo della Serra nella schermata Vacanze di `LifestyleModal`.
- **Negozio a schede (`v5.20.0`):** `ShopModal._items()` = una voce per oggetto `{ key, tab, icon, name, bonus, desc, price, owned, action, id, ratio, buttons?, locked?, note? }` (schede `SHOP_TABS`); `_recommended()` sceglie max 3 consigli (requisito del capitolo da `getQuestTargets`, rata Jeep se in ritardo, miglior `ratio` bonus/prezzo acquistabile); i comprati vanno in "Già tuoi" chiuso. Le schede con un oggetto della missione hanno `data-quest-on="1"` (il QuestHighlighter mette la ⭐). Spesa Gourmet tolta dalla UI (`buyGourmetForToday` resta ma non è più raggiungibile). Nuovo oggetto: aggiungerlo in `_items()` con la sua scheda.
- **Missioni agili (`v5.37.0`):** `gameState.questNeeds(...chiavi)` = il capitolo in corso (o una Prova del Patron aperta) ha ancora da fare un requisito con quella chiave. Usato per alzare gli eventi a fortuna solo quando servono: Babbo `dt × 0,2` e INPS `dt × 0,3` con `dad`; `getMealQuestLuck()` (0,6 con `story_triplete`/`asc_triplete`, 0,35 con `meal_wins`/`asc_mealWin`) → in `placeMealBet` un piatto sbagliato diventa vinto (`progress.questLuck`, la Friggitora cambia idea); `_rollNextPolpoTrend` dà `pump` con `story_coinProfit`; ferie +1 giorno a turno con `daysOff`. Nuovo requisito a fortuna: aggiungere la sua spinta qui.
- **QOL (`v5.40.0`):** "📍 Va' qui": `questPlaceFor(key)` (plays_<gioco>, TV, PC) → `place` nei requisiti di `getChapterStatuses`, `.quest-go[data-go]` nel Quest Log → `onQuestGo` in `main.js` → `player.teleportTo(x, z, yaw)` (non con Babbo/INPS, Maffucci o guida). Riga Missione: `gameState.getGameQuestLines(gioco)` (plays_, ranks_, tried_ di capitolo e Prove) disegnata da `gameQuestHtml` in cima a `rankBadgeHtml`. Raccogli tutto: `countClaimableRewards()` / `claimAllRewards()` (capitoli in fila, Ricettario, sfide; un avviso solo) → voce Da Fare `claim-all` da 2 premi. Briscola `_autoPlayLastBriscola` (mazzo finito e 1 carta). Balilla `FOOSBALL_MODES.golden` (`goals` 1, `minutes` 4, quota 1.85; il motore legge `mode.goals`). Il Babbo torna dal Prestigio 4 se `questNeeds('dad')`.
- **Indizi delle missioni (`v5.19.0`):** `QuestHints.js` → `questHintFor(key)` = `{ hint, targets }` per ogni chiave requisito di `StoryCatalog` (anche prefissi `plays_`, `ranks_`, `tried_`, `won_`). `getChapterStatuses()` aggiunge `key` e `hint` ai requisiti (il Quest Log li mostra in `.quest-hud-hint`); `gameState.getQuestTargets()` = token dei requisiti mancanti del capitolo in corso: `app:<id>` (app del telefono, la cartella si accende da `data-folder-apps`), `act:<data-action>`, `tab:<data-tab>`. `installQuestHighlighter(modalContainer, gameState)` in `main.js` mette la classe `.quest-hint` (bordo giallo + ⭐) su ogni elemento che corrisponde; il pulsante HUD del telefono si accende se c'è un token `app:`. Nuovi requisiti: aggiungere sempre l'indizio (ogni chiave deve avere `questHintFor`).
- **Sala VIP & Giro al gruppo (`v5.18.0`):** `gameState.isVipLoungeUnlocked()` = `cap3` + Jeep posseduta; la Sala sta in `LifestyleModal` (tab `vip`). `spendForFriendsRound()` (1/giorno, `ROUND_FOR_FRIENDS_PRICE` scalato) mette `todayFlags.groupRoundFrom` e invia `{ type: 'group_round' }` via `LobbyClient.sendGroupRound` → `LobbyRoom` (max 1 ogni 20 s, broadcast agli altri) → `receiveGroupRound(nome)`. Con il flag le vincite dei piatti in `placeMealBet` valgono × `GROUP_ROUND_DISH_MULT` (2) fino al nuovo giorno; solo piatti, non minigiochi.
- **Aviator fisso (`v5.11.0`):** cabinato 3D in Camera `(-5.0, 0, 8.6)` → `gameState.recordAviatorRound` senza limite giornaliero; lo Steam Deck apre lo stesso gioco (nel PC e al mattino senza contatore 3/3). Dalla `v5.22.0` `aviatorCrashPoint(random, rank)` usa `aviatorInstantCrashChance(rank)` (6% al rank 1, −0,5% a rank, minimo 1%: non scritto in gioco) e `k` si ritara, quindi il ritorno atteso resta `tableRtp`; a fine volo solo "Rigioca subito", i Record si aprono dal 🏆 (`_renderAviatorRecords`). Dalla `v5.29.0` `aviatorClimbSpeed(mult, rocket)` sale 1x→2x in ~2,5 s; il razzo (`aviatorRocket`, `rocketChance` 0,33, `rocketBoost` 1,9 fino a 3x) è estratto a parte e NON deve dipendere dal punto di crash (un razzo legato al risultato si sfrutta: ritorno ≈ 1/P(razzo)); storico ultimi 12 voli in localStorage `bero_aviator_history_v1` (`aviatorHistoryHtml`). Dalla `v5.33.0` più aerei (`aviatorPlanesForRank`: 2, +1 ai rank `extraPlaneAtRanks` 4 e 8), ognuno una puntata con il suo crash (`aviatorFlight(random, rank, n)` → `{ gold, crashes }`), incasso automatico per aereo (`autoTargets`, localStorage `bero_aviator_auto_v1`, numero aerei `bero_aviator_planes_v1`) e Volo d'Oro (`aviatorGoldChance(rank)` 7% +0,8% a rank fino al 18%, tutti i crash ≥ `goldMin` 2; dalla `v5.45.3` `aviatorGoldCrashPoint` = curva normale presa sopra goldMin (P(oltre x) = 2/x, metà oltre 4x) invece di schiacciare a 2,00x i crash bassi: nei Voli d'Oro si rende 2x qualunque sia l'incasso ≥ 2x, il ritorno massimo resta quello dell'incasso a 2x; obiettivo nel simulatore (1 − g) × tavolo + g × min(c, goldMin)); `recordAviatorRound(stake, payout, label, { planes })` = tetto puntata e minuti × aerei, 1 partita di rank, Paracadute = puntata di un aereo. Debuff Monty: 8% del saldo, tetto `getScaledPrice(500)`, salvato in `todayFlags.montyLoss`. Dopo ogni ritocco lanciare `node tools/balance-sim.mjs` (esce con codice 1 se una variante è fuori obiettivo).
- **Puntate Unificate:** Tutti i minigiochi e i piatti usano **3 puntate moltiplicative** (`50 / 100 / 300 × moltiplicatore Prestigio/Ascensione`), default sul taglio MAX accessibile, con bottoni a tutta larghezza (`.stake-row > .stake-btn`).
- **5 Atti / 5 Prestigi / 5 Ascensioni (`v5.38.0`):** ogni livello vale due dei vecchi. `PRESTIGE_TIERS` 1–5 (`MAX_PRESTIGE`), `getPrestigeEconomyMultiplier` = 2 × P, +20% a stella (cap e sforzo); vantaggi: P1 Carta del Maffucci + Polpo d’Oro, P2 Mercoldì 1.40x/bis, ferie ×2, indizio gratis, guasti dimezzati, Sabbia Diamante, 1.500 € e scarpe, P3 Corona (02:00, Nottata senza malus), P4 Babbo arreso + Carta ogni giorno, P5 Ascensione. `ASCENSION_RANKS` 5 (econ 10/150/1200/7500/46875, oltre ×6,25), 4 🪙 a Ascensione + Patti ×2; cap passivo, sforzo, `maxGameRank`, `storyScale` e Prove usano `legacyAscension`. Prove `prestigeAt(1..4)`. Conversione salvataggi con `PROGRESSION_VERSION` 2 → `_migrateToFiveActs()` in `_applySaveObject`: Prestigio = metà per difetto (resta nell’Atto unito; vecchio P dispari tiene i capitoli, pari ne tiene metà), Ascensione = metà per eccesso; `_migratedFrom` → avviso una tantum in `main.js`. `REQ_MIN_PRESTIGE` in `StoryCatalog.js` (`v5.40.1`) toglie dagli Atti uniti i requisiti di cose non ancora sbloccate (`story_maffucci` prima del Prestigio 1).
- **Prestigio:** Ogni stella Prestigio aumenta cap bonus passivo (+20%) e moltiplica economia/prezzi/puntate, azzera livelli NPC, mantiene Ricettario (permettendo di riscattare di nuovo le milestone) e `playtimeSeconds`. P1 sblocca Carta del Maffucci e Polpo d'Oro (0% fee PolpoCoin), P3 Corona Reale (02:00 ogni sera + Nottata senza malus).
- **Leggenda del Patron (`v5.32.0`, Ascensione ≥ `LEGEND_MIN_ASCENSION` 3 dalla `v5.38.0`; 2 Reliquie a Prestigio, Leggendarie al Prestigio 5):** `LegendCatalog.js` + `gameState.legend` `{ relics: {id: livello}, edict, pending: { relicOptions, relicLeft, legendary, edictOptions }, welcomed }` (salvato, passato da `_nextLegend()` nei `kept` di Prestigio e Ascensione). A ogni Prestigio/Ascensione `pending` con 3 Reliquie (`rollRelicOptions`; al Prestigio 10 `legendary` = Leggendarie, una volta ciascuna) e 2 Editti (`rollEdictOptions`); scelte con `pickLegendRelic` / `pickLegendEdict`, `rerollLegendRelics` (1 🪙), `upgradeLegendRelic` (2 🪙, max Lv.5). Effetti = Reliquie + Editto in vigore via `getLegendBonus(tipo)`: `dish` (placeMealBet), `chapter` (getChapterStatuses), `storyDays` (getStoryDaysMultiplier, minimo ×0,4), `rankXp` (addGameRankXp), `startCash` (triggerPrestige), `crazy` (spinCrazyWheel), `juve`, `passiveCap`, `morale` (ogni mattina), `ascPts`, `actPts` (🪙 a fine Atto). `_ensureLegendWelcome()` (una volta, flag `welcomed`) dà a chi era già oltre il V le Reliquie arretrate da `getLegendRetroactiveRelics()`: 1 per Ascensione dal V + 10 per grado completato (1 Leggendaria, `legendaryLeft`) + 1 per Prestigio del grado in corso (`pending.retro` per la UI); `autoPickLegendRelics()` assegna a caso le comuni (mai le Leggendarie). UI in `LegendPanel.js`, voce Da Fare. I minigiochi non sono toccati (RTP invariati).
- **Ascensione del Patron (Prestigio 5+, `ASCENSION_MIN_PRESTIGE`):** Resetta le stelle Prestigio per salire di Grado (`🔱 I, II, III...`), assegna `🪙 Punti Patron` per l'Albero Talenti permanente (9 abilità in 3 rami), sblocca Patti del Polpo opzionali, Temi 3D Casa (`classic`, `gold_marble`, `cyber_versilia`), Stele Olografica 3D, vernici Jeep 24K/Diamante e 4 Mega-Acquisti (1M–10M €).
- **Account, Sicurezza & Admin:** Auth D1 con password PBKDF2-SHA256, **Codice di Recupero personale** (`BERO-XXXX-XXXX-XXXX`, hash PBKDF2, monouso con rotazione automatica), cambio password autonomo e **Pannello Admin server-verified riservato esclusivamente a `AlexArrig`** (`/api/admin/users`, `/api/admin/reset-password`).
- **Playtime Tracker:** `gameState.playtimeSeconds` tracciato nel loop attivo, salvato in locale/cloud, conservato tra Prestigio e Ascensione e mostrato in diretta in cima allo Smartphone (`PhoneModal.js`).

---

## 6. Multiplayer "Shared Hub" — Stato & Roadmap

### ✅ Fase 1 — Completata (`v5.3.0`)
- **Backend:** `LobbyRoom` Durable Object (`storage: 'sqlite'`, WebSocket Hibernation API) esposto su `/api/lobby/ws` e `/api/lobby/online`, autenticazione tramite session token D1 (con fallback ospite non spoofabile), deduplicazione tab doppie, broadcast 10 Hz di posizione/yaw/stato/attività e `wave`.
- **Client:** `LobbyClient.js` + `RemotePlayersManager.js` (avatar 3D low-poly animati con colori deterministici, corona P5+, aura Ascensione 🔱 I+, nametag HD con attività live, saluto `[E]`/`👋`, puntini live sul radar 2D, badge `👥 in Casa` sull'HUD).
- **Privacy / Controllo:** Impostazione in Telefono (`settingsManager.settings.multiplayerMode`): `all` (Ovunque), `common` (Solo Aree Comuni, nasconde chi è in Camera), `off` (Modalità Solo).

### ✅ Fase 2 — Completata (`v5.4.0` + `v5.5.0`)
- **Armadio 3D in Camera (`v5.5.0`):** acquistabile dal Negozio del Berò (`4.500 €` base già da Prestigio 0, `hasWardrobe` conservato tra Prestigio/Ascensione), appare sulla parete Nord-Est `(3.05, 0, 6.82)` come mobile 3D interattivo con specchio. Nessun oggetto estetico gratis all'inizio (tutti gli outfit e le acconciature, inclusa **`bald` Pelato Testa Lucida**, vanno acquistati o sbloccati).
- **Catalogo & Sync 3D (`v5.6.0`):** `AvatarCatalog.js` con 47 oggetti totali tra acquistabili e **16 premi esclusivi sbloccabili solo giocando** (Capitoli 2/4, Obiettivi `wow_spettri`, `giaguaro_10`, `recipes_40`, `recipes_all`, `all_nighter`, `rl_ssl`, `jeep_owner`, `triplete_first`, Prestigio ⭐1/2/3/4/5/10 e Ascensione 🔱 I/II) + `gameState.avatarOwned` / `avatarEquipped` sincronizzati live via `LobbyClient` → `LobbyRoom` → `RemotePlayersManager`.

### ✅ Fase 3 — Completata (`v5.5.0`)
- **Emote 3D (tasti `1–5` + bottone HUD `😄 Emote`):** `wave` (👋 Saluta), `cheer` (🎉 Esulta), `monty` (😤 Il Monty), `giaguaro` (🐆 Giaguaro), `dance` (🕺 Balletto) con animazioni 3D dedicate su braccia/gambe/testa/corpo e fumetto live sopra la testa.
- **Coriandoli Live:** broadcast `{ type: 'celebrate', label }` (max 80 caratteri) — esplodono coriandoli 3D sopra l'avatar dell'amico in stanza. Dalla `v5.45.0` parte solo dall'evento `bigWin` di `gameState._maybeAnnounceBigWin` (chiamato da `recordLedger`): gioco, moltiplicatore e vincita netta, se il moltiplicatore supera `minMult` del gioco (4 di base, Poker 2 sull'uscita dal tavolo, Blackjack 2,5, Piatti 6) oppure il guadagno supera 5 × la puntata più alta; il vecchio "Colpaccio al Casinò" sull'evento `confetti` è tolto. Le cifre usano `formatMoney` di `utils/MoneyFormat.js` (sotto il milione intere col punto delle migliaia, poi 3 cifre significative + sigla: "80 Mld €"); dalla `v5.45.1` tutta la UI usa `formatNum(valore)` al posto di `valore.toLocaleString('it-IT')` (e anche le cifre scritte senza formato prima di "€"): sotto il milione come prima ma col punto delle migliaia anche a 4 cifre, dal milione le sigle; le date passano intatte. Nuove cifre in UI: sempre `formatNum`, mai `toLocaleString('it-IT')`.
- **Emote in terza persona (`v5.45.0`):** `triggerLocalEmote` in `main.js` chiama `remotePlayers.playSelfEmote(dati, emote)` (avatar `SELF_ID` `__self__`: niente radar, niente ispezione, visibile solo durante l'emote, 5 s) e `player.startThirdPerson(sec)`: telecamera orbitale (`_orbitYaw`/`_orbitPitch` col mouse, fino a 3,2 m, si accorcia contro i collider con `resolveCollisions`); muoversi la chiude (`onThirdPersonEnd` → `stopSelfEmote`). Le emote partono anche in Modalità Solo, l'invio agli altri solo se la lobby è connessa.
- **Scheda Ispezione Amici (`PlayerInspectModal.js`):** puntando un amico `[E]` / Click si apre il profilo live (saldo, giorno, playtime, Jeep, obiettivi, stile) con azioni live: `👋 Saluta`, `🍻 Offri un Giro al Bar` (`toast_round` con coriandoli in sala) e `🎉 Esulta`.

### ✅ Fase 4 — Chat della Casa (`v5.15.0`)
- **Server (`LobbyRoom`):** messaggio `{ type: 'chat', text }` → `sanitizeChatText` (caratteri di controllo/bidi rimossi, max 140, `CHAT_BLOCKLIST` a parole intere coperta con asterischi), anti-spam per socket (`CHAT_MIN_GAP_MS` 1,2 s + max 5 in 15 s → `chat_error` `slow`), broadcast a tutti mittente incluso, storico ultimi 30 in `ctx.storage` (chiave `chat`) inviato nel `welcome` se più recente di 6 ore.
- **Client:** `LobbyClient.sendChat` / eventi `chat`, `chatHistory`, `chatError`; `src/ui/ChatPanel.js` (Invio apre, Esc chiude, i tasti nell'input non arrivano a InputManager; aprendo si rilascia il puntatore senza mandare in pausa); fumetto 💬 sopra il nametag con `RemotePlayersManager.showChatBubble`. Spenta con `multiplayerMode: 'off'` o lobby non connessa.
