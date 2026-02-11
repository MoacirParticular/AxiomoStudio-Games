import { Application, Container, Graphics, Text, TextStyle } from 'pixi.js';
import { Scene } from '@shared/engine/SceneManager';
import { ProgressBar } from '@shared/ui/ProgressBar';
import { GameState, COOK_TIME, CARNE_SELL_VALUE, ANIMAL_HP, ANIMAL_RESPAWN, MAX_ANIMALS, CLIENT_PATIENCE, MAX_CLIENTS_QUEUE, WORKER_COST, WORKER_SPEED, BAG_UPGRADE_COST, CONTADOR_COST, InventoryType, WorkerType } from '../GameState';
import { InputManager } from '../systems/InputManager';
import { CameraSystem } from '../systems/CameraSystem';
import { COLORS, SIZES, MAP } from '../config/assets';

// ─── Constantes de Gameplay ───
const PLAYER_SPEED = 150;
const PROXIMITY_ATTACK = 50;
const PROXIMITY_PICKUP = 30;
const PROXIMITY_DEPOSIT = 40;
const PROXIMITY_MONEY = 25;
const ATTACK_COOLDOWN = 0.5;  // segundos entre ataques
const ATTACK_DAMAGE = 1;
const CLIENT_SPAWN_BASE_INTERVAL = 6; // segundos base entre clientes (dinâmico)
const CLIENT_EAT_TIME = 2;       // segundos para "comer"
const CACADOR_SPEED = 70;        // caçador é mais lento que outros workers

// ─── Interfaces ───
interface Animal {
  gfx: Container;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  alive: boolean;
  respawnTimer: number;
  hpBar: ProgressBar;
  wanderTimer: number;
  wanderDx: number;
  wanderDy: number;
  homeX: number;
  homeY: number;
  hitFlash: number;
  claimed: boolean;  // reservado por um caçador worker
}

interface GroundItem {
  gfx: Graphics;
  x: number;
  y: number;
  type: InventoryType;
  bobTimer: number;
  claimed: boolean;  // reservado por um ajudante worker
}

type WorkerState =
  | 'idle'
  | 'seeking' | 'attacking' | 'cooldown'          // caçador
  | 'seeking_meat' | 'picking_up'                  // ajudante
  | 'walking_to_assador' | 'walking_to_balcao'     // ajudante / garçom
  | 'walking_to_client' | 'serving'                // garçom
  | 'returning_to_assador'                         // garçom (volta após entregar)
  | 'seeking_coin' | 'walking_to_banco'            // contador
  | 'depositing';                                  // ajudante / garçom / contador

interface WorkerNPC {
  gfx: Container;
  type: WorkerType;
  x: number;
  y: number;
  state: WorkerState;
  stateTimer: number;
  targetX: number;
  targetY: number;
  carrying: number;
  carryText: Text;
  stateText: Text;
  targetAnimal: Animal | null;
  targetItem: GroundItem | null;
  targetClient: Client | null;
  targetCoin: CoinItem | null;
  attackCooldown: number;
}

interface HireZone {
  gfx: Container;
  type: WorkerType;
  x: number;
  y: number;
  hired: boolean;
  cost: number;
  labelText: Text;
  priceText: Text;
}

interface CoinItem {
  gfx: Graphics;
  x: number;
  y: number;
  bobTimer: number;
  claimed: boolean;  // reservado por contador
}

interface Client {
  gfx: Container;
  x: number;
  y: number;
  state: 'walking' | 'waiting' | 'eating' | 'leaving';
  timer: number;
  targetX: number;
  patience: number;       // tempo restante de paciência (segundos)
  maxPatience: number;    // paciência inicial (para calcular satisfação)
  served: boolean;        // se foi atendido ou desistiu
  queueIndex: number;     // posição na fila (para escalonar posição)
  patienceBar: ProgressBar;
  claimedByGarcom: boolean; // reservado por garçom para servir direto
}

interface UpgradeZone {
  gfx: Container;
  upgradeType: 'player' | 'ajudante' | 'garcom';
  x: number;
  y: number;
  minFase: number;
  labelText: Text;
  priceText: Text;
  capacityText: Text;
  playerInside: boolean;  // evita compra contínua — só compra ao entrar
}

interface FloatingText {
  text: Text;
  timer: number;
  vy: number;
}

// ─── Cena Principal ───
export class GameplayScene extends Scene {
  private gs: GameState;
  private input: InputManager;
  private camera: CameraSystem;

  // Layers
  private worldContainer!: Container;
  private terrainLayer!: Container;
  private stationLayer!: Container;
  private entityLayer!: Container;
  private itemLayer!: Container;
  private uiLayer!: Container;

  // Player
  private playerGfx!: Container;
  private playerCarryText!: Text;
  private playerX: number = MAP.playerSpawn.x;
  private playerY: number = MAP.playerSpawn.y;
  private playerDir: 'down' | 'up' | 'left' | 'right' = 'down';
  private lastPlayerDir: 'down' | 'up' | 'left' | 'right' = 'down';
  private attackCooldown = 0;

  // Entities
  private animals: Animal[] = [];
  private groundItems: GroundItem[] = [];
  private coins: CoinItem[] = [];
  private clients: Client[] = [];
  private floatingTexts: FloatingText[] = [];

  // Station visuals
  private assadorGfx!: Container;
  private assadorFlames!: Graphics;
  private balcaoGfx!: Container;
  private mesaCarneText!: Text;
  private fogueiraBar!: ProgressBar;
  private bancadaCarneText!: Text;
  private balcaoCarneText!: Text;

  // Client spawn
  private clientSpawnTimer = CLIENT_SPAWN_BASE_INTERVAL;

  // Phase progression
  private faseJustAdvanced = false;

  // HUD
  private hudMoney!: Text;
  private hudBackpack!: Text;
  private hudAbates!: Text;
  private hudSatisfacao!: Text;

  // Workers
  private workers: WorkerNPC[] = [];
  private hireZones: HireZone[] = [];
  private upgradeZones: UpgradeZone[] = [];
  private hudWorkers!: Text;
  private hudFase!: Text;

  // Click hitarea
  private clickHitArea!: Graphics;

  constructor(app: Application, gameState: GameState) {
    super(app);
    this.gs = gameState;
    this.input = new InputManager(app);
    this.camera = new CameraSystem(new Container(), app.screen.width, app.screen.height, MAP.worldW, MAP.worldH);
  }

  onEnter() {
    this.buildWorld();
    this.buildStations();
    this.buildPlayer();
    this.buildHireZones();
    this.buildUpgradeZones();
    this.buildHUD();
    this.spawnAnimals();
    this.restoreWorkers();
    this.setupInput();

    // Camera snap to player
    this.camera = new CameraSystem(this.worldContainer, this.app.screen.width, this.app.screen.height, MAP.worldW, MAP.worldH);
    this.camera.snapTo(this.playerX, this.playerY, 60);
  }

  onExit() {
    this.input.destroy();
  }

  // ─── Build Methods ───

  private buildWorld() {
    this.worldContainer = new Container();
    this.worldContainer.sortableChildren = true;
    this.addChild(this.worldContainer);

    this.terrainLayer = new Container();
    this.terrainLayer.zIndex = 0;
    this.worldContainer.addChild(this.terrainLayer);

    this.stationLayer = new Container();
    this.stationLayer.zIndex = 1;
    this.worldContainer.addChild(this.stationLayer);

    this.itemLayer = new Container();
    this.itemLayer.zIndex = 2;
    this.worldContainer.addChild(this.itemLayer);

    this.entityLayer = new Container();
    this.entityLayer.zIndex = 3;
    this.worldContainer.addChild(this.entityLayer);

    // UI layer (screen-space, not in world)
    this.uiLayer = new Container();
    this.uiLayer.zIndex = 100;
    this.addChild(this.uiLayer);

    // Terrain tiles
    this.drawTerrain();
  }

  private drawTerrain() {
    const tileSize = SIZES.tile;
    const EXT = 600; // extensão além dos limites do mundo (para telas largas)

    // Background sólido para preencher área além dos tiles
    const bgForest = new Graphics();
    bgForest.rect(-EXT, -EXT, MAP.worldW + EXT * 2, MAP.forestH + EXT).fill({ color: COLORS.grass });
    this.terrainLayer.addChild(bgForest);

    const bgCamp = new Graphics();
    bgCamp.rect(-EXT, MAP.campY, MAP.worldW + EXT * 2, MAP.campH + EXT).fill({ color: COLORS.dirt });
    this.terrainLayer.addChild(bgCamp);

    // Floresta — grama escura com variação
    for (let y = 0; y < MAP.forestH; y += tileSize) {
      for (let x = 0; x < MAP.worldW; x += tileSize) {
        const tile = new Graphics();
        const color = (Math.floor(x / tileSize) + Math.floor(y / tileSize)) % 3 === 0 ? COLORS.grassLight : COLORS.grass;
        tile.rect(x, y, tileSize, tileSize).fill({ color });
        this.terrainLayer.addChild(tile);
      }
    }

    // Árvores decorativas na floresta
    for (let i = 0; i < 15; i++) {
      const tx = 30 + Math.random() * (MAP.worldW - 60);
      const ty = 30 + Math.random() * (MAP.forestH - 80);
      const tree = this.createTreeGfx(tx, ty);
      this.terrainLayer.addChild(tree);
    }

    // Acampamento — terra com variação
    for (let y = MAP.campY; y < MAP.worldH; y += tileSize) {
      for (let x = 0; x < MAP.worldW; x += tileSize) {
        const tile = new Graphics();
        const color = (Math.floor(x / tileSize) + Math.floor(y / tileSize)) % 4 === 0 ? COLORS.dirtLight : COLORS.dirt;
        tile.rect(x, y, tileSize, tileSize).fill({ color });
        this.terrainLayer.addChild(tile);
      }
    }

    // Divisória floresta/acampamento
    const border = new Graphics();
    border.rect(-EXT, MAP.campY - 4, MAP.worldW + EXT * 2, 8).fill({ color: 0x5c3a1e });
    this.terrainLayer.addChild(border);
  }

