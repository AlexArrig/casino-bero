import * as THREE from 'three';
import './style.css';
import { Engine } from './core/Engine.js';
import { setScreenViewer } from './game/utils/ScreenCulling.js';
import { InputManager } from './core/InputManager.js';
import { AssetLoader } from './core/AssetLoader.js';
import { CloudSync } from './core/CloudSync.js';
import { SoundManager } from './core/SoundManager.js';
import { SettingsManager } from './core/SettingsManager.js';
import { DisplayManager } from './core/DisplayManager.js';
import { VersionWatcher } from './core/VersionWatcher.js';
import { GamepadController } from './core/GamepadController.js';
import { LobbyClient } from './core/LobbyClient.js';
import { KaraokeSync } from './core/KaraokeSync.js';
import { registerCustomDishes } from './game/DailyMenuSystem.js';
import { MEAL_SLOTS } from './game/data/menuCatalog.js';
import { GameState, GameMode, DayPhase } from './game/GameState.js';
import { QUEST_PLACES } from './game/QuestHints.js';
import { CAPO_INSPECTOR, ALIBI_DESK } from './game/CapoCatalog.js';
import { MOON_TRIP } from './game/LunarCatalog.js';
import { World, LIGHT_POOL_HIGH, LIGHT_POOL_BATTERY } from './game/World.js';
import { Player } from './game/entities/Player.js';
import { RemotePlayersManager, buildHoverboardMesh, HOVER_LIFT } from './game/entities/RemotePlayersManager.js';
import { HUD } from './ui/HUD.js';
import { TouchControls } from './ui/TouchControls.js';
import { BettingModal } from './ui/BettingModal.js';
import { MorningModal } from './ui/MorningModal.js';
import { AuthModal } from './ui/AuthModal.js';
import { WorkMiniGameModal } from './ui/WorkMiniGameModal.js';
import { ScratchCardModal } from './ui/ScratchCardModal.js';
import { GuideModal } from './ui/GuideModal.js';
import { PhoneModal } from './ui/PhoneModal.js';
import { DaySummaryModal } from './ui/DaySummaryModal.js';
import { BirthdayModal } from './ui/BirthdayModal.js';
import { PlayerInspectModal } from './ui/PlayerInspectModal.js';
import { getEmoteById } from './game/AvatarCatalog.js';
import { bindRecordsCloudSync } from './ui/GameRecordsHelper.js';
import { ChatPanel } from './ui/ChatPanel.js';
import { installQuestHighlighter } from './ui/QuestHighlighter.js';
import { installScrollKeeper } from './ui/ScrollKeeper.js';
import { installBalanceChips } from './ui/BalanceChip.js';
import { AutoPlay } from './ui/AutoPlay.js';
import { installWinFx } from './ui/WinFx.js';
import { AUTO_BOT } from './game/AutoBots.js';
import { AVIATOR_RULES } from './game/GameBalance.js';
import { getRoyalPref, setRoyalPref } from './ui/GameSheetFit.js';
import { StoryEventModal } from './ui/StoryEventModal.js';
import { UPSTAIRS } from './game/entities/MaffucciLife.js';
import { ATTIC } from './game/entities/EmpireAttic.js';
import { MAFFUCCI_ORIGIN } from './game/entities/MaffucciZone.js';
import { formatNum } from './game/utils/MoneyFormat.js';
import { LIFE_GAMES_OPEN } from './game/LifeCatalog.js';
import { lazyModal, prefetchLazyModals } from './ui/LazyModal.js';
import { installNpcXpToast } from './ui/NpcXpToast.js';

const MOM_QUOTES = [
  'La Friggitora: "Berò, lavati le mani che tra poco scolo!"',
  'La Friggitora: "L’olio è già a temperatura, ma non ti dico cosa friggo!"',
  'La Friggitora: "I finocchini gratinati sono nel forno... forse!"',
  'La Friggitora: "Invece di stare sul divano, apparecchia la tavola!"',
];

