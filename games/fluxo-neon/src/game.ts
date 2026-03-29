// ─── Fluxo Neon — Core Game Logic ────────────────────────────────────────────

export type Direction   = 'up' | 'down' | 'left' | 'right';
export type PowerUpType = 'shield' | 'slow' | 'invert';
export type GamePhase   = 'menu' | 'playing' | 'gameover';

export interface Vec2 { x: number; y: number; }

export interface FoodItem {
  id: number;
  x: number; y: number;
  value: number;
  radius: number;
  color: string;
  glowColor: string;
  pulsePhase: number;
}

export interface PowerUpItem {
  id: number;
  x: number; y: number;
  type: PowerUpType;
  radius: number;
  pulsePhase: number;
}

export interface Obstacle {
  x: number; y: number;
  w: number; h: number;
}

export interface Rift {
  id: number;
  x: number; y: number;
  radius: number;
  linkedTo: number;
  pulsePhase: number;
}

export interface Particle {
  x: number; y: number;
  vx: number; vy: number;
  life: number;   // 1 → 0
  decay: number;  // per second
  color: string;
  r: number;
}

export interface ActivePowerUp {
  type: PowerUpType;
  remaining: number;
  duration: number;
}

export interface GameState {
  // Snake
  trail: Vec2[];
  segmentCount: number;
  segmentSpacing: number;
  dir: Direction;
  pendingDir: Direction | null;
  speed: number;
  baseSpeed: number;
  headR: number;

  // Items
  food: FoodItem[];
  powerUps: PowerUpItem[];
  obstacles: Obstacle[];
  rifts: Rift[];

  // Effects
  particles: Particle[];

  // Score
  score: number;
  combo: number;
  comboTimer: number;
  comboTimeout: number;
  highScore: number;

  // Power-ups
  activePowerUps: ActivePowerUp[];
  hasShield: boolean;

  // State
  phase: GamePhase;
  time: number;
  deathTimer: number;  // counts up after death for delayed gameover
  spawnTimer: number;
  lastFoodId: number;
  lastItemId: number;

  // Board (game-local coords)
  boardW: number;
  boardH: number;
  boardOffsetY: number;

  // Avoid re-entering rift immediately
  riftCooldown: number;
}

// ─── Constants ────────────────────────────────────────────────────────────────

export const POWERUP_COLORS: Record<PowerUpType, { main: string; glow: string }> = {
  shield: { main: '#00ffff', glow: '#00ccff' },
  slow:   { main: '#ffaa00', glow: '#ff8800' },
  invert: { main: '#ff44ff', glow: '#cc00cc' },
};

export const POWERUP_ICONS: Record<PowerUpType, string> = {
  shield: '🛡',
  slow:   '🐢',
  invert: '🔄',
};

const POWERUP_DURATION = 7;
const COMBO_TIMEOUT    = 3.5;
const SEGMENT_SPACING  = 14;
const INITIAL_SEGMENTS = 8;
const INITIAL_SPEED    = 190;
const MAX_TRAIL        = 3000;

const FOOD_PALETTE = [
  { color: '#00ff88', glow: '#00dd66', value: 10 },
  { color: '#00eeff', glow: '#0099cc', value: 15 },
  { color: '#ff88ff', glow: '#cc44cc', value: 20 },
  { color: '#ffee00', glow: '#ddaa00', value: 25 },
];

// ─── Init ─────────────────────────────────────────────────────────────────────

export function createGame(boardW: number, boardH: number, boardOffsetY: number, hs: number): GameState {
  const cx = boardW / 2;
  const cy = boardH / 2;

  // Build initial trail pointing right (snake starts pointing right)
  const trail: Vec2[] = [];
  const trailLen = INITIAL_SEGMENTS * SEGMENT_SPACING + 100;
  for (let i = 0; i < trailLen; i++) {
    trail.push({ x: cx - i, y: cy });
  }

  const state: GameState = {
    trail,
    segmentCount: INITIAL_SEGMENTS,
    segmentSpacing: SEGMENT_SPACING,
    dir: 'right',
    pendingDir: null,
    speed: INITIAL_SPEED,
    baseSpeed: INITIAL_SPEED,
    headR: 9,
    food: [], powerUps: [], obstacles: [], rifts: [], particles: [],
    score: 0, combo: 0, comboTimer: 0, comboTimeout: COMBO_TIMEOUT, highScore: hs,
    activePowerUps: [], hasShield: false,
    phase: 'playing', time: 0, deathTimer: 0, spawnTimer: 0,
    lastFoodId: 0, lastItemId: 0,
    boardW, boardH, boardOffsetY,
    riftCooldown: 0,
  };

  spawnObstaclesAndRifts(state);
  for (let i = 0; i < 3; i++) spawnFood(state);

  return state;
}

