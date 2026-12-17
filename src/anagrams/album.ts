import { anagrams, type Anagram } from './data';

export const anagramModeTitle = 'Анаграми';
export const anagramAlbumTitle = 'Альбом марок';
export const anagramSeriesTitle = 'Місто після заходу';

const stamps = [
  { id: 'printshop', title: 'Вікно друкарні' },
  { id: 'square', title: 'Ліхтарі площі' },
  { id: 'cafe', title: 'Тиха кав’ярня' },
  { id: 'tram', title: 'Нічний трамвай' },
  { id: 'roofs', title: 'Дахи міста' },
  { id: 'clock', title: 'Годинник на вежі' },
  { id: 'cinema', title: 'Кіно опівночі' },
  { id: 'bridge', title: 'Міст над рікою' },
  { id: 'train', title: 'Останній потяг' },
  { id: 'dawn', title: 'Місто на світанку' },
] as const;

export type StampId = (typeof stamps)[number]['id'];
const puzzlesPerCollection = 10;

export const stampCollections = stamps.map((stamp, index) => ({
  ...stamp, order: index + 1,
  puzzles: anagrams.slice(index * puzzlesPerCollection, (index + 1) * puzzlesPerCollection),
}));
export type StampCollection = (typeof stampCollections)[number];

export const stampAlbums = [
  { id: 'city-after-dark', title: anagramSeriesTitle, collections: stampCollections },
] as const;
export const stampSketchPages = 5;

export type AnagramWords = Readonly<Partial<Record<string, readonly string[]>>>;

export function isAnagramComplete(anagram: Anagram, solvedWords: AnagramWords) {
  const solved = solvedWords[anagram.id];
  return solved !== undefined && anagram.words.every(word => solved.includes(word.id));
}

export function stampProgress(collection: StampCollection, solvedWords: AnagramWords) {
  const completed = collection.puzzles.filter(puzzle => isAnagramComplete(puzzle, solvedWords)).length;
  const total = collection.puzzles.length;
  return { completed, total, earned: completed === total };
}

export const sectionUnlockPages = 6;

export type SectionLock = {
  completed: number;
  prerequisite: StampCollection;
  prerequisiteLocked: boolean;
};

export type AlbumSection = ReturnType<typeof stampProgress> & {
  collection: StampCollection;
  lock?: SectionLock;
};

export function albumSections(solvedWords: AnagramWords): AlbumSection[] {
  const sections: AlbumSection[] = [];
  for (const collection of stampCollections) {
    const prerequisite = collection.order === 3 && sections[0].completed >= sections[1].completed
      ? sections[0] : sections.at(-1);
    const lock = collection.order > 2 && prerequisite && (prerequisite.lock || prerequisite.completed < sectionUnlockPages)
      ? {
          completed: Math.min(prerequisite.completed, sectionUnlockPages),
          prerequisite: prerequisite.collection,
          prerequisiteLocked: !!prerequisite.lock,
        }
      : undefined;
    sections.push({ collection, ...stampProgress(collection, solvedWords), lock });
  }
  return sections;
}

export function albumProgress(solvedWords: AnagramWords, collections: readonly StampCollection[] = stampCollections) {
  return collections.reduce((album, collection) => {
    const status = stampProgress(collection, solvedWords);
    return {
      completed: album.completed + status.completed,
      total: album.total + status.total,
      earned: album.earned + Number(status.earned),
    };
  }, { completed: 0, total: 0, earned: 0 });
}

export function findAnagramInAlbum(id: string | undefined) {
  for (const collection of stampCollections) {
    const index = collection.puzzles.findIndex(puzzle => puzzle.id === id);
    if (index !== -1) return { collection, index, anagram: collection.puzzles[index] };
  }
}
