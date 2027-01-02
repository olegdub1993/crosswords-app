import { createContext, type PropsWithChildren, useCallback, useContext, useEffect, useRef, useState } from 'react';

import type { AnagramWords } from '@/anagrams/album';
import type { Anagram } from '@/anagrams/data';
import { anagramChipReward, anagramHintPrice, findPlayableAnagram, getAnagramFilled, getAnagramSparkCost, prepareAnagramSpark, restoreLegacyAnagramWords } from '@/anagrams/progress';
import { exhibitByVowelPuzzle } from '@/vowels/gallery';

import { claimChipReward, creditRewardedAd, recordSolvedDay, type ChipReward, type ChipWallet } from './chip-economy';
import { resolveCursor } from './cursor';
import { getHintOffer, prepareHint, type HintKind } from './hints';
import { readInterstitialHistory, recordInterstitial, type InterstitialHistory } from './interstitial-policy';
import { collectIllustrations, type FragmentAwards, type IllustrationDays, type WelcomePicture } from './monthly';
import { newPlayerProgress, readPlayerProgress, type PlayerProgress } from './player-progress';
import { archivedPuzzles, earnedBadge, earnedMedal, emptyProgress, findSolvedWords, getLeaguesProgress, isPuzzleComplete, leagues, localDay, puzzles, type CollectionId, type EarnedBadge, type EarnedMedal, type League, type LeagueProgress, type PlayablePuzzle, type Progress, type SavedProgress } from './puzzles';
import { loadAnagramWordCompletion, loadLegacyAnagramCompletion, loadProgress, saveProgress } from './storage';

import { getNewWorkshopRank, type WorkshopRank } from './word-workshop';

export type PuzzleAwards = {
  points?: number;
  chips?: number;
  fragments?: FragmentAwards;
  badge?: EarnedBadge;
  medal?: EarnedMedal;
  unlockedLeagues?: League[];
  workshopRank?: WorkshopRank;
};

export type AnagramWordResult = { chips: number; workshopRank?: WorkshopRank; fragments?: FragmentAwards; wordId?: string; tiles: number[] };

type ProgressSession = { player: PlayerProgress; lastPlayed: number };
type Preview = {
  title: string;
  progress: SavedProgress;
  weeklyStartDay?: number;
  illustrationDays?: IllustrationDays;
  welcome?: WelcomePicture;
  anagramWords?: AnagramWords;
  mockNoAdsPurchased?: boolean;
  interstitialHistory?: InterstitialHistory;
};
type RevealResult = { status: 'revealed'; keys: string[]; awards?: PuzzleAwards } | { status: 'unchanged' | 'no-chips' | 'storage-error' };

type AnagramHintResult = 'revealed' | 'no-chips' | 'storage-error' | 'unavailable';
type AnagramSparkResult = { status: 'revealed'; turn: AnagramWordResult } | { status: Exclude<AnagramHintResult, 'revealed'> };
type ClaimResult = 'claimed' | 'unavailable' | 'storage-error';

export type MockRewardedAd = {
  completesAt: number;
  claim: () => ClaimResult;
  cancel: () => void;
};

export const mockRewardedAdDuration = 30_000;

const ProgressContext = createContext<{
  ready: boolean;
  error: boolean;
  progress: SavedProgress;
  leagueProgress: LeagueProgress[];
  legacyBadges: readonly CollectionId[];
  totalPoints: number;
  chipWallet: ChipWallet;
  anagramWords: AnagramWords;
  anagramHints: AnagramWords;
  anagramReveals: PlayerProgress['anagramReveals'];
  revealAnagramSpark: (id: string, wordId: string) => AnagramSparkResult;
  revealAnagramHint: (id: string, wordId: string) => AnagramHintResult;
  anagramLoadFailed: boolean;
  completeAnagramWord: (id: string, wordId: string) => AnagramWordResult | false;
  claimChips: (reward: ChipReward) => ClaimResult;
  mockNoAdsPurchased: boolean;
  beginMockRewardedAd: () => MockRewardedAd | undefined;
  tryShowMockInterstitial: () => boolean;
  buyMockNoAds: () => 'purchased' | 'unavailable' | 'storage-error';
  previewTitle: string | null;
  setPreview: (scenario: Preview | null) => void;
  weeklyStartDay?: number;
  illustrationDays: IllustrationDays;
  welcome?: WelcomePicture;
  drafts: PlayerProgress['drafts'];
  saveDraft: (id: string, wordId: string, tiles: number[]) => void;
  tutorials: PlayerProgress['tutorials'];
  finishTutorial: (mode: keyof PlayerProgress['tutorials']) => void;
  moveCursor: (puzzle: PlayablePuzzle, wordId: string, key: string) => void;
  updateLetter: (puzzle: PlayablePuzzle, key: string, letter?: string) => PuzzleAwards | undefined;
  reveal: (puzzle: PlayablePuzzle, kind: HintKind, wordId: string, selected: string) => RevealResult;
} | null>(null);

