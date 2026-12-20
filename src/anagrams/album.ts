import { atticAnagrams, carpathianAnagrams, cityAnagrams, type Anagram } from './data';

export const anagramModeTitle = 'Анаграми';
const cityStamps = [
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

const atticStamps = [
  { id: 'attic-suitcase', title: 'Валіза' },
  { id: 'attic-camera', title: 'Фотоапарат' },
  { id: 'attic-radio', title: 'Радіо' },
  { id: 'attic-typewriter', title: 'Друкарська машинка' },
  { id: 'attic-cassette', title: 'Касета' },
  { id: 'attic-globe', title: 'Глобус' },
  { id: 'attic-binoculars', title: 'Бінокль' },
  { id: 'attic-sewing', title: 'Швейна машинка' },
  { id: 'attic-gramophone', title: 'Патефон' },
  { id: 'attic-chest', title: 'Скриня' },
] as const;

const carpathianStamps = [
  { id: 'carpathians-signpost', title: 'Вказівник' },
  { id: 'carpathians-footbridge', title: 'Підвісний міст' },
  { id: 'carpathians-waterfall', title: 'Водоспад' },
  { id: 'carpathians-hut', title: 'Колиба' },
  { id: 'carpathians-trembita', title: 'Трембіта' },
  { id: 'carpathians-meadow', title: 'Полонина' },
  { id: 'carpathians-flock', title: 'Отара' },
  { id: 'carpathians-lake', title: 'Гірське озеро' },
  { id: 'carpathians-tent', title: 'Намет' },
  { id: 'carpathians-summit', title: 'Вершина' },
] as const;

export type StampId = (typeof cityStamps | typeof atticStamps | typeof carpathianStamps)[number]['id'];
const puzzlesPerCollection = 10;

function makeCollections(stamps: readonly { id: StampId; title: string }[], puzzles: readonly Anagram[]) {
  return stamps.map((stamp, index) => ({
    ...stamp, order: index + 1,
    puzzles: puzzles.slice(index * puzzlesPerCollection, (index + 1) * puzzlesPerCollection),
  }));
}

export const stampCollections = makeCollections(cityStamps, cityAnagrams);
export type StampCollection = (typeof stampCollections)[number];

export const stampAlbums = [
  {
    id: 'city-after-dark',
    title: 'Місто після заходу',
    completionHint: 'Пройди всі розділи колекції, щоб відкрити панораму міста.',
    collections: stampCollections,
  },
  {
    id: 'attic-finds',
    title: 'Знахідки на горищі',
    completionHint: 'Пройди всі розділи колекції, щоб відкрити ілюстрацію горища.',
    collections: makeCollections(atticStamps, atticAnagrams),
  },
  {
    id: 'carpathian-trails',
    title: 'Стежками Карпат',
    completionHint: 'Пройди всі розділи колекції, щоб відкрити панораму Карпат.',
    collections: makeCollections(carpathianStamps, carpathianAnagrams),
  },
] as const;

export type StampAlbum = (typeof stampAlbums)[number];
export const allStampCollections = stampAlbums.flatMap(album => album.collections);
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

export function albumSections(solvedWords: AnagramWords, collections: readonly StampCollection[] = stampCollections): AlbumSection[] {
  const sections: AlbumSection[] = [];
  for (const collection of collections) {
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
  for (const album of stampAlbums) {
    for (const collection of album.collections) {
      const index = collection.puzzles.findIndex(puzzle => puzzle.id === id);
      if (index !== -1) return { album, collection, index, anagram: collection.puzzles[index] };
    }
  }
}

export function findStampSection(id: string, solvedWords: AnagramWords) {
  for (const album of stampAlbums) {
    const collection = album.collections.find(item => item.id === id);
    if (collection) return { album, section: albumSections(solvedWords, album.collections)[collection.order - 1] };
  }
}
