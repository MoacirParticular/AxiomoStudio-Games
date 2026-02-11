import { Application } from 'pixi.js';
import { GameState } from './GameState';
import { GameLoop } from '@shared/idle-core/GameLoop';
import { SaveManager } from '@shared/save-system/SaveManager';
import { SceneManager } from '@shared/engine/SceneManager';
import { GameplayScene } from './scenes/GameplayScene';
import { MapScene } from './scenes/MapScene';
import { UpgradeScene } from './scenes/UpgradeScene';
import { HelpScene } from './scenes/HelpScene';

const GAME_ID = 'cacador-da-amazonia';
const SAVE_KEY = 'gameState';

async function init() {
  // Criar app PixiJS
  const app = new Application();
  await app.init({
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: 0x1a472a,
    resizeTo: window,
    antialias: true,
  });
  document.body.appendChild(app.canvas);

  // Inicializar save system
  const saveManager = new SaveManager(GAME_ID);

  // Carregar save ou criar novo estado
  const savedData = await saveManager.load<GameState>(SAVE_KEY);
  const gameState = savedData ? GameState.fromSave(savedData.data) : GameState.createNew();

  // Calcular progresso offline
  if (savedData) {
    const offlineSeconds = GameLoop.calculateOfflineProgress(savedData.timestamp);
    if (offlineSeconds > 60) {
      gameState.applyOfflineProgress(offlineSeconds);
      console.log(`[Cacador] Progresso offline: ${Math.floor(offlineSeconds / 60)} minutos`);
    }
  }

  // Scene manager
  const sceneManager = new SceneManager(app);
  const switchScene = (name: string) => sceneManager.switchTo(name);

  sceneManager.add('gameplay', new GameplayScene(app, gameState, switchScene));
  sceneManager.add('map', new MapScene(app, gameState, switchScene));
  sceneManager.add('upgrades', new UpgradeScene(app, gameState, switchScene));
  sceneManager.add('help', new HelpScene(app, gameState, switchScene));

  // Comecar na tela de gameplay
  sceneManager.switchTo('gameplay');

  // Game loop
  const gameLoop = new GameLoop(60, (dt: number) => {
    sceneManager.update(dt);
  });

  // Auto-save a cada 30s
  saveManager.startAutoSave(SAVE_KEY, () => gameState.toSave(), 30000);

  // Save ao fechar/sair
  window.addEventListener('beforeunload', () => {
    saveManager.save(SAVE_KEY, gameState.toSave());
  });

  gameLoop.start();
  console.log('[Cacador da Amazonia] Jogo iniciado!');
}

init().catch(console.error);
