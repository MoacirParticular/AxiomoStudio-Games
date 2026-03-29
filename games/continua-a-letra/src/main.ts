// ─── Continua a Letra — Jogo principal ───────────────────────────────────────
// Lógica do jogo: filtros, timer, comparação tolerante, ranking, animações.
// Arquitetura: HTML/CSS/DOM puro (sem PixiJS — jogo de texto/digitação).
// ─────────────────────────────────────────────────────────────────────────────

import { SONGS, Song, Genre, GENRE_LABELS, GENRE_COLORS, getDecade } from './data';

// ─── Tipos ────────────────────────────────────────────────────────────────────

type Screen = 'intro' | 'playing' | 'gameover';

interface HighScore {
  score: number;
  correct: number;
  total: number;
  combo: number;
  date: string;
}

// ─── Utilitários de comparação ────────────────────────────────────────────────

/** Remove acentos, pontuação, normaliza espaços e passa para minúsculo. */
function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Distância de Levenshtein entre duas strings. */
function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  );
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
  }
  return dp[m][n];
}

/** Verifica se duas palavras são suficientemente similares (70% de similaridade). */
function isWordSimilar(a: string, b: string): boolean {
  if (a === b) return true;
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return true;
  const dist = levenshtein(a, b);
  return dist / maxLen <= 0.3;
}

/**
 * Compara a resposta do usuário com a resposta esperada.
 * Retorna { correct, score (0-100) }.
 */
function checkAnswer(userInput: string, expected: string): { correct: boolean; score: number } {
  const normInput = normalize(userInput);
  const normExpected = normalize(expected);

  if (normInput === normExpected) return { correct: true, score: 100 };
  if (normInput.length === 0) return { correct: false, score: 0 };

  const inputWords = normInput.split(' ').filter(Boolean);
  const expectedWords = normExpected.split(' ').filter(Boolean);

  if (expectedWords.length === 0) return { correct: false, score: 0 };

  let matchCount = 0;
  const checkLen = Math.min(inputWords.length, expectedWords.length);
  for (let i = 0; i < checkLen; i++) {
    if (isWordSimilar(inputWords[i], expectedWords[i])) matchCount++;
  }

  const score = Math.round((matchCount / expectedWords.length) * 100);
  return { correct: score >= 60, score };
}

// ─── Classe principal do jogo ─────────────────────────────────────────────────

class ContinuaALetra {
  private readonly STORAGE_KEY = 'continua-a-letra-highscores';
  private readonly ROUNDS = 10;
  private readonly TIMER_OPTIONS = [15, 30, 45, 60];

  // Estado do jogo
  private queue: Song[] = [];
  private currentSongIndex = 0;
  private score = 0;
  private combo = 0;
  private maxCombo = 0;
  private correctCount = 0;
  private roundsDone = 0;
  private timerDuration = 30;
  private timeLeft = 30;
  private timerIntervalId: ReturnType<typeof setInterval> | null = null;
  private selectedGenres: Set<Genre> = new Set();
  private selectedDecades: Set<number> = new Set();
  private screen: Screen = 'intro';
  private highScores: HighScore[] = [];

  // Elementos do DOM
  private root!: HTMLElement;

  constructor() {
    this.loadHighScores();
    this.mount();
  }

  // ─── Persistência ────────────────────────────────────────────────────────

