type Task = { id: string };
type PuzzleCollection<T extends Task> = {
  id: string;
  title: string;
  tasks: readonly T[];
};

export const vowelCollections: readonly PuzzleCollection<Task>[] = [
  {
    id: 'vowels-starter',
    title: 'Стартова добірка',
    tasks: [{ id: 'vowels-garden' }, { id: 'vowels-kitchen' }, { id: 'vowels-weather' }],
  },
];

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

export function formatPuzzleProgress({ completed, total }: { completed: number; total: number }) {
  return `${completed} з ${total}`;
}