export function ProgressProvider({ children }: PropsWithChildren) {
  const live = useRef<ProgressSession>({ player: newPlayerProgress(), lastPlayed: 0 });
  const preview = useRef<ProgressSession | null>(null);
  const [previewTitle, setPreviewTitle] = useState<string | null>(null);
  const [player, setPlayer] = useState(newPlayerProgress);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [anagramLoadFailed, setAnagramLoadFailed] = useState(false);
  const didLoadPlayer = useRef(false);
  const activeMockAd = useRef<MockRewardedAd | null>(null);

  useEffect(() => {
    let active = true;
    const openedDay = localDay(new Date());
    loadProgress().then(raw => readPlayerProgress(raw, openedDay)).then(async saved => {
      const { anagramWords, anagramLoadFailed } = await restoreLegacyAnagramWords(
        saved.anagramWords, loadLegacyAnagramCompletion, loadAnagramWordCompletion,
      );
      if (!active) return;
      const value = { ...saved, anagramWords, weeklyStartDay: saved.weeklyStartDay ?? openedDay };
      if (saved.weeklyStartDay === undefined) {
        try {
          saveProgress(JSON.stringify(value));
        } catch {
          setError(true);
        }
      }
      setAnagramLoadFailed(anagramLoadFailed);
      didLoadPlayer.current = true;
      const lastPlayed = Object.values(value.progress).reduce((latest, puzzle) => Math.max(latest, puzzle.lastPlayed ?? 0), 0);
      const draftOrder = Object.values(value.drafts).reduce((max, draft) => Math.max(max, draft?.lastPlayed ?? 0), 0);
      live.current = { player: value, lastPlayed: Math.max(lastPlayed, draftOrder) };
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
    activeMockAd.current?.cancel();
    preview.current = scenario ? {
      player: {
        ...newPlayerProgress(scenario.progress),
        weeklyStartDay: scenario.weeklyStartDay ?? localDay(new Date()),
        illustrationDays: scenario.illustrationDays ?? {},
        welcome: scenario.welcome,
        tutorials: { anagrams: true, vowels: true },
        anagramWords: scenario.anagramWords ?? {},
        mockNoAdsPurchased: scenario.mockNoAdsPurchased ?? false,
        interstitialHistory: readInterstitialHistory(scenario.interstitialHistory),
      },
      lastPlayed: 0,
    } : null;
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

  function finishTutorial(mode: keyof PlayerProgress['tutorials']) {
    const current = (preview.current ?? live.current).player;
    persist({ ...current, tutorials: { ...current.tutorials, [mode]: true } });
  }

  function saveDraft(id: string, wordId: string, tiles: number[]) {
    const session = preview.current ?? live.current;
    const current = session.player;
    const draft = { wordId, tiles, lastPlayed: ++session.lastPlayed };
    persist({ ...current, drafts: { ...current.drafts, [id]: draft } });
  }

  function moveCursor(puzzle: PlayablePuzzle, wordId: string, key: string) {
    const session = preview.current ?? live.current;
    const current = session.player;
    const saved = current.progress[puzzle.id] ?? emptyProgress;
    if (saved.complete || (saved.cursor?.key === key && saved.cursor.wordId === wordId)) return;
    const next = { ...saved, cursor: { wordId, key }, lastPlayed: ++session.lastPlayed };
    persist({ ...current, progress: { ...current.progress, [puzzle.id]: next } });
  }

  function applyChange(puzzle: PlayablePuzzle, value: Pick<Progress, 'letters' | 'revealed' | 'freeRandomHintUsed'>,
    cursor: Progress['cursor'], advance: boolean, hintWallet?: ChipWallet) {
    const session = preview.current ?? live.current;
    const current = session.player;
    const previous = current.progress;
    const saved = previous[puzzle.id] ?? emptyProgress;
    if (isPuzzleComplete(puzzle, saved)) return;
    const complete = isPuzzleComplete(puzzle, value);
    const earnedPoints = complete && 'points' in puzzle ? puzzle.points : undefined;
    const updated = { ...saved, ...value, cursor, complete, earnedPoints, lastPlayed: ++session.lastPlayed };
    const { activeWord, selected } = resolveCursor(puzzle, updated, advance);
    updated.cursor = complete ? undefined : { wordId: activeWord.id, key: selected };
    const next = { ...previous, [puzzle.id]: updated };
    const wallet = hintWallet ?? current.chipWallet;
    const chips = complete && 'chipReward' in puzzle ? puzzle.chipReward : undefined;
    let chipWallet = wallet;
    if (chips !== undefined) {
      const balance = wallet.balance + chips;
      if (!Number.isSafeInteger(balance)) return false;
      chipWallet = { ...wallet, balance };
    } else if (complete && 'leagueId' in puzzle) {
      chipWallet = recordSolvedDay(wallet, Date.now());
    }
    const fragment = complete ? collectIllustrations(current, new Date()) : undefined;
    const nextPlayer = { ...current, progress: next, chipWallet, ...fragment?.progress };
    const workshopRank = complete ? getNewWorkshopRank(current, nextPlayer) : undefined;
    const requireSave = !!fragment || chips !== undefined || hintWallet !== undefined
      || (complete && exhibitByVowelPuzzle.has(puzzle.id)) || !!workshopRank;
    if (!persist(nextPlayer, requireSave)) return false;

    if (complete) {
      if (!('leagueId' in puzzle)) return { chips, workshopRank, fragments: fragment?.awards };
      const league = leagues.find(item => item.id === puzzle.leagueId);
      const collection = league?.collections.find(item => item.id === puzzle.collectionId);
      const badge = collection && !earnedBadge(collection, previous) ? earnedBadge(collection, next) : undefined;
      const medal = league && !earnedMedal(league, previous, current.retainedMedals) ? earnedMedal(league, next) : undefined;
      const previousLeagues = getLeaguesProgress(previous, current.retainedAccess);
      const unlockedLeagues = getLeaguesProgress(next, current.retainedAccess)
        .filter((standing, index) => standing.unlocked && !previousLeagues[index].unlocked)
        .map(standing => standing.league);
      return { badge, medal, points: puzzle.points, unlockedLeagues, workshopRank, fragments: fragment?.awards };
    }
  }

  function updateLetter(puzzle: PlayablePuzzle, key: string, letter?: string) {
    const current = (preview.current ?? live.current).player;
    const saved = current.progress[puzzle.id] ?? emptyProgress;
    if (!puzzle.cells[key] || saved.revealed.includes(key)) return;
    if (findSolvedWords(puzzle, saved).some(word => word.cells.includes(key))) return;

    const letters = { ...saved.letters };
    if (letter === undefined) delete letters[key];
    else letters[key] = letter;
    const { activeWord } = resolveCursor(puzzle, saved);
    return applyChange(puzzle, { letters, revealed: saved.revealed },
      { wordId: activeWord.id, key }, letter !== undefined) || undefined;
  }

  function reveal(puzzle: PlayablePuzzle, kind: HintKind, wordId: string, selected: string): RevealResult {
    const current = (preview.current ?? live.current).player;
    const saved = current.progress[puzzle.id] ?? emptyProgress;
    const hint = prepareHint(puzzle, saved, kind, wordId, selected);
    if (!hint) return { status: 'unchanged' };
    const { chipWallet } = current;
    const { cost, usesStock } = getHintOffer(kind, saved, chipWallet);
    if (chipWallet.balance < cost) return { status: 'no-chips' };
    const wallet = {
      ...chipWallet, balance: chipWallet.balance - cost,
      hints: usesStock ? { ...chipWallet.hints, [kind]: chipWallet.hints[kind] - 1 } : chipWallet.hints,
    };
    const awards = applyChange(puzzle, hint.value, { wordId, key: selected }, false, wallet);
    return awards === false ? { status: 'storage-error' } : { status: 'revealed', keys: hint.keys, awards };
  }

  function saveAnagramTurn(anagram: Anagram, wordId: string, playerWithHint: PlayerProgress, activeSolved: boolean, tiles: number[] = []): AnagramWordResult | false {
    const session = preview.current ?? live.current;
    const current = session.player;
    const id = anagram.id;
    const previous = current.anagramWords[id] ?? [];
    const solved = new Set(previous);
    if (activeSolved) solved.add(wordId);
    const filled = getAnagramFilled(anagram, solved, playerWithHint.anagramReveals[id] ?? []);
    for (const word of anagram.words) {
      if (word.cells.every(key => filled.has(key))) solved.add(word.id);
    }

    const nextWordId = solved.has(wordId) ? anagram.words.find(word => !solved.has(word.id))?.id : wordId;
    const nextTiles = nextWordId === wordId ? tiles : [];
    const drafts = { ...current.drafts };
    if (nextWordId) drafts[id] = { wordId: nextWordId, tiles: nextTiles, lastPlayed: session.lastPlayed + 1 };
    else delete drafts[id];

    const chips = nextWordId || previous.length === anagram.words.length ? 0 : anagramChipReward;
    const balance = playerWithHint.chipWallet.balance + chips;
    if (!Number.isSafeInteger(balance)) return false;
    const chipWallet = chips ? { ...playerWithHint.chipWallet, balance } : playerWithHint.chipWallet;
    const fragment = chips ? collectIllustrations(current, new Date()) : undefined;
    const anagramWords = solved.size === previous.length ? current.anagramWords : { ...current.anagramWords, [id]: [...solved] };
    const nextPlayer = { ...playerWithHint, anagramWords, drafts, chipWallet, ...fragment?.progress };
    if (!persist(nextPlayer, true)) return false;
    if (nextWordId) session.lastPlayed++;
    const workshopRank = chips > 0 ? getNewWorkshopRank(current, nextPlayer) : undefined;
    return { chips, workshopRank, fragments: fragment?.awards, wordId: nextWordId, tiles: nextTiles };
  }

  function completeAnagramWord(id: string, wordId: string): AnagramWordResult | false {
    if (!didLoadPlayer.current && !preview.current) return false;
    const current = (preview.current ?? live.current).player;
    const anagram = findPlayableAnagram(current.anagramWords, id, wordId);
    return anagram ? saveAnagramTurn(anagram, wordId, current, true) : false;
  }

  function revealAnagramSpark(id: string, wordId: string): AnagramSparkResult {
    if (!didLoadPlayer.current && !preview.current) return { status: 'unavailable' };
    const current = (preview.current ?? live.current).player;
    const anagram = findPlayableAnagram(current.anagramWords, id, wordId);
    const word = anagram?.words.find(item => item.id === wordId);
    const solved = new Set(current.anagramWords[id]);
    if (!anagram || !word || solved.has(wordId)) return { status: 'unavailable' };
    const revealed = current.anagramReveals[id] ?? [];
    const cost = getAnagramSparkCost(revealed);
    if (current.chipWallet.balance < cost) return { status: 'no-chips' };

    const filled = getAnagramFilled(anagram, solved, revealed);
    const spark = prepareAnagramSpark(word, filled, current.drafts[id]);
    if (!spark) return { status: 'unavailable' };
    const withHint = {
      ...current,
      anagramReveals: { ...current.anagramReveals, [id]: [...revealed, spark.key] },
      chipWallet: { ...current.chipWallet, balance: current.chipWallet.balance - cost },
    };
    const turn = saveAnagramTurn(anagram, wordId, withHint, spark.complete, spark.tiles);
    return turn === false ? { status: 'storage-error' } : { status: 'revealed', turn };
  }

  function revealAnagramHint(id: string, wordId: string): AnagramHintResult {
    if (!didLoadPlayer.current && !preview.current) return 'unavailable';
    const current = (preview.current ?? live.current).player;
    if (!findPlayableAnagram(current.anagramWords, id, wordId) || current.anagramWords[id]?.includes(wordId)) return 'unavailable';

    const purchased = current.anagramHints[id] ?? [];
    if (purchased.includes(wordId)) return 'revealed';
    if (current.chipWallet.balance < anagramHintPrice) return 'no-chips';

    const chipWallet = { ...current.chipWallet, balance: current.chipWallet.balance - anagramHintPrice };
    const anagramHints = { ...current.anagramHints, [id]: [...purchased, wordId] };
    return persist({ ...current, anagramHints, chipWallet }, true) ? 'revealed' : 'storage-error';
  }

  function claimChips(reward: ChipReward) {
    if (!ready) return 'unavailable';
    const current = (preview.current ?? live.current).player;
    const chipWallet = claimChipReward(current.chipWallet, reward, Date.now());
    if (!chipWallet) return 'unavailable';
    return persist({ ...current, chipWallet }, true) ? 'claimed' : 'storage-error';
  }

  function beginMockRewardedAd(): MockRewardedAd | undefined {
    if (!ready || activeMockAd.current || (!preview.current && !didLoadPlayer.current)) return;
    const session = preview.current ?? live.current;
    const completesAt = Date.now() + mockRewardedAdDuration;
    const ad: MockRewardedAd = {
      completesAt,
      claim() {
        if (activeMockAd.current !== ad || Date.now() < completesAt ||
          session !== (preview.current ?? live.current)) return 'unavailable';
        const current = session.player;
        const chipWallet = creditRewardedAd(current.chipWallet);
        if (!chipWallet) {
          ad.cancel();
          return 'unavailable';
        }
        if (!persist({ ...current, chipWallet }, true)) return 'storage-error';
        ad.cancel();
        return 'claimed';
      },
      cancel() {
        if (activeMockAd.current === ad) activeMockAd.current = null;
      },
    };
    activeMockAd.current = ad;
    return ad;
  }

  function tryShowMockInterstitial() {
    if (!ready || (!preview.current && !didLoadPlayer.current)) return false;
    const current = (preview.current ?? live.current).player;
    if (current.mockNoAdsPurchased) return false;
    const completed = puzzles.filter(puzzle => isPuzzleComplete(puzzle, current.progress[puzzle.id])).length;
    const interstitialHistory = recordInterstitial(current.interstitialHistory, completed, Date.now());
    return interstitialHistory !== undefined && persist({ ...current, interstitialHistory }, true);
  }

  function buyMockNoAds() {
    if (!ready || (!preview.current && !didLoadPlayer.current)) return 'unavailable';
    const current = (preview.current ?? live.current).player;
    if (current.mockNoAdsPurchased) return 'purchased';
    return persist({ ...current, mockNoAdsPurchased: true }, true) ? 'purchased' : 'storage-error';
  }

  const { progress, retainedAccess, retainedMedals, legacyBadges, chipWallet, mockNoAdsPurchased } = player;
  const leagueProgress = getLeaguesProgress(progress, retainedAccess, retainedMedals);
  const archivePoints = archivedPuzzles.reduce((total, puzzle) => {
    const saved = progress[puzzle.id];
    return isPuzzleComplete(puzzle, saved) ? total + (saved?.earnedPoints ?? puzzle.points) : total;
  }, 0);
  const totalPoints = leagueProgress.reduce((total, standing) => total + standing.points, archivePoints);
  return <ProgressContext.Provider value={{
    ready, error: previewTitle === null && error, progress, leagueProgress, legacyBadges, totalPoints, chipWallet, claimChips, mockNoAdsPurchased, beginMockRewardedAd, tryShowMockInterstitial, buyMockNoAds,
    anagramWords: player.anagramWords, anagramHints: player.anagramHints, anagramLoadFailed: previewTitle === null && anagramLoadFailed,
    anagramReveals: player.anagramReveals, completeAnagramWord, revealAnagramHint, revealAnagramSpark,
    weeklyStartDay: player.weeklyStartDay, illustrationDays: player.illustrationDays, welcome: player.welcome,
    drafts: player.drafts, saveDraft, tutorials: player.tutorials, finishTutorial,
    previewTitle, setPreview, moveCursor, updateLetter, reveal,
  }}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const context = useContext(ProgressContext);
  if (!context) throw new Error('ProgressProvider is required.');
  return context;
}
