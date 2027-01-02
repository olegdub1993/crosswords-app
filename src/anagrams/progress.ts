import { hintPrices } from '@/crossword/chip-economy';

import { anagrams, legacyAnagramIds, type Anagram, type AnagramWord } from './data';
import { albumSections, findAnagramInAlbum, type AnagramWords } from './album';

export const anagramChipReward = 10;
export const anagramHintPrice = 10;

const anagramsById = new Map(anagrams.map(puzzle => [puzzle.id, puzzle]));

export type AnagramDraft = { wordId: string; tiles: number[]; lastPlayed: number };
export type AnagramDrafts = Partial<Record<string, AnagramDraft>>;
export type AnagramReveals = Partial<Record<string, readonly string[]>>;
export type AnagramTile = { id: number; letter: string };

export function getAnagramSparkCost(revealed: readonly string[]) {
  return revealed.length ? hintPrices.random : 0;
}

export function readAnagramReveals(value: unknown): AnagramReveals {
  if (!value || typeof value !== 'object') return {};
  const reveals: AnagramReveals = {};
  for (const [id, cells] of Object.entries(value)) {
    const puzzle = anagramsById.get(id);
    if (!puzzle || !Array.isArray(cells)) continue;
    const keys = new Set(puzzle.words.flatMap(word => word.cells));
    const known = cells.filter((key): key is string => typeof key === 'string' && keys.has(key));
    if (known.length) reveals[id] = [...new Set(known)];
  }
  return reveals;
}

export function getAnagramFilled(anagram: Anagram, solved: ReadonlySet<string>, revealed: readonly string[]) {
  const filled = new Map<string, string>();
  const hinted = new Set(revealed);
  for (const word of anagram.words) {
    word.cells.forEach((key, index) => {
      if (solved.has(word.id) || hinted.has(key)) filled.set(key, word.answer[index]);
    });
  }
  return filled;
}

export function getAnagramTiles(word: AnagramWord | undefined, filled: ReadonlyMap<string, string>) {
  if (!word) return [];
  const tiles = Array.from(word.letters, (letter, id): AnagramTile => ({ id, letter }));
  for (const key of word.cells) {
    const index = tiles.findIndex(tile => tile.letter === filled.get(key));
    if (index >= 0) tiles.splice(index, 1);
  }
  return tiles;
}

export function prepareAnagramSpark(word: AnagramWord, filled: Map<string, string>, draft?: AnagramDraft) {
  const empty = word.cells.filter(key => !filled.has(key));
  if (!empty.length) return;
  const bank = getAnagramTiles(word, filled);
  const previous = draft?.wordId === word.id ? draft.tiles : [];
  const placed = new Map(empty.map((key, index) => [key, bank.find(tile => tile.id === previous[index])?.letter]));
  const key = empty[Math.floor(Math.random() * empty.length)];
  filled.set(key, word.answer[word.cells.indexOf(key)]);

  const available = getAnagramTiles(word, filled);
  const tiles: AnagramTile[] = [];
  const remaining = word.cells.filter(key => !filled.has(key));
  for (const cell of remaining) {
    const index = available.findIndex(tile => tile.letter === placed.get(cell));
    if (index < 0) break;
    tiles.push(available.splice(index, 1)[0]);
  }
  const complete = word.cells.map(cell => filled.get(cell) ?? tiles[remaining.indexOf(cell)]?.letter).join('') === word.answer;
  return { key, tiles: tiles.map(tile => tile.id), complete };
}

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
