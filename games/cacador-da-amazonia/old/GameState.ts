import { PHASES } from './config/phases';
import { WEAPONS } from './config/weapons';

// Tempo de cozimento na fogueira (segundos) — base, antes de upgrades
export const FOGUEIRA_COOK_TIME = 3;
// Valor base de venda de 1 carne assada — base, antes de upgrades
const CARNE_SELL_VALUE = 10;
// Custo em madeira para desbloquear cada zona (zona 0 = gratis)
export const ZONE_COSTS = [0, 5, 15];

// ─── Upgrades ──────────────────────────────────

export interface UpgradeConfig {
  id: string;
  name: string;
  description: string;
  maxLevel: number;
  baseCost: number;
  costMultiplier: number;
  category: 'cacador' | 'cozinheiro' | 'carregador' | 'base';
}

export const UPGRADE_CONFIGS: UpgradeConfig[] = [
  { id: 'ataque_velocidade', name: 'Velocidade de Ataque', description: '-5% cooldown/nivel',
    maxLevel: 10, baseCost: 100, costMultiplier: 1.5, category: 'cacador' },
  { id: 'carga_cacador', name: 'Capacidade de Carga', description: '+1 carne/nivel',
    maxLevel: 5, baseCost: 150, costMultiplier: 1.6, category: 'cacador' },
  { id: 'cozimento_velocidade', name: 'Velocidade de Cozimento', description: '-8% tempo/nivel',
    maxLevel: 10, baseCost: 120, costMultiplier: 1.5, category: 'cozinheiro' },
  { id: 'transporte_velocidade', name: 'Velocidade do Carregador', description: '+10% speed/nivel',
    maxLevel: 10, baseCost: 80, costMultiplier: 1.4, category: 'carregador' },
  { id: 'coleta_raio', name: 'Raio de Coleta', description: '+15px raio/nivel',
    maxLevel: 5, baseCost: 100, costMultiplier: 1.5, category: 'carregador' },
  { id: 'max_clientes', name: 'Clientes Maximos', description: '+1 cliente/nivel',
    maxLevel: 5, baseCost: 200, costMultiplier: 1.8, category: 'base' },
  { id: 'valor_carne', name: 'Valor da Carne', description: '+2 valor venda/nivel',
    maxLevel: 10, baseCost: 150, costMultiplier: 1.6, category: 'base' },
];

// ─── Construcoes ──────────────────────────────

export interface BuildingConfig {
  id: string;
  name: string;
  costMadeira: number;
  costDinheiro: number;
  buildTime: number;
  posXFactor: number;
  posYFactor: number;
  requiredCampLevel?: number;
}

export const BUILDINGS: BuildingConfig[] = [
  // Camp level 1
  { id: 'segunda_fogueira', name: 'Segunda Fogueira', costMadeira: 10, costDinheiro: 50, buildTime: 15, posXFactor: 0.48, posYFactor: 0.18 },
  { id: 'deposito_grande', name: 'Deposito Grande', costMadeira: 8, costDinheiro: 30, buildTime: 12, posXFactor: 0.12, posYFactor: 0.26 },
  { id: 'barraca_vendas', name: 'Barraca de Vendas', costMadeira: 15, costDinheiro: 80, buildTime: 20, posXFactor: 0.78, posYFactor: 0.12 },
  // Camp level 2
  { id: 'terceira_fogueira', name: 'Terceira Fogueira', costMadeira: 15, costDinheiro: 100, buildTime: 18, posXFactor: 0.62, posYFactor: 0.18, requiredCampLevel: 2 },
  { id: 'deposito_extra', name: 'Deposito Extra', costMadeira: 12, costDinheiro: 60, buildTime: 14, posXFactor: 0.22, posYFactor: 0.30, requiredCampLevel: 2 },
  // Camp level 3
  { id: 'area_restaurante', name: 'Area do Restaurante', costMadeira: 25, costDinheiro: 300, buildTime: 25, posXFactor: 0.80, posYFactor: 0.22, requiredCampLevel: 3 },
  { id: 'cozinha_grande', name: 'Cozinha Grande', costMadeira: 20, costDinheiro: 200, buildTime: 20, posXFactor: 0.35, posYFactor: 0.30, requiredCampLevel: 3 },
];

