// ─── Ice Hop — Player ─────────────────────────────────────────────────────────

export interface Particle {
  x: number; y: number;
  vx: number; vy: number;
  life: number;    // 1 → 0
  decay: number;   // per second
  r: number;
  color: string;
}

export interface Player {
  x: number;    // center x (world coords)
  y: number;    // center y (world coords, Y+ = down)
  w: number;
  h: number;
  vx: number;   // px/s
  vy: number;   // px/s (positive = downward)
  // Power-up
  jumpBoostTimer: number;  // segundos restantes
  // Visual squish (pouso/salto)
  squishX: number;  // multiplicador (1 = normal)
  squishY: number;
  facing: number;   // +1 direita, -1 esquerda
  // Partículas de pé
  footParticles: Particle[];
}

// Constantes de física
export const GRAVITY       = 1800;   // px/s²
export const JUMP_VY       = -820;   // px/s (negativo = subir)
export const BOOST_VY      = -1100;  // px/s com jump boost
export const SPRING_VY     = -1200;  // px/s plataforma mola
export const PLAYER_W      = 34;
export const PLAYER_H      = 40;
export const MOVE_SPEED    = 290;
export const BOOST_DURATION = 4;     // segundos de boost

export function createPlayer(startX: number, startY: number): Player {
  return {
    x: startX, y: startY,
    w: PLAYER_W, h: PLAYER_H,
    vx: 0, vy: 0,
    jumpBoostTimer: 0,
    squishX: 1, squishY: 1,
    facing: 1,
    footParticles: [],
  };
}
