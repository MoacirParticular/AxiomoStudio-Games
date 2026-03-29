// ─── Mini Gartic — Lista de palavras para desenhar ───────────────────────────

export const WORDS_PT: string[] = [
  // Animais
  'gato', 'cachorro', 'cavalo', 'elefante', 'girafa', 'leão', 'tigre', 'urso', 'macaco', 'cobra',
  'peixe', 'tubarão', 'golfinho', 'baleia', 'coelho', 'rato', 'porco', 'vaca', 'galinha', 'pato',
  'coruja', 'águia', 'papagaio', 'tartaruga', 'jacaré', 'sapo', 'borboleta', 'abelha', 'formiga',
  'dinossauro', 'dragão', 'unicórnio', 'pinguim', 'flamingo', 'lobo', 'raposa', 'zebra', 'rinoceronte',

  // Objetos do dia a dia
  'casa', 'carro', 'bicicleta', 'avião', 'barco', 'trem', 'ônibus', 'moto', 'bola', 'livro',
  'cadeira', 'mesa', 'cama', 'porta', 'janela', 'telefone', 'televisão', 'relógio', 'chave', 'faca',
  'garfo', 'colher', 'prato', 'copo', 'garrafa', 'lâmpada', 'chapéu', 'sapato', 'camisa', 'mochila',
  'guarda-chuva', 'óculos', 'câmera', 'tesoura', 'martelo', 'escada', 'espelho', 'vela', 'balão',

  // Comida
  'pizza', 'bolo', 'sorvete', 'hambúrguer', 'maçã', 'banana', 'laranja', 'morango', 'uva', 'melancia',
  'cenoura', 'batata', 'tomate', 'brócolis', 'milho', 'pão', 'queijo', 'ovo', 'frango', 'sushi',
  'macarrão', 'salada', 'sanduíche', 'pipoca', 'chocolate', 'donut', 'biscoito', 'suco', 'café',

  // Natureza
  'árvore', 'flor', 'montanha', 'rio', 'praia', 'sol', 'lua', 'estrela', 'nuvem', 'chuva',
  'fogo', 'gelo', 'neve', 'vulcão', 'arco-íris', 'ilha', 'cachoeira', 'floresta', 'deserto', 'mar',
  'cogumelo', 'folha', 'semente', 'cactus', 'palmeira',

  // Pessoas e ações
  'médico', 'policial', 'astronauta', 'pirata', 'cowboy', 'mago', 'herói', 'fantasma',
  'dançar', 'correr', 'nadar', 'voar', 'comer', 'dormir', 'ler', 'cantar', 'chorar', 'jogar',

  // Outros
  'guitarra', 'piano', 'tambor', 'castelo', 'espada', 'escudo', 'foguete', 'robô', 'máscara',
  'presente', 'festa', 'mapa', 'tesouro', 'âncora', 'coroa', 'diamante', 'coração', 'raio',
];

export function getRandomWord(): string {
  return WORDS_PT[Math.floor(Math.random() * WORDS_PT.length)];
}

/** Retorna dicas: primeiro e último caractere revelados, resto são underscores */
export function getWordHint(word: string, revealAll = false): string {
  if (revealAll) return word;
  return word
    .split('')
    .map((c, i) => {
      if (c === ' ' || c === '-') return c;
      if (i === 0 || i === word.length - 1) return c;
      return '_';
    })
    .join('\u200A'); // thin space between chars
}

/** Normaliza texto: lowercase, sem acento, sem espaços extras */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim();
}

export function checkGuess(guess: string, word: string): boolean {
  return normalize(guess) === normalize(word);
}
