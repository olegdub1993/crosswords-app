export const anagramModeTitle = 'Анаграми';

type Task = { id: string };
type AnagramTask = Task & { wordIds: readonly string[] };
type PuzzleCollection<T extends Task> = {
  id: string;
  title: string;
  tasks: readonly T[];
};

// Append new collections with new IDs. Keep earlier requirements for earned badges.
export const anagramCollections: readonly PuzzleCollection<AnagramTask>[] = [
  {
    id: 'anagrams-starter',
    title: 'Стартова добірка',
    tasks: [
      { id: 'kvitka', wordIds: ['kvitka', 'kit', 'akt', 'mak'] },
      { id: 'lymon', wordIds: ['lymon', 'mlyn', 'mylo'] },
      { id: 'kometa', wordIds: ['kometa', 'koma', 'med', 'meta'] },
      { id: 'hitara', wordIds: ['hitara', 'hra', 'hart', 'rih'] },
      { id: 'dnipro', wordIds: ['dnipro', 'dron', 'rid'] },
    ],
  },
];

export const vowelCollections: readonly PuzzleCollection<Task>[] = [
  {
    id: 'vowels-starter',
    title: 'Стартова добірка',
    tasks: [{ id: 'vowels-garden' }, { id: 'vowels-kitchen' }, { id: 'vowels-weather' }],
  },
];

export const currentAnagramCollection = anagramCollections.at(-1)!;
export const currentVowelCollection = vowelCollections.at(-1)!;

export function getCollectionTasks<T extends Task>(collection: PuzzleCollection<Task>, catalog: readonly T[]) {
  const byId = new Map(catalog.map(item => [item.id, item]));
  return collection.tasks.map(({ id }) => {
    const item = byId.get(id);
    if (!item) throw new Error(`Missing puzzle ${id} in collection ${collection.id}`);
    return item;
  });
}

export function getPuzzleCollectionProgress<T extends Task>(
  collection: PuzzleCollection<T>, isComplete: (task: T) => boolean,
) {
  const total = collection.tasks.length;
  const completed = collection.tasks.filter(isComplete).length;
  return { total, completed, earned: total > 0 && completed === total };
}

export type SavedAnagramWords = ReadonlyMap<string, ReadonlySet<string>>;

export function getAnagramCollectionProgress(
  collection: PuzzleCollection<AnagramTask>, solvedWords: SavedAnagramWords,
) {
  return getPuzzleCollectionProgress(collection, ({ id, wordIds }) =>
    wordIds.every(wordId => solvedWords.get(id)?.has(wordId)),
  );
}

export function formatPuzzleProgress({ completed, total }: { completed: number; total: number }) {
  return `${completed} з ${total}`;
}
