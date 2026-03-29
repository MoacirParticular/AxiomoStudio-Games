// ─── GameManager — Desenhe Isso ──────────────────────────────────────────────
// Controla fases, rodadas, timer, pontuação e chamadas à IA.
// ─────────────────────────────────────────────────────────────────────────────

import { Difficulty, getRandomWord, getCanonicalWord, WORD_PAIRS } from './words';
import { recognizeDrawing, resetThrottle, RecognitionResult } from './ai';
import { DrawingCanvas } from './canvas';

export type GamePhase = 'menu' | 'playing' | 'roundover' | 'gameover';
export type Lang = 'pt-BR' | 'en';

export interface RoundResult {
  word: string;
  guessed: boolean;
  timeUsed: number;
  pointsEarned: number;
  aiGuess: string;
  confidence: number;
}

export interface GameState {
  phase: GamePhase;
  difficulty: Difficulty;
  round: number;
  totalRounds: number;
  score: number;
  timeLeft: number;
  currentWord: string;
  aiStatus: 'idle' | 'thinking' | 'partial' | 'correct' | 'wrong';
  aiGuess: string;
  aiConfidence: number;
  aiFeedback: string;
  lastRound: RoundResult | null;
  history: RoundResult[];
  lang: Lang;
}

export type GameEventType =
  | 'stateChanged'
  | 'roundWon'
  | 'roundLost'
  | 'gameOver'
  | 'aiResult';

type Listener = (state: GameState) => void;

const TOTAL_ROUNDS = 5;
const ROUND_TIME = 60; // segundos
const AI_INTERVAL_MS = 10_000; // chama IA a cada 10s

// Pontuação: quanto mais rápido, mais pontos
function calcPoints(timeLeft: number, difficulty: Difficulty): number {
  const base: Record<Difficulty, number> = { facil: 50, medio: 100, dificil: 200 };
  const bonus = Math.floor(timeLeft * (difficulty === 'dificil' ? 3 : difficulty === 'medio' ? 2 : 1));
  return base[difficulty] + bonus;
}

export class GameManager {
  private state: GameState;
  private listeners: Map<GameEventType, Listener[]> = new Map();
  private canvas: DrawingCanvas | null = null;

  private timerHandle: number | null = null;
  private aiHandle: number | null = null;
  private usedWords: Set<string> = new Set();

  constructor() {
    this.state = this._initialState();
  }

  // ─── Setup ───────────────────────────────────────────────────────────────

  setCanvas(canvas: DrawingCanvas): void {
    this.canvas = canvas;
  }

  setLang(lang: Lang): void {
    this.state.lang = lang;
  }

  // ─── Controle de fluxo ───────────────────────────────────────────────────

  startGame(difficulty: Difficulty): void {
    this.usedWords.clear();
    this.state = {
      ...this._initialState(),
      phase: 'playing',
      difficulty,
      lang: this.state.lang,
    };
    this._startRound();
  }

  private _startRound(): void {
    const word = getRandomWord(this.state.difficulty, this.usedWords, this.state.lang);
    // Marca a chave canônica como usada
    const canonical = getCanonicalWord(word, this.state.difficulty);
    this.usedWords.add(canonical);

    this.state.currentWord = word;
    this.state.timeLeft = ROUND_TIME;
    this.state.aiStatus = 'idle';
    this.state.aiGuess = '';
    this.state.aiConfidence = 0;
    this.state.aiFeedback = '';

    resetThrottle();
    this.canvas?.clear();

    this._emit('stateChanged');

    // Timer de contagem regressiva (1s)
    this._clearTimers();
    this.timerHandle = window.setInterval(() => this._tick(), 1_000);

    // IA a cada 10s — primeira chamada após 10s
    this.aiHandle = window.setInterval(() => this._triggerAI(), AI_INTERVAL_MS);
  }

  private _tick(): void {
    if (this.state.phase !== 'playing') return;

    this.state.timeLeft = Math.max(0, this.state.timeLeft - 1);
    this._emit('stateChanged');

    if (this.state.timeLeft <= 0) {
      this._endRound(false);
    }
  }

