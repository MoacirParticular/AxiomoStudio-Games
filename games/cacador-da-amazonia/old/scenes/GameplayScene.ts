import { Application, Graphics, Text, TextStyle, Container } from 'pixi.js';
import { Scene } from '@shared/engine/SceneManager';
import { Button } from '@shared/ui/Button';
import { ProgressBar } from '@shared/ui/ProgressBar';
import { Panel } from '@shared/ui/Panel';
import { GameState, ZONE_COSTS, BUILDINGS, BuildingConfig, WorkerType, WORKER_CONFIGS, FOGUEIRA_COOK_TIME, UPGRADE_CONFIGS, UpgradeConfig, CAMP_LEVELS, RESTAURANT_CONFIG } from '../GameState';
import { PHASES, Animal } from '../config/phases';
import { formatMoney } from '@shared/utils/NumberFormatter';
import { drawPerson, drawAnimalShape, drawTreeShape } from '../utils/drawing';
import { InputManager } from '../systems/InputManager';
import { CameraSystem } from '../systems/CameraSystem';

// ─── CONSTANTS ─────────────────────────────────
const PROXIMITY_PICKUP = 30;      // distance to auto-pickup ground items
const PROXIMITY_DEPOSIT = 40;     // distance to auto-deposit at deposito/bancada
const PROXIMITY_ATTACK = 50;      // distance to auto-attack animals
const PROXIMITY_MONEY = 25;       // distance to auto-collect money
const PROXIMITY_CHOP = 45;        // distance to auto-chop trees
const DEPOSIT_INTERVAL = 0.3;     // seconds between depositing each item
const WORLD_W_FACTOR = 1.8;       // world width = screen * factor
const WORLD_H_FACTOR = 1.5;       // world height = screen * factor
const PLAYER_SPEED = 150;

// ─── FLOATING TEXT ──────────────────────────────
class FloatingText extends Container {
  private life: number;
  private maxLife: number;
  private vy: number;

  constructor(text: string, color: string, x: number, y: number, life = 1.5) {
    super();
    this.x = x;
    this.y = y;
    this.maxLife = life;
    this.life = life;
    this.vy = -50;
    const txt = new Text({
      text,
      style: new TextStyle({
        fontSize: 15, fontFamily: 'Arial', fontWeight: 'bold', fill: color,
        dropShadow: { color: '#000000', blur: 2, distance: 1 },
      }),
    });
    txt.anchor.set(0.5);
    this.addChild(txt);
  }

  tick(dt: number): boolean {
    this.life -= dt;
    this.y += this.vy * dt;
    this.vy *= 0.98;
    this.alpha = Math.max(0, this.life / this.maxLife);
    return this.life <= 0;
  }
}

// ─── TYPES ──────────────────────────────────────

interface SpawnedAnimal {
  container: Container;
  gfx: Graphics;
  hpBarBg: Graphics;
  hpBarFill: Graphics;
  nameText: Text;
  config: Animal;
  hp: number;
  maxHp: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  dead: boolean;
  deathTimer: number;
}

interface GroundItem {
  container: Container;
  gfx: Graphics;
  x: number;
  y: number;
  type: 'carne_crua' | 'carne_assada' | 'madeira';
  amount: number;
}

interface ChoppableTree {
  container: Container;
  gfx: Graphics;
  hpBarBg: Graphics;
  hpBarFill: Graphics;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  dead: boolean;
  deathTimer: number;
}

interface GroundMoney {
  container: Container;
  gfx: Graphics;
  x: number;
  y: number;
  value: number;
}

interface ConstructionSite {
  buildingId: string;
  config: BuildingConfig;
  container: Container;
  markGfx: Graphics;
  costText: Text;
  nameText: Text;
  x: number;
  y: number;
  state: 'available' | 'building' | 'completed';
  workerContainer: Container | null;
  workerGfx: Graphics | null;
  progressBar: ProgressBar | null;
  buildingGfx: Graphics | null;
}

interface WorkerNPC {
  type: WorkerType;
  container: Container;
  gfx: Graphics;
  carryText: Text;
  lifeBar: ProgressBar;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  state: string;
  target: SpawnedAnimal | null;
  itemTarget: GroundItem | null;
  moneyTarget: GroundMoney | null;
  carrying: number;
  cookTimer: number;
  cooldown: number;
  depositTimer: number;
}

interface HireButtonUI {
  type: WorkerType;
  container: Container;
  bg: Graphics;
  nameText: Text;
  statusText: Text;
}

type TableState = 'EMPTY' | 'WAITING_FOOD' | 'EATING';

interface RestaurantTable {
  container: Container;
  gfx: Graphics;
  x: number;
  y: number;
  state: TableState;
  clientGfx: Graphics | null;
  eatTimer: number;
}

type ClientState = 'WALKING_TO_BANCADA' | 'BUYING' | 'DROPPING_MONEY' | 'WALKING_AWAY';

interface ClientNPC {
  container: Container;
  gfx: Graphics;
  x: number;
  y: number;
  state: ClientState;
  buyTimer: number;
  moneyValue: number;
}

// ═══════════════════════════════════════════════
// GAMEPLAY SCENE
// ═══════════════════════════════════════════════

export class GameplayScene extends Scene {
  private gameState: GameState;
  private switchScene: (name: string) => void;

  // Systems
  private inputManager!: InputManager;
  private cameraSystem!: CameraSystem;

  // World dimensions
  private worldW = 0;
  private worldH = 0;

  // Layers
  private worldContainer!: Container; // scrollable world
  private bgLayer!: Container;
  private gameLayer!: Container;
  private animalLayer!: Container;
  private groundItemLayer!: Container;
  private groundMoneyLayer!: Container;
  private clientLayer!: Container;
  private floatingLayer!: Container; // in world space
  private uiLayer!: Container;       // screen-fixed

  // Player (Caua)
  private playerContainer!: Container;
  private playerGfx!: Graphics;
  private playerCarryText!: Text;
  private playerX = 0;
  private playerY = 0;
  private attackCooldown = 0;
  private depositCooldown = 0;    // cooldown between depositing items 1-by-1
  private currentAttackTarget: SpawnedAnimal | null = null;
  private currentChopTarget: ChoppableTree | null = null;

  // Animals
  private spawnedAnimals: SpawnedAnimal[] = [];
  private spawnTimer = 0;
  private spawnInterval = 2.0;

  // Ground items & money
  private groundItems: GroundItem[] = [];
  private groundMoneys: GroundMoney[] = [];

  // Choppable trees
  private choppableTrees: ChoppableTree[] = [];
  private treeLayer!: Container;
  private treeSpawnTimer = 0;

  // Zone barriers
  private zoneBarriers: Container[] = [];

  // Construction
  private constructionSites: ConstructionSite[] = [];
  private constructionLayer!: Container;
  private fire2Gfx!: Graphics;
  private fogueira2StatusText!: Text;
  private fire3Gfx!: Graphics;
  private fogueira3StatusText!: Text;

  // Workers (permanent)
  private workerNPCs: Map<WorkerType, WorkerNPC> = new Map();
  private hireButtons: HireButtonUI[] = [];
  private workerLayer!: Container;

  // Upgrade overlay
  private upgradeOverlay: Container | null = null;
  private upgradeOpen = false;

  // Expand base button
  private expandBaseContainer: Container | null = null;

  // Restaurant
  private restaurantTables: RestaurantTable[] = [];
  private restaurantLayer!: Container;
  private restaurantSpawnTimer = 0;
  private tablePurchaseButtons: Container[] = [];

  // Clients
  private clients: ClientNPC[] = [];
  private clientSpawnTimer = 0;

  // Camp positions (calculated in onEnter, in WORLD coords)
  private campY = 0;
  private depositoX = 0;
  private depositoY = 0;
  private fogueiraX = 0;
  private fogueiraY = 0;
  private bancadaX = 0;
  private bancadaY = 0;

  // Camp visuals
  private fireGfx!: Graphics;
  private fogueiraStatusText!: Text;
  private depositoGfx!: Graphics;
  private bancadaGfx!: Graphics;
  private fireFlicker = 0;

  // UI (screen-fixed)
  private moneyText!: Text;
  private madeiraText!: Text;
  private phaseText!: Text;
  private animalCountText!: Text;
  private inventoryText!: Text;

  // Floating texts (in world space)
  private floatingTexts: FloatingText[] = [];

  // Hunt zone bounds (world coords)
  private huntMinX = 0;
  private huntMaxX = 0;
  private huntMinY = 0;
  private huntMaxY = 0;

  // Click-to-move hit area
  private clickHitArea!: Graphics;

  constructor(app: Application, gameState: GameState, switchScene: (name: string) => void) {
    super(app);
    this.gameState = gameState;
    this.switchScene = switchScene;
  }

  onEnter() {
    const W = this.app.screen.width;
    const H = this.app.screen.height;

    // World size (larger than screen)
    this.worldW = Math.floor(W * WORLD_W_FACTOR);
    this.worldH = Math.floor(H * WORLD_H_FACTOR);

    // Hunt zone bounds (top portion of world)
    this.huntMinX = this.worldW * 0.03;
    this.huntMaxX = this.worldW * 0.97;
    this.huntMinY = this.worldH * 0.05;
    this.huntMaxY = this.worldH * 0.40;

    // Camp positions (bottom portion of world)
    this.campY = this.worldH * this.gameState.getCampLevelConfig().campYFactor;
    this.depositoX = this.worldW * 0.15;
    this.depositoY = this.campY + this.worldH * 0.08;
    this.fogueiraX = this.worldW * 0.35;
    this.fogueiraY = this.campY + this.worldH * 0.10;
    this.bancadaX = this.worldW * 0.55;
    this.bancadaY = this.campY + this.worldH * 0.08;

    // ── Layer setup ──
    this.worldContainer = new Container();
    this.bgLayer = new Container();
    this.gameLayer = new Container();
    this.animalLayer = new Container();
    this.groundItemLayer = new Container();
    this.groundMoneyLayer = new Container();
    this.clientLayer = new Container();
    this.floatingLayer = new Container();
    this.uiLayer = new Container();

    this.treeLayer = new Container();
    this.constructionLayer = new Container();
    this.workerLayer = new Container();
    this.restaurantLayer = new Container();

    // World container holds everything that scrolls
    this.addChild(this.worldContainer);
    this.worldContainer.addChild(this.bgLayer);
    this.worldContainer.addChild(this.gameLayer);
    this.gameLayer.addChild(this.animalLayer);
    this.gameLayer.addChild(this.treeLayer);
    this.gameLayer.addChild(this.groundItemLayer);
    this.gameLayer.addChild(this.groundMoneyLayer);
    this.gameLayer.addChild(this.clientLayer);
    this.gameLayer.addChild(this.constructionLayer);
    this.gameLayer.addChild(this.restaurantLayer);
    this.gameLayer.addChild(this.workerLayer);
    this.worldContainer.addChild(this.floatingLayer);

    // UI is screen-fixed (not in worldContainer)
    this.addChild(this.uiLayer);

    // ── Input system ──
    this.inputManager = new InputManager(this.app);

    // Click-to-move hit area (covers world)
    this.clickHitArea = new Graphics();
    this.clickHitArea.rect(0, 0, this.worldW, this.worldH);
    this.clickHitArea.fill({ color: 0x000000, alpha: 0.001 }); // nearly invisible
    this.worldContainer.addChildAt(this.clickHitArea, 0); // behind everything
    this.inputManager.setupClickToMove(this.clickHitArea, this.worldContainer);

    // Touch joystick hit area (screen-space, left half)
    const touchHitArea = new Graphics();
    touchHitArea.rect(0, 0, W, H);
    touchHitArea.fill({ color: 0x000000, alpha: 0.001 });
    this.uiLayer.addChildAt(touchHitArea, 0);
    this.inputManager.setupTouchJoystick(touchHitArea);
    this.uiLayer.addChild(this.inputManager.getJoystickContainer());

    // ── Camera system ──
    this.cameraSystem = new CameraSystem(this.worldContainer, W, H, this.worldW, this.worldH);

    // ── Build everything ──
    this.buildGround();
    this.buildDecorativeTrees();
    this.buildCamp();
    this.buildPlayer();
    this.buildHUD(W, H);
    this.buildBottomNav(W, H);
    this.buildZoneBarriers();
    this.buildConstructionSites();
    this.applySavedBuildingEffects();
    this.buildHirePanel(W, H);
    this.spawnSavedWorkers();
    this.buildExpandBaseButton(W, H);
    this.buildRestaurantArea();

    // Spawn initial entities
    this.spawnAnimal();
    for (let i = 0; i < 3; i++) this.spawnChoppableTree();

    // Snap camera to player immediately
    this.cameraSystem.snapTo(this.playerX, this.playerY, 50);
  }

  // ─── GROUND ──────────────────────────────────

  private buildGround() {
    const W = this.worldW;
    const H = this.worldH;
    const g = new Graphics();
    // Sky
    g.rect(0, 0, W, H * 0.06); g.fill({ color: 0x87CEEB, alpha: 0.3 });
    // Forest floor
    g.rect(0, H * 0.04, W, H * 0.42); g.fill({ color: 0x2a7a3a });
    for (let i = 0; i < 20; i++) {
      g.circle(Math.random() * W, H * 0.08 + Math.random() * H * 0.34, 20 + Math.random() * 25);
      g.fill({ color: 0x338844, alpha: 0.25 });
    }
    // River
    g.rect(0, H * 0.28, W, 20); g.fill({ color: 0x1a7aaa, alpha: 0.4 });
    g.rect(0, H * 0.28 + 3, W, 3); g.fill({ color: 0x44aadd, alpha: 0.25 });
    // Camp ground
    g.rect(0, H * 0.46, W, H * 0.54); g.fill({ color: 0x3a6a2a });
    g.ellipse(W * 0.35, H * 0.60, W * 0.36, H * 0.10); g.fill({ color: 0x6a5a3a });
    g.ellipse(W * 0.35, H * 0.60, W * 0.33, H * 0.08); g.fill({ color: 0x7a6a4a });
    this.bgLayer.addChild(g);
  }

