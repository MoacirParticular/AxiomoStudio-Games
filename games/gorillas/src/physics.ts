// ─── Gorillas — Física de Projétil ────────────────────────────────────────────

export interface Vec2 {
  x: number;
  y: number;
}

/** Aceleração gravitacional em pixels/s² */
export const GRAVITY = 620;

/** Trail máximo de posições */
const MAX_TRAIL = 40;

export interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  active: boolean;
  trail: Vec2[];
}

/**
 * Cria um projétil.
 * @param angleDeg Ângulo em graus: 0=direita, 90=cima, 180=esquerda
 * @param force    Velocidade inicial em pixels/s
 */
export function launchProjectile(
  x: number,
  y: number,
  angleDeg: number,
  force: number,
): Projectile {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x,
    y,
    vx: force * Math.cos(rad),
    vy: -force * Math.sin(rad), // Y do canvas cresce para baixo
    active: true,
    trail: [],
  };
}

/**
 * Avança o projétil por dt segundos.
 * @param wind Aceleração horizontal do vento em pixels/s²
 */
export function stepProjectile(
  p: Projectile,
  wind: number,
  dt: number,
): void {
  p.trail.push({ x: p.x, y: p.y });
  if (p.trail.length > MAX_TRAIL) p.trail.shift();

  p.vx += wind * dt;
  p.vy += GRAVITY * dt;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
}

/**
 * Simula a trajetória completa e retorna os pontos.
 * Útil para preview de mira.
 */
export function simulateTrajectory(
  startX: number,
  startY: number,
  angleDeg: number,
  force: number,
  wind: number,
  maxSteps: number,
  dt: number,
  stopFn: (x: number, y: number) => boolean,
): Vec2[] {
  const rad = (angleDeg * Math.PI) / 180;
  let vx = force * Math.cos(rad);
  let vy = -force * Math.sin(rad);
  let px = startX;
  let py = startY;
  const pts: Vec2[] = [];

  for (let i = 0; i < maxSteps; i++) {
    vx += wind * dt;
    vy += GRAVITY * dt;
    px += vx * dt;
    py += vy * dt;
    pts.push({ x: px, y: py });
    if (stopFn(px, py)) break;
  }

  return pts;
}