  private createTreeGfx(x: number, y: number): Container {
    const c = new Container();
    c.x = x;
    c.y = y;
    // Tronco
    const trunk = new Graphics();
    trunk.rect(-4, -4, 8, 16).fill({ color: COLORS.treeTrunk });
    c.addChild(trunk);
    // Copa
    const top = new Graphics();
    top.circle(0, -12, 14).fill({ color: COLORS.tree, alpha: 0.85 });
    c.addChild(top);
    return c;
  }

  private buildStations() {
    // ─── Mesa do Assador (unidade grande) ───
    // Carne crua entra pela esquerda → fogo no centro assa → carne assada sai pela direita
    this.assadorGfx = new Container();
    this.assadorGfx.x = MAP.assador.x;
    this.assadorGfx.y = MAP.assador.y;

    const aw = MAP.assador.w;
    const ah = MAP.assador.h;

    // Mesa inteira (fundo)
    const mesaBody = new Graphics();
    mesaBody.roundRect(-aw / 2, -ah / 2, aw, ah, 6);
    mesaBody.fill({ color: COLORS.mesaAssador });
    mesaBody.stroke({ color: 0x3a2010, width: 2 });
    this.assadorGfx.addChild(mesaBody);

    // Zona esquerda (entrada de carne crua) — tom mais escuro
    const zonaEntrada = new Graphics();
    zonaEntrada.roundRect(-aw / 2 + 4, -ah / 2 + 4, aw / 3 - 8, ah - 8, 3);
    zonaEntrada.fill({ color: 0x5a3220 });
    this.assadorGfx.addChild(zonaEntrada);

    // Label "Crua" na zona esquerda
    const lblCrua = new Text({
      text: 'Crua',
      style: new TextStyle({ fontSize: 9, fill: '#ff8888' }),
    });
    lblCrua.anchor.set(0.5);
    lblCrua.x = -aw / 3;
    lblCrua.y = ah / 2 + 10;
    this.assadorGfx.addChild(lblCrua);

    // Zona centro (fogueira/fogo) — base de pedras + chamas
    const fogueiraBase = new Graphics();
    fogueiraBase.circle(0, 0, 16).fill({ color: 0x555555 });
    this.assadorGfx.addChild(fogueiraBase);

    // Lenha cruzada
    const lenha = new Graphics();
    lenha.rect(-8, -2, 16, 4).fill({ color: COLORS.treeTrunk });
    lenha.rect(-2, -8, 4, 16).fill({ color: COLORS.treeTrunk });
    this.assadorGfx.addChild(lenha);

    // Chamas (animadas)
    this.assadorFlames = new Graphics();
    this.assadorFlames.circle(0, -3, 9).fill({ color: COLORS.fogueira, alpha: 0.8 });
    this.assadorFlames.circle(-3, -7, 5).fill({ color: 0xffcc00, alpha: 0.7 });
    this.assadorFlames.circle(3, -5, 4).fill({ color: 0xff6600, alpha: 0.6 });
    this.assadorGfx.addChild(this.assadorFlames);

    // Zona direita (saída de carne assada) — tom mais claro
    const zonaSaida = new Graphics();
    zonaSaida.roundRect(aw / 2 - aw / 3 + 4, -ah / 2 + 4, aw / 3 - 8, ah - 8, 3);
    zonaSaida.fill({ color: 0x7a5230 });
    this.assadorGfx.addChild(zonaSaida);

    // Label "Assada" na zona direita
    const lblAssada = new Text({
      text: 'Assada',
      style: new TextStyle({ fontSize: 9, fill: '#ffcc66' }),
    });
    lblAssada.anchor.set(0.5);
    lblAssada.x = aw / 3;
    lblAssada.y = ah / 2 + 10;
    this.assadorGfx.addChild(lblAssada);

    // Setas visuais: → no centro
    const arrow = new Text({
      text: '→',
      style: new TextStyle({ fontSize: 14, fill: '#ffffff88' }),
    });
    arrow.anchor.set(0.5);
    arrow.x = -aw / 6;
    arrow.y = 0;
    this.assadorGfx.addChild(arrow);

    const arrow2 = new Text({
      text: '→',
      style: new TextStyle({ fontSize: 14, fill: '#ffffff88' }),
    });
    arrow2.anchor.set(0.5);
    arrow2.x = aw / 6;
    arrow2.y = 0;
    this.assadorGfx.addChild(arrow2);

    // Rótulo geral
    const assadorLabel = new Text({
      text: 'Mesa do Assador',
      style: new TextStyle({ fontSize: 11, fill: '#ffffff', fontWeight: 'bold' }),
    });
    assadorLabel.anchor.set(0.5);
    assadorLabel.y = -ah / 2 - 12;
    this.assadorGfx.addChild(assadorLabel);

    this.stationLayer.addChild(this.assadorGfx);

    // Texto de contagem carne crua (acima da zona esquerda)
    this.mesaCarneText = new Text({
      text: '',
      style: new TextStyle({ fontSize: 12, fill: '#ff6666', fontWeight: 'bold' }),
    });
    this.mesaCarneText.anchor.set(0.5);
    this.mesaCarneText.x = MAP.assador.entradaX;
    this.mesaCarneText.y = MAP.assador.y - ah / 2 - 24;
    this.stationLayer.addChild(this.mesaCarneText);

    // ProgressBar de cozimento (acima do fogo)
    this.fogueiraBar = new ProgressBar({
      width: 40, height: 6,
      fillColor: 0xff4500, bgColor: 0x333333,
      showText: false,
    });
    this.fogueiraBar.x = MAP.assador.fogueiraX - 20;
    this.fogueiraBar.y = MAP.assador.y - ah / 2 - 24;
    this.fogueiraBar.visible = false;
    this.stationLayer.addChild(this.fogueiraBar);

    // Texto de contagem carne assada (acima da zona direita)
    this.bancadaCarneText = new Text({
      text: '',
      style: new TextStyle({ fontSize: 12, fill: '#ffaa00', fontWeight: 'bold' }),
    });
    this.bancadaCarneText.anchor.set(0.5);
    this.bancadaCarneText.x = MAP.assador.saidaX;
    this.bancadaCarneText.y = MAP.assador.y - ah / 2 - 24;
    this.stationLayer.addChild(this.bancadaCarneText);

    // ─── Balcão de Venda (separado, à direita) ───
    this.balcaoGfx = new Container();
    this.balcaoGfx.x = MAP.balcaoVenda.x;
    this.balcaoGfx.y = MAP.balcaoVenda.y;

    const bw = SIZES.station.w;
    const bh = SIZES.station.h;
    const balcaoBody = new Graphics();
    balcaoBody.roundRect(-bw / 2, -bh / 2, bw, bh, 4);
    balcaoBody.fill({ color: COLORS.balcao });
    balcaoBody.stroke({ color: 0x2a5a3a, width: 2 });
    this.balcaoGfx.addChild(balcaoBody);

    const balcaoLabel = new Text({
      text: 'Balcão de Venda',
      style: new TextStyle({ fontSize: 10, fill: '#ffffff', fontWeight: 'bold' }),
    });
    balcaoLabel.anchor.set(0.5);
    balcaoLabel.y = bh / 2 + 8;
    this.balcaoGfx.addChild(balcaoLabel);

    this.stationLayer.addChild(this.balcaoGfx);

    // ─── Prédio do Banco (lado direito do mapa) ───
    const bancoGfx = new Container();
    bancoGfx.x = MAP.banco.x;
    bancoGfx.y = MAP.banco.y;

    // Corpo do prédio
    const bwBanco = MAP.banco.w;
    const bhBanco = MAP.banco.h;
    const bancoBody = new Graphics();
    bancoBody.roundRect(-bwBanco / 2, -bhBanco / 2, bwBanco, bhBanco, 4);
    bancoBody.fill({ color: COLORS.banco });
    bancoBody.stroke({ color: 0x2d3748, width: 2 });
    bancoGfx.addChild(bancoBody);

    // Telhado
    const bancoRoof = new Graphics();
    bancoRoof.rect(-bwBanco / 2 - 4, -bhBanco / 2 - 6, bwBanco + 8, 8);
    bancoRoof.fill({ color: 0x2d3748 });
    bancoGfx.addChild(bancoRoof);

    // Porta
    const bancoDoor = new Graphics();
    bancoDoor.roundRect(-7, 4, 14, 20, 2);
    bancoDoor.fill({ color: 0x744210 });
    bancoGfx.addChild(bancoDoor);

    // Símbolo $
    const bancoIcon = new Text({
      text: '$',
      style: new TextStyle({ fontSize: 16, fill: '#ffd700', fontWeight: 'bold' }),
    });
    bancoIcon.anchor.set(0.5);
    bancoIcon.y = -10;
    bancoGfx.addChild(bancoIcon);

    // Label
    const bancoLabel = new Text({
      text: 'Banco',
      style: new TextStyle({ fontSize: 11, fill: '#ffffff', fontWeight: 'bold' }),
    });
    bancoLabel.anchor.set(0.5);
    bancoLabel.y = bhBanco / 2 + 8;
    bancoGfx.addChild(bancoLabel);

    this.stationLayer.addChild(bancoGfx);

    // Texto de carne no balcão
    this.balcaoCarneText = new Text({
      text: '',
      style: new TextStyle({ fontSize: 12, fill: '#ffaa00', fontWeight: 'bold' }),
    });
    this.balcaoCarneText.anchor.set(0.5);
    this.balcaoCarneText.x = MAP.balcaoVenda.x;
    this.balcaoCarneText.y = MAP.balcaoVenda.y - bh / 2 - 14;
    this.stationLayer.addChild(this.balcaoCarneText);
  }

