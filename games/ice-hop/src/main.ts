// ─── Ice Hop — Entry Point, Rendering e Loop ─────────────────────────────────

import { GameState, Phase, createGame, update } from './game';
import { PLAT_W, PLAT_H, BREAK_DURATION } from './platform';
import { PLAYER_W, PLAYER_H, BOOST_DURATION } from './player';

// ─── Canvas ───────────────────────────────────────────────────────────────────

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const ctx    = canvas.getContext('2d')!;

let W   = window.innerWidth;
let H   = window.innerHeight;
let dpr = Math.min(window.devicePixelRatio || 1, 2);

function resizeCanvas(): void {
  W   = window.innerWidth;
  H   = window.innerHeight;
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width        = W * dpr;
  canvas.height       = H * dpr;
  canvas.style.width  = `${W}px`;
  canvas.style.height = `${H}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
resizeCanvas();
window.addEventListener('resize', resizeCanvas);

// ─── DOM ──────────────────────────────────────────────────────────────────────

const scMenu    = document.getElementById('screen-menu')!;
const scOver    = document.getElementById('screen-gameover')!;
const elScore   = document.getElementById('go-final-score')!;
const elBest    = document.getElementById('go-best')!;
const btnPlay   = document.getElementById('btn-play')!;
const btnAgain  = document.getElementById('btn-play-again')!;
const btnMenu   = document.getElementById('btn-menu-back')!;

// ─── Estado ───────────────────────────────────────────────────────────────────

const HS_KEY = 'ice-hop-hs';

let gs: GameState | null = null;
let animId  = 0;
let lastTs  = 0;
let goShown = false;

// ─── Telas ────────────────────────────────────────────────────────────────────

function showMenu(): void {
  scMenu.style.display = 'flex';
  scOver.style.display = 'none';
}
function showGame(): void {
  scMenu.style.display = 'none';
  scOver.style.display = 'none';
}
function showGameOver(score: number, hs: number): void {
  elScore.textContent = score.toString();
  elBest.textContent  = hs.toString();
  scOver.style.display = 'flex';
}

// ─── Start / Stop ─────────────────────────────────────────────────────────────

function startGame(): void {
  const hs = parseInt(localStorage.getItem(HS_KEY) ?? '0') || 0;
  gs        = createGame(W, H, hs);
  goShown   = false;
  showGame();
  cancelAnimationFrame(animId);
  lastTs = 0;
  animId = requestAnimationFrame(loop);
}

function stopGame(): void {
  cancelAnimationFrame(animId);
  gs = null;
  showMenu();
}

// ─── Game Loop ────────────────────────────────────────────────────────────────

function loop(ts: number): void {
  animId = requestAnimationFrame(loop);

  if (lastTs === 0) lastTs = ts;
  const dt = Math.min((ts - lastTs) / 1000, 0.05);
  lastTs = ts;

  if (!gs) return;

  update(gs, dt);
  render(gs);

  if (gs.phase === 'gameover' && !goShown) {
    goShown = true;
    localStorage.setItem(HS_KEY, gs.highScore.toString());
    setTimeout(() => {
      if (gs) showGameOver(gs.score, gs.highScore);
    }, 900);
  }
}

// ─── Renderização ─────────────────────────────────────────────────────────────

const HUD_H  = 50;
const ICE_COLORS = {
  normal:  { fill: '#c8f0ff', stroke: '#6ad4f4', shine: '#ffffff' },
  fragile: { fill: '#ffe8c8', stroke: '#e8a060', shine: '#fff4e0' },
  cracked: { fill: '#e8c0a0', stroke: '#c07040', shine: '#f4dcc0' },
  moving:  { fill: '#a8e8ff', stroke: '#40b8e8', shine: '#e0f8ff' },
  spring:  { fill: '#c8ffcc', stroke: '#50d860', shine: '#e8ffe8' },
};

function render(s: GameState): void {
  const { boardW: bW, boardH: bH, cameraY } = s;

  // ── Fundo azul gelo ──────────────────────────────────────────────────────────
  const bgGrad = ctx.createLinearGradient(0, 0, 0, bH);
  bgGrad.addColorStop(0,   '#0a1628');
  bgGrad.addColorStop(0.5, '#0d2244');
  bgGrad.addColorStop(1,   '#102860');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, bW, bH);

  // ── Flocos de neve ───────────────────────────────────────────────────────────
  ctx.save();
  for (const sf of s.snowflakes) {
    ctx.globalAlpha = 0.55 + Math.sin(sf.phase * 1.3) * 0.2;
    ctx.fillStyle   = '#e8f4ff';
    ctx.beginPath();
    ctx.arc(sf.x, sf.y, sf.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // ── Plataformas ──────────────────────────────────────────────────────────────
  for (const plat of s.platforms) {
    const sx = plat.x;
    const sy = plat.y - cameraY;

    if (sy + plat.h < 0 || sy > bH) continue; // culling

    ctx.globalAlpha = plat.opacity;

    const col = plat.type === 'spring'  ? ICE_COLORS.spring
              : plat.type === 'moving'  ? ICE_COLORS.moving
              : plat.type === 'fragile' && plat.cracked ? ICE_COLORS.cracked
              : plat.type === 'fragile' ? ICE_COLORS.fragile
              : ICE_COLORS.normal;

    // Sombra suave
    ctx.shadowColor   = col.stroke;
    ctx.shadowBlur    = 6;

    // Corpo da plataforma
    const r = 5;
    ctx.fillStyle = col.fill;
    roundRect(ctx, sx, sy, plat.w, plat.h, r);
    ctx.fill();

    // Borda
    ctx.strokeStyle = col.stroke;
    ctx.lineWidth   = 1.5;
    roundRect(ctx, sx, sy, plat.w, plat.h, r);
    ctx.stroke();

    // Brilho (topo)
    ctx.shadowBlur = 0;
    ctx.fillStyle  = col.shine;
    ctx.globalAlpha = plat.opacity * (0.4 + Math.sin(plat.shimmerPhase) * 0.1);
    roundRect(ctx, sx + 4, sy + 2, plat.w - 8, 3, 2);
    ctx.fill();

    ctx.globalAlpha = plat.opacity;

    // Mola (spring)
    if (plat.type === 'spring') {
      const cx  = sx + plat.w / 2;
      const comp = plat.springComp;
      const sh  = 14 - comp * 8;
      ctx.strokeStyle = '#50d860';
      ctx.lineWidth   = 2.5;
      ctx.shadowColor = '#50d860';
      ctx.shadowBlur  = 6;
      ctx.beginPath();
      ctx.moveTo(cx - 6, sy);
      ctx.lineTo(cx - 4, sy - sh * 0.35);
      ctx.lineTo(cx + 4, sy - sh * 0.65);
      ctx.lineTo(cx + 2, sy - sh);
      ctx.stroke();
    }

    // Rachaduras (fragile cracked)
    if (plat.type === 'fragile' && plat.cracked) {
      ctx.strokeStyle = '#c07040';
      ctx.lineWidth   = 1;
      ctx.shadowBlur  = 0;
      ctx.beginPath();
      ctx.moveTo(sx + plat.w * 0.3, sy + 2);
      ctx.lineTo(sx + plat.w * 0.42, sy + plat.h - 2);
      ctx.moveTo(sx + plat.w * 0.6, sy);
      ctx.lineTo(sx + plat.w * 0.52, sy + plat.h);
      ctx.stroke();
    }

    ctx.shadowBlur = 0;
  }
  ctx.globalAlpha = 1;

  // ── Moedas ───────────────────────────────────────────────────────────────────
  for (const coin of s.coins) {
    if (coin.collected) continue;
    const cx = coin.x;
    const cy = coin.y - cameraY;
    if (cy < -20 || cy > bH + 20) continue;

    ctx.shadowColor = '#ffd700';
    ctx.shadowBlur  = 8;
    ctx.fillStyle   = '#ffd700';
    ctx.beginPath();
    ctx.arc(cx, cy, coin.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff8a0';
    ctx.beginPath();
    ctx.arc(cx - 2, cy - 2, coin.r * 0.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // ── Boosts ───────────────────────────────────────────────────────────────────
  for (const boost of s.boosts) {
    if (boost.collected) continue;
    const bx = boost.x;
    const by = boost.y - cameraY;
    if (by < -20 || by > bH + 20) continue;

    const pulse = 1 + Math.sin(boost.pulsePhase) * 0.15;
    const br    = boost.r * pulse;

    ctx.shadowColor = '#ff8800';
    ctx.shadowBlur  = 12;
    ctx.fillStyle   = '#ff8800';
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
    // Seta para cima
    ctx.fillStyle  = '#ffffff';
    ctx.shadowBlur = 0;
    ctx.beginPath();
    ctx.moveTo(bx, by - br * 0.55);
    ctx.lineTo(bx + br * 0.4, by + br * 0.2);
    ctx.lineTo(bx - br * 0.4, by + br * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // ── Partículas ───────────────────────────────────────────────────────────────
  for (const p of s.particles) {
    const px = p.x;
    const py = p.y - cameraY;
    if (py < -20 || py > bH + 20) continue;
    ctx.globalAlpha = p.life;
    ctx.fillStyle   = p.color;
    ctx.beginPath();
    ctx.arc(px, py, p.r * p.life, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // ── Jogador ───────────────────────────────────────────────────────────────────
  {
    const { player: pl } = s;
    const px = pl.x;
    const py = pl.y - cameraY;
    const hw = (pl.w / 2) * pl.squishX;
    const hh = (pl.h / 2) * pl.squishY;
    const facing = pl.facing;

    ctx.save();
    ctx.translate(px, py);

    // Aura de boost
    if (pl.jumpBoostTimer > 0) {
      const intensity = pl.jumpBoostTimer / BOOST_DURATION;
      ctx.shadowColor = '#ff8800';
      ctx.shadowBlur  = 18 * intensity;
    }

    // Corpo — pinguim estilizado
    // Barriga branca
    ctx.fillStyle = '#e8f4ff';
    ctx.beginPath();
    ctx.ellipse(0, hh * 0.05, hw * 0.62, hh * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dorso azul escuro
    ctx.fillStyle = '#1a3a6a';
    ctx.beginPath();
    ctx.ellipse(0, 0, hw, hh, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, hh * 0.2, hw, hh * 0.8, 0, 0, Math.PI);
    ctx.fill();

    // Olho
    const eyeX = facing * hw * 0.36;
    const eyeY = -hh * 0.25;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, hw * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0a0a2a';
    ctx.beginPath();
    ctx.arc(eyeX + facing * 1.5, eyeY, hw * 0.12, 0, Math.PI * 2);
    ctx.fill();

    // Bico
    ctx.fillStyle = '#ff9933';
    ctx.beginPath();
    ctx.moveTo(facing * hw * 0.55, -hh * 0.08);
    ctx.lineTo(facing * hw * 0.95, -hh * 0.0);
    ctx.lineTo(facing * hw * 0.55,  hh * 0.10);
    ctx.closePath();
    ctx.fill();

    // Pés
    ctx.fillStyle = '#ff9933';
    ctx.beginPath();
    ctx.ellipse(-hw * 0.28, hh * 0.88, hw * 0.28, hh * 0.14, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse( hw * 0.28, hh * 0.88, hw * 0.28, hh * 0.14,  0.25, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowBlur = 0;
    ctx.restore();
  }

  // ── HUD ───────────────────────────────────────────────────────────────────────
  // Fundo HUD
  ctx.fillStyle = 'rgba(0,10,30,0.72)';
  ctx.fillRect(0, 0, bW, HUD_H);
  ctx.strokeStyle = 'rgba(100,180,255,0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, HUD_H);
  ctx.lineTo(bW, HUD_H);
  ctx.stroke();

  // Score
  ctx.fillStyle = '#a0d8ff';
  ctx.font      = 'bold 13px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('ALTURA', 14, 20);
  ctx.fillStyle = '#ffffff';
  ctx.font      = 'bold 22px "Segoe UI", Arial, monospace';
  ctx.fillText(`${s.score} m`, 14, 44);

  // High score
  ctx.fillStyle = '#6090c0';
  ctx.font      = 'bold 11px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`RECORDE: ${s.highScore} m`, bW - 14, 22);

  // Boost timer
  if (s.player.jumpBoostTimer > 0) {
    const ratio = s.player.jumpBoostTimer / BOOST_DURATION;
    const barW  = 90;
    const barX  = bW / 2 - barW / 2;
    const barY  = 14;

    ctx.fillStyle = 'rgba(255,136,0,0.25)';
    ctx.fillRect(barX, barY, barW, 10);
    ctx.fillStyle = '#ff8800';
    ctx.fillRect(barX, barY, barW * ratio, 10);
    ctx.fillStyle = '#ffffff';
    ctx.font      = 'bold 10px "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('BOOST ↑', bW / 2, barY + 24);
  }
}

// ─── Utilitário: retângulo com bordas arredondadas ────────────────────────────

function roundRect(
  c: CanvasRenderingContext2D,
  x: number, y: number,
  w: number, h: number,
  r: number,
): void {
  c.beginPath();
  c.moveTo(x + r, y);
  c.lineTo(x + w - r, y);
  c.arcTo(x + w, y,     x + w, y + r,     r);
  c.lineTo(x + w, y + h - r);
  c.arcTo(x + w, y + h, x + w - r, y + h, r);
  c.lineTo(x + r, y + h);
  c.arcTo(x,     y + h, x,     y + h - r, r);
  c.lineTo(x, y + r);
  c.arcTo(x,     y,     x + r, y,         r);
  c.closePath();
}

// ─── Input — Teclado ─────────────────────────────────────────────────────────

window.addEventListener('keydown', (e) => {
  if (!gs || gs.phase !== 'playing') return;
  if (e.key === 'ArrowLeft'  || e.key === 'a' || e.key === 'A') {
    e.preventDefault(); gs.moveLeft  = true;
  }
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
    e.preventDefault(); gs.moveRight = true;
  }
});

window.addEventListener('keyup', (e) => {
  if (!gs) return;
  if (e.key === 'ArrowLeft'  || e.key === 'a' || e.key === 'A') gs.moveLeft  = false;
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') gs.moveRight = false;
});

// ─── Input — Touch (área dividida em metades) ─────────────────────────────────

const activeTouches = new Map<number, 'left' | 'right'>();

canvas.addEventListener('touchstart', (e) => {
  e.preventDefault();
  if (!gs || gs.phase !== 'playing') return;
  for (const t of Array.from(e.changedTouches)) {
    const side: 'left' | 'right' = t.clientX < W / 2 ? 'left' : 'right';
    activeTouches.set(t.identifier, side);
    if (side === 'left')  gs.moveLeft  = true;
    if (side === 'right') gs.moveRight = true;
  }
}, { passive: false });

canvas.addEventListener('touchend', (e) => {
  e.preventDefault();
  for (const t of Array.from(e.changedTouches)) {
    const side = activeTouches.get(t.identifier);
    activeTouches.delete(t.identifier);
    if (side === 'left'  && !hasTouchSide('left'))  { if (gs) gs.moveLeft  = false; }
    if (side === 'right' && !hasTouchSide('right')) { if (gs) gs.moveRight = false; }
  }
}, { passive: false });

canvas.addEventListener('touchcancel', (e) => {
  e.preventDefault();
  activeTouches.clear();
  if (gs) { gs.moveLeft = false; gs.moveRight = false; }
}, { passive: false });

function hasTouchSide(side: 'left' | 'right'): boolean {
  for (const s of activeTouches.values()) {
    if (s === side) return true;
  }
  return false;
}

// ─── Input — Giroscópio (tilt) ────────────────────────────────────────────────

window.addEventListener('deviceorientation', (e) => {
  if (!gs || gs.phase !== 'playing') return;
  // gamma: inclinação lateral (-90 a +90 graus)
  const gamma = e.gamma ?? 0;
  gs.tiltX = Math.max(-1, Math.min(1, gamma / 30));
}, { passive: true });

// ─── Botões ──────────────────────────────────────────────────────────────────

btnPlay.addEventListener('click',  startGame);
btnAgain.addEventListener('click', startGame);
btnMenu.addEventListener('click',  stopGame);

// ─── Boot ────────────────────────────────────────────────────────────────────

showMenu();
