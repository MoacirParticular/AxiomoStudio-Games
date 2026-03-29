// ─── Fluxo Neon — Renderer ────────────────────────────────────────────────────

import { GameState, getTrailPosition, dirToVec, POWERUP_COLORS, POWERUP_ICONS } from './game';

// Snake gradient: tail (dark) → head (bright cyan-white)
const SNAKE_PALETTE = [
  '#330066', '#550088', '#6600cc', '#4400ff',
  '#0066ff', '#00aaff', '#00ddff', '#00ffee',
];

export class Renderer {
  private ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  private t = 0;

  constructor(ctx: CanvasRenderingContext2D, w: number, h: number) {
    this.ctx = ctx;
    this.w = w;
    this.h = h;
  }

  resize(w: number, h: number) { this.w = w; this.h = h; }

  render(state: GameState, dt: number) {
    this.t += dt;
    const ctx = this.ctx;

    ctx.clearRect(0, 0, this.w, this.h);
    ctx.save();
    ctx.translate(0, state.boardOffsetY);

    this.drawBackground(state.boardW, state.boardH);
    this.drawRifts(state);
    this.drawObstacles(state);
    this.drawFood(state);
    this.drawPowerUps(state);
    this.drawSnake(state);
    this.drawParticles(state);

    ctx.restore();

    this.drawHUD(state);
    this.drawBorder(state);
  }

  // ── Background ───────────────────────────────────────────────────────────

  private drawBackground(bw: number, bh: number) {
    const ctx = this.ctx;

    ctx.fillStyle = '#070712';
    ctx.fillRect(0, 0, bw, bh);

    // Subtle neon grid
    const gs = 40;
    ctx.strokeStyle = 'rgba(0, 80, 200, 0.09)';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    for (let x = 0; x <= bw; x += gs) { ctx.moveTo(x, 0); ctx.lineTo(x, bh); }
    for (let y = 0; y <= bh; y += gs) { ctx.moveTo(0, y); ctx.lineTo(bw, y); }
    ctx.stroke();

    // Pulsing center glow
    const pulse = 0.12 + Math.sin(this.t * 0.4) * 0.04;
    const grad = ctx.createRadialGradient(bw / 2, bh / 2, 0, bw / 2, bh / 2, bw * 0.55);
    grad.addColorStop(0, `rgba(0, 40, 120, ${pulse})`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, bw, bh);
  }

  // ── Border ───────────────────────────────────────────────────────────────

