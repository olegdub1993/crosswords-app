import atticCatalog from './attic-puzzles.json';
import carpathianCatalog from './carpathian-puzzles.json';
import cityCatalog from './stamp-puzzles.json';

type Entry = {
  id: string;
  answer: string;
  clue: string;
  letters: string;
  row: number;
  col: number;
  direction: 'across' | 'down';
};

export type AnagramWord = Entry & { number: number; cells: string[] };
type Cell = { key: string; letter: string; number?: number; wordIds: string[] };
export type Anagram = { id: string; words: AnagramWord[]; grid: (Cell | undefined)[][] };

type Level = { id: string; size?: number; entries: Entry[] };
const legacyLevels: Level[] = [
  { id: 'kvitka', entries: [
    { id: 'kvitka', answer: 'КВІТКА', letters: 'ТІВККА', row: 2, col: 0, direction: 'across', clue: 'Росте на клумбі й має пелюстки.' },
    { id: 'kit', answer: 'КІТ', letters: 'ТКІ', row: 2, col: 0, direction: 'down', clue: 'Домашній улюбленець, який муркоче.' },
    { id: 'akt', answer: 'АКТ', letters: 'ТАК', row: 0, col: 3, direction: 'down', clue: 'Документ, який засвідчує певний факт.' },
    { id: 'mak', answer: 'МАК', letters: 'КМА', row: 1, col: 5, direction: 'down', clue: 'Квітка, насіння якої додають до куті.' },
  ] },
  { id: 'lymon', entries: [
    { id: 'lymon', answer: 'ЛИМОН', letters: 'МНЛОИ', row: 3, col: 0, direction: 'across', clue: 'Кислий жовтий плід, скибку якого кладуть у чай.' },
    { id: 'mlyn', answer: 'МЛИН', letters: 'НМЛИ', row: 2, col: 0, direction: 'down', clue: 'Споруда, де зерно перемелюють на борошно.' },
    { id: 'mylo', answer: 'МИЛО', letters: 'ЛОМИ', row: 0, col: 3, direction: 'down', clue: 'Засіб, яким миють руки.' },
  ] },
  { id: 'kometa', entries: [
    { id: 'kometa', answer: 'КОМЕТА', letters: 'ТОАКЕМ', row: 2, col: 0, direction: 'across', clue: 'Небесне тіло, у якого поблизу Сонця з’являється хвіст.' },
    { id: 'koma', answer: 'КОМА', letters: 'МОАК', row: 2, col: 0, direction: 'down', clue: 'Розділовий знак, яким відокремлюють елементи переліку.' },
    { id: 'med', answer: 'МЕД', letters: 'ДМЕ', row: 2, col: 2, direction: 'down', clue: 'Солодкий продукт, який виробляють бджоли.' },
    { id: 'meta', answer: 'МЕТА', letters: 'АТМЕ', row: 0, col: 4, direction: 'down', clue: 'Те, до чого прагнуть.' },
  ] },
  { id: 'hitara', entries: [
    { id: 'hitara', answer: 'ГІТАРА', letters: 'РАГТАІ', row: 3, col: 0, direction: 'across', clue: 'Струнний інструмент, на якому зазвичай шість струн.' },
    { id: 'hra', answer: 'ГРА', letters: 'АРГ', row: 3, col: 0, direction: 'down', clue: 'Розвага з правилами й метою.' },
    { id: 'hart', answer: 'ГАРТ', letters: 'РТАГ', row: 0, col: 2, direction: 'down', clue: 'Витривалість і міцність характеру.' },
    { id: 'rih', answer: 'РІГ', letters: 'ГРІ', row: 3, col: 4, direction: 'down', clue: 'Твердий виріст на голові бика.' },
  ] },
  { id: 'dnipro', entries: [
    { id: 'dnipro', answer: 'ДНІПРО', letters: 'ПНОДРІ', row: 3, col: 0, direction: 'across', clue: 'Річка, на якій стоїть Київ.' },
    { id: 'dron', answer: 'ДРОН', letters: 'НДОР', row: 0, col: 1, direction: 'down', clue: 'Безпілотний літальний апарат.' },
    { id: 'rid', answer: 'РІД', letters: 'ДРІ', row: 3, col: 4, direction: 'down', clue: 'Родина як ланцюжок поколінь.' },
  ] },
];

export const legacyAnagramIds = legacyLevels.map(level => level.id);

export function anagramGridSize({ grid }: Anagram) {
  return `${grid.length} × ${grid[0].length}`;
}

function shuffleLetters(answer: string, id: string) {
  const letters = [...answer];
  let seed = 0;
  for (const letter of id + answer) seed = (Math.imul(31, seed) + letter.charCodeAt(0)) >>> 0;
  for (let index = letters.length - 1; index > 0; index--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const other = seed % (index + 1);
    [letters[index], letters[other]] = [letters[other], letters[index]];
  }
  if (letters.join('') === answer) {
    const other = letters.findIndex(letter => letter !== letters[0]);
    if (other > 0) [letters[0], letters[other]] = [letters[other], letters[0]];
  }
  return letters.join('');
}

type PuzzleCatalog = {
  clues: Readonly<Record<string, string>>;
  levels: { id: string; size: number; entries: (string | number)[][]; tiles?: Readonly<Record<string, string>> }[];
};

function catalogLevels({ clues, levels }: PuzzleCatalog): Level[] {
  return levels.map(({ id, size, entries, tiles }) => ({
    id, size,
    entries: (entries as [string, number, number, Entry['direction']][]).map(([answer, row, col, direction]) => ({
      id: `${row}-${col}-${direction}`, answer, row, col, direction, clue: clues[answer], letters: tiles?.[answer] ?? shuffleLetters(answer, id),
    })),
  }));
}

function buildAnagram({ id, entries, size = 0 }: Level): Anagram {
  const starts = new Map<string, number>();
  for (const { row, col } of [...entries].sort((left, right) => left.row - right.row || left.col - right.col)) {
    const key = `${row}-${col}`;
    if (!starts.has(key)) starts.set(key, starts.size + 1);
  }

  const cells = new Map<string, Cell>();
  let rows = 0;
  let cols = 0;
  const words = entries.map(entry => {
    const wordCells = Array.from(entry.answer, (letter, offset) => {
      const row = entry.row + (entry.direction === 'down' ? offset : 0);
      const col = entry.col + (entry.direction === 'across' ? offset : 0);
      const key = `${row}-${col}`;
      const cell = cells.get(key) ?? { key, letter, number: starts.get(key), wordIds: [] };
      if (cell.letter !== letter) throw new Error(`Invalid anagram crossing in ${id} at ${key}`);
      cell.wordIds.push(entry.id);
      cells.set(key, cell);
      rows = Math.max(rows, row + 1);
      cols = Math.max(cols, col + 1);
      return key;
    });
    return { ...entry, number: starts.get(wordCells[0])!, cells: wordCells };
  });

  const grid = Array.from({ length: Math.max(rows, size) }, (_, row) =>
    Array.from({ length: Math.max(cols, size) }, (_, col) => cells.get(`${row}-${col}`)),
  );
  return { id, words, grid };
}

export const cityAnagrams = [...legacyLevels, ...catalogLevels(cityCatalog)].map(buildAnagram);
export const atticAnagrams = catalogLevels(atticCatalog).map(buildAnagram);
export const carpathianAnagrams = catalogLevels(carpathianCatalog).map(buildAnagram);
export const anagrams: readonly Anagram[] = [...cityAnagrams, ...atticAnagrams, ...carpathianAnagrams];
