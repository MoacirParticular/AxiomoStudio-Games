// ─── main.ts — Desenhe Isso ──────────────────────────────────────────────────
// Entry point: conecta GameManager + DrawingCanvas com o DOM do index.html.
// ─────────────────────────────────────────────────────────────────────────────

import { DrawingCanvas } from './canvas';
import { GameManager, GameState, GamePhase } from './game';
import type { Difficulty } from './words';

// ─── Helpers DOM ─────────────────────────────────────────────────────────────

function el<T extends HTMLElement>(id: string): T {
  const e = document.getElementById(id);
  if (!e) throw new Error(`Element #${id} not found`);
  return e as T;
}

function show(id: string) { el(id).style.display = ''; }
function hide(id: string) { el(id).style.display = 'none'; }
function setText(id: string, text: string) { el(id).textContent = text; }

// ─── Constantes de cor / ferramenta ──────────────────────────────────────────

const COLORS = [
  '#000000', '#ffffff', '#ef4444', '#f97316',
  '#eab308', '#22c55e', '#3b82f6', '#8b5cf6',
  '#ec4899', '#78716c',
];
const PEN_SIZES = [3, 8, 16];

// ─── Traduções de UI ─────────────────────────────────────────────────────────

type Lang = 'pt-BR' | 'en';

const UI: Record<Lang, Record<string, string>> = {
  'pt-BR': {
    'menu.title': 'Desenhe Isso!',
    'menu.subtitle': 'Desenhe — a IA tenta adivinhar!',
    'menu.pick': 'Escolha a dificuldade:',
    'menu.easy': 'Fácil',
    'menu.medium': 'Médio',
    'menu.hard': 'Difícil',
    'menu.play': 'JOGAR',
    'hud.round': 'Rodada {0}/{1}',
    'hud.time': '{0}s',
    'hud.score': 'Pontos: {0}',
    'hud.draw': 'Desenhe: ',
    'ai.idle': '💭 Aguardando seu desenho...',
    'ai.thinking': '🔍 Analisando...',
    'ai.partial': '🤔 Parece {0}... ({1}%)',
    'ai.correct': '🎉 Isso é {0}! ({1}%)',
    'ai.wrong': '😅 Hm, não sei... ({1}%)',
    'roundover.won': '🎉 A IA adivinhou!',
    'roundover.lost': '⏱️ Tempo esgotado!',
    'roundover.word': 'A palavra era: ',
    'roundover.guess': 'A IA adivinhou: ',
    'roundover.points': '+{0} pontos',
    'roundover.next': 'Próxima →',
    'roundover.finish': 'Ver resultado',
    'gameover.title': 'Jogo encerrado!',
    'gameover.score': 'Pontuação final: {0}',
    'gameover.rounds': '{0} de {1} rodadas acertadas',
    'gameover.again': 'Jogar novamente',
    'gameover.menu': 'Menu',
    'tool.small': 'P',
    'tool.medium': 'M',
    'tool.large': 'G',
    'tool.eraser': '⌫',
    'tool.clear': '🗑',
    'tool.undo': '↩',
    'tool.redo': '↪',
  },
  'en': {
    'menu.title': 'Draw This!',
    'menu.subtitle': 'Draw — the AI tries to guess!',
    'menu.pick': 'Choose difficulty:',
    'menu.easy': 'Easy',
    'menu.medium': 'Medium',
    'menu.hard': 'Hard',
    'menu.play': 'PLAY',
    'hud.round': 'Round {0}/{1}',
    'hud.time': '{0}s',
    'hud.score': 'Score: {0}',
    'hud.draw': 'Draw: ',
    'ai.idle': '💭 Waiting for your drawing...',
    'ai.thinking': '🔍 Analyzing...',
    'ai.partial': '🤔 Looks like {0}... ({1}%)',
    'ai.correct': '🎉 That\'s {0}! ({1}%)',
    'ai.wrong': '😅 Hmm, not sure... ({1}%)',
    'roundover.won': '🎉 The AI guessed it!',
    'roundover.lost': '⏱️ Time\'s up!',
    'roundover.word': 'The word was: ',
    'roundover.guess': 'AI guessed: ',
    'roundover.points': '+{0} points',
    'roundover.next': 'Next →',
    'roundover.finish': 'See results',
    'gameover.title': 'Game over!',
    'gameover.score': 'Final score: {0}',
    'gameover.rounds': '{0} out of {1} rounds correct',
    'gameover.again': 'Play again',
    'gameover.menu': 'Menu',
    'tool.small': 'S',
    'tool.medium': 'M',
    'tool.large': 'L',
    'tool.eraser': '⌫',
    'tool.clear': '🗑',
    'tool.undo': '↩',
    'tool.redo': '↪',
  },
};

