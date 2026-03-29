// ─── Mini Gartic — Entry Point e UI Controller ───────────────────────────────

import { createRoom, joinRoom, markDisconnected } from './room';
import { MultiplayerCanvas } from './canvas';
import { GameController } from './game';
import type { GameRoom } from './room';
import type { ChatMessage } from './chat';

// ─── Player ID persistido ────────────────────────────────────────────────────

function getPlayerId(): string {
  const key = 'mini-gartic-player-id';
  let id = localStorage.getItem(key);
  if (!id) {
    id = 'p_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem(key, id);
  }
  return id;
}

const STORAGE_SESSION = 'mini-gartic-session';
interface Session { code: string; playerId: string; playerName: string }

function saveSession(s: Session): void {
  localStorage.setItem(STORAGE_SESSION, JSON.stringify(s));
}
function loadSession(): Session | null {
  try { return JSON.parse(localStorage.getItem(STORAGE_SESSION) || 'null'); }
  catch { return null; }
}
function clearSession(): void {
  localStorage.removeItem(STORAGE_SESSION);
}

// ─── App State ───────────────────────────────────────────────────────────────

let playerId = getPlayerId();
let playerName = '';
let currentCode = '';
let controller: GameController | null = null;
let canvas: MultiplayerCanvas | null = null;
let lastRoom: GameRoom | null = null;
let pendingStrokes = false;

// ─── DOM helpers ─────────────────────────────────────────────────────────────

const $ = (id: string) => document.getElementById(id)!;
const show = (id: string) => { ($(id) as HTMLElement).style.display = ''; };
const hide = (id: string) => { ($(id) as HTMLElement).style.display = 'none'; };
const setText = (id: string, t: string) => { $(id).textContent = t; };
const setHTML = (id: string, h: string) => { $(id).innerHTML = h; };

type Screen = 'home' | 'lobby' | 'game' | 'roundend' | 'gameover';

function showScreen(name: Screen): void {
  (['home', 'lobby', 'game', 'roundend', 'gameover'] as Screen[]).forEach(s => {
    const el = $(`screen-${s}`) as HTMLElement;
    el.style.display = s === name ? '' : 'none';
  });
}

// ─── Inicialização ───────────────────────────────────────────────────────────

function init(): void {
  // Canvas
  canvas = new MultiplayerCanvas($('drawing-canvas') as HTMLCanvasElement);

  // Event listeners de UI
  $('btn-create').addEventListener('click', handleCreate);
  $('btn-join').addEventListener('click', handleJoin);
  $('btn-start').addEventListener('click', handleStart);
  $('btn-next-round').addEventListener('click', handleNextRound);
  $('btn-play-again').addEventListener('click', handlePlayAgain);
  $('btn-leave-lobby').addEventListener('click', handleLeave);
  $('btn-leave-game').addEventListener('click', handleLeave);

  // Chat
  $('chat-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleSendGuess();
  });
  $('btn-send').addEventListener('click', handleSendGuess);

  // Toolbar de desenho
  buildToolbar();

  // Reconexão automática
  const session = loadSession();
  if (session) {
    playerName = session.playerName;
    ($('player-name') as HTMLInputElement).value = playerName;
    tryReconnect(session);
    return;
  }

  showScreen('home');

  // Lang selector
  const sel = document.getElementById('lang-selector') as HTMLSelectElement;
  if (sel) {
    sel.value = (window as any).__AXIOM_LANG__ || 'pt-BR';
    sel.addEventListener('change', () => {
      localStorage.setItem('axiom-games-lang', sel.value);
      location.reload();
    });
  }

  // Firebase check
  waitForFirebase(10).then(ok => {
    if (!ok) {
      showError('Erro ao conectar ao servidor. Recarregue a página.');
    }
  });
}

async function tryReconnect(session: Session): Promise<void> {
  const ok = await waitForFirebase(10);
  if (!ok) { clearSession(); showScreen('home'); return; }

  try {
    const { room, error } = await joinRoom(session.code, session.playerId, session.playerName);
    if (error || !room) { clearSession(); showScreen('home'); return; }
    playerName = session.playerName;
    currentCode = session.code;
    startController();
    if (room.status === 'waiting') {
      showScreen('lobby');
    } else {
      showScreen('game');
    }
  } catch {
    clearSession();
    showScreen('home');
  }
}

