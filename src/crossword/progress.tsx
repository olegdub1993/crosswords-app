import { createContext, type PropsWithChildren, useCallback, useContext, useEffect, useRef, useState } from 'react';

import { collections, earnedBadge, earnedMedal, emptyProgress, isPuzzleComplete, leagues, readProgress, type EarnedBadge, type EarnedMedal, type Progress, type Puzzle, type SavedProgress } from './puzzles';
import { loadProgress, saveProgress } from './storage';

export type PuzzleAwards = { badge?: EarnedBadge; medal?: EarnedMedal };

const ProgressContext = createContext<{
  ready: boolean;
  error: boolean;
  progress: SavedProgress;
  visit: (puzzle: Puzzle) => void;
  update: (puzzle: Puzzle, value: Pick<Progress, 'letters' | 'revealed'>) => PuzzleAwards | undefined;
} | null>(null);

export function ProgressProvider({ children }: PropsWithChildren) {
  const current = useRef<SavedProgress>({});
  const lastPlayed = useRef(0);
  const [progress, setProgress] = useState<SavedProgress>({});
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    loadProgress().then(readProgress).then(value => {
      if (!active) return;
      current.current = value;
      lastPlayed.current = Object.values(value).reduce((latest, puzzle) => Math.max(latest, puzzle.lastPlayed ?? 0), 0);
      setProgress(value);
    }).catch(() => {
      if (active) setError(true);
    }).finally(() => {
      if (active) setReady(true);
    });
    return () => { active = false; };
  }, []);

  const persist = useCallback((next: SavedProgress) => {
    current.current = next;
    setProgress(next);
    try {
      saveProgress(JSON.stringify(next));
      setError(false);
    } catch {
      setError(true);
    }
  }, []);

  const visit = useCallback((puzzle: Puzzle) => {
    const saved = current.current[puzzle.id] ?? emptyProgress;
    if (isPuzzleComplete(puzzle, saved)) return;
    lastPlayed.current += 1;
    persist({ ...current.current, [puzzle.id]: { ...saved, lastPlayed: lastPlayed.current } });
  }, [persist]);

  function update(puzzle: Puzzle, value: Pick<Progress, 'letters' | 'revealed'>) {
    const previous = current.current;
    const saved = previous[puzzle.id] ?? emptyProgress;
    if (isPuzzleComplete(puzzle, saved)) return;
    const complete = isPuzzleComplete(puzzle, value);
    const next = { ...previous, [puzzle.id]: { ...saved, ...value, complete } };
    persist(next);

    if (complete) {
      const collection = collections.find(item => item.id === puzzle.collectionId);
      const league = leagues.find(item => item.id === puzzle.leagueId);
      const badge = collection && !earnedBadge(collection, previous) ? earnedBadge(collection, next) : undefined;
      const medal = league && !earnedMedal(league, previous) ? earnedMedal(league, next) : undefined;
      if (badge || medal) return { badge, medal };
    }
  }

  return <ProgressContext.Provider value={{ ready, error, progress, visit, update }}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const context = useContext(ProgressContext);
  if (!context) throw new Error('ProgressProvider is required.');
  return context;
}