// ─── Camp Levels ──────────────────────────────

export interface CampLevelConfig {
  level: number;
  name: string;
  costMadeira: number;
  costDinheiro: number;
  campYFactor: number;
  fenceWidthFactor: number;
}

export const CAMP_LEVELS: CampLevelConfig[] = [
  { level: 1, name: 'Barraco Pequeno', costMadeira: 0, costDinheiro: 0, campYFactor: 0.54, fenceWidthFactor: 0.75 },
  { level: 2, name: 'Barraco Medio', costMadeira: 30, costDinheiro: 500, campYFactor: 0.50, fenceWidthFactor: 0.85 },
  { level: 3, name: 'Barraco Grande', costMadeira: 60, costDinheiro: 2000, campYFactor: 0.46, fenceWidthFactor: 0.95 },
];

// ─── Restaurant Config ───────────────────────

export const RESTAURANT_CONFIG = {
  maxTablesPerLevel: [0, 1, 2, 4] as readonly number[],
  tableCost: 100,
  eatTime: 6,
  mealValue: 25,
  garcomSpeed: 100,
};

// ─── Trabalhadores Permanentes ───────────────

export type WorkerType = 'cacador' | 'cozinheiro' | 'carregador' | 'garcom';

export interface WorkerTypeConfig {
  type: WorkerType;
  name: string;
  hireCost: number;
  lifespan: number; // seconds
}

export const WORKER_CONFIGS: WorkerTypeConfig[] = [
  { type: 'cacador', name: 'Cacador', hireCost: 200, lifespan: 180 },
  { type: 'cozinheiro', name: 'Cozinheiro', hireCost: 150, lifespan: 180 },
  { type: 'carregador', name: 'Carregador', hireCost: 100, lifespan: 180 },
  { type: 'garcom', name: 'Garcom', hireCost: 250, lifespan: 180 },
];

export interface GameStateSave {
  money: number;
  currentPhase: number;
  phasesUnlocked: number[];
  weaponId: string;
  campLevel: number;
  upgradeLevels: Record<string, number>;
  totalKills: number;
  totalEarned: number;
  bossesDefeated: string[];
  depositoCarne: number;
  bancadaCarne: number;
  madeira: number;
  zonasDesbloqueadas: number[];
  construcoesProntas: string[];
  workerCacadorLife: number;
  workerCozinheiroLife: number;
  workerCarregadorLife: number;
  workerGarcomLife: number;
  mesasDesbloqueadas: number;
}

export class GameState {
  money = 0;
  currentPhase = 0;
  phasesUnlocked: number[] = [0];
  weaponId = 'facão';
  campLevel = 1;
  upgradeLevels: Record<string, number> = {};
  totalKills = 0;
  totalEarned = 0;
  bossesDefeated: string[] = [];

  // Fluxo fisico (salvos)
  depositoCarne = 0;   // carne crua na area de deposito
  bancadaCarne = 0;    // carne assada pronta na bancada
  madeira = 0;         // madeira acumulada
  zonasDesbloqueadas: number[] = [0]; // zonas abertas

  // Construcoes (salvo)
  construcoesProntas: string[] = [];

  // Workers (salvo — vida restante em segundos, 0 = inativo)
  workerCacadorLife = 0;
  workerCozinheiroLife = 0;
  workerCarregadorLife = 0;
  workerGarcomLife = 0;

  // Restaurante (salvo)
  mesasDesbloqueadas = 0;

  // Player inventory (runtime — nao salvo)
  playerInventoryType: 'none' | 'carne_crua' | 'carne_assada' | 'madeira' = 'none';
  playerInventoryCount = 0;

