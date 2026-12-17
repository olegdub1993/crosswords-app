import { createContext, type PropsWithChildren, useContext, useEffect, useState } from 'react';

import { anagramCollections, type SavedAnagramWords } from '@/crossword/puzzle-collections';
import { loadAnagramWordCompletion, loadLegacyAnagramCompletion, saveAnagramWordCompletion } from '@/crossword/storage';

import { anagrams } from './data';

const trackedWords = new Map(anagrams.map(({ id, words }) => [id, new Set(words.map(word => word.id))]));
for (const { tasks } of anagramCollections) {
  for (const { id, wordIds } of tasks) {
    trackedWords.set(id, new Set([...(trackedWords.get(id) ?? []), ...wordIds]));
  }
}

const AnagramProgressContext = createContext<{
  solvedWords: SavedAnagramWords;
  ready: boolean;
  loadFailed: boolean;
  completeWord: (levelId: string, wordId: string) => boolean;
} | null>(null);

export function AnagramProgressProvider({ children }: PropsWithChildren) {
  const [solvedWords, setSolvedWords] = useState<SavedAnagramWords>(() => new Map());
  const [ready, setReady] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all(Array.from(trackedWords, async ([id, tracked]) => {
      const wordIds = [...tracked];
      const [legacy, ...current] = await Promise.allSettled([
        loadLegacyAnagramCompletion(id),
        ...wordIds.map(wordId => loadAnagramWordCompletion(id, wordId)),
      ]);
      const solved = new Set<string>();
      if (tracked.has(id) && legacy.status === 'fulfilled' && legacy.value) solved.add(id);
      current.forEach((result, index) => {
        if (result.status === 'fulfilled' && result.value) solved.add(wordIds[index]);
      });
      const failed = legacy.status === 'rejected' || current.some(result => result.status === 'rejected');
      return { id, solved, failed };
    })).then(results => {
      if (!active) return;
      setSolvedWords(new Map(results.map(({ id, solved }) => [id, solved])));
      setLoadFailed(results.some(result => result.failed));
      setReady(true);
    });
    return () => { active = false; };
  }, []);

  function completeWord(levelId: string, wordId: string) {
    if (solvedWords.get(levelId)?.has(wordId)) return true;
    try {
      saveAnagramWordCompletion(levelId, wordId);
    } catch {
      return false;
    }
    setSolvedWords(previous => new Map(previous).set(levelId, new Set(previous.get(levelId)).add(wordId)));
    return true;
  }

  return <AnagramProgressContext.Provider value={{ solvedWords, ready, loadFailed, completeWord }}>
    {children}
  </AnagramProgressContext.Provider>;
}

export function useAnagramProgress() {
  const context = useContext(AnagramProgressContext);
  if (!context) throw new Error('AnagramProgressProvider is missing');
  return context;
}