function waitForFirebase(maxSeconds: number): Promise<boolean> {
  return new Promise(resolve => {
    let elapsed = 0;
    const check = () => {
      if ((window as any).firebase?.firestore) { resolve(true); return; }
      elapsed++;
      if (elapsed >= maxSeconds) { resolve(false); return; }
      setTimeout(check, 1000);
    };
    check();
  });
}

// ─── Handlers de Sala ────────────────────────────────────────────────────────

async function handleCreate(): Promise<void> {
  playerName = ($('player-name') as HTMLInputElement).value.trim();
  if (!playerName) { showError('Digite seu apelido!'); return; }

  setLoading('btn-create', true);
  try {
    const code = await createRoom(playerId, playerName);
    currentCode = code;
    saveSession({ code, playerId, playerName });
    startController();
    showScreen('lobby');
  } catch (e: any) {
    showError('Erro ao criar sala: ' + (e.message || e));
  } finally {
    setLoading('btn-create', false);
  }
}

async function handleJoin(): Promise<void> {
  playerName = ($('player-name') as HTMLInputElement).value.trim();
  const codeInput = ($('room-code') as HTMLInputElement).value.trim().toUpperCase();
  if (!playerName) { showError('Digite seu apelido!'); return; }
  if (codeInput.length !== 6) { showError('Código de sala inválido (6 caracteres)'); return; }

  setLoading('btn-join', true);
  try {
    const { room, error } = await joinRoom(codeInput, playerId, playerName);
    if (error || !room) { showError(error || 'Erro ao entrar na sala'); return; }
    currentCode = codeInput;
    saveSession({ code: codeInput, playerId, playerName });
    startController();
    if (room.status === 'waiting') {
      showScreen('lobby');
    } else {
      showScreen('game');
    }
  } catch (e: any) {
    showError('Erro ao entrar na sala: ' + (e.message || e));
  } finally {
    setLoading('btn-join', false);
  }
}

async function handleStart(): Promise<void> {
  if (!controller) return;
  const room = controller.getRoom();
  if (!room) return;
  if (Object.keys(room.players).length < 2) {
    showError('Precisam de pelo menos 2 jogadores!');
    return;
  }
  setLoading('btn-start', true);
  const ok = await controller.handleStartGame();
  if (!ok) showError('Não foi possível iniciar o jogo.');
  setLoading('btn-start', false);
}

async function handleNextRound(): Promise<void> {
  if (!controller) return;
  await controller.handleNextRound();
}

async function handleSendGuess(): Promise<void> {
  const input = $('chat-input') as HTMLInputElement;
  const text = input.value.trim();
  if (!text || !controller) return;
  input.value = '';
  await controller.handleGuess(text);
}

function handleLeave(): void {
  if (controller && currentCode) {
    markDisconnected(currentCode, playerId).catch(() => {});
    controller.destroy();
    controller = null;
  }
  clearSession();
  showScreen('home');
}

function handlePlayAgain(): void {
  if (controller) { controller.destroy(); controller = null; }
  clearSession();
  showScreen('home');
}

// ─── GameController ───────────────────────────────────────────────────────────

function startController(): void {
  if (controller) { controller.destroy(); }
  controller = new GameController(currentCode, playerId, playerName);
  if (canvas) controller.attachCanvas(canvas);

  controller.on((ev) => {
    if (ev.type === 'room') renderRoom(ev.room);
    else if (ev.type === 'messages') renderMessages(ev.msgs);
    else if (ev.type === 'canvasStrokes') canvas?.applyRemoteStrokes(ev.strokes, ev.version);
    else if (ev.type === 'timerTick') renderTimer(ev.secondsLeft);
    else if (ev.type === 'error') showError(ev.message);
  });

  controller.start();
}

// ─── Render ───────────────────────────────────────────────────────────────────

