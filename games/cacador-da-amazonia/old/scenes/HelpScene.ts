import { Application, Graphics, Text, TextStyle, Container } from 'pixi.js';
import { Scene } from '@shared/engine/SceneManager';
import { Button } from '@shared/ui/Button';
import { GameState } from '../GameState';
import { PHASES, Animal } from '../config/phases';
import { WEAPONS } from '../config/weapons';
import { NPCS, MAIN_CHARACTER } from '../config/npcs';
import { drawPerson, drawAnimalShape } from '../utils/drawing';
import { formatMoney } from '@shared/utils/NumberFormatter';

type Tab = 'como_jogar' | 'animais' | 'armas' | 'personagens';

const SPEED_LABELS: Record<string, string> = {
  muito_rapido: 'Muito Rapido',
  rapido: 'Rapido',
  normal: 'Normal',
  lento: 'Lento',
};

export class HelpScene extends Scene {
  private gameState: GameState;
  private switchScene: (name: string) => void;
  private currentTab: Tab = 'como_jogar';
  private contentContainer!: Container;
  private scrollOffset = 0;
  private maxScroll = 0;
  private contentMask!: Graphics;
  private scrollAreaH = 0;

  constructor(app: Application, gameState: GameState, switchScene: (name: string) => void) {
    super(app);
    this.gameState = gameState;
    this.switchScene = switchScene;
  }

  onEnter() {
    this.scrollOffset = 0;
    const W = this.app.screen.width;
    const H = this.app.screen.height;

    // Background
    const bg = new Graphics();
    bg.rect(0, 0, W, H);
    bg.fill({ color: 0x1a1a2e });
    this.addChild(bg);

    // Title
    const title = new Text({
      text: 'AJUDA',
      style: new TextStyle({
        fontSize: 22, fontFamily: 'Arial, sans-serif', fontWeight: 'bold', fill: '#ffcc88',
      }),
    });
    title.x = 15; title.y = 12;
    this.addChild(title);

    // Tab buttons
    const tabs: { label: string; tab: Tab }[] = [
      { label: 'Como Jogar', tab: 'como_jogar' },
      { label: 'Animais', tab: 'animais' },
      { label: 'Armas', tab: 'armas' },
      { label: 'Personagens', tab: 'personagens' },
    ];
    const tabW = (W - 20) / 4;
    tabs.forEach((t, i) => {
      const isActive = this.currentTab === t.tab;
      const btn = new Button({
        width: tabW - 4, height: 32, text: t.label, fontSize: 11,
        color: isActive ? 0x4a3a2a : 0x2a2a3a,
        hoverColor: 0x5a4a3a, radius: 6,
        onClick: () => {
          this.currentTab = t.tab;
          this.scrollOffset = 0;
          this.rebuildAll();
        },
      });
      btn.x = 10 + i * tabW; btn.y = 48;
      this.addChild(btn);
    });

    // Scrollable content area
    const contentY = 90;
    const bottomNavH = 55;
    this.scrollAreaH = H - contentY - bottomNavH;

    this.contentMask = new Graphics();
    this.contentMask.rect(0, contentY, W, this.scrollAreaH);
    this.contentMask.fill({ color: 0xffffff });

    this.contentContainer = new Container();
    this.contentContainer.y = contentY;
    this.contentContainer.mask = this.contentMask;
    this.addChild(this.contentMask);
    this.addChild(this.contentContainer);

    // Touch/mouse scroll
    const scrollArea = new Graphics();
    scrollArea.rect(0, contentY, W, this.scrollAreaH);
    scrollArea.fill({ color: 0x000000, alpha: 0.001 });
    scrollArea.eventMode = 'static';
    this.addChild(scrollArea);

    let dragging = false;
    let lastY = 0;
    scrollArea.on('pointerdown', (e) => {
      dragging = true;
      lastY = e.global.y;
    });
    scrollArea.on('pointermove', (e) => {
      if (!dragging) return;
      const dy = e.global.y - lastY;
      lastY = e.global.y;
      this.scrollOffset = Math.max(-this.maxScroll, Math.min(0, this.scrollOffset + dy));
      this.contentContainer.y = 90 + this.scrollOffset;
    });
    scrollArea.on('pointerup', () => { dragging = false; });
    scrollArea.on('pointerupoutside', () => { dragging = false; });
    scrollArea.on('wheel', (e) => {
      this.scrollOffset = Math.max(-this.maxScroll, Math.min(0, this.scrollOffset - (e as WheelEvent).deltaY * 0.5));
      this.contentContainer.y = 90 + this.scrollOffset;
    });

    // Back button
    const backBtn = new Button({
      width: 120, height: 40, text: 'VOLTAR', fontSize: 14,
      color: 0x555555, hoverColor: 0x777777, radius: 8,
      onClick: () => this.switchScene('gameplay'),
    });
    backBtn.x = W / 2 - 60; backBtn.y = H - 50;
    this.addChild(backBtn);

    this.rebuildContent();
  }