function spawnObstaclesAndRifts(s: GameState) {
  const { boardW: bw, boardH: bh } = s;
  const cx = bw / 2, cy = bh / 2;

  // Obstacles — positioned away from spawn (center)
  const obstDefs = [
    { x: cx - 220, y: cy - 140, w: 70, h: 16 },
    { x: cx + 110, y: cy - 140, w: 16, h: 80 },
    { x: cx - 220, y: cy + 100, w: 70, h: 16 },
    { x: cx + 110, y: cy + 80,  w: 16, h: 80 },
  ];
  for (const o of obstDefs) {
    if (o.x > 30 && o.y > 30 && o.x + o.w < bw - 30 && o.y + o.h < bh - 30) {
      s.obstacles.push(o);
    }
  }

  // 2 paired rifts on the left/right edges
  if (bw > 350 && bh > 250) {
    const id1 = s.lastItemId++;
    const id2 = s.lastItemId++;
    s.rifts.push({ id: id1, x: bw * 0.12, y: bh * 0.5, radius: 22, linkedTo: id2, pulsePhase: 0 });
    s.rifts.push({ id: id2, x: bw * 0.88, y: bh * 0.5, radius: 22, linkedTo: id1, pulsePhase: Math.PI });
  }
}

// ─── Spawning ─────────────────────────────────────────────────────────────────

function spawnFood(s: GameState) {
  const margin = 45;
  const { boardW: bw, boardH: bh } = s;

  for (let attempt = 0; attempt < 12; attempt++) {
    const x = margin + Math.random() * (bw - 2 * margin);
    const y = margin + Math.random() * (bh - 2 * margin);

    if (isTooCloseToObstacle(s, x, y, 25)) continue;
    if (isTooCloseToHead(s, x, y, 100))    continue;
    if (isTooCloseToRift(s, x, y, 35))     continue;

    const c = FOOD_PALETTE[Math.floor(Math.random() * FOOD_PALETTE.length)];
    s.food.push({
      id: s.lastFoodId++, x, y,
      value: c.value,
      radius: 7 + Math.random() * 4,
      color: c.color, glowColor: c.glow,
      pulsePhase: Math.random() * Math.PI * 2,
    });
    return;
  }
}

function spawnPowerUp(s: GameState) {
  const margin = 55;
  const { boardW: bw, boardH: bh } = s;
  const types: PowerUpType[] = ['shield', 'slow', 'invert'];
  const type = types[Math.floor(Math.random() * types.length)];

  for (let attempt = 0; attempt < 12; attempt++) {
    const x = margin + Math.random() * (bw - 2 * margin);
    const y = margin + Math.random() * (bh - 2 * margin);

    if (isTooCloseToObstacle(s, x, y, 30)) continue;
    if (isTooCloseToHead(s, x, y, 80))     continue;
    if (isTooCloseToRift(s, x, y, 40))     continue;

    s.powerUps.push({ id: s.lastItemId++, x, y, type, radius: 13, pulsePhase: Math.random() * Math.PI * 2 });
    return;
  }
}

function isTooCloseToObstacle(s: GameState, x: number, y: number, pad: number) {
  return s.obstacles.some(o =>
    x > o.x - pad && x < o.x + o.w + pad &&
    y > o.y - pad && y < o.y + o.h + pad,
  );
}
function isTooCloseToHead(s: GameState, x: number, y: number, minDist: number) {
  const h = s.trail[0];
  return h ? Math.hypot(x - h.x, y - h.y) < minDist : false;
}
function isTooCloseToRift(s: GameState, x: number, y: number, minDist: number) {
  return s.rifts.some(r => Math.hypot(x - r.x, y - r.y) < minDist);
}

// ─── Input ────────────────────────────────────────────────────────────────────

export function handleInput(s: GameState, raw: Direction) {
  if (s.phase !== 'playing') return;

  const dir = isActiveInvert(s) ? flipDir(raw) : raw;
  if (!isOpposite(dir, s.dir)) s.pendingDir = dir;
}

function isActiveInvert(s: GameState) {
  return s.activePowerUps.some(p => p.type === 'invert');
}

