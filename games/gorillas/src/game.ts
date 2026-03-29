// ─── Gorillas — Estado e Lógica Central ───────────────────────────────────────

import { Building, generateBuildings, hitsSolid, blastBuilding } from './terrain';
import { Projectile, launchProjectile, stepProjectile } from './physics';
import { Difficulty, calcAIShot } from './ai';

// ─── Tipos ────────────────────────────────────────────────────────────────────

export type Phase =
  | 'menu'
  | 'setup'
  | 'input'       // aguardando input humano
  | 'ai-delay'    // IA "pensando"
  | 'flying'      // banana no ar
  | 'exploding'   // animação de explosão
  | 'roundover'   // alguém ganhou a rodada
  | 'gameover';   // alguém ganhou o jogo

export type GameMode = '1p' | '2p';

export interface Gorilla {
  x: number;     // centro x
  y: number;     // centro y do corpo
  alive: boolean;
}

export interface Explosion {
  x: number;
  y: number;
  r: number;       // raio atual
  maxR: number;    // raio final
  elapsed: number;
  duration: number;
  hitPlayer: number | null; // índice do gorila atingido
}

export interface Particle {
  x: number; y: number;
  vx: number; vy: number;
  life: number; // 1 → 0
  color: string;
  r: number;
}

export interface State {
  phase: Phase;
  mode: GameMode;
  difficulty: Difficulty;

  cw: number;
  ch: number;

  buildings: Building[];
  gorillas: [Gorilla, Gorilla];

  turn: 0 | 1;
  scores: [number, number];
  winTo: number;   // pontos para vencer o jogo

  wind: number;      // aceleração horizontal em pixels/s²
  windMps: number;   // valor para exibição (-10..+10 equivalente)

  projectile: Projectile | null;
  explosion: Explosion | null;
  particles: Particle[];

  /** displayAngle: 0-90 (0=horizontal, 90=vertical) — igual para ambos os jogadores */
  inputAngle: number;
  inputForce: number;

  aiDelay: number;         // countdown antes do tiro da IA
  roundWinner: number | null;
  gameWinner: number | null;
}

// ─── Constantes ───────────────────────────────────────────────────────────────

const GORILLA_ABOVE = 24; // pixels acima do topo do prédio para o centro do corpo
const WIN_TO = 3;

// ─── Construção do estado ─────────────────────────────────────────────────────

export function makeState(
  cw: number,
  ch: number,
  mode: GameMode,
  difficulty: Difficulty,
): State {
  const buildings = generateBuildings(cw, ch);
  const gorillas = placeGorillas(buildings);
  const { wind, windMps } = makeWind();

  return {
    phase: 'input',
    mode,
    difficulty,
    cw, ch,
    buildings,
    gorillas,
    turn: 0,
    scores: [0, 0],
    winTo: WIN_TO,
    wind,
    windMps,
    projectile: null,
    explosion: null,
    particles: [],
    inputAngle: 45,
    inputForce: 350,
    aiDelay: 0,
    roundWinner: null,
    gameWinner: null,
  };
}

export function resetRound(s: State): void {
  s.buildings = generateBuildings(s.cw, s.ch);
  const g = placeGorillas(s.buildings);
  s.gorillas[0] = g[0];
  s.gorillas[1] = g[1];
  const w = makeWind();
  s.wind = w.wind;
  s.windMps = w.windMps;
  s.projectile = null;
  s.explosion = null;
  s.particles = [];
  s.roundWinner = null;
  s.phase = 'input';
  s.inputAngle = 45;
  s.inputForce = 350;
  s.aiDelay = 0;
}

function placeGorillas(buildings: Building[]): [Gorilla, Gorilla] {
  const b0 = buildings[1];
  const b1 = buildings[buildings.length - 2];
  return [
    { x: b0.x + b0.w / 2, y: b0.y - GORILLA_ABOVE, alive: true },
    { x: b1.x + b1.w / 2, y: b1.y - GORILLA_ABOVE, alive: true },
  ];
}

function makeWind(): { wind: number; windMps: number } {
  // windMps: -9..+9 (positivo = para a direita)
  const windMps = (Math.random() - 0.5) * 18;
  const wind = windMps * 68;
  return { wind, windMps };
}

// ─── Conversão de ângulo ──────────────────────────────────────────────────────

/**
 * Converte displayAngle (0-90) para ângulo real de lançamento.
 * - Jogador 0 (esquerda): atira para a direita → angle = displayAngle
 * - Jogador 1 (direita):  atira para a esquerda → angle = 180 - displayAngle
 */
export function toActualAngle(displayAngle: number, side: 0 | 1): number {
  return side === 0 ? displayAngle : 180 - displayAngle;
}

// ─── Lançamento ───────────────────────────────────────────────────────────────

export function doLaunch(s: State): void {
  if (s.phase !== 'input' && s.phase !== 'ai-delay') return;
  const g = s.gorillas[s.turn];
  const actualAngle = toActualAngle(s.inputAngle, s.turn);
  // Mão do gorila: ligeiramente ao lado e acima do centro
  const handX = g.x + (s.turn === 0 ? 16 : -16);
  const handY = g.y - 10;
  s.projectile = launchProjectile(handX, handY, actualAngle, s.inputForce);
  s.phase = 'flying';
}

