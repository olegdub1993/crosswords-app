import { createContext, type PropsWithChildren, useContext, useEffect, useRef, useState } from 'react';

import { readProgress, type Progress } from './puzzles';
import { loadProgress, saveProgress } from './storage';

type SavedProgress = Record<string, Progress>;
const ProgressContext = createContext<{
  ready: boolean;
  error: boolean;
  progress: SavedProgress;
  update: (id: string, value: Progress) => void;
} | null>(null);

export function ProgressProvider({ children }: PropsWithChildren) {
  const current = useRef<SavedProgress>({});
  const [progress, setProgress] = useState<SavedProgress>({});
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    loadProgress().then(readProgress).then(value => {
      if (!active) return;
      current.current = value;
      setProgress(value);
    }).catch(() => {
      if (active) setError(true);
    }).finally(() => {
      if (active) setReady(true);
    });
    return () => { active = false; };
  }, []);

  function update(id: string, value: Progress) {
    const next = { ...current.current, [id]: value };
    current.current = next;
    setProgress(next);
    try {
      saveProgress(JSON.stringify(next));
      setError(false);
    } catch {
      setError(true);
    }
  }

  return <ProgressContext.Provider value={{ ready, error, progress, update }}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const context = useContext(ProgressContext);
  if (!context) throw new Error('ProgressProvider is required.');
  return context;
}
