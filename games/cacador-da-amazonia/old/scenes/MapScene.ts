import { Application, Graphics, Text, TextStyle, Container } from 'pixi.js';
import { Scene } from '@shared/engine/SceneManager';
import { Button } from '@shared/ui/Button';
import { Panel } from '@shared/ui/Panel';
import { GameState } from '../GameState';
import { PHASES } from '../config/phases';
import { formatMoney } from '@shared/utils/NumberFormatter';

export class MapScene extends Scene {
  private gameState: GameState;
  private switchScene: (name: string) => void;

  constructor(app: Application, gameState: GameState, switchScene: (name: string) => void) {
    super(app);
    this.gameState = gameState;
    this.switchScene = switchScene;
  }

  onEnter() {
    const W = this.app.screen.width;
    const H = this.app.screen.height;

    // Background — mapa verde escuro
    const bg = new Graphics();
    bg.rect(0, 0, W, H);
    bg.fill({ color: 0x0a2a1a });
    this.addChild(bg);

    // Rio serpenteando
    const river = new Graphics();
    river.moveTo(0, H * 0.3);
    river.bezierCurveTo(W * 0.3, H * 0.2, W * 0.5, H * 0.5, W * 0.7, H * 0.35);
    river.bezierCurveTo(W * 0.85, H * 0.25, W * 0.9, H * 0.6, W, H * 0.5);
    river.stroke({ color: 0x1a6b8a, width: 20, alpha: 0.5 });
    this.addChild(river);

    // Titulo
    const titleStyle = new TextStyle({
      fontSize: 24,
      fontFamily: 'Arial, sans-serif',
      fontWeight: 'bold',
      fill: '#ffcc88',
      dropShadow: { color: '#000000', blur: 3, distance: 2 },
    });
    const title = new Text({ text: 'MAPA DA AMAZONIA', style: titleStyle });
    title.anchor.set(0.5, 0);
    title.x = W / 2;
    title.y = 15;
    this.addChild(title);

    // Money
    const moneyText = new Text({
      text: formatMoney(this.gameState.money),
      style: new TextStyle({ fontSize: 18, fontFamily: 'Arial', fontWeight: 'bold', fill: '#44dd66' }),
    });
    moneyText.x = W - 15;
    moneyText.anchor.set(1, 0);
    moneyText.y = 18;
    this.addChild(moneyText);

    // Phase nodes
    this.buildPhaseNodes(W, H);

    // Botao voltar
    const backBtn = new Button({
      width: 120,
      height: 40,
      text: 'VOLTAR',
      fontSize: 14,
      color: 0x555555,
      hoverColor: 0x777777,
      radius: 8,
      onClick: () => this.switchScene('gameplay'),
    });
    backBtn.x = W / 2 - 60;
    backBtn.y = H - 55;
    this.addChild(backBtn);
  }

  private buildPhaseNodes(W: number, H: number) {
    const positions = this.calculatePositions(W, H);

    for (let i = 0; i < PHASES.length; i++) {
      const phase = PHASES[i];
      const pos = positions[i];
      const isUnlocked = this.gameState.phasesUnlocked.includes(i);
      const isCurrent = this.gameState.currentPhase === i;

      const node = new Container();
      node.x = pos.x;
      node.y = pos.y;

      // Linha conectando ao proximo
      if (i < PHASES.length - 1) {
        const nextPos = positions[i + 1];
        const line = new Graphics();
        line.moveTo(pos.x, pos.y);
        line.lineTo(nextPos.x, nextPos.y);
        line.stroke({
          color: isUnlocked ? 0x44aa66 : 0x333333,
          width: 2,
          alpha: 0.5,
        });
        this.addChild(line);
      }

      // Circulo do node
      const circle = new Graphics();
      const radius = isCurrent ? 22 : 18;
      circle.circle(0, 0, radius);
      if (isCurrent) {
        circle.fill({ color: 0xffaa00 });
        circle.stroke({ color: 0xffdd44, width: 3 });
      } else if (isUnlocked) {
        circle.fill({ color: 0x2d8a4e });
        circle.stroke({ color: 0x44cc66, width: 2 });
      } else {
        circle.fill({ color: 0x333333 });
        circle.stroke({ color: 0x555555, width: 1 });
      }
      node.addChild(circle);

      // Numero da fase
      const numStyle = new TextStyle({
        fontSize: 14,
        fontFamily: 'Arial, sans-serif',
        fontWeight: 'bold',
        fill: isUnlocked ? '#ffffff' : '#666666',
      });
      const numText = new Text({ text: `${i + 1}`, style: numStyle });
      numText.anchor.set(0.5);
      node.addChild(numText);

      // Nome da fase
      const nameStyle = new TextStyle({
        fontSize: 10,
        fontFamily: 'Arial, sans-serif',
        fill: isUnlocked ? '#ccddcc' : '#555555',
      });
      const nameText = new Text({ text: phase.name, style: nameStyle });
      nameText.anchor.set(0.5, 0);
      nameText.y = radius + 5;
      node.addChild(nameText);

      // Dificuldade
      if (isUnlocked) {
        const diffStyle = new TextStyle({
          fontSize: 9,
          fontFamily: 'Arial, sans-serif',
          fill: '#aaaaaa',
        });
        const diffText = new Text({ text: phase.difficulty, style: diffStyle });
        diffText.anchor.set(0.5, 0);
        diffText.y = radius + 18;
        node.addChild(diffText);
      }

      // Click para selecionar
      if (isUnlocked) {
        circle.eventMode = 'static';
        circle.cursor = 'pointer';
        circle.on('pointerdown', () => {
          this.gameState.currentPhase = i;
          this.switchScene('gameplay');
        });
      } else if (i === this.gameState.phasesUnlocked.length) {
        // Proxima fase — mostrar custo
        const costStyle = new TextStyle({
          fontSize: 10,
          fontFamily: 'Arial',
          fill: '#ff8844',
          fontWeight: 'bold',
        });
        const costText = new Text({
          text: formatMoney(phase.unlockCost),
          style: costStyle,
        });
        costText.anchor.set(0.5, 0);
        costText.y = radius + 18;
        node.addChild(costText);

        // Botao unlock se tem dinheiro
        if (this.gameState.money >= phase.unlockCost) {
          circle.eventMode = 'static';
          circle.cursor = 'pointer';
          circle.on('pointerdown', () => {
            if (this.gameState.unlockPhase(i)) {
              this.gameState.currentPhase = i;
              // Rebuild scene
              this.onExit();
              this.onEnter();
            }
          });
        }
      }

      this.addChild(node);
    }
  }

  private calculatePositions(W: number, H: number): { x: number; y: number }[] {
    // Posicoes em zigue-zague serpentino
    const positions: { x: number; y: number }[] = [];
    const startY = 80;
    const endY = H - 80;
    const stepY = (endY - startY) / 9;

    for (let i = 0; i < 10; i++) {
      const y = startY + stepY * i;
      const xOffset = (i % 2 === 0) ? W * 0.3 : W * 0.7;
      const jitter = (Math.sin(i * 1.5) * W * 0.1);
      positions.push({ x: xOffset + jitter, y });
    }

    return positions;
  }

  onExit() {
    this.removeChildren();
  }

  update(_dt: number) {
    // Mapa é estatico, sem updates
  }
}