// ─── Agendar IA ───────────────────────────────────────────────────────────────

export function scheduleAI(s: State): void {
  if (s.mode === '1p' && s.turn === 1 && s.phase === 'input') {
    s.phase = 'ai-delay';
    s.aiDelay = 1.4; // pausa antes de atirar
  }
}

// ─── Update principal ─────────────────────────────────────────────────────────

export function update(s: State, dt: number): void {
  if (s.phase === 'flying')    updateFlying(s, dt);
  if (s.phase === 'exploding') updateExplosion(s, dt);
  if (s.phase === 'ai-delay')  updateAIDelay(s, dt);
  updateParticles(s, dt);
}

// ─── Voo ──────────────────────────────────────────────────────────────────────

function updateFlying(s: State, dt: number): void {
  const p = s.projectile!;
  stepProjectile(p, s.wind, dt);

  // Saiu da tela?
  if (p.x < -80 || p.x > s.cw + 80 || p.y > s.ch + 40) {
    miss(s);
    return;
  }

  // Atingiu o gorila adversário?
  const target = s.gorillas[s.turn === 0 ? 1 : 0];
  if (target.alive && Math.hypot(p.x - target.x, p.y - target.y) < 28) {
    triggerExplosion(s, p.x, p.y, 54, s.turn === 0 ? 1 : 0);
    return;
  }

  // Atingiu prédio ou chão?
  if (hitsSolid(s.buildings, p.x, p.y) || p.y >= s.ch - 46) {
    triggerExplosion(s, p.x, Math.min(p.y, s.ch - 46), 42, null);
  }
}

// ─── Explosão ─────────────────────────────────────────────────────────────────

function triggerExplosion(
  s: State,
  x: number,
  y: number,
  radius: number,
  hitPlayer: number | null,
): void {
  s.explosion = { x, y, r: 0, maxR: radius, elapsed: 0, duration: 0.55, hitPlayer };
  s.projectile = null;

  // Destrói blocos dos prédios
  for (const b of s.buildings) {
    blastBuilding(b, x, y, radius);
  }

  // Partículas
  spawnParticles(s, x, y, hitPlayer !== null);

  if (hitPlayer !== null) {
    s.gorillas[hitPlayer].alive = false;
    s.roundWinner = s.turn;
    s.scores[s.turn]++;
    if (s.scores[s.turn] >= s.winTo) {
      s.gameWinner = s.turn;
    }
  } else {
    s.roundWinner = null;
  }

  s.phase = 'exploding';
}

function updateExplosion(s: State, dt: number): void {
  const e = s.explosion!;
  e.elapsed += dt;
  e.r = Math.min(e.maxR, (e.elapsed / e.duration) * e.maxR * 1.2);

  if (e.elapsed >= e.duration) {
    s.explosion = null;
    if (s.roundWinner !== null) {
      s.phase = s.gameWinner !== null ? 'gameover' : 'roundover';
    } else {
      switchTurn(s);
    }
  }
}

// ─── Turno ────────────────────────────────────────────────────────────────────

function miss(s: State): void {
  s.projectile = null;
  switchTurn(s);
}

function switchTurn(s: State): void {
  s.turn = s.turn === 0 ? 1 : 0;
  s.phase = 'input';
  s.inputAngle = 45;
  s.inputForce = 350;
}

// ─── IA ───────────────────────────────────────────────────────────────────────

function updateAIDelay(s: State, dt: number): void {
  s.aiDelay -= dt;
  if (s.aiDelay > 0) return;

  const from = s.gorillas[1];
  const to   = s.gorillas[0];
  const shot = calcAIShot(
    s.difficulty,
    from.x, from.y,
    to.x,   to.y,
    s.wind,
    1, // jogador da direita
  );

  s.inputAngle = shot.displayAngle;
  s.inputForce = shot.force;
  doLaunch(s);
}

// ─── Partículas ───────────────────────────────────────────────────────────────

function spawnParticles(s: State, x: number, y: number, hitGorilla: boolean): void {
  for (let i = 0; i < 22; i++) {
    const a = Math.random() * Math.PI * 2;
    const spd = 70 + Math.random() * 230;
    s.particles.push({
      x, y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      life: 1,
      color: hitGorilla
        ? (Math.random() < 0.55 ? '#ff2244' : '#ff8833')
        : (Math.random() < 0.6  ? '#ffcc00' : '#ff7700'),
      r: 2 + Math.random() * 4.5,
    });
  }
}

function updateParticles(s: State, dt: number): void {
  for (const p of s.particles) {
    p.x  += p.vx * dt;
    p.y  += p.vy * dt;
    p.vy += 420 * dt; // gravidade nas partículas
    p.life -= 1.9 * dt;
  }
  s.particles = s.particles.filter(p => p.life > 0);
}
