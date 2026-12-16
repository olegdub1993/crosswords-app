import { hintPrices, type ChipWallet } from './chip-economy';
import { isPuzzleComplete, type PlayablePuzzle, type Progress, type Word } from './puzzles';

export type HintKind = 'random' | 'cell' | 'word';

function usedFreeRandomHint(progress: Progress) {
  return progress.freeRandomHintUsed ?? (progress.revealed.length > 0);
}

export function getHintOffer(kind: HintKind, progress: Progress, wallet: ChipWallet) {
  const free = kind === 'random' && !usedFreeRandomHint(progress);
  const usesStock = !free && wallet.hints[kind] > 0;
  return { cost: free || usesStock ? 0 : hintPrices[kind], free, usesStock };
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
    value: {
      letters,
      revealed: [...progress.revealed, ...keys],
      freeRandomHintUsed: kind === 'random' || usedFreeRandomHint(progress),
    },
  };
}
