import type { AnagramWords } from '@/anagrams/album';
import { readAnagramReveals, readAnagramWords, readDrafts, type AnagramDrafts, type AnagramReveals } from '@/anagrams/progress';

import { migrateChipWallet, newChipWallet, readChipWallet, type ChipWallet } from './chip-economy';
import { readInterstitialHistory, type InterstitialHistory } from './interstitial-policy';
import { readIllustrationDays, readWelcomePicture, type IllustrationDays, type WelcomePicture } from './monthly';
import legacyStarterIds from './league-starters.json';
import previousPoints from './previous-crossword-points.json';
import { allCrosswords, collections, getLeaguesProgress, leagues, localDay, readSavedPuzzles, type CollectionId, type LeagueId, type SavedProgress } from './puzzles';

const legacyUnlockCount = 15;
const historicalPoints: Readonly<Partial<Record<string, number>>> = previousPoints;
const crosswordsById = new Map(allCrosswords.map(puzzle => [puzzle.id, puzzle]));
const originalLeagues = ['bronze', 'silver', 'gold'] as const;
const versionSevenThresholds: Record<LeagueId, number> = { bronze: 0, silver: 220, gold: 540, master: 960, virtuoso: 1420 };

export type PlayerProgress = {
  version: 10;
  weeklyStartDay?: number;
  illustrationDays: IllustrationDays;
  welcome?: WelcomePicture;
  drafts: AnagramDrafts;
  tutorials: { anagrams: boolean; vowels: boolean };
  anagramWords: AnagramWords;
  anagramHints: AnagramWords;
  anagramReveals: AnagramReveals;
  progress: SavedProgress;
  retainedAccess: LeagueId[];
  retainedMedals: LeagueId[];
  legacyBadges: CollectionId[];
  chipWallet: ChipWallet;
  mockNoAdsPurchased: boolean;
  interstitialHistory: InterstitialHistory;
};

export function newPlayerProgress(progress: SavedProgress = {}): PlayerProgress {
  return { version: 10, progress, illustrationDays: {}, drafts: {}, tutorials: { anagrams: false, vowels: false }, anagramWords: {}, anagramHints: {}, anagramReveals: {}, retainedAccess: [], retainedMedals: [], legacyBadges: [], chipWallet: newChipWallet(), mockNoAdsPurchased: false, interstitialHistory: readInterstitialHistory() };
}

function readLegacyScores(value: unknown): SavedProgress {
  const progress = readSavedPuzzles(value);
  for (const puzzle of allCrosswords) {
    const saved = progress[puzzle.id];
    if (saved?.complete && saved.earnedPoints === undefined) {
      saved.earnedPoints = historicalPoints[puzzle.id] ?? puzzle.points;
    }
  }
  return progress;
}

function readLegacyBadges(progress: SavedProgress): CollectionId[] {
  return collections.filter(({ badge }) => badge.legacyStarterIds.length && badge.legacyStarterIds.every(id => progress[id]?.complete))
    .map(({ id }) => id);
}

function readLeagueIds(value: unknown): LeagueId[] {
  return leagues.filter(({ id }) => Array.isArray(value) && value.includes(id)).map(({ id }) => id);
}

function retainOriginalAccess(progress: SavedProgress, version: number, access: LeagueId[]) {
  const retained = new Set(access);
  const completed = (id: typeof originalLeagues[number]) => legacyStarterIds[id].filter(puzzleId => progress[puzzleId]?.complete);
  const points = (id: typeof originalLeagues[number]) => completed(id).reduce((total, puzzleId) =>
    total + (progress[puzzleId].earnedPoints ?? crosswordsById.get(puzzleId)?.points ?? 0), 0);
  const hadSilver = version < 2 ? completed('bronze').length >= legacyUnlockCount : points('bronze') >= (version === 2 ? 210 : 280);
  const hadGold = version < 2 ? completed('silver').length >= legacyUnlockCount : points('silver') >= (version < 4 ? 360 : 540);
  if (hadSilver) retained.add('silver');
  if (retained.has('silver') && hadGold) retained.add('gold');
  return [...retained];
}

function retainVersionSevenAccess(progress: SavedProgress, access: LeagueId[]) {
  const retained = new Set(access);
  let previousUnlocked = true;
  for (const { league, prerequisite } of getLeaguesProgress(progress)) {
    const previousThreshold = versionSevenThresholds[league.id];
    previousUnlocked = retained.has(league.id) || (previousUnlocked && prerequisite >= previousThreshold);
    if (previousUnlocked && previousThreshold < league.pointsToUnlock) retained.add(league.id);
  }
  return [...retained];
}

export function readPlayerProgress(raw: string | null, openedDay = localDay(new Date())): PlayerProgress {
  if (!raw) return { ...newPlayerProgress(), welcome: { startDay: openedDay, days: [] } };
  const document = JSON.parse(raw);
  const version = [2, 3, 4, 5, 6, 7, 8, 9, 10].includes(document?.version) ? document.version : 1;
  const saved = version === 1 ? document : document.progress;
  const progress = version >= 5 ? readSavedPuzzles(saved) : readLegacyScores(saved);
  const access = version > 1 ? readLeagueIds(document.retainedAccess) : [];
  let retainedAccess = access;
  if (version < 7) retainedAccess = retainOriginalAccess(progress, version, access);
  if (version === 7) retainedAccess = retainVersionSevenAccess(progress, access);
  const retainedMedals = version < 7
    ? originalLeagues.filter(id => legacyStarterIds[id].every(puzzleId => progress[puzzleId]?.complete))
    : readLeagueIds(document.retainedMedals);
  if (version === 7) {
    for (const league of leagues) {
      if (!retainedMedals.includes(league.id) && league.puzzles.filter(puzzle => !puzzle.bonus).every(puzzle => progress[puzzle.id]?.complete)) {
        retainedMedals.push(league.id);
      }
    }
  }
  const storedBadges: unknown = version >= 6 ? document.legacyBadges : undefined;
  const legacyBadges = version < 6 ? readLegacyBadges(progress)
    : collections.filter(({ id }) => Array.isArray(storedBadges) && storedBadges.includes(id)).map(({ id }) => id);
  const chipWallet = version >= 9 ? readChipWallet(document.chipWallet)
    : version === 1 ? newChipWallet() : migrateChipWallet(document.coins);
  const anagramWords = readAnagramWords(document?.anagramWords);
  const anagramHints = readAnagramWords(document?.anagramHints);
  const anagramReveals = readAnagramReveals(document?.anagramReveals);
  const mockNoAdsPurchased = version === 10 && document.mockNoAdsPurchased === true;
  const interstitialHistory = readInterstitialHistory(version === 10 ? document.interstitialHistory : undefined);
  const weeklyStartDay = Number.isSafeInteger(document?.weeklyStartDay) ? document.weeklyStartDay : undefined;
  const tutorials = { anagrams: document?.tutorials?.anagrams === true, vowels: document?.tutorials?.vowels === true };
  const illustrationDays = readIllustrationDays(document?.illustrationDays);
  const welcome = readWelcomePicture(document?.welcome);
  return { version: 10, weeklyStartDay, illustrationDays, welcome, tutorials, drafts: readDrafts(document?.drafts), progress, retainedAccess, retainedMedals, legacyBadges, chipWallet, anagramWords, anagramHints, anagramReveals, mockNoAdsPurchased, interstitialHistory };
}
