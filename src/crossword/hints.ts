import { isPuzzleComplete, type PlayablePuzzle, type Progress, type Word } from './puzzles';

export type HintKind = 'random' | 'cell' | 'word';

function usedFreeRandomHint(progress: Progress) {
  return progress.freeRandomHintUsed ?? (progress.revealed.length > 0);
}

export function getHintCost(kind: HintKind, progress: Progress) {
  switch (kind) {
    case 'random': return usedFreeRandomHint(progress) ? 1 : 0;
    case 'cell': return 2;
    case 'word': return 5;
  }
}

export function getRevealableCells(puzzle: PlayablePuzzle, word: Word, progress: Progress) {
  return word.cells.filter(key => !progress.revealed.includes(key) && progress.letters[key] !== puzzle.cells[key].letter);
}

export function prepareHint(puzzle: PlayablePuzzle, progress: Progress, kind: HintKind, wordId: string, selected: string) {
  const word = puzzle.words.find(item => item.id === wordId);
  if (!word || isPuzzleComplete(puzzle, progress)) return;
  const available = getRevealableCells(puzzle, word, progress);
  if (!available.length || (kind === 'cell' && !available.includes(selected))) return;
  const keys = kind === 'word' ? available
    : [kind === 'cell' ? selected : available[Math.floor(Math.random() * available.length)]];
  const letters = { ...progress.letters };
  for (const key of keys) letters[key] = puzzle.cells[key].letter;
  return {
    keys,
    cost: getHintCost(kind, progress),
    value: {
      letters,
      revealed: [...progress.revealed, ...keys],
      freeRandomHintUsed: kind === 'random' || usedFreeRandomHint(progress),
    },
  };
}
