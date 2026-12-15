import source from './puzzles.json';
import silverSource from './silver-puzzles.json';
import goldSource from './gold-puzzles.json';
import starterIds from './league-starters.json';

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

const leagueDefinitions = [
  { id: 'bronze', title: 'Бронзова ліга', goalLabel: '', size: 8, medal: 'Бронзова медаль' },
  { id: 'silver', title: 'Срібна ліга', goalLabel: 'До Срібної ліги', size: 10, medal: 'Срібна медаль' },
  { id: 'gold', title: 'Золота ліга', goalLabel: 'До Золотої ліги', size: 12, medal: 'Золота медаль' },
] as const;

type LeagueDefinition = (typeof leagueDefinitions)[number];
export type LeagueId = LeagueDefinition['id'];
export type EarnedMedal = { leagueId: LeagueId; title: string };
export const leagueUnlockCount = 15;

const catalogs: Record<LeagueId, typeof source> = { bronze: source, silver: silverSource, gold: goldSource };

export const cellKey = (row: number, col: number) => row + '-' + col;

function makePuzzle(data: (typeof source)[number], league: LeagueDefinition) {
  const theme = themes.find(item => item.id === data.collectionId);
  if (!theme) throw new Error('Unknown collection for puzzle ' + data.id);
  if (!Object.hasOwn(difficulties, data.difficulty)) throw new Error('Unknown difficulty for puzzle ' + data.id);
  const difficulty = difficulties[data.difficulty as keyof typeof difficulties];

  const cells: Record<string, Cell> = {};
  const numbers = new Map<string, number>();
  const words: Word[] = [];
  const { size } = league;
  for (const entry of [...data.entries].sort((a, b) => a.row - b.row || a.col - b.col)) {
    const start = cellKey(entry.row, entry.col);
    const number = numbers.get(start) ?? numbers.size + 1;
    numbers.set(start, number);
    const direction = entry.direction as Direction;
    const word: Word = { ...entry, direction, number, id: number + '-' + direction, cells: [] };
    words.push(word);
    Array.from(word.answer).forEach((letter, index) => {
      const row = entry.row + (direction === 'down' ? index : 0);
      const col = entry.col + (direction === 'across' ? index : 0);
      if (row < 0 || col < 0 || row >= size || col >= size) throw new Error('Cell outside league grid for ' + data.id);
      const key = cellKey(row, col);
      const cell = cells[key] ?? (cells[key] = { key, letter, words: [] });
      if (index === 0) cell.number = number;
      cell.words.push(word);
      word.cells.push(key);
    });
  }
  return {
    id: data.id, title: data.title, collectionId: theme.id, category: theme.title, color: theme.color, difficulty, leagueId: league.id,
    cells, rows: size, cols: size, words: [...words.filter(word => word.direction === 'across'), ...words.filter(word => word.direction === 'down')],
  };
}

export type Puzzle = ReturnType<typeof makePuzzle>;

function groupCollections(catalog: Puzzle[]) {
  return themes.map(theme => ({
    ...theme,
    puzzles: catalog.filter(puzzle => puzzle.collectionId === theme.id).sort((a, b) => a.difficulty.order - b.difficulty.order),
  }));
}

export const leagues = leagueDefinitions.map(league => {
  const catalog = catalogs[league.id].map(puzzle => makePuzzle(puzzle, league));
  return { ...league, starterIds: starterIds[league.id], puzzles: catalog, collections: groupCollections(catalog) };
});
export type League = (typeof leagues)[number];

export const puzzles = leagues.flatMap(league => league.puzzles);
export const collections = groupCollections(puzzles);
export type Collection = (typeof collections)[number];

export function dailyPuzzle(date: Date, progress: SavedProgress = {}) {
  const available = new Set(getLeaguesProgress(progress).filter(standing => standing.unlocked).map(standing => standing.league.id));
  const candidates = puzzles.filter(puzzle => available.has(puzzle.leagueId));
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;
  return candidates[((day % candidates.length) + candidates.length) % candidates.length];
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

export function earnedMedal(league: League, progress: SavedProgress): EarnedMedal | undefined {
  if (league.starterIds.every(id => progress[id]?.complete)) {
    return { leagueId: league.id, title: league.medal };
  }
}

export function getLeaguesProgress(progress: SavedProgress) {
  let previousCompleted = 0;
  let previousUnlocked = true;
  return leagues.map((league, index) => {
    const prerequisite = previousCompleted;
    const completed = league.puzzles.filter(puzzle => isPuzzleComplete(puzzle, progress[puzzle.id])).length;
    const unlocked = index === 0 || (previousUnlocked && prerequisite >= leagueUnlockCount);
    previousCompleted = completed;
    previousUnlocked = unlocked;
    const starterCompleted = league.starterIds.filter(id => progress[id]?.complete).length;
    return { league, prerequisite, completed, starterCompleted, unlocked, medal: earnedMedal(league, progress) };
  });
}

export type LeagueProgress = ReturnType<typeof getLeaguesProgress>[number];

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