  private buildPlayer() {
    this.playerGfx = new Container();
    this.updatePlayerVisual();
    this.entityLayer.addChild(this.playerGfx);

    // Texto do que está carregando (acima do nome)
    this.playerCarryText = new Text({
      text: '',
      style: new TextStyle({ fontSize: 9, fill: '#ffcc00', fontWeight: 'bold' }),
    });
    this.playerCarryText.anchor.set(0.5);
    this.playerCarryText.y = -SIZES.player - 22;
    this.playerGfx.addChild(this.playerCarryText);
  }

  private updatePlayerVisual() {
    this.playerGfx.removeChildren();

    // Corpo
    const body = new Graphics();
    body.circle(0, 0, SIZES.player).fill({ color: COLORS.player });
    body.stroke({ color: 0x1a5c2a, width: 2 });
    this.playerGfx.addChild(body);

    // Olhos (indicam direção)
    const eyes = new Graphics();
    let ex1 = -5, ey1 = -5, ex2 = 5, ey2 = -5;
    if (this.playerDir === 'up') { ey1 = -8; ey2 = -8; }
    if (this.playerDir === 'left') { ex1 = -8; ex2 = -2; }
    if (this.playerDir === 'right') { ex1 = 2; ex2 = 8; }
    eyes.circle(ex1, ey1, 3).fill({ color: 0xffffff });
    eyes.circle(ex2, ey2, 3).fill({ color: 0xffffff });
    eyes.circle(ex1, ey1, 1.5).fill({ color: 0x000000 });
    eyes.circle(ex2, ey2, 1.5).fill({ color: 0x000000 });
    this.playerGfx.addChild(eyes);

    // Nome
    const name = new Text({
      text: 'Cauã',
      style: new TextStyle({ fontSize: 10, fill: '#ffffff', fontWeight: 'bold' }),
    });
    name.anchor.set(0.5);
    name.y = -SIZES.player - 10;
    this.playerGfx.addChild(name);
  }

  private buildHUD() {
    const style = new TextStyle({
      fontSize: 16,
      fill: '#ffffff',
      fontWeight: 'bold',
      fontFamily: 'Arial, sans-serif',
      dropShadow: { color: '#000000', blur: 2, distance: 1 } as any,
    });

    // Dinheiro
    this.hudMoney = new Text({ text: '$0', style });
    this.hudMoney.x = 12;
    this.hudMoney.y = 8;
    this.uiLayer.addChild(this.hudMoney);

    // Mochila
    this.hudBackpack = new Text({ text: 'Mochila: vazia', style: new TextStyle({ ...style, fontSize: 14 }) });
    this.hudBackpack.x = 12;
    this.hudBackpack.y = 30;
    this.uiLayer.addChild(this.hudBackpack);

    // Abates
    this.hudAbates = new Text({ text: 'Abates: 0', style: new TextStyle({ ...style, fontSize: 12, fill: '#aaaaaa' }) });
    this.hudAbates.x = 12;
    this.hudAbates.y = 50;
    this.uiLayer.addChild(this.hudAbates);

    // Satisfação
    this.hudSatisfacao = new Text({ text: '', style: new TextStyle({ ...style, fontSize: 12, fill: '#ffcc00' }) });
    this.hudSatisfacao.x = 12;
    this.hudSatisfacao.y = 68;
    this.uiLayer.addChild(this.hudSatisfacao);

    // Workers
    this.hudWorkers = new Text({ text: '', style: new TextStyle({ ...style, fontSize: 12, fill: '#aaddff' }) });
    this.hudWorkers.x = 12;
    this.hudWorkers.y = 86;
    this.uiLayer.addChild(this.hudWorkers);

    // Fase
    this.hudFase = new Text({ text: '', style: new TextStyle({ ...style, fontSize: 12, fill: '#ff88ff' }) });
    this.hudFase.x = 12;
    this.hudFase.y = 104;
    this.uiLayer.addChild(this.hudFase);
  }

  private setupInput() {
    // Hit area cobrindo tela inteira (para click-to-move)
    this.clickHitArea = new Graphics();
    this.clickHitArea.rect(0, 0, MAP.worldW, MAP.worldH).fill({ color: 0x000000, alpha: 0.001 });
    this.worldContainer.addChildAt(this.clickHitArea, 0);
    this.clickHitArea.zIndex = -1;

    this.input.setupClickToMove(this.clickHitArea, this.worldContainer);
    this.input.setupTouchJoystick(this.clickHitArea);
    this.uiLayer.addChild(this.input.getJoystickContainer());
  }

  // ─── Spawn ───

  private spawnAnimals() {
    for (let i = 0; i < MAX_ANIMALS; i++) {
      this.spawnOneAnimal();
    }
  }

  private spawnOneAnimal() {
    const x = 80 + Math.random() * (MAP.worldW - 160);
    const y = 60 + Math.random() * (MAP.forestH - 120);

    const container = new Container();

    // Corpo do animal
    const body = new Graphics();
    body.circle(0, 0, SIZES.animal).fill({ color: COLORS.animal });
    body.stroke({ color: 0x5c2a0a, width: 2 });
    container.addChild(body);

    // Olhinhos
    const eyes = new Graphics();
    eyes.circle(-4, -4, 2).fill({ color: 0xff0000 });
    eyes.circle(4, -4, 2).fill({ color: 0xff0000 });
    container.addChild(eyes);

    // HP bar
    const hpBar = new ProgressBar({
      width: 30, height: 4,
      fillColor: 0xff3333, bgColor: 0x333333,
      showText: false,
    });
    hpBar.setProgress(1); // começa cheia
    hpBar.x = -15;
    hpBar.y = -SIZES.animal - 10;
    container.addChild(hpBar);

    container.x = x;
    container.y = y;
    this.entityLayer.addChild(container);

    this.animals.push({
      gfx: container,
      x, y,
      hp: ANIMAL_HP,
      maxHp: ANIMAL_HP,
      alive: true,
      respawnTimer: 0,
      hpBar,
      wanderTimer: 1 + Math.random() * 3,
      wanderDx: 0,
      wanderDy: 0,
      homeX: x,
      homeY: y,
      hitFlash: 0,
      claimed: false,
    });
  }

  // ─── Update ───

  update(dt: number) {
    this.updateInput(dt);
    this.updatePlayer(dt);
    this.updateAnimals(dt);
    this.updateStations(dt);
    this.updateClients(dt);
    this.checkFaseComplete();
    this.updateWorkers(dt);
    this.updateHireZones();
    this.updateUpgradeZones();
    this.updateGroundItems(dt);
    this.updateCoins(dt);
    this.updateFloatingTexts(dt);
    this.updateCamera();
    this.updateHUD();
    this.updateStationVisuals();
  }

  private updateInput(dt: number) {
    this.input.update(this.playerX, this.playerY);
  }

  private updatePlayer(dt: number) {
    const state = this.input.getState();

    // Movimento
    if (state.moving) {
      this.playerX += state.dx * PLAYER_SPEED * dt;
      this.playerY += state.dy * PLAYER_SPEED * dt;

      // Clamp ao mundo
      this.playerX = Math.max(SIZES.player, Math.min(MAP.worldW - SIZES.player, this.playerX));
      this.playerY = Math.max(SIZES.player, Math.min(MAP.worldH - SIZES.player, this.playerY));

      // Direção visual
      if (Math.abs(state.dx) > Math.abs(state.dy)) {
        this.playerDir = state.dx > 0 ? 'right' : 'left';
      } else {
        this.playerDir = state.dy > 0 ? 'down' : 'up';
      }
      if (this.playerDir !== this.lastPlayerDir) {
        this.lastPlayerDir = this.playerDir;
        this.updatePlayerVisual();
      }
    }

    this.playerGfx.x = this.playerX;
    this.playerGfx.y = this.playerY;

    // Attack cooldown
    if (this.attackCooldown > 0) this.attackCooldown -= dt;

    // ─── Interações por proximidade ───
    this.checkProximityInteractions();
  }

  private checkProximityInteractions() {
    // 1. Pegar moedas
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      if (this.dist(this.playerX, this.playerY, c.x, c.y) < PROXIMITY_MONEY) {
        this.gs.money += CARNE_SELL_VALUE;
        this.spawnFloatingText(c.x, c.y, `+$${CARNE_SELL_VALUE}`, '#ffd700');
        this.itemLayer.removeChild(c.gfx);
        this.coins.splice(i, 1);
      }
    }

    // 2. Depositar carne crua na mesa do assador (lado esquerdo)
    if (this.gs.playerInventoryType === 'carne_crua' && this.gs.playerInventoryCount > 0) {
      if (this.dist(this.playerX, this.playerY, MAP.assador.entradaX, MAP.assador.y) < PROXIMITY_DEPOSIT) {
        const dropped = this.gs.playerDropAll();
        this.gs.depositCarneNaMesa(dropped.count);
        this.spawnFloatingText(MAP.assador.entradaX, MAP.assador.y - 30, `+${dropped.count} Crua`, '#ff6666');
      }
    }

    // 3. Depositar carne assada no balcão
    if (this.gs.playerInventoryType === 'carne_assada' && this.gs.playerInventoryCount > 0) {
      if (this.dist(this.playerX, this.playerY, MAP.balcaoVenda.x, MAP.balcaoVenda.y) < PROXIMITY_DEPOSIT) {
        const dropped = this.gs.playerDropAll();
        this.gs.depositCarneNoBalcao(dropped.count);
        this.spawnFloatingText(MAP.balcaoVenda.x, MAP.balcaoVenda.y - 20, `+${dropped.count} Assada`, '#ffaa00');
      }
    }

