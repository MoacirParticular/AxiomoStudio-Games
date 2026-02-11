import { Application, Graphics, Text, TextStyle, Container } from 'pixi.js';
import { Scene } from '@shared/engine/SceneManager';
import { Button } from '@shared/ui/Button';
import { Panel } from '@shared/ui/Panel';
import { GameState, CAMP_LEVELS } from '../GameState';
import { WEAPONS } from '../config/weapons';
import { NPCS } from '../config/npcs';
import { formatMoney } from '@shared/utils/NumberFormatter';

type Tab = 'armas' | 'acampamento' | 'aliados';

export class UpgradeScene extends Scene {
  private gameState: GameState;
  private switchScene: (name: string) => void;
  private currentTab: Tab = 'armas';
  private contentContainer!: Container;
  private moneyText!: Text;

  constructor(app: Application, gameState: GameState, switchScene: (name: string) => void) {
    super(app);
    this.gameState = gameState;
    this.switchScene = switchScene;
  }

  onEnter() {
    const W = this.app.screen.width;
    const H = this.app.screen.height;

    // Background
    const bg = new Graphics();
    bg.rect(0, 0, W, H);
    bg.fill({ color: 0x1a1a2e });
    this.addChild(bg);

    // Titulo
    const titleStyle = new TextStyle({
      fontSize: 22,
      fontFamily: 'Arial, sans-serif',
      fontWeight: 'bold',
      fill: '#ffcc88',
    });
    const title = new Text({ text: 'UPGRADES', style: titleStyle });
    title.x = 15;
    title.y = 12;
    this.addChild(title);

    // Money
    this.moneyText = new Text({
      text: formatMoney(this.gameState.money),
      style: new TextStyle({ fontSize: 18, fontFamily: 'Arial', fontWeight: 'bold', fill: '#44dd66' }),
    });
    this.moneyText.anchor.set(1, 0);
    this.moneyText.x = W - 15;
    this.moneyText.y = 14;
    this.addChild(this.moneyText);

    // Tabs
    const tabs: { label: string; tab: Tab }[] = [
      { label: 'Armas', tab: 'armas' },
      { label: 'Acampamento', tab: 'acampamento' },
      { label: 'Aliados', tab: 'aliados' },
    ];

    const tabW = (W - 20) / 3;
    tabs.forEach((t, i) => {
      const isActive = this.currentTab === t.tab;
      const btn = new Button({
        width: tabW - 4,
        height: 35,
        text: t.label,
        fontSize: 13,
        color: isActive ? 0x4a3a2a : 0x2a2a3a,
        hoverColor: 0x5a4a3a,
        radius: 6,
        onClick: () => {
          this.currentTab = t.tab;
          this.rebuildContent();
        },
      });
      btn.x = 10 + i * tabW;
      btn.y = 50;
      this.addChild(btn);
    });

    // Content container
    this.contentContainer = new Container();
    this.contentContainer.y = 95;
    this.addChild(this.contentContainer);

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

    this.rebuildContent();
  }

  private rebuildContent() {
    this.contentContainer.removeChildren();

    switch (this.currentTab) {
      case 'armas': this.buildWeaponsTab(); break;
      case 'acampamento': this.buildCampTab(); break;
      case 'aliados': this.buildAlliesTab(); break;
    }
  }

