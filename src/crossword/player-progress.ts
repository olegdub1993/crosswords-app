import previousPoints from './previous-crossword-points.json';
import { getLeaguesProgress, isPuzzleComplete, leagues, puzzles, readSavedPuzzles, type LeagueId, type SavedProgress } from './puzzles';

const legacyUnlockCount = 15;
const previousSilverThreshold = 210;
const previousGoldThreshold = 360;
const historicalPoints: Readonly<Partial<Record<string, number>>> = previousPoints;
export const letterHintCost = 1;

export type PlayerProgress = {
  version: 5;
  progress: SavedProgress;
  retainedAccess: LeagueId[];
  coins: number;
};

export function newPlayerProgress(progress: SavedProgress = {}): PlayerProgress {
  return { version: 5, progress, retainedAccess: [], coins: 5 };
}

function readLegacyScores(value: unknown): SavedProgress {
  const progress = readSavedPuzzles(value);
  for (const puzzle of puzzles) {
    const saved = progress[puzzle.id];
    if (saved?.complete && saved.earnedPoints === undefined) {
      saved.earnedPoints = historicalPoints[puzzle.id] ?? puzzle.points;
    }
  }
  return progress;
}

export function readPlayerProgress(raw: string | null): PlayerProgress {
  if (!raw) return newPlayerProgress();
  const document = JSON.parse(raw);
  if ([2, 3, 4, 5].includes(document?.version)) {
    const progress = document.version === 5 ? readSavedPuzzles(document.progress) : readLegacyScores(document.progress);
    const access: unknown = document.retainedAccess;
    const retainedAccess = leagues.filter(league => Array.isArray(access) && access.includes(league.id)).map(league => league.id);
    if (document.version < 4) {
      const [bronze, silver] = getLeaguesProgress(progress, retainedAccess);
      const metOldSilverThreshold = document.version === 2 && bronze.points >= previousSilverThreshold;
      if (metOldSilverThreshold && !retainedAccess.includes('silver')) retainedAccess.push('silver');
      if ((silver.unlocked || metOldSilverThreshold) && silver.points >= previousGoldThreshold && !retainedAccess.includes('gold')) {
        retainedAccess.push('gold');
      }
    }
    const coins = Number.isSafeInteger(document.coins) && document.coins >= 0 ? document.coins : 0;
    return { version: 5, progress, retainedAccess, coins };
  }

  const progress = readLegacyScores(document);
  const retainedAccess: LeagueId[] = [];
  for (const [index, previous] of leagues.slice(0, -1).entries()) {
    const completed = previous.puzzles.filter(puzzle => isPuzzleComplete(puzzle, progress[puzzle.id])).length;
    if (completed < legacyUnlockCount) break;
    retainedAccess.push(leagues[index + 1].id);
  }
  return { ...newPlayerProgress(progress), retainedAccess };
}
