import { anagrams, legacyAnagramIds } from './data';
import { albumSections, findAnagramInAlbum, isAnagramComplete, type AnagramWords } from './album';

export const anagramChipReward = 10;
export const anagramHintPrice = 10;

const anagramsById = new Map(anagrams.map(puzzle => [puzzle.id, puzzle]));

export type AnagramDraft = { wordId: string; tiles: number[]; lastPlayed: number };
export type AnagramDrafts = Partial<Record<string, AnagramDraft>>;

export function readDrafts(raw: unknown): AnagramDrafts {
  const drafts: AnagramDrafts = {};
  if (!raw || typeof raw !== 'object') return drafts;
  for (const [id, draft] of Object.entries(raw as AnagramDrafts)) {
    const word = anagramsById.get(id)?.words.find(item => item.id === draft?.wordId);
    if (!word || !draft || !Number.isSafeInteger(draft.lastPlayed) || draft.lastPlayed < 1) continue;
    const tiles = draft.tiles;
    if (!Array.isArray(tiles) || tiles.length > word.letters.length || new Set(tiles).size !== tiles.length ||
      !tiles.every(index => Number.isInteger(index) && index >= 0 && index < word.letters.length)) continue;
    drafts[id] = { wordId: word.id, tiles, lastPlayed: draft.lastPlayed };
  }
  return drafts;
}

export function readAnagramWords(value: unknown): AnagramWords {
  if (!value || typeof value !== 'object') return {};
  const record = value as Record<string, unknown>;
  return Object.fromEntries(anagrams.flatMap(({ id, words }) => {
    const saved = record[id];
    if (!Array.isArray(saved)) return [];
    return [[id, words.filter(word => saved.includes(word.id)).map(word => word.id)]];
  }));
}

export function findPlayableAnagram(solvedWords: AnagramWords, id: string, wordId: string) {
  const entry = findAnagramInAlbum(id);
  if (!entry?.anagram.words.some(word => word.id === wordId)) return;
  if (albumSections(solvedWords, entry.album.collections)[entry.collection.order - 1].lock) return;
  return entry.anagram;
}

export function recordAnagramWord(solvedWords: AnagramWords, id: string, wordId: string) {
  const anagram = findPlayableAnagram(solvedWords, id, wordId);
  if (!anagram) return;
  const previous = solvedWords[id] ?? [];
  if (previous.includes(wordId)) return { solvedWords, chips: 0 };
  const next = { ...solvedWords, [id]: [...previous, wordId] };
  return { solvedWords: next, chips: isAnagramComplete(anagram, next) ? anagramChipReward : 0 };
}

export async function restoreLegacyAnagramWords(
  solvedWords: AnagramWords,
  loadGrid: (id: string) => Promise<boolean>,
  loadWord: (id: string, wordId: string) => Promise<boolean>,
) {
  const results = await Promise.all(legacyAnagramIds.map(async id => {
    const words = anagramsById.get(id)!.words;
    const [legacy, ...current] = await Promise.allSettled([
      loadGrid(id), ...words.map(word => loadWord(id, word.id)),
    ]);
    const restored = new Set(solvedWords[id] ?? []);
    if (legacy.status === 'fulfilled' && legacy.value) restored.add(id);
    current.forEach((result, index) => {
      if (result.status === 'fulfilled' && result.value) restored.add(words[index].id);
    });
    const failed = [legacy, ...current].some(result => result.status === 'rejected');
    return { id, words: [...restored], failed };
  }));
  return {
    anagramWords: { ...solvedWords, ...Object.fromEntries(results.map(result => [result.id, result.words])) },
    anagramLoadFailed: results.some(result => result.failed),
  };
}