  // Fogueira runtime (nao salvo)
  fogueiraCarne = 0;   // carne sendo assada (0 ou 1)
  fogueiraTimer = 0;   // timer do cozimento atual

  // Construcao runtime (nao salvo)
  construcaoAtual: string | null = null;
  construcaoTimer = 0;
  construcaoBuildTime = 0;
  fogueira2Carne = 0;  // segunda fogueira: carne sendo assada
  fogueira2Timer = 0;  // segunda fogueira: timer
  fogueira3Carne = 0;  // terceira fogueira: carne sendo assada
  fogueira3Timer = 0;  // terceira fogueira: timer

  static createNew(): GameState {
    return new GameState();
  }

  static fromSave(data: GameStateSave): GameState {
    const state = new GameState();
    state.money = data.money ?? 0;
    state.currentPhase = data.currentPhase ?? 0;
    state.phasesUnlocked = data.phasesUnlocked ?? [0];
    state.weaponId = data.weaponId ?? 'facão';
    state.campLevel = data.campLevel ?? 1;
    state.upgradeLevels = data.upgradeLevels ?? {};
    state.totalKills = data.totalKills ?? 0;
    state.totalEarned = data.totalEarned ?? 0;
    state.bossesDefeated = data.bossesDefeated ?? [];
    state.depositoCarne = data.depositoCarne ?? 0;
    state.bancadaCarne = data.bancadaCarne ?? 0;
    state.madeira = data.madeira ?? 0;
    state.zonasDesbloqueadas = data.zonasDesbloqueadas ?? [0];
    state.construcoesProntas = data.construcoesProntas ?? [];
    state.workerCacadorLife = data.workerCacadorLife ?? 0;
    state.workerCozinheiroLife = data.workerCozinheiroLife ?? 0;
    state.workerCarregadorLife = data.workerCarregadorLife ?? 0;
    state.workerGarcomLife = data.workerGarcomLife ?? 0;
    state.mesasDesbloqueadas = data.mesasDesbloqueadas ?? 0;
    return state;
  }

  toSave(): GameStateSave {
    return {
      money: this.money,
      currentPhase: this.currentPhase,
      phasesUnlocked: this.phasesUnlocked,
      weaponId: this.weaponId,
      campLevel: this.campLevel,
      upgradeLevels: this.upgradeLevels,
      totalKills: this.totalKills,
      totalEarned: this.totalEarned,
      bossesDefeated: this.bossesDefeated,
      depositoCarne: this.depositoCarne,
      bancadaCarne: this.bancadaCarne,
      madeira: this.madeira,
      zonasDesbloqueadas: this.zonasDesbloqueadas,
      construcoesProntas: this.construcoesProntas,
      workerCacadorLife: this.workerCacadorLife,
      workerCozinheiroLife: this.workerCozinheiroLife,
      workerCarregadorLife: this.workerCarregadorLife,
      workerGarcomLife: this.workerGarcomLife,
      mesasDesbloqueadas: this.mesasDesbloqueadas,
    };
  }

  update(dt: number) {
    this.updateFogueira(dt);
  }

  getWeaponDamage(): number {
    const weapon = WEAPONS.find(w => w.id === this.weaponId);
    return weapon?.damage ?? 10;
  }

  // ─── Fogueira ──────────────────────────────────