  private buildWeaponsTab() {
    const W = this.app.screen.width;
    let y = 0;

    for (const weapon of WEAPONS) {
      const isOwned = this.gameState.weaponId === weapon.id;
      const canAfford = this.gameState.money >= weapon.cost;
      const isUnlocked = this.gameState.phasesUnlocked.includes(weapon.phaseRequired);

      const row = new Panel({
        width: W - 20,
        height: 65,
        bgColor: isOwned ? 0x2a4a2a : 0x1a1a2a,
        bgAlpha: 0.9,
        borderColor: isOwned ? 0x44aa66 : 0x2a2a4a,
        radius: 8,
      });
      row.x = 10;
      row.y = y;

      // Icone (placeholder colorido)
      const icon = new Graphics();
      icon.roundRect(8, 12, 40, 40, 6);
      icon.fill({ color: isUnlocked ? 0x8a6a3a : 0x333333 });
      row.addChild(icon);

      // Nome + stats
      const nameStyle = new TextStyle({
        fontSize: 14,
        fontFamily: 'Arial',
        fontWeight: 'bold',
        fill: isUnlocked ? '#ffffff' : '#555555',
      });
      const name = new Text({ text: weapon.name, style: nameStyle });
      name.x = 58;
      name.y = 10;
      row.addChild(name);

      const descStyle = new TextStyle({
        fontSize: 11,
        fontFamily: 'Arial',
        fill: '#aaaaaa',
      });
      const desc = new Text({
        text: `Dano: ${weapon.damage} | Vel: ${weapon.speed}`,
        style: descStyle,
      });
      desc.x = 58;
      desc.y = 30;
      row.addChild(desc);

      const infoText = new Text({
        text: weapon.description,
        style: new TextStyle({ fontSize: 9, fontFamily: 'Arial', fill: '#777777', wordWrap: true, wordWrapWidth: W - 200 }),
      });
      infoText.x = 58;
      infoText.y = 46;
      row.addChild(infoText);

      // Botao comprar/equipar
      if (!isOwned && isUnlocked && weapon.cost > 0) {
        const buyBtn = new Button({
          width: 80,
          height: 30,
          text: canAfford ? formatMoney(weapon.cost) : 'Sem $',
          fontSize: 11,
          color: canAfford ? 0x2d8a4e : 0x555555,
          hoverColor: 0x3aad62,
          radius: 6,
          onClick: () => {
            if (this.gameState.money >= weapon.cost) {
              this.gameState.money -= weapon.cost;
              this.gameState.weaponId = weapon.id;
              this.rebuildContent();
            }
          },
        });
        buyBtn.x = W - 110;
        buyBtn.y = 18;
        buyBtn.enabled = canAfford;
        row.addChild(buyBtn);
      } else if (isOwned) {
        const equipped = new Text({
          text: 'EQUIPADA',
          style: new TextStyle({ fontSize: 12, fontFamily: 'Arial', fill: '#44dd66', fontWeight: 'bold' }),
        });
        equipped.x = W - 100;
        equipped.y = 24;
        row.addChild(equipped);
      } else if (!isUnlocked) {
        const locked = new Text({
          text: `Fase ${weapon.phaseRequired + 1}`,
          style: new TextStyle({ fontSize: 11, fontFamily: 'Arial', fill: '#666666' }),
        });
        locked.x = W - 90;
        locked.y = 24;
        row.addChild(locked);
      }

      this.contentContainer.addChild(row);
      y += 72;
    }
  }