  private buildDecorativeTrees() {
    const W = this.worldW;
    const H = this.worldH;
    const g = new Graphics();
    const positions = [
      [W * 0.02, H * 0.03], [W * 0.10, H * 0.01], [W * 0.25, H * 0.02],
      [W * 0.40, H * 0.01], [W * 0.55, H * 0.03], [W * 0.70, H * 0.01],
      [W * 0.85, H * 0.02], [W * 0.95, H * 0.03],
      [W * 0.01, H * 0.50], [W * 0.90, H * 0.48], [W * 0.80, H * 0.55],
      [W * 0.15, H * 0.52], [W * 0.60, H * 0.50],
    ];
    for (const [x, y] of positions) {
      drawTreeShape(g, x, y, 0.5 + Math.random() * 0.4, 20 + Math.random() * 12);
    }
    this.bgLayer.addChild(g);
  }

  // ─── PLAYER (Caua) ────────────────────────────

  private buildPlayer() {
    this.playerContainer = new Container();
    // Start in camp area
    this.playerX = this.depositoX + 50;
    this.playerY = this.depositoY - 20;
    this.playerContainer.x = this.playerX;
    this.playerContainer.y = this.playerY;
    this.gameLayer.addChild(this.playerContainer);

    // Shadow
    const shadow = new Graphics();
    shadow.ellipse(0, 34, 10, 3);
    shadow.fill({ color: 0x000000, alpha: 0.2 });
    this.playerContainer.addChild(shadow);

    // Body
    this.playerGfx = new Graphics();
    this.playerContainer.addChild(this.playerGfx);
    this.drawPlayer(false);

    // Carry indicator
    this.playerCarryText = new Text({
      text: '',
      style: new TextStyle({
        fontSize: 10, fontFamily: 'Arial', fontWeight: 'bold', fill: '#ff6644',
        dropShadow: { color: '#000000', blur: 2, distance: 1 },
      }),
    });
    this.playerCarryText.anchor.set(0.5);
    this.playerCarryText.y = -28;
    this.playerContainer.addChild(this.playerCarryText);
  }

  private drawPlayer(attacking: boolean) {
    this.playerGfx.clear();
    const skin = 0xc68642, shirt = 0xbeb89a, pants = 0x3a5a2a, hat = 0xc4a43a;

    if (attacking) {
      const g = this.playerGfx;
      g.rect(-8, 18, 5, 14); g.fill({ color: pants });
      g.rect(3, 18, 5, 14); g.fill({ color: pants });
      g.rect(-9, 30, 6, 4); g.fill({ color: 0x222222 });
      g.rect(3, 30, 6, 4); g.fill({ color: 0x222222 });
      g.roundRect(-7, 2, 18, 18, 3); g.fill({ color: shirt });
      g.rect(11, 0, 20, 5); g.fill({ color: skin });
      g.rect(-14, 6, 5, 12); g.fill({ color: skin });
      g.rect(28, -10, 3, 22); g.fill({ color: 0xcccccc });
      g.rect(27, -12, 5, 3); g.fill({ color: 0x5a3a1a });
      g.circle(2, -5, 9); g.fill({ color: skin });
      g.circle(-1, -7, 1.5); g.fill({ color: 0x000000 });
      g.circle(5, -7, 1.5); g.fill({ color: 0x000000 });
      g.ellipse(2, -14, 12, 3); g.fill({ color: hat });
      g.roundRect(-5, -20, 14, 8, 2); g.fill({ color: hat });
    } else {
      drawPerson(this.playerGfx, skin, shirt, pants, hat);
      this.playerGfx.rect(13, 8, 2, 14); this.playerGfx.fill({ color: 0xaaaaaa });
      this.playerGfx.rect(12, 6, 4, 3); this.playerGfx.fill({ color: 0x5a3a1a });
    }
  }

  // ─── ANIMAL SPAWNING ─────────────────────────

  private spawnAnimal() {
    const phase = PHASES[this.gameState.currentPhase];
    if (!phase) return;
    const animals = phase.animals;
    const config = animals[Math.floor(Math.random() * animals.length)];
    const range = this.getUnlockedXRange();
    const x = range.min + Math.random() * (range.max - range.min);
    const y = this.huntMinY + Math.random() * (this.huntMaxY - this.huntMinY);

    const container = new Container();
    container.x = x;
    container.y = y;

    const shadow = new Graphics();
    shadow.ellipse(0, 18, 14, 4);
    shadow.fill({ color: 0x000000, alpha: 0.15 });
    container.addChild(shadow);

    const gfx = new Graphics();
    drawAnimalShape(gfx, config);
    container.addChild(gfx);

    const hpBarBg = new Graphics();
    hpBarBg.roundRect(-25, -28, 50, 6, 2);
    hpBarBg.fill({ color: 0x330000 });
    hpBarBg.stroke({ color: 0x550000, width: 1 });
    container.addChild(hpBarBg);

    const hpBarFill = new Graphics();
    hpBarFill.roundRect(-23, -26, 46, 3, 1);
    hpBarFill.fill({ color: 0x44cc44 });
    container.addChild(hpBarFill);

    const nameText = new Text({
      text: config.name,
      style: new TextStyle({
        fontSize: 11, fontFamily: 'Arial', fontWeight: 'bold', fill: '#ffffff',
        dropShadow: { color: '#000000', blur: 2, distance: 1 },
      }),
    });
    nameText.anchor.set(0.5);
    nameText.y = -36;
    container.addChild(nameText);

    this.animalLayer.addChild(container);
    this.spawnedAnimals.push({
      container, gfx, hpBarBg, hpBarFill, nameText,
      config, hp: config.hp, maxHp: config.hp,
      x, y,
      targetX: x + (Math.random() - 0.5) * 60,
      targetY: y + (Math.random() - 0.5) * 30,
      dead: false, deathTimer: 0,
    });
  }

  private killAnimal(animal: SpawnedAnimal) {
    animal.dead = true;
    animal.deathTimer = 0.5;
    this.gameState.totalKills++;
    this.spawnGroundItem(animal.x, animal.y, 1, 'carne_crua');
    const ft = new FloatingText('+1 Carne', '#ffdd44', animal.x, animal.y - 20);
    this.floatingLayer.addChild(ft);
    this.floatingTexts.push(ft);
    animal.gfx.tint = 0xff2222;
  }

  private removeAnimal(animal: SpawnedAnimal) {
    this.animalLayer.removeChild(animal.container);
    const idx = this.spawnedAnimals.indexOf(animal);
    if (idx >= 0) this.spawnedAnimals.splice(idx, 1);
    if (this.currentAttackTarget === animal) this.currentAttackTarget = null;
  }

  private updateAnimalHpBar(animal: SpawnedAnimal) {
    const pct = Math.max(0, animal.hp / animal.maxHp);
    animal.hpBarFill.clear();
    if (pct > 0) {
      const w = Math.max(2, 46 * pct);
      animal.hpBarFill.roundRect(-23, -26, w, 3, 1);
      animal.hpBarFill.fill({ color: pct > 0.5 ? 0x44cc44 : pct > 0.25 ? 0xccaa22 : 0xcc3333 });
    }
  }

  // ─── GROUND ITEMS ─────────────────────────────

  private spawnGroundItem(x: number, y: number, amount: number, type: 'carne_crua' | 'carne_assada' | 'madeira' = 'carne_crua') {
    const container = new Container();
    container.x = x;
    container.y = y;

    const gfx = new Graphics();
    if (type === 'madeira') {
      gfx.roundRect(-8, -3, 16, 6, 2);
      gfx.fill({ color: 0x8B5A2B });
      gfx.stroke({ color: 0x5a3a1a, width: 1 });
      gfx.rect(-5, -1, 10, 1);
      gfx.fill({ color: 0x6a4a1a });
    } else if (type === 'carne_assada') {
      gfx.roundRect(-6, -4, 12, 8, 2);
      gfx.fill({ color: 0xdd8833 });
      gfx.stroke({ color: 0xaa6622, width: 1 });
    } else {
      gfx.roundRect(-6, -4, 12, 8, 2);
      gfx.fill({ color: 0xcc3322 });
      gfx.stroke({ color: 0x881111, width: 1 });
    }
    container.addChild(gfx);
    this.groundItemLayer.addChild(container);
    this.groundItems.push({ container, gfx, x, y, type, amount });
  }

  private removeGroundItem(item: GroundItem) {
    this.groundItemLayer.removeChild(item.container);
    const idx = this.groundItems.indexOf(item);
    if (idx >= 0) this.groundItems.splice(idx, 1);
  }

  // ─── GROUND MONEY ─────────────────────────────

  private spawnGroundMoney(x: number, y: number, value: number) {
    const container = new Container();
    container.x = x;
    container.y = y;

    const gfx = new Graphics();
    gfx.circle(0, 0, 6);
    gfx.fill({ color: 0xffdd00 });
    gfx.stroke({ color: 0xaa8800, width: 1 });
    const txt = new Text({
      text: '$',
      style: new TextStyle({ fontSize: 8, fontFamily: 'Arial', fontWeight: 'bold', fill: '#886600' }),
    });
    txt.anchor.set(0.5);
    container.addChild(gfx);
    container.addChild(txt);
    this.groundMoneyLayer.addChild(container);
    this.groundMoneys.push({ container, gfx, x, y, value });
  }

  private removeGroundMoney(money: GroundMoney) {
    this.groundMoneyLayer.removeChild(money.container);
    const idx = this.groundMoneys.indexOf(money);
    if (idx >= 0) this.groundMoneys.splice(idx, 1);
  }

  // ─── CHOPPABLE TREES ─────────────────────────

  private getUnlockedXRange(): { min: number; max: number } {
    const zones = this.gameState.zonasDesbloqueadas;
    const zoneWidth = (this.worldW * 0.90) / 3;
    const baseX = this.worldW * 0.05;
    let maxZone = 0;
    for (const z of zones) {
      if (z > maxZone) maxZone = z;
    }
    return { min: baseX, max: baseX + zoneWidth * (maxZone + 1) };
  }

  private spawnChoppableTree() {
    const aliveCount = this.choppableTrees.filter(t => !t.dead).length;
    if (aliveCount >= 5) return;

    const range = this.getUnlockedXRange();
    const x = range.min + 20 + Math.random() * (range.max - range.min - 40);
    const y = this.huntMinY + Math.random() * (this.huntMaxY - this.huntMinY);

    const container = new Container();
    container.x = x;
    container.y = y;

    const gfx = new Graphics();
    this.drawChoppableTreeShape(gfx);
    container.addChild(gfx);

    const hpBarBg = new Graphics();
    hpBarBg.roundRect(-20, -50, 40, 5, 2);
    hpBarBg.fill({ color: 0x330000 });
    hpBarBg.stroke({ color: 0x550000, width: 1 });
    container.addChild(hpBarBg);

    const hpBarFill = new Graphics();
    hpBarFill.roundRect(-18, -48, 36, 3, 1);
    hpBarFill.fill({ color: 0x44cc44 });
    container.addChild(hpBarFill);

    const axeIcon = new Text({ text: '🪓', style: new TextStyle({ fontSize: 12 }) });
    axeIcon.anchor.set(0.5);
    axeIcon.y = -55;
    container.addChild(axeIcon);

    this.treeLayer.addChild(container);
    const maxHp = 30;
    this.choppableTrees.push({
      container, gfx, hpBarBg, hpBarFill,
      x, y, hp: maxHp, maxHp,
      dead: false, deathTimer: 0,
    });
  }

  private drawChoppableTreeShape(g: Graphics) {
    const s = 0.9;
    g.ellipse(0, 20 * s + 2, 16 * s, 5 * s);
    g.fill({ color: 0x000000, alpha: 0.15 });
    g.rect(-5 * s, -10 * s, 10 * s, 30 * s);
    g.fill({ color: 0x6a4020 });
    g.rect(-3 * s, -8 * s, 6 * s, 26 * s);
    g.fill({ color: 0x7a502a });
    g.circle(0, -20 * s, 20 * s);
    g.fill({ color: 0x1a8a2e });
    g.circle(-10 * s, -14 * s, 14 * s);
    g.fill({ color: 0x2a9a3e });
    g.circle(10 * s, -14 * s, 14 * s);
    g.fill({ color: 0x1a7a2e });
    g.circle(0, -20 * s, 22 * s);
    g.stroke({ color: 0xffdd44, width: 1.5, alpha: 0.4 });
  }

  private updateChoppableTreeHpBar(tree: ChoppableTree) {
    const pct = Math.max(0, tree.hp / tree.maxHp);
    tree.hpBarFill.clear();
    if (pct > 0) {
      const w = Math.max(2, 36 * pct);
      tree.hpBarFill.roundRect(-18, -48, w, 3, 1);
      tree.hpBarFill.fill({ color: pct > 0.5 ? 0x44cc44 : pct > 0.25 ? 0xccaa22 : 0xcc3333 });
    }
  }

  private chopTree(tree: ChoppableTree) {
    tree.dead = true;
    tree.deathTimer = 0.6;
    this.spawnGroundItem(tree.x, tree.y, 1, 'madeira');
    const ft = new FloatingText('+1 Madeira', '#ddaa44', tree.x, tree.y - 30);
    this.floatingLayer.addChild(ft);
    this.floatingTexts.push(ft);
  }

  private removeChoppableTree(tree: ChoppableTree) {
    this.treeLayer.removeChild(tree.container);
    const idx = this.choppableTrees.indexOf(tree);
    if (idx >= 0) this.choppableTrees.splice(idx, 1);
    if (this.currentChopTarget === tree) this.currentChopTarget = null;
  }

  // ─── ZONE BARRIERS ─────────────────────────────