  updateFogueira(dt: number) {
    const cookTime = this.getCookTime();

    // Fogueira 1
    if (this.fogueiraCarne > 0) {
      this.fogueiraTimer -= dt;
      if (this.fogueiraTimer <= 0) {
        this.fogueiraCarne = 0;
        this.fogueiraTimer = 0;
        this.bancadaCarne++;
      }
    } else if (this.depositoCarne > 0) {
      this.depositoCarne--;
      this.fogueiraCarne = 1;
      this.fogueiraTimer = cookTime;
    }

    // Fogueira 2 (se construida)
    if (this.isConstruido('segunda_fogueira')) {
      if (this.fogueira2Carne > 0) {
        this.fogueira2Timer -= dt;
        if (this.fogueira2Timer <= 0) {
          this.fogueira2Carne = 0;
          this.fogueira2Timer = 0;
          this.bancadaCarne++;
        }
      } else if (this.depositoCarne > 0) {
        this.depositoCarne--;
        this.fogueira2Carne = 1;
        this.fogueira2Timer = cookTime;
      }
    }

    // Fogueira 3 (se construida)
    if (this.isConstruido('terceira_fogueira')) {
      if (this.fogueira3Carne > 0) {
        this.fogueira3Timer -= dt;
        if (this.fogueira3Timer <= 0) {
          this.fogueira3Carne = 0;
          this.fogueira3Timer = 0;
          this.bancadaCarne++;
        }
      } else if (this.depositoCarne > 0) {
        this.depositoCarne--;
        this.fogueira3Carne = 1;
        this.fogueira3Timer = cookTime;
      }
    }
  }

  // ─── Helpers ───────────────────────────────────

  depositCarne(amount: number) {
    this.depositoCarne += amount;
  }

  sellCarne(): number {
    if (this.bancadaCarne <= 0) return 0;
    this.bancadaCarne--;
    return this.getCarneSellValue();
  }

  // ─── Offline progress ─────────────────────────

  applyOfflineProgress(seconds: number) {
    // Simular fogueira offline com eficiencia de 50%
    const effectiveSeconds = seconds * 0.5;
    const cookTime = this.getCookTime();
    let slots = 1;
    if (this.isConstruido('segunda_fogueira')) slots++;
    if (this.isConstruido('terceira_fogueira')) slots++;
    const possibleCooksPerSlot = Math.floor(effectiveSeconds / cookTime);
    const totalPossible = possibleCooksPerSlot * slots;
    const actualCooks = Math.min(totalPossible, this.depositoCarne);
    this.depositoCarne -= actualCooks;
    this.bancadaCarne += actualCooks;
  }

  // ─── Zone unlock (madeira) ────────────────────

  desbloquearZona(index: number): boolean {
    if (this.zonasDesbloqueadas.includes(index)) return false;
    const cost = ZONE_COSTS[index];
    if (cost === undefined) return false;
    if (this.madeira < cost) return false;

    this.madeira -= cost;
    this.zonasDesbloqueadas.push(index);
    this.zonasDesbloqueadas.sort();
    return true;
  }

  // ─── Phase unlock ─────────────────────────────

  unlockPhase(phaseIndex: number): boolean {
    const phase = PHASES[phaseIndex];
    if (!phase) return false;
    if (this.phasesUnlocked.includes(phaseIndex)) return false;
    if (this.money < phase.unlockCost) return false;

    this.money -= phase.unlockCost;
    this.phasesUnlocked.push(phaseIndex);
    return true;
  }

  // ─── Construcao ────────────────────────────────

  isConstruido(id: string): boolean {
    return this.construcoesProntas.includes(id);
  }

  isConstruindo(): boolean {
    return this.construcaoAtual !== null;
  }

  iniciarConstrucao(id: string): boolean {
    if (this.isConstruido(id)) return false;
    if (this.isConstruindo()) return false;

    const config = BUILDINGS.find(b => b.id === id);
    if (!config) return false;
    if ((config.requiredCampLevel ?? 1) > this.campLevel) return false;
    if (this.madeira < config.costMadeira) return false;
    if (this.money < config.costDinheiro) return false;

    this.madeira -= config.costMadeira;
    this.money -= config.costDinheiro;
    this.construcaoAtual = id;
    this.construcaoTimer = 0;
    this.construcaoBuildTime = config.buildTime;
    return true;
  }

