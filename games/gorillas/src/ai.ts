// ─── Gorillas — Inteligência Artificial ───────────────────────────────────────

import { GRAVITY } from './physics';

export type Difficulty = 'facil' | 'medio' | 'dificil';

export interface AIShot {
  /** displayAngle: 0-90 onde 90=vertical, 0=horizontal */
  displayAngle: number;
  force: number;
}

/**
 * Calcula o tiro da IA.
 * @param side 0 = gorila da esquerda (atira para direita), 1 = gorila da direita
 */
export function calcAIShot(
  difficulty: Difficulty,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  wind: number,
  side: 0 | 1,
): AIShot {
  switch (difficulty) {
    case 'facil':  return calcEasy();
    case 'medio':  return calcMedium(fromX, fromY, toX, toY);
    case 'dificil': return calcHard(fromX, fromY, toX, toY, wind, side);
  }
}

// ─── Fácil ────────────────────────────────────────────────────────────────────
function calcEasy(): AIShot {
  // Ângulo e força aleatórios; raramente acerta
  return {
    displayAngle: 20 + Math.random() * 55,
    force: 200 + Math.random() * 320,
  };
}

// ─── Médio ────────────────────────────────────────────────────────────────────
function calcMedium(
  fx: number, fy: number,
  tx: number, ty: number,
): AIShot {
  // Estima ângulo ignorando vento, adiciona erro de ±18°
  const dx = Math.abs(tx - fx);
  const dy = ty - fy; // positivo = alvo abaixo
  const rawDeg = Math.atan2(-dy, dx) * 180 / Math.PI;

  const dist = Math.hypot(dx, dy);
  const force = clamp(160 + dist * 0.9, 200, 680);

  const error = (Math.random() - 0.5) * 36;
  return {
    displayAngle: clamp(rawDeg + error, 5, 85),
    force: force + (Math.random() - 0.5) * 70,
  };
}

// ─── Difícil ──────────────────────────────────────────────────────────────────
function calcHard(
  fx: number, fy: number,
  tx: number, ty: number,
  wind: number,
  side: 0 | 1,
): AIShot {
  const result = searchBestShot(fx, fy, tx, ty, wind, side);

  if (result) {
    return {
      displayAngle: clamp(result.displayAngle + (Math.random() - 0.5) * 5, 5, 85),
      force: clamp(result.force + (Math.random() - 0.5) * 12, 120, 800),
    };
  }

  // Fallback para médio
  return calcMedium(fx, fy, tx, ty);
}

/**
 * Busca numérica: simula trajetórias para vários ângulos e forças,
 * retorna o que chega mais perto do alvo.
 * Trabalha sempre no frame do jogador 0 (vx positiva = para a direita);
 * para o jogador 1, o displayAngle resultante é o mesmo (espelhado internamente).
 */
function searchBestShot(
  fx: number, fy: number,
  tx: number, ty: number,
  wind: number,
  side: 0 | 1,
): { displayAngle: number; force: number } | null {
  const HIT_R = 32;
  const dt = 0.018;
  const MAX_STEPS = 380;

  // Converte coordenadas para frame "sempre atirando para a direita"
  const flipX = side === 1;
  const sfx = flipX ? -fx : fx;
  const stx = flipX ? -tx : tx;
  const swind = flipX ? -wind : wind;

  const forces = [180, 240, 310, 380, 450, 530, 610];

  let best: { displayAngle: number; force: number } | null = null;
  let bestDist = Infinity;

  for (const force of forces) {
    for (let aDeg = 8; aDeg <= 82; aDeg += 1.5) {
      const rad = (aDeg * Math.PI) / 180;
      let vx = force * Math.cos(rad);
      let vy = -force * Math.sin(rad);
      let px = sfx, py = fy;

      for (let s = 0; s < MAX_STEPS; s++) {
        vx += swind * dt;
        vy += GRAVITY * dt;
        px += vx * dt;
        py += vy * dt;

        const dist = Math.hypot(px - stx, py - ty);
        if (dist < bestDist) {
          bestDist = dist;
          best = { displayAngle: aDeg, force };
        }
        if (bestDist < HIT_R) return best;
        if (py > ty + 200 || px > stx + 400 || px < sfx - 100) break;
      }
    }
  }

  return bestDist < 80 ? best : null;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}