  private drawBorder(state: GameState) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(0, state.boardOffsetY);
    ctx.shadowColor = '#0055cc';
    ctx.shadowBlur = 10;
    ctx.strokeStyle = '#0033aa';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, state.boardW - 2, state.boardH - 2);
    ctx.shadowBlur = 0;
    ctx.restore();
  }

  // ── Rifts (portals) ──────────────────────────────────────────────────────

  private drawRifts(state: GameState) {
    const ctx = this.ctx;

    for (const rift of state.rifts) {
      const pulse = 0.75 + Math.sin(rift.pulsePhase) * 0.25;
      const r = rift.radius * pulse;

      ctx.shadowColor = '#9900ff';
      ctx.shadowBlur  = 24;

      const grad = ctx.createRadialGradient(rift.x, rift.y, 0, rift.x, rift.y, r * 1.3);
      grad.addColorStop(0, 'rgba(200, 50, 255, 0.9)');
      grad.addColorStop(0.5, 'rgba(100, 0, 200, 0.55)');
      grad.addColorStop(1, 'rgba(60, 0, 100, 0)');
      ctx.beginPath();
      ctx.arc(rift.x, rift.y, r * 1.3, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      // Dark centre void
      ctx.beginPath();
      ctx.arc(rift.x, rift.y, r * 0.4, 0, Math.PI * 2);
      ctx.fillStyle = '#08040e';
      ctx.fill();

      // Spinning orbs
      ctx.save();
      ctx.translate(rift.x, rift.y);
      ctx.rotate(this.t * 2.2);
      for (let i = 0; i < 3; i++) {
        ctx.rotate((Math.PI * 2) / 3);
        ctx.beginPath();
        ctx.arc(r * 0.65, 0, r * 0.18, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(220, 120, 255, 0.9)';
        ctx.fill();
      }
      ctx.restore();

      ctx.shadowBlur = 0;
    }
  }

  // ── Obstacles ────────────────────────────────────────────────────────────

  private drawObstacles(state: GameState) {
    const ctx = this.ctx;

    for (const obs of state.obstacles) {
      ctx.fillStyle = '#080820';
      ctx.fillRect(obs.x, obs.y, obs.w, obs.h);

      ctx.shadowColor = '#0055ff';
      ctx.shadowBlur  = 12;
      ctx.strokeStyle = '#003dbb';
      ctx.lineWidth   = 2;
      ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);

      ctx.strokeStyle = 'rgba(60, 140, 255, 0.25)';
      ctx.lineWidth   = 1;
      ctx.strokeRect(obs.x + 3, obs.y + 3, obs.w - 6, obs.h - 6);

      ctx.shadowBlur = 0;
    }
  }

  // ── Food ─────────────────────────────────────────────────────────────────

  private drawFood(state: GameState) {
    const ctx = this.ctx;

    for (const food of state.food) {
      const pulse = 0.88 + Math.sin(food.pulsePhase) * 0.12;
      const r = food.radius * pulse;

      ctx.shadowColor = food.glowColor;
      ctx.shadowBlur  = 18;

      const grad = ctx.createRadialGradient(food.x, food.y, 0, food.x, food.y, r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.25, food.color);
      grad.addColorStop(1, food.glowColor + '33');
      ctx.beginPath();
      ctx.arc(food.x, food.y, r, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.shadowBlur = 0;
    }
  }

  // ── Power-ups ────────────────────────────────────────────────────────────

  private drawPowerUps(state: GameState) {
    const ctx = this.ctx;

    for (const pu of state.powerUps) {
      const pulse  = 0.82 + Math.sin(pu.pulsePhase) * 0.18;
      const r      = pu.radius * pulse;
      const colors = POWERUP_COLORS[pu.type];

      ctx.shadowColor = colors.glow;
      ctx.shadowBlur  = 22;

      const grad = ctx.createRadialGradient(pu.x, pu.y, 0, pu.x, pu.y, r * 1.6);
      grad.addColorStop(0, colors.main + 'dd');
      grad.addColorStop(1, colors.glow + '11');
      ctx.beginPath();
      ctx.arc(pu.x, pu.y, r * 1.6, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.font = `${Math.round(r * 2)}px sans-serif`;
      ctx.textAlign    = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(POWERUP_ICONS[pu.type], pu.x, pu.y + 1);
    }
  }

  // ── Snake ────────────────────────────────────────────────────────────────

  private drawSnake(state: GameState) {
    const ctx = this.ctx;
    const { trail, segmentCount, segmentSpacing, headR, hasShield } = state;
    if (trail.length === 0) return;

    // Draw body segments tail→head (painter's algorithm)
    for (let seg = segmentCount - 1; seg >= 0; seg--) {
      const dist = seg * segmentSpacing;
      const pos  = getTrailPosition(trail, dist);
      if (!pos) continue;

      const t      = 1 - seg / segmentCount;         // 0=tail, 1=head
      const r      = seg === 0 ? headR : headR * (0.5 + t * 0.5);
      const cIdx   = Math.min(Math.floor(t * (SNAKE_PALETTE.length - 1)), SNAKE_PALETTE.length - 1);
      const color  = SNAKE_PALETTE[cIdx];
      const alpha  = Math.round((0.25 + t * 0.75) * 255).toString(16).padStart(2, '0');

      ctx.shadowColor = color;
      ctx.shadowBlur  = seg === 0 ? 22 : (t > 0.6 ? 10 : 4);

      if (seg === 0) {
        // Head — radial gradient with white core
        const grad = ctx.createRadialGradient(
          pos.x - r * 0.28, pos.y - r * 0.28, 0,
          pos.x, pos.y, r,
        );
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.3, '#88ffff');
        grad.addColorStop(1, color);
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, r, 0, Math.PI * 2);
        ctx.fillStyle = color + alpha;
        ctx.fill();
      }
    }

    ctx.shadowBlur = 0;

    // Shield aura
    if (hasShield) {
      const head   = trail[0];
      const blink  = 0.7 + Math.sin(this.t * 7) * 0.3;
      ctx.shadowColor = '#00ffff';
      ctx.shadowBlur  = 16;
      ctx.strokeStyle = `rgba(0,255,255,${blink})`;
      ctx.lineWidth   = 2.5;
      ctx.beginPath();
      ctx.arc(head.x, head.y, headR + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.shadowBlur = 0;
    }

    // Eyes
    const head  = trail[0];
    const dv    = dirToVec(state.dir);
    const perpX = -dv.y;
    const perpY =  dv.x;
    ctx.fillStyle = '#ffffff';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(
        head.x + dv.x * headR * 0.38 + perpX * side * headR * 0.42,
        head.y + dv.y * headR * 0.38 + perpY * side * headR * 0.42,
        headR * 0.22, 0, Math.PI * 2,
      );
      ctx.fill();
      // Pupil
      ctx.fillStyle = '#001133';
      ctx.beginPath();
      ctx.arc(
        head.x + dv.x * headR * 0.44 + perpX * side * headR * 0.42,
        head.y + dv.y * headR * 0.44 + perpY * side * headR * 0.42,
        headR * 0.1, 0, Math.PI * 2,
      );
      ctx.fill();
      ctx.fillStyle = '#ffffff';
    }
  }

  // ── Particles ────────────────────────────────────────────────────────────

  private drawParticles(state: GameState) {
    const ctx = this.ctx;

    for (const p of state.particles) {
      ctx.globalAlpha = p.life;
      ctx.shadowColor = p.color;
      ctx.shadowBlur  = 8;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * (0.4 + p.life * 0.6), 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur  = 0;
  }

  // ── HUD ──────────────────────────────────────────────────────────────────

  private drawHUD(state: GameState) {
    const ctx  = this.ctx;
    const oy   = state.boardOffsetY;
    if (oy === 0) return;

    const cy = oy / 2;

    // Background strip
    ctx.fillStyle = '#080814';
    ctx.fillRect(0, 0, this.w, oy);
    ctx.strokeStyle = 'rgba(0, 80, 200, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, oy); ctx.lineTo(this.w, oy);
    ctx.stroke();

    // Score
    ctx.textAlign    = 'left';
    ctx.textBaseline = 'middle';
    ctx.font         = 'bold 11px monospace';
    ctx.fillStyle    = '#5577aa';
    ctx.fillText('SCORE', 12, cy - 8);
    ctx.font      = 'bold 20px monospace';
    ctx.fillStyle = '#00ffcc';
    ctx.fillText(state.score.toString(), 12, cy + 9);

    // Best
    ctx.textAlign = 'center';
    ctx.font      = '11px monospace';
    ctx.fillStyle = '#334466';
    ctx.fillText(`BEST: ${state.highScore}`, this.w / 2, cy - 9);

    // Combo
    if (state.combo > 1) {
      ctx.font         = 'bold 17px monospace';
      ctx.fillStyle    = '#ffdd00';
      ctx.shadowColor  = '#ffdd00';
      ctx.shadowBlur   = 12;
      ctx.fillText(`×${state.combo} COMBO!`, this.w / 2, cy + 9);
      ctx.shadowBlur   = 0;
    }

    // Active power-up timers (right side)
    let px = this.w - 10;
    for (const ap of state.activePowerUps) {
      const pct    = ap.remaining / ap.duration;
      const colors = POWERUP_COLORS[ap.type];
      const barW   = 48;

      ctx.font         = '15px sans-serif';
      ctx.textAlign    = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(POWERUP_ICONS[ap.type], px, cy - 7);

      // Timer bar
      ctx.fillStyle = '#1a1a2e';
      ctx.fillRect(px - barW, cy + 4, barW, 5);
      ctx.fillStyle = colors.main;
      ctx.fillRect(px - barW, cy + 4, barW * pct, 5);

      px -= barW + 26;
    }
  }
}