  private rebuildAll() {
    this.removeChildren();
    this.onEnter();
  }

  private rebuildContent() {
    this.contentContainer.removeChildren();
    switch (this.currentTab) {
      case 'como_jogar': this.buildComoJogarTab(); break;
      case 'animais': this.buildAnimaisTab(); break;
      case 'armas': this.buildArmasTab(); break;
      case 'personagens': this.buildPersonagensTab(); break;
    }
  }

  // ─── TAB: COMO JOGAR ──────────────────────────

  private buildComoJogarTab() {
    const W = this.app.screen.width;
    const steps = [
      { icon: 'sword', text: 'Cace animais na floresta tocando neles' },
      { icon: 'meat', text: 'Colete a carne crua que cai no chao' },
      { icon: 'box', text: 'Deposite a carne no deposito do acampamento' },
      { icon: 'fire', text: 'A fogueira assa a carne automaticamente' },
      { icon: 'coin', text: 'Clientes compram na bancada e deixam moedas' },
      { icon: 'hand', text: 'Colete as moedas do chao' },
      { icon: 'up', text: 'Use dinheiro para upgrades e trabalhadores' },
      { icon: 'tree', text: 'Corte arvores para obter madeira' },
      { icon: 'lock', text: 'Use madeira para desbloquear novas zonas' },
      { icon: 'build', text: 'Construa edificios para expandir o acampamento' },
      { icon: 'people', text: 'Contrate trabalhadores para automatizar o ciclo' },
    ];

    let y = 10;
    steps.forEach((step, i) => {
      const row = new Container();
      row.y = y;
      row.x = 15;

      // Step number circle
      const numGfx = new Graphics();
      numGfx.circle(14, 14, 14);
      numGfx.fill({ color: 0x3a5a2a });
      row.addChild(numGfx);

      const numText = new Text({
        text: String(i + 1),
        style: new TextStyle({ fontSize: 14, fontFamily: 'Arial', fontWeight: 'bold', fill: '#ffffff' }),
      });
      numText.anchor.set(0.5);
      numText.x = 14; numText.y = 14;
      row.addChild(numText);

      // Icon
      const iconGfx = new Graphics();
      this.drawStepIcon(iconGfx, step.icon);
      iconGfx.x = 42; iconGfx.y = 14;
      row.addChild(iconGfx);

      // Text
      const label = new Text({
        text: step.text,
        style: new TextStyle({
          fontSize: 13, fontFamily: 'Arial', fill: '#ddddee',
          wordWrap: true, wordWrapWidth: W - 100,
        }),
      });
      label.x = 68; label.y = 4;
      row.addChild(label);

      this.contentContainer.addChild(row);
      y += 42;
    });

    this.maxScroll = Math.max(0, y - this.scrollAreaH);
  }