    // 4. Pegar carne assada da bancada (lado direito da mesa do assador)
    if (this.gs.bancadaCarne > 0 && !this.gs.isPlayerInventoryFull()) {
      if (this.gs.playerInventoryType === 'none' || this.gs.playerInventoryType === 'carne_assada') {
        if (this.dist(this.playerX, this.playerY, MAP.assador.saidaX, MAP.assador.y) < PROXIMITY_PICKUP) {
          const space = this.gs.bagPlayer - this.gs.playerInventoryCount;
          const toPickup = Math.min(this.gs.bancadaCarne, space);
          this.gs.bancadaCarne -= toPickup;
          this.gs.playerPickup('carne_assada', toPickup);
          this.spawnFloatingText(MAP.assador.saidaX, MAP.assador.y - 30, `Pegou ${toPickup} Assada`, '#ffaa00');
        }
      }
    }

    // 5. Auto-ataque em animais
    if (this.attackCooldown <= 0) {
      for (const a of this.animals) {
        if (!a.alive) continue;
        if (this.dist(this.playerX, this.playerY, a.x, a.y) < PROXIMITY_ATTACK) {
          this.attackAnimal(a);
          break;
        }
      }
    }

    // 6. Pegar itens do chão (carne crua)
    if (!this.gs.isPlayerInventoryFull()) {
      for (let i = this.groundItems.length - 1; i >= 0; i--) {
        const item = this.groundItems[i];
        if (this.dist(this.playerX, this.playerY, item.x, item.y) < PROXIMITY_PICKUP) {
          if (this.gs.playerInventoryType === 'none' || this.gs.playerInventoryType === item.type) {
            this.gs.playerPickup(item.type, 1);
            this.spawnFloatingText(item.x, item.y, '+1 Carne Crua', '#ff6666');
            this.itemLayer.removeChild(item.gfx);
            this.groundItems.splice(i, 1);
          }
        }
      }
    }
  }

  /** Dano em animal. setPlayerCooldown=true somente quando quem ataca é o Cauã. */
  private attackAnimal(animal: Animal, setPlayerCooldown = true) {
    animal.hp -= ATTACK_DAMAGE;
    animal.hitFlash = 0.15;
    if (setPlayerCooldown) this.attackCooldown = ATTACK_COOLDOWN;

    // Flash vermelho
    const body = animal.gfx.children[0] as Graphics;
    body.tint = 0xff0000;

    animal.hpBar.setProgress(animal.hp / animal.maxHp);

    if (animal.hp <= 0) {
      this.killAnimal(animal);
    }
  }

  private killAnimal(animal: Animal) {
    animal.alive = false;
    animal.gfx.visible = false;
    animal.respawnTimer = ANIMAL_RESPAWN;
    this.gs.abates++;

    // Drop carne crua
    this.spawnGroundItem(animal.x, animal.y, 'carne_crua');
    this.spawnFloatingText(animal.x, animal.y - 20, 'Abatido!', '#ff4444');
  }

  private spawnGroundItem(x: number, y: number, type: InventoryType) {
    const gfx = new Graphics();
    const color = type === 'carne_crua' ? COLORS.carneRaw : COLORS.carneCooked;
    gfx.circle(0, 0, SIZES.item).fill({ color });
    gfx.stroke({ color: 0x000000, width: 1 });
    gfx.x = x + (Math.random() - 0.5) * 20;
    gfx.y = y + (Math.random() - 0.5) * 20;
    this.itemLayer.addChild(gfx);

    this.groundItems.push({
      gfx,
      x: gfx.x,
      y: gfx.y,
      type,
      bobTimer: Math.random() * Math.PI * 2,
      claimed: false,
    });
  }

  private spawnCoin(x: number, y: number) {
    const gfx = new Graphics();
    gfx.circle(0, 0, SIZES.coin).fill({ color: COLORS.coin });
    gfx.stroke({ color: 0xb8860b, width: 1 });
    // $ sign
    const dollarSign = new Text({
      text: '$',
      style: new TextStyle({ fontSize: 8, fill: '#8b6914', fontWeight: 'bold' }),
    });
    dollarSign.anchor.set(0.5);
    gfx.addChild(dollarSign);

    gfx.x = x + (Math.random() - 0.5) * 30;
    gfx.y = y + (Math.random() - 0.5) * 10;
    this.itemLayer.addChild(gfx);

    this.coins.push({
      gfx,
      x: gfx.x,
      y: gfx.y,
      bobTimer: Math.random() * Math.PI * 2,
      claimed: false,
    });
  }

  // ─── Update Systems ───

  private updateAnimals(dt: number) {
    for (const a of this.animals) {
      if (!a.alive) {
        // Respawn timer
        a.respawnTimer -= dt;
        if (a.respawnTimer <= 0) {
          a.alive = true;
          a.hp = a.maxHp;
          a.claimed = false;
          a.hpBar.setProgress(1);
          a.x = a.homeX + (Math.random() - 0.5) * 60;
          a.y = a.homeY + (Math.random() - 0.5) * 60;
          a.x = Math.max(30, Math.min(MAP.worldW - 30, a.x));
          a.y = Math.max(30, Math.min(MAP.forestH - 30, a.y));
          a.gfx.visible = true;
          a.gfx.x = a.x;
          a.gfx.y = a.y;
        }
        continue;
      }

      // Hit flash recovery
      if (a.hitFlash > 0) {
        a.hitFlash -= dt;
        if (a.hitFlash <= 0) {
          const body = a.gfx.children[0] as Graphics;
          body.tint = 0xffffff;
        }
      }

      // Wander AI (automático)
      a.wanderTimer -= dt;
      if (a.wanderTimer <= 0) {
        a.wanderTimer = 2 + Math.random() * 3;
        const angle = Math.random() * Math.PI * 2;
        a.wanderDx = Math.cos(angle) * 30;
        a.wanderDy = Math.sin(angle) * 30;
      }

      // Mover lentamente (mais rápido se caçador contratado)
      const animalSpeed = this.gs.workerCacador > 0 ? 25 : 20;
      a.x += a.wanderDx / Math.max(1, Math.abs(a.wanderDx) + Math.abs(a.wanderDy)) * animalSpeed * dt;
      a.y += a.wanderDy / Math.max(1, Math.abs(a.wanderDx) + Math.abs(a.wanderDy)) * animalSpeed * dt;

      // Clamp à floresta
      a.x = Math.max(30, Math.min(MAP.worldW - 30, a.x));
      a.y = Math.max(30, Math.min(MAP.forestH - 30, a.y));

      a.gfx.x = a.x;
      a.gfx.y = a.y;
    }
  }

  private updateStations(dt: number) {
    this.gs.updateFogueira(dt);

    // Fogueira visual
    this.fogueiraBar.visible = this.gs.fogueiraCarne > 0;
    if (this.gs.fogueiraCarne > 0) {
      this.fogueiraBar.setProgress(1 - this.gs.fogueiraTimer / COOK_TIME);
    }

    // Animar chamas
    if (this.assadorFlames) {
      this.assadorFlames.scale.x = 0.9 + Math.sin(performance.now() / 200) * 0.1;
      this.assadorFlames.scale.y = 0.9 + Math.cos(performance.now() / 150) * 0.15;
    }
  }

  /** Velocidade dos clientes por fase */
  private getClientSpeed(): number {
    switch (this.gs.fase) {
      case 1:  return 72;   // base 80 * 0.9 (-10%)
      case 2:  return 88;   // base 80 * 1.1 (+10%)
      default: return 92;   // base 80 * 1.15 (+10% +5%)
    }
  }

  private getClientSpawnInterval(): number {
    let interval = CLIENT_SPAWN_BASE_INTERVAL;
    if (this.gs.workerCacador > 0) interval *= 0.75;
    if (this.gs.workerGarcom > 0) interval *= 0.75;
    return interval;
  }

  private updateClients(dt: number) {
    // Só spawna clientes quando há comida pronta NO BALCÃO (não na bancada)
    const hasFood = this.gs.balcaoVenda > 0;
    const maxClients = this.gs.fase === 1 ? Math.floor(MAX_CLIENTS_QUEUE * 0.8) : MAX_CLIENTS_QUEUE;

    // Spawn clientes — onda dinâmica
    const waitingCount = this.clients.filter(c => c.state === 'walking' || c.state === 'waiting').length;
    this.clientSpawnTimer -= dt;
    if (this.clientSpawnTimer <= 0 && waitingCount < maxClients && hasFood) {
      this.clientSpawnTimer = this.getClientSpawnInterval();
      this.spawnClient(waitingCount);
    }

    // Passo 1: Servir clientes em ORDEM DE FILA (primeiro da fila = prioridade)
    // Pula clientes claimed por garçom (serão servidos diretamente)
    for (const c of this.clients) {
      if (c.state !== 'waiting' || c.claimedByGarcom) continue;
      if (this.gs.balcaoVenda <= 0) break; // sem carne, ninguém mais será servido

      const value = this.gs.sellCarne();
      if (value > 0) {
        c.served = true;
        c.state = 'eating';
        c.timer = CLIENT_EAT_TIME;
        const body = c.gfx.children[0] as Graphics;
        body.tint = 0xffffff;
        this.spawnFloatingText(c.x, c.y - 20, 'Comprando!', '#daa520');
      }
    }

    // Passo 2: Update cada cliente (movimento, paciência, animação, cleanup)
    for (let i = this.clients.length - 1; i >= 0; i--) {
      const c = this.clients[i];

      switch (c.state) {
        case 'walking': {
          // Andar até a posição na fila (velocidade escala por fase)
          const dx = c.targetX - c.x;
          const speed = this.getClientSpeed();
          if (Math.abs(dx) > 5) {
            c.x += Math.sign(dx) * speed * dt;
          } else {
            c.x = c.targetX;
            c.state = 'waiting';
          }
          break;
        }

        case 'waiting': {
          // Paciência diminui enquanto espera
          c.patience -= dt;
          c.patienceBar.setProgress(Math.max(0, c.patience / c.maxPatience));

          // Mudar cor do corpo conforme paciência
          const pctPatience = c.patience / c.maxPatience;
          const body = c.gfx.children[0] as Graphics;
          if (pctPatience < 0.3) {
            body.tint = 0xff4444; // vermelho — impaciente
          } else if (pctPatience < 0.6) {
            body.tint = 0xffaa44; // laranja — inquieto
          } else {
            body.tint = 0xffffff; // normal
          }

          // Sem paciência — desistir
          if (c.patience <= 0) {
            c.served = false;
            c.state = 'leaving';
            body.tint = 0xff0000;
            this.gs.registerClientePerdido();
            this.spawnFloatingText(c.x, c.y - 20, 'Desistiu!', '#ff4444');
            c.patienceBar.visible = false;
          }
          break;
        }

        case 'eating':
          c.timer -= dt;
          if (c.timer <= 0) {
            // Calcular satisfação: quanto mais paciência restante, melhor (0-10)
            const satisfacao = Math.round((c.patience / c.maxPatience) * 10);
            this.gs.registerClienteAtendido(satisfacao);

            // Deixar moeda e sair
            this.spawnCoin(MAP.balcaoVenda.x, MAP.balcaoVenda.y + 30);

            const stars = satisfacao >= 8 ? '★★★' : satisfacao >= 5 ? '★★' : '★';
            this.spawnFloatingText(c.x, c.y - 20, `Vendeu! ${stars}`, '#ffd700');
            c.state = 'leaving';
            c.patienceBar.visible = false;
          }
          break;

        case 'leaving':
          c.x += 100 * dt;
          if (c.x > MAP.worldW + 50) {
            this.entityLayer.removeChild(c.gfx);
            this.clients.splice(i, 1);
            this.reindexClientQueue();
          }
          break;
      }

      c.gfx.x = c.x;
      c.gfx.y = c.y;
    }
  }

  /** Verifica se a fase foi completada */
  private checkFaseComplete() {
    if (this.faseJustAdvanced) return;
    if (this.gs.isFaseComplete()) {
      this.faseJustAdvanced = true;
      const faseAnterior = this.gs.fase;
      this.gs.advanceFase();
      this.spawnFloatingText(
        this.playerX, this.playerY - 60,
        `FASE ${faseAnterior} COMPLETA!`, '#ff88ff'
      );
      // Reset flag após breve delay para não disparar múltiplas vezes
      setTimeout(() => { this.faseJustAdvanced = false; }, 2000);
    }
  }

  /** Recalcula posições na fila dos clientes que ainda estão esperando */
  private reindexClientQueue() {
    let idx = 0;
    for (const c of this.clients) {
      if (c.state === 'walking' || c.state === 'waiting') {
        c.queueIndex = idx;
        c.targetX = MAP.balcaoVenda.x + idx * 25;
        idx++;
      }
    }
  }

  private spawnClient(queueIndex: number) {
    const y = MAP.balcaoVenda.y + 35;
    const x = MAP.worldW + 20; // entra pela direita
    const targetX = MAP.balcaoVenda.x + queueIndex * 25; // fila alinhada ao balcão

    const patience = CLIENT_PATIENCE;

    const container = new Container();

    // Corpo
    const body = new Graphics();
    body.circle(0, 0, SIZES.client).fill({ color: COLORS.client });
    body.stroke({ color: 0x8b6914, width: 2 });
    container.addChild(body);

    // Olhos
    const eyes = new Graphics();
    eyes.circle(-3, -3, 2).fill({ color: 0xffffff });
    eyes.circle(3, -3, 2).fill({ color: 0xffffff });
    eyes.circle(-3, -3, 1).fill({ color: 0x000000 });
    eyes.circle(3, -3, 1).fill({ color: 0x000000 });
    container.addChild(eyes);

    // Label
    const label = new Text({
      text: 'Cliente',
      style: new TextStyle({ fontSize: 9, fill: '#ffffff' }),
    });
    label.anchor.set(0.5);
    label.y = -SIZES.client - 16;
    container.addChild(label);

    // Barra de paciência
    const patienceBar = new ProgressBar({
      width: 24, height: 3,
      fillColor: 0x44ff44, bgColor: 0x333333,
      showText: false,
    });
    patienceBar.x = -12;
    patienceBar.y = -SIZES.client - 8;
    container.addChild(patienceBar);

    container.x = x;
    container.y = y;
    this.entityLayer.addChild(container);

    this.clients.push({
      gfx: container,
      x, y,
      state: 'walking',
      timer: 0,
      targetX,
      patience,
      maxPatience: patience,
      served: false,
      queueIndex,
      patienceBar,
      claimedByGarcom: false,
    });
  }

  private updateGroundItems(dt: number) {
    for (const item of this.groundItems) {
      item.bobTimer += dt * 3;
      item.gfx.y = item.y + Math.sin(item.bobTimer) * 2;
    }
  }

  private updateCoins(dt: number) {
    for (const coin of this.coins) {
      coin.bobTimer += dt * 4;
      coin.gfx.y = coin.y + Math.sin(coin.bobTimer) * 3;
    }
  }

  private updateFloatingTexts(dt: number) {
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.timer -= dt;
      ft.text.y -= ft.vy * dt;
      ft.text.alpha = Math.max(0, ft.timer / 1.5);

      if (ft.timer <= 0) {
        this.worldContainer.removeChild(ft.text);
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  private spawnFloatingText(x: number, y: number, message: string, color: string) {
    const text = new Text({
      text: message,
      style: new TextStyle({
        fontSize: 14,
        fill: color,
        fontWeight: 'bold',
        dropShadow: { color: '#000000', blur: 2, distance: 1 } as any,
      }),
    });
    text.anchor.set(0.5);
    text.x = x;
    text.y = y;
    text.zIndex = 50;
    this.worldContainer.addChild(text);

    this.floatingTexts.push({
      text,
      timer: 1.5,
      vy: 40,
    });
  }

  private updateCamera() {
    this.camera.setScreenSize(this.app.screen.width, this.app.screen.height);
    this.camera.follow(this.playerX, this.playerY, 60);
  }

  private updateHUD() {
    this.hudMoney.text = `$ ${this.gs.money}`;

    if (this.gs.playerInventoryType === 'none' || this.gs.playerInventoryCount === 0) {
      this.hudBackpack.text = 'Mochila: vazia';
      this.playerCarryText.text = '';
    } else {
      const typeName = this.gs.playerInventoryType === 'carne_crua' ? 'Carne Crua' : 'Carne Assada';
      this.hudBackpack.text = `Mochila: ${typeName} x${this.gs.playerInventoryCount}`;
      this.playerCarryText.text = `${typeName} x${this.gs.playerInventoryCount}`;
    }

    this.hudAbates.text = `Abates: ${this.gs.abates}`;

    // Satisfação
    const media = this.gs.getSatisfacaoMedia();
    if (media >= 0) {
      const totalClients = this.gs.clientesAtendidos + this.gs.clientesPerdidos;
      this.hudSatisfacao.text = `Satisfacao: ${media.toFixed(1)}/10 (${totalClients} clientes)`;
      // Cor muda conforme média
      if (media >= 7) this.hudSatisfacao.style.fill = '#44ff44';
      else if (media >= 4) this.hudSatisfacao.style.fill = '#ffcc00';
      else this.hudSatisfacao.style.fill = '#ff4444';
    } else {
      this.hudSatisfacao.text = '';
    }

    // Workers
    const wTotal = this.gs.workerCacador + this.gs.workerAjudante + this.gs.workerGarcom + this.gs.workerContador;
    if (wTotal > 0) {
      const parts: string[] = [];
      if (this.gs.workerCacador > 0) parts.push(`Cac:${this.gs.workerCacador}`);
      if (this.gs.workerAjudante > 0) parts.push(`Aju:${this.gs.workerAjudante}`);
      if (this.gs.workerGarcom > 0) parts.push(`Gar:${this.gs.workerGarcom}`);
      if (this.gs.workerContador > 0) parts.push(`Con:${this.gs.workerContador}`);
      this.hudWorkers.text = `Workers: ${parts.join(' ')}`;
    } else {
      this.hudWorkers.text = '';
    }

    // Fase (duas linhas: "Fase X" + stats indentados)
    const faseMedia = this.gs.getFaseSatisfacaoMedia();
    const faseMediaStr = faseMedia >= 0 ? faseMedia.toFixed(1) : '-';
    this.hudFase.text = `Fase ${this.gs.fase}\n  Servidos: ${this.gs.faseAtendidos}/50 | Satisfacao: ${faseMediaStr}/10`;
  }

  private updateStationVisuals() {
    // Mesa do assador — carne crua
    this.mesaCarneText.text = this.gs.depositoCarne > 0 ? `Crua: ${this.gs.depositoCarne}` : '';

    // Bancada — carne assada (saída da fogueira)
    this.bancadaCarneText.text = this.gs.bancadaCarne > 0 ? `Assada: ${this.gs.bancadaCarne}` : '';

    // Balcão — carne à venda
    this.balcaoCarneText.text = this.gs.balcaoVenda > 0 ? `Venda: ${this.gs.balcaoVenda}` : '';
  }

  // ─── Upgrade Zones (Bag) ───

  private buildUpgradeZones() {
    const configs: { upgradeType: 'player' | 'ajudante' | 'garcom'; x: number; y: number; minFase: number; color: number; labelStr: string }[] = [
      { upgradeType: 'player',   x: 400, y: 860, minFase: 2, color: COLORS.player,         labelStr: 'Bag Cauã' },
      { upgradeType: 'ajudante', x: 550, y: 860, minFase: 3, color: COLORS.workerAjudante,  labelStr: 'Bag Ajudante' },
      { upgradeType: 'garcom',   x: 700, y: 860, minFase: 3, color: COLORS.workerGarcom,    labelStr: 'Bag Garçom' },
    ];

    for (const cfg of configs) {
      const container = new Container();
      container.x = cfg.x;
      container.y = cfg.y;
      container.visible = this.gs.fase >= cfg.minFase;

      const bg = new Graphics();
      bg.roundRect(-24, -24, 48, 48, 6);
      bg.fill({ color: cfg.color, alpha: 0.3 });
      bg.stroke({ color: cfg.color, width: 2 });
      container.addChild(bg);

      const icon = new Text({
        text: '🎒',
        style: new TextStyle({ fontSize: 18 }),
      });
      icon.anchor.set(0.5);
      container.addChild(icon);

      const labelText = new Text({
        text: cfg.labelStr,
        style: new TextStyle({ fontSize: 9, fill: '#ffffff', fontWeight: 'bold' }),
      });
      labelText.anchor.set(0.5);
      labelText.y = 34;
      container.addChild(labelText);

      const priceText = new Text({
        text: `$${BAG_UPGRADE_COST}`,
        style: new TextStyle({ fontSize: 10, fill: '#ffcc00' }),
      });
      priceText.anchor.set(0.5);
      priceText.y = 46;
      container.addChild(priceText);

      const bagSize = cfg.upgradeType === 'player' ? this.gs.bagPlayer
        : cfg.upgradeType === 'ajudante' ? this.gs.bagAjudante : this.gs.bagGarcom;
      const capacityText = new Text({
        text: `Cap: ${bagSize}`,
        style: new TextStyle({ fontSize: 8, fill: '#aaaaaa' }),
      });
      capacityText.anchor.set(0.5);
      capacityText.y = -34;
      container.addChild(capacityText);

      this.stationLayer.addChild(container);

      this.upgradeZones.push({
        gfx: container,
        upgradeType: cfg.upgradeType,
        x: cfg.x,
        y: cfg.y,
        minFase: cfg.minFase,
        labelText,
        priceText,
        capacityText,
        playerInside: false,
      });
    }
  }

  private updateUpgradeZones() {
    for (const zone of this.upgradeZones) {
      zone.gfx.visible = this.gs.fase >= zone.minFase;
      if (!zone.gfx.visible) continue;

      const inside = this.dist(this.playerX, this.playerY, zone.x, zone.y) < 40;

      if (inside && !zone.playerInside) {
        zone.playerInside = true;
        if (this.gs.upgradeBag(zone.upgradeType)) {
          const bagSize = zone.upgradeType === 'player' ? this.gs.bagPlayer
            : zone.upgradeType === 'ajudante' ? this.gs.bagAjudante : this.gs.bagGarcom;
          zone.capacityText.text = `Cap: ${bagSize}`;
          this.spawnFloatingText(zone.x, zone.y - 30, `Bag +1 (${bagSize})`, '#44ff44');
        }
      } else if (!inside) {
        zone.playerInside = false;
      }

      const bagSize = zone.upgradeType === 'player' ? this.gs.bagPlayer
        : zone.upgradeType === 'ajudante' ? this.gs.bagAjudante : this.gs.bagGarcom;
      zone.capacityText.text = `Cap: ${bagSize}`;
    }
  }

  // ─── Hire Zones ───

  private buildHireZones() {
    const configs: { type: WorkerType; color: number; icon: string; label: string; cost: number }[] = [
      { type: 'cacador',  color: COLORS.workerCacador,  icon: '🗡', label: 'Caçador',  cost: WORKER_COST },
      { type: 'ajudante', color: COLORS.workerAjudante, icon: '🔥', label: 'Ajudante', cost: WORKER_COST },
      { type: 'garcom',   color: COLORS.workerGarcom,   icon: '🍽', label: 'Garçom',   cost: WORKER_COST },
      { type: 'contador', color: COLORS.workerContador,  icon: '💰', label: 'Contador', cost: CONTADOR_COST },
    ];

    for (const cfg of configs) {
      const pos = MAP.hireZones[cfg.type];
      const hired = this.gs.getWorkerCount(cfg.type) >= this.gs.getMaxWorkers(cfg.type);

      const container = new Container();
      container.x = pos.x;
      container.y = pos.y;

      // Quadrado 48x48
      const bg = new Graphics();
      bg.roundRect(-24, -24, 48, 48, 6);
      bg.fill({ color: cfg.color, alpha: 0.3 });
      bg.stroke({ color: cfg.color, width: 2 });
      container.addChild(bg);

      // Ícone no centro
      const icon = new Text({
        text: cfg.icon,
        style: new TextStyle({ fontSize: 20 }),
      });
      icon.anchor.set(0.5);
      container.addChild(icon);

      // Label abaixo
      const labelText = new Text({
        text: hired ? 'Contratado! ✓' : cfg.label,
        style: new TextStyle({
          fontSize: 10,
          fill: hired ? '#44ff44' : '#ffffff',
          fontWeight: 'bold',
        }),
      });
      labelText.anchor.set(0.5);
      labelText.y = 34;
      container.addChild(labelText);

      // Preço abaixo do label
      const priceText = new Text({
        text: hired ? '' : `$${cfg.cost}`,
        style: new TextStyle({ fontSize: 10, fill: '#ffcc00' }),
      });
      priceText.anchor.set(0.5);
      priceText.y = 46;
      container.addChild(priceText);

      this.stationLayer.addChild(container);

      this.hireZones.push({
        gfx: container,
        type: cfg.type,
        x: pos.x,
        y: pos.y,
        hired,
        cost: cfg.cost,
        labelText,
        priceText,
      });
    }
  }

  private getWorkerName(type: WorkerType): string {
    switch (type) {
      case 'cacador':  return 'Caçador';
      case 'ajudante': return 'Ajudante';
      case 'garcom':   return 'Garçom';
      case 'contador': return 'Contador';
    }
  }

  private updateHireZones() {
    for (const zone of this.hireZones) {
      const count = this.gs.getWorkerCount(zone.type);
      const max = this.gs.getMaxWorkers(zone.type);

      // Fase-locked: max = 0
      if (max === 0) {
        zone.labelText.text = `${this.getWorkerName(zone.type)} (Fase 2)`;
        zone.labelText.style.fill = '#888888';
        zone.priceText.text = '';
        continue;
      }

      const allHired = count >= max;

      // Sync visual com estado real (detecta novas vagas ao avançar de fase)
      if (allHired !== zone.hired) {
        zone.hired = allHired;
        if (allHired) {
          zone.labelText.text = 'Contratado! ✓';
          zone.labelText.style.fill = '#44ff44';
          zone.priceText.text = '';
        } else {
          zone.labelText.text = `${this.getWorkerName(zone.type)} +1`;
          zone.labelText.style.fill = '#ffffff';
          zone.priceText.text = `$${zone.cost}`;
        }
      }

      if (zone.hired) continue;

      // Proximidade do player — compra automática
      if (this.dist(this.playerX, this.playerY, zone.x, zone.y) < 40) {
        if (this.gs.canHireWorker(zone.type)) {
          if (this.gs.hireWorker(zone.type)) {
            zone.hired = count + 1 >= max;
            if (zone.hired) {
              zone.labelText.text = 'Contratado! ✓';
              zone.labelText.style.fill = '#44ff44';
              zone.priceText.text = '';
            }

            // Atualizar visual do quadrado
            const bg = zone.gfx.children[0] as Graphics;
            const color = zone.type === 'cacador' ? COLORS.workerCacador
              : zone.type === 'ajudante' ? COLORS.workerAjudante
              : COLORS.workerGarcom;
            bg.clear();
            bg.roundRect(-24, -24, 48, 48, 6);
            bg.fill({ color, alpha: 0.6 });
            bg.stroke({ color: 0x44ff44, width: 2 });

            this.spawnWorkerNPC(zone.type);
            this.spawnFloatingText(zone.x, zone.y - 30, `${this.getWorkerName(zone.type)} contratado!`, '#44ff44');
          }
        }
      }
    }
  }

  // ─── Worker NPCs ───

  private spawnWorkerNPC(type: WorkerType): WorkerNPC {
    const color = type === 'cacador' ? COLORS.workerCacador
      : type === 'ajudante' ? COLORS.workerAjudante
      : type === 'garcom' ? COLORS.workerGarcom
      : COLORS.workerContador;

    const container = new Container();

    // Corpo
    const body = new Graphics();
    body.circle(0, 0, 14).fill({ color });
    body.stroke({ color: 0x222222, width: 2 });
    container.addChild(body);

    // Olhos
    const eyes = new Graphics();
    eyes.circle(-4, -4, 2).fill({ color: 0xffffff });
    eyes.circle(4, -4, 2).fill({ color: 0xffffff });
    eyes.circle(-4, -4, 1).fill({ color: 0x000000 });
    eyes.circle(4, -4, 1).fill({ color: 0x000000 });
    container.addChild(eyes);

    // Nome
    const nameLabel = this.getWorkerName(type);
    const name = new Text({
      text: nameLabel,
      style: new TextStyle({ fontSize: 9, fill: '#ffffff', fontWeight: 'bold' }),
    });
    name.anchor.set(0.5);
    name.y = -20;
    container.addChild(name);

    // Texto do que carrega
    const carryText = new Text({
      text: '',
      style: new TextStyle({ fontSize: 8, fill: '#ffcc00', fontWeight: 'bold' }),
    });
    carryText.anchor.set(0.5);
    carryText.y = -30;
    container.addChild(carryText);

    // Texto de estado (ex: "Caçando...", "Buscando carne...")
    const stateColor = type === 'cacador' ? '#ff8888'
      : type === 'ajudante' ? '#88ffcc'
      : type === 'garcom' ? '#88bbff' : '#cc99ff';
    const stateText = new Text({
      text: '',
      style: new TextStyle({ fontSize: 7, fill: stateColor }),
    });
    stateText.anchor.set(0.5);
    stateText.y = 16;
    container.addChild(stateText);

    // Posição inicial: perto da hire zone do tipo
    const hirePos = MAP.hireZones[type];
    container.x = hirePos.x;
    container.y = hirePos.y - 40;

    this.entityLayer.addChild(container);

    const worker: WorkerNPC = {
      gfx: container,
      type,
      x: container.x,
      y: container.y,
      state: 'idle',
      stateTimer: 0.5,
      targetX: 0,
      targetY: 0,
      carrying: 0,
      carryText,
      stateText,
      targetAnimal: null,
      targetItem: null,
      targetClient: null,
      targetCoin: null,
      attackCooldown: 0,
    };

    this.workers.push(worker);
    return worker;
  }

  private restoreWorkers() {
    for (let i = 0; i < this.gs.workerCacador; i++) this.spawnWorkerNPC('cacador');
    for (let i = 0; i < this.gs.workerAjudante; i++) this.spawnWorkerNPC('ajudante');
    for (let i = 0; i < this.gs.workerGarcom; i++) this.spawnWorkerNPC('garcom');
    for (let i = 0; i < this.gs.workerContador; i++) this.spawnWorkerNPC('contador');
  }

  private updateWorkers(dt: number) {
    for (const w of this.workers) {
      switch (w.type) {
        case 'cacador': this.updateWorkerCacador(w, dt); break;
        case 'ajudante': this.updateWorkerAjudante(w, dt); break;
        case 'garcom': this.updateWorkerGarcom(w, dt); break;
        case 'contador': this.updateWorkerContador(w, dt); break;
      }

      // Sync visual
      w.gfx.x = w.x;
      w.gfx.y = w.y;

      // Carry text
      if (w.carrying > 0) {
        if (w.type === 'contador') {
          w.carryText.text = `$${w.carrying}`;
        } else {
          const label = w.type === 'garcom' ? 'Assada' : 'Crua';
          w.carryText.text = `${label} x${w.carrying}`;
        }
      } else {
        w.carryText.text = '';
      }

      // State text — mostra o que o worker está fazendo
      w.stateText.text = this.getWorkerStateLabel(w);
    }
  }

  private getWorkerStateLabel(w: WorkerNPC): string {
    switch (w.type) {
      case 'cacador':
        switch (w.state) {
          case 'idle': case 'cooldown': return 'Esperando...';
          case 'seeking': return 'Indo caçar';
          case 'attacking': return 'Atacando!';
          default: return '';
        }
      case 'ajudante':
        switch (w.state) {
          case 'idle': return 'Esperando...';
          case 'seeking_meat': return 'Buscando carne';
          case 'picking_up': return 'Pegando';
          case 'walking_to_assador': return 'Levando ao assador';
          case 'depositing': return 'Depositando';
          default: return '';
        }
      case 'garcom':
        switch (w.state) {
          case 'idle': return 'Esperando...';
          case 'walking_to_assador': return 'Indo pegar assada';
          case 'picking_up': return 'Pegando';
          case 'walking_to_client': return 'Servindo cliente';
          case 'serving': return 'Entregando!';
          case 'returning_to_assador': return 'Voltando ao assador';
          case 'walking_to_balcao': return 'Levando ao balcão';
          case 'depositing': return 'Depositando';
          default: return '';
        }
      case 'contador':
        switch (w.state) {
          case 'idle': return 'Esperando...';
          case 'seeking_coin': return 'Buscando moeda';
          case 'picking_up': return 'Pegando';
          case 'walking_to_banco': return 'Levando ao banco';
          case 'depositing': return 'Depositando';
          default: return '';
        }
    }
  }

  // ─── Caçador AI ───

  private updateWorkerCacador(w: WorkerNPC, dt: number) {
    switch (w.state) {
      case 'idle': {
        w.stateTimer -= dt;
        if (w.stateTimer <= 0) {
          const target = this.findNearestAliveAnimal(w.x, w.y);
          if (target) {
            target.claimed = true;
            w.targetAnimal = target;
            w.targetX = target.x;
            w.targetY = target.y;
            w.state = 'seeking';
          } else {
            w.stateTimer = 0.5; // retry
          }
        }
        break;
      }

      case 'seeking': {
        if (!w.targetAnimal || !w.targetAnimal.alive) {
          // Target morreu ou sumiu
          if (w.targetAnimal) w.targetAnimal.claimed = false;
          w.targetAnimal = null;
          w.state = 'idle';
          w.stateTimer = 0.3;
          break;
        }

        // Atualizar destino (animal se move)
        w.targetX = w.targetAnimal.x;
        w.targetY = w.targetAnimal.y;

        const arrived = this.moveToward(w, dt, CACADOR_SPEED, 30);
        if (arrived) {
          w.state = 'attacking';
          w.attackCooldown = 0;
        }
        break;
      }

      case 'attacking': {
        if (!w.targetAnimal || !w.targetAnimal.alive) {
          if (w.targetAnimal) w.targetAnimal.claimed = false;
          w.targetAnimal = null;
          w.state = 'cooldown';
          w.stateTimer = 1;
          break;
        }

        // Ficar perto do animal
        w.targetX = w.targetAnimal.x;
        w.targetY = w.targetAnimal.y;
        this.moveToward(w, dt, CACADOR_SPEED * 0.5, 25);

        w.attackCooldown -= dt;
        if (w.attackCooldown <= 0) {
          w.attackCooldown = 0.5;
          this.attackAnimal(w.targetAnimal, false);

          if (!w.targetAnimal.alive) {
            w.targetAnimal.claimed = false;
            w.targetAnimal = null;
            w.state = 'cooldown';
            w.stateTimer = 1;
          }
        }
        break;
      }

      case 'cooldown': {
        w.stateTimer -= dt;
        if (w.stateTimer <= 0) {
          w.state = 'idle';
          w.stateTimer = 0.5;
        }
        break;
      }

      default:
        w.state = 'idle';
        w.stateTimer = 0.5;
    }
  }

  // ─── Ajudante AI ───

  private updateWorkerAjudante(w: WorkerNPC, dt: number) {
    switch (w.state) {
      case 'idle': {
        w.stateTimer -= dt;
        if (w.stateTimer <= 0) {
          const item = this.findNearestGroundItem(w.x, w.y, 'carne_crua');
          if (item) {
            item.claimed = true;
            w.targetItem = item;
            w.targetX = item.x;
            w.targetY = item.y;
            w.state = 'seeking_meat';
          } else {
            w.stateTimer = 0.3;
          }
        }
        break;
      }

      case 'seeking_meat': {
        if (!w.targetItem || !this.groundItems.includes(w.targetItem)) {
          // Item desapareceu (player pegou)
          if (w.targetItem) w.targetItem.claimed = false;
          w.targetItem = null;
          w.state = 'idle';
          w.stateTimer = 0.3;
          break;
        }

        const arrived = this.moveToward(w, dt, WORKER_SPEED, 15);
        if (arrived) {
          w.state = 'picking_up';
          w.stateTimer = 0;
        }
        break;
      }

      case 'picking_up': {
        if (w.targetItem && this.groundItems.includes(w.targetItem)) {
          // Remover item do chão
          const idx = this.groundItems.indexOf(w.targetItem);
          this.itemLayer.removeChild(w.targetItem.gfx);
          this.groundItems.splice(idx, 1);
          w.carrying++;
        }
        w.targetItem = null;

        // Se bag tem espaço, procura mais itens antes de depositar
        if (w.carrying < this.gs.bagAjudante) {
          const nextItem = this.findNearestGroundItem(w.x, w.y, 'carne_crua');
          if (nextItem) {
            nextItem.claimed = true;
            w.targetItem = nextItem;
            w.targetX = nextItem.x;
            w.targetY = nextItem.y;
            w.state = 'seeking_meat';
            break;
          }
        }

        // Bag cheia ou sem mais itens → depositar
        if (w.carrying > 0) {
          w.targetX = MAP.assador.entradaX;
          w.targetY = MAP.assador.y;
          w.state = 'walking_to_assador';
        } else {
          w.state = 'idle';
          w.stateTimer = 0.3;
        }
        break;
      }

      case 'walking_to_assador': {
        const arrived = this.moveToward(w, dt, WORKER_SPEED, 15);
        if (arrived) {
          w.state = 'depositing';
          w.stateTimer = 0;
        }
        break;
      }

      case 'depositing': {
        if (w.carrying > 0) {
          this.gs.depositCarneNaMesa(w.carrying);
          this.spawnFloatingText(MAP.assador.entradaX, MAP.assador.y - 30, `+${w.carrying} Crua`, '#ff6666');
          w.carrying = 0;
        }
        w.state = 'idle';
        w.stateTimer = 0.3;
        break;
      }

      default:
        w.state = 'idle';
        w.stateTimer = 0.3;
    }
  }

  // ─── Garçom AI ───

  private updateWorkerGarcom(w: WorkerNPC, dt: number) {
    switch (w.state) {
      case 'idle': {
        w.stateTimer -= dt;
        if (w.stateTimer <= 0) {
          if (this.gs.bancadaCarne > 0) {
            w.targetX = MAP.assador.saidaX;
            w.targetY = MAP.assador.y;
            w.state = 'walking_to_assador';
          } else if (this.dist(w.x, w.y, MAP.assador.saidaX + 15, MAP.assador.y) > 50) {
            // Se longe do assador, volta para esperar lá
            w.targetX = MAP.assador.saidaX + 15;
            w.targetY = MAP.assador.y;
            w.state = 'returning_to_assador';
          } else {
            w.stateTimer = 0.3;
          }
        }
        break;
      }

      case 'walking_to_assador': {
        const arrived = this.moveToward(w, dt, WORKER_SPEED, 15);
        if (arrived) {
          w.state = 'picking_up';
          w.stateTimer = 0;
        }
        break;
      }

      case 'picking_up': {
        if (this.gs.bancadaCarne > 0) {
          const toPickup = Math.min(this.gs.bancadaCarne, this.gs.bagGarcom);
          this.gs.bancadaCarne -= toPickup;
          w.carrying = toPickup;
          this.spawnFloatingText(MAP.assador.saidaX, MAP.assador.y - 30, `Pegou ${toPickup} Assada`, '#ffaa00');
        }

        if (w.carrying > 0) {
          // Procura 1o cliente 'waiting' sem claim (FIFO)
          const client = this.findFirstWaitingClient();
          if (client) {
            client.claimedByGarcom = true;
            w.targetClient = client;
            w.targetX = client.x;
            w.targetY = client.y;
            w.state = 'walking_to_client';
          } else {
            // Fallback: deposita no balcão
            w.targetX = MAP.balcaoVenda.x;
            w.targetY = MAP.balcaoVenda.y;
            w.state = 'walking_to_balcao';
          }
        } else {
          // Não conseguiu pegar (outro pegou antes)
          w.state = 'idle';
          w.stateTimer = 0.3;
        }
        break;
      }

      case 'walking_to_client': {
        // Verificar se cliente ainda existe e está esperando
        if (!w.targetClient || !this.clients.includes(w.targetClient) ||
            (w.targetClient.state !== 'waiting' && w.targetClient.state !== 'walking')) {
          // Cliente sumiu/desistiu — procurar outro
          if (w.targetClient) w.targetClient.claimedByGarcom = false;
          w.targetClient = null;

          const nextClient = this.findFirstWaitingClient();
          if (nextClient) {
            nextClient.claimedByGarcom = true;
            w.targetClient = nextClient;
            w.targetX = nextClient.x;
            w.targetY = nextClient.y;
          } else {
            // Fallback: balcão
            w.targetX = MAP.balcaoVenda.x;
            w.targetY = MAP.balcaoVenda.y;
            w.state = 'walking_to_balcao';
            break;
          }
        }

        // Atualizar destino (cliente pode se mover na fila)
        w.targetX = w.targetClient!.x;
        w.targetY = w.targetClient!.y;

        const arrived = this.moveToward(w, dt, WORKER_SPEED, 20);
        if (arrived) {
          w.state = 'serving';
          w.stateTimer = 0;
        }
        break;
      }

      case 'serving': {
        const client = w.targetClient;
        if (client && this.clients.includes(client) && client.state === 'waiting') {
          // Servir diretamente
          client.served = true;
          client.state = 'eating';
          client.timer = CLIENT_EAT_TIME;
          client.claimedByGarcom = false;
          const body = client.gfx.children[0] as Graphics;
          body.tint = 0xffffff;
          this.spawnFloatingText(client.x, client.y - 20, 'Servido!', '#44ff44');
          w.carrying--;
        } else if (client) {
          client.claimedByGarcom = false;
        }

        w.targetClient = null;

        // Se ainda tem assada, procura próximo cliente
        if (w.carrying > 0) {
          const nextClient = this.findFirstWaitingClient();
          if (nextClient) {
            nextClient.claimedByGarcom = true;
            w.targetClient = nextClient;
            w.targetX = nextClient.x;
            w.targetY = nextClient.y;
            w.state = 'walking_to_client';
          } else {
            // Sem clientes, deposita o restante no balcão
            w.targetX = MAP.balcaoVenda.x;
            w.targetY = MAP.balcaoVenda.y;
            w.state = 'walking_to_balcao';
          }
        } else {
          // Tudo entregue, volta ao assador
          w.targetX = MAP.assador.saidaX + 15;
          w.targetY = MAP.assador.y;
          w.state = 'returning_to_assador';
        }
        break;
      }

      case 'walking_to_balcao': {
        const arrived = this.moveToward(w, dt, WORKER_SPEED, 15);
        if (arrived) {
          w.state = 'depositing';
          w.stateTimer = 0;
        }
        break;
      }

      case 'depositing': {
        if (w.carrying > 0) {
          this.gs.depositCarneNoBalcao(w.carrying);
          this.spawnFloatingText(MAP.balcaoVenda.x, MAP.balcaoVenda.y - 20, `+${w.carrying} Assada`, '#ffaa00');
          w.carrying = 0;
        }
        // Volta ao assador para esperar o próximo
        w.targetX = MAP.assador.saidaX + 15;
        w.targetY = MAP.assador.y;
        w.state = 'returning_to_assador';
        break;
      }

      case 'returning_to_assador': {
        // Se carne apareceu enquanto volta, redireciona para pegar
        if (this.gs.bancadaCarne > 0) {
          w.targetX = MAP.assador.saidaX;
          w.targetY = MAP.assador.y;
          w.state = 'walking_to_assador';
          break;
        }
        const arrived = this.moveToward(w, dt, WORKER_SPEED, 15);
        if (arrived) {
          w.state = 'idle';
          w.stateTimer = 0.3;
        }
        break;
      }

      default:
        w.state = 'idle';
        w.stateTimer = 0.3;
    }
  }

  // ─── Contador AI ───

  private updateWorkerContador(w: WorkerNPC, dt: number) {
    switch (w.state) {
      case 'idle': {
        w.stateTimer -= dt;
        if (w.stateTimer <= 0) {
          const coin = this.findNearestCoin(w.x, w.y);
          if (coin) {
            coin.claimed = true;
            w.targetCoin = coin;
            w.targetX = coin.x;
            w.targetY = coin.y;
            w.state = 'seeking_coin';
          } else {
            w.stateTimer = 0.5;
          }
        }
        break;
      }

      case 'seeking_coin': {
        if (!w.targetCoin || !this.coins.includes(w.targetCoin)) {
          // Moeda sumiu (player pegou)
          if (w.targetCoin) w.targetCoin.claimed = false;
          w.targetCoin = null;
          w.state = 'idle';
          w.stateTimer = 0.3;
          break;
        }

        w.targetX = w.targetCoin.x;
        w.targetY = w.targetCoin.y;

        const arrived = this.moveToward(w, dt, WORKER_SPEED, 15);
        if (arrived) {
          w.state = 'picking_up';
          w.stateTimer = 0;
        }
        break;
      }

      case 'picking_up': {
        if (w.targetCoin && this.coins.includes(w.targetCoin)) {
          const idx = this.coins.indexOf(w.targetCoin);
          this.itemLayer.removeChild(w.targetCoin.gfx);
          this.coins.splice(idx, 1);
          w.carrying = CARNE_SELL_VALUE;
          this.spawnFloatingText(w.x, w.y - 20, `Pegou $${CARNE_SELL_VALUE}`, '#ffd700');
        }
        w.targetCoin = null;
        w.targetX = MAP.banco.x;
        w.targetY = MAP.banco.y;
        w.state = 'walking_to_banco';
        break;
      }

      case 'walking_to_banco': {
        const arrived = this.moveToward(w, dt, WORKER_SPEED, 20);
        if (arrived) {
          w.state = 'depositing';
          w.stateTimer = 0;
        }
        break;
      }

      case 'depositing': {
        if (w.carrying > 0) {
          this.gs.money += w.carrying;
          this.spawnFloatingText(MAP.banco.x, MAP.banco.y - 30, `+$${w.carrying}`, '#ffd700');
          w.carrying = 0;
        }
        w.state = 'idle';
        w.stateTimer = 0.3;
        break;
      }

      default:
        w.state = 'idle';
        w.stateTimer = 0.5;
    }
  }

  /** Encontra primeiro cliente 'waiting' sem claim (FIFO) */
  private findFirstWaitingClient(): Client | null {
    for (const c of this.clients) {
      if (c.state === 'waiting' && !c.claimedByGarcom) return c;
    }
    return null;
  }

  // ─── Worker Helpers ───

  /** Move worker toward its targetX/targetY. Returns true when within threshold. */
  private moveToward(w: WorkerNPC, dt: number, speed: number, threshold: number): boolean {
    const dx = w.targetX - w.x;
    const dy = w.targetY - w.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < threshold) return true;

    const factor = speed * dt / dist;
    w.x += dx * factor;
    w.y += dy * factor;

    // Clamp ao mundo
    w.x = Math.max(14, Math.min(MAP.worldW - 14, w.x));
    w.y = Math.max(14, Math.min(MAP.worldH - 14, w.y));
    return false;
  }

  private findNearestAliveAnimal(fromX: number, fromY: number): Animal | null {
    let best: Animal | null = null;
    let bestDist = Infinity;
    for (const a of this.animals) {
      if (!a.alive || a.claimed) continue;
      const d = this.dist(fromX, fromY, a.x, a.y);
      if (d < bestDist) {
        bestDist = d;
        best = a;
      }
    }
    return best;
  }

  private findNearestCoin(fromX: number, fromY: number): CoinItem | null {
    let best: CoinItem | null = null;
    let bestDist = Infinity;
    for (const coin of this.coins) {
      if (coin.claimed) continue;
      const d = this.dist(fromX, fromY, coin.x, coin.y);
      if (d < bestDist) {
        bestDist = d;
        best = coin;
      }
    }
    return best;
  }

  private findNearestGroundItem(fromX: number, fromY: number, type: InventoryType): GroundItem | null {
    let best: GroundItem | null = null;
    let bestDist = Infinity;
    for (const item of this.groundItems) {
      if (item.type !== type || item.claimed) continue;
      const d = this.dist(fromX, fromY, item.x, item.y);
      if (d < bestDist) {
        bestDist = d;
        best = item;
      }
    }
    return best;
  }

  // ─── Helpers ───

  private dist(x1: number, y1: number, x2: number, y2: number): number {
    const dx = x1 - x2;
    const dy = y1 - y2;
    return Math.sqrt(dx * dx + dy * dy);
  }
}
