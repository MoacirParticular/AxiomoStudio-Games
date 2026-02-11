/**
 * GameState — estado central do jogo (apenas caminho feliz).
 * Campos salvos persistem entre sessões. Campos runtime resetam ao recarregar.
 */

// ─── Constantes ───
export const COOK_TIME = 3;           // segundos para assar 1 carne
export const BACKPACK_CAPACITY = 3;   // itens max na mochila
export const CARNE_SELL_VALUE = 10;   // valor por carne assada vendida
export const ANIMAL_HP = 3;           // HP base dos animais
export const ANIMAL_RESPAWN = 10;     // segundos para respawn
export const MAX_ANIMALS = 4;         // animais simultâneos na floresta
export const CLIENT_PATIENCE = 25;    // segundos que o cliente espera antes de desistir
export const MAX_CLIENTS_QUEUE = 5;   // máximo de clientes amontoados

// Workers
export const WORKER_COST = 2;
export const WORKER_SPEED = 100;
export const NUM_ASSADORES = 1;       // expansível depois — limita max workers

// Bag upgrades
export const BAG_UPGRADE_COST = 50;

// Contador
export const CONTADOR_COST = 300;

export type InventoryType = 'none' | 'carne_crua' | 'carne_assada';
export type WorkerType = 'cacador' | 'ajudante' | 'garcom' | 'contador';

// ─── Dados Salvos ───
export interface SaveData {
  money: number;
  depositoCarne: number;   // carne crua na mesa do assador (lado entrada)
  bancadaCarne: number;    // carne assada na mesa do assador (lado saída)
  balcaoVenda: number;     // carne assada no balcão de venda
  abates: number;
  clientesAtendidos: number;
  clientesPerdidos: number;
  satisfacaoTotal: number; // soma de todas as satisfações (para calcular média)
  workerCacador: number;
  workerAjudante: number;
  workerGarcom: number;
  workerContador: number;
  fase: number;
  faseAtendidos: number;
  fasePerdidos: number;
  faseSatisfacao: number;
  bagPlayer: number;
  bagAjudante: number;
  bagGarcom: number;
}

export class GameState {
  // Persistido
  money = 0;
  depositoCarne = 0;
  bancadaCarne = 0;
  balcaoVenda = 0;
  abates = 0;
  clientesAtendidos = 0;
  clientesPerdidos = 0;
  satisfacaoTotal = 0;   // soma acumulada (média = total / atendidos+perdidos)
  workerCacador = 0;
  workerAjudante = 0;
  workerGarcom = 0;
  workerContador = 0;
  fase = 1;
  faseAtendidos = 0;
  fasePerdidos = 0;
  faseSatisfacao = 0;
  bagPlayer = BACKPACK_CAPACITY;   // capacidade da mochila do jogador (upgradeable)
  bagAjudante = 1;                 // itens que ajudante carrega por viagem
  bagGarcom = 1;                   // itens que garçom carrega por viagem

  // Runtime (não salvo)
  fogueiraCarne = 0;       // carne assando no fogo (0 ou 1)
  fogueiraTimer = 0;       // tempo restante do cozimento
  playerInventoryType: InventoryType = 'none';
  playerInventoryCount = 0;

  // ─── Métodos do Player ───

  playerPickup(type: InventoryType, amount: number): boolean {
    if (type === 'none') return false;
    if (this.playerInventoryType !== 'none' && this.playerInventoryType !== type) return false;
    const space = this.bagPlayer - this.playerInventoryCount;
    if (space <= 0) return false;
    const toPickup = Math.min(amount, space);
    this.playerInventoryType = type;
    this.playerInventoryCount += toPickup;
    return true;
  }

  playerDropAll(): { type: InventoryType; count: number } {
    const result = { type: this.playerInventoryType, count: this.playerInventoryCount };
    this.playerInventoryType = 'none';
    this.playerInventoryCount = 0;
    return result;
  }

  isPlayerInventoryFull(): boolean {
    return this.playerInventoryCount >= this.bagPlayer;
  }

  // ─── Estações ───

  depositCarneNaMesa(amount: number) {
    this.depositoCarne += amount;
  }

  depositCarneNoBalcao(amount: number) {
    this.balcaoVenda += amount;
  }

  /** Fogueira: transfere carne crua → assada */
  updateFogueira(dt: number) {
    // Se não está assando, iniciar se tem carne crua
    if (this.fogueiraCarne === 0 && this.depositoCarne > 0) {
      this.depositoCarne--;
      this.fogueiraCarne = 1;
      this.fogueiraTimer = COOK_TIME;
    }

    // Assar
    if (this.fogueiraCarne > 0) {
      this.fogueiraTimer -= dt;
      if (this.fogueiraTimer <= 0) {
        this.fogueiraCarne = 0;
        this.fogueiraTimer = 0;
        this.bancadaCarne++;
      }
    }
  }

  /** Cliente compra carne do balcão */
  sellCarne(): number {
    if (this.balcaoVenda <= 0) return 0;
    this.balcaoVenda--;
    return CARNE_SELL_VALUE;
  }

  /** Registra satisfação de cliente atendido (0-10) */
  registerClienteAtendido(satisfacao: number) {
    this.clientesAtendidos++;
    const clamped = Math.max(0, Math.min(10, satisfacao));
    this.satisfacaoTotal += clamped;
    this.faseAtendidos++;
    this.faseSatisfacao += clamped;
  }

