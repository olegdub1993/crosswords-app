import { createContext, type PropsWithChildren, useCallback, useContext, useEffect, useRef, useState } from 'react';

import { collections, earnedBadge, earnedMedal, emptyProgress, isPuzzleComplete, leagues, readProgress, type EarnedBadge, type EarnedMedal, type Progress, type Puzzle, type SavedProgress } from './puzzles';
import { loadProgress, saveProgress } from './storage';

export type PuzzleAwards = { badge?: EarnedBadge; medal?: EarnedMedal };

type ProgressSession = { progress: SavedProgress; lastPlayed: number };
type Preview = { title: string; progress: SavedProgress };

const ProgressContext = createContext<{
  ready: boolean;
  error: boolean;
  progress: SavedProgress;
  previewTitle: string | null;
  setPreview: (scenario: Preview | null) => void;
  visit: (puzzle: Puzzle) => void;
  update: (puzzle: Puzzle, value: Pick<Progress, 'letters' | 'revealed'>) => PuzzleAwards | undefined;
} | null>(null);

export function ProgressProvider({ children }: PropsWithChildren) {
  const live = useRef<ProgressSession>({ progress: {}, lastPlayed: 0 });
  const preview = useRef<ProgressSession | null>(null);
  const [previewTitle, setPreviewTitle] = useState<string | null>(null);
  const [progress, setProgress] = useState<SavedProgress>({});
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    loadProgress().then(readProgress).then(value => {
      if (!active) return;
      const lastPlayed = Object.values(value).reduce((latest, puzzle) => Math.max(latest, puzzle.lastPlayed ?? 0), 0);
      live.current = { progress: value, lastPlayed };
      if (!preview.current) setProgress(value);
    }).catch(() => {
      if (active) setError(true);
    }).finally(() => {
      if (active) setReady(true);
    });
    return () => { active = false; };
  }, []);

  const setPreview = useCallback((scenario: Preview | null) => {
    if (!__DEV__) return;
    preview.current = scenario ? { progress: scenario.progress, lastPlayed: 0 } : null;
    setPreviewTitle(scenario?.title ?? null);
    setProgress(preview.current?.progress ?? live.current.progress);
  }, []);

  const persist = useCallback((next: SavedProgress) => {
    const session = preview.current ?? live.current;
    session.progress = next;
    setProgress(next);
    if (preview.current) return;
    try {
      saveProgress(JSON.stringify(next));
      setError(false);
    } catch {
      setError(true);
    }
  }, []);

  const visit = useCallback((puzzle: Puzzle) => {
    const session = preview.current ?? live.current;
    const saved = session.progress[puzzle.id] ?? emptyProgress;
    if (isPuzzleComplete(puzzle, saved)) return;
    session.lastPlayed += 1;
    persist({ ...session.progress, [puzzle.id]: { ...saved, lastPlayed: session.lastPlayed } });
  }, [persist]);

  function update(puzzle: Puzzle, value: Pick<Progress, 'letters' | 'revealed'>) {
    const previous = (preview.current ?? live.current).progress;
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

  return <ProgressContext.Provider value={{ ready, error: previewTitle === null && error, progress, previewTitle, setPreview, visit, update }}>
    {children}
  </ProgressContext.Provider>;
}

export function useProgress() {
  const context = useContext(ProgressContext);
  if (!context) throw new Error('ProgressProvider is required.');
  return context;
}
