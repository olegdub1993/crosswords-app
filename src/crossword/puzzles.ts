import { galleryVowelGrids } from '../vowels/gallery-catalog';

import source from './puzzles.json';
import silverSource from './silver-puzzles.json';
import goldSource from './gold-puzzles.json';
import masterSource from './master-puzzles.json';
import virtuosoSource from './virtuoso-puzzles.json';
import { currentVowelCollection, getCollectionTasks, getPuzzleCollectionProgress, vowelCollections } from './puzzle-collections';
import { vowelGrids } from './vowel-grid-data';

export const keyboard = ['ЙЦУКЕНГШЩЗХ', 'ФІВАПРОЛДЖЄ', 'ЯЧСМИТЬБЮЇҐ'] as const;
const alphabet = new Set(keyboard.join(''));
export const isLetter = (value: unknown): value is string =>
  typeof value === 'string' && alphabet.has(value);

type Direction = 'across' | 'down';
type CatalogPuzzle = (typeof source)[number] & { bonus?: boolean };
type Entry = CatalogPuzzle['entries'][number];
export type Word = Entry & { id: string; number: number; direction: Direction; cells: string[] };
export type Color =
  | 'mint' | 'peach' | 'sky' | 'yellow' | 'lilac'
  | 'aqua' | 'lime' | 'blue' | 'orchid' | 'rose' | 'apricot'
  | 'sand' | 'slate' | 'coral' | 'sage' | 'periwinkle';
export type Cell = { key: string; letter: string; number?: number; words: Word[] };

const difficulties = {
  easy: { label: 'Легкий', order: 0 },
  medium: { label: 'Середній', order: 1 },
  hard: { label: 'Складний', order: 2 },
};

type ThemeBadge = { title: string; legacyStarterIds: readonly string[] };

const themes = [
  { id: 'nature', title: 'Природа', color: 'mint',
    badge: { title: 'Натураліст', legacyStarterIds: ['forest', 'forest-animals', 'wildflowers', 'by-the-water', 'trees'] } },
  { id: 'food', title: 'Смаки', color: 'peach',
    badge: { title: 'Гурман', legacyStarterIds: ['table', 'morning', 'garden', 'dessert', 'ukrainian-table'] } },
  { id: 'travel', title: 'Подорожі', color: 'sky',
    badge: { title: 'Мандрівник', legacyStarterIds: ['road', 'station', 'city-walk', 'mountain-trip', 'sea-trip'] } },
  { id: 'home', title: 'Затишок', color: 'yellow',
    badge: { title: 'Майстер затишку', legacyStarterIds: ['home', 'kitchen', 'living-room', 'handmade', 'houseplants'] } },
  { id: 'weather', title: 'Погода', color: 'lilac',
    badge: { title: 'Метеоролог', legacyStarterIds: ['weather', 'forecast', 'winter-weather', 'rainstorm', 'seasons'] } },
  { id: 'science', title: 'Наука', color: 'aqua',
    badge: { title: 'Науковець', legacyStarterIds: ['space', 'chemistry', 'physics', 'biology', 'mathematics'] } },
  { id: 'sport', title: 'Спорт', color: 'lime',
    badge: { title: 'Спортсмен', legacyStarterIds: ['football', 'court', 'athletics', 'water-sport', 'winter-sport'] } },
  { id: 'history', title: 'Історія України', color: 'blue',
    badge: { title: 'Знавець історії України', legacyStarterIds: ['princely-era', 'cossack-era', 'symbols', 'historic-places', 'historical-sources'] } },
  { id: 'music', title: 'Музика', color: 'orchid',
    badge: { title: 'Меломан', legacyStarterIds: ['instruments', 'notation', 'on-stage', 'voice', 'studio'] } },
  { id: 'cinema', title: 'Кіно', color: 'rose',
    badge: { title: 'Кінознавець', legacyStarterIds: ['on-set', 'genres', 'editing', 'theater', 'story'] } },
  { id: 'traditions', title: 'Народні традиції', color: 'apricot',
    badge: { title: 'Знавець традицій', legacyStarterIds: [] } },
  { id: 'literature', title: 'Література', color: 'sand',
    badge: { title: 'Книголюб', legacyStarterIds: [] } },
  { id: 'architecture', title: 'Архітектура', color: 'slate',
    badge: { title: 'Знавець архітектури', legacyStarterIds: [] } },
  { id: 'art', title: 'Живопис і скульптура', color: 'coral',
    badge: { title: 'Знавець мистецтва', legacyStarterIds: [] } },
  { id: 'dialects', title: 'Діалекти України', color: 'sage',
    badge: { title: 'Знавець говірок', legacyStarterIds: [] } },
  { id: 'etymology', title: 'Походження слів', color: 'periwinkle',
    badge: { title: 'Дослідник слів', legacyStarterIds: [] } },
] as const satisfies readonly { id: string; title: string; color: Color; badge: ThemeBadge }[];

