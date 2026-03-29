// ─── Gorillas — Entry Point, Rendering e Loop ─────────────────────────────────

import {
  State, Phase, GameMode, Difficulty,
  makeState, resetRound, doLaunch, update, scheduleAI, toActualAngle,
} from './game';
import { BLOCK, Building } from './terrain';
import { GRAVITY, simulateTrajectory } from './physics';
import { hitsSolid } from './terrain';

// ─── Canvas ───────────────────────────────────────────────────────────────────

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const ctx    = canvas.getContext('2d')!;
let W = window.innerWidth;
let H = window.innerHeight;
let dpr = Math.min(window.devicePixelRatio || 1, 2);

function resizeCanvas(): void {
  W = window.innerWidth;
  H = window.innerHeight;
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width  = W * dpr;
  canvas.height = H * dpr;
  canvas.style.width  = `${W}px`;
  canvas.style.height = `${H}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
resizeCanvas();
window.addEventListener('resize', () => { resizeCanvas(); });

// ─── Estrelas (geradas uma vez) ───────────────────────────────────────────────

const STARS = Array.from({ length: 90 }, () => ({
  x: Math.random(),
  y: Math.random() * 0.65,
  b: 0.25 + Math.random() * 0.75,
  r: Math.random() < 0.15 ? 1.5 : 1,
}));

// ─── DOM refs ─────────────────────────────────────────────────────────────────

const scMenu      = document.getElementById('screen-menu')!;
const scRoundOver = document.getElementById('screen-roundover')!;
const scGameOver  = document.getElementById('screen-gameover')!;
const panelInput  = document.getElementById('panel-input')!;
const panelAI     = document.getElementById('panel-ai')!;

// Menu
const btnMode1p   = document.getElementById('btn-mode-1p')!  as HTMLButtonElement;
const btnMode2p   = document.getElementById('btn-mode-2p')!  as HTMLButtonElement;
const btnsDiff    = document.querySelectorAll<HTMLButtonElement>('.btn-diff');
const btnStart    = document.getElementById('btn-start')!    as HTMLButtonElement;
const divDiff     = document.getElementById('diff-row')!;

// Input panel
const sliderAngle = document.getElementById('slider-angle')! as HTMLInputElement;
const sliderForce = document.getElementById('slider-force')! as HTMLInputElement;
const valAngle    = document.getElementById('val-angle')!;
const valForce    = document.getElementById('val-force')!;
const btnAngleDec = document.getElementById('btn-angle-dec')! as HTMLButtonElement;
const btnAngleInc = document.getElementById('btn-angle-inc')! as HTMLButtonElement;
const btnForceDec = document.getElementById('btn-force-dec')! as HTMLButtonElement;
const btnForceInc = document.getElementById('btn-force-inc')! as HTMLButtonElement;
const btnLaunch   = document.getElementById('btn-launch')!    as HTMLButtonElement;
const panelTitle  = document.getElementById('panel-title')!;

// Round over
const btnNextRound = document.getElementById('btn-next-round')! as HTMLButtonElement;
const roMsg        = document.getElementById('ro-msg')!;
const roScore      = document.getElementById('ro-score')!;

// Game over
const btnPlayAgain = document.getElementById('btn-play-again')! as HTMLButtonElement;
const btnMenuBack  = document.getElementById('btn-menu-back')!  as HTMLButtonElement;
const goMsg        = document.getElementById('go-msg')!;
const goScore      = document.getElementById('go-score')!;

// ─── Estado global ────────────────────────────────────────────────────────────

let state: State | null = null;
let selectedMode: GameMode = '1p';
let selectedDiff: Difficulty = 'medio';

// ─── Helpers de UI ────────────────────────────────────────────────────────────

const ALL_SCREENS = [scMenu, scRoundOver, scGameOver, panelInput, panelAI];

function showOnly(...els: HTMLElement[]): void {
  for (const el of ALL_SCREENS) el.classList.remove('active');
  for (const el of els)          el.classList.add('active');
}

function syncUI(): void {
  if (!state) { showOnly(scMenu); return; }

  switch (state.phase) {
    case 'menu':
      showOnly(scMenu);
      break;
    case 'input': {
      if (state.mode === '1p' && state.turn === 1) {
        // IA nunca chega aqui (passa por ai-delay), mas por segurança:
        showOnly(panelAI);
      } else {
        showOnly(panelInput);
        syncInputPanel();
      }
      break;
    }
    case 'ai-delay':
      showOnly(panelAI);
      break;
    case 'flying':
    case 'exploding':
      showOnly(); // nenhum overlay
      break;
    case 'roundover':
      showOnly(scRoundOver);
      syncRoundOver();
      break;
    case 'gameover':
      showOnly(scGameOver);
      syncGameOver();
      break;
  }
}

function syncInputPanel(): void {
  if (!state) return;
  const p = state.turn + 1;
  panelTitle.textContent = state.mode === '2p'
    ? `JOGADOR ${p} — SEU TURNO`
    : 'SEU TURNO';
  sliderAngle.value = String(Math.round(state.inputAngle));
  sliderForce.value = String(Math.round(state.inputForce));
  valAngle.textContent = `${Math.round(state.inputAngle)}°`;
  valForce.textContent = String(Math.round(state.inputForce));
}

function syncRoundOver(): void {
  if (!state || state.roundWinner === null) return;
  const w = state.roundWinner + 1;
  roMsg.textContent = state.mode === '2p'
    ? `Jogador ${w} venceu a rodada!`
    : (state.roundWinner === 0 ? 'Você venceu a rodada!' : 'A IA venceu a rodada!');
  roScore.textContent = `${state.scores[0]} × ${state.scores[1]}`;
}

function syncGameOver(): void {
  if (!state || state.gameWinner === null) return;
  const w = state.gameWinner + 1;
  goMsg.textContent = state.mode === '2p'
    ? `Jogador ${w} VENCEU!`
    : (state.gameWinner === 0 ? 'VOCÊ VENCEU!' : 'A IA VENCEU!');
  goScore.textContent = `${state.scores[0]} × ${state.scores[1]}`;
}

// ─── Menu: modo e dificuldade ─────────────────────────────────────────────────

function setMode(m: GameMode): void {
  selectedMode = m;
  btnMode1p.classList.toggle('active', m === '1p');
  btnMode2p.classList.toggle('active', m === '2p');
  divDiff.style.display = m === '1p' ? '' : 'none';
}

function setDiff(d: Difficulty): void {
  selectedDiff = d;
  btnsDiff.forEach(b => b.classList.toggle('active', b.dataset.diff === d));
}

btnMode1p.addEventListener('click', () => setMode('1p'));
btnMode2p.addEventListener('click', () => setMode('2p'));
btnsDiff.forEach(b => b.addEventListener('click', () => setDiff(b.dataset.diff as Difficulty)));

btnStart.addEventListener('click', () => {
  state = makeState(W, H, selectedMode, selectedDiff);
  syncUI();
  if (state.mode === '1p' && state.turn === 1) scheduleAI(state);
});

// ─── Input panel ──────────────────────────────────────────────────────────────

function changeAngle(delta: number): void {
  if (!state || state.phase !== 'input') return;
  state.inputAngle = Math.max(5, Math.min(85, state.inputAngle + delta));
  syncInputPanel();
}

function changeForce(delta: number): void {
  if (!state || state.phase !== 'input') return;
  state.inputForce = Math.max(100, Math.min(700, state.inputForce + delta));
  syncInputPanel();
}

sliderAngle.addEventListener('input', () => {
  if (!state) return;
  state.inputAngle = Number(sliderAngle.value);
  valAngle.textContent = `${Math.round(state.inputAngle)}°`;
});

sliderForce.addEventListener('input', () => {
  if (!state) return;
  state.inputForce = Number(sliderForce.value);
  valForce.textContent = String(Math.round(state.inputForce));
});

btnAngleDec.addEventListener('click', () => changeAngle(-1));
btnAngleInc.addEventListener('click', () => changeAngle(+1));
btnForceDec.addEventListener('click', () => changeForce(-10));
btnForceInc.addEventListener('click', () => changeForce(+10));

btnLaunch.addEventListener('click', () => {
  if (!state || state.phase !== 'input') return;
  doLaunch(state);
  syncUI();
});

// ─── Round over / Game over ───────────────────────────────────────────────────

btnNextRound.addEventListener('click', () => {
  if (!state) return;
  resetRound(state);
  syncUI();
  if (state.mode === '1p' && state.turn === 1) scheduleAI(state);
});

btnPlayAgain.addEventListener('click', () => {
  if (!state) return;
  state = makeState(W, H, state.mode, state.difficulty);
  syncUI();
  if (state.mode === '1p' && state.turn === 1) scheduleAI(state);
});

btnMenuBack.addEventListener('click', () => {
  state = null;
  showOnly(scMenu);
});

// ─── Teclado ──────────────────────────────────────────────────────────────────

window.addEventListener('keydown', (e) => {
  if (!state) return;

  if (state.phase === 'input') {
    switch (e.key) {
      case 'ArrowLeft':  e.preventDefault(); changeAngle(-1); break;
      case 'ArrowRight': e.preventDefault(); changeAngle(+1); break;
      case 'ArrowUp':    e.preventDefault(); changeForce(+10); break;
      case 'ArrowDown':  e.preventDefault(); changeForce(-10); break;
      case ' ':
      case 'Enter':
        e.preventDefault();
        doLaunch(state);
        syncUI();
        break;
    }
  }

  if (state.phase === 'roundover' && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    resetRound(state);
    syncUI();
    if (state.mode === '1p' && state.turn === 1) scheduleAI(state);
  }
});

// ─── Game loop ────────────────────────────────────────────────────────────────

let lastTs = 0;
let prevPhase: Phase | null = null;

function loop(ts: number): void {
  const dt = Math.min((ts - lastTs) / 1000, 0.05); // cap 50ms
  lastTs = ts;

  if (state) {
    const phaseBefore = state.phase;
    update(state, dt);

    // Fase mudou → re-sincroniza UI
    if (state.phase !== phaseBefore || state.phase !== prevPhase) {
      prevPhase = state.phase;
      syncUI();
      // Se passou a ser turno da IA, agenda
      if (state.mode === '1p' && state.turn === 1 && state.phase === 'input') {
        scheduleAI(state);
        syncUI();
      }
    }

    render(state);
  }

  requestAnimationFrame(loop);
}

requestAnimationFrame((ts) => { lastTs = ts; requestAnimationFrame(loop); });

// ─── Rendering ────────────────────────────────────────────────────────────────

function render(s: State): void {
  drawSky();
  drawGround(s);
  drawBuildings(s.buildings);

  // Preview de trajetória durante input humano
  if (s.phase === 'input' && !(s.mode === '1p' && s.turn === 1)) {
    drawTrajectoryPreview(s);
  }

  for (let i = 0; i < 2; i++) {
    if (s.gorillas[i].alive) drawGorilla(s.gorillas[i], i, s.turn === i && (s.phase === 'input' || s.phase === 'ai-delay'));
  }

  if (s.projectile) drawProjectile(s);
  if (s.explosion)  drawExplosion(s.explosion);
  drawParticles(s.particles);
  drawHUD(s);
}

// ── Céu ──────────────────────────────────────────────────────────────────────

function drawSky(): void {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0,   '#060418');
  grad.addColorStop(0.7, '#120a38');
  grad.addColorStop(1,   '#1a1050');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Estrelas
  for (const st of STARS) {
    ctx.globalAlpha = st.b;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(st.x * W, st.y * H, st.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ── Chão ─────────────────────────────────────────────────────────────────────

function drawGround(s: State): void {
  const groundY = H - 46;
  ctx.fillStyle = '#1a3a18';
  ctx.fillRect(0, groundY, W, H - groundY);
  ctx.fillStyle = '#244820';
  ctx.fillRect(0, groundY, W, 4);
}

// ── Prédios ───────────────────────────────────────────────────────────────────

function drawBuildings(buildings: Building[]): void {
  for (const b of buildings) {
    for (let c = 0; c < b.cols; c++) {
      for (let r = 0; r < b.rows; r++) {
        if (!b.destroyed[c][r]) continue;

        const bx = b.x + c * BLOCK;
        const by = b.y + r * BLOCK;

        // Bloco do prédio
        ctx.fillStyle = b.color;
        ctx.fillRect(bx, by, BLOCK, BLOCK);

        // Janela (padrão de grade)
        if (c % 2 === 1 && (r + (c % 2)) % 3 === 0) {
          ctx.fillStyle = b.winColor;
          ctx.globalAlpha = 0.85;
          ctx.fillRect(bx + 2, by + 2, BLOCK - 4, BLOCK - 4);
          ctx.globalAlpha = 1;
        }

        // Borda sutil para dar profundidade
        ctx.strokeStyle = 'rgba(0,0,0,0.35)';
        ctx.lineWidth = 0.5;
        ctx.strokeRect(bx + 0.25, by + 0.25, BLOCK - 0.5, BLOCK - 0.5);
      }
    }
  }
}

// ── Gorila ────────────────────────────────────────────────────────────────────

const GORILLA_COLORS = ['#cc5511', '#4411cc'];
const GORILLA_DARK   = ['#882200', '#220088'];

function drawGorilla(g: { x: number; y: number }, idx: number, active: boolean): void {
  const x = g.x;
  const y = g.y;
  const col  = GORILLA_COLORS[idx];
  const dark = GORILLA_DARK[idx];

  ctx.save();

  // Sombra
  ctx.shadowColor = col;
  ctx.shadowBlur  = active ? 14 : 0;

  // Corpo
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 13, 17, 0, 0, Math.PI * 2);
  ctx.fill();

  // Peito mais claro
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.ellipse(x, y + 8, 7, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cabeça
  ctx.fillStyle = col;
  ctx.beginPath();
  ctx.arc(x, y - 14, 12, 0, Math.PI * 2);
  ctx.fill();

  // Testa mais escura
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.arc(x, y - 16, 8, Math.PI, Math.PI * 2);
  ctx.fill();

  // Braços
  ctx.strokeStyle = col;
  ctx.lineWidth   = 7;
  ctx.lineCap     = 'round';
  ctx.beginPath();
  ctx.moveTo(x - 12, y - 2);
  ctx.lineTo(x - 26, y + 8);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 12, y - 2);
  ctx.lineTo(x + 26, y + 8);
  ctx.stroke();

  // Mãos
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.arc(x - 26, y + 8, 5, 0, Math.PI * 2);
  ctx.arc(x + 26, y + 8, 5, 0, Math.PI * 2);
  ctx.fill();

  // Olhos
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x - 4, y - 16, 3.5, 0, Math.PI * 2);
  ctx.arc(x + 4, y - 16, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(x - 4, y - 15, 2, 0, Math.PI * 2);
  ctx.arc(x + 4, y - 15, 2, 0, Math.PI * 2);
  ctx.fill();

  // Indicador de turno ativo
  if (active) {
    ctx.fillStyle = '#ffee00';
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('▼', x, y - 32);
  }

  ctx.restore();
}

// ── Preview de trajetória ─────────────────────────────────────────────────────

function drawTrajectoryPreview(s: State): void {
  const g = s.gorillas[s.turn];
  const actualAngle = toActualAngle(s.inputAngle, s.turn);
  const handX = g.x + (s.turn === 0 ? 16 : -16);
  const handY = g.y - 10;

  const pts = simulateTrajectory(
    handX, handY,
    actualAngle, s.inputForce, s.wind,
    200, 0.025,
    (px, py) => hitsSolid(s.buildings, px, py) || px < -50 || px > W + 50 || py > H,
  );

  if (pts.length < 2) return;

  ctx.save();
  ctx.setLineDash([3, 7]);
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = s.turn === 0
    ? 'rgba(255,140,40,0.45)'
    : 'rgba(100,140,255,0.45)';
  ctx.beginPath();
  ctx.moveTo(handX, handY);
  for (const p of pts) ctx.lineTo(p.x, p.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

// ── Projétil (banana) ─────────────────────────────────────────────────────────

function drawProjectile(s: State): void {
  const p = s.projectile!;

  // Trail
  for (let i = 0; i < p.trail.length; i++) {
    const t = p.trail[i];
    const alpha = (i / p.trail.length) * 0.6;
    const r = 2 + (i / p.trail.length) * 2;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#ffcc00';
    ctx.beginPath();
    ctx.arc(t.x, t.y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Banana (círculo amarelo com brilho)
  ctx.save();
  ctx.shadowColor = '#ffee00';
  ctx.shadowBlur  = 12;
  ctx.fillStyle   = '#ffdd00';
  ctx.beginPath();
  ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Highlight
  ctx.fillStyle = '#ffff88';
  ctx.beginPath();
  ctx.arc(p.x - 2, p.y - 2, 3, 0, Math.PI * 2);
  ctx.fill();
}

// ── Explosão ──────────────────────────────────────────────────────────────────

function drawExplosion(e: { x: number; y: number; r: number; maxR: number; elapsed: number; duration: number }): void {
  const progress = e.elapsed / e.duration;
  const alpha    = 1 - progress * 0.7;

  ctx.save();
  ctx.globalAlpha = alpha;

  // Anel externo
  const grad = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.r);
  grad.addColorStop(0,    'rgba(255,255,200,0.95)');
  grad.addColorStop(0.25, 'rgba(255,180,0,0.85)');
  grad.addColorStop(0.6,  'rgba(255,60,0,0.6)');
  grad.addColorStop(1,    'rgba(100,0,0,0)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// ── Partículas ────────────────────────────────────────────────────────────────

function drawParticles(particles: Array<{ x: number; y: number; r: number; life: number; color: string }>): void {
  for (const p of particles) {
    ctx.globalAlpha = p.life;
    ctx.fillStyle   = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ── HUD ───────────────────────────────────────────────────────────────────────

function drawHUD(s: State): void {
  const pad = 12;
  const top = 14;

  ctx.font      = 'bold 13px "Segoe UI", Arial, sans-serif';
  ctx.textAlign = 'left';

  // ─ Jogador 1 (esquerda) ──────────────────────────────────────────────────
  const p1Active = s.turn === 0 && (s.phase === 'input' || s.phase === 'flying' || s.phase === 'ai-delay');
  drawPlayerHUD(pad, top, 0, s.scores[0], p1Active, 'left', s.mode);

  // ─ Jogador 2 (direita) ───────────────────────────────────────────────────
  const p2Active = s.turn === 1 && (s.phase === 'input' || s.phase === 'flying' || s.phase === 'ai-delay');
  drawPlayerHUD(W - pad, top, 1, s.scores[1], p2Active, 'right', s.mode);

  // ─ Vento (centro) ────────────────────────────────────────────────────────
  drawWindHUD(s);
}

function drawPlayerHUD(
  x: number, y: number,
  idx: number, score: number,
  active: boolean,
  align: 'left' | 'right',
  mode: GameMode,
): void {
  const colors = [GORILLA_COLORS[0], GORILLA_COLORS[1]];
  const names  = mode === '2p'
    ? ['Jogador 1', 'Jogador 2']
    : ['Você', 'IA'];

  ctx.save();
  ctx.textAlign = align;

  // Caixa de fundo
  const boxW = 130, boxH = 36;
  const bx = align === 'left' ? x - 4 : x - boxW + 4;
  ctx.fillStyle = active
    ? 'rgba(255,255,255,0.08)'
    : 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.roundRect(bx, y - 6, boxW, boxH, 6);
  ctx.fill();

  if (active) {
    ctx.strokeStyle = colors[idx] + 'aa';
    ctx.lineWidth   = 1.5;
    ctx.stroke();
  }

  // Nome
  ctx.fillStyle = active ? '#ffffff' : '#8899aa';
  ctx.font = `${active ? 'bold' : 'normal'} 12px "Segoe UI", Arial, sans-serif`;
  ctx.fillText(names[idx], x, y + 4);

  // Pontuação com ícones
  const dotX0 = align === 'left' ? x : x - score * 16;
  const dotY  = y + 20;
  for (let i = 0; i < 3; i++) {
    const dx = align === 'left' ? x + i * 16 : x - (2 - i) * 16 - 10;
    ctx.fillStyle = i < score ? colors[idx] : 'rgba(255,255,255,0.15)';
    ctx.beginPath();
    ctx.arc(dx, dotY, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawWindHUD(s: State): void {
  const cx = W / 2;
  const cy = 20;
  const mps = s.windMps;
  const absM = Math.abs(mps);
  const toRight = mps >= 0;

  ctx.save();
  ctx.textAlign = 'center';

  // Label
  ctx.fillStyle = '#8899bb';
  ctx.font = '11px "Segoe UI", Arial, sans-serif';
  ctx.fillText('VENTO', cx, cy - 6);

  // Valor
  const windLabel = absM < 0.3
    ? 'CALMO'
    : `${absM.toFixed(1)} m/s ${toRight ? '→' : '←'}`;

  const intensity = Math.min(absM / 9, 1);
  const r = Math.round(100 + 155 * intensity);
  const g = Math.round(200 - 100 * intensity);
  ctx.fillStyle = absM < 0.3 ? '#6688aa' : `rgb(${r},${g},80)`;
  ctx.font = 'bold 13px "Segoe UI", Arial, sans-serif';
  ctx.fillText(windLabel, cx, cy + 8);

  // Seta de vento visual
  if (absM >= 0.3) {
    const arrowLen = 20 + intensity * 35;
    const ax = cx + (toRight ? -arrowLen / 2 : arrowLen / 2);
    const bx = cx + (toRight ?  arrowLen / 2 : -arrowLen / 2);
    const ay = cy + 18;

    ctx.strokeStyle = `rgba(${r},${g},80,0.7)`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, ay);
    // seta
    const dir = toRight ? 1 : -1;
    ctx.lineTo(bx - dir * 6, ay - 4);
    ctx.moveTo(bx, ay);
    ctx.lineTo(bx - dir * 6, ay + 4);
    ctx.stroke();
  }

  ctx.restore();
}

// ─── Inicialização ────────────────────────────────────────────────────────────

setMode('1p');
setDiff('medio');
showOnly(scMenu);
