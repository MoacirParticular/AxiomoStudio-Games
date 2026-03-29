// ─── SoundManager ─────────────────────────────────────────────────────────────
// Síntese de sons via Web Audio API — sem arquivos externos.
// Uso: SoundManager.getInstance().hit()
// ──────────────────────────────────────────────────────────────────────────────

const STORAGE_KEY = 'axiom-games-muted';

export class SoundManager {
  private ctx: AudioContext | null = null;
  private muted: boolean;
  private static instance: SoundManager | null = null;

  private constructor() {
    const saved = localStorage.getItem(STORAGE_KEY);
    this.muted = saved === 'true';
  }

  static getInstance(): SoundManager {
    if (!SoundManager.instance) {
      SoundManager.instance = new SoundManager();
    }
    return SoundManager.instance;
  }

  private getCtx(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      try {
        this.ctx = new AudioContext();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'square',
    gain = 0.25,
    delayMs = 0,
  ) {
    const schedule = () => {
      const ctx = this.getCtx();
      if (!ctx) return;

      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gainNode.gain.setValueAtTime(gain, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + duration);
    };

    if (delayMs > 0) {
      setTimeout(schedule, delayMs);
    } else {
      schedule();
    }
  }

  /** Acerto em animal ou monstro */
  hit() {
    this.playTone(220, 0.08, 'square', 0.18);
  }

  /** Dano recebido pelo player ou cerca */
  hurt() {
    this.playTone(110, 0.18, 'sawtooth', 0.28);
  }

  /** Coleta de moeda / recurso */
  coin() {
    this.playTone(660, 0.07, 'sine', 0.22);
    this.playTone(880, 0.09, 'sine', 0.18, 80);
  }

  /** Alerta de nova onda */
  wave() {
    this.playTone(330, 0.12, 'square', 0.3);
    this.playTone(440, 0.12, 'square', 0.3, 140);
    this.playTone(330, 0.12, 'square', 0.3, 280);
  }

  /** Worker contratado */
  hired() {
    this.playTone(523, 0.12, 'sine', 0.28);
    this.playTone(659, 0.18, 'sine', 0.22, 130);
  }

  /** Derrota */
  gameOver() {
    const freqs = [440, 330, 220, 165];
    freqs.forEach((f, i) => this.playTone(f, 0.28, 'sawtooth', 0.32, i * 200));
  }

  /** Vitória */
  victory() {
    const freqs = [261, 329, 392, 523, 659];
    freqs.forEach((f, i) => this.playTone(f, 0.22, 'sine', 0.3, i * 130));
  }

  /**
   * Chama em resposta a um gesto do usuário para desbloquear o AudioContext
   * (obrigatório em mobile Chrome/Safari).
   */
  unlock() {
    this.getCtx();
  }

  /** Alterna mute. Retorna o novo estado (true = mutado). */
  toggle(): boolean {
    this.muted = !this.muted;
    localStorage.setItem(STORAGE_KEY, String(this.muted));
    return this.muted;
  }

  get isMuted(): boolean {
    return this.muted;
  }
}