export type CollectionId = (typeof themes)[number]['id'];

const leagueDefinitions = [
  { id: 'bronze', title: 'Ліга учнів', name: 'учнів', tier: 'Учень', tone: 'peach', size: 8, medal: 'Медаль учня', basePoints: 10, pointsToUnlock: 0 },
  { id: 'silver', title: 'Ліга підмайстрів', name: 'підмайстрів', tier: 'Підмайстер', tone: 'sky', size: 10, medal: 'Медаль підмайстра', basePoints: 20, pointsToUnlock: 220 },
  { id: 'gold', title: 'Ліга знавців', name: 'знавців', tier: 'Знавець', tone: 'yellow', size: 12, medal: 'Медаль знавця', basePoints: 30, pointsToUnlock: 650 },
  { id: 'master', title: 'Ліга майстрів', name: 'майстрів', tier: 'Майстер', tone: 'mint', size: 12, medal: 'Медаль майстра', basePoints: 40, pointsToUnlock: 1350 },
  { id: 'virtuoso', title: 'Ліга віртуозів', name: 'віртуозів', tier: 'Віртуоз', tone: 'lilac', size: 12, medal: 'Медаль віртуоза', basePoints: 50, pointsToUnlock: 2240 },
] as const;

type LeagueDefinition = (typeof leagueDefinitions)[number];
export type LeagueId = LeagueDefinition['id'];
export type EarnedBadge = { collectionId: CollectionId; leagueId: LeagueId; title: string };
export type EarnedMedal = { leagueId: LeagueId; title: string };

const archivedSource = source.filter(puzzle => puzzle.collectionId === 'science' || puzzle.collectionId === 'history');
const archivedIds = new Set(archivedSource.map(puzzle => puzzle.id));
const catalogs: Record<LeagueId, CatalogPuzzle[]> = {
  bronze: source.filter(puzzle => !archivedIds.has(puzzle.id)),
  silver: silverSource,
  gold: goldSource,
  master: masterSource,
  virtuoso: virtuosoSource,
};

export const cellKey = (row: number, col: number) => row + '-' + col;

function makePuzzle(data: CatalogPuzzle, league: LeagueDefinition) {
  const theme = themes.find(item => item.id === data.collectionId);
  if (!theme) throw new Error('Unknown collection for puzzle ' + data.id);
  if (!Object.hasOwn(difficulties, data.difficulty)) throw new Error('Unknown difficulty for puzzle ' + data.id);
  const difficulty = difficulties[data.difficulty as keyof typeof difficulties];

  return {
    id: data.id, title: data.title, collectionId: theme.id, category: theme.title, color: theme.color, difficulty, leagueId: league.id,
    bonus: data.bonus === true,
    points: league.basePoints + 5 * difficulty.order,
    ...makeGrid(data.id, data.entries, league.size, league.size),
  };
}

function makeGrid(id: string, entries: readonly Entry[], rows: number, cols: number) {
  const cells: Record<string, Cell> = {};
  const numbers = new Map<string, number>();
  const words: Word[] = [];
  for (const entry of [...entries].sort((a, b) => a.row - b.row || a.col - b.col)) {
    const start = cellKey(entry.row, entry.col);
    const number = numbers.get(start) ?? numbers.size + 1;
    numbers.set(start, number);
    const direction = entry.direction as Direction;
    const word: Word = { ...entry, direction, number, id: number + '-' + direction, cells: [] };
    words.push(word);
    Array.from(word.answer).forEach((letter, index) => {
      const row = entry.row + (direction === 'down' ? index : 0);
      const col = entry.col + (direction === 'across' ? index : 0);
      if (row < 0 || col < 0 || row >= rows || col >= cols) throw new Error('Cell outside grid for ' + id);
      const key = cellKey(row, col);
      const cell = cells[key] ?? (cells[key] = { key, letter, words: [] });
      if (cell.letter !== letter) throw new Error('Conflicting letters at ' + key + ' in ' + id);
      if (index === 0) cell.number = number;
      cell.words.push(word);
      word.cells.push(key);
    });
  }
  return {
    cells, rows, cols, words: [...words.filter(word => word.direction === 'across'), ...words.filter(word => word.direction === 'down')],
  };
}

export type Puzzle = ReturnType<typeof makePuzzle>;