function renderRoom(room: GameRoom): void {
  lastRoom = room;
  const isHost = room.hostId === playerId;
  const isDrawer = room.playerOrder[room.drawerIndex] === playerId;
  const statusBefore = lastRoom?.status;

  // ── LOBBY ─────────────────────────────────────────────────────────────────
  if (room.status === 'waiting') {
    if (document.getElementById('screen-lobby')?.style.display === 'none') return; // já saiu

    setText('lobby-code', room.code);
    const playerList = Object.values(room.players).sort((a, b) => a.joinedAt - b.joinedAt);
    setHTML('lobby-players', playerList.map(p => `
      <div class="lobby-player ${p.id === room.hostId ? 'host' : ''}">
        <span class="player-dot ${p.connected ? 'online' : 'offline'}"></span>
        ${escHtml(p.name)} ${p.id === room.hostId ? '👑' : ''}
        ${p.id === playerId ? '<span class="you-badge">(você)</span>' : ''}
      </div>
    `).join(''));

    // Botão start — só host, mínimo 2
    const btnStart = $('btn-start') as HTMLButtonElement;
    btnStart.style.display = isHost ? '' : 'none';
    btnStart.disabled = Object.keys(room.players).length < 2;
    btnStart.textContent = `Iniciar Jogo (${Object.keys(room.players).length}/8)`;
    return;
  }

  // ── PLAYING ───────────────────────────────────────────────────────────────
  if (room.status === 'playing') {
    if (statusBefore !== 'playing') showScreen('game');

    canvas?.setMode(isDrawer ? 'drawer' : 'viewer');
    // Esconde canvas sync para quem não está desenhando (não precisa fazer nada)

    // Toolbar apenas para desenhista
    const toolbar = $('toolbar') as HTMLElement;
    toolbar.style.display = isDrawer ? 'flex' : 'none';

    // Palavra
    const hint = controller?.getWordHint() ?? '';
    setText('word-display', hint);
    if (isDrawer) {
      $('word-label').textContent = 'Sua palavra:';
      $('word-display').classList.add('drawer-word');
    } else {
      $('word-label').textContent = 'Adivinhe:';
      $('word-display').classList.remove('drawer-word');
    }

    // Info do desenhista
    const drawerPlayer = room.players[room.playerOrder[room.drawerIndex]];
    setText('drawer-name', drawerPlayer ? `✏️ ${drawerPlayer.name} está desenhando` : '');
    setText('round-info', `Rodada ${room.round} / ${room.totalRounds}`);

    // Chat input — desabilita se já acertou ou se for o desenhista
    const chatInput = $('chat-input') as HTMLInputElement;
    const btnSend = $('btn-send') as HTMLButtonElement;
    const guessed = room.correctGuessers.includes(playerId);
    chatInput.disabled = isDrawer || guessed;
    btnSend.disabled = isDrawer || guessed;
    if (isDrawer) chatInput.placeholder = 'Você está desenhando...';
    else if (guessed) chatInput.placeholder = 'Você acertou! 🎉';
    else chatInput.placeholder = 'Digite seu palpite...';

    // Sidebar de jogadores
    renderPlayers(room);
  }

  // ── ROUND END ─────────────────────────────────────────────────────────────
  if (room.status === 'roundEnd') {
    showScreen('roundend');
    setText('roundend-word', `A palavra era: ${room.currentWord}`);

    const guessers = Object.keys(room.players)
      .filter(id => room.correctGuessers.includes(id))
      .map(id => room.players[id]?.name)
      .filter(Boolean);

    setText('roundend-guessers',
      guessers.length === 0
        ? 'Ninguém acertou 😔'
        : `Acertaram: ${guessers.join(', ')}`
    );

    renderPlayersRoundEnd(room);

    const btnNext = $('btn-next-round') as HTMLButtonElement;
    btnNext.style.display = isHost ? '' : 'none';
    if (!isHost) setText('roundend-waiting', 'Aguardando o host avançar...');
    else setText('roundend-waiting', '');
  }

  // ── GAME OVER ─────────────────────────────────────────────────────────────
  if (room.status === 'gameOver') {
    showScreen('gameover');
    const sorted = Object.values(room.players).sort((a, b) => b.score - a.score);
    const medals = ['🥇', '🥈', '🥉'];
    setHTML('gameover-scores', sorted.map((p, i) => `
      <div class="score-row ${p.id === playerId ? 'me' : ''}">
        <span class="medal">${medals[i] ?? `${i + 1}.`}</span>
        <span class="score-name">${escHtml(p.name)}</span>
        <span class="score-pts">${p.score} pts</span>
      </div>
    `).join(''));
    const winner = sorted[0];
    setText('gameover-winner',
      winner?.id === playerId
        ? '🏆 Você venceu!'
        : `🏆 ${escHtml(winner?.name ?? '')} venceu!`
    );
  }
}

