import type { HintKind } from './hints';

export const hintPrices = { random: 10, cell: 20, word: 50 } as const;
export const rechargeReward = 20;
export const rechargeInterval = 6 * 60 * 60 * 1000;
export const streakLength = 3;
export const streakReward = 30;
export const startingChips = 50;
export const rewardedAdChips = 20;
export const weeklyCrosswordChipReward = 40;

const millisecondsPerDay = 24 * 60 * 60 * 1000;

export type ChipWallet = {
  balance: number;
  hints: Record<HintKind, number>;
  rechargeAt: number;
  lastSolvedDay: number | null;
  streak: number;
  pendingStreakRewards: number;
};

export type ChipReward = 'recharge' | 'streak';

export function newChipWallet(balance = startingChips): ChipWallet {
  return { balance, hints: { random: 1, cell: 0, word: 0 }, rechargeAt: 0, lastSolvedDay: null, streak: 0, pendingStreakRewards: 0 };
}

function count(value: unknown) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

export function migrateChipWallet(coins: unknown) {
  return newChipWallet(Math.min(count(coins), Math.floor(Number.MAX_SAFE_INTEGER / 10)) * 10);
}

export function readChipWallet(wallet: Partial<ChipWallet> | null | undefined): ChipWallet {
  const lastSolvedDay = count(wallet?.lastSolvedDay) || null;
  return {
    balance: count(wallet?.balance),
    hints: { random: count(wallet?.hints?.random), cell: count(wallet?.hints?.cell), word: count(wallet?.hints?.word) },
    rechargeAt: count(wallet?.rechargeAt),
    lastSolvedDay,
    streak: lastSolvedDay === null ? 0 : count(wallet?.streak),
    pendingStreakRewards: count(wallet?.pendingStreakRewards),
  };
}

function localDay(now: number) {
  const date = new Date(now);
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / millisecondsPerDay;
}

export function recordSolvedDay(wallet: ChipWallet, now: number): ChipWallet {
  const day = localDay(now);
  const last = wallet.lastSolvedDay;
  if (last !== null && day <= last) return wallet;
  const streak = last === day - 1 ? wallet.streak + 1 : 1;
  return {
    ...wallet,
    lastSolvedDay: day,
    streak,
    pendingStreakRewards: wallet.pendingStreakRewards + (streak % streakLength === 0 ? 1 : 0),
  };
}

export function streakRewardProgress(wallet: ChipWallet, now: number) {
  if (wallet.pendingStreakRewards > 0) return streakLength;
  if (wallet.lastSolvedDay === null || localDay(now) > wallet.lastSolvedDay + 1 || wallet.streak === 0) return 0;
  return (wallet.streak - 1) % streakLength + 1;
}

export function claimChipReward(wallet: ChipWallet, reward: ChipReward, now: number): ChipWallet | undefined {
  if (reward === 'recharge' && now >= wallet.rechargeAt) {
    if (!Number.isSafeInteger(wallet.balance + rechargeReward)) return;
    return { ...wallet, balance: wallet.balance + rechargeReward, rechargeAt: now + rechargeInterval };
  }
  if (reward === 'streak' && wallet.pendingStreakRewards > 0) {
    if (!Number.isSafeInteger(wallet.balance + streakReward)) return;
    return { ...wallet, balance: wallet.balance + streakReward, pendingStreakRewards: wallet.pendingStreakRewards - 1 };
  }
}

export function creditRewardedAd(wallet: ChipWallet): ChipWallet | undefined {
  const balance = wallet.balance + rewardedAdChips;
  return Number.isSafeInteger(balance) ? { ...wallet, balance } : undefined;
}

export function formatChips(amount: number) {
  const last = amount % 10;
  const singular = amount % 100 < 11 || amount % 100 > 14;
  return amount + (singular && last === 1 ? ' фішка' : singular && last >= 2 && last <= 4 ? ' фішки' : ' фішок');
}
