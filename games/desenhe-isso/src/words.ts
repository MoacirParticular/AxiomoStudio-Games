// ─── Banco de palavras — Desenhe Isso ───────────────────────────────────────
// Organizado por dificuldade. Palavras em PT-BR e EN.
// ─────────────────────────────────────────────────────────────────────────────

export type Difficulty = 'facil' | 'medio' | 'dificil';
export type Lang = 'pt-BR' | 'en';

// Palavras como pares [pt-BR, en]
const WORD_PAIRS: Record<Difficulty, [string, string][]> = {
  facil: [
    ['gato', 'cat'],
    ['cachorro', 'dog'],
    ['casa', 'house'],
    ['sol', 'sun'],
    ['arvore', 'tree'],
    ['flor', 'flower'],
    ['peixe', 'fish'],
    ['carro', 'car'],
    ['lua', 'moon'],
    ['estrela', 'star'],
    ['barco', 'boat'],
    ['bola', 'ball'],
    ['chapeu', 'hat'],
    ['coelho', 'rabbit'],
    ['passaro', 'bird'],
    ['maca', 'apple'],
    ['banana', 'banana'],
    ['coração', 'heart'],
    ['olho', 'eye'],
    ['mão', 'hand'],
    ['pizza', 'pizza'],
    ['sorvete', 'ice cream'],
    ['arvore', 'tree'],
    ['borboleta', 'butterfly'],
    ['cobra', 'snake'],
  ],
  medio: [
    ['guitarra', 'guitar'],
    ['foguete', 'rocket'],
    ['bicicleta', 'bicycle'],
    ['castelo', 'castle'],
    ['montanha', 'mountain'],
    ['aviao', 'airplane'],
    ['computador', 'computer'],
    ['telefone', 'phone'],
    ['geladeira', 'fridge'],
    ['elefante', 'elephant'],
    ['girafа', 'giraffe'],
    ['cogumelo', 'mushroom'],
    ['arco-iris', 'rainbow'],
    ['farol', 'lighthouse'],
    ['violino', 'violin'],
    ['abacaxi', 'pineapple'],
    ['dinossauro', 'dinosaur'],
    ['tartaruga', 'turtle'],
    ['coruja', 'owl'],
    ['espada', 'sword'],
    ['guarda-chuva', 'umbrella'],
    ['telescopio', 'telescope'],
    ['relampago', 'lightning'],
    ['palhaço', 'clown'],
    ['tartaruga', 'turtle'],
  ],
  dificil: [
    ['democracia', 'democracy'],
    ['saudade', 'longing'],
    ['liberdade', 'freedom'],
    ['esperança', 'hope'],
    ['solidão', 'loneliness'],
    ['tempo', 'time'],
    ['infinito', 'infinity'],
    ['pensamento', 'thought'],
    ['sonho', 'dream'],
    ['paz', 'peace'],
    ['justiça', 'justice'],
    ['amor', 'love'],
    ['felicidade', 'happiness'],
    ['medo', 'fear'],
    ['coragem', 'courage'],
    ['sabedoria', 'wisdom'],
    ['caos', 'chaos'],
    ['harmonia', 'harmony'],
    ['destino', 'destiny'],
    ['magia', 'magic'],
  ],
};

/** Retorna a palavra na língua correta. */
export function getWordForLang(pair: [string, string], lang: Lang): string {
  return lang === 'en' ? pair[1] : pair[0];
}

/** Sorteia uma palavra aleatória de uma dificuldade, sem repetir nas últimas N rodadas. */
export function getRandomWord(difficulty: Difficulty, usedWords: Set<string>, lang: Lang): string {
  const pairs = WORD_PAIRS[difficulty];
  const available = pairs.filter(p => !usedWords.has(p[0]));
  const pool = available.length > 0 ? available : pairs;
  const pair = pool[Math.floor(Math.random() * pool.length)];
  return getWordForLang(pair, lang);
}

/** Retorna a palavra em PT-BR (usada como chave canônica para a IA). */
export function getCanonicalWord(word: string, difficulty: Difficulty): string {
  const pairs = WORD_PAIRS[difficulty];
  const found = pairs.find(p => p[0] === word || p[1] === word);
  return found ? found[0] : word;
}

export { WORD_PAIRS };
