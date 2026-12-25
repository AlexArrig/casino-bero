import './style.css';
import { Engine } from './core/Engine.js';
import { InputManager } from './core/InputManager.js';
import { AssetLoader } from './core/AssetLoader.js';
import { GameState, GameMode } from './game/GameState.js';
import { World } from './game/World.js';
import { Player } from './game/entities/Player.js';
import { HUD } from './ui/HUD.js';
import { TouchControls } from './ui/TouchControls.js';

async function bootstrap() {
  const appContainer = document.getElementById('app');
  const touchContainer = document.getElementById('touch-layer');
  const hudContainer = document.getElementById('hud');

  const engine = new Engine(appContainer);
  engine.init();

  const input = new InputManager(engine.renderer.domElement);
  input.init();

  const assetLoader = new AssetLoader();
  await assetLoader.loadManifest([]);

  const gameState = new GameState();

  const world = new World(engine.scene);
  world.init();

  const player = new Player(engine.camera, input, world);
  player.init();

  const touchControls = input.isTouchDevice ? new TouchControls(touchContainer, input) : null;
  if (touchControls) {
    touchControls.init();
    touchControls.setRefillVisible(gameState.chips < 100);
  }

  const hud = new HUD(
    hudContainer,
    {
      onStartOrResume: () => {
        if (input.isTouchDevice || !input.supportsPointerLock()) {
          gameState.setMode(GameMode.PLAYING);
        } else {
          input.requestPointerLock();
        }
      },
      onPause: () => {
        if (gameState.mode === GameMode.PLAYING) {
          input.exitPointerLock();
          input.resetInputs();
          gameState.setMode(GameMode.PAUSED);
        }
      },
    },
    { isTouchDevice: input.isTouchDevice }
  );
  hud.init(gameState.chips);
  hud.setMode(gameState.mode);

  // Collegamento eventi stato <-> HUD <-> Input <-> TouchControls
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
      touchControls.setRefillVisible(chips < 100);
    }
  });

  gameState.on('notification', ({ message, tone }) => {
    hud.showNotification(message, tone);
  });

  input.on('pointerLockChange', (locked) => {
    if (input.isTouchDevice) return;
    if (locked) {
      gameState.setMode(GameMode.PLAYING);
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

  const onVisibilityChange = () => {
    if (document.hidden && gameState.mode === GameMode.PLAYING) {
      input.resetInputs();
      gameState.setMode(GameMode.PAUSED);
    }
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  // Loop principale deterministico
  engine.onUpdate((dt) => {
    const isPlaying = gameState.mode === GameMode.PLAYING;
    world.update(dt);
    player.update(dt, isPlaying);

    if (isPlaying) {
      const target = player.focusedInteractable;
      const promptText = target ? target.getPrompt(gameState, input.isTouchDevice) : '';
      hud.setPrompt(promptText);

      if (touchControls) {
        const btnLabel = target
          ? target.betAmount
            ? `GIOCA · ${target.betAmount}`
            : 'APRI'
          : 'GIOCA';
        touchControls.setInteractState(Boolean(target), btnLabel);
      }
    }

    hud.setFps(engine.fps);
  });

  engine.start();

  // Pulizia completa delle risorse WebGL alla chiusura
  window.addEventListener('beforeunload', () => {
    document.removeEventListener('visibilitychange', onVisibilityChange);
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
  console.error('Errore durante il bootstrap di Casino Bero:', error);
});