export function formatLetterCount(length: number) {
  return length + (length === 1 ? ' літера' : length <= 4 ? ' літери' : ' літер');
}

export const vowelModeTitle = 'Додай голосні';

const allVowelPuzzles = [...vowelGrids, ...galleryVowelGrids].map(({ id, title, color, rows, cols, entries }) => ({
  id, title, color,
  ...makeGrid(id, entries.map(entry => ({
    ...entry,
    clue: `${entry.answer.replace(/[АЕЄИІЇОУЮЯЬ]/g, '')} · ${formatLetterCount(entry.answer.length)}`,
  })), rows, cols),
}));

export const vowelPuzzles = getCollectionTasks(currentVowelCollection, allVowelPuzzles);
const vowelPuzzlesById = new Map<string, VowelPuzzle>(allVowelPuzzles.map(puzzle => [puzzle.id, puzzle]));
const badgeVowelTaskIds = new Set(vowelCollections.flatMap(collection => collection.tasks.map(task => task.id)));

export type VowelPuzzle = (typeof vowelPuzzles)[number];

export function findVowelPuzzle(id: string): VowelPuzzle | undefined {
  return vowelPuzzlesById.get(id);
}

export type PlayablePuzzle = Puzzle | VowelPuzzle;

function groupCollections(catalog: Puzzle[]) {
  return themes.map(theme => ({
    ...theme,
    puzzles: catalog.filter(puzzle => puzzle.collectionId === theme.id).sort((a, b) => a.difficulty.order - b.difficulty.order),
  })).filter(collection => collection.puzzles.length > 0);
}

function makeLeagueCollections(catalog: Puzzle[], leagueId: LeagueId) {
  return groupCollections(catalog).map(collection => ({
    ...collection,
    leagueId,
    badgePuzzleIds: collection.puzzles.map(puzzle => puzzle.id),
  }));
}

export const leagues = leagueDefinitions.map(league => {
  const catalog = catalogs[league.id].map(puzzle => makePuzzle(puzzle, league));
  return { ...league, starterIds: catalog.map(puzzle => puzzle.id), puzzles: catalog, collections: makeLeagueCollections(catalog, league.id) };
});
export type League = (typeof leagues)[number];
export type LeagueCollection = League['collections'][number];

export const puzzles = leagues.flatMap(league => league.puzzles);
export const archivedPuzzles = archivedSource.map(puzzle => makePuzzle(puzzle, leagueDefinitions[0]));
export const allCrosswords = [...puzzles, ...archivedPuzzles];
const archivedCollections = makeLeagueCollections(archivedPuzzles, 'bronze');
export const collections = groupCollections(puzzles);
export type Collection = (typeof collections)[number];

export function findBadgeCollection(league: League, id: CollectionId) {
  return league.collections.find(collection => collection.id === id)
    ?? (league.id === 'bronze' ? archivedCollections.find(collection => collection.id === id) : undefined);
}

export type DailyChoice = { day: number; id: string };

export function localDay(date: Date) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;
}

export function dailyPuzzle(date: Date, leagueProgress: LeagueProgress[], progress: SavedProgress = {}, pinned?: DailyChoice) {
  const available = new Set(leagueProgress.filter(standing => standing.unlocked).map(standing => standing.league.id));
  const day = localDay(date);
  const unlocked = puzzles.filter(puzzle => available.has(puzzle.leagueId));
  const current = pinned?.day === day && unlocked.find(puzzle => puzzle.id === pinned.id);
  if (current) return current;
  const remaining = unlocked.filter(puzzle => !isPuzzleComplete(puzzle, progress[puzzle.id]));
  const candidates = remaining.length ? remaining : unlocked;
  return candidates[((day % candidates.length) + candidates.length) % candidates.length];
}

export type Progress = {
  letters: Record<string, string>;
  revealed: string[];
  freeRandomHintUsed?: boolean;
  lastPlayed?: number;
  cursor?: { wordId: string; key: string };
  complete?: boolean;
  earnedPoints?: number;
};

export type SavedProgress = Record<string, Progress>;

export const emptyProgress: Progress = { letters: {}, revealed: [] };

export function findSolvedWords(puzzle: PlayablePuzzle, progress: Progress) {
  return puzzle.words.filter(word => word.cells.every(key => progress.letters[key] === puzzle.cells[key].letter));
}

export function isPuzzleComplete(puzzle: PlayablePuzzle, progress?: Progress) {
  return !!progress && (progress.complete === true || findSolvedWords(puzzle, progress).length === puzzle.words.length);
}

