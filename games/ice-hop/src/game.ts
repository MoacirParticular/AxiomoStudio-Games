// ─── Ice Hop — Lógica Principal ───────────────────────────────────────────────

import {
  Player, Particle, createPlayer,
  GRAVITY, JUMP_VY, BOOST_VY, SPRING_VY,
  PLAYER_W, PLAYER_H, MOVE_SPEED, BOOST_DURATION,
} from './player';
import {
  Platform, Coin, BoostItem,
  PLAT_H, BREAK_DURATION,
  generateInitial, generateAbove,
} from './platform';

export type Phase = 'menu' | 'playing' | 'gameover';

export interface Snowflake {
  x: number;   // coordenada de tela (0-boardW)
  y: number;   // coordenada de tela (0-boardH)
  r: number;
  speed: number;
  driftAmp: number;
  phase: number;
}

export interface GameState {
  phase: Phase;
  boardW: number;
  boardH: number;

  player: Player;
  platforms: Platform[];
  coins: Coin[];
  boosts: BoostItem[];

  // Câmera: Y do mundo no topo da viewport
  cameraY: number;

  // Placar
  score: number;
  highScore: number;
  startY: number;   // Y de largada do jogador (world)

  // Input
  moveLeft: boolean;
  moveRight: boolean;
  tiltX: number;    // -1..+1 do giroscópio

  // Visual
  snowflakes: Snowflake[];
  particles: Particle[];

  // Dificuldade (altitude / 100)
  difficulty: number;
}

const WORLD_START = 20000;    // Y inicial do jogador (grande para evitar negativos cedo)
const HUD_H       = 50;

// ─── createGame ───────────────────────────────────────────────────────────────

export function createGame(boardW: number, boardH: number, hs: number): GameState {
  const playerX = boardW / 2;
  const playerY = WORLD_START;

  const player = createPlayer(playerX, playerY);

  // Câmera: jogador aparece a ~70% da altura da tela
  const cameraY = playerY - boardH * 0.70;

  const { platforms, coins, boosts } = generateInitial(boardW, boardH, playerY, PLAYER_H);

  // Flocos de neve (coordenadas de tela, não mundo)
  const snowflakes: Snowflake[] = [];
  for (let i = 0; i < 70; i++) {
    snowflakes.push({
      x:         Math.random() * boardW,
      y:         Math.random() * boardH,
      r:         0.8 + Math.random() * 2.8,
      speed:     25 + Math.random() * 55,
      driftAmp:  8 + Math.random() * 18,
      phase:     Math.random() * Math.PI * 2,
    });
  }

  return {
    phase: 'playing',
    boardW, boardH,
    player,
    platforms, coins, boosts,
    cameraY,
    score: 0, highScore: hs,
    startY: WORLD_START,
    moveLeft: false, moveRight: false, tiltX: 0,
    snowflakes,
    particles: [],
    difficulty: 0,
  };
}

// ─── update ───────────────────────────────────────────────────────────────────

