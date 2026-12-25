import './style.css';
import { Engine } from './core/Engine.js';
import { InputManager } from './core/InputManager.js';
import { AssetLoader } from './core/AssetLoader.js';
import { GameState, GameMode } from './game/GameState.js';
import { World } from './game/World.js';
import { Player } from './game/entities/Player.js';
import { HUD } from './ui/HUD.js';

async function bootstrap() {
  const appContainer = document.getElementById('app');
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

  const hud = new HUD(hudContainer, {
    onStartOrResume: () => {
      input.requestPointerLock();
    },
  });
  hud.init(gameState.chips);
  hud.setMode(gameState.mode);

  // Collegamento eventi stato <-> HUD <-> Input
  gameState.on('modeChange', ({ mode }) => {
    hud.setMode(mode);
  });

  gameState.on('chipsChange', ({ chips }) => {
    hud.setChips(chips);
  });

  gameState.on('notification', ({ message, tone }) => {
    hud.showNotification(message, tone);
  });

  input.on('pointerLockChange', (locked) => {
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

  // Loop principale deterministico
  engine.onUpdate((dt) => {
    const isPlaying = gameState.mode === GameMode.PLAYING;
    world.update(dt);
    player.update(dt, isPlaying);

    if (isPlaying) {
      const target = player.focusedInteractable;
      hud.setPrompt(target ? target.getPrompt(gameState) : '');
    }

    hud.setFps(engine.fps);
  });

  engine.start();

  // Pulizia completa delle risorse WebGL alla chiusura
  window.addEventListener('beforeunload', () => {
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
