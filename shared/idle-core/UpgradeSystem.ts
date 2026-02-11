/**
 * Sistema generico de upgrades para jogos idle.
 * Suporta custo escalavel e multiplicadores.
 */
export interface UpgradeConfig {
  id: string;
  name: string;
  description: string;
  baseCost: number;
  costMultiplier: number; // custo = baseCost * (costMultiplier ^ level)
  maxLevel?: number;
  effect: (level: number) => number; // retorna o valor do efeito baseado no nivel
}

export class Upgrade {
  config: UpgradeConfig;
  level = 0;

  constructor(config: UpgradeConfig) {
    this.config = config;
  }

  getCost(): number {
    return Math.floor(this.config.baseCost * Math.pow(this.config.costMultiplier, this.level));
  }

  canAfford(money: number): boolean {
    return money >= this.getCost();
  }

  isMaxed(): boolean {
    return this.config.maxLevel !== undefined && this.level >= this.config.maxLevel;
  }

  purchase(): number {
    if (this.isMaxed()) return 0;
    const cost = this.getCost();
    this.level++;
    return cost;
  }

  getEffect(): number {
    return this.config.effect(this.level);
  }
}

export class UpgradeManager {
  private upgrades = new Map<string, Upgrade>();

  register(config: UpgradeConfig) {
    this.upgrades.set(config.id, new Upgrade(config));
  }

  get(id: string): Upgrade | undefined {
    return this.upgrades.get(id);
  }

  getAll(): Upgrade[] {
    return Array.from(this.upgrades.values());
  }

  toJSON(): Record<string, number> {
    const data: Record<string, number> = {};
    for (const [id, upgrade] of this.upgrades) {
      data[id] = upgrade.level;
    }
    return data;
  }

  fromJSON(data: Record<string, number>) {
    for (const [id, level] of Object.entries(data)) {
      const upgrade = this.upgrades.get(id);
      if (upgrade) upgrade.level = level;
    }
  }
}