  private buildCampTab() {
    const W = this.app.screen.width;
    const gs = this.gameState;

    let y = 0;
    for (const camp of CAMP_LEVELS) {
      const isOwned = gs.campLevel >= camp.level;
      const isNext = gs.campLevel === camp.level - 1;
      const canAffordMadeira = gs.madeira >= camp.costMadeira;
      const canAffordDinheiro = gs.money >= camp.costDinheiro;
      const canAfford = canAffordMadeira && canAffordDinheiro;
      const costDesc = camp.costMadeira > 0
        ? `${camp.costMadeira} Madeira + ${formatMoney(camp.costDinheiro)}`
        : 'Gratis';

      const row = new Panel({
        width: W - 20,
        height: 55,
        bgColor: isOwned ? 0x2a3a2a : 0x1a1a2a,
        bgAlpha: 0.9,
        borderColor: isOwned ? 0x44aa66 : isNext ? 0x5a4a2a : 0x2a2a4a,
        radius: 8,
      });
      row.x = 10;
      row.y = y;

      const name = new Text({
        text: `Lv${camp.level}: ${camp.name}`,
        style: new TextStyle({
          fontSize: 14, fontFamily: 'Arial', fontWeight: 'bold',
          fill: isOwned ? '#44dd66' : '#cccccc',
        }),
      });
      name.x = 12;
      name.y = 8;
      row.addChild(name);

      const desc = new Text({
        text: costDesc,
        style: new TextStyle({ fontSize: 11, fontFamily: 'Arial', fill: '#888888' }),
      });
      desc.x = 12;
      desc.y = 30;
      row.addChild(desc);

      if (isNext && (camp.costMadeira > 0 || camp.costDinheiro > 0)) {
        const buyBtn = new Button({
          width: 90,
          height: 28,
          text: canAfford ? 'Expandir' : 'Sem recursos',
          fontSize: 11,
          color: canAfford ? 0x2d8a4e : 0x555555,
          hoverColor: 0x3aad62,
          radius: 6,
          onClick: () => {
            if (gs.expandirBase()) {
              this.rebuildContent();
            }
          },
        });
        buyBtn.x = W - 120;
        buyBtn.y = 14;
        buyBtn.enabled = canAfford;
        row.addChild(buyBtn);
      }

      this.contentContainer.addChild(row);
      y += 62;
    }
  }

  private buildAlliesTab() {
    const W = this.app.screen.width;
    let y = 0;

    for (const npc of NPCS) {
      const isUnlocked = this.gameState.phasesUnlocked.includes(npc.unlockPhase);

      const row = new Panel({
        width: W - 20,
        height: 70,
        bgColor: isUnlocked ? 0x2a2a3a : 0x1a1a1a,
        bgAlpha: 0.9,
        borderColor: isUnlocked ? 0x4a4a6a : 0x222222,
        radius: 8,
      });
      row.x = 10;
      row.y = y;

      // Avatar placeholder
      const avatar = new Graphics();
      avatar.circle(30, 35, 20);
      avatar.fill({ color: isUnlocked ? 0x6a4a3a : 0x333333 });
      row.addChild(avatar);

      // Initial
      const initial = new Text({
        text: npc.name[0],
        style: new TextStyle({ fontSize: 18, fontFamily: 'Arial', fontWeight: 'bold', fill: '#ffffff' }),
      });
      initial.anchor.set(0.5);
      initial.x = 30;
      initial.y = 35;
      row.addChild(initial);

      // Nome e role
      const name = new Text({
        text: `${npc.name} — ${npc.role}`,
        style: new TextStyle({
          fontSize: 14, fontFamily: 'Arial', fontWeight: 'bold',
          fill: isUnlocked ? '#ffffff' : '#555555',
        }),
      });
      name.x = 58;
      name.y = 8;
      row.addChild(name);

      // Descricao
      const desc = new Text({
        text: isUnlocked ? `"${npc.catchPhrase}"` : `Desbloqueia na Fase ${npc.unlockPhase + 1}`,
        style: new TextStyle({
          fontSize: 11, fontFamily: 'Arial',
          fill: isUnlocked ? '#aabb88' : '#666666',
          fontStyle: isUnlocked ? 'italic' : 'normal',
          wordWrap: true,
          wordWrapWidth: W - 90,
        }),
      });
      desc.x = 58;
      desc.y = 28;
      row.addChild(desc);

      // Estacao
      if (isUnlocked) {
        const station = new Text({
          text: `Estacao: ${npc.station}`,
          style: new TextStyle({ fontSize: 10, fontFamily: 'Arial', fill: '#888888' }),
        });
        station.x = 58;
        station.y = 50;
        row.addChild(station);
      }

      this.contentContainer.addChild(row);
      y += 77;
    }
  }

  onExit() {
    this.removeChildren();
  }

  update(_dt: number) {
    if (this.moneyText) {
      this.moneyText.text = formatMoney(this.gameState.money);
    }
  }
}
