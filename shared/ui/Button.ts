import { Container, Graphics, Text, TextStyle, FederatedPointerEvent } from 'pixi.js';

export interface ButtonConfig {
  width: number;
  height: number;
  text: string;
  fontSize?: number;
  color?: number;
  hoverColor?: number;
  textColor?: string;
  radius?: number;
  onClick: () => void;
}

export class Button extends Container {
  private bg: Graphics;
  private textLabel: Text;
  private config: ButtonConfig;
  private _enabled = true;

  constructor(config: ButtonConfig) {
    super();
    this.config = config;
    this.eventMode = 'static';
    this.cursor = 'pointer';

    const {
      width, height, text,
      fontSize = 18,
      color = 0x2d8a4e,
      textColor = '#ffffff',
      radius = 8,
    } = config;

    // Background
    this.bg = new Graphics();
    this.drawBg(color);
    this.addChild(this.bg);

    // Label
    const style = new TextStyle({
      fontSize,
      fontFamily: 'Arial, sans-serif',
      fontWeight: 'bold',
      fill: textColor,
    });
    this.textLabel = new Text({ text, style });
    this.textLabel.anchor.set(0.5);
    this.textLabel.x = width / 2;
    this.textLabel.y = height / 2;
    this.addChild(this.textLabel);

    // Events
    this.on('pointerdown', this.onPress, this);
    this.on('pointerover', this.onHover, this);
    this.on('pointerout', this.onOut, this);
  }

  private drawBg(color: number) {
    const { width, height, radius = 8 } = this.config;
    this.bg.clear();
    this.bg.roundRect(0, 0, width, height, radius);
    this.bg.fill({ color });
  }

  private onPress(_e: FederatedPointerEvent) {
    if (!this._enabled) return;
    this.scale.set(0.95);
    setTimeout(() => this.scale.set(1), 100);
    this.config.onClick();
  }

  private onHover() {
    if (!this._enabled) return;
    this.drawBg(this.config.hoverColor ?? 0x3aad62);
  }

  private onOut() {
    this.drawBg(this.config.color ?? 0x2d8a4e);
  }

  set enabled(val: boolean) {
    this._enabled = val;
    this.alpha = val ? 1 : 0.5;
    this.cursor = val ? 'pointer' : 'default';
  }

  get enabled() {
    return this._enabled;
  }

  setText(text: string) {
    this.textLabel.text = text;
  }
}
