// ─── Ice Hop — Plataformas ────────────────────────────────────────────────────

export type PlatformType = 'normal' | 'fragile' | 'moving' | 'spring';

export interface Platform {
  id: number;
  x: number;       // borda esquerda (world)
  y: number;       // borda superior (world, Y+ = baixo)
  w: number;
  h: number;
  type: PlatformType;
  // fragil
  cracked: boolean;
  breaking: boolean;
  breakTimer: number;   // 0 → BREAK_DURATION
  opacity: number;
  // movente
  moveSpeed: number;   // px/s
  moveDir: number;     // +1 ou -1
  moveMin: number;
  moveMax: number;
  // spring
  springComp: number;  // compressão visual 0→1
  // visual
  shimmerPhase: number;
}

export interface Coin {
  id: number;
  x: number;   // centro
  y: number;   // centro
  r: number;
  collected: boolean;
  collectTimer: number;
}

export interface BoostItem {
  id: number;
  x: number;   // centro
  y: number;   // centro
  r: number;
  collected: boolean;
  collectTimer: number;
  pulsePhase: number;
}

export const PLAT_W          = 80;
export const PLAT_H          = 13;
export const BREAK_DURATION  = 0.38;

let _uid = 1;
const uid = () => _uid++;

// ─── Factories ────────────────────────────────────────────────────────────────

export function makePlatform(
  x: number, y: number,
  type: PlatformType,
  boardW: number,
): Platform {
  const rangeW = boardW - PLAT_W;
  const halfRange = 80;
  return {
    id: uid(),
    x, y, w: PLAT_W, h: PLAT_H,
    type,
    cracked: false, breaking: false, breakTimer: 0, opacity: 1,
    moveSpeed: 55 + Math.random() * 90,
    moveDir: Math.random() < 0.5 ? 1 : -1,
    moveMin: Math.max(0, x - halfRange),
    moveMax: Math.min(rangeW, x + halfRange),
    springComp: 0,
    shimmerPhase: Math.random() * Math.PI * 2,
  };
}

// ─── Seleção de tipo conforme altitude ────────────────────────────────────────

function pickType(altitude: number): PlatformType {
  const r = Math.random();
  if (altitude < 200) {
    // Início: quase tudo normal
    return r < 0.88 ? 'normal' : r < 0.94 ? 'fragile' : r < 0.99 ? 'moving' : 'spring';
  } else if (altitude < 600) {
    return r < 0.60 ? 'normal' : r < 0.76 ? 'fragile' : r < 0.93 ? 'moving' : 'spring';
  } else {
    return r < 0.38 ? 'normal' : r < 0.58 ? 'fragile' : r < 0.84 ? 'moving' : 'spring';
  }
}

// Gap entre plataformas cresce com a altitude
function gap(altitude: number): number {
  const base = 85 + Math.min(altitude * 0.05, 55);
  return base + Math.random() * 55;
}

// ─── Geração inicial ──────────────────────────────────────────────────────────

export interface GeneratedSet {
  platforms: Platform[];
  coins: Coin[];
  boosts: BoostItem[];
}

export function generateInitial(
  boardW: number,
  boardH: number,
  playerY: number,
  playerH: number,
): GeneratedSet {
  const platforms: Platform[] = [];
  const coins: Coin[] = [];
  const boosts: BoostItem[] = [];

  // Plataforma logo abaixo do jogador
  const firstY = playerY + playerH / 2 + 6;
  platforms.push(makePlatform(boardW / 2 - PLAT_W / 2, firstY, 'normal', boardW));

  // Preenche tela toda para cima (Y menor = mais alto)
  let y = firstY - gap(0);
  while (y > firstY - boardH * 1.6) {
    const x = Math.random() * (boardW - PLAT_W);
    platforms.push(makePlatform(x, y, 'normal', boardW));
    y -= gap(0);
  }

  return { platforms, coins, boosts };
}

// ─── Geração procedural acima da câmera ───────────────────────────────────────

export function generateAbove(
  existing: Platform[],
  boardW: number,
  cameraTop: number,
  altitude: number,
): GeneratedSet {
  const newPlats: Platform[] = [];
  const newCoins: Coin[] = [];
  const newBoosts: BoostItem[] = [];

  // Y do topo mais alto entre as plataformas existentes
  let topY = existing.reduce((min, p) => Math.min(min, p.y), cameraTop);

  // Gera até 600px acima da câmera
  while (topY > cameraTop - 600) {
    topY -= gap(altitude);
    const x = Math.random() * (boardW - PLAT_W);
    const type = pickType(altitude);
    newPlats.push(makePlatform(x, topY, type, boardW));

    // Moeda ocasional acima da plataforma
    if (Math.random() < 0.20) {
      newCoins.push({
        id: uid(),
        x: x + PLAT_W / 2,
        y: topY - 32,
        r: 9,
        collected: false,
        collectTimer: 0,
      });
    }
    // Boost raro
    if (Math.random() < 0.048) {
      newBoosts.push({
        id: uid(),
        x: x + PLAT_W / 2,
        y: topY - 36,
        r: 13,
        collected: false,
        collectTimer: 0,
        pulsePhase: Math.random() * Math.PI * 2,
      });
    }
  }

  return { platforms: newPlats, coins: newCoins, boosts: newBoosts };
}