  /** Registra cliente que desistiu (satisfação 0) */
  registerClientePerdido() {
    this.clientesPerdidos++;
    this.fasePerdidos++;
    // satisfação 0 — não soma nada ao total
  }

  /** Média de satisfação (0-10), retorna -1 se sem dados.
   *  Conta apenas clientes servidos (perdidos já são punição por perda de receita). */
  getSatisfacaoMedia(): number {
    if (this.clientesAtendidos === 0) return -1;
    return this.satisfacaoTotal / this.clientesAtendidos;
  }

  // ─── Fase (Progressão) ───

  /** Satisfação média da fase atual (0-10), -1 se sem dados.
   *  Conta apenas clientes servidos. */
  getFaseSatisfacaoMedia(): number {
    if (this.faseAtendidos === 0) return -1;
    return this.faseSatisfacao / this.faseAtendidos;
  }

  /** Fase completa: 50+ servidos E satisfação média >= 7.5 */
  isFaseComplete(): boolean {
    return this.faseAtendidos >= 50 && this.getFaseSatisfacaoMedia() >= 7.5;
  }

  /** Avança para próxima fase, reseta contadores */
  advanceFase() {
    this.fase++;
    this.faseAtendidos = 0;
    this.fasePerdidos = 0;
    this.faseSatisfacao = 0;
  }

  // ─── Bag Upgrades ───

  upgradeBag(type: 'player' | 'ajudante' | 'garcom'): boolean {
    if (this.money < BAG_UPGRADE_COST) return false;
    this.money -= BAG_UPGRADE_COST;
    switch (type) {
      case 'player': this.bagPlayer++; break;
      case 'ajudante': this.bagAjudante++; break;
      case 'garcom': this.bagGarcom++; break;
    }
    return true;
  }

  // ─── Workers ───

  getWorkerCount(type: WorkerType): number {
    switch (type) {
      case 'cacador': return this.workerCacador;
      case 'ajudante': return this.workerAjudante;
      case 'garcom': return this.workerGarcom;
      case 'contador': return this.workerContador;
    }
  }

  getMaxWorkers(type: WorkerType): number {
    switch (type) {
      case 'cacador':  return this.fase >= 3 ? 2 : 1;
      case 'ajudante': return this.fase >= 2 ? 2 : 1;
      case 'garcom':   return this.fase >= 2 ? 2 : 1;
      case 'contador': return this.fase >= 2 ? 1 : 0;
    }
  }

  getWorkerCost(type: WorkerType): number {
    return type === 'contador' ? CONTADOR_COST : WORKER_COST;
  }

  canHireWorker(type: WorkerType): boolean {
    return this.money >= this.getWorkerCost(type) && this.getWorkerCount(type) < this.getMaxWorkers(type);
  }

  hireWorker(type: WorkerType): boolean {
    if (!this.canHireWorker(type)) return false;
    this.money -= this.getWorkerCost(type);
    switch (type) {
      case 'cacador': this.workerCacador++; break;
      case 'ajudante': this.workerAjudante++; break;
      case 'garcom': this.workerGarcom++; break;
      case 'contador': this.workerContador++; break;
    }
    return true;
  }

  // ─── Save/Load ───

  toSave(): SaveData {
    return {
      money: this.money,
      depositoCarne: this.depositoCarne,
      bancadaCarne: this.bancadaCarne,
      balcaoVenda: this.balcaoVenda,
      abates: this.abates,
      clientesAtendidos: this.clientesAtendidos,
      clientesPerdidos: this.clientesPerdidos,
      satisfacaoTotal: this.satisfacaoTotal,
      workerCacador: this.workerCacador,
      workerAjudante: this.workerAjudante,
      workerGarcom: this.workerGarcom,
      workerContador: this.workerContador,
      fase: this.fase,
      faseAtendidos: this.faseAtendidos,
      fasePerdidos: this.fasePerdidos,
      faseSatisfacao: this.faseSatisfacao,
      bagPlayer: this.bagPlayer,
      bagAjudante: this.bagAjudante,
      bagGarcom: this.bagGarcom,
    };
  }

  static fromSave(data: SaveData): GameState {
    const gs = new GameState();
    gs.money = data.money ?? 0;
    gs.depositoCarne = data.depositoCarne ?? 0;
    gs.bancadaCarne = data.bancadaCarne ?? 0;
    gs.balcaoVenda = data.balcaoVenda ?? 0;
    gs.abates = data.abates ?? 0;
    gs.clientesAtendidos = data.clientesAtendidos ?? 0;
    gs.clientesPerdidos = data.clientesPerdidos ?? 0;
    gs.satisfacaoTotal = data.satisfacaoTotal ?? 0;
    gs.workerCacador = data.workerCacador ?? 0;
    gs.workerAjudante = data.workerAjudante ?? 0;
    gs.workerGarcom = data.workerGarcom ?? 0;
    gs.workerContador = data.workerContador ?? 0;
    gs.fase = data.fase ?? 1;
    gs.faseAtendidos = data.faseAtendidos ?? 0;
    gs.fasePerdidos = data.fasePerdidos ?? 0;
    gs.faseSatisfacao = data.faseSatisfacao ?? 0;
    gs.bagPlayer = data.bagPlayer ?? BACKPACK_CAPACITY;
    gs.bagAjudante = data.bagAjudante ?? 1;
    gs.bagGarcom = data.bagGarcom ?? 1;
    return gs;
  }

  static createNew(): GameState {
    return new GameState();
  }
}
