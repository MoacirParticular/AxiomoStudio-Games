export interface NPC {
  id: string;
  name: string;
  age: number;
  role: string;
  description: string;
  appearance: string;
  catchPhrase: string;
  unlockPhase: number; // indice da fase
  station: 'fogueira' | 'bancada' | 'caldeirao' | 'mercado' | 'pesca' | 'combate';
  processSpeed: number; // multiplicador base de velocidade
}

export const NPCS: NPC[] = [
  {
    id: 'iara',
    name: 'Iara',
    age: 55,
    role: 'Cozinheira',
    description: 'Avo de Cauã. Cozinheira lendaria da regiao, conhecida pelo tucunare assado.',
    appearance: 'Mulher robusta, cabelo grisalho preso num coque, vestido florido, avental manchado de carvao, colher de pau na mao.',
    catchPhrase: 'Menino, traz essa carne que eu transformo em ouro!',
    unlockPhase: 0,
    station: 'fogueira',
    processSpeed: 1.0,
  },
  {
    id: 'marina',
    name: 'Marina',
    age: 30,
    role: 'Comerciante',
    description: 'Biologa de Manaus que largou a carreira academica para empreender no turismo ecologico.',
    appearance: 'Mulher bonita de pele clara queimada de sol, cabelo castanho cacheado, camiseta regata azul, short jeans, chinelo, oculos de sol na cabeca, caderno na mao.',
    catchPhrase: 'Turista paga o triplo se voce souber contar a historia!',
    unlockPhase: 1,
    station: 'mercado',
    processSpeed: 1.0,
  },
  {
    id: 'tiago',
    name: 'Tiago',
    age: 40,
    role: 'Artesao',
    description: 'Artesao indigena mestre em trabalhar com materiais da floresta.',
    appearance: 'Homem magro e forte, sem camisa, calca de linho, varios colares no pescoco, maos calejadas, cabelo longo preso.',
    catchPhrase: 'Cada peca conta uma historia da floresta.',
    unlockPhase: 2,
    station: 'bancada',
    processSpeed: 1.0,
  },
  {
    id: 'bento',
    name: 'Bento',
    age: 60,
    role: 'Pescador',
    description: 'Pescador mais antigo da regiao. Conhece cada curva do rio.',
    appearance: 'Senhor baixo e atarracado, pele curtida de sol, bigode grosso, chapeu de palha furado, camisa aberta, calca arregacada, descalco.',
    catchPhrase: 'Esse rio tem mais segredo que agua.',
    unlockPhase: 3,
    station: 'pesca',
    processSpeed: 1.0,
  },
  {
    id: 'raoni',
    name: 'Raoni',
    age: 70,
    role: 'Curandeiro',
    description: 'Paje de uma tribo vizinha. Detentor de conhecimentos ancestrais sobre plantas medicinais.',
    appearance: 'Idoso de pele muito escura, corpo pintado com jenipapo, cocar pequeno, cajado de madeira, bolsa de ervas pendurada.',
    catchPhrase: 'A floresta cura tudo, basta saber ouvir.',
    unlockPhase: 4,
    station: 'caldeirao',
    processSpeed: 1.0,
  },
  {
    id: 'yara',
    name: 'Yara',
    age: 22,
    role: 'Rastreadora',
    description: 'Guerreira da tribo de Raoni. Melhor rastreadora da floresta.',
    appearance: 'Jovem indigena, atletica, pinturas faciais vermelhas, top de couro, saia de fibra, arco nas costas, descalca, cabelo longo e liso.',
    catchPhrase: 'Eu sinto o cheiro da onca a um rio de distancia.',
    unlockPhase: 6,
    station: 'combate',
    processSpeed: 1.5,
  },
];

export const MAIN_CHARACTER = {
  id: 'caua',
  name: 'Cauã',
  age: 25,
  role: 'Cacador',
  description: 'Jovem ribeirinho criado pela avo nas margens do Rio Solimoes. Aprendeu a cacar e pescar desde crianca.',
  appearance: 'Pele morena, cabelo preto curto, corpo atletico. Bermuda cargo verde-escuro, colete de couro marrom sobre camiseta bege, botas de borracha preta, faca na cintura, chapeu de palha.',
  specialAbility: 'Olho de Aguia — detecta animais escondidos na vegetacao',
};