  private buildZoneBarriers() {
    for (const b of this.zoneBarriers) {
      if (b.parent) b.parent.removeChild(b);
    }
    this.zoneBarriers = [];

    const zoneWidth = (this.worldW * 0.90) / 3;
    const baseX = this.worldW * 0.05;

    for (let z = 1; z < ZONE_COSTS.length; z++) {
      if (this.gameState.zonasDesbloqueadas.includes(z)) continue;

      const zoneStartX = baseX + zoneWidth * z;
      const container = new Container();

      const overlay = new Graphics();
      overlay.rect(zoneStartX, this.huntMinY, zoneWidth, this.huntMaxY - this.huntMinY);
      overlay.fill({ color: 0x000000, alpha: 0.45 });
      container.addChild(overlay);

      const barrier = new Graphics();
      for (let ty = this.huntMinY; ty < this.huntMaxY; ty += 28) {
        drawTreeShape(barrier, zoneStartX, ty, 0.5, 18);
      }
      container.addChild(barrier);

      const cost = ZONE_COSTS[z];
      const costText = new Text({
        text: `${cost} Madeira`,
        style: new TextStyle({
          fontSize: 16, fontFamily: 'Arial', fontWeight: 'bold', fill: '#ffdd44',
          dropShadow: { color: '#000000', blur: 3, distance: 1 },
        }),
      });
      costText.anchor.set(0.5);
      costText.x = zoneStartX + zoneWidth / 2;
      costText.y = (this.huntMinY + this.huntMaxY) / 2 - 15;
      container.addChild(costText);

      const unlockText = new Text({
        text: 'Desbloquear!',
        style: new TextStyle({
          fontSize: 14, fontFamily: 'Arial', fontWeight: 'bold', fill: '#44ff66',
          dropShadow: { color: '#000000', blur: 2, distance: 1 },
        }),
      });
      unlockText.anchor.set(0.5);
      unlockText.x = zoneStartX + zoneWidth / 2;
      unlockText.y = (this.huntMinY + this.huntMaxY) / 2 + 10;
      unlockText.visible = false;
      container.addChild(unlockText);

      overlay.eventMode = 'static';
      overlay.cursor = 'pointer';
      const zoneIndex = z;
      overlay.on('pointerdown', () => {
        if (this.gameState.desbloquearZona(zoneIndex)) {
          this.onZoneUnlocked(zoneIndex);
        }
      });

      (container as any)._costText = costText;
      (container as any)._unlockText = unlockText;
      (container as any)._zoneIndex = z;

      this.gameLayer.addChild(container);
      this.zoneBarriers.push(container);
    }
  }

  private onZoneUnlocked(zoneIndex: number) {
    this.buildZoneBarriers();
    const zoneWidth = (this.worldW * 0.90) / 3;
    const baseX = this.worldW * 0.05;
    const centerX = baseX + zoneWidth * zoneIndex + zoneWidth / 2;
    const centerY = (this.huntMinY + this.huntMaxY) / 2;
    const ft = new FloatingText('Zona Desbloqueada!', '#44ff66', centerX, centerY, 2.0);
    this.floatingLayer.addChild(ft);
    this.floatingTexts.push(ft);
    for (let i = 0; i < 2; i++) this.spawnChoppableTree();
  }

  private updateZoneBarriers() {
    for (const barrier of this.zoneBarriers) {
      const costText = (barrier as any)._costText as Text;
      const unlockText = (barrier as any)._unlockText as Text;
      const zoneIndex = (barrier as any)._zoneIndex as number;
      const cost = ZONE_COSTS[zoneIndex];
      if (this.gameState.madeira >= cost) {
        unlockText.visible = true;
        costText.style.fill = '#44ff66';
      } else {
        unlockText.visible = false;
        costText.style.fill = '#ffdd44';
      }
    }
  }

  // ─── CAMP ────────────────────────────────────

  private buildCamp() {
    const W = this.worldW;
    const H = this.worldH;
    const campContainer = new Container();
    campContainer.y = this.campY;
    this.gameLayer.addChild(campContainer);

    const fenceW = W * this.gameState.getCampLevelConfig().fenceWidthFactor;
    const fenceStartX = W * 0.05;
    const fence = new Graphics();
    for (let fx = fenceStartX; fx < fenceStartX + fenceW; fx += 22) {
      fence.rect(fx, 0, 3, 18); fence.fill({ color: 0x7a5a2a });
    }
    fence.rect(fenceStartX, 4, fenceW, 2); fence.fill({ color: 0x8a6a3a });
    fence.rect(fenceStartX, 12, fenceW, 2); fence.fill({ color: 0x8a6a3a });
    if (this.gameState.campLevel >= 2) {
      fence.rect(fenceStartX, 0, 2, 18); fence.fill({ color: 0x9a7a4a });
      fence.rect(fenceStartX + fenceW - 2, 0, 2, 18); fence.fill({ color: 0x9a7a4a });
    }
    if (this.gameState.campLevel >= 3) {
      fence.circle(fenceStartX + 5, -5, 4); fence.fill({ color: 0xff8800, alpha: 0.7 });
      fence.circle(fenceStartX + fenceW - 5, -5, 4); fence.fill({ color: 0xff8800, alpha: 0.7 });
    }
    campContainer.addChild(fence);

    const labelStyle = new TextStyle({ fontSize: 10, fontFamily: 'Arial' });

    // Deposito area
    const dLabel = new Text({ text: 'Deposito', style: { ...labelStyle, fill: '#ff6644' } as TextStyle });
    dLabel.anchor.set(0.5);
    dLabel.x = this.depositoX;
    dLabel.y = H * 0.14;
    campContainer.addChild(dLabel);

    this.depositoGfx = new Graphics();
    this.depositoGfx.x = this.depositoX;
    this.depositoGfx.y = H * 0.08;
    campContainer.addChild(this.depositoGfx);

    // Fogueira
    this.fireGfx = new Graphics();
    this.fireGfx.x = this.fogueiraX;
    this.fireGfx.y = H * 0.10;
    campContainer.addChild(this.fireGfx);

    const fLabel = new Text({ text: 'Fogueira', style: { ...labelStyle, fill: '#ffaa66' } as TextStyle });
    fLabel.anchor.set(0.5);
    fLabel.x = this.fogueiraX;
    fLabel.y = H * 0.14;
    campContainer.addChild(fLabel);

    this.fogueiraStatusText = new Text({
      text: '',
      style: new TextStyle({ fontSize: 9, fontFamily: 'Arial', fill: '#ffcc44', fontWeight: 'bold' }),
    });
    this.fogueiraStatusText.anchor.set(0.5);
    this.fogueiraStatusText.x = this.fogueiraX;
    this.fogueiraStatusText.y = H * 0.02;
    campContainer.addChild(this.fogueiraStatusText);

    // Bancada
    this.bancadaGfx = new Graphics();
    this.bancadaGfx.x = this.bancadaX;
    this.bancadaGfx.y = H * 0.08;
    campContainer.addChild(this.bancadaGfx);

    const bLabel = new Text({ text: 'Bancada', style: { ...labelStyle, fill: '#ddaa44' } as TextStyle });
    bLabel.anchor.set(0.5);
    bLabel.x = this.bancadaX;
    bLabel.y = H * 0.14;
    campContainer.addChild(bLabel);
  }

  private drawFire(flicker: number) {
    this.fireGfx.clear();
    this.fireGfx.rect(-18, 10, 36, 6); this.fireGfx.fill({ color: 0x5a2a0a });
    this.fireGfx.rect(-14, 14, 28, 5); this.fireGfx.fill({ color: 0x4a2208 });
    for (let a = 0; a < Math.PI * 2; a += 0.7) {
      this.fireGfx.circle(Math.cos(a) * 20, Math.sin(a) * 8 + 10, 4);
      this.fireGfx.fill({ color: 0x666666 });
    }
    const h1 = 22 + Math.sin(flicker) * 5;
    const h2 = 16 + Math.cos(flicker * 1.3) * 4;
    this.fireGfx.ellipse(0, -2, 10, h1); this.fireGfx.fill({ color: 0xff5500, alpha: 0.85 });
    this.fireGfx.ellipse(-4, 0, 6, h2); this.fireGfx.fill({ color: 0xff8800, alpha: 0.7 });
    this.fireGfx.ellipse(3, 2, 5, h1 * 0.5); this.fireGfx.fill({ color: 0xffcc00, alpha: 0.9 });
    for (let i = 0; i < 3; i++) {
      this.fireGfx.circle(Math.sin(flicker * 2 + i * 2) * 8, -h1 - 5 - Math.abs(Math.sin(flicker * 3 + i)) * 10, 1.5);
      this.fireGfx.fill({ color: 0xffaa00, alpha: 0.6 });
    }
    if (this.gameState.fogueiraCarne > 0) {
      this.fireGfx.rect(-12, -12, 24, 2); this.fireGfx.fill({ color: 0x444444 });
      this.fireGfx.ellipse(-5, -16, 5, 3); this.fireGfx.fill({ color: 0xaa3322 });
      this.fireGfx.ellipse(5, -15, 4, 3); this.fireGfx.fill({ color: 0xbb4433 });
    }
  }

  private drawDeposito() {
    this.depositoGfx.clear();
    const count = Math.min(this.gameState.depositoCarne, 10);
    this.depositoGfx.roundRect(-15, -5, 30, 15, 2);
    this.depositoGfx.fill({ color: 0x6a4a2a });
    this.depositoGfx.stroke({ color: 0x4a3a1a, width: 1 });
    for (let i = 0; i < count; i++) {
      const row = Math.floor(i / 3);
      const col = i % 3;
      this.depositoGfx.roundRect(-10 + col * 8, -10 - row * 5, 6, 4, 1);
      this.depositoGfx.fill({ color: 0xcc3322 });
    }
    if (this.gameState.depositoCarne > 0) {
      this.depositoGfx.circle(18, -12, 8);
      this.depositoGfx.fill({ color: 0xcc3322 });
      this.depositoGfx.stroke({ color: 0xffffff, width: 1 });
    }
  }

  private drawBancada() {
    this.bancadaGfx.clear();
    const count = Math.min(this.gameState.bancadaCarne, 10);
    this.bancadaGfx.rect(-20, 0, 40, 5); this.bancadaGfx.fill({ color: 0x8a6a3a });
    this.bancadaGfx.rect(-18, 5, 4, 12); this.bancadaGfx.fill({ color: 0x6a4a2a });
    this.bancadaGfx.rect(14, 5, 4, 12); this.bancadaGfx.fill({ color: 0x6a4a2a });
    for (let i = 0; i < count; i++) {
      const row = Math.floor(i / 3);
      const col = i % 3;
      this.bancadaGfx.roundRect(-12 + col * 9, -5 - row * 5, 7, 4, 1);
      this.bancadaGfx.fill({ color: 0xdd8833 });
    }
    if (this.gameState.bancadaCarne > 0) {
      this.bancadaGfx.circle(22, -8, 8);
      this.bancadaGfx.fill({ color: 0xdd8833 });
      this.bancadaGfx.stroke({ color: 0xffffff, width: 1 });
    }
  }

  // ─── CLIENTS ──────────────────────────────────

  private spawnClient() {
    const x = this.bancadaX + 80;
    const y = this.bancadaY;

    const container = new Container();
    container.x = x;
    container.y = y;

    const gfx = new Graphics();
    const shirtColors = [0x4488cc, 0xcc4444, 0x44cc88, 0xcc8844, 0x8844cc];
    const shirt = shirtColors[Math.floor(Math.random() * shirtColors.length)];
    drawPerson(gfx, 0xd4a574, shirt, 0x334455);
    container.addChild(gfx);
    this.clientLayer.addChild(container);

    this.clients.push({
      container, gfx, x, y,
      state: 'WALKING_TO_BANCADA',
      buyTimer: 0,
      moneyValue: 10,
    });
  }

  private removeClient(client: ClientNPC) {
    this.clientLayer.removeChild(client.container);
    const idx = this.clients.indexOf(client);
    if (idx >= 0) this.clients.splice(idx, 1);
  }

  // ─── HUD (screen-fixed) ────────────────────────

  private buildHUD(W: number, _H: number) {
    const topBar = new Graphics();
    topBar.rect(0, 0, W, 50); topBar.fill({ color: 0x0a0a1a, alpha: 0.8 });
    this.uiLayer.addChild(topBar);

    this.moneyText = new Text({
      text: '$0',
      style: new TextStyle({
        fontSize: 24, fontFamily: 'Arial', fontWeight: 'bold', fill: '#44dd66',
        dropShadow: { color: '#000000', blur: 2, distance: 1 },
      }),
    });
    this.moneyText.x = 12; this.moneyText.y = 4;
    this.uiLayer.addChild(this.moneyText);

    this.madeiraText = new Text({
      text: 'Madeira: 0',
      style: new TextStyle({
        fontSize: 14, fontFamily: 'Arial', fontWeight: 'bold', fill: '#ddaa44',
        dropShadow: { color: '#000000', blur: 2, distance: 1 },
      }),
    });
    this.madeiraText.x = W * 0.40; this.madeiraText.y = 8;
    this.uiLayer.addChild(this.madeiraText);

    this.phaseText = new Text({
      text: '',
      style: new TextStyle({ fontSize: 11, fontFamily: 'Arial', fill: '#aaaacc' }),
    });
    this.phaseText.x = 12; this.phaseText.y = 32;
    this.uiLayer.addChild(this.phaseText);

    this.animalCountText = new Text({
      text: '',
      style: new TextStyle({ fontSize: 12, fontFamily: 'Arial', fontWeight: 'bold', fill: '#ff8866' }),
    });
    this.animalCountText.anchor.set(1, 0);
    this.animalCountText.x = W - 12;
    this.animalCountText.y = 6;
    this.uiLayer.addChild(this.animalCountText);

    // Inventory display
    this.inventoryText = new Text({
      text: '',
      style: new TextStyle({
        fontSize: 13, fontFamily: 'Arial', fontWeight: 'bold', fill: '#ffcc88',
        dropShadow: { color: '#000000', blur: 2, distance: 1 },
      }),
    });
    this.inventoryText.anchor.set(0.5, 0);
    this.inventoryText.x = W / 2;
    this.inventoryText.y = 28;
    this.uiLayer.addChild(this.inventoryText);

    // Help "?" button
    const helpBtn = new Graphics();
    helpBtn.circle(0, 0, 14);
    helpBtn.fill({ color: 0x4a4a6a });
    helpBtn.eventMode = 'static';
    helpBtn.cursor = 'pointer';
    helpBtn.x = W - 26;
    helpBtn.y = 34;
    helpBtn.on('pointerover', () => { helpBtn.alpha = 0.8; });
    helpBtn.on('pointerout', () => { helpBtn.alpha = 1; });
    helpBtn.on('pointerdown', () => { this.switchScene('help'); });
    this.uiLayer.addChild(helpBtn);

    const helpText = new Text({
      text: '?',
      style: new TextStyle({ fontSize: 16, fontFamily: 'Arial', fontWeight: 'bold', fill: '#ffffff' }),
    });
    helpText.anchor.set(0.5);
    helpText.x = W - 26;
    helpText.y = 34;
    this.uiLayer.addChild(helpText);
  }

