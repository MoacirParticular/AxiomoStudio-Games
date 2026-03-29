// ─── Gorillas — Geração e Destruição de Prédios ───────────────────────────────

export const BLOCK = 12; // tamanho de cada bloco em pixels

export interface Building {
  x: number;       // borda esquerda
  y: number;       // topo do prédio
  w: number;       // largura
  h: number;       // altura
  color: string;
  winColor: string;
  /** destroyed[col][row] = false → bloco destruído */
  destroyed: boolean[][];
  cols: number;
  rows: number;
}

const BUILDING_COLORS = [
  '#1a2d4a', '#28184a', '#184a28', '#4a2818',
  '#243660', '#362460', '#246036', '#603624',
];

const WINDOW_COLORS = ['#ffe44e', '#4eefff', '#ff9944', '#88ff66'];

/** Gera N prédios distribuídos uniformemente na tela */
export function generateBuildings(cw: number, ch: number): Building[] {
  const ground = ch - 46;
  const count = 8;
  const segW = cw / count;
  const minH = 130;
  const maxH = Math.min(400, ground - 20);
  const minW = 60;
  const maxW = 98;

  return Array.from({ length: count }, (_, i) => {
    const w = minW + Math.floor(Math.random() * (maxW - minW + 1));
    const h = minH + Math.floor(Math.random() * (maxH - minH + 1));
    const x = Math.round(i * segW + (segW - w) / 2);
    const y = ground - h;
    const cols = Math.ceil(w / BLOCK);
    const rows = Math.ceil(h / BLOCK);

    return {
      x, y, w, h,
      color: BUILDING_COLORS[i % BUILDING_COLORS.length],
      winColor: WINDOW_COLORS[i % WINDOW_COLORS.length],
      destroyed: Array.from({ length: cols }, () => new Array<boolean>(rows).fill(true)),
      cols,
      rows,
    };
  });
}

/**
 * Destrói todos os blocos dentro do raio de impacto.
 * @param cx, cy  centro da explosão em coordenadas de canvas
 */
export function blastBuilding(
  b: Building,
  cx: number,
  cy: number,
  radius: number,
): void {
  const lx = cx - b.x;
  const ly = cy - b.y;
  const r2 = radius * radius;

  for (let c = 0; c < b.cols; c++) {
    for (let r = 0; r < b.rows; r++) {
      if (!b.destroyed[c][r]) continue;
      const bx = (c + 0.5) * BLOCK - lx;
      const by = (r + 0.5) * BLOCK - ly;
      if (bx * bx + by * by <= r2) {
        b.destroyed[c][r] = false;
      }
    }
  }
}

/**
 * Retorna true se o ponto (x, y) está dentro de um bloco sólido.
 */
export function hitsSolid(
  buildings: Building[],
  x: number,
  y: number,
): boolean {
  for (const b of buildings) {
    if (x < b.x || x > b.x + b.w || y < b.y || y > b.y + b.h) continue;
    const c = Math.floor((x - b.x) / BLOCK);
    const r = Math.floor((y - b.y) / BLOCK);
    if (c >= 0 && c < b.cols && r >= 0 && r < b.rows && b.destroyed[c][r]) {
      return true;
    }
  }
  return false;
}

/**
 * Retorna o topo do prédio mais alto na faixa [x - hw, x + hw].
 * Usado para posicionar o gorila no topo.
 */
export function roofTopAt(buildings: Building[], bx: number, bw: number): number {
  for (const b of buildings) {
    if (b.x <= bx + bw / 2 && b.x + b.w >= bx + bw / 2) {
      return b.y;
    }
  }
  return 0;
}
