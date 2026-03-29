// ─── Mini Gartic — GameController ────────────────────────────────────────────
// Gerencia estado local do jogo, timers e transições de rodada.
// ─────────────────────────────────────────────────────────────────────────────

import type { GameRoom } from './room';
import {
  subscribeRoom, subscribeCanvas, pushCanvasStrokes,
  endRound, nextRound, addCorrectGuesser, startGame,
} from './room';
import { subscribeMessages, sendMessage, sendSystemMessage, clearMessages } from './chat';
import { checkGuess, getRandomWord, getWordHint } from './words';
import type { ChatMessage } from './chat';
import type { Stroke } from './room';
import type { MultiplayerCanvas } from './canvas';

export type GameEvent =
  | { type: 'room'; room: GameRoom }
  | { type: 'messages'; msgs: ChatMessage[] }
  | { type: 'canvasStrokes'; strokes: Stroke[]; version: number }
  | { type: 'timerTick'; secondsLeft: number }
  | { type: 'roundEnd' }
  | { type: 'error'; message: string };

type EventListener = (ev: GameEvent) => void;

const POINTS_FIRST = 500;
const POINTS_SECOND = 350;
const POINTS_OTHER = 200;
const DRAWER_POINTS_PER_GUESSER = 50;
const CANVAS_SYNC_INTERVAL = 400; // ms

export class GameController {
  readonly roomCode: string;
  readonly playerId: string;
  readonly playerName: string;

  private listeners: EventListener[] = [];
  private unsubRoom: (() => void) | null = null;
  private unsubCanvas: (() => void) | null = null;
  private unsubMessages: (() => void) | null = null;

  private timerInterval: ReturnType<typeof setInterval> | null = null;
  private canvasSyncInterval: ReturnType<typeof setInterval> | null = null;
  private roundEndTimeout: ReturnType<typeof setTimeout> | null = null;

  private lastRoom: GameRoom | null = null;
  private pendingStrokes: Stroke[] = [];
  private canvasRef: MultiplayerCanvas | null = null;
  private strokesDirty = false;
  private canvasSyncVersion = 0;

  constructor(roomCode: string, playerId: string, playerName: string) {
    this.roomCode = roomCode;
    this.playerId = playerId;
    this.playerName = playerName;
  }

  on(cb: EventListener): void {
    this.listeners.push(cb);
  }

  private emit(ev: GameEvent): void {
    this.listeners.forEach(cb => cb(ev));
  }

  // ─── Inicialização ─────────────────────────────────────────────────────────

  start(): void {
    this.unsubRoom = subscribeRoom(this.roomCode, (room) => {
      if (!room) {
        this.emit({ type: 'error', message: 'Sala encerrada' });
        return;
      }
      this._handleRoomUpdate(room);
    });

    this.unsubCanvas = subscribeCanvas(this.roomCode, (data) => {
      if (!data) return;
      this.emit({ type: 'canvasStrokes', strokes: data.strokes, version: data.version });
    });

    this.unsubMessages = subscribeMessages(this.roomCode, (msgs) => {
      this.emit({ type: 'messages', msgs });
    });
  }

  destroy(): void {
    this.unsubRoom?.();
    this.unsubCanvas?.();
    this.unsubMessages?.();
    this._stopTimer();
    this._stopCanvasSync();
    if (this.roundEndTimeout) clearTimeout(this.roundEndTimeout);
  }

  // ─── Canvas ────────────────────────────────────────────────────────────────

  attachCanvas(mc: MultiplayerCanvas): void {
    this.canvasRef = mc;
    mc.onStrokeComplete((strokes) => {
      this.pendingStrokes = strokes;
      this.strokesDirty = true;
    });
  }

  private _startCanvasSync(version: number): void {
    this._stopCanvasSync();
    this.canvasSyncVersion = version;
    this.canvasSyncInterval = setInterval(() => {
      if (!this.strokesDirty) return;
      this.strokesDirty = false;
      pushCanvasStrokes(this.roomCode, this.pendingStrokes, this.canvasSyncVersion).catch(() => {});
    }, CANVAS_SYNC_INTERVAL);
  }

  private _stopCanvasSync(): void {
    if (this.canvasSyncInterval) {
      clearInterval(this.canvasSyncInterval);
      this.canvasSyncInterval = null;
    }
  }

  // ─── Room updates ──────────────────────────────────────────────────────────

