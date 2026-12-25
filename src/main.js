import './style.css';
import { Engine } from './core/Engine.js';
import { InputManager } from './core/InputManager.js';
import { AssetLoader } from './core/AssetLoader.js';
import { CloudSync } from './core/CloudSync.js';
import { GameState, GameMode, DayPhase } from './game/GameState.js';
import { World } from './game/World.js';
import { Player } from './game/entities/Player.js';
import { HUD } from './ui/HUD.js';
import { TouchControls } from './ui/TouchControls.js';
import { BettingModal } from './ui/BettingModal.js';
import { ShopModal } from './ui/ShopModal.js';
import { MorningModal } from './ui/MorningModal.js';
import { PcModal } from './ui/PcModal.js';
import { AuthModal } from './ui/AuthModal.js';
import { ConsoleGameModal } from './ui/ConsoleGameModal.js';

async function bootstrap() {
  const appContainer = document.getElementById('app');
  const touchContainer = document.getElementById('touch-layer');
  const hudContainer = document.getElementById('hud');
  const modalContainer = document.getElementById('modal-layer');

  const engine = new Engine(appContainer);
  engine.init();

  const input = new InputManager(engine.renderer.domElement);
  input.init();

  const assetLoader = new AssetLoader();
  await assetLoader.loadManifest([]);

  const cloudSync = new CloudSync();
  const gameState = new GameState();

  let player = null;
  let bettingModal = null;
  let shopModal = null;
  let morningModal = null;
  let pcModal = null;
  let authModal = null;
  let consoleGameModal = null;
  let returnToMorningAfterMiniGame = false;
  let modeBeforeAuth = GameMode.MENU;

  const resumeExploration = () => {
    if (input.isTouchDevice || !input.supportsPointerLock()) {
      gameState.setMode(GameMode.PLAYING);
    } else {
      gameState.setMode(GameMode.PLAYING);
      input.requestPointerLock();
    }
  };

  const closeAllModals = () => {
    if (bettingModal?.isOpen) {
      bettingModal.isOpen = false;
      bettingModal.root?.classList.add('hidden');
    }
    if (shopModal?.isOpen) {
      shopModal.isOpen = false;
      shopModal.root?.classList.add('hidden');
    }
    if (pcModal?.isOpen) {
      pcModal.isOpen = false;
      pcModal.root?.classList.add('hidden');
    }
    if (authModal?.isOpen) {
      authModal.isOpen = false;
      authModal.root?.classList.add('hidden');
    }
    if (consoleGameModal?.isOpen) {
      consoleGameModal._stopLoops();
      consoleGameModal.isOpen = false;
      consoleGameModal.root?.classList.add('hidden');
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

  const openConsoleMiniGame = (consoleId, fromMorning = false) => {
    returnToMorningAfterMiniGame = fromMorning;
    input.exitPointerLock();
    input.resetInputs();
    closeAllModals();
    gameState.setMode(GameMode.MODAL);
    consoleGameModal?.open(consoleId);
  };

  const openStation = (stationType) => {
    input.exitPointerLock();
    input.resetInputs();
    closeAllModals();
    gameState.setMode(GameMode.MODAL);

    if (stationType === 'shop') {
      shopModal?.open();
    } else if (stationType === 'pc') {
      pcModal?.open();
    } else {
      bettingModal?.open(stationType);
    }
  };

  const handleSleepNextDay = () => {
    gameState.advanceToNextDay();
    player?.teleportToBedroom();
    openMorningRoutine();
  };

  const world = new World(engine.scene, {
    onOpenStation: openStation,
    onOpenPc: () => openStation('pc'),
    onSleep: handleSleepNextDay,
  });
  world.init(gameState);

  player = new Player(engine.camera, input, world);
  player.init();

  const touchControls = input.isTouchDevice ? new TouchControls(touchContainer, input) : null;
  if (touchControls) {
    touchControls.init();
    touchControls.setRefillVisible(gameState.money < 20);
  }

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
  });
  morningModal.init();

  pcModal = new PcModal(modalContainer, gameState, {
    onClose: () => resumeExploration(),
    onGoToKitchen: () => {
      player.teleportToKitchen();
      resumeExploration();
    },
    onOpenShop: () => openStation('shop'),
    onPlayConsole: (consoleId) => openConsoleMiniGame(consoleId, false),
  });
  pcModal.init();

  bettingModal = new BettingModal(modalContainer, gameState, {
    onClose: () => resumeExploration(),
    onOpenShop: () => openStation('shop'),
    onSleep: handleSleepNextDay,
  });
  bettingModal.init();

  shopModal = new ShopModal(modalContainer, gameState, {
    onClose: () => resumeExploration(),
    onOpenMenu: () => openStation('pranzo'),
    onPlayConsole: (consoleId) => openConsoleMiniGame(consoleId, false),
  });
  shopModal.init();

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

  consoleGameModal = new ConsoleGameModal(modalContainer, gameState, {
    onClose: () => {
      if (returnToMorningAfterMiniGame) {
        returnToMorningAfterMiniGame = false;
        openMorningRoutine();
      } else {
        resumeExploration();
      }
    },
  });
  consoleGameModal.init();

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
      onQuickOpen: (stationType) => openStation(stationType),
      onSleep: handleSleepNextDay,
      onOpenAuth: openAuth,
    },
    { isTouchDevice: input.isTouchDevice }
  );
  hud.init(gameState);
  hud.setMode(gameState.mode);
  hud.setCloudStatus({ status: cloudSync.status, session: cloudSync.session });

  cloudSync.onStatusChange((payload) => {
    hud.setCloudStatus(payload);
  });

  // Se l'utente era già loggato, sincronizza subito il salvataggio dal cloud D1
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

  gameState.on('modeChange', ({ mode }) => {
    hud.setMode(mode);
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

  gameState.on('stateChange', () => {
    hud.syncState(gameState);
    if (bettingModal.isOpen) bettingModal.render();
    if (shopModal.isOpen) shopModal.render();
    if (pcModal.isOpen) pcModal.render();
    if (morningModal.isOpen) morningModal.render();
  });

  gameState.on('unlocksChanged', () => {
    world.syncUnlocks(gameState);
  });

  gameState.on('notification', ({ message, tone }) => {
    hud.showNotification(message, tone);
  });

  input.on('pointerLockChange', (locked) => {
    if (input.isTouchDevice) return;
    if (locked) {
      if (gameState.mode !== GameMode.MODAL) {
        gameState.setMode(GameMode.PLAYING);
      }
    } else if (gameState.mode === GameMode.PLAYING) {
      gameState.setMode(GameMode.PAUSED);
    }
  });

  input.on('interact', () => {
    if (gameState.mode === GameMode.PLAYING) {
      player.triggerInteract(gameState);
    }
  });

  input.on('reloadChips', () => {
    if (gameState.mode === GameMode.PLAYING) {
      gameState.refillEmergencyChips();
    }
  });

  input.on('toggleFps', () => {
    hud.toggleFps();
  });

  const onGlobalKeyDown = (event) => {
    if (event.repeat) return;
    if (event.code === 'Escape' && gameState.mode === GameMode.MODAL) {
      if (morningModal.isOpen) return;
      if (consoleGameModal.isOpen) consoleGameModal.close();
      else if (authModal.isOpen) authModal.close();
      else if (bettingModal.isOpen) bettingModal.close();
      else if (shopModal.isOpen) shopModal.close();
      else if (pcModal.isOpen) pcModal.close();
      return;
    }
    if (gameState.mode === GameMode.PLAYING) {
      if (event.code === 'KeyM') {
        openStation('pranzo');
      } else if (event.code === 'KeyB') {
        openStation('shop');
      }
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

  engine.onUpdate((dt) => {
    const isPlaying = gameState.mode === GameMode.PLAYING;
    world.update(dt, gameState);
    player.update(dt, isPlaying);

    if (isPlaying) {
      const target = player.focusedInteractable;
      const promptText = target ? target.getPrompt(gameState, input.isTouchDevice) : '';
      hud.setPrompt(promptText);

      if (touchControls) {
        let btnLabel = 'GIOCA';
        if (target) {
          if (target.stationType === 'shop') btnLabel = 'NEGOZIO';
          else if (target.stationType === 'pc') btnLabel = 'NERDA';
          else if (target.stationType === 'bed') btnLabel = 'DORMI';
          else if (target.stationType) btnLabel = 'SCOMMETTI';
          else if (target.betAmount) btnLabel = `GIOCA · ${target.betAmount}€`;
        }
        touchControls.setInteractState(Boolean(target), btnLabel);
      }
    }

    hud.setFps(engine.fps);
  });

  engine.start();

  window.addEventListener('beforeunload', () => {
    window.removeEventListener('keydown', onGlobalKeyDown);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    consoleGameModal.dispose();
    authModal.dispose();
    morningModal.dispose();
    pcModal.dispose();
    bettingModal.dispose();
    shopModal.dispose();
    cloudSync.dispose();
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
