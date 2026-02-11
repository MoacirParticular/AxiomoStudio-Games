export interface AnimalDrop {
  resource: string;
  min: number;
  max: number;
}

export interface Animal {
  id: string;
  name: string;
  hp: number;
  damage: number;
  drops: AnimalDrop[];
  sprite?: string;
}

export interface Boss extends Animal {
  mechanic: string;
}

export interface Phase {
  id: number;
  name: string;
  environment: string;
  difficulty: string;
  unlockCost: number;
  requiredBoss?: string; // boss da fase anterior que precisa derrotar
  animals: Animal[];
  boss: Boss;
  bgColor: number; // cor de fundo hex
}

export const PHASES: Phase[] = [
  // FASE 1 — Beira do Rio
  {
    id: 0,
    name: 'Beira do Rio',
    environment: 'Margem do rio com igapos, vegetacao rasteira, aguas calmas',
    difficulty: 'Muito Facil',
    unlockCost: 0,
    bgColor: 0x2d5a27,
    animals: [
      {
        id: 'piranha', name: 'Piranha', hp: 10, damage: 3,
        drops: [{ resource: 'carne', min: 1, max: 2 }],
      },
      {
        id: 'capivara', name: 'Capivara', hp: 25, damage: 5,
        drops: [
          { resource: 'carne', min: 2, max: 3 },
          { resource: 'couro', min: 1, max: 1 },
        ],
      },
      {
        id: 'jacare-filhote', name: 'Jacare-Acu Filhote', hp: 40, damage: 8,
        drops: [
          { resource: 'carne', min: 1, max: 2 },
          { resource: 'escamas', min: 1, max: 2 },
        ],
      },
    ],
    boss: {
      id: 'jacare-gigante', name: 'Jacare-Acu Gigante', hp: 150, damage: 20,
      drops: [
        { resource: 'carne', min: 8, max: 10 },
        { resource: 'escamas', min: 6, max: 8 },
        { resource: 'dentes', min: 2, max: 3 },
      ],
      mechanic: 'Rabada em area — esquivar para os lados',
    },
  },

  // FASE 2 — Igapo (Floresta Alagada)
  {
    id: 1,
    name: 'Igapo',
    environment: 'Arvores submersas, raizes aereas, agua escura, neblina',
    difficulty: 'Facil',
    unlockCost: 200,
    requiredBoss: 'jacare-gigante',
    bgColor: 0x1a3a2a,
    animals: [
      {
        id: 'sapo-cururu', name: 'Sapo-Cururu', hp: 15, damage: 5,
        drops: [{ resource: 'veneno', min: 1, max: 1 }],
      },
      {
        id: 'ariranha', name: 'Ariranha', hp: 35, damage: 10,
        drops: [
          { resource: 'couro', min: 1, max: 2 },
          { resource: 'carne', min: 1, max: 2 },
        ],
      },
      {
        id: 'sucuri-jovem', name: 'Sucuri Jovem', hp: 60, damage: 15,
        drops: [
          { resource: 'couro', min: 2, max: 3 },
          { resource: 'carne', min: 3, max: 4 },
        ],
      },
    ],
    boss: {
      id: 'sucuri-gigante', name: 'Sucuri Gigante', hp: 300, damage: 35,
      drops: [
        { resource: 'couro', min: 4, max: 5 },
        { resource: 'carne', min: 12, max: 15 },
        { resource: 'escamas', min: 8, max: 10 },
      ],
      mechanic: 'Enrola o jogador — apertar rapido pra escapar',
    },
  },

  // FASE 3 — Floresta Densa
  {
    id: 2,
    name: 'Floresta Densa',
    environment: 'Copas fechadas, pouca luz, cipós, cogumelos',
    difficulty: 'Medio',
    unlockCost: 500,
    requiredBoss: 'sucuri-gigante',
    bgColor: 0x0f2e0f,
    animals: [
      {
        id: 'macaco-aranha', name: 'Macaco-Aranha', hp: 30, damage: 12,
        drops: [
          { resource: 'carne', min: 1, max: 1 },
          { resource: 'penas', min: 1, max: 1 },
        ],
      },
      {
        id: 'caranguejeira', name: 'Aranha-Caranguejeira', hp: 45, damage: 18,
        drops: [
          { resource: 'veneno', min: 2, max: 3 },
          { resource: 'seda', min: 1, max: 2 },
        ],
      },
      {
        id: 'jaguatirica', name: 'Jaguatirica', hp: 80, damage: 22,
        drops: [
          { resource: 'couro', min: 3, max: 4 },
          { resource: 'carne', min: 2, max: 3 },
        ],
      },
    ],
    boss: {
      id: 'harpia', name: 'Harpia (Gaviao-Real)', hp: 500, damage: 45,
      drops: [
        { resource: 'penas', min: 6, max: 8 },
        { resource: 'dentes', min: 3, max: 4 },
        { resource: 'carne', min: 6, max: 8 },
      ],
      mechanic: 'Mergulho aereo — janela curta pra contra-atacar',
    },
  },

  // FASE 4 — Rio Profundo
  {
    id: 3,
    name: 'Rio Profundo',
    environment: 'Rio largo e caudaloso, corredeiras, pedras',
    difficulty: 'Medio',
    unlockCost: 1200,
    requiredBoss: 'harpia',
    bgColor: 0x0a2a3a,
    animals: [
      {
        id: 'pirarucu', name: 'Pirarucu', hp: 70, damage: 15,
        drops: [
          { resource: 'carne', min: 4, max: 5 },
          { resource: 'escamas', min: 3, max: 4 },
        ],
      },
      {
        id: 'poraque', name: 'Poraque (Enguia Eletrica)', hp: 50, damage: 30,
        drops: [
          { resource: 'carne', min: 1, max: 2 },
          { resource: 'veneno', min: 1, max: 2 },
        ],
      },
      {
        id: 'boto', name: 'Boto-Vermelho', hp: 90, damage: 20,
        drops: [
          { resource: 'couro', min: 2, max: 3 },
          { resource: 'carne', min: 2, max: 3 },
        ],
      },
    ],
    boss: {
      id: 'cardume-piranhas', name: 'Cardume de Piranhas-Vermelhas', hp: 700, damage: 50,
      drops: [
        { resource: 'carne', min: 15, max: 20 },
        { resource: 'dentes', min: 8, max: 10 },
        { resource: 'escamas', min: 12, max: 15 },
      ],
      mechanic: 'Enxame — precisa usar ataques em area',
    },
  },

  // FASE 5 — Pantano Sombrio
  {
    id: 4,
    name: 'Pantano Sombrio',
    environment: 'Aguas paradas, lodo, raizes retorcidas, mosquitos',
    difficulty: 'Dificil',
    unlockCost: 3000,
    requiredBoss: 'cardume-piranhas',
    bgColor: 0x1a1a0a,
    animals: [
      {
        id: 'surucucu', name: 'Surucucu', hp: 80, damage: 35,
        drops: [
          { resource: 'veneno', min: 2, max: 3 },
          { resource: 'couro', min: 1, max: 2 },
        ],
      },
      {
        id: 'jacare-adulto', name: 'Jacare-Acu Adulto', hp: 120, damage: 28,
        drops: [
          { resource: 'couro', min: 3, max: 4 },
          { resource: 'dentes', min: 2, max: 3 },
          { resource: 'carne', min: 4, max: 5 },
        ],
      },
      {
        id: 'onca-parda', name: 'Onca-Parda', hp: 150, damage: 40,
        drops: [
          { resource: 'couro', min: 1, max: 2 },
          { resource: 'carne', min: 3, max: 4 },
          { resource: 'dentes', min: 1, max: 2 },
        ],
      },
    ],
    boss: {
      id: 'cobra-grande', name: 'Cobra Grande', hp: 1200, damage: 65,
      drops: [
        { resource: 'escamas', min: 8, max: 10 },
        { resource: 'veneno', min: 4, max: 5 },
        { resource: 'couro', min: 2, max: 3 },
      ],
      mechanic: 'Mergulha no pantano e ataca de surpresa — observar bolhas',
    },
  },

  // FASE 6 — Serra da Floresta
  {
    id: 5,
    name: 'Serra da Floresta',
    environment: 'Terreno elevado, cachoeiras, neblina, cavernas',
    difficulty: 'Dificil',
    unlockCost: 7000,
    requiredBoss: 'cobra-grande',
    bgColor: 0x2a3a2a,
    animals: [
      {
        id: 'galo-da-serra', name: 'Galo-da-Serra', hp: 40, damage: 15,
        drops: [{ resource: 'penas', min: 4, max: 5 }],
      },
      {
        id: 'queixada', name: 'Queixada (Bando)', hp: 100, damage: 35,
        drops: [
          { resource: 'carne', min: 5, max: 6 },
          { resource: 'couro', min: 2, max: 3 },
          { resource: 'dentes', min: 1, max: 2 },
        ],
      },
      {
        id: 'sucuarana', name: 'Sucuarana', hp: 180, damage: 45,
        drops: [
          { resource: 'couro', min: 1, max: 2 },
          { resource: 'carne', min: 4, max: 5 },
          { resource: 'dentes', min: 2, max: 3 },
        ],
      },
    ],
    boss: {
      id: 'aguia-real', name: 'Aguia-Real da Serra', hp: 1800, damage: 80,
      drops: [
        { resource: 'penas', min: 6, max: 8 },
        { resource: 'dentes', min: 3, max: 4 },
      ],
      mechanic: 'Correntes de vento — esconder atras de rochas',
    },
  },

  // FASE 7 — Cavernas Ancestrais
  {
    id: 6,
    name: 'Cavernas Ancestrais',
    environment: 'Cavernas profundas, pinturas rupestres, rios subterraneos, cristais',
    difficulty: 'Muito Dificil',
    unlockCost: 15000,
    requiredBoss: 'aguia-real',
    bgColor: 0x0a0a1a,
    animals: [
      {
        id: 'morcego-vampiro', name: 'Morcego-Vampiro (Bando)', hp: 60, damage: 25,
        drops: [
          { resource: 'dentes', min: 1, max: 2 },
          { resource: 'couro', min: 2, max: 3 },
        ],
      },
      {
        id: 'tatu-canastra', name: 'Tatu-Canastra', hp: 140, damage: 30,
        drops: [
          { resource: 'escamas', min: 2, max: 3 },
          { resource: 'carne', min: 3, max: 4 },
        ],
      },
      {
        id: 'jararacussu', name: 'Jararacussu', hp: 160, damage: 55,
        drops: [
          { resource: 'veneno', min: 3, max: 4 },
          { resource: 'couro', min: 2, max: 3 },
          { resource: 'dentes', min: 1, max: 2 },
        ],
      },
    ],
    boss: {
      id: 'preguica-gigante', name: 'Preguica-Gigante', hp: 2500, damage: 90,
      drops: [
        { resource: 'dentes', min: 5, max: 6 },
        { resource: 'couro', min: 4, max: 5 },
        { resource: 'carne', min: 6, max: 8 },
      ],
      mechanic: 'Lenta mas defesa absurda — atacar por tras',
    },
  },

  // FASE 8 — Coracao da Selva
  {
    id: 7,
    name: 'Coracao da Selva',
    environment: 'Floresta virgem, arvores gigantes, biodiversidade extrema',
    difficulty: 'Muito Dificil',
    unlockCost: 30000,
    requiredBoss: 'preguica-gigante',
    bgColor: 0x0a2a0a,
    animals: [
      {
        id: 'tucandeira', name: 'Tucandeira (Bando)', hp: 100, damage: 40,
        drops: [
          { resource: 'dentes', min: 3, max: 4 },
          { resource: 'veneno', min: 1, max: 2 },
        ],
      },
      {
        id: 'anta', name: 'Anta', hp: 200, damage: 35,
        drops: [
          { resource: 'carne', min: 6, max: 8 },
          { resource: 'couro', min: 3, max: 4 },
        ],
      },
      {
        id: 'onca-jovem', name: 'Onca-Pintada Jovem', hp: 250, damage: 60,
        drops: [
          { resource: 'couro', min: 2, max: 3 },
          { resource: 'dentes', min: 2, max: 3 },
          { resource: 'carne', min: 5, max: 6 },
        ],
      },
    ],
    boss: {
      id: 'onca-alfa', name: 'Onca-Pintada Alfa', hp: 4000, damage: 120,
      drops: [
        { resource: 'couro', min: 4, max: 5 },
        { resource: 'dentes', min: 3, max: 4 },
        { resource: 'carne', min: 8, max: 10 },
      ],
      mechanic: 'Camuflagem + rugido atordoante — 3 fases',
    },
  },

  // FASE 9 — Rio Negro Misterioso
  {
    id: 8,
    name: 'Rio Negro Misterioso',
    environment: 'Aguas negras, bioluminescencia, noite eterna, neblina',
    difficulty: 'Extremo',
    unlockCost: 60000,
    requiredBoss: 'onca-alfa',
    bgColor: 0x050510,
    animals: [
      {
        id: 'candiru', name: 'Candiru Gigante', hp: 120, damage: 50,
        drops: [
          { resource: 'dentes', min: 2, max: 3 },
          { resource: 'veneno', min: 1, max: 2 },
        ],
      },
      {
        id: 'poraque-ancestral', name: 'Poraque Ancestral', hp: 200, damage: 70,
        drops: [
          { resource: 'veneno', min: 2, max: 3 },
          { resource: 'carne', min: 3, max: 4 },
        ],
      },
      {
        id: 'jacare-negro', name: 'Jacare-Negro', hp: 300, damage: 65,
        drops: [
          { resource: 'escamas', min: 4, max: 5 },
          { resource: 'couro', min: 2, max: 3 },
          { resource: 'dentes', min: 3, max: 4 },
        ],
      },
    ],
    boss: {
      id: 'boto-encantado', name: 'Boto Encantado', hp: 6000, damage: 140,
      drops: [
        { resource: 'escamas', min: 6, max: 8 },
        { resource: 'veneno', min: 4, max: 5 },
        { resource: 'couro', min: 2, max: 3 },
      ],
      mechanic: 'Transforma em humano — cria ilusoes, identificar o real',
    },
  },

  // FASE 10 — Territorio do Mapinguari
  {
    id: 9,
    name: 'Territorio do Mapinguari',
    environment: 'Regiao proibida, arvores retorcidas, nevoeiro verde, ruinas, energia mistica',
    difficulty: 'Lendario',
    unlockCost: 120000,
    requiredBoss: 'boto-encantado',
    bgColor: 0x0a1a0a,
    animals: [
      {
        id: 'boiuna', name: 'Boiuna (Cobra de Fogo)', hp: 350, damage: 80,
        drops: [
          { resource: 'escamas', min: 4, max: 5 },
          { resource: 'veneno', min: 2, max: 3 },
        ],
      },
      {
        id: 'curupira', name: 'Curupira', hp: 400, damage: 90,
        drops: [
          { resource: 'penas', min: 3, max: 4 },
          { resource: 'ervas', min: 3, max: 5 },
        ],
      },
      {
        id: 'matinta-perera', name: 'Matinta-Perera', hp: 300, damage: 100,
        drops: [
          { resource: 'penas', min: 5, max: 6 },
          { resource: 'veneno', min: 2, max: 3 },
        ],
      },
    ],
    boss: {
      id: 'mapinguari', name: 'Mapinguari — Guardiao da Amazonia', hp: 12000, damage: 200,
      drops: [
        { resource: 'couro', min: 4, max: 5 },
        { resource: 'dentes', min: 2, max: 3 },
        { resource: 'carne', min: 8, max: 10 },
        { resource: 'escamas', min: 6, max: 8 },
      ],
      mechanic: '3 fases: corpo a corpo → invoca aliados → furioso com veneno',
    },
  },
];