function renderPlayers(room: GameRoom): void {
  const sorted = Object.values(room.players).sort((a, b) => b.score - a.score);
  setHTML('players-list', sorted.map(p => `
    <div class="player-row ${p.id === playerId ? 'me' : ''} ${room.correctGuessers.includes(p.id) ? 'guessed' : ''}">
      <span class="dot ${p.connected ? 'on' : 'off'}"></span>
      <span class="pname">${escHtml(p.name)}</span>
      <span class="pscore">${p.score}</span>
      ${room.correctGuessers.includes(p.id) ? '<span class="check">✓</span>' : ''}
    </div>
  `).join(''));
}

function renderPlayersRoundEnd(room: GameRoom): void {
  const sorted = Object.values(room.players).sort((a, b) => b.score - a.score);
  setHTML('roundend-scores', sorted.map(p => `
    <div class="re-score-row ${p.id === playerId ? 'me' : ''}">
      <span>${escHtml(p.name)}</span>
      <strong>${p.score} pts</strong>
    </div>
  `).join(''));
}

function renderMessages(msgs: ChatMessage[]): void {
  const container = $('chat-messages');
  setHTML('chat-messages', msgs.map(m => `
    <div class="chat-msg ${m.isSystem ? 'system' : ''} ${m.isCorrect ? 'correct' : ''}">
      ${m.isSystem ? '' : `<strong>${escHtml(m.playerName)}:</strong> `}
      <span>${escHtml(m.text)}</span>
    </div>
  `).join(''));
  container.scrollTop = container.scrollHeight;
}

function renderTimer(secondsLeft: number): void {
  const el = $('round-timer') as HTMLElement;
  el.textContent = `${secondsLeft}s`;
  el.className = 'timer' + (secondsLeft <= 10 ? ' urgent' : secondsLeft <= 20 ? ' warn' : '');
}

// ─── Toolbar ─────────────────────────────────────────────────────────────────

function buildToolbar(): void {
  if (!canvas) return;

  // Cores
  const palette = $('color-palette');
  canvas.getColors().forEach(c => {
    const btn = document.createElement('button');
    btn.className = 'color-btn' + (c === '#000000' ? ' selected' : '');
    btn.style.background = c;
    btn.style.border = c === '#ffffff' ? '2px solid #555' : '2px solid transparent';
    btn.title = c;
    btn.addEventListener('click', () => {
      canvas?.setColor(c);
      canvas?.toggleEraser(false);
      palette.querySelectorAll('.color-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      $('btn-eraser').classList.remove('selected');
    });
    palette.appendChild(btn);
  });

  // Tamanhos
  const sizes = canvas.getSizes();
  const sizeGroup = $('size-group');
  const labels = ['P', 'M', 'G', 'XG'];
  sizes.forEach((s, i) => {
    const btn = document.createElement('button');
    btn.className = 'tool-btn' + (i === 1 ? ' selected' : '');
    btn.textContent = labels[i];
    btn.title = `Tamanho ${s}px`;
    btn.addEventListener('click', () => {
      canvas?.setSize(s);
      sizeGroup.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
    });
    sizeGroup.appendChild(btn);
  });

  // Borracha
  $('btn-eraser').addEventListener('click', () => {
    const on = !canvas?.isEraser();
    canvas?.toggleEraser(on);
    $('btn-eraser').classList.toggle('selected', on);
  });

  // Limpar
  $('btn-clear').addEventListener('click', () => {
    canvas?.clearLocal();
    // Força sync imediato
    if (controller && currentCode) {
      const v = canvas?.getVersion() ?? 0;
      import('./room').then(({ pushCanvasStrokes }) => {
        pushCanvasStrokes(currentCode, [], v).catch(() => {});
      });
    }
  });
}

// ─── Utilitários ─────────────────────────────────────────────────────────────

function showError(msg: string): void {
  const el = $('error-msg') as HTMLElement;
  el.textContent = msg;
  el.style.display = 'block';
  setTimeout(() => { el.style.display = 'none'; }, 4000);
}

function setLoading(btnId: string, on: boolean): void {
  const btn = $(btnId) as HTMLButtonElement;
  btn.disabled = on;
  btn.dataset.origText = btn.dataset.origText || btn.textContent || '';
  btn.textContent = on ? 'Carregando...' : btn.dataset.origText;
}

function escHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// ─── Bootstrap ───────────────────────────────────────────────────────────────

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}

// Marca disconnect ao fechar/sair
window.addEventListener('beforeunload', () => {
  if (currentCode) markDisconnected(currentCode, playerId).catch(() => {});
});