function flipDir(d: Direction): Direction {
  return d === 'up' ? 'down' : d === 'down' ? 'up' : d === 'left' ? 'right' : 'left';
}

function isOpposite(a: Direction, b: Direction) {
  return (a === 'up' && b === 'down') || (a === 'down' && b === 'up') ||
         (a === 'left' && b === 'right') || (a === 'right' && b === 'left');
}

// ─── Update ───────────────────────────────────────────────────────────────────

export function update(s: GameState, dt: number) {
  if (s.phase !== 'playing') return;

  s.time       += dt;
  s.spawnTimer += dt;
  s.riftCooldown = Math.max(0, s.riftCooldown - dt);
  s.comboTimer  += dt;
  if (s.comboTimer > s.comboTimeout) s.combo = 0;

  // Apply pending direction
  if (s.pendingDir !== null) { s.dir = s.pendingDir; s.pendingDir = null; }

  // Effective speed (slow power-up)
  const slowed = s.activePowerUps.some(p => p.type === 'slow');
  s.speed = slowed ? s.baseSpeed * 0.5 : s.baseSpeed;

  // Move head
  const dv = dirToVec(s.dir);
  const prev = s.trail[0];
  const head: Vec2 = { x: prev.x + dv.x * s.speed * dt, y: prev.y + dv.y * s.speed * dt };
  s.trail.unshift(head);
  if (s.trail.length > MAX_TRAIL) s.trail.length = MAX_TRAIL;

  // Tick active power-ups
  for (let i = s.activePowerUps.length - 1; i >= 0; i--) {
    s.activePowerUps[i].remaining -= dt;
    if (s.activePowerUps[i].remaining <= 0) s.activePowerUps.splice(i, 1);
  }
  s.hasShield = s.activePowerUps.some(p => p.type === 'shield');

  // Tick pulses
  for (const f of s.food)    f.pulsePhase += dt * 3;
  for (const p of s.powerUps) p.pulsePhase += dt * 4;
  for (const r of s.rifts)   r.pulsePhase += dt * 2;

  // Tick particles
  for (let i = s.particles.length - 1; i >= 0; i--) {
    const p = s.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 180 * dt; // gravity
    p.vx *= 0.97;
    p.life -= p.decay * dt;
    if (p.life <= 0) s.particles.splice(i, 1);
  }

  // ── Wall collision ────────────────────────────────────────────────────────
  if (head.x < 0 || head.x > s.boardW || head.y < 0 || head.y > s.boardH) {
    die(s);
    return;
  }

  // ── Obstacle collision ────────────────────────────────────────────────────
  for (const obs of s.obstacles) {
    if (circleHitsRect(head.x, head.y, s.headR, obs)) {
      if (tryShield(s)) {
        pushOutOfRect(s, obs);
      } else {
        die(s); return;
      }
    }
  }

  // ── Self-collision ────────────────────────────────────────────────────────
  const skip = Math.ceil((s.headR * 3.5) / s.segmentSpacing) + 1;
  for (let seg = skip; seg < s.segmentCount - 1; seg++) {
    const pos = getTrailPosition(s.trail, seg * s.segmentSpacing);
    if (pos && Math.hypot(head.x - pos.x, head.y - pos.y) < s.headR * 1.3) {
      if (tryShield(s)) break;
      die(s); return;
    }
  }

  // ── Rift collision ────────────────────────────────────────────────────────
  if (s.riftCooldown <= 0) {
    for (const rift of s.rifts) {
      if (Math.hypot(head.x - rift.x, head.y - rift.y) < rift.radius) {
        const target = s.rifts.find(r => r.id === rift.linkedTo);
        if (target) {
          s.trail[0] = { x: target.x, y: target.y };
          burst(s, head.x, head.y, '#aa00ff', 18);
          burst(s, target.x, target.y, '#aa00ff', 18);
          s.riftCooldown = 1.2;
        }
        break;
      }
    }
  }

  // ── Food collision ────────────────────────────────────────────────────────
  for (let i = s.food.length - 1; i >= 0; i--) {
    const f = s.food[i];
    if (Math.hypot(head.x - f.x, head.y - f.y) < s.headR + f.radius) {
      eatFood(s, f, i);
    }
  }

  // ── Power-up collision ────────────────────────────────────────────────────
  for (let i = s.powerUps.length - 1; i >= 0; i--) {
    const p = s.powerUps[i];
    if (Math.hypot(head.x - p.x, head.y - p.y) < s.headR + p.radius) {
      collectPowerUp(s, p, i);
    }
  }

  // ── Spawning ──────────────────────────────────────────────────────────────
  if (s.food.length < 3) spawnFood(s);
  if (s.spawnTimer > 9 && s.powerUps.length < 2) {
    spawnPowerUp(s);
    s.spawnTimer = 0;
  }

  // ── Difficulty ramp ───────────────────────────────────────────────────────
  if (s.time > 20) {
    s.baseSpeed = INITIAL_SPEED + Math.min(130, (s.time - 20) * 2);
  }
}