  private drawStepIcon(g: Graphics, icon: string) {
    switch (icon) {
      case 'sword':
        g.moveTo(-8, 8); g.lineTo(8, -8); g.stroke({ color: 0xcccccc, width: 3 });
        g.rect(6, -10, 4, 4); g.fill({ color: 0xaa8844 });
        break;
      case 'meat':
        g.ellipse(0, 0, 8, 6); g.fill({ color: 0xcc4444 });
        break;
      case 'box':
        g.rect(-8, -6, 16, 12); g.fill({ color: 0x8B6914 });
        g.moveTo(-8, -2); g.lineTo(8, -2); g.stroke({ color: 0x6a4a0a, width: 1 });
        break;
      case 'fire':
        g.moveTo(0, -8); g.lineTo(-5, 4); g.lineTo(5, 4); g.closePath(); g.fill({ color: 0xff6600 });
        g.moveTo(0, -4); g.lineTo(-3, 4); g.lineTo(3, 4); g.closePath(); g.fill({ color: 0xffcc00 });
        break;
      case 'coin':
        g.circle(0, 0, 7); g.fill({ color: 0xffcc00 });
        g.circle(0, 0, 4); g.fill({ color: 0xddaa00 });
        break;
      case 'hand':
        g.circle(0, -2, 5); g.fill({ color: 0xddaa77 });
        g.rect(-3, 2, 6, 6); g.fill({ color: 0xddaa77 });
        break;
      case 'up':
        g.moveTo(0, -8); g.lineTo(-6, 2); g.lineTo(6, 2); g.closePath(); g.fill({ color: 0x44dd66 });
        g.rect(-2, 2, 4, 6); g.fill({ color: 0x44dd66 });
        break;
      case 'tree':
        g.rect(-2, 2, 4, 8); g.fill({ color: 0x5a3a1a });
        g.circle(0, -4, 8); g.fill({ color: 0x2a8a3a });
        break;
      case 'lock':
        g.rect(-6, -2, 12, 10); g.fill({ color: 0xaa8844 });
        g.circle(0, -6, 5); g.stroke({ color: 0xaa8844, width: 2 });
        break;
      case 'build':
        g.rect(-7, -4, 14, 12); g.fill({ color: 0x6a5a4a });
        g.moveTo(-9, -4); g.lineTo(0, -10); g.lineTo(9, -4); g.closePath(); g.fill({ color: 0x884422 });
        break;
      case 'people':
        g.circle(-4, -4, 4); g.fill({ color: 0xddaa77 });
        g.rect(-7, 0, 6, 8); g.fill({ color: 0x4488cc });
        g.circle(4, -4, 4); g.fill({ color: 0xddaa77 });
        g.rect(1, 0, 6, 8); g.fill({ color: 0x44cc88 });
        break;
    }
  }

  // ─── TAB: ANIMAIS ──────────────────────────────

  private buildAnimaisTab() {
    const W = this.app.screen.width;
    const maxPhase = Math.min(this.gameState.currentPhase + 1, PHASES.length - 1);
    let y = 10;

    for (let p = 0; p <= maxPhase; p++) {
      const phase = PHASES[p];
      const isLocked = p > this.gameState.currentPhase;

      // Phase header
      const headerBg = new Graphics();
      headerBg.roundRect(10, y, W - 20, 28, 4);
      headerBg.fill({ color: isLocked ? 0x2a2a3a : phase.bgColor, alpha: isLocked ? 0.6 : 0.8 });
      this.contentContainer.addChild(headerBg);

      const headerText = new Text({
        text: `${isLocked ? '???' : phase.name} — ${phase.difficulty}`,
        style: new TextStyle({
          fontSize: 13, fontFamily: 'Arial', fontWeight: 'bold',
          fill: isLocked ? '#888888' : '#ffcc88',
        }),
      });
      headerText.x = 18; headerText.y = y + 6;
      this.contentContainer.addChild(headerText);
      y += 36;

      if (isLocked) {
        const lockText = new Text({
          text: 'Desbloqueie esta fase para ver os animais',
          style: new TextStyle({ fontSize: 11, fontFamily: 'Arial', fill: '#666666', fontStyle: 'italic' }),
        });
        lockText.x = 18; lockText.y = y;
        this.contentContainer.addChild(lockText);
        y += 28;
        continue;
      }

      // Animals in this phase
      const allAnimals: (Animal & { isBoss?: boolean })[] = [
        ...phase.animals.map(a => ({ ...a, isBoss: false })),
        { ...phase.boss, isBoss: true },
      ];

      // Lay them out in a grid, 2 per row
      const cardW = (W - 30) / 2;
      for (let i = 0; i < allAnimals.length; i += 2) {
        const rowH = 70;
        for (let j = 0; j < 2 && i + j < allAnimals.length; j++) {
          const animal = allAnimals[i + j];
          const cx = 10 + j * (cardW + 10);

          // Card bg
          const card = new Graphics();
          card.roundRect(cx, y, cardW, rowH - 4, 6);
          card.fill({ color: 0x2a2a3a, alpha: 0.8 });
          if (animal.isBoss) {
            card.roundRect(cx, y, cardW, rowH - 4, 6);
            card.stroke({ color: 0xffcc44, width: 2 });
          }
          this.contentContainer.addChild(card);

          // Animal drawing
          const animalGfx = new Graphics();
          drawAnimalShape(animalGfx, animal);
          animalGfx.scale.set(0.55);
          animalGfx.x = cx + 30;
          animalGfx.y = y + 28;
          this.contentContainer.addChild(animalGfx);

          // Name
          const nameStyle = new TextStyle({
            fontSize: 11, fontFamily: 'Arial', fontWeight: 'bold',
            fill: animal.isBoss ? '#ffcc44' : '#ddddee',
            wordWrap: true, wordWrapWidth: cardW - 65,
          });
          const nameText = new Text({ text: animal.name, style: nameStyle });
          nameText.x = cx + 58; nameText.y = y + 6;
          this.contentContainer.addChild(nameText);

          // Stats
          const statsText = new Text({
            text: `HP: ${animal.hp}  DMG: ${animal.damage}`,
            style: new TextStyle({ fontSize: 10, fontFamily: 'Arial', fill: '#aaaacc' }),
          });
          statsText.x = cx + 58; statsText.y = y + 24;
          this.contentContainer.addChild(statsText);

          if (animal.isBoss) {
            const bossLabel = new Text({
              text: 'BOSS',
              style: new TextStyle({ fontSize: 9, fontFamily: 'Arial', fontWeight: 'bold', fill: '#ffcc44' }),
            });
            bossLabel.x = cx + 58; bossLabel.y = y + 42;
            this.contentContainer.addChild(bossLabel);
          }
        }
        y += rowH;
      }
      y += 8;
    }

    this.maxScroll = Math.max(0, y - this.scrollAreaH);
  }

