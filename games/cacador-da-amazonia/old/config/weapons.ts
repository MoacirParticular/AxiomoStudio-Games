export interface Weapon {
  id: string;
  name: string;
  damage: number;
  speed: 'muito_rapido' | 'rapido' | 'normal' | 'lento';
  cost: number;
  phaseRequired: number; // indice da fase
  description: string;
}

export const WEAPONS: Weapon[] = [
  {
    id: 'facão',
    name: 'Facão de Mato',
    damage: 10,
    speed: 'normal',
    cost: 0,
    phaseRequired: 0,
    description: 'Facão basico de todo ribeirinho. Confiavel e resistente.',
  },
  {
    id: 'arco-curto',
    name: 'Arco Curto',
    damage: 18,
    speed: 'rapido',
    cost: 300,
    phaseRequired: 1,
    description: 'Arco leve feito de madeira de pupunha. Bom alcance.',
  },
  {
    id: 'zarabatana',
    name: 'Zarabatana',
    damage: 15,
    speed: 'rapido',
    cost: 800,
    phaseRequired: 2,
    description: 'Zarabatana tradicional com dardos envenenados. Silenciosa e mortal.',
  },
  {
    id: 'lanca-madeira',
    name: 'Lanca de Madeira',
    damage: 25,
    speed: 'lento',
    cost: 1500,
    phaseRequired: 3,
    description: 'Lanca feita de pau-darco. Penetra couros grossos.',
  },
  {
    id: 'arco-longo',
    name: 'Arco Longo Reforcado',
    damage: 35,
    speed: 'normal',
    cost: 5000,
    phaseRequired: 4,
    description: 'Arco reforçado com fibras de tucum. Potencia devastadora.',
  },
  {
    id: 'lanca-osso',
    name: 'Lanca de Osso',
    damage: 50,
    speed: 'lento',
    cost: 12000,
    phaseRequired: 5,
    description: 'Lanca feita com osso de jacare-acu. Indestrutivel.',
  },
  {
    id: 'arco-ancestral',
    name: 'Arco Ancestral',
    damage: 70,
    speed: 'rapido',
    cost: 25000,
    phaseRequired: 6,
    description: 'Arco antigo encontrado nas cavernas. Imbuido de energia ancestral.',
  },
  {
    id: 'borduna',
    name: 'Borduna Mistica',
    damage: 90,
    speed: 'normal',
    cost: 45000,
    phaseRequired: 7,
    description: 'Borduna cerimonial abençoada pelo paje. Causa dano espiritual.',
  },
  {
    id: 'zarabatana-paje',
    name: 'Zarabatana do Paje',
    damage: 60,
    speed: 'muito_rapido',
    cost: 80000,
    phaseRequired: 8,
    description: 'Zarabatana sagrada de Raoni. Dardos buscam o alvo sozinhos.',
  },
  {
    id: 'lanca-mapinguari',
    name: 'Lanca do Mapinguari',
    damage: 150,
    speed: 'normal',
    cost: 0, // drop do boss final
    phaseRequired: 9,
    description: 'Forjada da garra do Mapinguari. A arma definitiva da floresta.',
  },
];