export function update(s: GameState, dt: number): void {
  if (s.phase !== 'playing') return;

  const { player, boardW, boardH } = s;

  // ── Movimento horizontal ─────────────────────────────────────────────────────
  let ax = 0;
  if (s.moveLeft)  ax = -1;
  if (s.moveRight) ax =  1;
  if (s.tiltX !== 0 && ax === 0) {
    ax = Math.max(-1, Math.min(1, s.tiltX * 2.2));
  }

  player.vx = ax * MOVE_SPEED;
  if (ax > 0.05)  player.facing =  1;
  if (ax < -0.05) player.facing = -1;

  // ── Física vertical ──────────────────────────────────────────────────────────
  player.vy += GRAVITY * dt;

  const prevY = player.y;
  player.x   += player.vx * dt;
  player.y   += player.vy * dt;

  // Wrap lateral
  const hw = player.w / 2;
  if (player.x - hw > boardW) player.x = -hw;
  if (player.x + hw < 0)      player.x = boardW + hw;

  // ── Timer de boost ───────────────────────────────────────────────────────────
  if (player.jumpBoostTimer > 0) {
    player.jumpBoostTimer = Math.max(0, player.jumpBoostTimer - dt);
  }

  // ── Squish recovery ──────────────────────────────────────────────────────────
  const sq = 1 - Math.exp(-8 * dt);
  player.squishY += (1 - player.squishY) * sq;
  player.squishX += (1 - player.squishX) * sq;

  // ── Câmera (sobe junto com o jogador, nunca desce) ───────────────────────────
  const targetCamY = player.y - boardH * 0.40;
  if (targetCamY < s.cameraY) {
    s.cameraY = targetCamY;
  }

  // ── Score (altitude em metros) ───────────────────────────────────────────────
  const altitude = Math.max(0, Math.floor((s.startY - player.y) / 10));
  if (altitude > s.score) s.score = altitude;
  if (s.score > s.highScore) s.highScore = s.score;
  s.difficulty = s.score / 100;

  // ── Colisão com plataformas (só ao cair) ─────────────────────────────────────
  if (player.vy > 0) {
    const playerBottom     = player.y + player.h / 2;
    const prevPlayerBottom = prevY    + player.h / 2;

    for (const plat of s.platforms) {
      if (plat.breaking) continue;

      const platTop = plat.y;
      const platLeft  = plat.x;
      const platRight = plat.x + plat.w;

      // O jogador cruzou o topo da plataforma neste frame?
      if (
        prevPlayerBottom <= platTop &&
        playerBottom     >= platTop &&
        player.x + player.w / 2 - 4 > platLeft &&
        player.x - player.w / 2 + 4 < platRight
      ) {
        // Pousar
        player.y  = platTop - player.h / 2;
        player.squishY = 0.62;
        player.squishX = 1.36;

        if (plat.type === 'spring') {
          player.vy = SPRING_VY;
          plat.springComp = 1;
          spawnParticles(s, player.x, platTop, '#66eeff', 10);
        } else if (player.jumpBoostTimer > 0) {
          player.vy = BOOST_VY;
          spawnParticles(s, player.x, platTop, '#ffcc33', 10);
        } else {
          player.vy = JUMP_VY;
          spawnParticles(s, player.x, platTop, '#aaddff', 7);
        }

        // Plataforma frágil
        if (plat.type === 'fragile') {
          if (!plat.cracked) {
            plat.cracked = true;
          } else {
            plat.breaking = true;
          }
        }

        break; // pousa em apenas uma plataforma por frame
      }
    }
  }

  // ── Atualiza plataformas ──────────────────────────────────────────────────────
  for (const plat of s.platforms) {
    if (plat.type === 'moving' && !plat.breaking) {
      plat.x += plat.moveSpeed * plat.moveDir * dt;
      if (plat.x <= plat.moveMin || plat.x >= plat.moveMax) {
        plat.moveDir *= -1;
        plat.x = Math.max(plat.moveMin, Math.min(plat.moveMax, plat.x));
      }
    }

    if (plat.breaking) {
      plat.breakTimer += dt;
      plat.opacity = Math.max(0, 1 - plat.breakTimer / BREAK_DURATION);
    }

    if (plat.springComp > 0) {
      plat.springComp = Math.max(0, plat.springComp - dt * 5);
    }

    plat.shimmerPhase += dt * 1.8;
  }

  // ── Remove plataformas fora da tela ──────────────────────────────────────────
  const cullBottom = s.cameraY + boardH + 300;
  s.platforms = s.platforms.filter(p => p.y < cullBottom && p.opacity > 0);

  // ── Gera plataformas acima ────────────────────────────────────────────────────
  const { platforms: np, coins: nc, boosts: nb } =
    generateAbove(s.platforms, boardW, s.cameraY, s.difficulty);
  s.platforms.push(...np);
  s.coins.push(...nc);
  s.boosts.push(...nb);

  // ── Moedas ───────────────────────────────────────────────────────────────────
  const pickR = player.w * 0.55;
  for (const coin of s.coins) {
    if (coin.collected) {
      coin.collectTimer += dt;
      continue;
    }
    const dx = player.x - coin.x;
    const dy = player.y - coin.y;
    if (dx * dx + dy * dy < (pickR + coin.r) ** 2) {
      coin.collected = true;
      s.score += 5;
      spawnParticles(s, coin.x, coin.y, '#ffd700', 6);
    }
  }
  s.coins = s.coins.filter(c => c.collectTimer < 0.5);
  s.coins = s.coins.filter(c => c.y < cullBottom);

  // ── Boosts ───────────────────────────────────────────────────────────────────
  for (const boost of s.boosts) {
    if (boost.collected) {
      boost.collectTimer += dt;
      continue;
    }
    boost.pulsePhase += dt * 3;
    const dx = player.x - boost.x;
    const dy = player.y - boost.y;
    if (dx * dx + dy * dy < (pickR + boost.r) ** 2) {
      boost.collected = true;
      player.jumpBoostTimer = BOOST_DURATION;
      spawnParticles(s, boost.x, boost.y, '#ff8800', 12);
    }
  }
  s.boosts = s.boosts.filter(b => b.collectTimer < 0.6);
  s.boosts = s.boosts.filter(b => b.y < cullBottom);

  // ── Partículas ───────────────────────────────────────────────────────────────
  for (const p of s.particles) {
    p.x  += p.vx * dt;
    p.y  += p.vy * dt;
    p.vy += 400 * dt;
    p.life = Math.max(0, p.life - p.decay * dt);
  }
  s.particles = s.particles.filter(p => p.life > 0);

  // ── Flocos de neve (coordenadas de tela) ─────────────────────────────────────
  for (const sf of s.snowflakes) {
    sf.y += sf.speed * dt;
    sf.x += Math.sin(sf.phase) * sf.driftAmp * dt;
    sf.phase += dt * 0.7;
    if (sf.y > boardH + 5) sf.y = -5;
    if (sf.x < -5)   sf.x = boardW + 5;
    if (sf.x > boardW + 5) sf.x = -5;
  }

  // ── Game Over (jogador caiu abaixo da câmera) ────────────────────────────────
  const playerScreenBottom = player.y + player.h / 2 - s.cameraY;
  if (playerScreenBottom > boardH + 60) {
    s.phase = 'gameover';
  }
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function spawnParticles(
  s: GameState,
  x: number, y: number,
  color: string,
  count: number,
): void {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 60 + Math.random() * 120;
    s.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 40,
      life: 1,
      decay: 2.2 + Math.random() * 1.5,
      r: 2.5 + Math.random() * 3.5,
      color,
    });
  }
}
