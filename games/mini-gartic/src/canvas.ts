// ─── Mini Gartic — Canvas Sincronizado ───────────────────────────────────────
// Modo DRAWER: usuário pode desenhar, eventos emitidos via onStrokeComplete
// Modo VIEWER: somente leitura, strokes carregados de fora
// ─────────────────────────────────────────────────────────────────────────────

import type { Stroke } from './room';

type CanvasMode = 'drawer' | 'viewer';

interface Point { x: number; y: number }

const COLORS = [
  '#000000', '#ffffff', '#ef4444', '#f97316', '#eab308',
  '#22c55e', '#3b82f6', '#8b5cf6', '#ec4899', '#06b6d4',
  '#a16207', '#6b7280',
];
const SIZES = [3, 7, 14, 24];
const BG = '#ffffff';

export class MultiplayerCanvas {
  readonly el: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  private mode: CanvasMode = 'viewer';
  private isDrawing = false;
  private currentStroke: Array<[number, number]> = [];
  private allStrokes: Stroke[] = [];
  private knownVersion = 0;

  private color = '#000000';
  private size = SIZES[1];
  private eraser = false;

  private onStrokeCompleteCb: ((strokes: Stroke[]) => void) | null = null;
  private onToolChangeCb: (() => void) | null = null;

  private lastX = 0;
  private lastY = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.el = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context not available');
    this.ctx = ctx;
    this._resize();
    this._setupEvents();
    this._fill();
  }

  // ─── API pública ─────────────────────────────────────────────────────────

  setMode(mode: CanvasMode): void {
    this.mode = mode;
    this.el.style.cursor = mode === 'drawer' ? 'crosshair' : 'default';
    this.el.style.pointerEvents = mode === 'drawer' ? 'auto' : 'none';
  }

  onStrokeComplete(cb: (strokes: Stroke[]) => void): void {
    this.onStrokeCompleteCb = cb;
  }

  onToolChange(cb: () => void): void {
    this.onToolChangeCb = cb;
  }

  setColor(c: string): void {
    this.color = c;
    this.eraser = false;
    this.onToolChangeCb?.();
  }

  setSize(s: number): void {
    this.size = s;
    this.onToolChangeCb?.();
  }

  toggleEraser(on: boolean): void {
    this.eraser = on;
    this.onToolChangeCb?.();
  }

  getColor(): string { return this.color; }
  getSize(): number { return this.size; }
  isEraser(): boolean { return this.eraser; }
  getColors(): string[] { return COLORS; }
  getSizes(): number[] { return SIZES; }

  clearLocal(): void {
    this.allStrokes = [];
    this._fill();
  }

  /** Aplicar strokes remotos — só desenha os novos (do lastIdx em diante) */
  applyRemoteStrokes(strokes: Stroke[], version: number): void {
    if (version !== this.knownVersion) {
      // Nova versão (novo round ou clear): limpa e redesenha tudo
      this.knownVersion = version;
      this.allStrokes = [];
      this._fill();
    }
    const start = this.allStrokes.length;
    if (strokes.length <= start) return;
    const newStrokes = strokes.slice(start);
    this.allStrokes = strokes;
    for (const s of newStrokes) {
      this._drawStroke(s);
    }
  }

  getStrokes(): Stroke[] { return this.allStrokes; }
  getVersion(): number { return this.knownVersion; }

  // ─── Desenho interno ─────────────────────────────────────────────────────

  private _fill(): void {
    const { width, height } = this.el;
    this.ctx.fillStyle = BG;
    this.ctx.fillRect(0, 0, width, height);
  }

  private _drawStroke(stroke: Stroke): void {
    const { pts, c, s, e } = stroke;
    if (pts.length === 0) return;
    const ctx = this.ctx;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = s;
    ctx.strokeStyle = e ? BG : c;
    ctx.fillStyle = e ? BG : c;

    if (pts.length === 1) {
      ctx.beginPath();
      ctx.arc(pts[0][0], pts[0][1], s / 2, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.stroke();
  }

  private _getPos(e: MouseEvent | Touch): Point {
    const rect = this.el.getBoundingClientRect();
    const scaleX = this.el.width / rect.width;
    const scaleY = this.el.height / rect.height;
    const cx = 'clientX' in e ? e.clientX : (e as Touch).clientX;
    const cy = 'clientY' in e ? e.clientY : (e as Touch).clientY;
    return { x: (cx - rect.left) * scaleX, y: (cy - rect.top) * scaleY };
  }

  private _startDraw(p: Point): void {
    if (this.mode !== 'drawer') return;
    this.isDrawing = true;
    this.currentStroke = [[p.x, p.y]];
    this.lastX = p.x;
    this.lastY = p.y;
    // Ponto único imediato
    const ctx = this.ctx;
    ctx.fillStyle = this.eraser ? BG : this.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, this.size / 2, 0, Math.PI * 2);
    ctx.fill();
  }

  private _moveDraw(p: Point): void {
    if (!this.isDrawing || this.mode !== 'drawer') return;
    this.currentStroke.push([p.x, p.y]);
    const ctx = this.ctx;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = this.size;
    ctx.strokeStyle = this.eraser ? BG : this.color;
    ctx.beginPath();
    ctx.moveTo(this.lastX, this.lastY);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    this.lastX = p.x;
    this.lastY = p.y;
  }

  private _endDraw(): void {
    if (!this.isDrawing) return;
    this.isDrawing = false;
    if (this.currentStroke.length > 0) {
      const stroke: Stroke = {
        pts: this.currentStroke as Array<[number, number]>,
        c: this.color,
        s: this.size,
        ...(this.eraser ? { e: true } : {}),
      };
      this.allStrokes.push(stroke);
      this.onStrokeCompleteCb?.(this.allStrokes);
    }
    this.currentStroke = [];
  }

  private _resize(): void {
    // Mantém resolução interna fixa (800x550) e CSS escala via aspect-ratio
    this.el.width = 800;
    this.el.height = 550;
  }

  private _setupEvents(): void {
    const c = this.el;
    c.addEventListener('mousedown', (e) => { e.preventDefault(); this._startDraw(this._getPos(e)); });
    c.addEventListener('mousemove', (e) => { e.preventDefault(); this._moveDraw(this._getPos(e)); });
    c.addEventListener('mouseup', () => this._endDraw());
    c.addEventListener('mouseleave', () => this._endDraw());
    c.addEventListener('touchstart', (e) => { e.preventDefault(); this._startDraw(this._getPos(e.touches[0])); }, { passive: false });
    c.addEventListener('touchmove', (e) => { e.preventDefault(); this._moveDraw(this._getPos(e.touches[0])); }, { passive: false });
    c.addEventListener('touchend', () => this._endDraw());
    c.addEventListener('touchcancel', () => this._endDraw());
  }
}
