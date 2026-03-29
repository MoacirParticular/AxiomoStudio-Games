// ─── Axiom Games i18n ───────────────────────────────────────────────────────
// Suporta PT-BR e EN. Idioma persiste no localStorage.
// Uso: import { t, setLanguage, getLanguage } from '@shared/i18n';
//      t('station.grill')          → string traduzida
//      t('hud.bronze', 42)         → 'Bronze: 42' ou 'Bronze: 42'
// ────────────────────────────────────────────────────────────────────────────

export type Lang = 'pt-BR' | 'en';

const STORAGE_KEY = 'axiom-games-lang';

const translations: Record<Lang, Record<string, string>> = {
  'pt-BR': {
    // HUD
    'hud.bronze': 'Bronze: {0}',
    'hud.prata': 'Prata: {0}',
    'hud.ouro': 'Ouro: {0}',
    'hud.backpack.empty': 'Mochila: vazia',
    'hud.backpack': 'Mochila: {0} x{1}',
    'hud.hunts': 'Abates: {0} | Monstros: {1} ({2} mortos)',
    'hud.fence': 'Cerca: {0}/{1} | Torres: {2} | HP: {3}/{4}',
    'hud.workers': 'Workers: {0}',
    // Worker abbreviations (HUD)
    'hud.abbr.cacador': 'Cac',
    'hud.abbr.ajudante': 'Aju',
    'hud.abbr.garcom': 'Gar',
    'hud.abbr.contador': 'Con',
    'hud.abbr.arqueiro': 'Arq',
    // Stations
    'station.raw': 'Crua',
    'station.cooked': 'Assada',
    'station.grill': 'Mesa do Assador',
    'station.counter': 'Balcao de Venda',
    'station.bank': 'Banco',
    'station.rest': 'Descanso',
    'station.raw_count': 'Crua: {0}',
    'station.cooked_count': 'Assada: {0}',
    'station.sell_count': 'Venda: {0}',
    // Items
    'item.raw_meat': 'Carne Crua',
    'item.cooked_meat': 'Carne Assada',
    // Workers
    'worker.hunter': 'Cacador',
    'worker.helper': 'Ajudante',
    'worker.waiter': 'Garcom',
    'worker.accountant': 'Contador',
    'worker.archer': 'Arqueiro',
    'worker.hired': 'Contratado!',
    'worker.hired_name': '{0} contratado!',
    'worker.locked': '(bloq)',
    // Worker states
    'state.tired': 'Cansado...',
    'state.waiting': 'Esperando...',
    'state.going_hunt': 'Indo cacar',
    'state.attacking': 'Atacando!',
    'state.seeking_meat': 'Buscando carne',
    'state.picking_up': 'Pegando',
    'state.carrying_grill': 'Levando ao assador',
    'state.depositing': 'Depositando',
    'state.going_cooked': 'Indo pegar assada',
    'state.serving': 'Servindo cliente',
    'state.delivering': 'Entregando!',
    'state.returning_grill': 'Voltando ao assador',
    'state.carrying_counter': 'Levando ao balcao',
    'state.seeking_coin': 'Buscando moeda',
    'state.carrying_bank': 'Levando ao banco',
    'state.in_tower': 'Em torre',
    // Floating texts
    'float.revived': 'Reviveu!',
    'float.died': 'Morreu!',
    'float.bag_full': 'Bag cheia!',
    'float.wrong_type': 'Tipo diferente!',
    'float.slain': 'Abatido!',
    'float.dead': 'Morto!',
    'float.buying': 'Comprando!',
    'float.gave_up': 'Desistiu!',
    'float.rested': 'Descansado!',
    'float.shield': 'Escudo Orbital!',
    'float.shield_upgraded': 'Escudo melhorado!',
    'float.served': 'Servido!',
    'float.pickup': '+1 {0}',
    // Upgrades
    'upgrade.bag.player': 'Bag Caua',
    'upgrade.bag.helper': 'Bag Aju',
    'upgrade.bag.waiter': 'Bag Gar',
    'upgrade.bag.accountant': 'Bag Con',
    'upgrade.fence': 'Upgrade Cerca',
    'upgrade.fence.max': 'Cerca MAX',
    'upgrade.rest': 'Upgrade Desc.',
    'upgrade.rest.max': 'Desc. MAX',
    'upgrade.shield': 'Escudo Orbital',
    'upgrade.shield.upgrade': 'Upg. Escudo',
    'upgrade.shield.max': 'Escudo MAX',
    // Client
    'client.label': 'Cliente',
    // Waves
    'wave.0': 'Onda 1: Selvagens!',
    'wave.1': 'Onda 2: Agressivos!',
    'wave.2': 'Onda 3: Voadores!',
    'wave.3': 'Onda 4: Elites!',
    'wave.4': 'Onda 5: Caos!',
    'wave.5': 'Onda 6: Inferno!',
    // Game over / ranking
    'gameover.victory': 'VITORIA!',
    'gameover.defeat': 'DERROTA!',
    'gameover.survived': 'Sobreviveu: {0}',
    'gameover.stats': 'Abates: {0} | Monstros mortos: {1}',
    'gameover.currency': 'Bronze: {0} | Prata: {1} | Ouro: {2}',
    'gameover.play_again': 'Jogar Novamente',
    // Intro / HUD global
    'intro.play': 'Jogar',
    'hud.mute': '🔇',
    'hud.unmute': '🔊',
    // Meta (SEO)
    'meta.description': 'Universe Axiom Games - Jogue Cacador da Amazonia e outros jogos idle no seu navegador!',
  },

  'en': {
    // HUD
    'hud.bronze': 'Bronze: {0}',
    'hud.prata': 'Silver: {0}',
    'hud.ouro': 'Gold: {0}',
    'hud.backpack.empty': 'Bag: empty',
    'hud.backpack': 'Bag: {0} x{1}',
    'hud.hunts': 'Hunts: {0} | Monsters: {1} ({2} killed)',
    'hud.fence': 'Fence: {0}/{1} | Towers: {2} | HP: {3}/{4}',
    'hud.workers': 'Workers: {0}',
    // Worker abbreviations (HUD)
    'hud.abbr.cacador': 'Hunt',
    'hud.abbr.ajudante': 'Help',
    'hud.abbr.garcom': 'Wait',
    'hud.abbr.contador': 'Acct',
    'hud.abbr.arqueiro': 'Arch',
    // Stations
    'station.raw': 'Raw',
    'station.cooked': 'Cooked',
    'station.grill': 'Grill Station',
    'station.counter': 'Sales Counter',
    'station.bank': 'Bank',
    'station.rest': 'Rest Area',
    'station.raw_count': 'Raw: {0}',
    'station.cooked_count': 'Cooked: {0}',
    'station.sell_count': 'Sale: {0}',
    // Items
    'item.raw_meat': 'Raw Meat',
    'item.cooked_meat': 'Cooked Meat',
    // Workers
    'worker.hunter': 'Hunter',
    'worker.helper': 'Helper',
    'worker.waiter': 'Waiter',
    'worker.accountant': 'Accountant',
    'worker.archer': 'Archer',
    'worker.hired': 'Hired!',
    'worker.hired_name': '{0} hired!',
    'worker.locked': '(lock)',
    // Worker states
    'state.tired': 'Tired...',
    'state.waiting': 'Waiting...',
    'state.going_hunt': 'Going hunting',
    'state.attacking': 'Attacking!',
    'state.seeking_meat': 'Seeking meat',
    'state.picking_up': 'Picking up',
    'state.carrying_grill': 'Carrying to grill',
    'state.depositing': 'Depositing',
    'state.going_cooked': 'Going for cooked',
    'state.serving': 'Serving customer',
    'state.delivering': 'Delivering!',
    'state.returning_grill': 'Returning to grill',
    'state.carrying_counter': 'Carrying to counter',
    'state.seeking_coin': 'Seeking coin',
    'state.carrying_bank': 'Carrying to bank',
    'state.in_tower': 'In tower',
    // Floating texts
    'float.revived': 'Revived!',
    'float.died': 'Died!',
    'float.bag_full': 'Bag full!',
    'float.wrong_type': 'Wrong type!',
    'float.slain': 'Slain!',
    'float.dead': 'Dead!',
    'float.buying': 'Buying!',
    'float.gave_up': 'Gave up!',
    'float.rested': 'Rested!',
    'float.shield': 'Orbital Shield!',
    'float.shield_upgraded': 'Shield improved!',
    'float.served': 'Served!',
    'float.pickup': '+1 {0}',
    // Upgrades
    'upgrade.bag.player': 'Caua Bag',
    'upgrade.bag.helper': 'Help. Bag',
    'upgrade.bag.waiter': 'Wait. Bag',
    'upgrade.bag.accountant': 'Acct. Bag',
    'upgrade.fence': 'Upgrade Fence',
    'upgrade.fence.max': 'Fence MAX',
    'upgrade.rest': 'Upgrade Rest',
    'upgrade.rest.max': 'Rest MAX',
    'upgrade.shield': 'Orbital Shield',
    'upgrade.shield.upgrade': 'Upg. Shield',
    'upgrade.shield.max': 'Shield MAX',
    // Client
    'client.label': 'Customer',
    // Waves
    'wave.0': 'Wave 1: Savages!',
    'wave.1': 'Wave 2: Aggressives!',
    'wave.2': 'Wave 3: Flyers!',
    'wave.3': 'Wave 4: Elites!',
    'wave.4': 'Wave 5: Chaos!',
    'wave.5': 'Wave 6: Inferno!',
    // Game over / ranking
    'gameover.victory': 'VICTORY!',
    'gameover.defeat': 'DEFEAT!',
    'gameover.survived': 'Survived: {0}',
    'gameover.stats': 'Hunts: {0} | Monsters killed: {1}',
    'gameover.currency': 'Bronze: {0} | Silver: {1} | Gold: {2}',
    'gameover.play_again': 'Play Again',
    // Intro / HUD global
    'intro.play': 'Play',
    'hud.mute': '🔇',
    'hud.unmute': '🔊',
    // Meta (SEO)
    'meta.description': 'Universe Axiom Games - Play Cacador da Amazonia and other idle games in your browser!',
  },
};

// ─── Estado do idioma ─────────────────────────────────────────────────────

function detectLang(): Lang {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (saved === 'pt-BR' || saved === 'en') return saved;
  return (navigator.language || '').startsWith('pt') ? 'pt-BR' : 'en';
}

let currentLang: Lang = detectLang();

// ─── API pública ──────────────────────────────────────────────────────────

/**
 * Traduz uma chave. Aceita argumentos de formatação posicionais.
 * Exemplo: t('hud.bronze', 42) → 'Bronze: 42'
 */
export function t(key: string, ...args: (string | number)[]): string {
  const dict = translations[currentLang];
  let str = dict[key] ?? translations['pt-BR'][key] ?? key;
  for (let i = 0; i < args.length; i++) {
    str = str.replace(`{${i}}`, String(args[i]));
  }
  return str;
}

/** Retorna o idioma atual. */
export function getLanguage(): Lang {
  return currentLang;
}

/**
 * Muda o idioma, persiste no localStorage e recarrega a página.
 * O reload garante que todos os textos estáticos sejam recriados com o novo idioma.
 */
export function setLanguage(lang: Lang): void {
  if (lang === currentLang) return;
  localStorage.setItem(STORAGE_KEY, lang);
  window.location.reload();
}