  /** Avanca timer. Retorna o ID da construcao se completou, null caso contrario. */
  updateConstrucao(dt: number): string | null {
    if (!this.construcaoAtual) return null;

    this.construcaoTimer += dt;
    if (this.construcaoTimer >= this.construcaoBuildTime) {
      const completedId = this.construcaoAtual;
      this.construcoesProntas.push(completedId);
      this.construcaoAtual = null;
      this.construcaoTimer = 0;
      this.construcaoBuildTime = 0;
      return completedId;
    }
    return null;
  }

  getConstrucaoProgress(): number {
    if (!this.construcaoAtual || this.construcaoBuildTime <= 0) return 0;
    return Math.min(1, this.construcaoTimer / this.construcaoBuildTime);
  }

  // ─── Workers ──────────────────────────────────

  isWorkerActive(type: WorkerType): boolean {
    return this.getWorkerLife(type) > 0;
  }

  getWorkerLife(type: WorkerType): number {
    switch (type) {
      case 'cacador': return this.workerCacadorLife;
      case 'cozinheiro': return this.workerCozinheiroLife;
      case 'carregador': return this.workerCarregadorLife;
      case 'garcom': return this.workerGarcomLife;
    }
  }

  private setWorkerLife(type: WorkerType, value: number) {
    switch (type) {
      case 'cacador': this.workerCacadorLife = value; break;
      case 'cozinheiro': this.workerCozinheiroLife = value; break;
      case 'carregador': this.workerCarregadorLife = value; break;
      case 'garcom': this.workerGarcomLife = value; break;
    }
  }

  hireWorker(type: WorkerType): boolean {
    const config = WORKER_CONFIGS.find(w => w.type === type);
    if (!config) return false;
    if (this.money < config.hireCost) return false;
    this.money -= config.hireCost;
    this.setWorkerLife(type, config.lifespan);
    return true;
  }

  /** Atualiza vida dos trabalhadores. Retorna lista dos que expiraram. */
  updateWorkers(dt: number): WorkerType[] {
    const expired: WorkerType[] = [];
    for (const config of WORKER_CONFIGS) {
      const life = this.getWorkerLife(config.type);
      if (life > 0) {
        const newLife = life - dt;
        if (newLife <= 0) {
          this.setWorkerLife(config.type, 0);
          expired.push(config.type);
        } else {
          this.setWorkerLife(config.type, newLife);
        }
      }
    }
    return expired;
  }

  // ─── Upgrades ─────────────────────────────────

  getUpgradeLevel(id: string): number {
    return this.upgradeLevels[id] ?? 0;
  }

  getUpgradeCost(id: string): number {
    const config = UPGRADE_CONFIGS.find(u => u.id === id);
    if (!config) return Infinity;
    const level = this.getUpgradeLevel(id);
    return Math.floor(config.baseCost * Math.pow(config.costMultiplier, level));
  }

  canBuyUpgrade(id: string): boolean {
    const config = UPGRADE_CONFIGS.find(u => u.id === id);
    if (!config) return false;
    const level = this.getUpgradeLevel(id);
    if (level >= config.maxLevel) return false;
    return this.money >= this.getUpgradeCost(id);
  }

  buyUpgrade(id: string): boolean {
    if (!this.canBuyUpgrade(id)) return false;
    const cost = this.getUpgradeCost(id);
    this.money -= cost;
    this.upgradeLevels[id] = (this.upgradeLevels[id] ?? 0) + 1;
    return true;
  }

  // ─── Computed Values (upgrade-aware) ──────────

  getAttackCooldown(): number {
    const level = this.getUpgradeLevel('ataque_velocidade');
    return 0.5 * (1 - 0.05 * level);
  }

  getCarneCapacity(): number {
    const base = this.isConstruido('deposito_grande') ? 8 : 5;
    const extraDeposito = this.isConstruido('deposito_extra') ? 3 : 0;
    const level = this.getUpgradeLevel('carga_cacador');
    return base + extraDeposito + level;
  }

  /** Player backpack capacity — how many items of one type the player can carry */
  getBackpackCapacity(): number {
    const base = 3;
    const level = this.getUpgradeLevel('carga_cacador');
    return base + level;
  }