  // ─── TAB: ARMAS ────────────────────────────────

  private buildArmasTab() {
    const W = this.app.screen.width;
    let y = 10;

    WEAPONS.forEach((weapon) => {
      const isEquipped = this.gameState.weaponId === weapon.id;
      const cardH = 64;

      // Card bg
      const card = new Graphics();
      card.roundRect(10, y, W - 20, cardH, 6);
      card.fill({ color: isEquipped ? 0x2a4a2a : 0x2a2a3a, alpha: 0.8 });
      if (isEquipped) {
        card.roundRect(10, y, W - 20, cardH, 6);
        card.stroke({ color: 0x44dd66, width: 2 });
      }
      this.contentContainer.addChild(card);

      // Weapon icon placeholder
      const iconGfx = new Graphics();
      iconGfx.moveTo(-8, 10); iconGfx.lineTo(8, -10); iconGfx.stroke({ color: 0xcccccc, width: 3 });
      iconGfx.rect(5, -13, 6, 6); iconGfx.fill({ color: 0xaa8844 });
      iconGfx.x = 35; iconGfx.y = y + cardH / 2;
      this.contentContainer.addChild(iconGfx);

      // Name
      const nameText = new Text({
        text: weapon.name + (isEquipped ? ' (Equipada)' : ''),
        style: new TextStyle({
          fontSize: 13, fontFamily: 'Arial', fontWeight: 'bold',
          fill: isEquipped ? '#44dd66' : '#ddddee',
        }),
      });
      nameText.x = 60; nameText.y = y + 6;
      this.contentContainer.addChild(nameText);

      // Stats line
      const cost = weapon.cost > 0 ? formatMoney(weapon.cost) : 'Inicial';
      const statsText = new Text({
        text: `Dano: ${weapon.damage}  |  Velocidade: ${SPEED_LABELS[weapon.speed] ?? weapon.speed}  |  Custo: ${cost}`,
        style: new TextStyle({ fontSize: 10, fontFamily: 'Arial', fill: '#aaaacc' }),
      });
      statsText.x = 60; statsText.y = y + 26;
      this.contentContainer.addChild(statsText);

      // Description
      const descText = new Text({
        text: weapon.description,
        style: new TextStyle({
          fontSize: 10, fontFamily: 'Arial', fill: '#888899',
          fontStyle: 'italic', wordWrap: true, wordWrapWidth: W - 80,
        }),
      });
      descText.x = 60; descText.y = y + 42;
      this.contentContainer.addChild(descText);

      y += cardH + 6;
    });

    this.maxScroll = Math.max(0, y - this.scrollAreaH);
  }

  // ─── TAB: PERSONAGENS ──────────────────────────

