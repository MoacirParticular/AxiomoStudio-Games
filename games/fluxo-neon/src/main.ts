// ─── Fluxo Neon — Entry Point ─────────────────────────────────────────────────

import { createGame, update, handleInput, GameState, Direction } from './game';
import { Renderer } from './renderer';

// ─── Constants ────────────────────────────────────────────────────────────────

const HUD_H  = 50;
const HS_KEY = 'fluxo-neon-hs';
const KEY_MAP: Record<string, Direction> = {
  ArrowUp: 'up',    w: 'up',    W: 'up',
  ArrowDown: 'down', s: 'down', S: 'down',
  ArrowLeft: 'left', a: 'left', A: 'left',
  ArrowRight: 'right', d: 'right', D: 'right',
};

// ─── DOM refs ─────────────────────────────────────────────────────────────────

const canvas   = document.getElementById('game-canvas') as HTMLCanvasElement;
const ctx      = canvas.getContext('2d')!;
const scMenu   = document.getElementById('screen-menu')!;
const scOver   = document.getElementById('screen-gameover')!;
const elFinalScore = document.getElementById('go-final-score')!;
const elBest       = document.getElementById('go-best')!;

// ─── Game state ───────────────────────────────────────────────────────────────

let gameState: GameState | null = null;
let renderer:  Renderer | null  = null;
let animId = 0;
let lastTs = 0;
let gameOverShown = false;

// ─── Sizing ───────────────────────────────────────────────────────────────────

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cw  = window.innerWidth;
  const ch  = window.innerHeight;

  canvas.width  = cw * dpr;
  canvas.height = ch * dpr;
  canvas.style.width  = `${cw}px`;
  canvas.style.height = `${ch}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  if (renderer) renderer.resize(cw, ch);

  if (gameState?.phase === 'playing') {
    gameState.boardW      = cw;
    gameState.boardH      = ch - HUD_H;
    gameState.boardOffsetY = HUD_H;
  }
}

window.addEventListener('resize', resize);

// ─── Screens ─────────────────────────────────────────────────────────────────

function showMenu() {
  scMenu.style.display = 'flex';
  scOver.style.display = 'none';
}

function showGame() {
  scMenu.style.display = 'none';
  scOver.style.display = 'none';
}

function showGameOver(s: GameState) {
  elFinalScore.textContent = s.score.toString();
  elBest.textContent       = s.highScore.toString();
  scOver.style.display     = 'flex';
}

// ─── Start / Stop ─────────────────────────────────────────────────────────────

function startGame() {
  const cw = window.innerWidth;
  const ch = window.innerHeight;
  const hs = parseInt(localStorage.getItem(HS_KEY) || '0') || 0;

  gameState = createGame(cw, ch - HUD_H, HUD_H, hs);
  gameOverShown = false;

  if (!renderer) {
    renderer = new Renderer(ctx, cw, ch);
  } else {
    renderer.resize(cw, ch);
  }

  showGame();
  cancelAnimationFrame(animId);
  lastTs = 0;
  animId = requestAnimationFrame(loop);
}

// ─── Game Loop ────────────────────────────────────────────────────────────────

function loop(ts: number) {
  animId = requestAnimationFrame(loop);

  if (lastTs === 0) lastTs = ts;
  const dt = Math.min((ts - lastTs) / 1000, 0.05);
  lastTs = ts;

  if (!gameState || !renderer) return;

  update(gameState, dt);
  renderer.render(gameState, dt);

  if (gameState.phase === 'gameover' && !gameOverShown) {
    gameOverShown = true;
    localStorage.setItem(HS_KEY, gameState.highScore.toString());
    // Show game-over overlay after brief delay (so particles play)
    setTimeout(() => {
      if (gameState) showGameOver(gameState);
    }, 1200);
  }
}

// ─── Keyboard ─────────────────────────────────────────────────────────────────

window.addEventListener('keydown', (e) => {
  const dir = KEY_MAP[e.key];
  if (dir) {
    e.preventDefault();
    if (gameState) handleInput(gameState, dir);
  }
});

// ─── Touch / Swipe ────────────────────────────────────────────────────────────

let touchStart: { x: number; y: number } | null = null;
const SWIPE_MIN = 28;

canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  const t = e.touches[0];
  touchStart = { x: t.clientX, y: t.clientY };
}, { passive: false });

canvas.addEventListener('touchend', (e) => {
  e.preventDefault();
  if (!touchStart) return;
  const t  = e.changedTouches[0];
  const dx = t.clientX - touchStart.x;
  const dy = t.clientY - touchStart.y;
  touchStart = null;

  if (Math.abs(dx) < SWIPE_MIN && Math.abs(dy) < SWIPE_MIN) return;

  const dir: Direction = Math.abs(dx) > Math.abs(dy)
    ? (dx > 0 ? 'right' : 'left')
    : (dy > 0 ? 'down'  : 'up');

  if (gameState) handleInput(gameState, dir);
}, { passive: false });

// ─── Buttons ──────────────────────────────────────────────────────────────────

document.getElementById('btn-play')!.addEventListener('click', startGame);
document.getElementById('btn-play-again')!.addEventListener('click', startGame);
document.getElementById('btn-menu-back')!.addEventListener('click', () => {
  cancelAnimationFrame(animId);
  gameState = null;
  showMenu();
});

// ─── Boot ─────────────────────────────────────────────────────────────────────

resize();
showMenu();
