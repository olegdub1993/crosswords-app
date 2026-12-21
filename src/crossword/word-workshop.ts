import { albumProgress, allStampCollections, type AnagramWords } from '@/anagrams/album';
import { getExhibitionProgress } from '@/vowels/gallery';
import { vowelExhibitions } from '@/vowels/gallery-catalog';

import { isPuzzleComplete, puzzles, type SavedProgress } from './puzzles';

export const workshopTitle = 'Словесна майстерня';

export type WorkshopCounts = { crosswords: number; anagrams: number; vowels: number };

export const workshopRanks = [
  { id: 'reader', title: 'Читач', requirements: { crosswords: 3, anagrams: 2, vowels: 2 } },
  { id: 'contributor', title: 'Дописувач', requirements: { crosswords: 7, anagrams: 5, vowels: 5 } },
  { id: 'storyteller', title: 'Оповідач', requirements: { crosswords: 12, anagrams: 9, vowels: 9 } },
  { id: 'author', title: 'Автор', requirements: { crosswords: 20, anagrams: 14, vowels: 14 } },
  { id: 'essayist', title: 'Нарисовець', requirements: { crosswords: 30, anagrams: 21, vowels: 21 } },
  { id: 'columnist', title: 'Колумніст', requirements: { crosswords: 42, anagrams: 29, vowels: 29 } },
  { id: 'reviewer', title: 'Оглядач', requirements: { crosswords: 58, anagrams: 40, vowels: 40 } },
  { id: 'publicist', title: 'Публіцист', requirements: { crosswords: 80, anagrams: 55, vowels: 55 } },
  { id: 'proofreader', title: 'Коректор', requirements: { crosswords: 110, anagrams: 75, vowels: 75 } },
  { id: 'editor', title: 'Редактор', requirements: { crosswords: 145, anagrams: 100, vowels: 100 } },
  { id: 'compiler', title: 'Укладач', requirements: { crosswords: 190, anagrams: 130, vowels: 130 } },
  { id: 'publisher', title: 'Видавець', requirements: { crosswords: 240, anagrams: 165, vowels: 165 } },
  { id: 'chronicler', title: 'Літописець', requirements: { crosswords: 300, anagrams: 210, vowels: 210 } },
  { id: 'dictionary-maker', title: 'Словникар', requirements: { crosswords: 370, anagrams: 255, vowels: 255 } },
  { id: 'lexicographer', title: 'Лексикограф', requirements: { crosswords: 440, anagrams: 300, vowels: 300 } },
] as const satisfies readonly { id: string; title: string; requirements: WorkshopCounts }[];

export type WorkshopRank = (typeof workshopRanks)[number];

type WorkshopProgress = { progress: SavedProgress; anagramWords: AnagramWords };

export function getNewWorkshopRank(previous: WorkshopProgress, next: WorkshopProgress) {
  const before = getWorkshopStanding(previous.progress, previous.anagramWords);
  const after = getWorkshopStanding(next.progress, next.anagramWords);
  return after.earned > before.earned ? after.current : undefined;
}

export function getWorkshopStanding(progress: SavedProgress, anagramWords: AnagramWords) {
  const counts: WorkshopCounts = {
    crosswords: puzzles.filter(puzzle => isPuzzleComplete(puzzle, progress[puzzle.id])).length,
    anagrams: albumProgress(anagramWords, allStampCollections).completed,
    vowels: vowelExhibitions.reduce(
      (total, exhibition) => total + getExhibitionProgress(exhibition, progress).completed, 0,
    ),
  };

  const firstIncomplete = workshopRanks.findIndex(({ requirements }) =>
    counts.crosswords < requirements.crosswords ||
    counts.anagrams < requirements.anagrams ||
    counts.vowels < requirements.vowels,
  );
  const earned = firstIncomplete === -1 ? workshopRanks.length : firstIncomplete;

  return {
    counts,
    earned,
    current: earned === 0 ? undefined : workshopRanks[earned - 1],
    next: workshopRanks.at(earned),
  };
}