async function bootstrap() {
  const appContainer = document.getElementById('app');
  const touchContainer = document.getElementById('touch-layer');
  const hudContainer = document.getElementById('hud');
  const modalContainer = document.getElementById('modal-layer');

  const settingsManager = new SettingsManager();
  const displayManager = new DisplayManager();
  displayManager.init(settingsManager.settings.orientationMode);

  const engine = new Engine(appContainer);
  engine.init();
  engine.setGraphicsQuality(settingsManager.settings.graphicsQuality);

  const input = new InputManager(engine.renderer.domElement);
  input.init();

  const isMobileUi = Boolean(input.isTouchDevice);
  document.body.classList.toggle('mobile-ui', isMobileUi);
  document.body.classList.toggle('desktop-ui', !isMobileUi);
  document.documentElement.style.setProperty(
    '--ui-scale',
    String(settingsManager.getActiveUiScale(isMobileUi))
  );

  const sound = new SoundManager();
  sound.init();

  const assetLoader = new AssetLoader();
  await assetLoader.loadManifest([]);

  const cloudSync = new CloudSync();
  const gameState = new GameState();
  sound.setRadioUnlocked(Boolean(gameState.hasRadio));
  sound.setBlockedRadioTracks(gameState.radioBlockedTracks);
  sound.setExtendedRadioTracks(gameState.radioExtendedTracks);
  // ⭐ Missioni: evidenzia app e pulsanti che fanno avanzare il capitolo in corso.
  installQuestHighlighter(modalContainer, gameState);
  installScrollKeeper(modalContainer); // v5.108.3: le schermate non risalgono dopo un clic
  installBalanceChips(modalContainer, gameState);
  // Passaggio a 5 Atti (v5.38.0): avviso una volta a chi aveva un salvataggio di prima.
  if (gameState._migratedFrom && (gameState._migratedFrom.prestige > 0 || gameState._migratedFrom.ascension > 0)) {
    const m = gameState._migratedFrom;
    setTimeout(() => {
      gameState.notify(
        `📖 La storia ora ha 5 Atti, 5 Prestigi e 5 Ascensioni! Eri a Prestigio ${m.prestige}${m.ascension ? ` · 🔱 ${m.ascension}` : ''}: ora sei a Prestigio ${gameState.prestigeStars}${gameState.ascensionLevel ? ` · 🔱 ${gameState.ascensionLevel}` : ''}, con soldi, Talenti, Rank e Ricettario intatti.`,
        'info'
      );
    }, 4000);
  }

  let player = null;
  let bettingModal = null;
  let shopModal = null;
  let morningModal = null;
  let pcModal = null;
  let authModal = null;
  let consoleGameModal = null;
  let socialModal = null;
  let casinoGamesModal = null;
  let workModal = null;
  let garageModal = null;
  let scratchModal = null;
  let thinkModal = null; // 🪞 Specchio del Berò (v5.109.0)
  let dailyModal = null;
  let guideModal = null;
  let consoleDeskModal = null;
  let guidePendingDone = false;
  let crazyWheelModal = null;
  let phoneModal = null;
  let pokerModal = null;
  let cardsModal = null;
  let lifestyleModal = null;
  let juveModal = null;
  let daySummaryModal = null;
  let changelogModal = null;
  let versiliaModal = null;
  let tvHubModal = null;
  let tvQuizModal = null;
  let progressionModal = null;
  let birthdayModal = null;
  let maffucciModal = null;
  let capoStakeModal = null;
  let royalGamesModal = null;
  let winterGamesModal = null;
  let storyEventModal = null;
  let openDrivingSim = () => {};
  let openShooter = () => {};
  let openJuveClub = () => {};
  let juveClubModal = null;
  let racingModal = null;
  let shooterModal = null;
  let scuseModal = null;
  let slotModal = null;
  let barGamesModal = null;
  let radioModal = null;
  let wardrobeModal = null;
  let playerInspectModal = null;

  let returnToMorningAfterMiniGame = false;
  let modeBeforeAuth = GameMode.MENU;
  let modeBeforeChangelog = GameMode.MENU;

  let lockCheckTimer = null;
  const resumeExploration = () => {
    if (lockCheckTimer) {
      clearTimeout(lockCheckTimer);
      lockCheckTimer = null;
    }
    // Se sono passate le 20:00 di un compleanno e non c'è la Juve live adesso, apri subito l'evento Compleanno!
    if (gameState.isFriendBirthdayActive() && !gameState.isJuventusMatchActive()) {
      openBirthdayModal();
      return;
    }
    gameState.setMode(GameMode.PLAYING);
    if (!input.isTouchDevice && input.supportsPointerLock()) {
      input.requestPointerLock();
      lockCheckTimer = setTimeout(() => {
        if (gameState.mode === GameMode.PLAYING && !input.isPointerLocked) {
          hud?.setPointerLockHint(true);
        }
      }, 120);
    }
  };

  const closeAllModals = () => {
    const simpleModals = [
      bettingModal,
      shopModal,
      pcModal,
      authModal,
      socialModal,
      casinoGamesModal,
      scratchModal,
      thinkModal,
      dailyModal,
      guideModal,
      consoleDeskModal,
      crazyWheelModal,
      phoneModal,
      cardsModal,
      lifestyleModal,
      juveModal,
      daySummaryModal,
      changelogModal,
      versiliaModal,
      tvHubModal,
      tvQuizModal,
      progressionModal,
      birthdayModal,
      slotModal,
      barGamesModal,
      radioModal,
      playerInspectModal,
      maffucciModal,
      scuseModal,
    ];
    for (const m of simpleModals) {
      if (m?.isOpen) {
        m.isOpen = false;
        m.root?.classList.add('hidden');
      }
    }
    if (consoleGameModal?.isOpen) {
      consoleGameModal._stopLoops();
      consoleGameModal.isOpen = false;
      consoleGameModal.root?.classList.add('hidden');
    }
    if (wardrobeModal?.isOpen) {
      wardrobeModal._stopPreviewLoop();
      wardrobeModal.isOpen = false;
      wardrobeModal.root?.classList.add('hidden');
    }
    if (garageModal?.isOpen) {
      garageModal._stopPreviewLoop?.();
      garageModal.isOpen = false;
      garageModal.root?.classList.add('hidden');
    }
    if (pokerModal?.isOpen) {
      pokerModal.close();
    }
    if (capoStakeModal?.isOpen) capoStakeModal.close();
    if (winterGamesModal?.isOpen) winterGamesModal.close();
    if (storyEventModal?.isOpen) storyEventModal.close();
    if (juveClubModal?.isOpen) juveClubModal.close();
    if (racingModal?.isOpen) racingModal.close();
    if (shooterModal?.isOpen) shooterModal.close();
    if (royalGamesModal?.isOpen) {
      royalGamesModal._token += 1;
      royalGamesModal._busy = false;
      royalGamesModal.isOpen = false;
      royalGamesModal.root?.classList.add('hidden');
    }
    if (workModal?.isOpen) {
      workModal.close();
    }
    if (morningModal?.isOpen) {
      morningModal.close();
    }
  };

  const openMorningRoutine = () => {
    input.exitPointerLock();
    input.resetInputs();
    closeAllModals();
    gameState.setMode(GameMode.MODAL);
    // 🧭 Primo giorno guidato (v5.65.0): scena d'apertura prima del primo mattino, festa dopo l'ultimo passo.
    if (guidePendingDone || gameState.needsGuideIntro?.()) {
      const view = guidePendingDone ? 'done' : 'intro';
      guidePendingDone = false;
      guideModal?.open(view, () => openMorningRoutine());
      return;
    }
    if (gameState.dayPhase === DayPhase.MORNING) {
      sound.playAlarm();
    }
    morningModal?.open();
  };

  const openAuth = () => {
    modeBeforeAuth = gameState.mode === GameMode.PLAYING ? GameMode.PLAYING : GameMode.MENU;
    input.exitPointerLock();
    input.resetInputs();
    closeAllModals();
    gameState.setMode(GameMode.MODAL);
    authModal?.open('login');
  };

  const openChangelog = () => {
    modeBeforeChangelog =
      gameState.mode === GameMode.PLAYING || gameState.mode === GameMode.MODAL
        ? GameMode.PLAYING
        : gameState.mode;
    input.exitPointerLock();
    input.resetInputs();
    closeAllModals();
    gameState.setMode(GameMode.MODAL);
    changelogModal?.open();
  };

  const blockIfJuveLive = () => {
    if (gameState.isJuventusMatchActive()) {
      gameState.notifyJuveBlock();
      return true;
    }
    return false;
  };

  const openJuveMatch = () => {
    input.exitPointerLock();
    input.resetInputs();
    closeAllModals();
    gameState.setMode(GameMode.MODAL);
    juveModal?.open();
  };

  const openBirthdayModal = (opts = {}) => {
    input.exitPointerLock();
    input.resetInputs();
    closeAllModals();
    gameState.setMode(GameMode.MODAL);
    birthdayModal?.open(opts);
  };

  // Festa a sorpresa (v5.34.0): avviso al buio, popup qualche secondo dopo l'accensione delle luci.
  gameState.on('surprisePartyChange', ({ stage }) => {
    if (stage === 'party') {
      setTimeout(() => {
        if (gameState.getSurprisePartyStage() === 'party') openBirthdayModal({ surprise: true });
      }, 3200);
    }
  });
  // Festa iniziata ma popup chiuso (pagina ricaricata o un'altra schermata l'ha coperto): appena
  // torni a giocare riappare, così torta e Friggitore non restano in Cucina tutto il giorno.
  setInterval(() => {
    if (gameState.getSurprisePartyStage() === 'party' && gameState.mode === GameMode.PLAYING && !birthdayModal?.isOpen) {
      openBirthdayModal({ surprise: true });
    }
  }, 4000);

  const openSocial = (tab = 'leaderboard') => {
    if (blockIfJuveLive()) return;
    input.exitPointerLock();
    input.resetInputs();
    closeAllModals();
    gameState.setMode(GameMode.MODAL);
    socialModal?.open(tab);
  };

  const openCasinoGame = (gameType = 'roulette') => {
    if (blockIfJuveLive()) return;
    if (gameState.blockLockedGame?.(gameType)) return;
    input.exitPointerLock();
    input.resetInputs();
    closeAllModals();
    gameState.setMode(GameMode.MODAL);
    if (gameType === 'roulette' && gameState.isCapoActive() && getRoyalPref('roulette')) royalGamesModal?.open('roulette');
    else casinoGamesModal?.open(gameType);
  };

  const openSlotMachine = (machine = null) => {
    if (blockIfJuveLive()) return;
    if (gameState.blockLockedGame?.('slots')) return;
    input.exitPointerLock();
    input.resetInputs();
    closeAllModals();
    gameState.setMode(GameMode.MODAL);
    if (gameState.isCapoActive() && getRoyalPref('slot')) royalGamesModal?.open('slot');
    else slotModal?.open(machine);
  };

  // v5.107.0: openGarage('scooter') = cliccando il Liberty si apre sulla scheda del Liberty.
  const openGarage = (vehicle = null) => {
    if (blockIfJuveLive()) return;
    if (gameState.jeep.owned || gameState.scooterOwned) {
      sound.playHonk();
    }
    input.exitPointerLock();
    input.resetInputs();
    closeAllModals();
    gameState.setMode(GameMode.MODAL);
    garageModal?.open(vehicle === 'scooter' ? 'scooter' : null);
  };

  const openDaily = (tab = null) => {
    if (blockIfJuveLive()) return;
    input.exitPointerLock();
    input.resetInputs();
    closeAllModals();
    gameState.setMode(GameMode.MODAL);
    dailyModal?.open(tab);
  };

  const openScratch = () => {
    if (blockIfJuveLive()) return;
    input.exitPointerLock();
    input.resetInputs();
    closeAllModals();
    gameState.setMode(GameMode.MODAL);
    scratchModal?.open();
  };

  // v5.85.0: il Sandro in Cucina per riparare (pagamento)
  const openSandroRepair = () => {
    if (blockIfJuveLive()) return;
    if (!gameState.isSandroRepairHere?.()) return;
    input.exitPointerLock();
    input.resetInputs();
    closeAllModals();
    gameState.setMode(GameMode.MODAL);
    storyEventModal?.openSandroRepair();
  };
  // v5.85.0: cucina rotta → Rubrica (chiama il Sandro) o paga il Sandro se è arrivato
  const openKitchenFault = () => {
    if (gameState.isSandroRepairHere?.()) openSandroRepair();
    else openPhone('calls');
  };

  const openPhone = (view = 'home') => {
    input.exitPointerLock();
    input.resetInputs();
    closeAllModals();
    gameState.setMode(GameMode.MODAL);
    phoneModal?.open(view);
    gameState.guideAdvance?.('phone');
  };

  const openPoker = (opts = {}) => {
    if (blockIfJuveLive()) return;
    if (gameState.blockLockedGame?.('poker')) return;
    input.exitPointerLock();
    input.resetInputs();
    closeAllModals();
    gameState.setMode(GameMode.MODAL);
    const royal = opts.royal ?? (gameState.isCapoActive() && getRoyalPref('poker'));
    pokerModal?.open({ ...opts, royal });
  };

  const openCards = (tab = 'packs') => {
    if (blockIfJuveLive()) return;
    input.exitPointerLock();
    input.resetInputs();
    closeAllModals();
    gameState.setMode(GameMode.MODAL);
    cardsModal?.open(tab);
  };

  const openCrazyWheel = () => {
    if (blockIfJuveLive()) return;
    if (gameState.blockLockedGame?.('crazyWheel')) return;
    input.exitPointerLock();
    input.resetInputs();
    closeAllModals();
    gameState.setMode(GameMode.MODAL);
    crazyWheelModal?.open();
  };

  const openLifestyle = (tab = 'polpo') => {
    if (blockIfJuveLive()) return;
    input.exitPointerLock();
    input.resetInputs();
    closeAllModals();
    gameState.setMode(GameMode.MODAL);
    lifestyleModal?.open(tab);
  };

  const openVersilia = (tab = 'q8') => {
    if (tab === 'vip') {
      openLifestyle('vip');
      return;
    }
    if (blockIfJuveLive()) return;
    input.exitPointerLock();
    input.resetInputs();
    closeAllModals();
    gameState.setMode(GameMode.MODAL);
    versiliaModal?.open(tab);
  };

  // v5.88.0: quiz della sera in TV (Saraberò / Chi vuol essere Berò?)
  const openTvQuiz = () => {
    if (blockIfJuveLive()) return;
    input.exitPointerLock();
    input.resetInputs();
    closeAllModals();
    gameState.setMode(GameMode.MODAL);
    tvQuizModal?.open();
  };

  const openTvHub = (tab = 'tg') => {
    if (gameState.isJuventusMatchActive()) {
      openJuveMatch();
      return;
    }
    input.exitPointerLock();
    input.resetInputs();
    closeAllModals();
    gameState.setMode(GameMode.MODAL);
    tvHubModal?.open(tab);
  };

  const openRadio = () => {
    if (blockIfJuveLive()) return;
    input.exitPointerLock();
    input.resetInputs();
    closeAllModals();
    gameState.setMode(GameMode.MODAL);
    radioModal?.open();
    gameState.trackStory('radio');
  };

  const openWardrobe = (tab = 'shirt') => {
    if (blockIfJuveLive()) return;
    input.exitPointerLock();
    input.resetInputs();
    closeAllModals();
    gameState.setMode(GameMode.MODAL);
    wardrobeModal?.open(tab);
  };

  // 🪞 Specchio del Berò (v5.109.0): pensa fino a un'ora
  const openMirror = () => {
    if (blockIfJuveLive()) return;
    input.exitPointerLock();
    input.resetInputs();
    closeAllModals();
    gameState.setMode(GameMode.MODAL);
    thinkModal?.open();
  };

  const openInspectPlayer = (playerData) => {
    if (!playerData || blockIfJuveLive()) return;
    input.exitPointerLock();
    input.resetInputs();
    closeAllModals();
    gameState.setMode(GameMode.MODAL);
    playerInspectModal?.open(playerData);
  };

  const openProgression = (tab = 'chapters', npcDetail = null) => {
    if (blockIfJuveLive()) return;
    input.exitPointerLock();
    input.resetInputs();
    closeAllModals();
    gameState.setMode(GameMode.MODAL);
    progressionModal?.open(tab, npcDetail);
  };

  const openConsoleMiniGame = (consoleId, fromMorning = false, opts = {}) => {
    if (blockIfJuveLive()) return;
    if (consoleId === 'aviator' && gameState.blockLockedGame?.('aviator')) return;
    returnToMorningAfterMiniGame = fromMorning;
    input.exitPointerLock();
    input.resetInputs();
    closeAllModals();
    gameState.setMode(GameMode.MODAL);
    const royal = consoleId === 'aviator' ? (opts.royal ?? (gameState.isCapoActive() && getRoyalPref('aviator'))) : false;
    consoleGameModal?.open(consoleId, royal ? { ...opts, royal: true } : opts);
  };

  const openStation = (stationType) => {
    if (blockIfJuveLive()) return;
    if (typeof stationType === 'string' && stationType.startsWith('bar_') && gameState.blockLockedGame?.(stationType.slice(4))) return;
    if (['pranzo', 'merenda', 'cena'].includes(stationType)) gameState.guideNarrowMeal?.(stationType);
    input.exitPointerLock();
    input.resetInputs();
    closeAllModals();
    gameState.setMode(GameMode.MODAL);

    if (stationType === 'shop') {
      shopModal?.open();
    } else if (stationType === 'pc') {
      pcModal?.open();
    } else if (typeof stationType === 'string' && stationType.startsWith('bar_')) {
      barGamesModal?.open(stationType.slice(4));
    } else {
      bettingModal?.open(stationType);
    }
  };

  // Aggiornamento in attesa (v5.34.3): si installa solo mentre il Berò dorme. Impostato più sotto.
  let installUpdateWhileSleeping = null;

  // === IL MAFFUCCI (v5.35.0, DEV) ===
  const maffucciQueue = [];
  const openMaffucci = (view) => {
    input.exitPointerLock();
    input.resetInputs();
    if (!maffucciModal?.isOpen) closeAllModals();
    gameState.setMode(GameMode.MODAL);
    maffucciModal?.open(view);
  };
  let driveOverlay = null;
  // v5.54.0: "Salta sempre il viaggio" (scelta salvata nel browser).
  const SKIP_DRIVE_KEY = 'bero_skip_drive_v1';
  const getSkipDrive = () => {
    try {
      return localStorage.getItem(SKIP_DRIVE_KEY) === '1';
    } catch {
      return false;
    }
  };
  const setSkipDrive = (on) => {
    try {
      localStorage.setItem(SKIP_DRIVE_KEY, on ? '1' : '0');
    } catch {
      /* niente */
    }
  };
  // Guida (v5.36.0): navigatore in alto, comandi touch in basso, Salta sempre disponibile.
  const driveTouch = { x: 0, z: 0 };
  let driveHudTick = 0;
  const showDriveOverlay = (text) => {
    driveOverlay?.remove();
    driveOverlay = document.createElement('div');
    driveOverlay.className = 'drive-overlay';
    driveOverlay.innerHTML = `
      <div class="drive-nav">
        <div class="drive-arrow" data-ref="arrow">⬆</div>
        <div class="drive-nav-text">
          <strong>${text}</strong>
          <span data-ref="dist">—</span>
        </div>
        <div class="drive-speed" data-ref="speed">0 km/h</div>
      </div>
      <div class="drive-warn" data-ref="warn"></div>
      <div class="drive-help">${input.isTouchDevice ? 'Usa i pulsanti per guidare' : 'W/S gas e freno · A/D sterzo · Shift turbo'} · Mappa © OpenStreetMap</div>
      ${
        input.isTouchDevice
          ? `<div class="drive-pad">
              <div><button type="button" data-drive="left">◀</button><button type="button" data-drive="right">▶</button></div>
              <div><button type="button" data-drive="brake">🛑</button><button type="button" data-drive="gas">⏫</button></div>
            </div>`
          : ''
      }
      <div class="drive-skip-box">
        <button type="button" class="btn-secondary drive-skip">⏩ Salta il viaggio</button>
        <label class="drive-skip-always"><input type="checkbox" data-ref="skipAlways" ${getSkipDrive() ? 'checked' : ''}> Salta sempre</label>
      </div>`;
    driveOverlay.querySelector('.drive-skip').addEventListener('click', () => world.skipMaffucciDrive());
    driveOverlay.querySelector('[data-ref="skipAlways"]').addEventListener('change', (e) => {
      setSkipDrive(e.target.checked);
      if (e.target.checked) world.skipMaffucciDrive();
    });
    const setPad = (key, on) => {
      if (key === 'left') driveTouch.x = on ? -1 : driveTouch.x === -1 ? 0 : driveTouch.x;
      if (key === 'right') driveTouch.x = on ? 1 : driveTouch.x === 1 ? 0 : driveTouch.x;
      if (key === 'gas') driveTouch.z = on ? 1 : driveTouch.z === 1 ? 0 : driveTouch.z;
      if (key === 'brake') driveTouch.z = on ? -1 : driveTouch.z === -1 ? 0 : driveTouch.z;
    };
    driveOverlay.querySelectorAll('[data-drive]').forEach((btn) => {
      const key = btn.dataset.drive;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        btn.setPointerCapture?.(e.pointerId);
        setPad(key, true);
      });
      for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) btn.addEventListener(ev, () => setPad(key, false));
    });
    document.body.appendChild(driveOverlay);
  };
  const updateDriveOverlay = (dt) => {
    driveHudTick += dt;
    if (!driveOverlay || driveHudTick < 0.1) return;
    driveHudTick = 0;
    const hud = world.getDriveHud();
    if (!hud) return;
    const arrow = driveOverlay.querySelector('[data-ref="arrow"]');
    // arrow > 0 = la strada gira a sinistra (verso di rotazione del mezzo)
    if (arrow) arrow.style.transform = `rotate(${(-hud.arrow * 180) / Math.PI}deg)`;
    const dist = driveOverlay.querySelector('[data-ref="dist"]');
    if (dist) dist.textContent = hud.offRoute ? '↩️ Torna sulla strada giusta' : `${hud.remaining} m all'arrivo`;
    const speed = driveOverlay.querySelector('[data-ref="speed"]');
    if (speed) speed.textContent = `${hud.kmh} km/h`;
    const warnEl = driveOverlay.querySelector('[data-ref="warn"]');
    if (warnEl) {
      warnEl.textContent = hud.warn || '';
      warnEl.classList.toggle('on', Boolean(hud.warn));
    }
  };
  const hideDriveOverlay = () => {
    driveTouch.x = 0;
    driveTouch.z = 0;
    driveOverlay?.remove();
    driveOverlay = null;
  };
  const buildDriveRider = (vehicle) =>
    remotePlayers.buildRiderAvatar(
      {
        username: cloudSync.getUsername() || 'Berò',
        prestige: gameState.prestigeStars || 0,
        ascension: gameState.ascensionLevel || 0,
        avatar: gameState.getPublicAvatarPayload?.(),
      },
      vehicle
    );
  const driveToMaffucci = (vehicle) => {
    const res = gameState.travelToMaffucci(vehicle);
    if (!res.ok) {
      gameState.notify(res.message, 'error');
      resumeExploration();
      return;
    }
    closeAllModals();
    input.exitPointerLock();
    input.resetInputs();
    gameState.setMode(GameMode.MODAL);
    if (res.vehicle === 'jeep') sound.playHonk();
    showDriveOverlay(res.vehicle === 'jeep' ? '🚙 In Jeep verso il Maffucci…' : '🛵 Col Liberty verso il Maffucci…');
    world.startMaffucciDrive({
      vehicle: res.vehicle,
      rider: buildDriveRider(res.vehicle),
      toMaffucci: true,
      onDone: () => {
        hideDriveOverlay();
        const a = world.getMaffucciArrival();
        player.floorY = 0;
        player.position.set(a.x, 0, a.z);
        player.yaw = a.yaw;
        player.pitch = -0.04;
        if (maffucciQueue.length) openMaffucci(maffucciQueue.shift());
        else resumeExploration();
      },
    });
    if (getSkipDrive()) world.skipMaffucciDrive();
  };
  const driveHomeFromMaffucci = () => {
    const vehicle = gameState.maffucciVehicle || 'scooter';
    if (!gameState.travelHomeFromMaffucci().ok) return;
    input.exitPointerLock();
    input.resetInputs();
    gameState.setMode(GameMode.MODAL);
    showDriveOverlay('🏠 Si torna a casa…');
    world.startMaffucciDrive({
      vehicle,
      rider: buildDriveRider(vehicle),
      toMaffucci: false,
      onDone: () => {
        hideDriveOverlay();
        // Si scende in garage, davanti alla porta della Cucina.
        player.floorY = 0;
        player.position.set(12.6, 0, -2.3);
        player.yaw = Math.PI / 2;
        player.pitch = -0.04;
        resumeExploration();
      },
    });
    if (getSkipDrive()) world.skipMaffucciDrive();
  };

  // 🌕 Lancio del Missile Maffucci e Luna (v6.8.0)
  let launchOverlay = null;
  let launchFinale = false;
  let earthGravity = null;
  const hideLaunchOverlay = () => {
    launchOverlay?.remove();
    launchOverlay = null;
  };
  const showLaunchOverlay = (finale) => {
    hideLaunchOverlay();
    launchOverlay = document.createElement('div');
    launchOverlay.className = 'launch-overlay';
    launchOverlay.innerHTML = `
      <div class="launch-title">${finale ? '🚀 Il Missile Maffucci parte per la Luna' : '🌕 Gita sulla Luna'}</div>
      <div class="launch-count" data-ref="count">3</div>
      <div class="launch-fade" data-ref="fade"></div>
      <button type="button" class="btn-secondary launch-skip">⏩ Salta</button>`;
    launchOverlay.querySelector('.launch-skip').addEventListener('click', () => world.skipMoonLaunch());
    document.body.appendChild(launchOverlay);
  };
  let lastLaunchCount = -1;
  const updateLaunchOverlay = () => {
    const h = world.getLaunchHud();
    if (!h || !launchOverlay) return;
    const c = launchOverlay.querySelector('[data-ref="count"]');
    const txt = h.liftoff ? 'DECOLLO!' : String(h.count || '');
    if (c && c.textContent !== txt) {
      c.textContent = txt;
      c.classList.toggle('go', h.liftoff);
      if (!h.liftoff && h.count !== lastLaunchCount) sound.playClick?.();
      if (h.liftoff && lastLaunchCount !== 0) {
        sound.playGunshot?.(true);
        gamepad?.rumble(900, 0.8, 0.9);
      }
      lastLaunchCount = h.liftoff ? 0 : h.count;
    }
    const fd = launchOverlay.querySelector('[data-ref="fade"]');
    if (fd) fd.style.opacity = String(h.fade);
  };
  const runMoonLaunch = (finale) => {
    if (world.isLaunching() || world.isDriving()) return;
    launchFinale = Boolean(finale);
    closeAllModals();
    if (maffucciModal.isOpen) maffucciModal.close();
    input.exitPointerLock();
    input.resetInputs();
    gameState.setMode(GameMode.MODAL);
    lastLaunchCount = -1;
    showLaunchOverlay(launchFinale);
    world.startMoonLaunch({
      onDone: () => {
        hideLaunchOverlay();
        const a = world.getMoonArrival();
        player.teleportTo(a.x, a.z, a.yaw, 0);
        player.pitch = 0.12;
        gameState.landOnMoon({ finale: launchFinale });
        resumeExploration();
      },
    });
  };
  const leaveMoonToVersilia = () => {
    if (!gameState.leaveMoon().ok) return;
    // si torna a piedi sul piazzale della base di lancio, al Maffucci
    player.teleportTo(500 + 20, 25, -Math.PI / 2, 0);
    world.syncCapo(gameState);
  };
  // 🌅 Il Risveglio (v6.9.0): dissolvenza sulla Luna, reset, sveglia in Camera al giorno 1
  const runAwakening = (muts = []) => {
    if (!gameState.canAwaken?.().ok) return;
    input.exitPointerLock();
    input.resetInputs();
    gameState.setMode(GameMode.MODAL);
    const fade = document.createElement('div');
    fade.className = 'dream-fade';
    fade.innerHTML = '<div class="dream-fade-text">💤 Il Berò si addormenta sotto la Terra…</div>';
    document.body.appendChild(fade);
    requestAnimationFrame(() => fade.classList.add('on'));
    setTimeout(() => {
      const r = gameState.triggerAwakening(muts);
      if (!r.ok) {
        fade.remove();
        if (r.message) gameState.notify(r.message, 'error');
        resumeExploration();
        return;
      }
      if (cloudSync.isLoggedIn()) cloudSync.pushSaveNow(gameState.exportSaveData());
      world.syncUnlocks(gameState);
      world.syncCapo(gameState);
      player.teleportToBedroom();
      fade.querySelector('.dream-fade-text').textContent = '☀️ …';
      setTimeout(() => {
        fade.classList.remove('on');
        setTimeout(() => fade.remove(), 1200);
        openMorningRoutine();
      }, 1400);
    }, 1800);
  };
  gameState.on('moonLaunch', ({ finale } = {}) => setTimeout(() => runMoonLaunch(finale), 60));

  const commitSleepToNextDay = () => {
    if (blockIfJuveLive()) {
      resumeExploration();
      return;
    }
    if (!gameState.advanceToNextDay()) {
      resumeExploration();
      return;
    }
    player?.teleportToBedroom();
    if (installUpdateWhileSleeping?.()) return;
    openMorningRoutine();
  };

  const handleBedInteraction = () => {
    if (blockIfJuveLive()) return;
    if (gameState.inpsAlert.active) {
      gameState.surviveInpsVisit();
      return;
    }
    if (gameState.dadAlert.active) {
      gameState.surviveDadVisit();
      return;
    }
    input.exitPointerLock();
    input.resetInputs();
    closeAllModals();
    gameState.setMode(GameMode.MODAL);
    daySummaryModal?.open();
  };

  const world = new World(engine.scene, {
    onOpenStation: openStation,
    onOpenPc: () => openStation('pc'),
    onOpenConsoles: () => {
      if (blockIfJuveLive()) return;
      input.exitPointerLock();
      input.resetInputs();
      closeAllModals();
      gameState.setMode(GameMode.MODAL);
      consoleDeskModal?.open();
    },
    onOpenShowcase: () => {
      // v5.73.0: Vetrina del Campione → Negozio, scheda Perk (dove si comprano i pezzi)
      if (blockIfJuveLive()) return;
      input.exitPointerLock();
      input.resetInputs();
      closeAllModals();
      gameState.setMode(GameMode.MODAL);
      shopModal?.open('perks');
    },
    onOpenMiniFridge: () => {
      if (blockIfJuveLive()) return;
      gameState.drinkKongStrong?.({ fromFridge: true });
    },
    onSandroRepair: () => openSandroRepair(),
    onMarikaVisit: () => {
      if (!gameState.isMarikaVisitHere?.()) return;
      input.exitPointerLock();
      input.resetInputs();
      closeAllModals();
      gameState.setMode(GameMode.MODAL);
      storyEventModal?.openMarikaVisit();
    },
    onTommasoSofa: () => {
      if (blockIfJuveLive()) return;
      if (!gameState.isTommasoOnSofa?.()) return;
      input.exitPointerLock();
      input.resetInputs();
      closeAllModals();
      gameState.setMode(GameMode.MODAL);
      storyEventModal?.openTommasoSofa();
    },
    onSleep: handleBedInteraction,
    onOpenCasinoGame: openCasinoGame,
    onOpenSlot: openSlotMachine,
    onOpenPoker: () => openPoker(),
    onOpenSocial: () => openSocial('leaderboard'),
    onOpenCrazyWheel: () => openCrazyWheel(),
    onOpenGarage: openGarage,
    onOpenRadio: openRadio,
    onOpenWardrobe: () => openWardrobe('shirt'),
    onMirror: () => openMirror(),
    onMaffucciTask: (id) => openMaffucci({ type: 'task', id }),
    onMaffucciTalk: (id) => {
      const result = gameState.talkMaffucciPerson(id);
      if (result.ok) openMaffucci({ type: 'talk', result });
    },
    onEnterBanquet: () => {
      gameState.trackCapo('banquet');
      const v = gameState.claimCourtVisit(); // Corte del Re (v5.99.0)
      if (v?.hostId) lobbyClient.sendCourtVisit(v.hostId);
    },
    onEnterGarden: () => gameState.trackCapo('garden'),
    onCapoGame: (id) => openCapoGame(id),
    onThronePhoto: () => {
      if (!gameState.isCourtGuest()) return;
      const v = gameState.claimCourtVisit();
      if (v?.hostId) lobbyClient.sendCourtVisit(v.hostId);
      gameState.notify(`📸 Foto sul trono di ${gameState.getCourtHost()?.name || 'un Re'}: sembri nato per la corona!`, 'win');
      triggerLocalEmote('cheer');
    },
    onMaffucciTalkDudu: (n) => {
      const result = gameState.talkCapoDudu(n);
      if (result.ok) openMaffucci({ type: 'talk', result });
    },
    onMaffucciReception: () => openMaffucci({ type: 'reception', result: gameState.maffucciReception() }),
    onMaffucciCouncilDoor: () => {
      if ((gameState.maffucci?.chapter || 1) < 5) gameState.notify('🔒 La Sala del Consiglio è chiusa: prima passa dalla reception.', 'info');
    },
    onMaffucciCouncil: () => {
      if ((gameState.maffucci?.chapter || 1) < 5) {
        gameState.notify('🔒 Non è ancora il tuo turno al Consiglio.', 'info');
        return;
      }
      if (gameState.maffucci.isCapo) {
        gameState.notify(`👔 Il Consiglio ti saluta, ${gameState.getCapoTitle()}!`, 'win');
        return;
      }
      openMaffucci({ type: 'council' });
    },
    onMaffucciGoHome: () => driveHomeFromMaffucci(),
    onCapoOffice: (kind) => {
      const r = kind === 'wait' ? gameState.capoWaitForCouncil() : gameState.capoSignPapers();
      if (r?.message) gameState.notify(r.message, r.ok ? 'win' : 'info');
    },
    // v5.59.0: ascensore degli uffici del Maffucci, statua della Friggitora, amici, simulatore
    onMaffucciElevator: (dir) => {
      const goingUp = dir === 'up';
      if (goingUp === player.floorY > 1) return; // stai già a quel piano
      const r = gameState.useMaffucciElevator(goingUp);
      if (r?.punched) {
        player.teleportTo(MAFFUCCI_ORIGIN.x + UPSTAIRS.downX - 1.4, UPSTAIRS.elevatorZ, Math.PI / 2, 0);
        return;
      }
      if (goingUp) player.teleportTo(MAFFUCCI_ORIGIN.x + UPSTAIRS.upX - 1.6, UPSTAIRS.elevatorZ, Math.PI / 2, UPSTAIRS.floorY);
      else player.teleportTo(MAFFUCCI_ORIGIN.x + UPSTAIRS.downX - 1.4, UPSTAIRS.elevatorZ, Math.PI / 2, 0);
    },
    // 🏙️ Attico del Padrone (v5.118.0): ascensore d'oro dal 1° piano e Plancia dell'Impero
    onEmpireElevator: (dir) => {
      if (!gameState.atMaffucci) return;
      if (dir === 'up') {
        player.teleportTo(MAFFUCCI_ORIGIN.x + ATTIC.doorX + 1.5, ATTIC.doorZ, -Math.PI / 2, ATTIC.floorY);
        gameState.advanceClock(2);
        gameState.enterEmpireAttic();
      } else {
        player.teleportTo(MAFFUCCI_ORIGIN.x + ATTIC.doorX + 1.5, ATTIC.doorZ, -Math.PI / 2, UPSTAIRS.floorY);
      }
    },
    onPlancia: () => {
      gameState.markPlanciaSeen();
      openMaffucci({ type: 'empire' });
    },
    // ✊ Ribellione dei Dudu (v5.123.0): Casa dei Dudu e picchetto davanti alla serra
    onDuduHouse: () => gameState.enterDuduHouse(),
    onPicket: () => openMaffucci({ type: 'picket' }),
    // 📈 Maffucci S.p.A. (v5.128.0): Sede e tabellone di MAFF
    onSpaHq: () => gameState.enterSpaHq(),
    onSpaBoard: () => openMaffucci({ type: 'spa' }),
    onSpaAssembly: () => {
      const r = gameState.holdSpaAssembly();
      if (r && !r.ok && r.message) gameState.notify(r.message, 'info');
    },
    // 🚀 Maffucci Lunare (v6.5.0): base di lancio al Maffucci
    onLunarBase: () => gameState.enterLunarBase(),
    onAstroCenter: () => gameState.enterAstroCenter(), // 🧑‍🚀 (v6.7.0)
    onAstroTrain: () => {
      const r = gameState.trainAstronaut();
      if (r && !r.ok && r.message) gameState.notify(r.message, 'info');
    },
    onLaunchPad: () => {
      if (!gameState.isMoonFinaleDone?.()) {
        gameState.notify('🚀 Il Missile Maffucci parte con la Prova del grado XXX: la firma si fa nell’app 🏛️ Impero.', 'info');
        return;
      }
      const r = gameState.startMoonTrip();
      if (r && !r.ok && r.message) gameState.notify(r.message, 'info');
    },
    onMoonCapsule: () => leaveMoonToVersilia(),
    onMoonSleep: () => openMaffucci({ type: 'dream', dreamStep: 'awaken' }), // 🌅 (v6.9.0)
    onDreamHall: () => openMaffucci({ type: 'dream', dreamStep: 'hall' }),
    onLunarSite: () => {
      const r = gameState.buildMissilePart();
      if (r && !r.ok && r.message) gameState.notify(r.message, 'info');
    },
    onGiantOffice: () => {
      const r = gameState.joinUnitedPicket();
      if (r && !r.ok && r.message) gameState.notify(r.message, 'info');
    },
    onFriggitoraStatue: () => {
      const r = gameState.visitFriggitoraStatue();
      if (r?.message) gameState.notify(r.message, 'win');
    },
    onFriend: () => {
      if (blockIfJuveLive()) return;
      if (!gameState.getFriendVisit()) return;
      input.exitPointerLock();
      input.resetInputs();
      closeAllModals();
      gameState.setMode(GameMode.MODAL);
      storyEventModal.openFriend();
    },
    onDrivingSim: () => openDrivingSim(),
    onOpenAviator: () => openConsoleMiniGame('aviator', false),
    onToggleAcHeater: () => {
      if (blockIfJuveLive()) return;
      gameState.toggleAcHeater();
    },
    onWatchTv: () => {
      if (gameState.isJuventusMatchActive()) {
        openJuveMatch();
        return;
      }
      const sched = gameState.getWeekendSchedinaData();
      openTvHub(gameState.getTvQuizStatus?.()?.onAir ? 'quiz' : sched.canResolveNow ? 'schedina' : 'tg');
      gameState.trackStory('tv');
    },
    onTalkMom: () => {
      if (blockIfJuveLive()) return;
      if (gameState.isMomAway()) {
        gameState.notify(
          `🧳 La Friggitora è via per ${gameState.momAwayDaysLeft}g (${gameState.momAwayReason})! Oggi cucina cibo spazzatura o ordina da asporto!`,
          'info'
        );
        const firstOpen =
          MEAL_SLOTS.find((s) => !gameState.mealProgress[s.id]?.resolved)?.id || 'pranzo';
        openStation(firstOpen);
        return;
      }
      sound.playSizzle();
      const shownEvent = gameState.getShownDailyEvent();
      const extra = shownEvent ? ` (${shownEvent.title})` : '';
      const quote = MOM_QUOTES[Math.floor(Math.random() * MOM_QUOTES.length)];
      gameState.notify(`${quote}${extra}`, 'info');
    },
  });
  world.init(gameState);
  world.setLightBudget(settingsManager.settings.graphicsQuality === 'battery' ? LIGHT_POOL_BATTERY : LIGHT_POOL_HIGH);

  player = new Player(engine.camera, input, world);
  player.init();
  // Quando l'emote finisce (o ti muovi) il tuo avatar sparisce e torni in prima persona.
  player.onThirdPersonEnd = () => remotePlayers.stopSelfEmote();
  // 🦘 Doppio salto (v5.110.0): dall'Ascensione I, spegnibile dalle Impostazioni del telefono
  player.canDoubleJump = () =>
    (gameState.ascensionLevel || 0) >= 1 && settingsManager.settings.doubleJump !== false && !gameState.isHoverboardOn() && player.floorLevel === 0;
  player.onDoubleJump = () => sound.playClick();

  let lobbyClient = null;
  let karaokeSync = null; // v5.115.0: Karaoke di gruppo
  let chatPanel = null;
  const refreshChatAvailability = () =>
    chatPanel?.setEnabled(settingsManager.settings.multiplayerMode !== 'off' && Boolean(lobbyClient?.isConnected()));
  const localHoverRgb = [];
  const localHover = buildHoverboardMesh(localHoverRgb);
  localHover.visible = false;
  engine.scene.add(localHover);
  const remotePlayers = new RemotePlayersManager(engine.scene, world, {
    onInspectPlayer: (target) => openInspectPlayer(target),
    onWavePlayer: (target) => {
      if (!target?.id) return;
      lobbyClient?.sendWave(target.id);
      sound.playWhatsApp();
      gameState.notify(`👋 Hai salutato ${target.username}!`, 'win');
    },
  });
  // v5.75.0: gli amici in visita hanno lo stesso avatar dei giocatori.
  world.setKaraokeSource(() => sound.getKaraokeState());
  world.setFriendAvatarFactory((seed, look, avatar) => remotePlayers.buildNpcAvatar(seed, look, avatar));
  remotePlayers.setVisibilityMode(settingsManager.settings.multiplayerMode);

  const touchControls = input.isTouchDevice ? new TouchControls(touchContainer, input) : null;
  if (touchControls) {
    touchControls.init();
    touchControls.setSensitivity(settingsManager.settings.touchSensitivity);
    touchControls.setRefillVisible(gameState.money < 20);
  }

  let gamepad = null;

  settingsManager.onChange((cfg) => {
    engine.setGraphicsQuality(cfg.graphicsQuality);
    world.setLightBudget?.(cfg.graphicsQuality === 'battery' ? LIGHT_POOL_BATTERY : LIGHT_POOL_HIGH);
    touchControls?.setSensitivity(cfg.touchSensitivity);
    gamepad?.setSensitivity(cfg.touchSensitivity);
    document.documentElement.style.setProperty(
      '--ui-scale',
      String(settingsManager.getActiveUiScale(isMobileUi))
    );
    hud?.setRadarEnabled(cfg.showRadar);
    hud?.setMobileCompactHud?.(cfg.mobileCompactHud);
    remotePlayers.setVisibilityMode(cfg.multiplayerMode);
    const mpEnabled = cfg.multiplayerMode !== 'off';
    lobbyClient?.setEnabled(mpEnabled);
    hud?.setOnlineCount(lobbyClient?.getOnlineCount() || 0, mpEnabled);
    refreshChatAvailability();
  });

  workModal = new WorkMiniGameModal(modalContainer, gameState, {
    onFinish: () => {
      openMorningRoutine();
    },
  });
  workModal.init();

  morningModal = new MorningModal(modalContainer, gameState, {
    onWakeInBedroom: () => {
      player.teleportToBedroom();
      resumeExploration();
    },
    onGoToKitchen: () => {
      player.teleportToKitchen();
      resumeExploration();
    },
    onPlaySteamDeck: () => openConsoleMiniGame('steamdeck', true),
    onStartWorkShift: (vehicle = 'bus') => {
      gameState.setMode(GameMode.MODAL);
      workModal.openSerraShift(vehicle);
    },
    onStartBossCall: () => {
      gameState.setMode(GameMode.MODAL);
      workModal.openBossCall();
    },
  });
  morningModal.init();

  pcModal = lazyModal(
    () => import('./ui/PcModal.js').then((mod) => mod.PcModal),
    (PcModal) => {
      const m = new PcModal(modalContainer, gameState, {
      onClose: () => resumeExploration(),
      onGoToKitchen: () => {
        player.teleportToKitchen();
        resumeExploration();
      },
      onOpenShop: () => openStation('shop'),
      onPlayConsole: (consoleId) => openConsoleMiniGame(consoleId, false),
      onSleep: handleBedInteraction,
      onOpenShooter: () => openShooter(),
    });
      m.init();
      return m;
    }
  );

  // 🎮 Angolo Console (v5.66.0): le console hanno la loro scrivania in Camera.
  consoleDeskModal = lazyModal(
    () => import('./ui/ConsoleDeskModal.js').then((mod) => mod.ConsoleDeskModal),
    (ConsoleDeskModal) => {
      const m = new ConsoleDeskModal(modalContainer, gameState, {
      onClose: () => resumeExploration(),
      onOpenShop: () => openStation('shop'),
      onPlayConsole: (consoleId) => openConsoleMiniGame(consoleId, false),
    });
      m.init();
      return m;
    }
  );

  bettingModal = new BettingModal(modalContainer, gameState, {
    onClose: () => resumeExploration(),
    onOpenShop: () => openStation('shop'),
    onSleep: handleBedInteraction,
  });
  bettingModal.init();

  shopModal = lazyModal(
    () => import('./ui/ShopModal.js').then((mod) => mod.ShopModal),
    (ShopModal) => {
      const m = new ShopModal(modalContainer, gameState, {
      onClose: () => resumeExploration(),
      onOpenMenu: () => openStation('pranzo'),
      onOpenWardrobe: () => openWardrobe('shirt'),
      onPlayConsole: (consoleId) => openConsoleMiniGame(consoleId, false),
      onOpenSim: () => openDrivingSim(),
      onRadioBought: () => {
        sound.setRadioUnlocked(true);
        sound.setMusicVolume(0.2);
        sound.selectRadioStation('bero_campione');
      },
    });
      m.init();
      return m;
    }
  );

  socialModal = lazyModal(
    () => import('./ui/SocialModal.js').then((mod) => mod.SocialModal),
    (SocialModal) => {
      const m = new SocialModal(modalContainer, cloudSync, gameState, {
      onClose: () => resumeExploration(),
      onOpenAuth: openAuth,
    });
      m.init();
      return m;
    }
  );

  casinoGamesModal = lazyModal(
    () => import('./ui/CasinoGamesModal.js').then((mod) => mod.CasinoGamesModal),
    (CasinoGamesModal) => {
      const m = new CasinoGamesModal(modalContainer, gameState, {
      onClose: () => resumeExploration(),
      onSleep: handleBedInteraction,
    });
      m.init();
      return m;
    }
  );

  garageModal = lazyModal(
    () => import('./ui/GarageModal.js').then((mod) => mod.GarageModal),
    (GarageModal) => {
      const m = new GarageModal(modalContainer, gameState, {
      onClose: () => resumeExploration(),
      onOpenShop: () => openStation('shop'),
      onOpenVersilia: (tab) => openVersilia(tab),
      onOpenMaffucci: () => openMaffucci({ type: 'travel' }),
    });
      m.init();
      return m;
    }
  );

  scratchModal = new ScratchCardModal(modalContainer, gameState, {
    onClose: () => resumeExploration(),
  });
  scratchModal.init();

  thinkModal = lazyModal(
    () => import('./ui/ThinkModal.js').then((mod) => mod.ThinkModal),
    (ThinkModal) => {
      const m = new ThinkModal(modalContainer, gameState, {
        onClose: () => resumeExploration(),
        onThought: () => sound.playWhatsApp(),
      });
      m.init();
      return m;
    }
  );

  // 📅 Oggi (v5.64.0): Calendario, sfide del giorno, Banco dei Gettoni, Stile.
  dailyModal = lazyModal(
    () => import('./ui/DailyModal.js').then((mod) => mod.DailyModal),
    (DailyModal) => {
      const m = new DailyModal(modalContainer, gameState, {
      onClose: () => resumeExploration(),
      onOpenWardrobe: () => openWardrobe('shirt'),
    });
      m.init();
      return m;
    }
  );

  // 🧭 Primo giorno guidato (v5.65.0)
  guideModal = new GuideModal(modalContainer, gameState, { onClose: () => resumeExploration() });
  guideModal.init();
  gameState.on('guideDone', () => {
    guidePendingDone = true;
  });

  crazyWheelModal = lazyModal(
    () => import('./ui/CrazyWheelModal.js').then((mod) => mod.CrazyWheelModal),
    (CrazyWheelModal) => {
      const m = new CrazyWheelModal(modalContainer, gameState, { onClose: () => resumeExploration() });
      m.init();
      return m;
    }
  );

  pokerModal = lazyModal(
    () => import('./ui/PokerModal.js').then((mod) => mod.PokerModal),
    (PokerModal) => {
      const m = new PokerModal(modalContainer, gameState, {
      onClose: () => resumeExploration(),
    });
      m.init();
      return m;
    }
  );

  cardsModal = lazyModal(
    () => import('./ui/CardsModal.js').then((mod) => mod.CardsModal),
    (CardsModal) => {
      const m = new CardsModal(modalContainer, gameState, {
      onClose: () => resumeExploration(),
    });
      m.init();
      return m;
    }
  );

  lifestyleModal = lazyModal(
    () => import('./ui/LifestyleModal.js').then((mod) => mod.LifestyleModal),
    (LifestyleModal) => {
      const m = new LifestyleModal(modalContainer, gameState, cloudSync, {
      onClose: () => resumeExploration(),
      // Sala VIP: il Giro al gruppo arriva a chi è in Casa (true se inviato).
      onGroupRound: () => Boolean(lobbyClient?.isConnected?.() && lobbyClient.sendGroupRound()),
      onVacationBooked: () => {
        world.syncUnlocks(gameState);
        player.teleportToBedroom();
        openMorningRoutine();
      },
    });
      m.init();
      return m;
    }
  );

  juveModal = lazyModal(
    () => import('./ui/JuveMatchModal.js').then((mod) => mod.JuveMatchModal),
    (JuveMatchModal) => {
      const m = new JuveMatchModal(modalContainer, gameState, {
      onClose: () => resumeExploration(),
    });
      m.init();
      return m;
    }
  );

  maffucciModal = lazyModal(
    () => import('./ui/MaffucciModal.js').then((mod) => mod.MaffucciModal),
    (MaffucciModal) => {
      const m = new MaffucciModal(modalContainer, gameState, {
      onAwaken: (muts) => runAwakening(muts), // 🌅 Il Risveglio (v6.9.0)
      onClose: () => {
        if (maffucciQueue.length) {
          setTimeout(() => openMaffucci(maffucciQueue.shift()), 60);
          return;
        }
        resumeExploration();
      },
      onTravel: (vehicle) => driveToMaffucci(vehicle),
      onKitchenPreview: () => world.syncUnlocks(gameState),
      onCapoChanged: () => world.syncUnlocks(gameState),
      onOpenScuse: (view) => openScuse(view),
    });
      m.init();
      return m;
    }
  );
  // Capo della Serra · Fase 2 (v5.47.0): Consiglio con il Mazzo delle Scuse.
  scuseModal = lazyModal(
    () => import('./ui/ScuseModal.js').then((mod) => mod.ScuseModal),
    (ScuseModal) => {
      const m = new ScuseModal(modalContainer, gameState, {
      onClose: () => {
        if (maffucciQueue.length) {
          setTimeout(() => openMaffucci(maffucciQueue.shift()), 60);
          return;
        }
        resumeExploration();
      },
      onOpenSerra: () => setTimeout(() => openMaffucci({ type: 'serra' }), 30),
    });
      m.init();
      return m;
    }
  );
  // Capo della Serra: versioni Reali (v5.48.0, dalla v5.51.0 sulle macchine di sempre) e Banco del Re;
  // Dice, Limbo e Keno del Capo (v5.51.0) nei cabinati d'oro della Sala dei Banchetti.
  capoStakeModal = lazyModal(
    () => import('./ui/CapoStakeModal.js').then((mod) => mod.CapoStakeModal),
    (CapoStakeModal) => {
      const m = new CapoStakeModal(modalContainer, gameState, { onClose: () => resumeExploration() });
      m.init();
      return m;
    }
  );
  royalGamesModal = lazyModal(
    () => import('./ui/RoyalGamesModal.js').then((mod) => mod.RoyalGamesModal),
    (RoyalGamesModal) => {
      const m = new RoyalGamesModal(modalContainer, gameState, { onClose: () => resumeExploration() });
      m.init();
      return m;
    }
  );
  // Capo della Serra · Inverno (v5.49.0): Torre di Bancali e Banco del Re da ospite.
  winterGamesModal = lazyModal(
    () => import('./ui/WinterGamesModal.js').then((mod) => mod.WinterGamesModal),
    (WinterGamesModal) => {
      const m = new WinterGamesModal(modalContainer, gameState, {
      onClose: () => resumeExploration(),
      onGuestHand: (text) => lobbyClient?.sendBankHand(gameState.getCourtHost()?.id, text),
    });
      m.init();
      return m;
    }
  );
  installNpcXpToast(gameState);
  /** Il gioco aperto adesso, descritto per l'autoplay (AutoPlay.js), o null. */
  function resolveAutoGame() {
    const BAR = { darts: '🎯 Freccette', foosball: '⚽ Calcio Balilla', briscola: '🃏 Briscola', mines: '🍳 Padella Bomba', plinko: '🥔 Plinko', dice: '🎲 Dadi', race: '🏁 Corsa' };
    const ROYAL = { slot: '👑 Slot del Re', roulette: '👑 Roulette Imperiale', bank: '♠️ Banco del Re' };
    const CAPO = { dice: '🎲 Dice del Re', limbo: '📈 Limbo del Re', keno: '🌱 Keno della Serra' };
    const open = (m) => m?.isOpen && m.root && typeof m.autoKind === 'function';
    let m = null;
    let id = null;
    let label = '';
    let stake = () => Number(m.stake) || 0;
    let option = null;
    if (open(barGamesModal) && BAR[barGamesModal.gameType]) {
      m = barGamesModal;
      id = m.gameType;
      label = BAR[id];
      stake = () => m._validStake();
      if (id === 'mines') option = { label: 'Incassa dopo', values: [1, 2, 3, 5, 8], labels: ['1 padella', '2', '3', '5', '8'], def: AUTO_BOT.minesCashAt };
    } else if (open(casinoGamesModal)) {
      m = casinoGamesModal;
      id = m.gameType === 'blackjack' ? 'blackjack' : 'roulette';
      label = id === 'blackjack' ? '🂡 Blackjack' : '🎡 Roulette';
      stake = () => m._validStake();
    } else if (open(slotModal)) {
      m = slotModal;
      id = 'slot';
      label = '🎰 Slot Friggitora';
      stake = () => m._validStake();
    } else if (open(pokerModal) && !pokerModal._showRecords) {
      m = pokerModal;
      id = 'poker';
      label = '♠️ BeròStars Poker';
      stake = (opt) => m.autoStake(opt);
      if (!m.engine) {
        const tables = m.autoTables();
        if (tables.length > 1) option = { label: 'Tavolo', values: tables.map((_, i) => i), labels: tables.map((t) => t.name.replace('Tavolo ', '')), def: 0 };
      }
    } else if (open(consoleGameModal) && consoleGameModal.consoleId === 'aviator') {
      m = consoleGameModal;
      id = 'aviator';
      label = '✈️ Aviator';
      const t = AVIATOR_RULES.autoTargets.filter((v) => v >= 1.5);
      option = { label: 'Ogni aereo incassa a', values: t, labels: t.map((v) => `${String(v).replace('.', ',')}x`), def: 2 };
    } else if (open(royalGamesModal) && ROYAL[royalGamesModal.view]) {
      m = royalGamesModal;
      id = `royal-${m.view}`;
      label = ROYAL[m.view];
    } else if (open(capoStakeModal) && CAPO[capoStakeModal.view]) {
      m = capoStakeModal;
      id = `capo-${m.view}`;
      label = CAPO[m.view];
    } else if (open(winterGamesModal) && winterGamesModal.view === 'tower') {
      m = winterGamesModal;
      id = 'tower';
      label = '🚜 Torre di Bancali';
      option = { label: 'Incassa al piano', values: [3, 4, 6, 8, 10], labels: ['3°', '4°', '6°', '8°', '10°'], def: AUTO_BOT.towerStopAt };
    }
    if (!m || !id) return null;
    return {
      id,
      label,
      kind: m.autoKind(),
      root: m.root,
      stake,
      option,
      ready: (opt) => m.autoReady(opt),
      play: (opt) => m.autoPlay(opt),
      busy: () => m.autoBusy(),
      step: m.autoStep ? (opt) => m.autoStep(opt) : null,
      wealth: m.autoWealth ? () => m.autoWealth() : null,
      canStart: () => {
        if (gameState.isJuventusMatchActive?.()) return 'C’è la partita della Juve.';
        if (gameState.dayPhase === 'MORNING') return 'Prima finisci la mattina.';
        if (id === 'poker' && m.engine && !(m.engine.getHuman().stack > 0)) return 'Fiches finite: torna alla cassa.';
        return m.canAutoStart?.() || null;
      },
      onStart: () => m.autoStart?.(),
      onStop: () => m.autoStop?.(),
      stepMs: id === 'darts' ? 380 : id === 'poker' ? 650 : id === 'briscola' ? 900 : id === 'tower' ? 700 : id === 'mines' ? 450 : 300,
    };
  }

  // 🤖 Gioco automatico e ⚡ Raffica su tutti i giochi (v5.62.0).
  const autoPlay = new AutoPlay(gameState, resolveAutoGame);
  // 🎉 Vincite a livelli e serie 🔥 (v5.63.0).
  installWinFx(gameState, settingsManager, () => autoPlay.isRunning());
  // v5.59.0: eventi della nuova vita, Juventus del Berò, Simulatore di Guida, Commando Versilia
  storyEventModal = new StoryEventModal(modalContainer, gameState, {
    onOpen: () => {
      input.exitPointerLock();
      input.resetInputs();
      gameState.setMode(GameMode.MODAL);
    },
    onClose: () => resumeExploration(),
  });
  storyEventModal.init();
  const openValerioForcedSleep = (payload) => {
    if (!payload || storyEventModal.isLocked) return;
    if (autoPlay.isRunning()) autoPlay._stop('È arrivato Valerio!');
    input.exitPointerLock();
    input.resetInputs();
    closeAllModals();
    sound.playAlarm?.();
    storyEventModal.openValerioSleep(payload, () => {
      gameState.clearValerioForcedSleep();
      commitSleepToNextDay();
    });
  };
  gameState.on('valerioForcedSleep', openValerioForcedSleep);
  gameState.on('lifeEvent', (ev) => storyEventModal.push(ev));
  setInterval(() => {
    if (!storyEventModal.isLocked && gameState.mode !== GameMode.MENU && !morningModal.isOpen) {
      const pendingValerio = gameState.getPendingValerioSleep?.();
      if (pendingValerio) {
        openValerioForcedSleep(pendingValerio);
        return;
      }
    }
    storyEventModal.flush();
    gameState._maybeRl2Invite?.(); // Capo di prima della v5.59.0: l'invito arriva comunque
    // 📅 Il Calendario si apre da solo la prima volta del giorno (solo mentre giochi, mai sopra un altro popup).
    if (gameState.mode === GameMode.PLAYING && !world.isDriving() && gameState.shouldAutoShowCalendar?.()) {
      gameState.markCalendarAutoShown();
      openDaily('calendar');
    }
  }, 1500);
  juveClubModal = lazyModal(
    () => import('./ui/JuveClubModal.js').then((mod) => mod.JuveClubModal),
    (JuveClubModal) => {
      const m = new JuveClubModal(modalContainer, gameState, { onClose: () => resumeExploration() });
      m.init();
      return m;
    }
  );
  racingModal = lazyModal(
    () => import('./ui/RacingModal.js').then((mod) => mod.RacingModal),
    (RacingModal) => {
      const m = new RacingModal(modalContainer, gameState, cloudSync, { onClose: () => resumeExploration() });
      m.init();
      return m;
    }
  );
  shooterModal = lazyModal(
    () => import('./ui/ShooterModal.js').then((mod) => mod.ShooterModal),
    (ShooterModal) => {
      const m = new ShooterModal(modalContainer, gameState, cloudSync, { onClose: () => resumeExploration() });
      m.init();
      return m;
    }
  );
  const openLifeModal = (modal) => {
    if (blockIfJuveLive()) return;
    input.exitPointerLock();
    input.resetInputs();
    closeAllModals();
    gameState.setMode(GameMode.MODAL);
    modal.open();
  };
  openDrivingSim = () => {
    if (!gameState.hasDrivingSim()) return;
    openLifeModal(racingModal);
  };
  openShooter = () => {
    if (LIFE_GAMES_OPEN) openLifeModal(shooterModal);
  };
  openJuveClub = () => {
    if (!gameState.isJuveClubUnlocked()) return;
    openLifeModal(juveClubModal);
  };
  const openCapoGame = (id) => {
    const ok = id === 'guestBank' ? gameState.isCourtGuest() : gameState.isCapoActive();
    if (!ok || blockIfJuveLive()) return;
    input.exitPointerLock();
    input.resetInputs();
    closeAllModals();
    gameState.setMode(GameMode.MODAL);
    if (id === 'bank') royalGamesModal.open('bank');
    else if (id === 'dice' || id === 'limbo' || id === 'keno') capoStakeModal.open(id);
    else winterGamesModal.open(id);
  };
  // 👑 nell'intestazione di Slot, Roulette, Aviator e Poker: passa tra versione normale e Reale.
  modalContainer.addEventListener('click', (e) => {
    const btn = e.target.closest?.('[data-royal-switch]');
    if (!btn || btn.disabled) return;
    const game = btn.dataset.royalSwitch;
    const royal = btn.dataset.to === 'royal';
    setRoyalPref(game, royal);
    if (game === 'slot') openSlotMachine();
    else if (game === 'roulette') openCasinoGame('roulette');
    else if (game === 'aviator') openConsoleMiniGame('aviator', false, { royal });
    else if (game === 'poker') openPoker({ royal });
  });
  const openScuse = (view = 'council') => {
    if (!gameState.isCapoActive()) return;
    input.exitPointerLock();
    input.resetInputs();
    closeAllModals();
    gameState.setMode(GameMode.MODAL);
    scuseModal.open(view);
  };
  // Capo della Serra (v5.46.0): capitoli, nuovi Dudu e bilanci della settimana in coda come i capitoli del Maffucci.
  const queueCapoPopup = (view) => {
    maffucciQueue.push(view);
    setTimeout(() => {
      if (maffucciQueue.length && !maffucciModal.isOpen && !world.isDriving() && gameState.mode === GameMode.PLAYING) {
        openMaffucci(maffucciQueue.shift());
      }
    }, 0);
  };
  gameState.on('capoChapter', (data) => queueCapoPopup({ type: 'capoChapter', ...data }));
  gameState.on('capoWeek', (data) => queueCapoPopup({ type: 'capoWeek', data }));
  gameState.on('capoHire', (data) => {
    world.syncUnlocks(gameState);
    if (!maffucciModal._hiring) queueCapoPopup({ type: 'capoHire', data });
  });
  // I capitoli completati vanno in coda: compaiono quando chiudi il dialogo o finisci il viaggio.
  gameState.on('maffucciChapter', ({ num, reward, isCapo }) => {
    maffucciQueue.push({ type: 'chapter', num, reward, isCapo });
    setTimeout(() => {
      if (maffucciQueue.length && !maffucciModal.isOpen && !world.isDriving() && gameState.mode === GameMode.PLAYING) {
        openMaffucci(maffucciQueue.shift());
      }
    }, 0);
  });
  // Chiamata del Capo della Serra: appena torni a giocare dopo l'Ascensione V (o la simulazione dev).
  setInterval(() => {
    if (gameState.mode === GameMode.PLAYING && gameState.shouldShowMaffucciCall() && !maffucciModal.isOpen) {
      sound.playWhatsApp?.();
      openMaffucci({ type: 'call' });
    }
  }, 3000);

  daySummaryModal = new DaySummaryModal(modalContainer, gameState, {
    onConfirmSleep: commitSleepToNextDay,
    onAllNighter: () => {
      gameState.startAllNighter();
      resumeExploration();
    },
    onCancel: () => resumeExploration(),
  });
  daySummaryModal.init();

  changelogModal = lazyModal(
    () => import('./ui/ChangelogModal.js').then((mod) => mod.ChangelogModal),
    (ChangelogModal) => {
      const m = new ChangelogModal(modalContainer, {
      onClose: () => {
        hud?.refreshVersionBadge();
        if (modeBeforeChangelog === GameMode.PLAYING) {
          resumeExploration();
        } else {
          gameState.setMode(modeBeforeChangelog);
        }
      },
    });
      m.init();
      return m;
    }
  );

  versiliaModal = lazyModal(
    () => import('./ui/VersiliaModal.js').then((mod) => mod.VersiliaModal),
    (VersiliaModal) => {
      const m = new VersiliaModal(modalContainer, gameState, {
      onClose: () => resumeExploration(),
      onOpenGarage: openGarage,
    });
      m.init();
      return m;
    }
  );

  tvHubModal = lazyModal(
    () => import('./ui/TvHubModal.js').then((mod) => mod.TvHubModal),
    (TvHubModal) => {
      const m = new TvHubModal(modalContainer, gameState, {
      onClose: () => resumeExploration(),
      onOpenPolpo: () => openLifestyle('polpo'),
      onOpenQuiz: () => openTvQuiz(),
    });
      m.init();
      return m;
    }
  );

  tvQuizModal = lazyModal(
    () => import('./ui/TvQuizModal.js').then((mod) => mod.TvQuizModal),
    (TvQuizModal) => {
      const m = new TvQuizModal(modalContainer, gameState, sound, {
      onClose: () => resumeExploration(),
    });
      m.init();
      return m;
    }
  );

  progressionModal = lazyModal(
    () => import('./ui/ProgressionModal.js').then((mod) => mod.ProgressionModal),
    (ProgressionModal) => {
      const m = new ProgressionModal(modalContainer, gameState, {
      onClose: () => resumeExploration(),
      onPrestiged: () => {
        world.syncUnlocks(gameState);
        player.teleportToBedroom();
        openMorningRoutine();
      },
    });
      m.init();
      return m;
    }
  );

  birthdayModal = new BirthdayModal(modalContainer, gameState, {
    onClose: () => resumeExploration(),
  });
  birthdayModal.init();

  slotModal = lazyModal(
    () => import('./ui/SlotModal.js').then((mod) => mod.SlotModal),
    (SlotModal) => {
      const m = new SlotModal(modalContainer, gameState, {
      onClose: () => resumeExploration(),
      onSleep: handleBedInteraction,
      onBalanceHold: (val) => (val == null ? hud.releaseChipsHold() : hud.setChipsHold(val)),
    });
      m.init();
      return m;
    }
  );

  barGamesModal = lazyModal(
    () => import('./ui/BarGamesModal.js').then((mod) => mod.BarGamesModal),
    (BarGamesModal) => {
      const m = new BarGamesModal(modalContainer, gameState, {
      onClose: () => resumeExploration(),
      onSleep: handleBedInteraction,
    });
      m.init();
      return m;
    }
  );

  radioModal = lazyModal(
    () => import('./ui/RadioModal.js').then((mod) => mod.RadioModal),
    (RadioModal) => {
      const m = new RadioModal(modalContainer, gameState, sound, {
      isMobile: isMobileUi,
      onClose: () => resumeExploration(),
      onOpenShop: () => openStation('shop'),
      getKaraoke: () => karaokeSync,
    });
      m.init();
      return m;
    }
  );

  wardrobeModal = lazyModal(
    () => import('./ui/WardrobeModal.js').then((mod) => mod.WardrobeModal),
    (WardrobeModal) => {
      const m = new WardrobeModal(modalContainer, gameState, cloudSync, {
      onClose: () => resumeExploration(),
    });
      m.init();
      return m;
    }
  );

  playerInspectModal = new PlayerInspectModal(modalContainer, gameState, {
    onClose: () => resumeExploration(),
    onWave: (target) => {
      if (!target?.id) return;
      lobbyClient?.sendWave(target.id);
      sound.playWhatsApp();
      gameState.notify(`👋 Hai salutato ${target.username}!`, 'win');
    },
    onToastRound: (target) => {
      if (!target?.id) return;
      const res = gameState.offerBarRoundToFriend(target.username);
      if (!res.ok) {
        gameState.notify(res.message, 'error');
        return;
      }
      lobbyClient?.sendToastRound(target.id, target.username);
      const pos = remotePlayers.getAvatarWorldPosition(target.id);
      if (pos) world.spawnConfetti(pos);
      remotePlayers.triggerEmote(target.id, 'cheer', '🍻 Giro al Bar!');
    },
    onCheer: () => {
      triggerLocalEmote('cheer');
    },
  });
  playerInspectModal.init();

  const handleToggleFullscreen = async () => {
    const res = await displayManager.toggleFullscreen();
    if (!res.ok && res.message) {
      gameState.notify(res.message, 'info');
    }
    engine._handleDelayedResize?.();
    return res;
  };

  const handleSetOrientationMode = async (mode) => {
    settingsManager.setOrientationMode(mode);
    const res = await displayManager.setOrientationMode(mode, { ensureFullscreen: true });
    if (res.message) {
      gameState.notify(res.message, res.ok ? 'win' : 'info');
    }
    engine._handleDelayedResize?.();
    return res;
  };

  const handleToggleOrientation = async () => {
    const next = displayManager.getOrientation() === 'landscape' ? 'portrait' : 'landscape';
    return handleSetOrientationMode(next);
  };

  phoneModal = new PhoneModal(modalContainer, gameState, cloudSync, sound, settingsManager, {
    isMobile: isMobileUi,
    getDisplayState: () => displayManager.getState(),
    onToggleFullscreen: handleToggleFullscreen,
    onSetOrientationMode: handleSetOrientationMode,
    onClose: () => resumeExploration(),
    onOpenChangelog: openChangelog,
    onResetProgress: () => {
      gameState.resetProgress();
      if (cloudSync.isLoggedIn()) {
        cloudSync.pushSaveNow(gameState.exportSaveData());
      }
      world.syncUnlocks(gameState);
      player.teleportToBedroom();
      openMorningRoutine();
    },
    onOpenApp: (app) => {
      if (app === 'juve') {
        openJuveMatch();
        return;
      }
      if (app === 'juveClub') {
        openJuveClub();
        return;
      }
      if (app !== 'auth' && blockIfJuveLive()) {
        resumeExploration();
        return;
      }
      if (app === 'menu') {
        const firstOpen =
          MEAL_SLOTS.find((s) => !gameState.mealProgress[s.id]?.resolved)?.id || 'pranzo';
        openStation(firstOpen);
      } else if (app === 'shop') openStation('shop');
      else if (app === 'wardrobe') openWardrobe('shirt');
      else if (app === 'scratch') openScratch();
      else if (app === 'oggi') openDaily();
      else if (app === 'social')
        openSocial('leaderboard');
      else if (app === 'pc') openStation('pc');
      else if (app === 'poker') openPoker();
      else if (app === 'casino') openCasinoGame('roulette');
      else if (app === 'blackjack') openCasinoGame('blackjack');
      else if (app === 'garage') openGarage();
      else if (app === 'cards') openCards('packs');
      else if (app === 'polpo') openLifestyle('polpo');
      else if (app === 'bills') openLifestyle('bills');
      else if (app === 'versilia') openVersilia(gameState.isJeepAtMechanic() ? 'mechanic' : 'q8');
      else if (app === 'tv') openTvHub('tg');
      else if (app === 'radio') openRadio();
      else if (app === 'career') openProgression(gameState.hasClaimableRecipeMilestone() ? 'recipes' : 'chapters');
      else if (app === 'ip') openVersilia('q8');
      else if (app === 'mechanic') openVersilia('mechanic');
      else if (app === 'vacations') openLifestyle('vacations');
      else if (app === 'vip') openLifestyle('vip');
      else if (app === 'chapters') openProgression('chapters');
      else if (app === 'recipes') openProgression('recipes');
      else if (app === 'npcs') openProgression('npcs');
      else if (app === 'events') openProgression('calendar');
      else if (app === 'auth') openAuth();
      else if (app === 'sleep') handleBedInteraction();
      else if (app === 'dev' && gameState.devMode) openMaffucci({ type: 'dev' });
      else if (app === 'serra' && gameState.isCapoActive()) openMaffucci({ type: 'serra' });
      else if (app === 'empire') openMaffucci({ type: 'empire' }); // 🏛️ Impero del Maffucci (v5.118.0)
      else if (app === 'spa') openMaffucci({ type: 'spa' }); // 📈 Maffucci S.p.A. (v5.128.0)
      else if (app === 'moon') openMaffucci({ type: 'moon' }); // 🌕 Maffucci Lunare (v6.4.0)
      else if (app === 'dream') openMaffucci({ type: 'dream' }); // 🌅 Sogni (v6.9.0)
    },
  });
  phoneModal.init();

  authModal = new AuthModal(modalContainer, cloudSync, gameState, {
    onClose: () => {
      if (modeBeforeAuth === GameMode.PLAYING) {
        resumeExploration();
      } else {
        gameState.setMode(GameMode.MENU);
      }
    },
    onAuthSuccess: () => {
      world.syncUnlocks(gameState);
      if (modeBeforeAuth === GameMode.PLAYING) {
        resumeExploration();
      } else {
        gameState.setMode(GameMode.MENU);
      }
    },
  });
  authModal.init();

  consoleGameModal = lazyModal(
    () => import('./ui/ConsoleGameModal.js').then((mod) => mod.ConsoleGameModal),
    (ConsoleGameModal) => {
      const m = new ConsoleGameModal(modalContainer, gameState, {
      onClose: () => {
        if (returnToMorningAfterMiniGame) {
          returnToMorningAfterMiniGame = false;
          openMorningRoutine();
        } else {
          resumeExploration();
        }
      },
    });
      m.init();
      return m;
    }
  );

  const hud = new HUD(
    hudContainer,
    {
      onStartOrResume: () => {
        if (gameState.dayPhase === DayPhase.MORNING) {
          openMorningRoutine();
        } else {
          resumeExploration();
        }
      },
      onPause: () => {
        if (gameState.mode === GameMode.PLAYING) {
          input.exitPointerLock();
          input.resetInputs();
          gameState.setMode(GameMode.PAUSED);
        }
      },
      onOpenPhone: () => openPhone('home'),
      onToggleFullscreen: handleToggleFullscreen,
      onToggleOrientation: handleToggleOrientation,
      onTriggerEmote: (emoteId) => triggerLocalEmote(emoteId),
      onOpenChat: () => openChat(),
      onSleep: handleBedInteraction,
      onOpenAuth: openAuth,
      onWatchJuve: openJuveMatch,
      onOpenChangelog: openChangelog,
      onRequestPointerLock: () => {
        if (gameState.mode === GameMode.PLAYING && !input.isTouchDevice) {
          input.requestPointerLock();
        }
      },
      onGuideClick: () => {
        input.exitPointerLock();
        input.resetInputs();
        closeAllModals();
        gameState.setMode(GameMode.MODAL);
        guideModal?.open('step');
      },
      onTodoAction: (action, mealId) => {
        if (action === 'juve') {
          gameState.notify('📺 Segui il waypoint e premi [E] davanti alla TV in Camera del Berò!', 'info');
        } else if (action === 'birthday') openBirthdayModal();
        else if (action === 'capo') openMaffucci({ type: 'serra' });
        else if (action === 'empire') openMaffucci({ type: 'empire' });
        else if (action === 'spa') openMaffucci({ type: 'spa' }); // 📈 Maffucci S.p.A. (v5.128.0)
        else if (action === 'moon') openMaffucci({ type: 'moon' }); // 🌕 Maffucci Lunare (v6.4.0)
        else if (action === 'friend') {
          const visit = gameState.getFriendVisit?.();
          const where = gameState._friendWhere || 'Cucina';
          gameState.notify(visit ? `🍻 ${visit.friend.name} ti aspetta in ${where}: vai a parlarci!` : `🍻 Il tuo amico ti aspetta in ${where}.`, 'info');
        }
        else if (action === 'friendTrade') {
          const t = gameState.getFriendTrade?.();
          openProgression('npcs', t ? `friend_${t.id}` : null);
        }
        else if (action === 'kitchen-fault') openKitchenFault();
        else if (action === 'tommaso-sofa') {
          if (!blockIfJuveLive() && gameState.isTommasoOnSofa?.()) {
            input.exitPointerLock();
            input.resetInputs();
            closeAllModals();
            gameState.setMode(GameMode.MODAL);
            storyEventModal?.openTommasoSofa();
          }
        }
        else if (action === 'rlcs') openStation('pc');
        else if (action === 'juveClub') openJuveClub();
        else if (action === 'capo-council') openScuse('council');
        else if (action === 'capo-window') openMaffucci({ type: 'travel' });
        else if (action === 'maffucci') {
          const st = gameState.getMaffucciStatus();
          const req = st?.reqs.find((r) => !r.done);
          if (!gameState.atMaffucci && req?.key === 'arrived') openMaffucci({ type: 'travel' });
          else if (req) gameState.notify(`👉 ${req.hint}`, 'info');
        } else if (action === 'surprise-dark') gameState.notify('🕯️ Le luci sono tutte spente… ma in Cucina brilla qualcosa. Vai a vedere!', 'info');
        else if (action === 'claim-all') gameState.claimAllRewards();
        else if (action === 'progression') openProgression('chapters');
        else if (action === 'recipes') openProgression('recipes');
        else if (action === 'tv-quiz') openTvQuiz();
        else if (action === 'tv-tg') openTvHub('tg');
        else if (action === 'tv-schedina') openTvHub('schedina');
        else if (action === 'versilia-vip') openVersilia('vip');
        else if (action === 'versilia-mech') openVersilia('mechanic');
        else if (action === 'scratch') openScratch();
        else if (action === 'crazy-wheel') openCrazyWheel();
        else if (action === 'daily') openDaily('calendar');
        else if (action === 'challenges') openSocial('challenges');
        else if (action === 'bills') openLifestyle('bills');
        else if (action === 'meal') openStation(mealId || 'pranzo');
        else if (action === 'pc') openStation('pc');
        else if (action === 'sleep') handleBedInteraction();
      },
    },
    { isTouchDevice: input.isTouchDevice }
  );
  hud.init(gameState);
  hud.setRadarEnabled(settingsManager.settings.showRadar);
  hud.setMobileCompactHud(settingsManager.settings.mobileCompactHud);
  hud.setMode(gameState.mode);
  hud.setDisplayState(displayManager.getState());
  displayManager.onChange((st) => {
    hud.setDisplayState(st);
    if (phoneModal?.isOpen && phoneModal.view === 'settings') {
      phoneModal.render();
    }
  });
  hud.setCloudStatus({ status: cloudSync.status, session: cloudSync.session });

  let lastCloudUsername = cloudSync.getUsername() || '';
  // Flag dev dal server (v5.35.0): sblocca i contenuti in sviluppo.
  if (cloudSync.isLoggedIn()) cloudSync.refreshFlags();
  cloudSync.onStatusChange((payload) => {
    gameState.setDevMode(cloudSync.isDev());
    hud.setCloudStatus(payload);
    const nextUser = payload?.session?.username || '';
    if (nextUser !== lastCloudUsername) {
      lastCloudUsername = nextUser;
      lobbyClient?.reconnectForAuth();
    }
  });

  // Shared Hub Multiplayer (Fase 1): stanza condivisa in tempo reale via Durable Object WebSocket
  lobbyClient = new LobbyClient(cloudSync);
  karaokeSync = new KaraokeSync(lobbyClient, sound, {
    notify: (text, kind) => gameState.notify(text, kind),
    canUse: () => Boolean(gameState.hasRadio),
  });
  // Corte aperta (v5.49.0): il primo Re online con la Corte aperta fa entrare gli altri come ospiti.
  const refreshCourtHost = () => {
    let host = null;
    for (const p of lobbyClient.remotePlayers.values()) {
      if (p.isCapo && p.court) {
        host = { id: p.id, name: p.username };
        break;
      }
    }
    const prev = gameState.getCourtHost();
    if (!host && prev?.id === 'dev-re') return; // Corte simulata dal pannello 🧪 Dev
    gameState.setCourtHost(host);
    if (host && host.id !== prev?.id && gameState.isCourtGuest() && gameState.mode === GameMode.PLAYING) {
      gameState.notify(`👑 ${host.name} ha aperto la Corte: entra come ospite dal portone d’oro in fondo alla Cucina!`, 'win');
    }
  };
  lobbyClient.on('courtVisit', ({ fromName }) => {
    const r = gameState.receiveCourtVisit(fromName);
    if (r?.medal) gameState.notify(`🎩 ${fromName} è venuto a trovarti a Corte: +1 🎖️ Medaglia!`, 'win');
    else if (r?.capped) gameState.notify(`🎩 ${fromName} è venuto a trovarti a Corte.`, 'info');
  });
  lobbyClient.on('bankHand', ({ fromName, text }) => {
    const r = gameState.receiveCourtBankHand(fromName);
    if (r?.fee) gameState.notify(`🎩 ${fromName} ha giocato al tuo Banco del Re (${text}): +${formatNum(r.fee)} € di commissione del Consiglio.`, 'win');
    else if (r?.capped) gameState.notify(`🎩 ${fromName} ha giocato al tuo Banco del Re (${text}). Per oggi le commissioni sono finite.`, 'info');
  });
  lobbyClient.on('playersChange', ({ players, count }) => {
    remotePlayers.syncPlayerList(players);
    hud.setOnlineCount(count, settingsManager.settings.multiplayerMode !== 'off');
    refreshCourtHost();
  });
  lobbyClient.on('playerUpdate', (p) => {
    remotePlayers.upsertPlayer(p);
    refreshCourtHost();
  });
  lobbyClient.on('playerJoin', (p) => {
    remotePlayers.upsertPlayer(p);
    if (settingsManager.settings.multiplayerMode !== 'off' && gameState.mode === GameMode.PLAYING) {
      gameState.notify(`👥 ${p.username} è entrato in Casinò Berò!`, 'info');
    }
  });
  lobbyClient.on('playerLeave', ({ id }) => {
    remotePlayers.removePlayer(id);
  });
  lobbyClient.on('connectionChange', ({ count }) => {
    hud.setOnlineCount(count, settingsManager.settings.multiplayerMode !== 'off');
    refreshChatAvailability();
  });

  // Chat della stanza hub (v5.15.0): Invio per scrivere, il server rimanda a tutti i presenti.
  chatPanel = new ChatPanel(document.body, {
    onSend: (text) => Boolean(lobbyClient?.sendChat(text)),
    onOpenChange: (open) => {
      if (open) {
        input.resetInputs();
        if (!input.isTouchDevice) input.exitPointerLock();
      } else if (gameState.mode === GameMode.PLAYING && !input.isTouchDevice) {
        input.requestPointerLock();
      }
    },
  });
  chatPanel.init();
  chatPanel.setVisible(gameState.mode === GameMode.PLAYING);
  lobbyClient.on('chatHistory', (list) => chatPanel.setHistory(list));
  lobbyClient.on('chat', (msg) => {
    chatPanel.addMessage(msg);
    if (!msg.isMine) remotePlayers.showChatBubble(msg.fromId, msg.text);
  });
  lobbyClient.on('chatError', ({ reason }) => {
    if (reason === 'slow') chatPanel.addSystem('⏳ Piano piano: aspetta un attimo prima di scrivere ancora.');
  });
  const openChat = () => {
    if (settingsManager.settings.multiplayerMode === 'off') {
      gameState.notify('🔒 Attiva la Stanza Condivisa nel Telefono per usare la chat!', 'info');
      return;
    }
    if (!lobbyClient?.isConnected()) {
      gameState.notify('📡 Chat non ancora connessa: riprova tra qualche secondo.', 'info');
      return;
    }
    chatPanel.open();
  };
  const triggerLocalEmote = (emoteId) => {
    const em = getEmoteById(emoteId);
    if (!em) return;
    if (!gameState.isEmoteUnlocked(em.id)) {
      gameState.notify(`🔒 ${em.icon} ${em.name}: si sblocca col 📅 Calendario.`, 'info');
      return;
    }
    const online = settingsManager.settings.multiplayerMode !== 'off' && lobbyClient?.isConnected();
    if (online) lobbyClient.sendEmote(em.id);
    gameState.trackStory('emote');
    if (em.id === 'cheer' || em.id === 'dance') sound.playWin();
    else if (em.id === 'monty') sound.playLoss();
    else sound.playWhatsApp();
    // v5.45.0: ti vedi in terza persona mentre fai l'emote, e col mouse giri intorno.
    if (!world.isDriving() && !gameState.atMaffucci) {
      const secs = remotePlayers.playSelfEmote(
        {
          x: player.position.x,
          y: player.position.y,
          z: player.position.z,
          yaw: player.yaw,
          username: cloudSync.getUsername() || 'Berò',
          prestige: gameState.prestigeStars || 0,
          ascension: gameState.ascensionLevel || 0,
          vipTitle: gameState.getActiveVipTitleLabel?.() || '',
          dayNumber: gameState.dayNumber || 1,
          activity: '',
          avatar: gameState.getPublicAvatarPayload?.(),
          hover: gameState.isHoverboardOn(),
        },
        em.id
      );
      if (secs > 0) player.startThirdPerson(secs);
    }
    if (online) gameState.notify(`${em.icon} Emote inviata: ${em.bubble}`, 'info');
  };

  lobbyClient.on('wave', ({ fromId, fromName, isForMe }) => {
    remotePlayers.triggerWave(fromId);
    if (isForMe && settingsManager.settings.multiplayerMode !== 'off') {
      sound.playWhatsApp();
      gameState.notify(`👋 ${fromName} ti sta salutando!`, 'win');
    }
  });
  lobbyClient.on('emote', ({ fromId, fromName, emoteId }) => {
    const em = getEmoteById(emoteId);
    remotePlayers.triggerEmote(fromId, emoteId, em?.bubble || '');
    if (settingsManager.settings.multiplayerMode !== 'off' && em) {
      gameState.notify(`${em.icon} ${fromName}: ${em.bubble}`, 'info');
    }
  });
  lobbyClient.on('celebrate', ({ fromId, fromName, label }) => {
    const pos = remotePlayers.triggerEmote(fromId, 'cheer', label || '🎉 Grande Vincita!');
    if (pos) world.spawnConfetti(pos);
    if (settingsManager.settings.multiplayerMode !== 'off') {
      sound.playFromOthers(() => sound.playWin());
      gameState.notify(`🎉 ${fromName} · ${label || 'Ha appena fatto un colpaccio!'}`, 'win');
    }
  });
  lobbyClient.on('groupRound', ({ fromName }) => {
    gameState.receiveGroupRound(fromName);
  });

  lobbyClient.on('toastRound', ({ fromId, fromName, targetId, targetName, isForMe }) => {
    const senderPos = remotePlayers.triggerEmote(fromId, 'cheer', '🍻 Giro al Bar!');
    if (senderPos) world.spawnConfetti(senderPos);
    if (targetId && targetId !== lobbyClient.selfId) {
      const targetPos = remotePlayers.triggerEmote(targetId, 'cheer', '🍻 Grazie!');
      if (targetPos) world.spawnConfetti(targetPos);
    }
    if (isForMe) {
      engine.camera.getWorldDirection(confettiForward);
      const burstPos = engine.camera.position.clone().addScaledVector(confettiForward, 2.0);
      burstPos.y = Math.max(1.5, burstPos.y);
      world.spawnConfetti(burstPos);
      sound.playJackpot();
      gameState.notify(`🍻 ${fromName} ti ha appena offerto un giro al bar!`, 'win');
    } else if (settingsManager.settings.multiplayerMode !== 'off') {
      gameState.notify(`🍻 ${fromName} ha offerto un giro al bar a ${targetName}!`, 'info');
    }
  });
  lobbyClient.setEnabled(settingsManager.settings.multiplayerMode !== 'off');
  if (settingsManager.settings.multiplayerMode !== 'off') {
    lobbyClient.connect();
  }

  const getLocalActivityLabel = () => {
    if (gameState.mode === GameMode.PAUSED) return '⏸️ In Pausa';
    if (gameState.mode === GameMode.MENU) return '🏠 Menu Iniziale';
    // v5.60.0: le novità della vita del Capo
    if (racingModal?.isOpen) return racingModal.view === 'race' ? '🏎️ In gara al Simulatore' : '🏎️ Al Simulatore di Guida';
    if (shooterModal?.isOpen) return shooterModal.view === 'game' ? '🎯 In missione a Commando' : '🎯 A Commando Versilia';
    if (juveClubModal?.isOpen) return '⚫⚪ Dirige la Juventus';
    if (storyEventModal?.isOpen) return '🍻 Con gli amici';
    if (bettingModal.isOpen) return '🍝 Scommette sul Menù';
    if (shopModal.isOpen) return '🛋️ Al Negozio';
    if (pcModal.isOpen) return '💻 Al PC Gaming';
    if (pokerModal.isOpen) return '♠️ Al Poker';
    if (casinoGamesModal.isOpen) return '🎡 Al Casinò';
    if (slotModal.isOpen) return '🎰 Alla Slot';
    if (barGamesModal.isOpen) return '🕹️ In Sala Giochi';
    if (consoleGameModal.isOpen) return consoleGameModal.consoleId === 'aviator' ? '✈️ Ad Aviator' : '🎮 Alla Console';
    if (juveModal.isOpen) return '⚽ Guarda la Juve';
    if (tvHubModal.isOpen) return '📺 Alla TV';
    if (tvQuizModal?.isOpen) return '🎤 Al Quiz in TV';
    if (garageModal.isOpen) return '🚙 Nel Garage';
    if (versiliaModal.isOpen) return '⛽ In Versilia';
    if (phoneModal.isOpen) return '📱 Al Telefono';
    if (morningModal.isOpen || workModal.isOpen) return '☀️ Routine Mattina';
    if (daySummaryModal.isOpen) return '🌙 Va a Dormire';
    if (progressionModal.isOpen) return '🏆 Carriera & Trofei';
    if (lifestyleModal.isOpen) return '🐙 PolpoCoin & Spese';
    if (karaokeSync?.activityLabel()) return karaokeSync.activityLabel();
    if (radioModal.isOpen) return '📻 Alla Radio';
    if (wardrobeModal.isOpen) return '👔 All’Armadio';
    if (socialModal.isOpen) return '🏅 Classifica';
    if (crazyWheelModal.isOpen) return '🎡 Al Crazy Time';
    return '';
  };

  // Carica piatti custom dagli amici salvati su D1 + top classifica per il Tabellone 3D in Sala Giochi
  bindRecordsCloudSync(cloudSync);
  cloudSync.fetchLeaderboard('money').catch(() => {});
  cloudSync.fetchCustomDishes().then((res) => {
    if (res.ok && res.dishes.length > 0) {
      registerCustomDishes(res.dishes);
      gameState.refreshDayMenu();
    }
  });

  if (cloudSync.isLoggedIn()) {
    cloudSync.fetchCloudSave().then((res) => {
      if (res.ok && res.save) {
        gameState.importCloudSave(res.save);
        world.syncUnlocks(gameState);
      }
    });
  }

  gameState.on('saveDirty', (savePayload) => {
    cloudSync.scheduleSave(savePayload);
  });

  gameState.on('gameRecord', ({ gameId, score, detail }) => {
    if (cloudSync.isLoggedIn()) {
      cloudSync.submitGameRecord(gameId, score, detail);
    }
  });

  gameState.on('achievementUnlocked', (meta) => {
    sound.playAchievementUnlock();
    hud.showSteamAchievement(meta);
    gamepad?.rumble(180, 0.45, 0.35);
    lobbyClient?.sendCelebrate('achievement', `${meta.icon || '🏆'} ${meta.name}`);
  });

  // v5.69.0: "Ascolta Amore e Ottani" dal letto fa partire la canzone.
  gameState.on('sound', (name) => {
    if (name === 'win') {
      sound.playWin();
      gamepad?.rumble(120, 0.35, 0.2);
    } else if (name === 'jackpot') {
      sound.playJackpot();
      gamepad?.rumble(280, 0.7, 0.65);
    } else if (name === 'loss') {
      sound.playLoss();
      gamepad?.rumble(140, 0.15, 0.45);
    } else if (name === 'whatsapp') sound.playWhatsApp();
    else if (name === 'inps') sound.playInpsVoice();
    else if (name === 'sizzle') sound.playSizzle();
    else if (name === 'alarm') {
      sound.playAlarm();
      gamepad?.rumble(180, 0.4, 0.5);
    } else if (name === 'alert') {
      sound.playAlert();
      gamepad?.rumble(240, 0.6, 0.75);
    } else if (name === 'missionPassed') {
      sound.playMissionPassed();
      gamepad?.rumble(180, 0.45, 0.35);
    } else if (name === 'honk') sound.playHonk();
    else if (name === 'whistle') sound.playWhistle();
    else if (name === 'champions') {
      sound.playChampionsAnthem();
      gamepad?.rumble(360, 0.65, 0.6);
    } else if (name === 'rankUp') {
      sound.playRankUp();
      gamepad?.rumble(160, 0.4, 0.3);
    } else if (name === 'rankDown') {
      sound.playRankDown();
      gamepad?.rumble(140, 0.2, 0.4);
    } else if (name === 'rouletteTick') sound.playRouletteTick();
    else if (name === 'gunshot' || name === 'gunshotHeavy') sound.playGunshot(name === 'gunshotHeavy');
    else if (name === 'hitmarker') sound.playHitMarker();
    else if (name === 'hurt') {
      sound.playHurt();
      gamepad?.rumble(120, 0.4, 0.4);
    } else if (name === 'tierBig' || name === 'tierHuge' || name === 'tierLegend') {
      // Vincite a livelli (v5.63.0)
      const tier = name === 'tierBig' ? 'big' : name === 'tierHuge' ? 'huge' : 'legend';
      sound.playWinTier(tier);
      if (tier === 'big') gamepad?.rumble(160, 0.4, 0.3);
      else if (tier === 'huge') gamepad?.rumble(420, 0.8, 0.7);
      else gamepad?.rumble(900, 1, 0.9);
    } else if (name.startsWith?.('streak')) sound.playStreakUp(Number(name.slice(6)) || 1);
    else if (name === 'reload') sound.playReload();
    else if (name === 'pickup') sound.playPickup();
    else sound.playClick();
  });

  const confettiForward = new THREE.Vector3();
  const waypointForward = new THREE.Vector3();
  const bedWaypointTarget = new THREE.Vector3(-1.95, 0, 10.6);
  const guideWaypoint = () => {
    const step = gameState.getGuideStep?.();
    if (!step?.target || gameState.mode !== GameMode.PLAYING || gameState.atMaffucci || world.isDriving?.()) return null;
    let raw = null;
    if (step.target === 'kitchen') raw = { x: -5.0, z: -6.4, label: '👩‍🍳 FRIGGITORA' };
    else if (step.target === 'meal') {
      const id = gameState.getGuideMealId?.();
      const p = id ? world.getMealStationPosition?.(id) : null;
      if (p) raw = { x: p.x, z: p.z, label: `🍝 ${id.toUpperCase()}` };
    } else if (step.target === 'slot') {
      raw = { x: -23.3, z: -4.0, label: '🎰 SLOT' };
    } else if (step.target === 'shop') {
      raw = { x: 10.65, z: 3.0, label: '🛋️ NEGOZIO (o 📱)' };
    } else if (step.target === 'bed') {
      const allMealsDone = !gameState.getGuideMealId?.();
      if (!allMealsDone && (gameState.currentMinutes || 0) < (step.targetFromMinutes || 0) && !gameState.isSleepyTime?.()) {
        return null;
      }
      raw = { x: bedWaypointTarget.x, z: bedWaypointTarget.z, label: '🛏️ LETTO' };
    }
    if (!raw) return null;
    // Se il target è nell'altra stanza rispetto alla Camera, guida attraverso la porta (0, 6.5) per non puntare contro il muro.
    const inBedroom = player.position.z > 6.75;
    const targetInBedroom = raw.z > 6.75;
    if (inBedroom !== targetInBedroom && Math.abs(player.position.x) > 1.35) {
      return { x: 0, z: inBedroom ? 6.2 : 6.9, label: raw.label };
    }
    return raw;
  };
  const tvWaypointTarget = new THREE.Vector3(-3.55, 0, 8.15);
  const deskWaypointTarget = new THREE.Vector3(ALIBI_DESK.x, 0, ALIBI_DESK.z);
  let lastCelebrateBroadcast = 0;
  gameState.on('confetti', () => {
    engine.camera.getWorldDirection(confettiForward);
    const burstPos = engine.camera.position
      .clone()
      .addScaledVector(confettiForward, 2.2);
    burstPos.y = Math.max(1.5, burstPos.y);
    world.spawnConfetti(burstPos);
  });
  // v5.45.0: agli altri arriva il gioco, il moltiplicatore e quanto hai vinto.
  gameState.on('bigWin', ({ label }) => {
    const now = performance.now();
    if (now - lastCelebrateBroadcast > 4000) {
      lastCelebrateBroadcast = now;
      lobbyClient?.sendCelebrate('jackpot', label);
    }
  });

  gameState.on('inpsChange', ({ active, timeLeft, director }) => {
    hud.setInpsAlert(active, timeLeft, director);
  });

  gameState.on('capoInspectorChange', ({ active, timeLeft }) => {
    hud.setCapoInspectorAlert(active, timeLeft);
  });

  gameState.on('dadChange', ({ active, timeLeft }) => {
    hud.setDadAlert(active, timeLeft);
  });

  gameState.on('birthdayTrigger', () => {
    if (gameState.mode === GameMode.PLAYING && !gameState.isJuventusMatchActive()) {
      openBirthdayModal();
    }
  });

  gameState.on('modeChange', ({ mode }) => {
    hud.setMode(mode);
    chatPanel?.setVisible(mode === GameMode.PLAYING);
    if (touchControls) {
      touchControls.setVisible(mode === GameMode.PLAYING);
    }
    if (mode !== GameMode.PLAYING) {
      input.resetInputs();
    }
  });

  gameState.on('chipsChange', ({ chips }) => {
    hud.setChips(chips);
    if (touchControls) {
      touchControls.setRefillVisible(chips < 20);
    }
  });

  gameState.on('diegoRadio', () => {
    if (sound.muted) return;
    if (sound.radioUnlocked) sound.nextRadioTrack();
    else sound.selectRadioStation('retro30', { force: true });
  });

  const syncAlexBugVisual = () => {
    document.body.classList.toggle('alex-bug', Boolean(gameState.todayFlags?.friendFx?.alexBug));
  };
  syncAlexBugVisual();

  gameState.on('stateChange', () => {
    syncAlexBugVisual();
    hud.syncState(gameState);
    gameState.checkFriendArrival?.();
    world.syncLifeUnlocks?.(gameState);
    if (bettingModal.isOpen) bettingModal.render();
    if (shopModal.isOpen) shopModal.render();
    if (pcModal.isOpen) pcModal.render();
    if (morningModal.isOpen) morningModal.render();
    if (garageModal.isOpen) garageModal.render();
    if (cardsModal.isOpen) cardsModal.render();
    if (lifestyleModal.isOpen) lifestyleModal.render();
    if (juveModal.isOpen) juveModal.render();
    world.syncCapo?.(gameState);
  });

  gameState.on('unlocksChanged', () => {
    world.syncUnlocks(gameState);
    sound.setRadioUnlocked(Boolean(gameState.hasRadio));
    sound.setBlockedRadioTracks(gameState.radioBlockedTracks);
    sound.setExtendedRadioTracks(gameState.radioExtendedTracks);
  });

  gameState.on('notification', ({ message, tone }) => {
    hud.showNotification(message, tone);
  });

  input.on('pointerLockChange', (locked) => {
    if (input.isTouchDevice) return;
    if (locked) {
      hud.setPointerLockHint(false);
      if (gameState.mode !== GameMode.MODAL) {
        gameState.setMode(GameMode.PLAYING);
      }
    } else {
      hud.setPointerLockHint(false);
      // Scrivendo in chat il puntatore si libera, ma il gioco non va in pausa.
      if (gameState.mode === GameMode.PLAYING && !chatPanel?.isOpen) {
        gameState.setMode(GameMode.PAUSED);
      }
    }
  });

  input.on('pointerLockError', () => {
    if (input.isTouchDevice) return;
    if (gameState.mode === GameMode.PLAYING && !input.isPointerLocked) {
      hud.setPointerLockHint(true);
    }
  });

  input.on('canvasClickUnlocked', () => {
    if (input.isTouchDevice) return;
    if (gameState.mode === GameMode.PLAYING && !input.isPointerLocked) {
      input.requestPointerLock();
    }
  });

  input.on('interact', () => {
    if (gameState.mode === GameMode.PLAYING) {
      if (gameState.isJuventusMatchActive()) {
        const distToTv = Math.hypot(
          player.position.x - tvWaypointTarget.x,
          player.position.z - tvWaypointTarget.z
        );
        if (distToTv < 2.2) {
          openJuveMatch();
          return;
        }
      }
      player.triggerInteract(gameState);
    }
  });

  input.on('reloadChips', () => {
    if (gameState.mode === GameMode.PLAYING) {
      if (blockIfJuveLive()) return;
      gameState.refillEmergencyChips();
    }
  });

  input.on('toggleFps', () => {
    hud.toggleFps();
  });

  const closeActiveModal = () => {
    if (gameState.mode !== GameMode.MODAL) return;
    if (morningModal.isOpen || workModal.isOpen || birthdayModal.isOpen || storyEventModal.isLocked) return;
    if (consoleGameModal.isOpen) consoleGameModal.close();
    else if (authModal.isOpen) authModal.close();
    else if (socialModal.isOpen) socialModal.close();
    else if (casinoGamesModal.isOpen) casinoGamesModal.close();
    else if (garageModal.isOpen) garageModal.close();
    else if (scratchModal.isOpen) scratchModal.close();
    else if (crazyWheelModal.isOpen) crazyWheelModal.close();
    else if (pokerModal.isOpen) pokerModal.close();
    else if (cardsModal.isOpen) cardsModal.close();
    else if (lifestyleModal.isOpen) lifestyleModal.close();
    else if (juveModal.isOpen) juveModal.close();
    else if (daySummaryModal.isOpen) daySummaryModal.close();
    else if (changelogModal.isOpen) changelogModal.close();
    else if (versiliaModal.isOpen) versiliaModal.close();
    else if (tvHubModal.isOpen) tvHubModal.close();
    else if (tvQuizModal?.isOpen) tvQuizModal.close();
    else if (progressionModal.isOpen) progressionModal.close();
    else if (slotModal.isOpen) slotModal.close();
    else if (barGamesModal.isOpen) barGamesModal.close();
    else if (radioModal.isOpen) radioModal.close();
    else if (wardrobeModal.isOpen) wardrobeModal.close();
    else if (playerInspectModal.isOpen) playerInspectModal.close();
    else if (phoneModal.isOpen) phoneModal.close();
    else if (bettingModal.isOpen) bettingModal.close();
    else if (shopModal.isOpen) shopModal.close();
    else if (pcModal.isOpen) pcModal.close();
    else resumeExploration();
  };

  gamepad = new GamepadController(input, {
    onConnectionChange: (connected, name) => {
      hud.setGamepadConnected(connected);
      if (connected) {
        const shortName = String(name || 'Controller').split('(')[0].trim().slice(0, 28) || 'Controller';
        gameState.notify(
          `🎮 Controller collegato (${shortName})! Stick: Muovi/Guarda · A/✕ Salta · X/▢ Interagisci · Y/△ Telefono`,
          'win'
        );
        gamepad?.rumble(120, 0.35, 0.25);
      } else {
        gameState.notify('🎮 Controller scollegato.', 'info');
      }
    },
    onAction: (action) => {
      if (action === 'back') {
        if (gameState.mode === GameMode.MODAL) {
          closeActiveModal();
        } else if (gameState.mode === GameMode.PAUSED) {
          resumeExploration();
        }
        return;
      }
      if (action === 'startOrResume') {
        if (gameState.dayPhase === DayPhase.MORNING) openMorningRoutine();
        else resumeExploration();
        return;
      }
      if (gameState.mode !== GameMode.PLAYING) return;
      if (action === 'pause') {
        input.exitPointerLock();
        input.resetInputs();
        gameState.setMode(GameMode.PAUSED);
      } else if (action === 'phone') {
        openPhone('home');
      } else if (action === 'career') {
        openProgression('chapters');
      } else if (action === 'menu') {
        const firstOpen =
          MEAL_SLOTS.find((s) => !gameState.mealProgress[s.id]?.resolved)?.id || 'pranzo';
        openStation(firstOpen);
      } else if (action === 'shop') {
        openStation('shop');
      } else if (action === 'pc') {
        openStation('pc');
      } else if (action === 'versilia') {
        openVersilia(gameState.isJeepAtMechanic() ? 'mechanic' : 'q8');
      }
    },
  });
  gamepad.init();
  gamepad.setSensitivity(settingsManager.settings.touchSensitivity);

  const onGlobalKeyDown = (event) => {
    if (event.repeat) return;
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(event.target?.tagName || '') || event.target?.isContentEditable;
    if (event.code === 'Escape' && gameState.mode === GameMode.MODAL) {
      closeActiveModal();
      return;
    }
    // Tab e P aprono il telefono (v5.41.0); con il telefono già aperto lo richiudono.
    const phoneKey = event.code === 'Tab' || event.code === 'KeyP';
    if (phoneKey && !typing && gameState.mode === GameMode.MODAL && phoneModal.isOpen) {
      event.preventDefault();
      closeActiveModal();
      return;
    }
    if (event.code === 'Tab' && !typing && (gameState.mode === GameMode.PLAYING || gameState.mode === GameMode.PAUSED)) {
      event.preventDefault();
    }
    if (gameState.mode === GameMode.PLAYING) {
      if (chatPanel?.isOpen) return;
      if (event.code === 'Escape') {
        // Esc mette in pausa anche quando il mouse non è agganciato al gioco.
        input.exitPointerLock();
        input.resetInputs();
        gameState.setMode(GameMode.PAUSED);
      } else if (phoneKey) openPhone('home');
      else if (event.code === 'KeyM') {
        const firstOpen =
          MEAL_SLOTS.find((s) => !gameState.mealProgress[s.id]?.resolved)?.id || 'pranzo';
        openStation(firstOpen);
      } else if (event.code === 'KeyB') openStation('shop');
      else if (event.code === 'KeyL')
        openSocial('leaderboard');
      else if (event.code === 'KeyG') openScratch();
      else if (event.code === 'KeyU') openLifestyle('bills');
      else if (event.code === 'KeyK') openStation('pc');
      else if (event.code === 'KeyC') openProgression('chapters');
      else if (event.code === 'KeyI') openProgression('recipes');
      else if (event.code === 'KeyO') openDaily('calendar');
      else if (event.code === 'KeyY') openCrazyWheel();
      else if (event.code === 'KeyN') {
        const t = gameState.getFriendTrade?.();
        if (gameState.isKitchenBroken?.()) openKitchenFault();
        else if (t) openProgression('npcs', `friend_${t.id}`);
        else if (gameState.isTommasoOnSofa?.()) {
          if (!blockIfJuveLive()) {
            input.exitPointerLock();
            input.resetInputs();
            closeAllModals();
            gameState.setMode(GameMode.MODAL);
            storyEventModal?.openTommasoSofa();
          }
        } else openProgression('npcs');
      }
      else if (event.code === 'KeyJ' && gameState.isJuveClubUnlocked?.()) openJuveClub();
      else if (event.code === 'KeyQ' && (gameState.countClaimableRewards?.() || 0) >= 2) gameState.claimAllRewards();
      else if (event.code === 'KeyZ') handleBedInteraction();
      else if (event.code === 'KeyX') {
        if (gameState.isFriendBirthdayActive?.()) openBirthdayModal();
        else {
          const capo = gameState.getCapoStatus?.();
          const maff = gameState.getMaffucciStatus?.();
          if (capo?.windowNow) openMaffucci({ type: 'travel' });
          else if (capo?.councilPending) openScuse('council');
          else if (capo) openMaffucci({ type: 'serra' });
          else if (maff && !maff.done && !gameState.atMaffucci && maff.reqs.find((r) => !r.done)?.key === 'arrived') {
            openMaffucci({ type: 'travel' });
          }
        }
      }
      else if (event.code === 'KeyV') {
        if (gameState.canPlayPolpoInvitational?.() && gameState.isVipLoungeUnlocked?.() && !gameState.isOnMedicalLeave?.()) {
          openVersilia('vip');
        } else {
          openVersilia(gameState.isJeepAtMechanic() ? 'mechanic' : 'q8');
        }
      }
      else if (event.code === 'KeyT') {
        if (gameState.getTvQuizStatus?.()?.onAir) openTvQuiz();
        else openTvHub(gameState.getWeekendSchedinaData?.()?.canResolveNow ? 'schedina' : 'tg');
      }
      else if (event.code === 'Digit1') triggerLocalEmote('wave');
      else if (event.code === 'Digit2') triggerLocalEmote('cheer');
      else if (event.code === 'Digit3') triggerLocalEmote('monty');
      else if (event.code === 'Digit4') triggerLocalEmote('giaguaro');
      else if (event.code === 'Digit5') triggerLocalEmote('dance');
      else if (event.code === 'Digit6') triggerLocalEmote('cheers');
      else if (event.code === 'Digit7') triggerLocalEmote('polpo');
      else if (event.code === 'Digit8') triggerLocalEmote('money');
      else if (event.code === 'KeyH' && gameState.hasHoverboard?.()) {
        const r = gameState.toggleHoverboard();
        if (r.ok) gameState.notify(r.on ? '🛹 Hoverboard RGB: sali! (H per scendere)' : '🛹 Sei sceso dall’Hoverboard.', 'info');
      }
      else if (event.code === 'Enter' || event.code === 'NumpadEnter') openChat();
    }
  };
  window.addEventListener('keydown', onGlobalKeyDown);

  const onVisibilityChange = () => {
    if (document.hidden && gameState.mode === GameMode.PLAYING) {
      input.resetInputs();
      gameState.setMode(GameMode.PAUSED);
    }
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  let playtimeUiAcc = 0;
  let mirrorAvatarAcc = 0; // 🪞 v5.109.0: vestiti del riflesso riletti ogni mezzo secondo
  let mirrorAvatarPayload = null;
  let lobbyStateAcc = 0; // v5.90.0: lo stato per la lobby si prepara 20 volte al secondo, non a ogni fotogramma

  engine.onUpdate((dt) => {
    gamepad?.update(dt, gameState.mode);
    const isPlaying = gameState.mode === GameMode.PLAYING;
    // v5.92.0: sotto schermate, pausa e menù (sfondo scuro e sfocato) la scena si ridisegna 12 volte al secondo
    engine.renderInterval = isPlaying || world.isDriving() || world.isLaunching() ? 0 : 1 / 12;
    if (!document.hidden && (isPlaying || gameState.mode === GameMode.MODAL)) {
      gameState.addPlaytime(dt);
      playtimeUiAcc += dt;
      if (playtimeUiAcc >= 1) {
        playtimeUiAcc = 0;
        if (phoneModal.isOpen) {
          phoneModal.updatePlaytimeDisplay?.();
        }
      }
    }
    if (world.isDriving()) {
      const mv = input.getMoveVector();
      const move = { x: mv.x || driveTouch.x, z: mv.z || driveTouch.z };
      world.updateMaffucciDrive(dt, engine.camera, move, input.isSprinting());
      updateDriveOverlay(dt);
    }
    if (world.isLaunching()) {
      world.updateMoonLaunch(dt, engine.camera);
      updateLaunchOverlay();
    }
    // 🌕 Gravità bassa solo sulla Luna; chi ci resta dopo una nottata (o un ricarico) torna sulla Terra
    {
      if (earthGravity == null) earthGravity = player.gravity;
      const onMoonPos = world.isOnMoon(player.position);
      player.gravity = onMoonPos ? MOON_TRIP.gravity : earthGravity;
      if (onMoonPos && !gameState.onMoon && !world.isLaunching()) {
        player.teleportTo(12.6, -2.3, Math.PI / 2, 0);
      } else if (!onMoonPos && gameState.onMoon && !world.isLaunching()) gameState.onMoon = false;
    }
    setScreenViewer(engine.camera, engine.scene, dt); // v5.100.0: schermi animati ridisegnati solo se in vista
    world.update(dt, gameState, player.position);
    // Corte chiusa con un ospite dentro l'Ala Reale (v5.49.0): accompagnato alla porta.
    {
      const pp = player.position;
      const inWing = (pp.x > 5.6 && pp.x < 22.5 && pp.z > 6.65 && pp.z < 14.5) || (pp.x > 11.6 && pp.x < 22.5 && pp.z > 1.3 && pp.z < 6.5);
      if (inWing && !gameState.atMaffucci && !gameState.canEnterRoyalWing()) {
        player.teleportTo(8.0, 5.3, 0);
        gameState.notify('👑 La Corte si è chiusa: il Re ti accompagna gentilmente alla porta.', 'info');
      }
    }
    player.update(dt, isPlaying, gameState.getMoveSpeedMultiplier());
    // 🛹 Hoverboard RGB: ti solleva e la tavola ti segue sotto i piedi.
    {
      const hoverOn = gameState.isHoverboardOn() && !world.isDriving();
      player.hoverLift += ((hoverOn ? HOVER_LIFT : 0) - player.hoverLift) * Math.min(1, dt * 8);
      if (player.hoverLift < 0.002) player.hoverLift = 0;
      localHover.visible = player.hoverLift > 0.02 && !player.isThirdPerson();
      if (localHover.visible) {
        localHover.position.set(player.position.x, player.position.y + player.hoverLift - HOVER_LIFT, player.position.z);
        localHover.rotation.y = player.yaw;
        const hue = (performance.now() / 4000) % 1;
        for (const m of localHoverRgb) {
          m.color.setHSL(hue, 0.95, 0.58);
          if (m.emissive) m.emissive.setHSL(hue, 0.95, 0.5);
        }
      }
    }
    // 🪞 v5.109.0: il tuo riflesso nello specchio della Camera (lo vede solo lo specchio)
    {
      const px = player.position.x;
      const pz = player.position.z;
      const inRoom = px > -5.5 && px < 5.5 && pz > 6.5 && pz < 14.5;
      if (inRoom && !world.isDriving() && !gameState.atMaffucci && !player.isThirdPerson()) {
        mirrorAvatarAcc -= dt;
        if (mirrorAvatarAcc <= 0 || !mirrorAvatarPayload) {
          mirrorAvatarAcc = 0.5;
          mirrorAvatarPayload = gameState.getPublicAvatarPayload?.();
        }
        const mv = input.getMoveVector();
        remotePlayers.setMirrorSelf({
          x: px,
          y: player.position.y,
          z: pz,
          yaw: player.yaw,
          moving: isPlaying && (mv.x !== 0 || mv.z !== 0),
          username: 'Berò',
          prestige: gameState.prestigeStars || 0,
          ascension: gameState.ascensionLevel || 0,
          vipTitle: '',
          dayNumber: gameState.dayNumber || 1,
          activity: '',
          avatar: mirrorAvatarPayload,
          hover: gameState.isHoverboardOn(),
        });
      } else remotePlayers.setMirrorSelf(null);
    }
    remotePlayers.update(dt);

    lobbyStateAcc += dt;
    if (lobbyClient?.connected && lobbyStateAcc >= 0.05) {
      lobbyStateAcc = 0;
      const mv = input.getMoveVector();
      lobbyClient.sendState({
        x: player.position.x,
        y: player.position.y,
        z: player.position.z,
        yaw: player.yaw,
        moving: isPlaying && (mv.x !== 0 || mv.z !== 0),
        sprinting: Boolean(player.isActuallySprinting),
        grounded: Boolean(player.isGrounded),
        activity: getLocalActivityLabel(),
        prestige: gameState.prestigeStars || 0,
        ascension: gameState.ascensionLevel || 0,
        vipTitle: gameState.getActiveVipTitleLabel?.() || '',
        dayNumber: gameState.dayNumber || 1,
        money: gameState.money || 0,
        playtimeSeconds: gameState.playtimeSeconds || 0,
        hasJeep: Boolean(gameState.jeep?.owned),
        achievementsCount: Array.isArray(gameState.achievements) ? gameState.achievements.length : 0,
        avatar: gameState.getPublicAvatarPayload?.(),
        isCapo: gameState.isCapoActive(),
        court: gameState.isCapoCourtOpen(),
        hover: gameState.isHoverboardOn() && !world.isDriving(),
      });
    }

    if (isPlaying) {
      engine.camera.getWorldDirection(waypointForward);
      hud.setStamina(player.stamina, player.staminaExhausted);
      const radarGuideTarget =
        !gameState.dadAlert.active && !gameState.inpsAlert.active && !gameState.capoInspectorAlert?.active && !gameState.isJuventusMatchActive()
          ? guideWaypoint()
          : null;
      hud.updateRadar(
        player.position,
        waypointForward,
        gameState,
        world.getDadPosition(),
        remotePlayers.getRadarPlayers(),
        radarGuideTarget,
        gameState.atMaffucci ? [] : world.getVisitingNpcs()
      );
      const juveLive = gameState.isJuventusMatchActive();
      if (
        !juveLive &&
        !gameState.isGuideActive?.() &&
        !gameState.atMaffucci &&
        gameState.leaveType === 'sick' &&
        !gameState.capoInspectorAlert?.active &&
        !gameState.inpsAlert.active &&
        !gameState.dadAlert.active &&
        !gameState.todayFlags.inpsTriggeredToday &&
        player.position.z < 4.5 &&
        Math.random() < dt * (gameState.questNeeds('dad') ? 0.3 : 0.08)
      ) {
        gameState.triggerInpsVisit();
      } else if (
        !juveLive &&
        !gameState.isGuideActive?.() &&
        !gameState.atMaffucci &&
        !gameState.inpsAlert.active &&
        !gameState.dadAlert.active &&
        !gameState.todayFlags.dadTriggeredToday &&
        !gameState.capoInspectorAlert?.active &&
        !gameState.isSleepyTime() &&
        player.position.z < 4.5 &&
        // Missione "Sfuggi al Babbo o all'INPS": il Babbo arriva in pochi secondi (sempre 1 volta al giorno).
        Math.random() < dt * (gameState.questNeeds('dad') ? 0.2 : 0.021 * (gameState._dreamRule?.('babbo')?.freqMult || 1))
      ) {
        gameState.triggerDadVisit();
      } else if (
        !juveLive &&
        !gameState.isGuideActive?.() &&
        !gameState.atMaffucci &&
        !gameState.inpsAlert.active &&
        !gameState.dadAlert.active &&
        !gameState.todayFlags.microEventTriggeredToday &&
        !gameState.isSleepyTime() &&
        Math.random() < dt * 0.018
      ) {
        gameState.triggerRandomMicroEvent();
      }

      if (gameState.inpsAlert.active) {
        gameState.inpsAlert.timeLeft -= dt;
        hud.setInpsAlert(true, gameState.inpsAlert.timeLeft, gameState.inpsAlert.director);

        if (player.position.z > 9.4 && player.position.x < -1.2) {
          gameState.surviveInpsVisit();
        } else if (gameState.inpsAlert.timeLeft <= 0) {
          gameState.failInpsVisit();
        }
      }

      // Ispettore del Consiglio (v5.47.0): arriva alla Reggia col Sospetto alto, si scappa alla Scrivania dell'Alibi.
      if (
        !juveLive &&
        !gameState.capoInspectorAlert?.active &&
        !gameState.isSleepyTime() &&
        gameState.canTriggerCapoInspector?.() &&
        Math.random() < dt * (gameState.capoNeeds('inspectorEscapes') ? CAPO_INSPECTOR.questChancePerSec : CAPO_INSPECTOR.chancePerSec)
      ) {
        gameState.triggerCapoInspector();
      }
      if (gameState.capoInspectorAlert?.active) {
        gameState.capoInspectorAlert.timeLeft -= dt;
        hud.setCapoInspectorAlert(true, gameState.capoInspectorAlert.timeLeft);
        if (Math.hypot(player.position.x - ALIBI_DESK.x, player.position.z - ALIBI_DESK.z) < CAPO_INSPECTOR.escapeRadius) {
          gameState.escapeCapoInspector();
        } else if (gameState.capoInspectorAlert.timeLeft <= 0) {
          gameState.failCapoInspector();
        }
      }

      if (gameState.dadAlert.active) {
        gameState.dadAlert.timeLeft -= dt;
        hud.setDadAlert(true, gameState.dadAlert.timeLeft);

        if (player.position.z > 9.4 && player.position.x < -1.2) {
          gameState.surviveDadVisit();
        } else if (gameState.dadAlert.timeLeft <= 0) {
          gameState.failDadVisit();
        }
      }

      // Segnalino direzionale stile GTA San Andreas verso il letto (fuga Babbo/INPS) o verso la TV (partita Juventus)
      const escapeActive = gameState.dadAlert.active || gameState.inpsAlert.active;
      let waypointMode = escapeActive ? 'bed' : gameState.capoInspectorAlert?.active ? 'desk' : juveLive ? 'tv' : null;
      // 🧭 Primo giorno guidato (v5.65.0): la freccia indica dove fare il passo.
      gameState.guideTick?.(player.position);
      const guideTarget = waypointMode ? null : guideWaypoint();
      if (guideTarget) waypointMode = 'guide';
      if (waypointMode) {
        const wpTarget = guideTarget || (waypointMode === 'bed' ? bedWaypointTarget : waypointMode === 'desk' ? deskWaypointTarget : tvWaypointTarget);
        const dx = wpTarget.x - player.position.x;
        const dz = wpTarget.z - player.position.z;
        const dist = Math.hypot(dx, dz);
        engine.camera.getWorldDirection(waypointForward);
        const fLen = Math.hypot(waypointForward.x, waypointForward.z) || 1;
        const fx = waypointForward.x / fLen;
        const fz = waypointForward.z / fLen;
        const forwardDot = dx * fx + dz * fz;
        const rightDot = dx * -fz + dz * fx;
        const relDeg = (Math.atan2(rightDot, forwardDot) * 180) / Math.PI;
        hud.setGtaWaypoint(true, relDeg, dist, waypointMode, guideTarget?.label);
        // v5.87.0: cerchio a terra stile GTA dove andare (il letto ha già il suo)
        world.setGoalMarker(waypointMode === 'bed' ? null : wpTarget, waypointMode === 'tv' ? 0x22c55e : waypointMode === 'desk' ? 0xf4c44e : 0x38e8ff);
      } else {
        hud.setGtaWaypoint(false);
        world.setGoalMarker(null);
      }

      const target = player.focusedInteractable;
      const promptText = target ? target.getPrompt(gameState, input.isTouchDevice) : '';
      hud.setPrompt(promptText);

      if (touchControls) {
        let btnLabel = 'GIOCA';
        if (target) {
          if (target.stationType === 'shop') btnLabel = 'NEGOZIO';
          else if (target.stationType === 'pc') btnLabel = 'NERDA';
          else if (target.stationType === 'tv') btnLabel = juveLive ? '📺 JUVE!' : '📺 TV';
          else if (target.stationType === 'radio') btnLabel = '📻 RADIO';
          else if (target.stationType === 'ac') btnLabel = gameState.isAcHeaterActive() ? '🌡️ 32°C' : '❄️ AC';
          else if (target.stationType === 'bed')
            btnLabel = gameState.inpsAlert.active || gameState.dadAlert.active ? 'NASCONDITI!' : 'DORMI';
          else if (target.stationType === 'mom') btnLabel = 'PARLA';
          else if (target.stationType === 'social') btnLabel = 'AMICI';
          else if (target.stationType === 'roulette') btnLabel = 'ROULETTE';
          else if (target.stationType === 'blackjack') btnLabel = '21';
          else if (target.stationType === 'poker') btnLabel = 'POKER';
          else if (target.stationType === 'garage') btnLabel = 'GARAGE';
          else if (target.stationType === 'trophy') btnLabel = '🏆 TROFEO';
          else if (target.stationType === 'wardrobe') btnLabel = '👔 ARMADIO';
          else if (target.stationType === 'player') btnLabel = '👤 PROFILO';
          else if (target.stationType?.startsWith('bar_')) btnLabel = '🕹️ GIOCA';
          else if (target.stationType) btnLabel = 'SCOMMETTI';
          else if (target.betAmount) btnLabel = '🎰 SLOT';
        }
        touchControls.setInteractState(Boolean(target), btnLabel);
      }
    }

    hud.setFps(engine.fps);
  });

  engine.start();
  engine.warmUp([(r, scene, cam) => world.warmUpMirror(r, scene, cam)]); // v5.100.0: niente scatti alla prima visita di una stanza (v5.109.1: anche allo specchio)
  prefetchLazyModals(); // v5.91.0: le schermate a richiesta si scaricano in sottofondo dopo l’avvio

  // Rilevamento live di nuove versioni pubblicate: non interrompe mai minigiochi/menu/modali
  let pendingUpdateVersion = null;
  let updateReloadTimer = null;
  let updateOverlayEl = null;

  const isAnyMenuOrModalOpen = () =>
    gameState.mode !== GameMode.PLAYING ||
    Boolean(document.querySelector('.modal-backdrop:not(.hidden), .overlay-backdrop:not(.hidden)'));

  const triggerAppReload = () => {
    if (updateReloadTimer) {
      clearInterval(updateReloadTimer);
      updateReloadTimer = null;
    }
    try {
      gameState._saveLocal?.();
      sound.saveRadioResumePoint?.(); // v5.106.1: la canzone riprende dallo stesso punto
    } catch {
      // ignora
    }
    window.location.reload();
  };

  // Niente più interruzioni in mezzo alla partita: l'aggiornamento aspetta che tu vada a dormire.
  // Solo nel menù iniziale (partita non ancora iniziata) si aggiorna subito, senza conto alla rovescia.
  const onUpdateDetected = (serverVersion) => {
    pendingUpdateVersion = serverVersion;
    if (gameState.mode === GameMode.MENU && !isAnyMenuOrModalOpen()) {
      triggerAppReload();
      return;
    }
    gameState.notify(`🚀 È pronta la v${serverVersion}: si installa da sola quando vai a dormire.`, 'info');
  };

  installUpdateWhileSleeping = () => {
    if (!pendingUpdateVersion || updateOverlayEl) return false;
    const version = pendingUpdateVersion;
    input.exitPointerLock();
    input.resetInputs();
    updateOverlayEl = document.createElement('div');
    updateOverlayEl.className = 'update-overlay';
    updateOverlayEl.innerHTML = `
      <div class="update-card">
        <div class="update-kicker">😴 BUONANOTTE BERÒ · v${version}</div>
        <h2 class="update-title">Mentre dormi arriva la nuova versione.</h2>
        <p class="update-desc">Progressi salvati. Ti risvegli tra un attimo…</p>
      </div>
    `;
    document.body.appendChild(updateOverlayEl);
    let saved = Promise.resolve();
    try {
      gameState._saveLocal?.();
      if (cloudSync.isLoggedIn()) saved = cloudSync.pushSave(gameState.getSaveObject()).catch(() => {});
    } catch {
      // ignora
    }
    // Ricarica dopo il salvataggio sul cloud (al massimo 3 s di attesa).
    Promise.race([saved, new Promise((r) => setTimeout(r, 3000))]).then(() => setTimeout(triggerAppReload, 600));
    return true;
  };

  const versionWatcher = new VersionWatcher(onUpdateDetected);
  versionWatcher.init();

  window.addEventListener('beforeunload', () => {
    try {
      gameState._saveLocal?.();
    } catch {
      // ignora
    }
    if (updateReloadTimer) clearInterval(updateReloadTimer);
    lobbyClient?.dispose();
    remotePlayers.dispose();
    versionWatcher.dispose();
    gamepad?.dispose();
    window.removeEventListener('keydown', onGlobalKeyDown);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    phoneModal.dispose();
    pokerModal.dispose();
    cardsModal.dispose();
    lifestyleModal.dispose();
    juveModal.dispose();
    daySummaryModal.dispose();
    changelogModal.dispose();
    versiliaModal.dispose();
    tvHubModal.dispose();
    tvQuizModal?.dispose();
    progressionModal.dispose();
    birthdayModal.dispose();
    slotModal.dispose();
    barGamesModal.dispose();
    radioModal.dispose();
    wardrobeModal.dispose();
    playerInspectModal.dispose();
    scratchModal.dispose();
    crazyWheelModal.dispose();
    workModal.dispose();
    socialModal.dispose();
    casinoGamesModal.dispose();
    garageModal.dispose();
    consoleGameModal.dispose();
    authModal.dispose();
    morningModal.dispose();
    pcModal.dispose();
    bettingModal.dispose();
    shopModal.dispose();
    settingsManager.dispose();
    cloudSync.dispose();
    sound.dispose();
    touchControls?.dispose();
    player.dispose();
    world.dispose();
    hud.dispose();
    input.dispose();
    gameState.dispose();
    assetLoader.dispose();
    engine.dispose();
  });
}

bootstrap().catch((error) => {
  console.error('Errore durante il bootstrap di Casinò Berò:', error);
});