  private loadHighScores(): void {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      this.highScores = raw ? (JSON.parse(raw) as HighScore[]) : [];
    } catch {
      this.highScores = [];
    }
  }

  private saveHighScore(hs: HighScore): void {
    this.highScores.push(hs);
    this.highScores.sort((a, b) => b.score - a.score);
    this.highScores = this.highScores.slice(0, 10);
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.highScores));
    } catch { /* ignorar erro de storage */ }
  }

  // ─── Montagem do DOM ─────────────────────────────────────────────────────

  private mount(): void {
    this.root = document.getElementById('game-root') as HTMLElement;
    this.root.innerHTML = '';
    this.renderIntro();
  }

  // ─── TELA DE INTRO ───────────────────────────────────────────────────────

  private renderIntro(): void {
    this.screen = 'intro';
    this.root.innerHTML = '';

    const el = document.createElement('div');
    el.className = 'screen intro-screen';
    el.innerHTML = `
      <div class="intro-header">
        <div class="intro-logo">🎵</div>
        <h1 class="intro-title">Continua a Letra</h1>
        <p class="intro-subtitle">Complete a continuação das músicas!</p>
      </div>

      <div class="filters-section">
        <div class="filter-group">
          <h3 class="filter-title">Gêneros</h3>
          <div class="filter-chips" id="genre-chips"></div>
        </div>
        <div class="filter-group">
          <h3 class="filter-title">Décadas</h3>
          <div class="filter-chips" id="decade-chips"></div>
        </div>
        <div class="filter-group">
          <h3 class="filter-title">Tempo por rodada</h3>
          <div class="filter-chips" id="timer-chips"></div>
        </div>
      </div>

      <div class="available-songs" id="available-count">
        Carregando músicas...
      </div>

      <button class="btn-primary btn-play" id="btn-play" disabled>
        ▶ Jogar
      </button>

      <div class="highscores-section">
        <h3 class="hs-title">🏆 Melhores pontuações</h3>
        <ol class="hs-list" id="hs-list"></ol>
      </div>
    `;

    this.root.appendChild(el);

    this.renderGenreChips();
    this.renderDecadeChips();
    this.renderTimerChips();
    this.renderHighScores();
    this.updateAvailableCount();

    document.getElementById('btn-play')!.addEventListener('click', () => this.startGame());
  }

  private renderGenreChips(): void {
    const container = document.getElementById('genre-chips')!;
    const genres: Genre[] = [
      'sertanejo', 'pagode', 'mpb', 'bossa-nova',
      'rock', 'pop', 'forro', 'axe', 'internacional',
    ];

    genres.forEach(genre => {
      const chip = document.createElement('button');
      chip.className = 'filter-chip';
      chip.dataset['genre'] = genre;
      chip.style.setProperty('--chip-color', GENRE_COLORS[genre]);
      chip.textContent = GENRE_LABELS[genre];
      chip.addEventListener('click', () => {
        if (this.selectedGenres.has(genre)) {
          this.selectedGenres.delete(genre);
          chip.classList.remove('active');
        } else {
          this.selectedGenres.add(genre);
          chip.classList.add('active');
        }
        this.updateAvailableCount();
      });
      container.appendChild(chip);
    });
  }

  private renderDecadeChips(): void {
    const container = document.getElementById('decade-chips')!;
    const decades = [1940, 1950, 1960, 1970, 1980, 1990, 2000, 2010, 2020];

    decades.forEach(decade => {
      const chip = document.createElement('button');
      chip.className = 'filter-chip';
      chip.dataset['decade'] = String(decade);
      chip.textContent = `${decade}s`;
      chip.addEventListener('click', () => {
        if (this.selectedDecades.has(decade)) {
          this.selectedDecades.delete(decade);
          chip.classList.remove('active');
        } else {
          this.selectedDecades.add(decade);
          chip.classList.add('active');
        }
        this.updateAvailableCount();
      });
      container.appendChild(chip);
    });
  }

  private renderTimerChips(): void {
    const container = document.getElementById('timer-chips')!;

    this.TIMER_OPTIONS.forEach(secs => {
      const chip = document.createElement('button');
      chip.className = 'filter-chip timer-chip' + (secs === 30 ? ' active' : '');
      chip.dataset['timer'] = String(secs);
      chip.textContent = `${secs}s`;
      chip.addEventListener('click', () => {
        container.querySelectorAll('.timer-chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        this.timerDuration = secs;
      });
      container.appendChild(chip);
    });
  }

  private renderHighScores(): void {
    const list = document.getElementById('hs-list')!;
    if (this.highScores.length === 0) {
      list.innerHTML = '<li class="hs-empty">Nenhuma pontuação ainda. Jogue e marque seu nome!</li>';
      return;
    }
    list.innerHTML = this.highScores
      .slice(0, 5)
      .map(
        (hs, i) =>
          `<li class="hs-item">
            <span class="hs-rank">${i + 1}°</span>
            <span class="hs-score">${hs.score.toLocaleString('pt-BR')}</span>
            <span class="hs-detail">${hs.correct}/${hs.total} corretas · combo ${hs.combo}x</span>
            <span class="hs-date">${hs.date}</span>
          </li>`
      )
      .join('');
  }

  private getFilteredSongs(): Song[] {
    return SONGS.filter(s => {
      const genreOk = this.selectedGenres.size === 0 || this.selectedGenres.has(s.genre);
      const decadeOk = this.selectedDecades.size === 0 || this.selectedDecades.has(getDecade(s.year));
      return genreOk && decadeOk;
    });
  }

  private updateAvailableCount(): void {
    const filtered = this.getFilteredSongs();
    const el = document.getElementById('available-count');
    const btn = document.getElementById('btn-play') as HTMLButtonElement;
    if (el) {
      el.textContent =
        filtered.length === 0
          ? '⚠️ Nenhuma música com esses filtros'
          : `${filtered.length} música${filtered.length === 1 ? '' : 's'} disponível${filtered.length === 1 ? '' : 'is'}`;
      el.className = 'available-songs' + (filtered.length === 0 ? ' zero' : '');
    }
    if (btn) btn.disabled = filtered.length < 3;
  }

  // ─── INÍCIO DO JOGO ──────────────────────────────────────────────────────

  private startGame(): void {
    const filtered = this.getFilteredSongs();
    if (filtered.length < 3) return;

    // Embaralha e pega ROUNDS músicas (ou menos se não houver)
    const shuffled = [...filtered].sort(() => Math.random() - 0.5);
    this.queue = shuffled.slice(0, this.ROUNDS);

    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.correctCount = 0;
    this.roundsDone = 0;
    this.currentSongIndex = 0;
    this.timeLeft = this.timerDuration;

    this.renderGameScreen();
    this.loadRound();
  }

  // ─── TELA DE JOGO ────────────────────────────────────────────────────────

  private renderGameScreen(): void {
    this.screen = 'playing';
    this.root.innerHTML = '';

    const el = document.createElement('div');
    el.className = 'screen game-screen';
    el.innerHTML = `
      <div class="game-hud">
        <div class="hud-left">
          <span class="hud-score" id="hud-score">0</span>
          <span class="hud-combo hidden" id="hud-combo">🔥 1x</span>
        </div>
        <div class="hud-center">
          <span class="hud-round" id="hud-round">1/${this.queue.length}</span>
        </div>
        <div class="hud-right">
          <span class="hud-lives" id="hud-lives">❤️❤️❤️</span>
        </div>
      </div>

      <div class="timer-bar-wrap">
        <div class="timer-bar" id="timer-bar"></div>
      </div>

      <div class="song-card" id="song-card">
        <div class="song-tags" id="song-tags"></div>
        <div class="song-info" id="song-info">
          <span class="song-artist" id="song-artist"></span>
          <span class="song-title" id="song-title"></span>
        </div>
        <div class="lyric-prompt-wrap">
          <p class="lyric-prompt" id="lyric-prompt"></p>
          <span class="lyric-cursor">▮</span>
        </div>
      </div>

      <div class="answer-area">
        <div class="input-wrap">
          <input
            id="answer-input"
            class="answer-input"
            type="text"
            placeholder="Continue a letra aqui..."
            autocomplete="off"
            autocorrect="off"
            autocapitalize="none"
            spellcheck="false"
          />
          <button class="btn-submit" id="btn-submit" aria-label="Confirmar">→</button>
        </div>
        <button class="btn-skip" id="btn-skip">Pular (−1 ❤️)</button>
      </div>

      <div class="feedback-overlay hidden" id="feedback-overlay">
        <div class="feedback-card" id="feedback-card">
          <div class="feedback-icon" id="feedback-icon">✓</div>
          <div class="feedback-msg" id="feedback-msg">Correto!</div>
          <div class="feedback-answer" id="feedback-answer"></div>
          <div class="feedback-song" id="feedback-song"></div>
          <div class="feedback-points" id="feedback-points"></div>
        </div>
      </div>
    `;

    this.root.appendChild(el);

    document.getElementById('btn-submit')!.addEventListener('click', () => this.submitAnswer());
    document.getElementById('btn-skip')!.addEventListener('click', () => this.skipRound());

    const input = document.getElementById('answer-input') as HTMLInputElement;
    input.addEventListener('keydown', (e: KeyboardEvent) => {
      if (e.key === 'Enter') this.submitAnswer();
    });
  }

  private loadRound(): void {
    if (this.currentSongIndex >= this.queue.length) {
      this.endGame();
      return;
    }

    const song = this.queue[this.currentSongIndex];
    const round = this.currentSongIndex + 1;
    const total = this.queue.length;

    // HUD
    this.updateHUD();
    (document.getElementById('hud-round') as HTMLElement).textContent = `${round}/${total}`;

    // Tags
    const tagsEl = document.getElementById('song-tags')!;
    tagsEl.innerHTML = `
      <span class="tag tag-genre" style="background:${GENRE_COLORS[song.genre]}">${GENRE_LABELS[song.genre]}</span>
      <span class="tag tag-decade">${getDecade(song.year)}s</span>
    `;

    // Info
    (document.getElementById('song-artist') as HTMLElement).textContent = song.artist;
    (document.getElementById('song-title') as HTMLElement).textContent = `"${song.title}" (${song.year})`;

    // Prompt
    (document.getElementById('lyric-prompt') as HTMLElement).textContent = `"${song.prompt}..."`;

    // Input
    const input = document.getElementById('answer-input') as HTMLInputElement;
    input.value = '';
    input.disabled = false;

    // Foca input com delay (necessário em mobile)
    setTimeout(() => input.focus(), 100);

    // Timer
    this.startTimer();
  }

  // ─── TIMER ───────────────────────────────────────────────────────────────

  private startTimer(): void {
    this.stopTimer();
    this.timeLeft = this.timerDuration;
    this.updateTimerBar();
    this.timerIntervalId = setInterval(() => {
      this.timeLeft--;
      this.updateTimerBar();
      if (this.timeLeft <= 0) {
        this.stopTimer();
        this.onTimeout();
      }
    }, 1000);
  }

  private stopTimer(): void {
    if (this.timerIntervalId !== null) {
      clearInterval(this.timerIntervalId);
      this.timerIntervalId = null;
    }
  }

  private updateTimerBar(): void {
    const bar = document.getElementById('timer-bar');
    if (!bar) return;
    const pct = (this.timeLeft / this.timerDuration) * 100;
    bar.style.width = `${pct}%`;
    // Cor muda conforme urgência
    if (pct > 50) bar.style.background = 'var(--color-timer-ok)';
    else if (pct > 25) bar.style.background = 'var(--color-timer-warn)';
    else bar.style.background = 'var(--color-timer-danger)';
  }

  private onTimeout(): void {
    this.combo = 0;
    this.showFeedback(false, null, 0);
  }

  // ─── RESPOSTAS ───────────────────────────────────────────────────────────

  private submitAnswer(): void {
    const input = document.getElementById('answer-input') as HTMLInputElement;
    const userAnswer = input.value.trim();
    if (!userAnswer) return;

    this.stopTimer();

    const song = this.queue[this.currentSongIndex];
    const { correct, score: matchScore } = checkAnswer(userAnswer, song.answer);

    if (correct) {
      this.combo++;
      if (this.combo > this.maxCombo) this.maxCombo = this.combo;
      this.correctCount++;
      const points = 100 + this.timeLeft * 3 + (this.combo - 1) * 50;
      this.score += points;
      this.showFeedback(true, song, points);
    } else {
      this.combo = 0;
      this.showFeedback(false, song, 0);
      // Feedback sobre quão próximo estava
      if (matchScore >= 40) {
        const feedMsg = document.getElementById('feedback-msg');
        if (feedMsg) feedMsg.textContent = `Quase lá! (${matchScore}% correto)`;
      }
    }
  }

  private skipRound(): void {
    this.stopTimer();
    this.combo = 0;
    const song = this.queue[this.currentSongIndex];
    this.showFeedback(false, song, 0, true);
  }

  // ─── FEEDBACK ────────────────────────────────────────────────────────────

  private showFeedback(correct: boolean, song: Song | null, points: number, skipped = false): void {
    const overlay = document.getElementById('feedback-overlay')!;
    const icon = document.getElementById('feedback-icon')!;
    const msg = document.getElementById('feedback-msg')!;
    const answerEl = document.getElementById('feedback-answer')!;
    const songEl = document.getElementById('feedback-song')!;
    const pointsEl = document.getElementById('feedback-points')!;

    // Desativa input
    const input = document.getElementById('answer-input') as HTMLInputElement;
    input.disabled = true;

    if (correct) {
      icon.textContent = '✓';
      icon.className = 'feedback-icon correct';
      msg.textContent = this.combo > 1 ? `🔥 COMBO ${this.combo}x!` : 'Correto!';
      pointsEl.textContent = `+${points.toLocaleString('pt-BR')} pontos`;
      pointsEl.className = 'feedback-points correct';
    } else if (skipped) {
      icon.textContent = '⏭';
      icon.className = 'feedback-icon skipped';
      msg.textContent = 'Pulou!';
      pointsEl.textContent = '';
    } else {
      icon.textContent = '✗';
      icon.className = 'feedback-icon wrong';
      msg.textContent = 'Errou!';
      pointsEl.textContent = '0 pontos';
      pointsEl.className = 'feedback-points wrong';
    }

    if (song) {
      answerEl.innerHTML = `A resposta era: <strong>"${song.answer}"</strong>`;
      songEl.textContent = `${song.artist} — "${song.title}" (${song.year})`;
    } else {
      answerEl.textContent = 'Tempo esgotado!';
      if (this.queue[this.currentSongIndex]) {
        const s = this.queue[this.currentSongIndex];
        songEl.textContent = `A resposta era: "${s.answer}"`;
      }
    }

    overlay.classList.remove('hidden');
    overlay.classList.add('show');

    this.roundsDone++;
    this.updateHUD();

    // Avança após delay
    setTimeout(() => {
      overlay.classList.remove('show');
      overlay.classList.add('hidden');
      this.currentSongIndex++;
      if (this.currentSongIndex < this.queue.length) {
        this.loadRound();
      } else {
        this.endGame();
      }
    }, 2500);
  }

  // ─── HUD ─────────────────────────────────────────────────────────────────

  private updateHUD(): void {
    const scoreEl = document.getElementById('hud-score');
    const comboEl = document.getElementById('hud-combo');

    if (scoreEl) scoreEl.textContent = this.score.toLocaleString('pt-BR');

    if (comboEl) {
      if (this.combo > 1) {
        comboEl.textContent = `🔥 ${this.combo}x`;
        comboEl.classList.remove('hidden');
      } else {
        comboEl.classList.add('hidden');
      }
    }
  }

  // ─── FIM DE JOGO ─────────────────────────────────────────────────────────

  private endGame(): void {
    this.stopTimer();
    this.screen = 'gameover';

    const hs: HighScore = {
      score: this.score,
      correct: this.correctCount,
      total: this.queue.length,
      combo: this.maxCombo,
      date: new Date().toLocaleDateString('pt-BR'),
    };
    this.saveHighScore(hs);

    this.root.innerHTML = '';

    const el = document.createElement('div');
    el.className = 'screen gameover-screen';

    const pct = Math.round((this.correctCount / this.queue.length) * 100);
    let emoji = '😐';
    if (pct >= 90) emoji = '🏆';
    else if (pct >= 70) emoji = '🎉';
    else if (pct >= 50) emoji = '😊';
    else if (pct < 30) emoji = '😬';

    el.innerHTML = `
      <div class="gameover-header">
        <div class="gameover-emoji">${emoji}</div>
        <h2 class="gameover-title">Fim de Jogo!</h2>
        <div class="gameover-score">${this.score.toLocaleString('pt-BR')}</div>
        <div class="gameover-subtitle">pontos</div>
      </div>

      <div class="gameover-stats">
        <div class="stat-card">
          <div class="stat-value">${this.correctCount}/${this.queue.length}</div>
          <div class="stat-label">Corretas</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">${pct}%</div>
          <div class="stat-label">Acertos</div>
        </div>
        <div class="stat-card">
          <div class="stat-value">${this.maxCombo}x</div>
          <div class="stat-label">Melhor combo</div>
        </div>
      </div>

      <div class="gameover-actions">
        <button class="btn-primary" id="btn-play-again">▶ Jogar Novamente</button>
        <button class="btn-secondary" id="btn-back-intro">⚙ Filtros</button>
      </div>

      <div class="ranking-section">
        <h3 class="ranking-title">🏆 Top 10 Ranking</h3>
        <ol class="ranking-list" id="ranking-list"></ol>
      </div>
    `;

    this.root.appendChild(el);

    document.getElementById('btn-play-again')!.addEventListener('click', () => this.startGame());
    document.getElementById('btn-back-intro')!.addEventListener('click', () => this.renderIntro());

    // Renderiza ranking
    const list = document.getElementById('ranking-list')!;
    list.innerHTML = this.highScores
      .map(
        (h, i) =>
          `<li class="rank-item ${h === hs ? 'rank-current' : ''}">
            <span class="rank-pos">${i + 1}°</span>
            <span class="rank-score">${h.score.toLocaleString('pt-BR')}</span>
            <span class="rank-detail">${h.correct}/${h.total} · ${h.combo}x combo</span>
            <span class="rank-date">${h.date}</span>
          </li>`
      )
      .join('');
  }
}

// ─── Bootstrap ────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  new ContinuaALetra();
});
