/**
 * Centralização de cores e configurações visuais.
 * Quando tivermos sprites reais, trocaremos por paths de spritesheets aqui.
 */

// Cores dos personagens (placeholder visual)
export const COLORS = {
  player: 0x2d8a4e,       // verde escuro — Cauã
  animal: 0x8b4513,       // marrom — animais
  client: 0xdaa520,       // dourado — clientes
  // Itens
  carneRaw: 0xcc3333,     // vermelho — carne crua
  carneCooked: 0xff8c00,  // laranja — carne assada
  coin: 0xffd700,         // ouro — moeda
  wood: 0x8b6914,         // madeira
  // Estações
  mesaAssador: 0x6b4226,  // mesa marrom
  fogueira: 0xff4500,     // fogo
  balcao: 0x4a7c59,       // balcão verde
  // Workers
  workerCacador: 0xcc4444,   // vermelho — caçador
  workerAjudante: 0x44aa88,  // verde-água — ajudante
  workerGarcom: 0x4488cc,    // azul — garçom
  workerContador: 0x9966cc,  // roxo — contador
  banco: 0x4a5568,           // cinza-azulado — banco
  // Terreno
  grass: 0x3a7d44,        // grama escura
  grassLight: 0x4a9a54,   // grama clara
  dirt: 0x8b7355,         // terra
  dirtLight: 0x9b8365,    // terra clara
  water: 0x2980b9,        // água
  tree: 0x1a5c2a,         // árvore
  treeTrunk: 0x5c3a1e,    // tronco
} as const;

// Tamanhos dos sprites (placeholder)
export const SIZES = {
  player: 20,          // raio do jogador
  animal: 16,          // raio do animal
  client: 14,          // raio do cliente
  item: 8,             // raio dos itens no chão
  coin: 6,             // raio da moeda
  station: { w: 48, h: 32 },   // largura/altura estações
  tile: 32,            // tamanho do tile
} as const;

// Layout do mapa
export const MAP = {
  worldW: 1200,
  worldH: 900,
  // Floresta: metade superior
  forestY: 0,
  forestH: 450,
  // Acampamento: metade inferior
  campY: 450,
  campH: 450,
  // Mesa do Assador — unidade grande: entrada de carne crua à esquerda, fogo no centro, saída de assada à direita
  assador: {
    x: 350, y: 600,        // centro da mesa inteira
    w: 160, h: 48,          // tamanho total da mesa
    entradaX: 350 - 55,     // lado esquerdo para depositar carne crua
    fogueiraX: 350,          // centro onde assa
    saidaX: 350 + 55,       // lado direito para pegar carne assada
  },
  // Balcão de Venda — separado (deslocado à direita)
  balcaoVenda: { x: 750, y: 600 },
  // Spawn do jogador
  playerSpawn: { x: 500, y: 720 },
  // Banco (prédio no lado direito do mapa)
  banco: { x: 1050, y: 650, w: 64, h: 48 },
  // Hire zones (quadrados de compra no chão)
  hireZones: {
    cacador:  { x: 300, y: 800 },
    ajudante: { x: 500, y: 800 },
    garcom:   { x: 700, y: 800 },
    contador: { x: 900, y: 800 },
  },
} as const;