export function getVowelCollectionProgress(collection: (typeof vowelCollections)[number], progress: SavedProgress) {
  return getPuzzleCollectionProgress(collection, ({ id }) => {
    const puzzle = vowelPuzzlesById.get(id);
    return puzzle ? isPuzzleComplete(puzzle, progress[id]) : progress[id]?.complete === true;
  });
}

export function getBadgeProgress(collection: LeagueCollection, progress: SavedProgress) {
  const total = collection.badgePuzzleIds.length;
  const completed = collection.badgePuzzleIds.filter(id => progress[id]?.complete).length;
  return { total, completed, earned: total > 0 && completed === total };
}

export function earnedBadge(collection: LeagueCollection, progress: SavedProgress): EarnedBadge | undefined {
  if (getBadgeProgress(collection, progress).earned) {
    return { collectionId: collection.id, leagueId: collection.leagueId, title: collection.badge.title };
  }
}

export function earnedMedal(league: League, progress: SavedProgress, retainedMedals: readonly LeagueId[] = []): EarnedMedal | undefined {
  if (retainedMedals.includes(league.id) || league.starterIds.every(id => progress[id]?.complete)) {
    return { leagueId: league.id, title: league.medal };
  }
}

export function getLeaguesProgress(progress: SavedProgress, retainedAccess: readonly LeagueId[] = [], retainedMedals: readonly LeagueId[] = []) {
  let previousPoints = 0;
  let previousUnlocked = true;
  return leagues.map(league => {
    const prerequisite = previousPoints;
    const completedPuzzles = league.puzzles.filter(puzzle => isPuzzleComplete(puzzle, progress[puzzle.id]));
    const completed = completedPuzzles.length;
    const points = completedPuzzles.reduce((total, puzzle) => total + (progress[puzzle.id]?.earnedPoints ?? puzzle.points), 0);
    const unlocked = retainedAccess.includes(league.id) || (previousUnlocked && prerequisite >= league.pointsToUnlock);
    previousPoints = points;
    previousUnlocked = unlocked;
    const starterCompleted = league.starterIds.filter(id => progress[id]?.complete).length;
    return { league, prerequisite, completed, points, starterCompleted, unlocked, medal: earnedMedal(league, progress, retainedMedals) };
  });
}

export type LeagueProgress = ReturnType<typeof getLeaguesProgress>[number];

export function hasStarted(saved?: Progress) {
  return !!saved && Object.keys(saved.letters).length > 0;
}

export function getCollectionProgress(collection: LeagueCollection, progress: SavedProgress) {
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
    const order = hasStarted(saved) ? saved.lastPlayed ?? 1 : 0;
    if (order > lastPlayed) {
      mostRecent = puzzle;
      lastPlayed = order;
    }
  }

  return { completed, resume: mostRecent ?? firstUnsolved, badge: earnedBadge(collection, progress) };
}

export function readSavedPuzzles(value: unknown) {
  const result: SavedProgress = {};
  if (!value || typeof value !== 'object') return result;
  const saved = value as Record<string, Partial<Progress>>;
  // Legacy saves inserted each puzzle on its first edit and kept that order.
  const legacyOrder = new Map(Object.keys(saved).map((id, index) => [id, index + 1]));
  for (const puzzle of [...allCrosswords, ...allVowelPuzzles]) {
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
    const lastPlayed = typeof entry.lastPlayed === 'number' && Number.isSafeInteger(entry.lastPlayed) && entry.lastPlayed > 0
      ? entry.lastPlayed
      : Object.keys(letters).length > 0 ? legacyOrder.get(puzzle.id) : undefined;
    const freeRandomHintUsed = typeof entry.freeRandomHintUsed === 'boolean' ? entry.freeRandomHintUsed : revealed.length > 0;
    const progress: Progress = { letters, revealed, freeRandomHintUsed, lastPlayed, complete: entry.complete === true };
    if (entry.cursor && puzzle.words.some(word => word.id === entry.cursor?.wordId && word.cells.includes(entry.cursor.key))) {
      progress.cursor = { wordId: entry.cursor.wordId, key: entry.cursor.key };
    }
    progress.complete = isPuzzleComplete(puzzle, progress);
    if (progress.complete && typeof entry.earnedPoints === 'number' && Number.isSafeInteger(entry.earnedPoints) && entry.earnedPoints > 0) {
      progress.earnedPoints = entry.earnedPoints;
    }
    result[puzzle.id] = progress;
  }
  // Collectible badges still count completed tasks whose grids have retired.
  for (const id of badgeVowelTaskIds) {
    if (!result[id] && saved[id]?.complete === true) result[id] = { ...emptyProgress, complete: true };
  }
  return result;
}
