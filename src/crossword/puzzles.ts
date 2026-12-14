import source from './puzzles.json';

export const keyboard = ['ЙЦУКЕНГШЩЗХ', 'ФІВАПРОЛДЖЄ', 'ЯЧСМИТЬБЮЇҐ'] as const;
const alphabet = new Set(keyboard.join(''));
export const isLetter = (value: unknown): value is string =>
  typeof value === 'string' && alphabet.has(value);

type Direction = 'across' | 'down';
type Entry = (typeof source)[number]['entries'][number];
export type Word = Entry & { id: string; number: number; direction: Direction; cells: string[] };
export type Color = 'mint' | 'peach' | 'sky' | 'yellow' | 'lilac';
export type Cell = { key: string; letter: string; number?: number; words: Word[] };

const themes = [
  { id: 'nature', title: 'Природа', color: 'mint', glyph: 'Л' },
  { id: 'food', title: 'Смаки', color: 'peach', glyph: 'Ї' },
  { id: 'travel', title: 'Подорожі', color: 'sky', glyph: 'М' },
  { id: 'home', title: 'Затишок', color: 'yellow', glyph: 'Ґ' },
  { id: 'weather', title: 'Погода', color: 'lilac', glyph: 'Д' },
  { id: 'science', title: 'Наука', color: 'sky', glyph: 'Н' },
  { id: 'sport', title: 'Спорт', color: 'mint', glyph: 'С' },
  { id: 'history', title: 'Історія України', color: 'yellow', glyph: 'І' },
  { id: 'music', title: 'Музика', color: 'lilac', glyph: '♫' },
  { id: 'cinema', title: 'Кіно', color: 'peach', glyph: 'К' },
] as const satisfies readonly { id: string; title: string; color: Color; glyph: string }[];

export type CollectionId = (typeof themes)[number]['id'];

export const cellKey = (row: number, col: number) => row + '-' + col;

function makePuzzle(data: (typeof source)[number]) {
  const theme = themes.find(item => item.id === data.collectionId);
  if (!theme) throw new Error('Unknown collection for puzzle ' + data.id);

  const cells: Record<string, Cell> = {};
  const numbers = new Map<string, number>();
  const words: Word[] = [];
  const rows = Math.max(...data.entries.map(word => word.row + (word.direction === 'down' ? word.answer.length : 1)));
  const cols = Math.max(...data.entries.map(word => word.col + (word.direction === 'across' ? word.answer.length : 1)));
  for (const entry of [...data.entries].sort((a, b) => a.row - b.row || a.col - b.col)) {
    const start = cellKey(entry.row, entry.col);
    const number = numbers.get(start) ?? numbers.size + 1;
    numbers.set(start, number);
    const direction = entry.direction as Direction;
    const word: Word = { ...entry, direction, number, id: number + '-' + direction, cells: [] };
    words.push(word);
    Array.from(word.answer).forEach((letter, index) => {
      const key = cellKey(entry.row + (direction === 'down' ? index : 0), entry.col + (direction === 'across' ? index : 0));
      const cell = cells[key] ?? (cells[key] = { key, letter, words: [] });
      if (index === 0) cell.number = number;
      cell.words.push(word);
      word.cells.push(key);
    });
  }
  return {
    id: data.id, title: data.title, collectionId: theme.id, category: theme.title, color: theme.color,
    cells, rows, cols, words: [...words.filter(word => word.direction === 'across'), ...words.filter(word => word.direction === 'down')],
  };
}

export const puzzles = source.map(makePuzzle);
export type Puzzle = (typeof puzzles)[number];

export const collections = themes.map(theme => ({
  ...theme,
  puzzles: puzzles.filter(puzzle => puzzle.collectionId === theme.id),
}));

export type Collection = (typeof collections)[number];

export function dailyPuzzle(date: Date) {
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;
  return puzzles[((day % puzzles.length) + puzzles.length) % puzzles.length];
}

export type Progress = {
  letters: Record<string, string>;
  revealed: string[];
};

export const emptyProgress: Progress = { letters: {}, revealed: [] };

export function solvedWords(puzzle: Puzzle, progress: Progress) {
  return puzzle.words.filter(word => word.cells.every(key => progress.letters[key] === puzzle.cells[key].letter)).length;
}

export function readProgress(raw: string | null) {
  const result: Record<string, Progress> = {};
  if (!raw) return result;
  const saved = JSON.parse(raw);
  if (!saved || typeof saved !== 'object') return result;
  for (const puzzle of puzzles) {
    const entry = saved[puzzle.id];
    if (!entry || typeof entry !== 'object') continue;
    const letters: Progress['letters'] = {};
    for (const key of Object.keys(puzzle.cells)) {
      const letter = entry.letters?.[key];
      if (isLetter(letter)) letters[key] = letter;
    }
    const revealed = Object.keys(letters).filter(key =>
      Array.isArray(entry.revealed) && entry.revealed.includes(key) && letters[key] === puzzle.cells[key].letter,
    );
    result[puzzle.id] = { letters, revealed };
  }
  return result;
}