function u(lang: Lang, key: string, ...args: (string | number)[]): string {
  const dict = UI[lang];
  let str = dict[key] ?? UI['pt-BR'][key] ?? key;
  for (let i = 0; i < args.length; i++) str = str.replace(`{${i}}`, String(args[i]));
  return str;
}

// ─── App ─────────────────────────────────────────────────────────────────────

function init() {
  const lang: Lang = (((window as Window & { __AXIOM_LANG__?: string }).__AXIOM_LANG__) === 'en' ? 'en' : 'pt-BR');

  // Instâncias principais
  const canvasEl = el<HTMLCanvasElement>('drawing-canvas');
  const drawingCanvas = new DrawingCanvas(canvasEl, { width: 800, height: 550 });
  const game = new GameManager();
  game.setCanvas(drawingCanvas);
  game.setLang(lang);

  // Cor e ferramenta selecionadas
  let selectedColor = COLORS[0];
  let selectedSize = PEN_SIZES[0];
  let eraserActive = false;

  // ─── Renderiza UI de acordo com o estado ─────────────────────────────────

  function renderState(state: GameState) {
    // Esconde tudo primeiro
    hide('screen-menu');
    hide('screen-playing');
    hide('screen-roundover');
    hide('screen-gameover');

    switch (state.phase as GamePhase) {
      case 'menu':    renderMenu(state); break;
      case 'playing': renderPlaying(state); break;
      case 'roundover': renderRoundOver(state); break;
      case 'gameover': renderGameOver(state); break;
    }
  }

  // ─── Menu ─────────────────────────────────────────────────────────────────

  function renderMenu(_state: GameState) {
    show('screen-menu');
    el('menu-title').textContent = u(lang, 'menu.title');
    el('menu-subtitle').textContent = u(lang, 'menu.subtitle');
    el('menu-pick').textContent = u(lang, 'menu.pick');
    el('btn-easy').textContent = u(lang, 'menu.easy');
    el('btn-medium').textContent = u(lang, 'menu.medium');
    el('btn-hard').textContent = u(lang, 'menu.hard');
    el('btn-play').textContent = u(lang, 'menu.play');
  }

  // ─── Jogando ──────────────────────────────────────────────────────────────

  function renderPlaying(state: GameState) {
    show('screen-playing');

    // HUD
    el('hud-round').textContent = u(lang, 'hud.round', state.round + 1, state.totalRounds);
    el('hud-time').textContent = u(lang, 'hud.time', state.timeLeft);
    el('hud-score').textContent = u(lang, 'hud.score', state.score);
    el('word-display').textContent = state.currentWord.toUpperCase();

    // Timer cor de urgência
    const timeEl = el('hud-time');
    timeEl.className = 'hud-time' + (state.timeLeft <= 10 ? ' urgent' : state.timeLeft <= 20 ? ' warning' : '');

    // Status IA
    updateAIStatus(state);

    // Botões undo/redo
    (el('btn-undo') as HTMLButtonElement).disabled = !drawingCanvas.canUndo();
    (el('btn-redo') as HTMLButtonElement).disabled = !drawingCanvas.canRedo();
  }

  function updateAIStatus(state: GameState) {
    const aiEl = el('ai-status');
    aiEl.className = 'ai-status ai-' + state.aiStatus;

    switch (state.aiStatus) {
      case 'idle':
        aiEl.textContent = u(lang, 'ai.idle');
        break;
      case 'thinking':
        aiEl.textContent = u(lang, 'ai.thinking');
        break;
      case 'partial':
        aiEl.textContent = u(lang, 'ai.partial', state.aiGuess, state.aiConfidence);
        break;
      case 'correct':
        aiEl.textContent = u(lang, 'ai.correct', state.aiGuess, state.aiConfidence);
        break;
      case 'wrong':
        aiEl.textContent = u(lang, 'ai.wrong', state.aiGuess, state.aiConfidence);
        break;
    }
  }

  // ─── Resultado da rodada ──────────────────────────────────────────────────

  function renderRoundOver(state: GameState) {
    show('screen-roundover');
    const r = state.lastRound!;

    el('roundover-title').textContent = u(lang, r.guessed ? 'roundover.won' : 'roundover.lost');
    el('roundover-title').className = 'roundover-title ' + (r.guessed ? 'won' : 'lost');
    el('roundover-word').textContent = u(lang, 'roundover.word') + r.word.toUpperCase();
    el('roundover-guess').textContent = r.aiGuess
      ? u(lang, 'roundover.guess') + r.aiGuess
      : '';
    el('roundover-points').textContent = r.guessed
      ? u(lang, 'roundover.points', r.pointsEarned)
      : '+0';
    el('roundover-total').textContent = u(lang, 'hud.score', state.score);

    const isLast = state.round + 1 >= state.totalRounds;
    el('btn-next').textContent = u(lang, isLast ? 'roundover.finish' : 'roundover.next');
  }

  // ─── Game Over ────────────────────────────────────────────────────────────

  function renderGameOver(state: GameState) {
    show('screen-gameover');
    el('gameover-title').textContent = u(lang, 'gameover.title');
    el('gameover-score').textContent = u(lang, 'gameover.score', state.score);
    const correct = state.history.filter(r => r.guessed).length;
    el('gameover-rounds').textContent = u(lang, 'gameover.rounds', correct, state.totalRounds);
    el('btn-again').textContent = u(lang, 'gameover.again');
    el('btn-menu').textContent = u(lang, 'gameover.menu');

    // Histórico de rodadas
    const histEl = el('gameover-history');
    histEl.innerHTML = '';
    state.history.forEach((r, i) => {
      const item = document.createElement('div');
      item.className = 'history-item ' + (r.guessed ? 'won' : 'lost');
      item.textContent = `${i + 1}. ${r.word.toUpperCase()} — ${r.guessed ? '+' + r.pointsEarned : '0'} pts`;
      histEl.appendChild(item);
    });
  }

  // ─── Eventos de jogo ─────────────────────────────────────────────────────

  game.on('stateChanged', renderState);
  game.on('roundWon', renderState);
  game.on('roundLost', renderState);
  game.on('gameOver', renderState);

  // ─── Dificuldade selecionada ──────────────────────────────────────────────

  let selectedDifficulty: Difficulty = 'facil';
  const diffBtns = ['btn-easy', 'btn-medium', 'btn-hard'] as const;
  const diffMap: Record<string, Difficulty> = { 'btn-easy': 'facil', 'btn-medium': 'medio', 'btn-hard': 'dificil' };

  diffBtns.forEach(id => {
    el(id).addEventListener('click', () => {
      selectedDifficulty = diffMap[id];
      diffBtns.forEach(b => el(b).classList.remove('selected'));
      el(id).classList.add('selected');
    });
  });

  // Pré-seleciona Fácil
  el('btn-easy').classList.add('selected');

  // ─── Botão Jogar ──────────────────────────────────────────────────────────

  el('btn-play').addEventListener('click', () => {
    game.startGame(selectedDifficulty);
  });

  // ─── Botão Próxima rodada ─────────────────────────────────────────────────

  el('btn-next').addEventListener('click', () => {
    game.nextRound();
  });

  // ─── Botões Game Over ─────────────────────────────────────────────────────

  el('btn-again').addEventListener('click', () => {
    game.startGame(selectedDifficulty);
  });
  el('btn-menu').addEventListener('click', () => {
    game.returnToMenu();
  });

  // ─── Ferramentas de desenho ───────────────────────────────────────────────

  function updateToolUI() {
    // Cores
    document.querySelectorAll<HTMLElement>('.color-btn').forEach(btn => {
      btn.classList.toggle('selected', btn.dataset.color === selectedColor && !eraserActive);
    });
    // Tamanhos
    document.querySelectorAll<HTMLElement>('.size-btn').forEach(btn => {
      btn.classList.toggle('selected', Number(btn.dataset.size) === selectedSize && !eraserActive);
    });
    // Borracha
    el('btn-eraser').classList.toggle('selected', eraserActive);
  }

  // Cores
  const palette = el('color-palette');
  COLORS.forEach(color => {
    const btn = document.createElement('button');
    btn.className = 'color-btn';
    btn.dataset.color = color;
    btn.style.background = color;
    btn.style.border = color === '#ffffff' ? '2px solid #aaa' : '2px solid transparent';
    btn.title = color;
    btn.addEventListener('click', () => {
      selectedColor = color;
      eraserActive = false;
      drawingCanvas.setColor(color);
      drawingCanvas.setEraser(false);
      updateToolUI();
    });
    palette.appendChild(btn);
  });

  // Tamanhos de caneta
  PEN_SIZES.forEach((size, i) => {
    const id = ['btn-size-s', 'btn-size-m', 'btn-size-l'][i];
    el(id).addEventListener('click', () => {
      selectedSize = size;
      eraserActive = false;
      drawingCanvas.setLineWidth(size);
      drawingCanvas.setEraser(false);
      updateToolUI();
    });
    (el(id) as HTMLElement).dataset.size = String(size);
    el(id).classList.add('size-btn');
  });

  // Borracha
  el('btn-eraser').addEventListener('click', () => {
    eraserActive = !eraserActive;
    drawingCanvas.setEraser(eraserActive);
    updateToolUI();
  });

  // Limpar
  el('btn-clear').addEventListener('click', () => {
    drawingCanvas.clear();
    (el('btn-undo') as HTMLButtonElement).disabled = !drawingCanvas.canUndo();
    (el('btn-redo') as HTMLButtonElement).disabled = !drawingCanvas.canRedo();
  });

  // Undo / Redo
  el('btn-undo').addEventListener('click', () => {
    drawingCanvas.undo();
    (el('btn-undo') as HTMLButtonElement).disabled = !drawingCanvas.canUndo();
    (el('btn-redo') as HTMLButtonElement).disabled = !drawingCanvas.canRedo();
  });
  el('btn-redo').addEventListener('click', () => {
    drawingCanvas.redo();
    (el('btn-undo') as HTMLButtonElement).disabled = !drawingCanvas.canUndo();
    (el('btn-redo') as HTMLButtonElement).disabled = !drawingCanvas.canRedo();
  });

  // Atalhos de teclado
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) { e.preventDefault(); drawingCanvas.undo(); }
    if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) { e.preventDefault(); drawingCanvas.redo(); }
  });

  // Inicializa UI de ferramentas
  drawingCanvas.setColor(selectedColor);
  drawingCanvas.setLineWidth(selectedSize);
  updateToolUI();

  // ─── Estado inicial ───────────────────────────────────────────────────────

  renderState(game.getState());

  console.log('[Desenhe Isso] Jogo iniciado!');
}

// ─── Aguarda autenticação Firebase (igual ao Cacador) ────────────────────────

if ((window as Window & { __AXIOM_READY__?: boolean }).__AXIOM_READY__) {
  init();
} else {
  window.addEventListener('axiom-auth-ready', () => init(), { once: true });
}
