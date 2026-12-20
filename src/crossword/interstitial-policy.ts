export type InterstitialHistory = {
  lastShownAt: number;
  completedAtLastShow: number;
};

const firstShowAt = 3;
const completionsBetweenShows = 2;
const minimumTimeBetweenShows = 10 * 60 * 1000;

function count(value: number | undefined) {
  return value !== undefined && Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

export function readInterstitialHistory(value?: Partial<InterstitialHistory> | null): InterstitialHistory {
  return {
    lastShownAt: count(value?.lastShownAt),
    completedAtLastShow: count(value?.completedAtLastShow),
  };
}

export function recordInterstitial(
  history: InterstitialHistory, completed: number, now: number,
): InterstitialHistory | undefined {
  if (completed < firstShowAt) return;
  const { lastShownAt, completedAtLastShow } = history;
  if (lastShownAt && (
    completed - completedAtLastShow < completionsBetweenShows ||
    now - lastShownAt < minimumTimeBetweenShows
  )) return;

  return { lastShownAt: now, completedAtLastShow: completed };
}
