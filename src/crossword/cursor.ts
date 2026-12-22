import { findSolvedWords, type PlayablePuzzle, type Progress } from './puzzles';

export function resolveCursor(puzzle: PlayablePuzzle, progress: Progress, advance = false) {
  const solved = findSolvedWords(puzzle, progress);
  const locked = new Set([...progress.revealed, ...solved.flatMap(word => word.cells)]);
  const open = puzzle.words.filter(word => !solved.includes(word));
  const current = puzzle.words.find(word => word.id === progress.cursor?.wordId);
  const activeWord = current && open.includes(current) ? current
    : open.find(word => current && word.cells.some(key => current.cells.includes(key)))
      ?? open[0] ?? puzzle.words[0];
  const cells = activeWord.cells.filter(key => !locked.has(key));
  const key = progress.cursor?.key;
  let selected = cells.find(cell => !progress.letters[cell]) ?? cells[0] ?? activeWord.cells[0];
  if (current === activeWord && key && cells.includes(key)) {
    if (!advance) selected = key;
    else {
      const after = cells.slice(cells.indexOf(key) + 1);
      selected = after.find(cell => !progress.letters[cell])
        ?? cells.find(cell => !progress.letters[cell]) ?? after[0] ?? key;
    }
  }
  return { activeWord, selected, solved, locked };
}
