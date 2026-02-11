import { Graphics } from 'pixi.js';
import { Animal } from '../config/phases';

export function drawPerson(g: Graphics, skinColor: number, shirtColor: number, pantsColor: number, hatColor?: number) {
  g.rect(-6, 18, 5, 14); g.fill({ color: pantsColor });
  g.rect(1, 18, 5, 14); g.fill({ color: pantsColor });
  g.rect(-7, 30, 6, 4); g.fill({ color: 0x222222 });
  g.rect(1, 30, 6, 4); g.fill({ color: 0x222222 });
  g.roundRect(-9, 2, 18, 18, 3); g.fill({ color: shirtColor });
  g.rect(-14, 4, 5, 14); g.fill({ color: skinColor });
  g.rect(9, 4, 5, 14); g.fill({ color: skinColor });
  g.circle(0, -5, 9); g.fill({ color: skinColor });
  g.circle(-3, -7, 1.5); g.fill({ color: 0x000000 });
  g.circle(3, -7, 1.5); g.fill({ color: 0x000000 });
  if (hatColor !== undefined) {
    g.ellipse(0, -14, 12, 3); g.fill({ color: hatColor });
    g.roundRect(-7, -20, 14, 8, 2); g.fill({ color: hatColor });
  }
}

export function drawAnimalShape(g: Graphics, animal: Animal) {
  const id = animal.id;
  if (id.includes('piranha') || id.includes('pirarucu') || id.includes('candiru') || id.includes('poraque')) {
    g.ellipse(0, 0, 20, 9); g.fill({ color: 0xcc4444 });
    g.moveTo(16, 0); g.lineTo(26, -7); g.lineTo(26, 7); g.closePath(); g.fill({ color: 0xcc4444 });
    g.circle(-7, -3, 2.5); g.fill({ color: 0xffffff });
    g.circle(-7, -3, 1.2); g.fill({ color: 0x000000 });
    g.moveTo(-16, -2); g.lineTo(-20, 0); g.lineTo(-16, 2); g.closePath(); g.fill({ color: 0xaa2222 });
  } else if (id.includes('capivara') || id.includes('anta') || id.includes('queixada')) {
    const c = id.includes('anta') ? 0x5a4a3a : 0x8B6914;
    g.ellipse(0, 5, 20, 13); g.fill({ color: c });
    g.circle(-14, -4, 10); g.fill({ color: c });
    g.circle(-20, -13, 4); g.fill({ color: c });
    g.circle(-10, -13, 4); g.fill({ color: c });
    g.circle(-17, -6, 2.2); g.fill({ color: 0xffffff });
    g.circle(-17, -6, 1); g.fill({ color: 0x000000 });
    g.circle(-23, -2, 2); g.fill({ color: 0x332222 });
    g.rect(-10, 14, 5, 6); g.fill({ color: c - 0x111111 });
    g.rect(5, 14, 5, 6); g.fill({ color: c - 0x111111 });
  } else if (id.includes('jacare') || id.includes('sucuri')) {
    const c = id.includes('sucuri') ? 0x3a5a2a : 0x4a6a3a;
    g.ellipse(0, 0, 28, 9); g.fill({ color: c });
    g.ellipse(-26, -1, 10, 4); g.fill({ color: c });
    g.rect(-34, 0, 20, 3); g.fill({ color: c - 0x111111 });
    g.circle(-16, -5, 2.5); g.fill({ color: 0xccff00 });
    g.circle(-16, -5, 1.2); g.fill({ color: 0x000000 });
    g.moveTo(22, 0); g.lineTo(38, -3); g.lineTo(34, 2); g.closePath(); g.fill({ color: c });
    g.rect(-10, 7, 5, 5); g.fill({ color: c - 0x111111 });
    g.rect(8, 7, 5, 5); g.fill({ color: c - 0x111111 });
  } else if (id.includes('aranha') || id.includes('caranguejeira')) {
    g.circle(0, 0, 10); g.fill({ color: 0x3a2a1a });
    g.circle(-8, -6, 6); g.fill({ color: 0x3a2a1a });
    for (let i = 0; i < 4; i++) {
      const a = (i * 0.4) - 0.6;
      g.moveTo(Math.cos(a) * 8, Math.sin(a) * 8);
      g.lineTo(Math.cos(a) * 22, Math.sin(a) * 22 - 5);
      g.stroke({ color: 0x3a2a1a, width: 2 });
      g.moveTo(Math.cos(-a + Math.PI) * 8, Math.sin(-a + Math.PI) * 8);
      g.lineTo(Math.cos(-a + Math.PI) * 22, Math.sin(-a + Math.PI) * 22 - 5);
      g.stroke({ color: 0x3a2a1a, width: 2 });
    }
    g.circle(-10, -9, 1.5); g.fill({ color: 0xff0000 });
    g.circle(-6, -9, 1.5); g.fill({ color: 0xff0000 });
  } else if (id.includes('onca') || id.includes('jaguatirica') || id.includes('sucuarana')) {
    const c = id.includes('onca') ? 0xcc9922 : 0xbb8833;
    g.ellipse(0, 3, 22, 12); g.fill({ color: c });
    g.circle(-16, -5, 9); g.fill({ color: c });
    g.circle(-22, -13, 4); g.fill({ color: c });
    g.circle(-12, -13, 4); g.fill({ color: c });
    g.circle(-19, -7, 2); g.fill({ color: 0xffffff });
    g.circle(-19, -7, 1); g.fill({ color: 0x000000 });
    g.circle(-25, -3, 2); g.fill({ color: 0xff6666 });
    for (let i = -8; i < 15; i += 6) {
      g.circle(i, 1, 2); g.fill({ color: c - 0x222200 });
    }
    g.moveTo(18, 3); g.lineTo(35, -5); g.stroke({ color: c, width: 3 });
    g.rect(-12, 12, 4, 6); g.fill({ color: c - 0x111111 });
    g.rect(5, 12, 4, 6); g.fill({ color: c - 0x111111 });
  } else {
    g.ellipse(0, 3, 18, 11); g.fill({ color: 0x7a5a3a });
    g.circle(-12, -4, 8); g.fill({ color: 0x7a5a3a });
    g.circle(-15, -6, 2); g.fill({ color: 0xffffff });
    g.circle(-15, -6, 1); g.fill({ color: 0x000000 });
    g.rect(-8, 12, 4, 5); g.fill({ color: 0x6a4a2a });
    g.rect(4, 12, 4, 5); g.fill({ color: 0x6a4a2a });
  }
}

export function drawTreeShape(g: Graphics, x: number, y: number, scale: number, trunkH: number) {
  const s = scale;
  g.ellipse(x, y + trunkH * s + 2, 14 * s, 4 * s);
  g.fill({ color: 0x000000, alpha: 0.15 });
  g.rect(x - 4 * s, y, 8 * s, trunkH * s);
  g.fill({ color: 0x5a3a1a });
  const green = 0x1a7a2e + Math.floor(Math.random() * 0x002a00);
  g.circle(x, y - 8 * s, 18 * s); g.fill({ color: green });
  g.circle(x - 8 * s, y - 2 * s, 12 * s); g.fill({ color: green + 0x0a0a00 });
  g.circle(x + 8 * s, y - 2 * s, 12 * s); g.fill({ color: green - 0x050500 });
}