  /** Try to add an item to player inventory. Returns amount actually picked up. */
  playerPickup(type: 'carne_crua' | 'carne_assada' | 'madeira', amount = 1): number {
    const cap = this.getBackpackCapacity();

    if (this.playerInventoryType === 'none' || this.playerInventoryCount === 0) {
      // Empty inventory, start new type
      this.playerInventoryType = type;
      const pickup = Math.min(amount, cap);
      this.playerInventoryCount = pickup;
      return pickup;
    }

    if (this.playerInventoryType !== type) {
      // Different type — can't mix
      return 0;
    }

    // Same type, add up to capacity
    const space = cap - this.playerInventoryCount;
    if (space <= 0) return 0;
    const pickup = Math.min(amount, space);
    this.playerInventoryCount += pickup;
    return pickup;
  }

  /** Remove one item from player inventory. Returns true if something was removed. */
  playerDropOne(): boolean {
    if (this.playerInventoryCount <= 0) return false;
    this.playerInventoryCount--;
    if (this.playerInventoryCount <= 0) {
      this.playerInventoryType = 'none';
    }
    return true;
  }

  /** Check if player inventory is full for a given type */
  isPlayerInventoryFull(type?: string): boolean {
    if (type && this.playerInventoryType !== 'none' && this.playerInventoryType !== type) return true;
    return this.playerInventoryCount >= this.getBackpackCapacity();
  }

  getCookTime(): number {
    const level = this.getUpgradeLevel('cozimento_velocidade');
    let time = FOGUEIRA_COOK_TIME * (1 - 0.08 * level);
    if (this.isConstruido('cozinha_grande')) time *= 0.85;
    return Math.max(0.3, time);
  }

  getCarregadorSpeed(base: number): number {
    const level = this.getUpgradeLevel('transporte_velocidade');
    return base * (1 + 0.10 * level);
  }

  getColectRadius(): number {
    const level = this.getUpgradeLevel('coleta_raio');
    return 5 + 15 * level;
  }

  getMaxClients(): number {
    const base = this.isConstruido('barraca_vendas') ? 5 : 3;
    const level = this.getUpgradeLevel('max_clientes');
    return base + level;
  }

  getCarneSellValue(): number {
    const level = this.getUpgradeLevel('valor_carne');
    return CARNE_SELL_VALUE + 2 * level;
  }

  // ─── Camp Expansion ──────────────────────────

  getCampLevelConfig(): CampLevelConfig {
    return CAMP_LEVELS[this.campLevel - 1] ?? CAMP_LEVELS[0];
  }

  expandirBase(): boolean {
    if (this.campLevel >= CAMP_LEVELS.length) return false;
    const next = CAMP_LEVELS[this.campLevel]; // campLevel is 1-indexed, array is 0-indexed
    if (!next) return false;
    if (this.madeira < next.costMadeira) return false;
    if (this.money < next.costDinheiro) return false;
    this.madeira -= next.costMadeira;
    this.money -= next.costDinheiro;
    this.campLevel = next.level;
    return true;
  }

  // ─── Restaurant ──────────────────────────────

  getMaxTables(): number {
    if (!this.isConstruido('area_restaurante')) return 0;
    return RESTAURANT_CONFIG.maxTablesPerLevel[this.campLevel] ?? 0;
  }

  comprarMesa(): boolean {
    const maxTables = this.getMaxTables();
    if (this.mesasDesbloqueadas >= maxTables) return false;
    if (this.money < RESTAURANT_CONFIG.tableCost) return false;
    this.money -= RESTAURANT_CONFIG.tableCost;
    this.mesasDesbloqueadas++;
    return true;
  }

  getRestaurantMealValue(): number {
    const level = this.getUpgradeLevel('valor_carne');
    return RESTAURANT_CONFIG.mealValue + 2 * level;
  }
}