  private buildPersonagensTab() {
    const W = this.app.screen.width;
    let y = 10;

    // Section: Cacador principal
    y = this.addSectionHeader('Cacador Principal', y, W);

    y = this.addPersonCard(
      MAIN_CHARACTER.name, MAIN_CHARACTER.role, MAIN_CHARACTER.description,
      0xcc8855, 0xbbaa77, 0x2a5a2a, 0xaa8844, // skin, shirt(bege), pants(verde), hat(palha)
      y, W,
    );

    // Section: NPCs
    y = this.addSectionHeader('NPCs', y, W);

    const npcColors: Record<string, { skin: number; shirt: number; pants: number; hat?: number }> = {
      iara: { skin: 0xcc9966, shirt: 0xcc4466, pants: 0x664422 },
      marina: { skin: 0xeebb99, shirt: 0x4488cc, pants: 0x4466aa },
      tiago: { skin: 0xaa7744, shirt: 0x886633, pants: 0xbbaa88 },
      bento: { skin: 0xaa7744, shirt: 0xeeeecc, pants: 0x556644, hat: 0xddcc88 },
      raoni: { skin: 0x663311, shirt: 0x884422, pants: 0x553311 },
      yara: { skin: 0x996633, shirt: 0xcc4422, pants: 0x886644 },
    };

    NPCS.forEach((npc) => {
      const colors = npcColors[npc.id] ?? { skin: 0xcc9966, shirt: 0x4488cc, pants: 0x334455 };
      y = this.addPersonCard(
        npc.name, npc.role, `"${npc.catchPhrase}"`,
        colors.skin, colors.shirt, colors.pants, colors.hat,
        y, W,
      );
    });

    // Section: Trabalhadores
    y = this.addSectionHeader('Trabalhadores', y, W);

    const workers = [
      { name: 'Cacador', role: 'Caca animais automaticamente', skin: 0xcc8855, shirt: 0x2a8a2a, pants: 0x2a5a2a, hat: 0xaa8844 },
      { name: 'Cozinheiro', role: 'Cozinha carne na fogueira', skin: 0xeeddcc, shirt: 0xffffff, pants: 0x334455 },
      { name: 'Carregador', role: 'Coleta moedas do chao', skin: 0xcc8855, shirt: 0x4488cc, pants: 0x224466 },
      { name: 'Garcom', role: 'Serve refeicoes no restaurante', skin: 0xddaa77, shirt: 0x222222, pants: 0x222222 },
    ];

    workers.forEach((w) => {
      y = this.addPersonCard(
        w.name, w.role, '',
        w.skin, w.shirt, w.pants, undefined,
        y, W,
      );
    });

    this.maxScroll = Math.max(0, y - this.scrollAreaH);
  }

  private addSectionHeader(text: string, y: number, W: number): number {
    const bg = new Graphics();
    bg.roundRect(10, y, W - 20, 26, 4);
    bg.fill({ color: 0x3a3a5e, alpha: 0.6 });
    this.contentContainer.addChild(bg);

    const header = new Text({
      text,
      style: new TextStyle({
        fontSize: 13, fontFamily: 'Arial', fontWeight: 'bold', fill: '#ffcc88',
      }),
    });
    header.x = 18; header.y = y + 5;
    this.contentContainer.addChild(header);
    return y + 34;
  }

  private addPersonCard(
    name: string, role: string, desc: string,
    skin: number, shirt: number, pants: number, hat: number | undefined,
    y: number, W: number,
  ): number {
    const cardH = desc ? 72 : 56;

    const card = new Graphics();
    card.roundRect(10, y, W - 20, cardH, 6);
    card.fill({ color: 0x2a2a3a, alpha: 0.8 });
    this.contentContainer.addChild(card);

    // Person drawing
    const personGfx = new Graphics();
    drawPerson(personGfx, skin, shirt, pants, hat);
    personGfx.scale.set(0.6);
    personGfx.x = 35;
    personGfx.y = y + cardH / 2 - 2;
    this.contentContainer.addChild(personGfx);

    // Name + role
    const nameText = new Text({
      text: `${name} — ${role}`,
      style: new TextStyle({
        fontSize: 13, fontFamily: 'Arial', fontWeight: 'bold', fill: '#ddddee',
      }),
    });
    nameText.x = 60; nameText.y = y + 8;
    this.contentContainer.addChild(nameText);

    if (desc) {
      const descText = new Text({
        text: desc,
        style: new TextStyle({
          fontSize: 11, fontFamily: 'Arial', fill: '#aaaacc',
          fontStyle: 'italic', wordWrap: true, wordWrapWidth: W - 80,
        }),
      });
      descText.x = 60; descText.y = y + 30;
      this.contentContainer.addChild(descText);
    }

    return y + cardH + 6;
  }

  onExit() {
    this.removeChildren();
  }

  update(_dt: number) {
    // Static scene, no per-frame updates needed
  }
}
