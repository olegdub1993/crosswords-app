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

const difficulties = {
  easy: { label: 'Легкий', order: 0 },
  medium: { label: 'Середній', order: 1 },
  hard: { label: 'Складний', order: 2 },
};

type ThemeBadge = { title: string; starterIds: readonly [string, string, string, string, string] };

const themes = [
  { id: 'nature', title: 'Природа', color: 'mint', glyph: 'Л',
    badge: { title: 'Натураліст', starterIds: ['forest', 'forest-animals', 'wildflowers', 'by-the-water', 'trees'] } },
  { id: 'food', title: 'Смаки', color: 'peach', glyph: 'Ї',
    badge: { title: 'Гурман', starterIds: ['table', 'morning', 'garden', 'dessert', 'ukrainian-table'] } },
  { id: 'travel', title: 'Подорожі', color: 'sky', glyph: 'М',
    badge: { title: 'Мандрівник', starterIds: ['road', 'station', 'city-walk', 'mountain-trip', 'sea-trip'] } },
  { id: 'home', title: 'Затишок', color: 'yellow', glyph: 'Ґ',
    badge: { title: 'Майстер затишку', starterIds: ['home', 'kitchen', 'living-room', 'handmade', 'houseplants'] } },
  { id: 'weather', title: 'Погода', color: 'lilac', glyph: 'Д',
    badge: { title: 'Метеоролог', starterIds: ['weather', 'forecast', 'winter-weather', 'rainstorm', 'seasons'] } },
  { id: 'science', title: 'Наука', color: 'sky', glyph: 'Н',
    badge: { title: 'Науковець', starterIds: ['space', 'chemistry', 'physics', 'biology', 'mathematics'] } },
  { id: 'sport', title: 'Спорт', color: 'mint', glyph: 'С',
    badge: { title: 'Спортсмен', starterIds: ['football', 'court', 'athletics', 'water-sport', 'winter-sport'] } },
  { id: 'history', title: 'Історія України', color: 'yellow', glyph: 'І',
    badge: { title: 'Знавець історії України', starterIds: ['princely-era', 'cossack-era', 'symbols', 'historic-places', 'historical-sources'] } },
  { id: 'music', title: 'Музика', color: 'lilac', glyph: '♫',
    badge: { title: 'Меломан', starterIds: ['instruments', 'notation', 'on-stage', 'voice', 'studio'] } },
  { id: 'cinema', title: 'Кіно', color: 'peach', glyph: 'К',
    badge: { title: 'Кінознавець', starterIds: ['on-set', 'genres', 'editing', 'theater', 'story'] } },
] as const satisfies readonly { id: string; title: string; color: Color; glyph: string; badge: ThemeBadge }[];

export type CollectionId = (typeof themes)[number]['id'];
export type EarnedBadge = { collectionId: CollectionId; title: string };

export const cellKey = (row: number, col: number) => row + '-' + col;

function makePuzzle(data: (typeof source)[number]) {
  const theme = themes.find(item => item.id === data.collectionId);
  if (!theme) throw new Error('Unknown collection for puzzle ' + data.id);
  if (!Object.hasOwn(difficulties, data.difficulty)) throw new Error('Unknown difficulty for puzzle ' + data.id);
  const difficulty = difficulties[data.difficulty as keyof typeof difficulties];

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
    id: data.id, title: data.title, collectionId: theme.id, category: theme.title, color: theme.color, difficulty,
    cells, rows, cols, words: [...words.filter(word => word.direction === 'across'), ...words.filter(word => word.direction === 'down')],
  };
}

export const puzzles = source.map(makePuzzle);
export type Puzzle = (typeof puzzles)[number];

export const collections = themes.map(theme => ({
  ...theme,
  puzzles: puzzles.filter(puzzle => puzzle.collectionId === theme.id).sort((a, b) => a.difficulty.order - b.difficulty.order),
}));

export type Collection = (typeof collections)[number];

export function dailyPuzzle(date: Date) {
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;
  return puzzles[((day % puzzles.length) + puzzles.length) % puzzles.length];
}

export type Progress = {
  letters: Record<string, string>;
  revealed: string[];
  lastPlayed?: number;
  complete?: boolean;
};

export type SavedProgress = Record<string, Progress>;

export const emptyProgress: Progress = { letters: {}, revealed: [] };

export function findSolvedWords(puzzle: Puzzle, progress: Progress) {
  return puzzle.words.filter(word => word.cells.every(key => progress.letters[key] === puzzle.cells[key].letter));
}

export function isPuzzleComplete(puzzle: Puzzle, progress?: Progress) {
  return !!progress && (progress.complete === true || findSolvedWords(puzzle, progress).length === puzzle.words.length);
}

export function earnedBadge(collection: Collection, progress: SavedProgress): EarnedBadge | undefined {
  if (collection.badge.starterIds.every(id => progress[id]?.complete)) {
    return { collectionId: collection.id, title: collection.badge.title };
  }
}

export function getCollectionProgress(collection: Collection, progress: SavedProgress) {
  let completed = 0;
  let firstUnsolved: Puzzle | undefined;
  let mostRecent: Puzzle | undefined;
  let lastPlayed = 0;

  for (const puzzle of collection.puzzles) {
    const saved = progress[puzzle.id];
    if (isPuzzleComplete(puzzle, saved)) {
      completed++;
      continue;
    }
    firstUnsolved ??= puzzle;
    const order = saved?.lastPlayed ?? 0;
    if (order > lastPlayed) {
      mostRecent = puzzle;
      lastPlayed = order;
    }
  }

  return { completed, resume: mostRecent ?? firstUnsolved, badge: earnedBadge(collection, progress) };
}

export function readProgress(raw: string | null) {
  const result: SavedProgress = {};
  if (!raw) return result;
  const saved = JSON.parse(raw);
  if (!saved || typeof saved !== 'object') return result;
  // Legacy saves inserted each puzzle on its first edit and kept that order.
  const legacyOrder = new Map(Object.keys(saved).map((id, index) => [id, index + 1]));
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
    const lastPlayed = Number.isSafeInteger(entry.lastPlayed) && entry.lastPlayed > 0
      ? entry.lastPlayed
      : Object.keys(letters).length > 0 ? legacyOrder.get(puzzle.id) : undefined;
    const progress: Progress = { letters, revealed, lastPlayed, complete: entry.complete === true };
    progress.complete = isPuzzleComplete(puzzle, progress);
    result[puzzle.id] = progress;
  }
  return result;
}