  private async _triggerAI(): Promise<void> {
    if (this.state.phase !== 'playing') return;
    if (!this.canvas?.hasContent()) return;

    this.state.aiStatus = 'thinking';
    this._emit('stateChanged');

    const base64 = this.canvas.toBase64();
    const canonical = getCanonicalWord(this.state.currentWord, this.state.difficulty);
    const result: RecognitionResult | null = await recognizeDrawing(base64, canonical);

    if (!result || this.state.phase !== 'playing') return;

    this.state.aiGuess = result.guess;
    this.state.aiConfidence = result.confidence;
    this.state.aiFeedback = result.feedback;

    if (result.matches && result.confidence >= 65) {
      this.state.aiStatus = 'correct';
      this._emit('aiResult');
      this._endRound(true);
    } else if (result.confidence >= 30) {
      this.state.aiStatus = 'partial';
      this._emit('aiResult');
      this._emit('stateChanged');
    } else {
      this.state.aiStatus = 'wrong';
      this._emit('aiResult');
      this._emit('stateChanged');
    }
  }

  private _endRound(guessed: boolean): void {
    this._clearTimers();

    const timeUsed = ROUND_TIME - this.state.timeLeft;
    const pointsEarned = guessed ? calcPoints(this.state.timeLeft, this.state.difficulty) : 0;

    const roundResult: RoundResult = {
      word: this.state.currentWord,
      guessed,
      timeUsed,
      pointsEarned,
      aiGuess: this.state.aiGuess,
      confidence: this.state.aiConfidence,
    };

    this.state.score += pointsEarned;
    this.state.lastRound = roundResult;
    this.state.history.push(roundResult);
    this.state.phase = 'roundover';

    this._emit(guessed ? 'roundWon' : 'roundLost');
    this._emit('stateChanged');
  }

  nextRound(): void {
    if (this.state.phase !== 'roundover') return;

    this.state.round += 1;
    if (this.state.round >= this.state.totalRounds) {
      this.state.phase = 'gameover';
      this._emit('gameOver');
      this._emit('stateChanged');
      return;
    }

    this.state.phase = 'playing';
    this._startRound();
  }

  returnToMenu(): void {
    this._clearTimers();
    this.state = this._initialState();
    this._emit('stateChanged');
  }

  // ─── Leitura de estado ───────────────────────────────────────────────────

  getState(): Readonly<GameState> {
    return { ...this.state };
  }

  // ─── Eventos ─────────────────────────────────────────────────────────────

  on(event: GameEventType, listener: Listener): void {
    if (!this.listeners.has(event)) this.listeners.set(event, []);
    this.listeners.get(event)!.push(listener);
  }

  off(event: GameEventType, listener: Listener): void {
    const list = this.listeners.get(event);
    if (!list) return;
    const i = list.indexOf(listener);
    if (i >= 0) list.splice(i, 1);
  }

  private _emit(event: GameEventType): void {
    const list = this.listeners.get(event);
    if (!list) return;
    const snapshot = { ...this.state };
    for (const l of list) l(snapshot);
  }

  // ─── Helpers ─────────────────────────────────────────────────────────────

  private _clearTimers(): void {
    if (this.timerHandle !== null) { clearInterval(this.timerHandle); this.timerHandle = null; }
    if (this.aiHandle !== null) { clearInterval(this.aiHandle); this.aiHandle = null; }
  }

  private _initialState(): GameState {
    return {
      phase: 'menu',
      difficulty: 'facil',
      round: 0,
      totalRounds: TOTAL_ROUNDS,
      score: 0,
      timeLeft: ROUND_TIME,
      currentWord: '',
      aiStatus: 'idle',
      aiGuess: '',
      aiConfidence: 0,
      aiFeedback: '',
      lastRound: null,
      history: [],
      lang: (((window as Window & { __AXIOM_LANG__?: string }).__AXIOM_LANG__) === 'en' ? 'en' : 'pt-BR') as Lang,
    };
  }
}
