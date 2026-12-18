import { findVowelPuzzle, isPuzzleComplete, type SavedProgress } from '@/crossword/puzzles';

import { vowelExhibitions, type ExhibitId, type VowelExhibition } from './gallery-catalog';

export const exhibitUnlockCount = 6;

export function getExhibitionProgress(exhibition: VowelExhibition, progress: SavedProgress) {
  const exhibits = exhibition.exhibits.map(exhibit => {
    const puzzles = exhibit.puzzles.map(({ id }) => {
      const puzzle = findVowelPuzzle(id);
      if (!puzzle) throw new Error(`Missing gallery crossword ${id}`);
      return puzzle;
    });
    const completed = puzzles.filter(puzzle => isPuzzleComplete(puzzle, progress[puzzle.id])).length;
    return { ...exhibit, puzzles, completed, total: puzzles.length, earned: completed === puzzles.length };
  });

  const sections = exhibits.map((exhibit, index) => {
    if (index < 2 || exhibit.completed > 0) return { ...exhibit, lock: undefined };
    const previous = exhibits[index - 1];
    const prerequisite = index === 2 && exhibits[0].completed > previous.completed ? exhibits[0] : previous;
    return { ...exhibit, lock: prerequisite.completed >= exhibitUnlockCount ? undefined : {
      completed: prerequisite.completed,
      title: prerequisite.title,
      eitherStarter: index === 2,
    } };
  });

  return {
    sections,
    completed: sections.reduce((sum, section) => sum + section.completed, 0),
    total: sections.reduce((sum, section) => sum + section.total, 0),
    earned: sections.filter(section => section.earned).length,
  };
}

export type ExhibitProgress = ReturnType<typeof getExhibitionProgress>['sections'][number];

export const exhibitionByExhibit = new Map<ExhibitId, VowelExhibition>(
  vowelExhibitions.flatMap(exhibition => exhibition.exhibits.map(exhibit => [exhibit.id, exhibition] as const)),
);

export const exhibitByVowelPuzzle = new Map<string, ExhibitId>(
  vowelExhibitions.flatMap(exhibition => exhibition.exhibits.flatMap(exhibit => exhibit.puzzles.map(
    puzzle => [puzzle.id, exhibit.id] as const,
  ))),
);