  private _handleRoomUpdate(room: GameRoom): void {
    const prev = this.lastRoom;
    this.lastRoom = room;
    this.emit({ type: 'room', room });

    const isDrawer = room.playerOrder[room.drawerIndex] === this.playerId;
    const isHost = room.hostId === this.playerId;

    if (room.status === 'playing') {
      // Sincroniza canvas se é o desenhista e versão mudou
      if (isDrawer && (!prev || prev.drawVersion !== room.drawVersion)) {
        this._startCanvasSync(room.drawVersion);
      } else if (!isDrawer) {
        this._stopCanvasSync();
      }

      // Timer
      this._startTimer(room.roundEndTime);

      // Detecta transição para 'playing' num novo round
      if (!prev || prev.status !== 'playing' || prev.drawVersion !== room.drawVersion) {
        if (!isDrawer) {
          this.canvasRef?.clearLocal();
        }
      }

      // Verifica se todos acertaram
      const guessers = Object.keys(room.players).filter(id => id !== room.playerOrder[room.drawerIndex]);
      const allGuessed = guessers.length > 0 && guessers.every(id => room.correctGuessers.includes(id));
      if (allGuessed && (isHost || isDrawer)) {
        this._scheduleRoundEnd(1500);
      }

    } else if (room.status === 'roundEnd') {
      this._stopTimer();
      this._stopCanvasSync();

    } else if (room.status === 'gameOver') {
      this._stopTimer();
      this._stopCanvasSync();
    }
  }

  // ─── Timer ─────────────────────────────────────────────────────────────────

  private _startTimer(roundEndTime: number): void {
    this._stopTimer();
    const tick = () => {
      const secondsLeft = Math.max(0, Math.round((roundEndTime - Date.now()) / 1000));
      this.emit({ type: 'timerTick', secondsLeft });
      if (secondsLeft <= 0 && this.lastRoom?.status === 'playing') {
        endRound(this.roomCode).catch(() => {});
      }
    };
    tick();
    this.timerInterval = setInterval(tick, 1000);
  }

  private _stopTimer(): void {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  private _scheduleRoundEnd(delayMs: number): void {
    if (this.roundEndTimeout) return; // já agendado
    this.roundEndTimeout = setTimeout(() => {
      this.roundEndTimeout = null;
      if (this.lastRoom?.status === 'playing') {
        endRound(this.roomCode).catch(() => {});
      }
    }, delayMs);
  }

  // ─── Ações do usuário ─────────────────────────────────────────────────────

  isHost(): boolean { return this.lastRoom?.hostId === this.playerId; }
  isDrawer(): boolean {
    if (!this.lastRoom) return false;
    return this.lastRoom.playerOrder[this.lastRoom.drawerIndex] === this.playerId;
  }
  getCurrentWord(): string { return this.lastRoom?.currentWord ?? ''; }
  getRoom(): GameRoom | null { return this.lastRoom; }

  async handleStartGame(): Promise<boolean> {
    const word = getRandomWord();
    return startGame(this.roomCode, this.playerId, word);
  }

  async handleNextRound(): Promise<void> {
    const word = getRandomWord();
    await nextRound(this.roomCode, word);
    await clearMessages(this.roomCode);
  }

  async handleGuess(text: string): Promise<void> {
    const room = this.lastRoom;
    if (!room || room.status !== 'playing') return;
    if (this.isDrawer()) return;
    if (room.correctGuessers.includes(this.playerId)) return;

    const isCorrect = checkGuess(text, room.currentWord);

    await sendMessage(this.roomCode, {
      playerId: this.playerId,
      playerName: this.playerName,
      text: isCorrect ? '✓ Acertou!' : text,
      isCorrect,
      isSystem: false,
      ts: Date.now(),
    });

    if (isCorrect) {
      const order = room.correctGuessers.length;
      const pts = order === 0 ? POINTS_FIRST : order === 1 ? POINTS_SECOND : POINTS_OTHER;
      await addCorrectGuesser(this.roomCode, this.playerId, pts, DRAWER_POINTS_PER_GUESSER);
      await sendSystemMessage(
        this.roomCode,
        `🎉 ${this.playerName} acertou! (+${pts} pontos)`
      );
    }
  }

  getWordHint(): string {
    const room = this.lastRoom;
    if (!room) return '';
    if (this.isDrawer()) return room.currentWord;
    return getWordHint(room.currentWord);
  }
}
