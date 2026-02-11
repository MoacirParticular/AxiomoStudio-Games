import { Container, Graphics } from 'pixi.js';

export interface PanelConfig {
  width: number;
  height: number;
  bgColor?: number;
  bgAlpha?: number;
  borderColor?: number;
  borderWidth?: number;
  radius?: number;
}

export class Panel extends Container {
  private bg: Graphics;

  constructor(config: PanelConfig) {
    super();

    const {
      width, height,
      bgColor = 0x1a1a2e,
      bgAlpha = 0.9,
      borderColor = 0x3a3a5e,
      borderWidth = 2,
      radius = 12,
    } = config;

    this.bg = new Graphics();
    this.bg.roundRect(0, 0, width, height, radius);
    this.bg.fill({ color: bgColor, alpha: bgAlpha });
    if (borderWidth > 0) {
      this.bg.stroke({ color: borderColor, width: borderWidth });
    }
    this.addChild(this.bg);
  }
}
