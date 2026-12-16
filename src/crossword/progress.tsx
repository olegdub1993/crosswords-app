import { createContext, type PropsWithChildren, useCallback, useContext, useEffect, useRef, useState } from 'react';

import { prepareHint, type HintKind } from './hints';
import { newPlayerProgress, readPlayerProgress, type PlayerProgress } from './player-progress';
import { archivedPuzzles, earnedBadge, earnedMedal, emptyProgress, getLeaguesProgress, isPuzzleComplete, leagues, type CollectionId, type EarnedBadge, type EarnedMedal, type LeagueProgress, type PlayablePuzzle, type Progress, type Puzzle, type SavedProgress } from './puzzles';
import { loadProgress, saveProgress } from './storage';

export type PuzzleAwards = { points?: number; badge?: EarnedBadge; medal?: EarnedMedal };

type ProgressSession = { player: PlayerProgress; lastPlayed: number };
type Preview = { title: string; progress: SavedProgress };
type RevealResult = { status: 'revealed'; keys: string[]; awards?: PuzzleAwards } | { status: 'unchanged' | 'no-coins' | 'storage-error' };

const ProgressContext = createContext<{
  ready: boolean;
  error: boolean;
  progress: SavedProgress;
  leagueProgress: LeagueProgress[];
  legacyBadges: readonly CollectionId[];
  totalPoints: number;
  coins: number;
  previewTitle: string | null;
  setPreview: (scenario: Preview | null) => void;
  visit: (puzzle: PlayablePuzzle) => void;
  update: (puzzle: PlayablePuzzle, value: Pick<Progress, 'letters' | 'revealed'>) => PuzzleAwards | undefined;
  reveal: (puzzle: Puzzle, kind: HintKind, wordId: string, selected: string) => RevealResult;
} | null>(null);

export function ProgressProvider({ children }: PropsWithChildren) {
  const live = useRef<ProgressSession>({ player: newPlayerProgress(), lastPlayed: 0 });
  const preview = useRef<ProgressSession | null>(null);
  const [previewTitle, setPreviewTitle] = useState<string | null>(null);
  const [player, setPlayer] = useState(newPlayerProgress);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    loadProgress().then(readPlayerProgress).then(value => {
      if (!active) return;
      const lastPlayed = Object.values(value.progress).reduce((latest, puzzle) => Math.max(latest, puzzle.lastPlayed ?? 0), 0);
      live.current = { player: value, lastPlayed };
      if (!preview.current) setPlayer(value);
    }).catch(() => {
      if (active) setError(true);
    }).finally(() => {
      if (active) setReady(true);
    });
    return () => { active = false; };
  }, []);

  const setPreview = useCallback((scenario: Preview | null) => {
    if (!__DEV__) return;
    preview.current = scenario ? { player: newPlayerProgress(scenario.progress), lastPlayed: 0 } : null;
    setPreviewTitle(scenario?.title ?? null);
    setPlayer(preview.current?.player ?? live.current.player);
  }, []);

  const persist = useCallback((next: PlayerProgress, requireSave = false) => {
    const session = preview.current ?? live.current;
    if (!preview.current) {
      try {
        saveProgress(JSON.stringify(next));
        setError(false);
      } catch {
        setError(true);
        if (requireSave) return false;
      }
    }
    session.player = next;
    setPlayer(next);
    return true;
  }, []);

  const visit = useCallback((puzzle: PlayablePuzzle) => {
    const session = preview.current ?? live.current;
    const { progress } = session.player;
    const saved = progress[puzzle.id] ?? emptyProgress;
    if (isPuzzleComplete(puzzle, saved)) return;
    session.lastPlayed += 1;
    persist({ ...session.player, progress: { ...progress, [puzzle.id]: { ...saved, lastPlayed: session.lastPlayed } } });
  }, [persist]);

  function applyChange(puzzle: PlayablePuzzle, value: Pick<Progress, 'letters' | 'revealed' | 'freeRandomHintUsed'>, coinCost?: number) {
    const current = (preview.current ?? live.current).player;
    const previous = current.progress;
    const saved = previous[puzzle.id] ?? emptyProgress;
    if (isPuzzleComplete(puzzle, saved)) return;
    const complete = isPuzzleComplete(puzzle, value);
    const earnedPoints = complete && 'points' in puzzle ? puzzle.points : undefined;
    const next = { ...previous, [puzzle.id]: { ...saved, ...value, complete, earnedPoints } };
    if (!persist({ ...current, progress: next, coins: current.coins - (coinCost ?? 0) }, coinCost !== undefined)) return false;

    if (complete) {
      if (!('leagueId' in puzzle)) return {};
      const league = leagues.find(item => item.id === puzzle.leagueId);
      const collection = league?.collections.find(item => item.id === puzzle.collectionId);
      const badge = collection && !earnedBadge(collection, previous) ? earnedBadge(collection, next) : undefined;
      const medal = league && !earnedMedal(league, previous, current.retainedMedals) ? earnedMedal(league, next) : undefined;
      return { badge, medal, points: puzzle.points };
    }
  }

  function update(puzzle: PlayablePuzzle, value: Pick<Progress, 'letters' | 'revealed'>) {
    return applyChange(puzzle, value) || undefined;
  }

  function reveal(puzzle: Puzzle, kind: HintKind, wordId: string, selected: string): RevealResult {
    const current = (preview.current ?? live.current).player;
    const saved = current.progress[puzzle.id] ?? emptyProgress;
    const hint = prepareHint(puzzle, saved, kind, wordId, selected);
    if (!hint) return { status: 'unchanged' };
    if (current.coins < hint.cost) return { status: 'no-coins' };
    const awards = applyChange(puzzle, hint.value, hint.cost);
    return awards === false ? { status: 'storage-error' } : { status: 'revealed', keys: hint.keys, awards };
  }

  const { progress, retainedAccess, retainedMedals, legacyBadges, coins } = player;
  const leagueProgress = getLeaguesProgress(progress, retainedAccess, retainedMedals);
  const archivePoints = archivedPuzzles.reduce((total, puzzle) => {
    const saved = progress[puzzle.id];
    return isPuzzleComplete(puzzle, saved) ? total + (saved?.earnedPoints ?? puzzle.points) : total;
  }, 0);
  const totalPoints = leagueProgress.reduce((total, standing) => total + standing.points, archivePoints);
  return <ProgressContext.Provider value={{
    ready, error: previewTitle === null && error, progress, leagueProgress, legacyBadges, totalPoints, coins,
    previewTitle, setPreview, visit, update, reveal,
  }}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const context = useContext(ProgressContext);
  if (!context) throw new Error('ProgressProvider is required.');
  return context;
}
