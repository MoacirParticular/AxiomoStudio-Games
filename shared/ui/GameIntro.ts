// ─── GameIntro ────────────────────────────────────────────────────────────────
// Tela inicial reutilizável: título, instruções, botão "Jogar".
// Uso:
//   const intro = new GameIntro({ width, height, title, instructions, onPlay });
//   uiLayer.addChild(intro);
// ──────────────────────────────────────────────────────────────────────────────

import { Container, Graphics, Text, TextStyle } from 'pixi.js';

export interface GameIntroConfig {
  width: number;
  height: number;
  /** Título do jogo exibido em destaque */
  title: string;
  /** Linhas de instrução (cada item = uma linha) */
  instructions: string[];
  /** Chamado quando o jogador clica em "Jogar" */
  onPlay: () => void;
  /** Rótulo do botão (padrão: "Jogar") */
  playBtnLabel?: string;
}

export class GameIntro extends Container {
  constructor(config: GameIntroConfig) {
    super();
    this.zIndex = 1000;
    this.eventMode = 'static'; // captura eventos para bloquear cliques no mundo
    this._build(config);
  }

  private _build(cfg: GameIntroConfig) {
    const { width, height, title, instructions, onPlay, playBtnLabel = 'Jogar' } = cfg;
    const cx = width / 2;

    // ── Fundo escuro ──────────────────────────────────────────────────────────
    const bg = new Graphics();
    bg.rect(0, 0, width, height).fill({ color: 0x000000, alpha: 0.88 });
    this.addChild(bg);

    // ── Faixa decorativa superior ─────────────────────────────────────────────
    const stripe = new Graphics();
    stripe.rect(0, 0, width, 5).fill({ color: 0xffd700, alpha: 0.9 });
    this.addChild(stripe);

    // ── Título ────────────────────────────────────────────────────────────────
    const titleSize = Math.max(28, Math.min(44, width / 14));
    const titleText = new Text({
      text: title,
      style: new TextStyle({
        fontSize: titleSize,
        fill: '#ffd700',
        fontWeight: 'bold',
        fontFamily: 'Arial, sans-serif',
        dropShadow: { color: '#000000', blur: 6, distance: 2 } as any,
        align: 'center',
      }),
    });
    titleText.anchor.set(0.5, 0);
    titleText.x = cx;
    titleText.y = Math.max(24, height * 0.12);
    this.addChild(titleText);

    // ── Painel de instruções ──────────────────────────────────────────────────
    const panelW = Math.min(520, width - 40);
    const instrFontSize = Math.max(12, Math.min(15, width / 46));
    const lineH = instrFontSize + 8;
    const panelH = instructions.length * lineH + 28;
    const panelX = cx - panelW / 2;
    const panelY = titleText.y + titleSize + 20;

    const panel = new Graphics();
    panel.roundRect(panelX, panelY, panelW, panelH, 12)
      .fill({ color: 0x0d1b2a, alpha: 0.92 })
      .stroke({ color: 0x3a7bd5, width: 2 });
    this.addChild(panel);

    const instrStyle = new TextStyle({
      fontSize: instrFontSize,
      fill: '#ddeeff',
      fontFamily: 'Arial, sans-serif',
      align: 'left',
      lineHeight: lineH,
      wordWrap: true,
      wordWrapWidth: panelW - 24,
    });

    const instrText = new Text({ text: instructions.join('\n'), style: instrStyle });
    instrText.x = panelX + 12;
    instrText.y = panelY + 12;
    this.addChild(instrText);

    // ── Botão "Jogar" ─────────────────────────────────────────────────────────
    const btnW = Math.min(180, width * 0.4);
    const btnH = 52;
    const btnX = cx - btnW / 2;
    const btnY = panelY + panelH + 24;

    const COLOR_NORMAL = 0x2d8a4e;
    const COLOR_HOVER  = 0x3aad62;

    const drawBtn = (color: number) => {
      btnBg.clear();
      btnBg.roundRect(btnX, btnY, btnW, btnH, 12)
        .fill({ color })
        .stroke({ color: 0x88ffaa, width: 2 });
    };

    const btnBg = new Graphics();
    drawBtn(COLOR_NORMAL);
    btnBg.eventMode = 'static';
    btnBg.cursor = 'pointer';
    btnBg.on('pointerover', () => drawBtn(COLOR_HOVER));
    btnBg.on('pointerout',  () => drawBtn(COLOR_NORMAL));
    btnBg.on('pointerdown', () => {
      onPlay();
      this.destroy({ children: true });
    });
    this.addChild(btnBg);

    const btnText = new Text({
      text: playBtnLabel,
      style: new TextStyle({
        fontSize: Math.max(18, Math.min(24, width / 26)),
        fill: '#ffffff',
        fontWeight: 'bold',
        fontFamily: 'Arial, sans-serif',
      }),
    });
    btnText.anchor.set(0.5);
    btnText.x = cx;
    btnText.y = btnY + btnH / 2;
    btnText.eventMode = 'none';
    this.addChild(btnText);

    // ── Faixa decorativa inferior ─────────────────────────────────────────────
    const stripeB = new Graphics();
    stripeB.rect(0, height - 5, width, 5).fill({ color: 0xffd700, alpha: 0.9 });
    this.addChild(stripeB);
  }
}