// ─── Eat / Collect ────────────────────────────────────────────────────────────

function eatFood(s: GameState, f: FoodItem, idx: number) {
  s.food.splice(idx, 1);

  if (s.comboTimer < s.comboTimeout) {
    s.combo = Math.min(s.combo + 1, 8);
  } else {
    s.combo = 1;
  }
  s.comboTimer = 0;

  const mult = Math.max(1, s.combo);
  s.score += f.value * mult;
  s.segmentCount += 2;

  burst(s, f.x, f.y, f.glowColor, 14);
}

function collectPowerUp(s: GameState, pu: PowerUpItem, idx: number) {
  s.powerUps.splice(idx, 1);
  burst(s, pu.x, pu.y, POWERUP_COLORS[pu.type].glow, 22);

  const existing = s.activePowerUps.findIndex(p => p.type === pu.type);
  if (existing >= 0) s.activePowerUps.splice(existing, 1);
  s.activePowerUps.push({ type: pu.type, remaining: POWERUP_DURATION, duration: POWERUP_DURATION });
}

function tryShield(s: GameState): boolean {
  if (s.hasShield) {
    const idx = s.activePowerUps.findIndex(p => p.type === 'shield');
    if (idx >= 0) s.activePowerUps.splice(idx, 1);
    s.hasShield = false;
    burst(s, s.trail[0].x, s.trail[0].y, '#00ffff', 30);
    return true;
  }
  return false;
}

function die(s: GameState) {
  s.phase = 'gameover';
  if (s.score > s.highScore) s.highScore = s.score;
  burst(s, s.trail[0].x, s.trail[0].y, '#ff0044', 45);
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function burst(s: GameState, x: number, y: number, color: string, count: number) {
  if (s.particles.length > 200) return;
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const spd   = 60 + Math.random() * 220;
    s.particles.push({
      x, y,
      vx: Math.cos(angle) * spd, vy: Math.sin(angle) * spd - 80,
      life: 1, decay: 0.7 + Math.random() * 0.9,
      color, r: 2 + Math.random() * 3,
    });
  }
}

function circleHitsRect(cx: number, cy: number, cr: number, r: Obstacle): boolean {
  const nearX = Math.max(r.x, Math.min(cx, r.x + r.w));
  const nearY = Math.max(r.y, Math.min(cy, r.y + r.h));
  return Math.hypot(cx - nearX, cy - nearY) < cr;
}

function pushOutOfRect(s: GameState, obs: Obstacle) {
  const h = s.trail[0];
  const edges = [
    { x: obs.x - s.headR - 1, y: h.y },
    { x: obs.x + obs.w + s.headR + 1, y: h.y },
    { x: h.x, y: obs.y - s.headR - 1 },
    { x: h.x, y: obs.y + obs.h + s.headR + 1 },
  ];
  edges.sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y));
  s.trail[0] = edges[0];
}

export function dirToVec(dir: Direction): Vec2 {
  switch (dir) {
    case 'up':    return { x: 0, y: -1 };
    case 'down':  return { x: 0, y:  1 };
    case 'left':  return { x: -1, y: 0 };
    case 'right': return { x:  1, y: 0 };
  }
}

/** Return board position at `distance` pixels along the trail from the head. */
export function getTrailPosition(trail: Vec2[], distance: number): Vec2 | null {
  if (trail.length === 0) return null;
  if (distance <= 0)      return { ...trail[0] };

  let traveled = 0;
  for (let i = 0; i < trail.length - 1; i++) {
    const dx  = trail[i + 1].x - trail[i].x;
    const dy  = trail[i + 1].y - trail[i].y;
    const len = Math.sqrt(dx * dx + dy * dy);
    if (len === 0) continue;

    if (traveled + len >= distance) {
      const t = (distance - traveled) / len;
      return { x: trail[i].x + dx * t, y: trail[i].y + dy * t };
    }
    traveled += len;
  }
  return { ...trail[trail.length - 1] };
}