  private buildBottomNav(W: number, H: number) {
    const navY = H - 44;
    const btnW = (W - 30) / 3;
    const btns = [
      { text: 'MAPA', color: 0x2a5a8a, hover: 0x3a7aaa, action: () => this.switchScene('map') },
      { text: 'MELHORIAS', color: 0x8a5a2a, hover: 0xaa7a3a, action: () => this.toggleUpgradePanel() },
      { text: 'ALIADOS', color: 0x5a2a5a, hover: 0x7a3a7a, action: () => this.switchScene('upgrades') },
    ];
    btns.forEach((b, i) => {
      const btn = new Button({
        width: btnW, height: 36, text: b.text, fontSize: 13,
        color: b.color, hoverColor: b.hover, radius: 6,
        onClick: b.action,
      });
      btn.x = 8 + i * (btnW + 5); btn.y = navY;
      this.uiLayer.addChild(btn);
    });
  }

  // ─── HELPERS ──────────────────────────────────

  private moveToward(fromX: number, fromY: number, toX: number, toY: number, speed: number, dt: number): { x: number; y: number; arrived: boolean } {
    const dx = toX - fromX;
    const dy = toY - fromY;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 5) {
      return { x: toX, y: toY, arrived: true };
    }
    const step = speed * dt;
    if (step >= dist) {
      return { x: toX, y: toY, arrived: true };
    }
    return {
      x: fromX + (dx / dist) * step,
      y: fromY + (dy / dist) * step,
      arrived: false,
    };
  }

  private distTo(x1: number, y1: number, x2: number, y2: number): number {
    return Math.sqrt((x1 - x2) ** 2 + (y1 - y2) ** 2);
  }

  // ─── EXIT ──────────────────────────────────────

  onExit() {
    this.removeChildren();
    this.floatingTexts = [];
    this.spawnedAnimals = [];
    this.groundItems = [];
    this.groundMoneys = [];
    this.choppableTrees = [];
    this.zoneBarriers = [];
    this.constructionSites = [];
    this.workerNPCs.clear();
    this.hireButtons = [];
    this.clients = [];
    this.currentAttackTarget = null;
    this.currentChopTarget = null;
    this.upgradeOverlay = null;
    this.upgradeOpen = false;
    this.expandBaseContainer = null;
    this.restaurantTables = [];
    this.tablePurchaseButtons = [];
    if (this.inputManager) this.inputManager.destroy();
  }

  // ═══════════════════════════════════════════════
  // UPDATE LOOP
  // ═══════════════════════════════════════════════

  update(dt: number) {
    const gs = this.gameState;

    // ── Input ──
    this.inputManager.update(this.playerX, this.playerY);
    const input = this.inputManager.getState();

    // ── Move player ──
    if (input.moving) {
      const newX = this.playerX + input.dx * PLAYER_SPEED * dt;
      const newY = this.playerY + input.dy * PLAYER_SPEED * dt;
      // Clamp to world bounds
      this.playerX = Math.max(10, Math.min(this.worldW - 10, newX));
      this.playerY = Math.max(10, Math.min(this.worldH - 10, newY));
      this.playerContainer.x = this.playerX;
      this.playerContainer.y = this.playerY;
      // Face direction
      if (Math.abs(input.dx) > 0.1) {
        this.playerContainer.scale.x = input.dx > 0 ? 1 : -1;
      }
    }

    // ── Camera follow ──
    this.cameraSystem.follow(this.playerX, this.playerY, 50);

    // ── Proximity interactions ──
    this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    this.depositCooldown = Math.max(0, this.depositCooldown - dt);
    this.updateProximityInteractions(dt);

    // ── Spawn animals ──
    this.spawnTimer += dt;
    if (this.spawnTimer >= this.spawnInterval) {
      this.spawnTimer = 0;
      if (this.spawnedAnimals.filter(a => !a.dead).length < 8) {
        this.spawnAnimal();
      }
    }

    // ── Update animals (idle wander + death) ──
    for (let i = this.spawnedAnimals.length - 1; i >= 0; i--) {
      const a = this.spawnedAnimals[i];
      if (a.dead) {
        a.deathTimer -= dt;
        a.container.alpha = Math.max(0, a.deathTimer / 0.5);
        a.container.scale.set(1 + (0.5 - a.deathTimer) * 0.3);
        if (a.deathTimer <= 0) {
          this.removeAnimal(a);
        }
        continue;
      }
      const dx = a.targetX - a.x;
      const dy = a.targetY - a.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 3) {
        const wanderRange = this.getUnlockedXRange();
        a.targetX = wanderRange.min + Math.random() * (wanderRange.max - wanderRange.min);
        a.targetY = this.huntMinY + Math.random() * (this.huntMaxY - this.huntMinY);
      } else {
        const speed = 15;
        a.x += (dx / dist) * speed * dt;
        a.y += (dy / dist) * speed * dt;
        a.container.x = a.x;
        a.container.y = a.y;
        a.gfx.scale.x = dx > 0 ? 1 : -1;
      }
    }

    // ── Game state update (fogueira) ──
    gs.update(dt);

    // ── Construction update ──
    this.updateConstruction(dt);
    this.updateConstructionSites();

    // ── Workers update ──
    const expired = gs.updateWorkers(dt);
    for (const type of expired) this.onWorkerExpired(type);
    for (const [, worker] of this.workerNPCs) this.updateWorkerAI(worker, dt);
    this.updateHirePanel();

    // ── Client spawning ──
    const maxClients = gs.getMaxClients();
    const clientInterval = gs.isConstruido('barraca_vendas') ? 0.6 : 1.0;
    this.clientSpawnTimer += dt;
    if (this.clientSpawnTimer >= clientInterval) {
      this.clientSpawnTimer = 0;
      if (gs.bancadaCarne > 0 && this.clients.length < maxClients) {
        this.spawnClient();
      }
    }

    // ── Update clients ──
    this.updateClients(dt);

    // ── Update HUD ──
    this.moneyText.text = formatMoney(gs.money);
    this.madeiraText.text = `Madeira: ${gs.madeira}`;
    const phase = PHASES[gs.currentPhase];
    if (phase) {
      this.phaseText.text = `${phase.name} | Abates: ${gs.totalKills}`;
    }
    this.animalCountText.text = `Animais: ${this.spawnedAnimals.filter(a => !a.dead).length}`;

    // Inventory text
    if (gs.playerInventoryCount > 0 && gs.playerInventoryType !== 'none') {
      const typeLabel = gs.playerInventoryType === 'carne_crua' ? 'Carne Crua'
        : gs.playerInventoryType === 'carne_assada' ? 'Carne Assada'
        : 'Madeira';
      this.inventoryText.text = `Mochila: ${gs.playerInventoryCount}/${gs.getBackpackCapacity()} ${typeLabel}`;
    } else {
      this.inventoryText.text = '';
    }

    // Player carry text (above head)
    if (gs.playerInventoryCount > 0 && gs.playerInventoryType !== 'none') {
      const shortLabel = gs.playerInventoryType === 'carne_crua' ? 'Carne'
        : gs.playerInventoryType === 'carne_assada' ? 'Assada'
        : 'Madeira';
      this.playerCarryText.text = `${shortLabel}: ${gs.playerInventoryCount}`;
    } else {
      this.playerCarryText.text = '';
    }

    // ── Choppable trees spawn + death ──
    this.treeSpawnTimer += dt;
    if (this.treeSpawnTimer >= 10) {
      this.treeSpawnTimer = 0;
      this.spawnChoppableTree();
    }
    for (let i = this.choppableTrees.length - 1; i >= 0; i--) {
      const tree = this.choppableTrees[i];
      if (tree.dead) {
        tree.deathTimer -= dt;
        tree.container.scale.y = Math.max(0, tree.deathTimer / 0.6);
        tree.container.alpha = Math.max(0, tree.deathTimer / 0.6);
        if (tree.deathTimer <= 0) {
          this.removeChoppableTree(tree);
        }
      }
    }

    // ── Zone barriers ──
    this.updateZoneBarriers();

    // ── Camp visuals ──
    this.fireFlicker += dt * 5;
    this.drawFire(this.fireFlicker);
    this.drawDeposito();
    this.drawBancada();

    // Fogueira status text
    const cookTime = gs.getCookTime();
    if (gs.fogueiraCarne > 0) {
      const pct = Math.floor((1 - gs.fogueiraTimer / cookTime) * 100);
      this.fogueiraStatusText.text = `Assando... ${pct}%`;
    } else {
      this.fogueiraStatusText.text = '';
    }

    // Segunda fogueira visuals
    if (gs.isConstruido('segunda_fogueira') && this.fire2Gfx) {
      this.drawFire2(this.fireFlicker);
      if (gs.fogueira2Carne > 0) {
        const pct2 = Math.floor((1 - gs.fogueira2Timer / cookTime) * 100);
        this.fogueira2StatusText.text = `Assando... ${pct2}%`;
      } else {
        this.fogueira2StatusText.text = '';
      }
    }

    // Terceira fogueira visuals
    if (gs.isConstruido('terceira_fogueira') && this.fire3Gfx) {
      this.drawFire3(this.fireFlicker);
      if (gs.fogueira3Carne > 0) {
        const pct3 = Math.floor((1 - gs.fogueira3Timer / cookTime) * 100);
        this.fogueira3StatusText.text = `Assando... ${pct3}%`;
      } else {
        this.fogueira3StatusText.text = '';
      }
    }

    // ── Restaurant update ──
    this.updateRestaurantTables(dt);

    // ── Expand base button ──
    this.updateExpandBaseButton();

    // ── Floating texts ──
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      if (ft.tick(dt)) {
        this.floatingLayer.removeChild(ft);
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  // ═══════════════════════════════════════════════
  // PROXIMITY INTERACTIONS (replaces hunter AI)
  // ═══════════════════════════════════════════════

  private updateProximityInteractions(dt: number) {
    const gs = this.gameState;
    let isAttacking = false;

    // 1. Auto-collect money (always, no inventory needed)
    for (let i = this.groundMoneys.length - 1; i >= 0; i--) {
      const m = this.groundMoneys[i];
      if (this.distTo(this.playerX, this.playerY, m.x, m.y) < PROXIMITY_MONEY) {
        gs.money += m.value;
        gs.totalEarned += m.value;
        const ft = new FloatingText(`+${formatMoney(m.value)}`, '#44ff66', m.x, m.y - 20, 1.0);
        this.floatingLayer.addChild(ft);
        this.floatingTexts.push(ft);
        this.removeGroundMoney(m);
      }
    }

    // 2. Auto-deposit carne crua at deposito
    if (gs.playerInventoryType === 'carne_crua' && gs.playerInventoryCount > 0) {
      if (this.distTo(this.playerX, this.playerY, this.depositoX, this.depositoY) < PROXIMITY_DEPOSIT) {
        if (this.depositCooldown <= 0) {
          gs.depositCarne(1);
          gs.playerDropOne();
          this.depositCooldown = DEPOSIT_INTERVAL;
          const ft = new FloatingText('+1 deposito', '#ff6644', this.depositoX, this.depositoY - 20, 0.8);
          this.floatingLayer.addChild(ft);
          this.floatingTexts.push(ft);
        }
        return; // Don't do other interactions while depositing
      }
    }

    // 3. Auto-deposit carne assada at bancada
    if (gs.playerInventoryType === 'carne_assada' && gs.playerInventoryCount > 0) {
      if (this.distTo(this.playerX, this.playerY, this.bancadaX, this.bancadaY) < PROXIMITY_DEPOSIT) {
        if (this.depositCooldown <= 0) {
          gs.bancadaCarne++;
          gs.playerDropOne();
          this.depositCooldown = DEPOSIT_INTERVAL;
          const ft = new FloatingText('+1 bancada', '#dd8833', this.bancadaX, this.bancadaY - 20, 0.8);
          this.floatingLayer.addChild(ft);
          this.floatingTexts.push(ft);
        }
        return;
      }
    }

    // 4. Auto-deposit madeira (add to global madeira)
    if (gs.playerInventoryType === 'madeira' && gs.playerInventoryCount > 0) {
      if (this.distTo(this.playerX, this.playerY, this.depositoX, this.depositoY) < PROXIMITY_DEPOSIT) {
        if (this.depositCooldown <= 0) {
          gs.madeira++;
          gs.playerDropOne();
          this.depositCooldown = DEPOSIT_INTERVAL;
          const ft = new FloatingText('+1 madeira', '#ddaa44', this.depositoX, this.depositoY - 35, 0.8);
          this.floatingLayer.addChild(ft);
          this.floatingTexts.push(ft);
        }
        return;
      }
    }

    // 5. Auto-pickup carne assada from bancada (if bancada has cooked meat and we can carry)
    if (gs.bancadaCarne > 0 && (gs.playerInventoryType === 'none' || gs.playerInventoryType === 'carne_assada') && !gs.isPlayerInventoryFull('carne_assada')) {
      if (this.distTo(this.playerX, this.playerY, this.bancadaX, this.bancadaY) < PROXIMITY_DEPOSIT) {
        if (this.depositCooldown <= 0) {
          const picked = gs.playerPickup('carne_assada', 1);
          if (picked > 0) {
            gs.bancadaCarne--;
            this.depositCooldown = DEPOSIT_INTERVAL;
            const ft = new FloatingText('Pegou assada!', '#dd8833', this.playerX, this.playerY - 30, 0.8);
            this.floatingLayer.addChild(ft);
            this.floatingTexts.push(ft);
          }
        }
        return;
      }
    }

    // 6. Auto-attack nearby animals
    if (this.attackCooldown <= 0) {
      // Find nearest alive animal in range
      let nearestAnimal: SpawnedAnimal | null = null;
      let nearestDist = PROXIMITY_ATTACK;
      for (const a of this.spawnedAnimals) {
        if (a.dead) continue;
        const d = this.distTo(this.playerX, this.playerY, a.x, a.y);
        if (d < nearestDist) {
          nearestDist = d;
          nearestAnimal = a;
        }
      }
      if (nearestAnimal) {
        this.currentAttackTarget = nearestAnimal;
        this.drawPlayer(true);
        isAttacking = true;
        this.attackCooldown = gs.getAttackCooldown();

        const damage = gs.getWeaponDamage();
        nearestAnimal.hp -= damage;
        this.updateAnimalHpBar(nearestAnimal);

        // Face the animal
        const adx = nearestAnimal.x - this.playerX;
        this.playerContainer.scale.x = adx > 0 ? 1 : -1;

        const ft = new FloatingText(
          `-${damage}`, '#ff4444',
          nearestAnimal.x + (Math.random() - 0.5) * 20,
          nearestAnimal.y - 30, 0.8,
        );
        this.floatingLayer.addChild(ft);
        this.floatingTexts.push(ft);

        nearestAnimal.container.x = nearestAnimal.x + (Math.random() - 0.5) * 8;

        if (nearestAnimal.hp <= 0) {
          this.killAnimal(nearestAnimal);
          this.inputManager.cancelClickTarget(); // Don't walk into dead animal
        }
      }
    }

    // 7. Auto-chop nearby trees
    if (this.attackCooldown <= 0 && !isAttacking) {
      let nearestTree: ChoppableTree | null = null;
      let nearestDist = PROXIMITY_CHOP;
      for (const t of this.choppableTrees) {
        if (t.dead) continue;
        const d = this.distTo(this.playerX, this.playerY, t.x, t.y);
        if (d < nearestDist) {
          nearestDist = d;
          nearestTree = t;
        }
      }
      if (nearestTree) {
        this.currentChopTarget = nearestTree;
        this.drawPlayer(true);
        isAttacking = true;
        this.attackCooldown = gs.getAttackCooldown();

        const damage = gs.getWeaponDamage();
        nearestTree.hp -= damage;
        this.updateChoppableTreeHpBar(nearestTree);

        const ft = new FloatingText(
          `-${damage}`, '#ddaa44',
          nearestTree.x + (Math.random() - 0.5) * 16,
          nearestTree.y - 40, 0.8,
        );
        this.floatingLayer.addChild(ft);
        this.floatingTexts.push(ft);

        nearestTree.container.x = nearestTree.x + (Math.random() - 0.5) * 6;

        if (nearestTree.hp <= 0) {
          this.chopTree(nearestTree);
          this.currentChopTarget = null;
        }
      }
    }

    // 8. Auto-pickup ground items (carne_crua / madeira)
    for (let i = this.groundItems.length - 1; i >= 0; i--) {
      const item = this.groundItems[i];
      if (this.distTo(this.playerX, this.playerY, item.x, item.y) < PROXIMITY_PICKUP) {
        const picked = gs.playerPickup(item.type as 'carne_crua' | 'madeira', item.amount);
        if (picked > 0) {
          this.removeGroundItem(item);
          const label = item.type === 'madeira' ? 'Pegou madeira!' : 'Pegou carne!';
          const color = item.type === 'madeira' ? '#ddaa44' : '#ffaa44';
          const ft = new FloatingText(label, color, this.playerX, this.playerY - 30, 0.8);
          this.floatingLayer.addChild(ft);
          this.floatingTexts.push(ft);
        }
        break; // One item per frame
      }
    }

    // Reset attack visual
    if (!isAttacking && this.attackCooldown < 0.2) {
      this.drawPlayer(false);
    }
  }

  // ─── CONSTRUCTION SYSTEM ─────────────────────

  private buildConstructionSites() {
    for (const config of BUILDINGS.filter(b => (b.requiredCampLevel ?? 1) <= this.gameState.campLevel)) {
      const x = this.worldW * config.posXFactor;
      const y = this.campY + this.worldH * config.posYFactor;

      const container = new Container();
      container.x = x;
      container.y = y;

      const markGfx = new Graphics();
      this.drawConstructionMark(markGfx, config.id);
      container.addChild(markGfx);

      const nameText = new Text({
        text: config.name,
        style: new TextStyle({
          fontSize: 11, fontFamily: 'Arial', fontWeight: 'bold', fill: '#ffffff',
          dropShadow: { color: '#000000', blur: 2, distance: 1 },
        }),
      });
      nameText.anchor.set(0.5);
      nameText.y = -35;
      container.addChild(nameText);

      const costText = new Text({
        text: `${config.costMadeira} Mad + $${config.costDinheiro}`,
        style: new TextStyle({
          fontSize: 10, fontFamily: 'Arial', fontWeight: 'bold', fill: '#aaaaaa',
          dropShadow: { color: '#000000', blur: 2, distance: 1 },
        }),
      });
      costText.anchor.set(0.5);
      costText.y = -24;
      container.addChild(costText);

      const site: ConstructionSite = {
        buildingId: config.id, config, container, markGfx, costText, nameText,
        x, y, state: 'available',
        workerContainer: null, workerGfx: null, progressBar: null, buildingGfx: null,
      };

      if (this.gameState.isConstruido(config.id)) {
        site.state = 'completed';
        markGfx.visible = false;
        costText.visible = false;
        nameText.visible = false;
        this.showCompletedBuilding(site);
      } else {
        container.eventMode = 'static';
        container.cursor = 'pointer';
        container.on('pointerdown', () => this.onConstructionSiteClick(config.id));
      }

      this.constructionLayer.addChild(container);
      this.constructionSites.push(site);
    }
  }

  private drawConstructionMark(g: Graphics, buildingId: string) {
    const w = 28, h = 22;
    const stakes = [[-w, -h], [w, -h], [-w, h], [w, h]];
    for (const [sx, sy] of stakes) {
      g.rect(sx - 2, sy - 8, 4, 16); g.fill({ color: 0x8B5A2B });
      g.rect(sx - 1, sy - 10, 2, 3); g.fill({ color: 0xAA7744 });
    }
    g.rect(-w, -h, w * 2, 1); g.fill({ color: 0xCCAA66 });
    g.rect(-w, h, w * 2, 1); g.fill({ color: 0xCCAA66 });
    g.rect(-w, -h, 1, h * 2); g.fill({ color: 0xCCAA66 });
    g.rect(w, -h, 1, h * 2); g.fill({ color: 0xCCAA66 });

    if (buildingId === 'segunda_fogueira' || buildingId === 'terceira_fogueira') {
      g.ellipse(0, 2, 8, 12); g.fill({ color: 0xff5500, alpha: 0.5 });
      g.ellipse(0, 4, 5, 8); g.fill({ color: 0xffaa00, alpha: 0.5 });
    } else if (buildingId === 'deposito_grande' || buildingId === 'deposito_extra') {
      g.roundRect(-8, -6, 16, 12, 2); g.fill({ color: 0x6a4a2a, alpha: 0.5 });
      g.rect(-6, -4, 12, 1); g.fill({ color: 0x4a3a1a, alpha: 0.5 });
    } else if (buildingId === 'barraca_vendas') {
      g.moveTo(-10, 8); g.lineTo(0, -8); g.lineTo(10, 8); g.closePath();
      g.fill({ color: 0xcc4444, alpha: 0.5 });
    } else if (buildingId === 'area_restaurante') {
      g.roundRect(-10, -4, 20, 8, 2); g.fill({ color: 0x8a5a2a, alpha: 0.5 });
      g.circle(-5, -8, 3); g.fill({ color: 0xdddddd, alpha: 0.5 });
      g.circle(5, -8, 3); g.fill({ color: 0xdddddd, alpha: 0.5 });
    } else if (buildingId === 'cozinha_grande') {
      g.roundRect(-8, -6, 16, 12, 2); g.fill({ color: 0x888888, alpha: 0.5 });
      g.ellipse(0, -2, 6, 8); g.fill({ color: 0xff5500, alpha: 0.3 });
    }
  }

  private onConstructionSiteClick(buildingId: string) {
    const gs = this.gameState;
    const site = this.constructionSites.find(s => s.buildingId === buildingId);
    if (!site || site.state !== 'available') return;

    if (gs.isConstruindo()) {
      const ft = new FloatingText('Construindo...', '#ffaa44', site.x, site.y - 40, 1.2);
      this.floatingLayer.addChild(ft); this.floatingTexts.push(ft);
      return;
    }

    const config = site.config;
    if (gs.madeira < config.costMadeira || gs.money < config.costDinheiro) {
      const ft = new FloatingText('Sem recursos!', '#ff4444', site.x, site.y - 40, 1.2);
      this.floatingLayer.addChild(ft); this.floatingTexts.push(ft);
      return;
    }

    if (gs.iniciarConstrucao(buildingId)) {
      site.state = 'building';
      site.costText.visible = false;
      this.spawnWorkerAtSite(site);
    }
  }

  private spawnWorkerAtSite(site: ConstructionSite) {
    const wc = new Container();
    wc.x = 35; wc.y = 0;
    const wGfx = new Graphics();
    drawPerson(wGfx, 0xd4a574, 0xcccc22, 0x335544, 0xffaa00);
    wGfx.rect(14, 2, 3, 10); wGfx.fill({ color: 0x8B5A2B });
    wGfx.rect(12, 0, 7, 4); wGfx.fill({ color: 0x888888 });
    wc.addChild(wGfx);

    const pb = new ProgressBar({
      width: 50, height: 8,
      bgColor: 0x333333, fillColor: 0x44cc44,
      borderColor: 0x555555, showText: true, radius: 3,
    });
    pb.x = -25; pb.y = -45;
    wc.addChild(pb);

    site.container.addChild(wc);
    site.workerContainer = wc;
    site.workerGfx = wGfx;
    site.progressBar = pb;
  }

  private updateConstruction(dt: number) {
    const gs = this.gameState;
    const completedId = gs.updateConstrucao(dt);

    for (const site of this.constructionSites) {
      if (site.state === 'building' && site.workerContainer) {
        const progress = gs.getConstrucaoProgress();
        if (site.progressBar) site.progressBar.setProgress(progress);
        site.workerContainer.y = Math.sin(Date.now() * 0.003) * 3;
        if (site.workerGfx) site.workerGfx.rotation = Math.sin(Date.now() * 0.008) * 0.15;
      }
    }

    if (completedId) this.onConstructionComplete(completedId);
  }

  private onConstructionComplete(buildingId: string) {
    const site = this.constructionSites.find(s => s.buildingId === buildingId);
    if (!site) return;
    site.state = 'completed';
    if (site.workerContainer) {
      site.container.removeChild(site.workerContainer);
      site.workerContainer = null; site.workerGfx = null; site.progressBar = null;
    }
    site.markGfx.visible = false;
    site.nameText.visible = false;
    site.container.eventMode = 'none';
    site.container.cursor = 'default';
    this.showCompletedBuilding(site);
    this.applyBuildingEffect(buildingId);
    const ft = new FloatingText('Construido!', '#44ff66', site.x, site.y - 50, 2.0);
    this.floatingLayer.addChild(ft); this.floatingTexts.push(ft);
  }

  private showCompletedBuilding(site: ConstructionSite) {
    const g = new Graphics();
    this.drawCompletedBuilding(g, site.buildingId);
    site.container.addChild(g);
    site.buildingGfx = g;
    const labelText = new Text({
      text: site.config.name,
      style: new TextStyle({
        fontSize: 10, fontFamily: 'Arial', fontWeight: 'bold', fill: '#aaddff',
        dropShadow: { color: '#000000', blur: 2, distance: 1 },
      }),
    });
    labelText.anchor.set(0.5);
    labelText.y = 28;
    site.container.addChild(labelText);
  }

  private drawCompletedBuilding(g: Graphics, buildingId: string) {
    if (buildingId === 'segunda_fogueira' || buildingId === 'terceira_fogueira') {
      g.rect(-18, 10, 36, 6); g.fill({ color: 0x5a2a0a });
      g.rect(-14, 14, 28, 5); g.fill({ color: 0x4a2208 });
      for (let a = 0; a < Math.PI * 2; a += 0.7) {
        g.circle(Math.cos(a) * 20, Math.sin(a) * 8 + 10, 4); g.fill({ color: 0x666666 });
      }
    } else if (buildingId === 'deposito_grande' || buildingId === 'deposito_extra') {
      g.roundRect(-20, -10, 40, 25, 3); g.fill({ color: 0x6a4a2a });
      g.stroke({ color: 0x4a3a1a, width: 1.5 });
      g.rect(-16, -6, 32, 2); g.fill({ color: 0x5a3a1a });
      g.rect(-16, 2, 32, 2); g.fill({ color: 0x5a3a1a });
      g.rect(-20, -2, 40, 3); g.fill({ color: 0x888888 });
      g.rect(-20, 8, 40, 3); g.fill({ color: 0x888888 });
    } else if (buildingId === 'barraca_vendas') {
      g.rect(-25, -5, 4, 30); g.fill({ color: 0x8B5A2B });
      g.rect(21, -5, 4, 30); g.fill({ color: 0x8B5A2B });
      g.rect(-22, 10, 44, 8); g.fill({ color: 0x8a6a3a });
      g.stroke({ color: 0x5a3a1a, width: 1 });
      g.moveTo(-30, -5); g.lineTo(0, -20); g.lineTo(30, -5); g.closePath();
      g.fill({ color: 0xcc3333 });
      g.moveTo(-30, -5); g.lineTo(0, -20); g.lineTo(30, -5);
      g.stroke({ color: 0xaa2222, width: 1.5 });
      g.moveTo(-15, -12.5); g.lineTo(0, -20); g.lineTo(15, -12.5);
      g.stroke({ color: 0xffffff, width: 1, alpha: 0.3 });
    } else if (buildingId === 'area_restaurante') {
      g.rect(-30, -5, 4, 30); g.fill({ color: 0x8B5A2B });
      g.rect(26, -5, 4, 30); g.fill({ color: 0x8B5A2B });
      g.rect(-30, -5, 60, 4); g.fill({ color: 0x8a6a3a });
      g.roundRect(-28, 0, 56, 22, 2); g.fill({ color: 0x9a8a6a, alpha: 0.4 });
    } else if (buildingId === 'cozinha_grande') {
      g.roundRect(-18, -8, 36, 24, 3); g.fill({ color: 0x888888 });
      g.stroke({ color: 0x666666, width: 1.5 });
      g.ellipse(0, -2, 8, 10); g.fill({ color: 0xff5500, alpha: 0.3 });
      g.rect(-14, -4, 28, 2); g.fill({ color: 0x555555 });
    }
  }

  private applyBuildingEffect(buildingId: string) {
    if (buildingId === 'segunda_fogueira') {
      const site = this.constructionSites.find(s => s.buildingId === 'segunda_fogueira');
      if (site) {
        this.fire2Gfx = new Graphics();
        site.container.addChild(this.fire2Gfx);
        this.fogueira2StatusText = new Text({
          text: '', style: new TextStyle({ fontSize: 9, fontFamily: 'Arial', fill: '#ffcc44', fontWeight: 'bold' }),
        });
        this.fogueira2StatusText.anchor.set(0.5);
        this.fogueira2StatusText.y = -50;
        site.container.addChild(this.fogueira2StatusText);
      }
    } else if (buildingId === 'terceira_fogueira') {
      const site = this.constructionSites.find(s => s.buildingId === 'terceira_fogueira');
      if (site) {
        this.fire3Gfx = new Graphics();
        site.container.addChild(this.fire3Gfx);
        this.fogueira3StatusText = new Text({
          text: '', style: new TextStyle({ fontSize: 9, fontFamily: 'Arial', fill: '#ffcc44', fontWeight: 'bold' }),
        });
        this.fogueira3StatusText.anchor.set(0.5);
        this.fogueira3StatusText.y = -50;
        site.container.addChild(this.fogueira3StatusText);
      }
    } else if (buildingId === 'area_restaurante') {
      this.buildRestaurantArea();
    }
  }

  private applySavedBuildingEffects() {
    for (const id of this.gameState.construcoesProntas) {
      this.applyBuildingEffect(id);
    }
  }

  private updateConstructionSites() {
    const gs = this.gameState;
    for (const site of this.constructionSites) {
      if (site.state !== 'available') continue;
      const config = site.config;
      const canAfford = gs.madeira >= config.costMadeira && gs.money >= config.costDinheiro;
      site.costText.style.fill = canAfford ? '#44ff66' : '#aaaaaa';
      if (canAfford) {
        const pulse = 1 + Math.sin(Date.now() * 0.004) * 0.03;
        site.markGfx.scale.set(pulse);
      } else {
        site.markGfx.scale.set(1);
      }
    }
  }

  private drawFire2(flicker: number) {
    if (!this.fire2Gfx) return;
    this.fire2Gfx.clear();
    const h1 = 20 + Math.sin(flicker + 1) * 4;
    const h2 = 14 + Math.cos(flicker * 1.3 + 1) * 3;
    this.fire2Gfx.ellipse(0, -2, 9, h1); this.fire2Gfx.fill({ color: 0xff5500, alpha: 0.85 });
    this.fire2Gfx.ellipse(-3, 0, 5, h2); this.fire2Gfx.fill({ color: 0xff8800, alpha: 0.7 });
    this.fire2Gfx.ellipse(2, 2, 4, h1 * 0.5); this.fire2Gfx.fill({ color: 0xffcc00, alpha: 0.9 });
    for (let i = 0; i < 2; i++) {
      this.fire2Gfx.circle(Math.sin(flicker * 2 + i * 2 + 1) * 7, -h1 - 4 - Math.abs(Math.sin(flicker * 3 + i + 1)) * 8, 1.2);
      this.fire2Gfx.fill({ color: 0xffaa00, alpha: 0.6 });
    }
    if (this.gameState.fogueira2Carne > 0) {
      this.fire2Gfx.rect(-10, -10, 20, 2); this.fire2Gfx.fill({ color: 0x444444 });
      this.fire2Gfx.ellipse(-4, -14, 4, 3); this.fire2Gfx.fill({ color: 0xaa3322 });
      this.fire2Gfx.ellipse(4, -13, 4, 3); this.fire2Gfx.fill({ color: 0xbb4433 });
    }
  }

  private drawFire3(flicker: number) {
    if (!this.fire3Gfx) return;
    this.fire3Gfx.clear();
    const h1 = 18 + Math.sin(flicker + 2) * 4;
    const h2 = 13 + Math.cos(flicker * 1.3 + 2) * 3;
    this.fire3Gfx.ellipse(0, -2, 8, h1); this.fire3Gfx.fill({ color: 0xff5500, alpha: 0.85 });
    this.fire3Gfx.ellipse(-3, 0, 5, h2); this.fire3Gfx.fill({ color: 0xff8800, alpha: 0.7 });
    this.fire3Gfx.ellipse(2, 2, 4, h1 * 0.5); this.fire3Gfx.fill({ color: 0xffcc00, alpha: 0.9 });
    for (let i = 0; i < 2; i++) {
      this.fire3Gfx.circle(Math.sin(flicker * 2 + i * 2 + 2) * 6, -h1 - 3 - Math.abs(Math.sin(flicker * 3 + i + 2)) * 7, 1.2);
      this.fire3Gfx.fill({ color: 0xffaa00, alpha: 0.6 });
    }
    if (this.gameState.fogueira3Carne > 0) {
      this.fire3Gfx.rect(-10, -10, 20, 2); this.fire3Gfx.fill({ color: 0x444444 });
      this.fire3Gfx.ellipse(-4, -14, 4, 3); this.fire3Gfx.fill({ color: 0xaa3322 });
      this.fire3Gfx.ellipse(4, -13, 4, 3); this.fire3Gfx.fill({ color: 0xbb4433 });
    }
  }

  // ─── WORKER SYSTEM ──────────────────────────

  private buildHirePanel(W: number, H: number) {
    for (const btn of this.hireButtons) {
      if (btn.container.parent) btn.container.parent.removeChild(btn.container);
    }
    this.hireButtons = [];

    const gs = this.gameState;
    const visibleConfigs = WORKER_CONFIGS.filter(c =>
      c.type !== 'garcom' || gs.isConstruido('area_restaurante')
    );
    const panelY = H - 86;
    const btnW = (W - 24) / visibleConfigs.length;
    const btnH = 34;

    for (let i = 0; i < visibleConfigs.length; i++) {
      const config = visibleConfigs[i];
      const container = new Container();
      container.x = 6 + i * (btnW + 6);
      container.y = panelY;

      const bg = new Graphics();
      bg.roundRect(0, 0, btnW, btnH, 6);
      bg.fill({ color: 0x3a3a3a });
      container.addChild(bg);

      const nameText = new Text({
        text: config.name,
        style: new TextStyle({ fontSize: 10, fontFamily: 'Arial', fontWeight: 'bold', fill: '#ffffff' }),
      });
      nameText.anchor.set(0.5, 0);
      nameText.x = btnW / 2;
      nameText.y = 3;
      container.addChild(nameText);

      const statusText = new Text({
        text: `$${config.hireCost}`,
        style: new TextStyle({ fontSize: 9, fontFamily: 'Arial', fontWeight: 'bold', fill: '#888888' }),
      });
      statusText.anchor.set(0.5, 0);
      statusText.x = btnW / 2;
      statusText.y = 18;
      container.addChild(statusText);

      container.eventMode = 'static';
      container.cursor = 'pointer';
      container.on('pointerdown', () => this.onHireClick(config.type));

      this.uiLayer.addChild(container);
      this.hireButtons.push({ type: config.type, container, bg, nameText, statusText });
    }
  }

  private onHireClick(type: WorkerType) {
    const gs = this.gameState;
    const config = WORKER_CONFIGS.find(w => w.type === type)!;
    if (gs.money < config.hireCost) {
      const ft = new FloatingText('Sem dinheiro!', '#ff4444', this.app.screen.width / 2, this.app.screen.height - 100, 1.0);
      this.floatingLayer.addChild(ft); this.floatingTexts.push(ft);
      return;
    }
    const wasActive = gs.isWorkerActive(type);
    if (gs.hireWorker(type)) {
      if (wasActive) {
        const ft = new FloatingText('Renovado!', '#44ff66', this.app.screen.width / 2, this.app.screen.height - 100, 1.0);
        this.floatingLayer.addChild(ft); this.floatingTexts.push(ft);
      } else {
        this.spawnWorkerNPC(type);
        const ft = new FloatingText(`${config.name} contratado!`, '#44ff66', this.app.screen.width / 2, this.app.screen.height - 100, 1.5);
        this.floatingLayer.addChild(ft); this.floatingTexts.push(ft);
      }
    }
  }

  private updateHirePanel() {
    const gs = this.gameState;
    const W = this.app.screen.width;
    const visibleCount = this.hireButtons.length || 3;
    const btnW = (W - 24) / visibleCount;
    const btnH = 34;

    for (const btn of this.hireButtons) {
      const config = WORKER_CONFIGS.find(w => w.type === btn.type)!;
      const active = gs.isWorkerActive(btn.type);
      const canAfford = gs.money >= config.hireCost;
      btn.bg.clear();
      btn.bg.roundRect(0, 0, btnW, btnH, 6);
      if (active) {
        const life = gs.getWorkerLife(btn.type);
        btn.bg.fill({ color: life < 30 ? 0x5a2a2a : 0x3a4a2a });
        const mins = Math.floor(life / 60);
        const secs = Math.floor(life % 60);
        btn.statusText.text = `${mins}:${secs.toString().padStart(2, '0')} Renovar`;
        btn.statusText.style.fill = life < 30 ? '#ff6644' : '#ffdd44';
      } else if (canAfford) {
        btn.bg.fill({ color: 0x2a4a2a });
        btn.statusText.text = `$${config.hireCost} Contratar`;
        btn.statusText.style.fill = '#44ff66';
      } else {
        btn.bg.fill({ color: 0x2a2a2a });
        btn.statusText.text = `$${config.hireCost} Contratar`;
        btn.statusText.style.fill = '#666666';
      }
    }
  }

  private spawnSavedWorkers() {
    const gs = this.gameState;
    for (const config of WORKER_CONFIGS) {
      if (gs.isWorkerActive(config.type)) this.spawnWorkerNPC(config.type);
    }
  }

  private spawnWorkerNPC(type: WorkerType) {
    if (this.workerNPCs.has(type)) return;
    const container = new Container();
    let homeX: number, homeY: number;
    let skin: number, shirt: number, pants: number, hat: number | undefined;

    switch (type) {
      case 'cacador':
        homeX = this.depositoX + 30; homeY = this.depositoY;
        skin = 0xb87333; shirt = 0x2a7a2a; pants = 0x3a4a2a; hat = 0x8a7a2a;
        break;
      case 'cozinheiro':
        homeX = this.fogueiraX - 30; homeY = this.fogueiraY;
        skin = 0xd4a574; shirt = 0xdddddd; pants = 0x334455; hat = 0xffffff;
        break;
      case 'carregador':
        homeX = this.bancadaX + 30; homeY = this.bancadaY;
        skin = 0xc68642; shirt = 0x3366aa; pants = 0x334455; hat = undefined;
        break;
      case 'garcom':
        homeX = this.bancadaX + 50; homeY = this.bancadaY;
        skin = 0xd4a574; shirt = 0x222222; pants = 0x222222; hat = undefined;
        break;
    }

    container.x = homeX; container.y = homeY;
    const shadow = new Graphics();
    shadow.ellipse(0, 34, 8, 3); shadow.fill({ color: 0x000000, alpha: 0.2 });
    container.addChild(shadow);

    const gfx = new Graphics();
    drawPerson(gfx, skin, shirt, pants, hat);
    container.addChild(gfx);

    const carryText = new Text({
      text: '',
      style: new TextStyle({ fontSize: 9, fontFamily: 'Arial', fontWeight: 'bold', fill: '#ffaa44',
        dropShadow: { color: '#000000', blur: 2, distance: 1 } }),
    });
    carryText.anchor.set(0.5); carryText.y = -28;
    container.addChild(carryText);

    const lifeBar = new ProgressBar({
      width: 36, height: 4,
      bgColor: 0x333333, fillColor: 0x44cc44,
      borderColor: 0x555555, showText: false, radius: 2,
    });
    lifeBar.x = -18; lifeBar.y = -36;
    container.addChild(lifeBar);

    this.workerLayer.addChild(container);
    const worker: WorkerNPC = {
      type, container, gfx, carryText, lifeBar,
      x: homeX, y: homeY, homeX, homeY,
      state: 'IDLE',
      target: null, itemTarget: null, moneyTarget: null,
      carrying: 0, cookTimer: 0, cooldown: 0, depositTimer: 0,
    };
    this.workerNPCs.set(type, worker);
  }

  private despawnWorkerNPC(type: WorkerType) {
    const worker = this.workerNPCs.get(type);
    if (!worker) return;
    this.workerLayer.removeChild(worker.container);
    this.workerNPCs.delete(type);
  }

  private onWorkerExpired(type: WorkerType) {
    const worker = this.workerNPCs.get(type);
    if (worker) {
      const ft = new FloatingText('Tempo esgotado!', '#ff6644', worker.x, worker.y - 40, 1.5);
      this.floatingLayer.addChild(ft); this.floatingTexts.push(ft);
    }
    this.despawnWorkerNPC(type);
  }

  private updateWorkerAI(worker: WorkerNPC, dt: number) {
    const gs = this.gameState;
    const config = WORKER_CONFIGS.find(w => w.type === worker.type)!;
    const lifePct = gs.getWorkerLife(worker.type) / config.lifespan;
    worker.lifeBar.setProgress(lifePct);

    switch (worker.type) {
      case 'cacador': this.updateCacadorWorker(worker, dt); break;
      case 'cozinheiro': this.updateCozinheiroWorker(worker, dt); break;
      case 'carregador': this.updateCarregadorWorker(worker, dt); break;
      case 'garcom': this.updateGarcomWorker(worker, dt); break;
    }
  }

  // ─── Cacador Worker AI ─────────────────────

  private updateCacadorWorker(w: WorkerNPC, dt: number) {
    const gs = this.gameState;
    const speed = 120;
    w.cooldown = Math.max(0, w.cooldown - dt);

    switch (w.state) {
      case 'IDLE': case 'SEEKING': {
        if (!w.target || w.target.dead) w.target = this.findNearestAnimalFrom(w.x, w.y);
        if (!w.target) { w.state = 'IDLE'; break; }
        const dx = w.target.x - w.x;
        w.container.scale.x = dx > 0 ? 1 : -1;
        const r = this.moveToward(w.x, w.y, w.target.x, w.target.y, speed, dt);
        w.x = r.x; w.y = r.y; w.container.x = w.x; w.container.y = w.y;
        if (r.arrived || this.distTo(w.target.x, w.target.y, w.x, w.y) < 50) {
          w.state = 'ATTACKING'; w.cooldown = 0;
        }
        break;
      }
      case 'ATTACKING': {
        if (!w.target || w.target.dead) { w.state = 'COLLECTING'; break; }
        const dist = this.distTo(w.target.x, w.target.y, w.x, w.y);
        if (dist > 80) {
          const r = this.moveToward(w.x, w.y, w.target.x, w.target.y, speed, dt);
          w.x = r.x; w.y = r.y; w.container.x = w.x; w.container.y = w.y;
          break;
        }
        if (w.cooldown <= 0) {
          w.cooldown = gs.getAttackCooldown() + 0.1;
          const damage = gs.getWeaponDamage();
          w.target.hp -= damage;
          this.updateAnimalHpBar(w.target);
          w.target.container.x = w.target.x + (Math.random() - 0.5) * 6;
          if (w.target.hp <= 0) this.killAnimal(w.target);
        }
        break;
      }
      case 'COLLECTING': {
        if (!w.itemTarget || !this.groundItems.includes(w.itemTarget)) {
          w.itemTarget = this.findNearestItemFrom(w.x, w.y, 'carne_crua');
        }
        if (!w.itemTarget) {
          if (w.carrying > 0) { w.state = 'RETURNING'; }
          else { w.state = 'SEEKING'; w.target = null; }
          break;
        }
        const dx = w.itemTarget.x - w.x;
        w.container.scale.x = dx > 0 ? 1 : -1;
        const r = this.moveToward(w.x, w.y, w.itemTarget.x, w.itemTarget.y, speed, dt);
        w.x = r.x; w.y = r.y; w.container.x = w.x; w.container.y = w.y;
        if (r.arrived) {
          w.carrying += w.itemTarget.amount;
          this.removeGroundItem(w.itemTarget);
          w.itemTarget = null;
          if (w.carrying >= gs.getCarneCapacity()) {
            w.state = 'RETURNING';
          } else {
            w.itemTarget = this.findNearestItemFrom(w.x, w.y, 'carne_crua');
            if (!w.itemTarget) { w.state = w.carrying > 0 ? 'RETURNING' : 'SEEKING'; }
          }
        }
        break;
      }
      case 'RETURNING': {
        const dx = this.depositoX - w.x;
        w.container.scale.x = dx > 0 ? 1 : -1;
        const r = this.moveToward(w.x, w.y, this.depositoX, this.depositoY, speed, dt);
        w.x = r.x; w.y = r.y; w.container.x = w.x; w.container.y = w.y;
        if (r.arrived) { w.state = 'DEPOSITING'; w.depositTimer = 0.3; }
        break;
      }
      case 'DEPOSITING': {
        w.depositTimer -= dt;
        if (w.depositTimer <= 0) {
          if (w.carrying > 0) {
            gs.depositCarne(w.carrying);
            const ft = new FloatingText(`+${w.carrying} deposito`, '#ff6644', w.x, w.y - 30, 0.8);
            this.floatingLayer.addChild(ft); this.floatingTexts.push(ft);
            w.carrying = 0;
          }
          w.state = 'SEEKING'; w.target = null;
        }
        break;
      }
    }
    w.carryText.text = w.carrying > 0 ? `Carne: ${w.carrying}` : '';
  }

  // ─── Cozinheiro Worker AI ──────────────────

  private updateCozinheiroWorker(w: WorkerNPC, dt: number) {
    const gs = this.gameState;
    const speed = 100;
    switch (w.state) {
      case 'IDLE': {
        if (gs.depositoCarne > 0) { w.state = 'FETCH_MEAT'; }
        if (Math.abs(w.x - w.homeX) > 5 || Math.abs(w.y - w.homeY) > 5) {
          const r = this.moveToward(w.x, w.y, w.homeX, w.homeY, speed, dt);
          w.x = r.x; w.y = r.y; w.container.x = w.x; w.container.y = w.y;
        }
        break;
      }
      case 'FETCH_MEAT': {
        const dx = this.depositoX - w.x;
        w.container.scale.x = dx > 0 ? 1 : -1;
        const r = this.moveToward(w.x, w.y, this.depositoX, this.depositoY, speed, dt);
        w.x = r.x; w.y = r.y; w.container.x = w.x; w.container.y = w.y;
        if (r.arrived) {
          if (gs.depositoCarne > 0) { gs.depositoCarne--; w.carrying = 1; w.state = 'WALK_TO_FOGUEIRA'; }
          else { w.state = 'IDLE'; }
        }
        break;
      }
      case 'WALK_TO_FOGUEIRA': {
        const dx = this.fogueiraX - w.x;
        w.container.scale.x = dx > 0 ? 1 : -1;
        const r = this.moveToward(w.x, w.y, this.fogueiraX, this.fogueiraY, speed, dt);
        w.x = r.x; w.y = r.y; w.container.x = w.x; w.container.y = w.y;
        if (r.arrived) { w.cookTimer = gs.getCookTime(); w.state = 'COOKING'; }
        break;
      }
      case 'COOKING': {
        w.cookTimer -= dt;
        if (w.cookTimer <= 0) {
          gs.bancadaCarne++; w.carrying = 0;
          const ft = new FloatingText('+1 assada', '#dd8833', w.x, w.y - 30, 0.8);
          this.floatingLayer.addChild(ft); this.floatingTexts.push(ft);
          w.state = 'IDLE';
        }
        break;
      }
    }
    if (w.state === 'COOKING') {
      const pct = Math.floor((1 - w.cookTimer / gs.getCookTime()) * 100);
      w.carryText.text = `Cozinhando ${pct}%`;
    } else {
      w.carryText.text = w.carrying > 0 ? 'Carne crua' : '';
    }
  }

  // ─── Carregador Worker AI ──────────────────

  private updateCarregadorWorker(w: WorkerNPC, dt: number) {
    const gs = this.gameState;
    const speed = gs.getCarregadorSpeed(110);
    switch (w.state) {
      case 'IDLE': {
        w.moneyTarget = this.findNearestMoneyFrom(w.x, w.y);
        if (w.moneyTarget) { w.state = 'WALK_TO_MONEY'; }
        else {
          if (Math.abs(w.x - w.homeX) > 5 || Math.abs(w.y - w.homeY) > 5) {
            const r = this.moveToward(w.x, w.y, w.homeX, w.homeY, speed, dt);
            w.x = r.x; w.y = r.y; w.container.x = w.x; w.container.y = w.y;
          }
        }
        break;
      }
      case 'WALK_TO_MONEY': {
        if (!w.moneyTarget || !this.groundMoneys.includes(w.moneyTarget)) {
          w.moneyTarget = null; w.state = 'IDLE'; break;
        }
        const dx = w.moneyTarget.x - w.x;
        w.container.scale.x = dx > 0 ? 1 : -1;
        const r = this.moveToward(w.x, w.y, w.moneyTarget.x, w.moneyTarget.y, speed, dt);
        w.x = r.x; w.y = r.y; w.container.x = w.x; w.container.y = w.y;
        if (r.arrived) {
          gs.money += w.moneyTarget.value;
          gs.totalEarned += w.moneyTarget.value;
          const ft = new FloatingText(`+${formatMoney(w.moneyTarget.value)}`, '#44ff66', w.x, w.y - 30, 0.8);
          this.floatingLayer.addChild(ft); this.floatingTexts.push(ft);
          this.removeGroundMoney(w.moneyTarget);
          w.moneyTarget = null;
          const radius = gs.getColectRadius();
          if (radius > 0) {
            for (let j = this.groundMoneys.length - 1; j >= 0; j--) {
              const m = this.groundMoneys[j];
              if (this.distTo(m.x, m.y, w.x, w.y) <= radius) {
                gs.money += m.value; gs.totalEarned += m.value;
                this.removeGroundMoney(m);
              }
            }
          }
          w.moneyTarget = this.findNearestMoneyFrom(w.x, w.y);
          if (!w.moneyTarget) w.state = 'IDLE';
        }
        break;
      }
    }
    w.carryText.text = '';
  }

  // ─── Worker find helpers ───────────────────

  private findNearestAnimalFrom(fx: number, fy: number): SpawnedAnimal | null {
    let nearest: SpawnedAnimal | null = null;
    let nearDist = Infinity;
    for (const a of this.spawnedAnimals) {
      if (a.dead) continue;
      const d = this.distTo(a.x, a.y, fx, fy);
      if (d < nearDist) { nearDist = d; nearest = a; }
    }
    return nearest;
  }

  private findNearestItemFrom(fx: number, fy: number, type: 'carne_crua' | 'madeira'): GroundItem | null {
    let nearest: GroundItem | null = null;
    let nearDist = Infinity;
    for (const item of this.groundItems) {
      if (item.type !== type) continue;
      const d = this.distTo(item.x, item.y, fx, fy);
      if (d < nearDist) { nearDist = d; nearest = item; }
    }
    return nearest;
  }

  private findNearestMoneyFrom(fx: number, fy: number): GroundMoney | null {
    let nearest: GroundMoney | null = null;
    let nearDist = Infinity;
    for (const m of this.groundMoneys) {
      const d = this.distTo(m.x, m.y, fx, fy);
      if (d < nearDist) { nearDist = d; nearest = m; }
    }
    return nearest;
  }

  // ─── Garcom Worker AI ─────────────────────

  private updateGarcomWorker(w: WorkerNPC, dt: number) {
    const gs = this.gameState;
    const speed = RESTAURANT_CONFIG.garcomSpeed;
    switch (w.state) {
      case 'IDLE': {
        const table = this.restaurantTables.find(t => t.state === 'WAITING_FOOD');
        if (table && gs.bancadaCarne > 0) {
          (w as any)._targetTable = table;
          w.state = 'FETCH_FOOD';
        } else {
          if (Math.abs(w.x - w.homeX) > 5 || Math.abs(w.y - w.homeY) > 5) {
            const r = this.moveToward(w.x, w.y, w.homeX, w.homeY, speed, dt);
            w.x = r.x; w.y = r.y; w.container.x = w.x; w.container.y = w.y;
          }
        }
        break;
      }
      case 'FETCH_FOOD': {
        const dx = this.bancadaX - w.x;
        w.container.scale.x = dx > 0 ? 1 : -1;
        const r = this.moveToward(w.x, w.y, this.bancadaX, this.bancadaY, speed, dt);
        w.x = r.x; w.y = r.y; w.container.x = w.x; w.container.y = w.y;
        if (r.arrived) {
          if (gs.bancadaCarne > 0) {
            gs.bancadaCarne--; w.carrying = 1; w.state = 'DELIVER_FOOD';
          } else {
            w.state = 'IDLE'; (w as any)._targetTable = null;
          }
        }
        break;
      }
      case 'DELIVER_FOOD': {
        const table = (w as any)._targetTable as RestaurantTable | undefined;
        if (!table || table.state !== 'WAITING_FOOD') {
          if (w.carrying > 0) { gs.bancadaCarne += w.carrying; w.carrying = 0; }
          w.state = 'IDLE'; (w as any)._targetTable = null;
          break;
        }
        const dx = table.x - w.x;
        w.container.scale.x = dx > 0 ? 1 : -1;
        const r = this.moveToward(w.x, w.y, table.x, table.y, speed, dt);
        w.x = r.x; w.y = r.y; w.container.x = w.x; w.container.y = w.y;
        if (r.arrived) {
          w.carrying = 0;
          table.state = 'EATING';
          table.eatTimer = RESTAURANT_CONFIG.eatTime;
          if (table.clientGfx) {
            const plate = new Graphics();
            plate.circle(0, 2, 4); plate.fill({ color: 0xdddddd });
            plate.circle(0, 2, 2); plate.fill({ color: 0xdd8833 });
            table.clientGfx.addChild(plate);
          }
          w.state = 'IDLE'; (w as any)._targetTable = null;
        }
        break;
      }
    }
    w.carryText.text = w.carrying > 0 ? 'Carne assada' : '';
  }

  // ─── CLIENT AI ────────────────────────────────

  private updateClients(dt: number) {
    for (let i = this.clients.length - 1; i >= 0; i--) {
      const client = this.clients[i];
      switch (client.state) {
        case 'WALKING_TO_BANCADA': {
          const result = this.moveToward(client.x, client.y, this.bancadaX + 25, this.bancadaY, 80, dt);
          client.x = result.x; client.y = result.y;
          client.container.x = client.x; client.container.y = client.y;
          client.container.scale.x = result.x > this.bancadaX ? -1 : 1;
          if (result.arrived) {
            if (this.gameState.bancadaCarne > 0) {
              client.state = 'BUYING'; client.buyTimer = 0.5;
            } else {
              client.state = 'WALKING_AWAY';
            }
          }
          break;
        }
        case 'BUYING': {
          client.buyTimer -= dt;
          if (client.buyTimer <= 0) {
            const value = this.gameState.sellCarne();
            if (value > 0) {
              client.moneyValue = value; client.state = 'DROPPING_MONEY';
            } else {
              client.state = 'WALKING_AWAY';
            }
          }
          break;
        }
        case 'DROPPING_MONEY': {
          this.spawnGroundMoney(
            this.bancadaX + (Math.random() - 0.5) * 30,
            this.bancadaY + 20 + Math.random() * 10,
            client.moneyValue,
          );
          const ft = new FloatingText('Comprou!', '#44ff66', client.x, client.y - 40, 1.0);
          this.floatingLayer.addChild(ft); this.floatingTexts.push(ft);
          client.state = 'WALKING_AWAY';
          break;
        }
        case 'WALKING_AWAY': {
          const exitX = this.bancadaX + 200;
          const result = this.moveToward(client.x, client.y, exitX, client.y, 80, dt);
          client.x = result.x; client.container.x = client.x;
          client.container.scale.x = 1;
          if (result.arrived) this.removeClient(client);
          break;
        }
      }
    }
  }

  // ─── UPGRADE PANEL ──────────────────────────

  private toggleUpgradePanel() {
    if (this.upgradeOpen) this.closeUpgradePanel();
    else this.openUpgradePanel();
  }

  private openUpgradePanel() {
    if (this.upgradeOverlay) return;
    const W = this.app.screen.width;
    const H = this.app.screen.height;
    this.upgradeOpen = true;
    this.upgradeOverlay = new Container();

    const backdrop = new Graphics();
    backdrop.rect(0, 0, W, H);
    backdrop.fill({ color: 0x000000, alpha: 0.7 });
    backdrop.eventMode = 'static';
    backdrop.on('pointerdown', () => this.closeUpgradePanel());
    this.upgradeOverlay.addChild(backdrop);

    const panelW = W * 0.85;
    const panelH = H * 0.65;
    const panelX = (W - panelW) / 2;
    const panelY = (H - panelH) / 2;

    const panel = new Panel({
      width: panelW, height: panelH,
      bgColor: 0x1a1a2e, bgAlpha: 0.95,
      borderColor: 0x4a3a2a, radius: 12,
    });
    panel.x = panelX; panel.y = panelY;
    panel.eventMode = 'static';
    this.upgradeOverlay.addChild(panel);

    const title = new Text({
      text: 'MELHORIAS',
      style: new TextStyle({ fontSize: 20, fontFamily: 'Arial', fontWeight: 'bold', fill: '#ffcc88' }),
    });
    title.anchor.set(0.5, 0);
    title.x = panelW / 2; title.y = 10;
    panel.addChild(title);

    const closeBtn = new Button({
      width: 30, height: 30, text: 'X', fontSize: 16,
      color: 0x553333, hoverColor: 0x884444, radius: 6,
      onClick: () => this.closeUpgradePanel(),
    });
    closeBtn.x = panelW - 40; closeBtn.y = 8;
    panel.addChild(closeBtn);

    this.buildUpgradeRows(panel, panelW, panelH);
    this.addChild(this.upgradeOverlay);
  }

  private closeUpgradePanel() {
    if (this.upgradeOverlay) {
      this.removeChild(this.upgradeOverlay);
      this.upgradeOverlay.destroy({ children: true });
      this.upgradeOverlay = null;
    }
    this.upgradeOpen = false;
  }

  private buildUpgradeRows(panel: Panel, panelW: number, _panelH: number) {
    const gs = this.gameState;
    const categories: { key: UpgradeConfig['category']; label: string }[] = [
      { key: 'cacador', label: 'Cacador' },
      { key: 'cozinheiro', label: 'Cozinheiro' },
      { key: 'carregador', label: 'Carregador' },
      { key: 'base', label: 'Base' },
    ];
    let y = 40;
    const rowW = panelW - 20;

    for (const cat of categories) {
      const upgrades = UPGRADE_CONFIGS.filter(u => u.category === cat.key);
      if (upgrades.length === 0) continue;
      const header = new Text({
        text: cat.label,
        style: new TextStyle({ fontSize: 14, fontFamily: 'Arial', fontWeight: 'bold', fill: '#ffaa66' }),
      });
      header.x = 10; header.y = y;
      panel.addChild(header);
      y += 20;

      for (const upgrade of upgrades) {
        const level = gs.getUpgradeLevel(upgrade.id);
        const isMaxed = level >= upgrade.maxLevel;
        const cost = gs.getUpgradeCost(upgrade.id);
        const canAfford = gs.canBuyUpgrade(upgrade.id);

        const rowBg = new Graphics();
        rowBg.roundRect(10, y, rowW, 30, 4);
        rowBg.fill({ color: 0x2a2a3a, alpha: 0.8 });
        panel.addChild(rowBg);

        const nameText = new Text({
          text: `${upgrade.name} [${level}/${upgrade.maxLevel}]`,
          style: new TextStyle({ fontSize: 11, fontFamily: 'Arial', fontWeight: 'bold', fill: isMaxed ? '#44dd66' : '#ffffff' }),
        });
        nameText.x = 16; nameText.y = y + 3;
        panel.addChild(nameText);

        const descText = new Text({
          text: upgrade.description,
          style: new TextStyle({ fontSize: 9, fontFamily: 'Arial', fill: '#888888' }),
        });
        descText.x = 16; descText.y = y + 17;
        panel.addChild(descText);

        if (isMaxed) {
          const maxText = new Text({
            text: 'MAX',
            style: new TextStyle({ fontSize: 11, fontFamily: 'Arial', fontWeight: 'bold', fill: '#44dd66' }),
          });
          maxText.anchor.set(1, 0.5);
          maxText.x = rowW; maxText.y = y + 15;
          panel.addChild(maxText);
        } else {
          const buyBtn = new Button({
            width: 70, height: 24, text: formatMoney(cost), fontSize: 10,
            color: canAfford ? 0x2d8a4e : 0x444444,
            hoverColor: canAfford ? 0x3aad62 : 0x444444,
            radius: 4,
            onClick: () => {
              if (gs.buyUpgrade(upgrade.id)) {
                this.closeUpgradePanel();
                this.openUpgradePanel();
              }
            },
          });
          buyBtn.x = rowW - 70; buyBtn.y = y + 3;
          panel.addChild(buyBtn);
        }
        y += 34;
      }
      y += 6;
    }
  }

  // ─── EXPAND BASE BUTTON ────────────────────

  private buildExpandBaseButton(_W: number, _H: number) {
    const gs = this.gameState;
    if (gs.campLevel >= CAMP_LEVELS.length) return;
    const container = new Container();
    this.expandBaseContainer = container;
    this.uiLayer.addChild(container);
    this.updateExpandBaseButton();
  }

  private updateExpandBaseButton() {
    const gs = this.gameState;
    if (!this.expandBaseContainer) return;
    this.expandBaseContainer.removeChildren();

    if (gs.campLevel >= CAMP_LEVELS.length) {
      this.expandBaseContainer.visible = false;
      return;
    }

    const W = this.app.screen.width;
    const next = CAMP_LEVELS[gs.campLevel];
    if (!next) return;

    const canAfford = gs.madeira >= next.costMadeira && gs.money >= next.costDinheiro;

    const bg = new Graphics();
    bg.roundRect(0, 0, 100, 44, 6);
    bg.fill({ color: canAfford ? 0x2a5a2a : 0x3a3a3a });
    bg.stroke({ color: canAfford ? 0x44aa66 : 0x555555, width: 1 });
    this.expandBaseContainer.addChild(bg);

    const title = new Text({
      text: 'Expandir Base',
      style: new TextStyle({ fontSize: 10, fontFamily: 'Arial', fontWeight: 'bold', fill: canAfford ? '#44ff66' : '#aaaaaa' }),
    });
    title.anchor.set(0.5, 0); title.x = 50; title.y = 3;
    this.expandBaseContainer.addChild(title);

    const costText = new Text({
      text: `${next.costMadeira} Mad + $${next.costDinheiro}`,
      style: new TextStyle({ fontSize: 9, fontFamily: 'Arial', fill: canAfford ? '#dddd88' : '#666666' }),
    });
    costText.anchor.set(0.5, 0); costText.x = 50; costText.y = 17;
    this.expandBaseContainer.addChild(costText);

    const nameText = new Text({
      text: next.name,
      style: new TextStyle({ fontSize: 8, fontFamily: 'Arial', fill: '#888888' }),
    });
    nameText.anchor.set(0.5, 0); nameText.x = 50; nameText.y = 30;
    this.expandBaseContainer.addChild(nameText);

    this.expandBaseContainer.x = 6;
    this.expandBaseContainer.y = this.app.screen.height - 140;
    this.expandBaseContainer.visible = true;

    bg.eventMode = 'static';
    bg.cursor = 'pointer';
    bg.on('pointerdown', () => this.onExpandBase());

    if (canAfford) {
      const pulse = 1 + Math.sin(Date.now() * 0.004) * 0.02;
      this.expandBaseContainer.scale.set(pulse);
    } else {
      this.expandBaseContainer.scale.set(1);
    }
  }

  private onExpandBase() {
    if (this.gameState.expandirBase()) {
      const ft = new FloatingText('Base Expandida!', '#44ff66', this.app.screen.width / 2, this.app.screen.height / 2, 2.0);
      this.floatingLayer.addChild(ft); this.floatingTexts.push(ft);
      this.onExit();
      this.onEnter();
    }
  }

  // ─── RESTAURANT SYSTEM ─────────────────────

  private buildRestaurantArea() {
    const gs = this.gameState;
    if (!gs.isConstruido('area_restaurante')) return;

    this.restaurantLayer.removeChildren();
    this.restaurantTables = [];
    this.tablePurchaseButtons = [];

    const baseX = this.worldW * 0.80;
    const baseY = this.campY + this.worldH * 0.15;

    const tablePositions = [
      { x: baseX - 25, y: baseY - 10 },
      { x: baseX + 25, y: baseY - 10 },
      { x: baseX - 25, y: baseY + 20 },
      { x: baseX + 25, y: baseY + 20 },
    ];

    const maxTables = gs.getMaxTables();
    for (let i = 0; i < maxTables; i++) {
      const pos = tablePositions[i];
      if (!pos) break;
      if (i < gs.mesasDesbloqueadas) {
        const container = new Container();
        container.x = pos.x; container.y = pos.y;
        const gfx = new Graphics();
        gfx.roundRect(-12, -6, 24, 12, 2); gfx.fill({ color: 0x8a6a3a });
        gfx.stroke({ color: 0x5a3a1a, width: 1 });
        gfx.roundRect(-16, -4, 4, 8, 1); gfx.fill({ color: 0x6a4a2a });
        gfx.roundRect(12, -4, 4, 8, 1); gfx.fill({ color: 0x6a4a2a });
        container.addChild(gfx);
        this.restaurantLayer.addChild(container);
        this.restaurantTables.push({
          container, gfx, x: pos.x, y: pos.y,
          state: 'EMPTY', clientGfx: null, eatTimer: 0,
        });
      } else {
        const btnContainer = new Container();
        btnContainer.x = pos.x; btnContainer.y = pos.y;
        const btnBg = new Graphics();
        btnBg.roundRect(-14, -8, 28, 16, 3);
        btnBg.fill({ color: 0x2a4a2a, alpha: 0.8 });
        btnBg.stroke({ color: 0x44aa66, width: 1 });
        btnContainer.addChild(btnBg);
        const plusText = new Text({
          text: `+$${RESTAURANT_CONFIG.tableCost}`,
          style: new TextStyle({ fontSize: 9, fontFamily: 'Arial', fontWeight: 'bold', fill: '#44ff66' }),
        });
        plusText.anchor.set(0.5);
        btnContainer.addChild(plusText);
        btnBg.eventMode = 'static';
        btnBg.cursor = 'pointer';
        btnBg.on('pointerdown', () => {
          if (gs.comprarMesa()) {
            this.buildRestaurantArea();
            this.buildHirePanel(this.app.screen.width, this.app.screen.height);
            const ft = new FloatingText('Mesa comprada!', '#44ff66', pos.x, pos.y - 20, 1.5);
            this.floatingLayer.addChild(ft); this.floatingTexts.push(ft);
          }
        });
        this.restaurantLayer.addChild(btnContainer);
        this.tablePurchaseButtons.push(btnContainer);
      }
    }
  }

  private updateRestaurantTables(dt: number) {
    const gs = this.gameState;
    if (!gs.isConstruido('area_restaurante')) return;

    this.restaurantSpawnTimer += dt;
    if (this.restaurantSpawnTimer >= 1.5) {
      this.restaurantSpawnTimer = 0;
      for (const table of this.restaurantTables) {
        if (table.state === 'EMPTY' && gs.bancadaCarne > 0 && gs.isWorkerActive('garcom')) {
          table.state = 'WAITING_FOOD';
          const clientGfx = new Graphics();
          clientGfx.circle(0, -14, 6); clientGfx.fill({ color: 0xd4a574 });
          const shirtColors = [0x4488cc, 0xcc4444, 0x44cc88, 0xcc8844];
          const shirtC = shirtColors[Math.floor(Math.random() * shirtColors.length)];
          clientGfx.roundRect(-5, -8, 10, 10, 2); clientGfx.fill({ color: shirtC });
          table.container.addChild(clientGfx);
          table.clientGfx = clientGfx;
          break;
        }
      }
    }

    for (const table of this.restaurantTables) {
      if (table.state === 'EATING') {
        table.eatTimer -= dt;
        if (table.eatTimer <= 0) {
          const mealValue = gs.getRestaurantMealValue();
          this.spawnGroundMoney(table.x + (Math.random() - 0.5) * 20, table.y + 15, mealValue);
          const ft = new FloatingText(`+$${mealValue}`, '#44ff66', table.x, table.y - 25, 1.0);
          this.floatingLayer.addChild(ft); this.floatingTexts.push(ft);
          if (table.clientGfx) {
            table.container.removeChild(table.clientGfx);
            table.clientGfx = null;
          }
          table.state = 'EMPTY';
        }
      }
    }

    for (const btn of this.tablePurchaseButtons) {
      const canAfford = gs.money >= RESTAURANT_CONFIG.tableCost;
      btn.alpha = canAfford ? 1.0 : 0.5;
    }
  }
}
