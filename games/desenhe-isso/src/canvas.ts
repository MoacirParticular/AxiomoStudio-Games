// ─── DrawingCanvas ───────────────────────────────────────────────────────────
// Canvas de desenho responsivo com suporte a touch e mouse.
// Ferramentas: caneta (3 tamanhos), borracha, cores, limpar, undo/redo.
// ─────────────────────────────────────────────────────────────────────────────

export interface CanvasOptions {
  width?: number;   // resolução interna (padrão 800)
  height?: number;  // resolução interna (padrão 600)
  bgColor?: string; // cor de fundo (padrão '#ffffff')
}

export class DrawingCanvas {
  readonly canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  private isDrawing = false;
  private lastX = 0;
  private lastY = 0;

  private color = '#000000';
  private lineWidth = 4;
  private eraser = false;

  private undoStack: ImageData[] = [];
  private redoStack: ImageData[] = [];
  private readonly MAX_UNDO = 30;

  private readonly bgColor: string;

  constructor(canvas: HTMLCanvasElement, opts: CanvasOptions = {}) {
    this.canvas = canvas;
    this.bgColor = opts.bgColor ?? '#ffffff';

    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    this.ctx = ctx;

    const w = opts.width ?? 800;
    const h = opts.height ?? 600;
    canvas.width = w;
    canvas.height = h;

    this.ctx.fillStyle = this.bgColor;
    this.ctx.fillRect(0, 0, w, h);
    this.ctx.lineCap = 'round';
    this.ctx.lineJoin = 'round';

    this._setupEvents();
    this._saveState(); // estado inicial no undo stack
  }

  // ─── Configuração de ferramentas ─────────────────────────────────────────

  setColor(color: string): void {
    this.color = color;
    this.eraser = false;
  }

  setLineWidth(size: number): void {
    this.lineWidth = size;
  }

  setEraser(on: boolean): void {
    this.eraser = on;
  }

  clear(): void {
    this._saveState();
    this.ctx.fillStyle = this.bgColor;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    this.redoStack = [];
  }

  // ─── Undo / Redo ─────────────────────────────────────────────────────────

  undo(): void {
    if (this.undoStack.length <= 1) return; // mantém o estado inicial
    const current = this.undoStack.pop()!;
    this.redoStack.push(current);
    const prev = this.undoStack[this.undoStack.length - 1];
    this.ctx.putImageData(prev, 0, 0);
  }

  redo(): void {
    if (this.redoStack.length === 0) return;
    const next = this.redoStack.pop()!;
    this.undoStack.push(next);
    this.ctx.putImageData(next, 0, 0);
  }

  canUndo(): boolean { return this.undoStack.length > 1; }
  canRedo(): boolean { return this.redoStack.length > 0; }

  // ─── Export ──────────────────────────────────────────────────────────────

  /** Retorna data URL (PNG). */
  toDataURL(): string {
    return this.canvas.toDataURL('image/png');
  }

  /** Retorna apenas o base64 sem o prefixo data:image/png;base64, */
  toBase64(): string {
    return this.toDataURL().replace(/^data:image\/png;base64,/, '');
  }

  /** Verifica se o canvas tem algum conteúdo desenhado (além do fundo branco). */
  hasContent(): boolean {
    const data = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height).data;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      if (r < 250 || g < 250 || b < 250) return true;
    }
    return false;
  }

  // ─── Estado interno ───────────────────────────────────────────────────────

  private _saveState(): void {
    const snapshot = this.ctx.getImageData(0, 0, this.canvas.width, this.canvas.height);
    this.undoStack.push(snapshot);
    if (this.undoStack.length > this.MAX_UNDO) {
      this.undoStack.shift();
    }
    this.redoStack = []; // redo limpa ao desenhar
  }

  // ─── Coordenadas (escala entre CSS px e resolução interna) ───────────────

  private _getPos(e: MouseEvent | Touch): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    const clientX = (e as MouseEvent).clientX ?? (e as Touch).clientX;
    const clientY = (e as MouseEvent).clientY ?? (e as Touch).clientY;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  // ─── Desenho ─────────────────────────────────────────────────────────────

  private _startDraw(x: number, y: number): void {
    this.isDrawing = true;
    this.lastX = x;
    this.lastY = y;

    // Ponto único (click sem mover)
    this._applyStyle();
    this.ctx.beginPath();
    this.ctx.arc(x, y, this.ctx.lineWidth / 2, 0, Math.PI * 2);
    this.ctx.fill();
  }

  private _draw(x: number, y: number): void {
    if (!this.isDrawing) return;
    this._applyStyle();
    this.ctx.beginPath();
    this.ctx.moveTo(this.lastX, this.lastY);
    this.ctx.lineTo(x, y);
    this.ctx.stroke();
    this.lastX = x;
    this.lastY = y;
  }

  private _endDraw(): void {
    if (!this.isDrawing) return;
    this.isDrawing = false;
    this._saveState();
  }

  private _applyStyle(): void {
    if (this.eraser) {
      this.ctx.globalCompositeOperation = 'source-over';
      this.ctx.strokeStyle = this.bgColor;
      this.ctx.fillStyle = this.bgColor;
      this.ctx.lineWidth = this.lineWidth * 3; // borracha maior
    } else {
      this.ctx.globalCompositeOperation = 'source-over';
      this.ctx.strokeStyle = this.color;
      this.ctx.fillStyle = this.color;
      this.ctx.lineWidth = this.lineWidth;
    }
  }

  // ─── Eventos ─────────────────────────────────────────────────────────────

  private _setupEvents(): void {
    const c = this.canvas;

    // Mouse
    c.addEventListener('mousedown', (e) => {
      e.preventDefault();
      const p = this._getPos(e);
      this._startDraw(p.x, p.y);
    });
    c.addEventListener('mousemove', (e) => {
      e.preventDefault();
      const p = this._getPos(e);
      this._draw(p.x, p.y);
    });
    c.addEventListener('mouseup', () => this._endDraw());
    c.addEventListener('mouseleave', () => this._endDraw());

    // Touch
    c.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const p = this._getPos(e.touches[0]);
      this._startDraw(p.x, p.y);
    }, { passive: false });
    c.addEventListener('touchmove', (e) => {
      e.preventDefault();
      const p = this._getPos(e.touches[0]);
      this._draw(p.x, p.y);
    }, { passive: false });
    c.addEventListener('touchend', () => this._endDraw());
    c.addEventListener('touchcancel', () => this._endDraw());
  }
}
