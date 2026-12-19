export type InterstitialHistory = {
  lastShownAt: number;
  completedAtLastShow: number;
  showsThatDay: number;
};

const firstShowAt = 6;
const completionsBetweenShows = 4;
const minimumTimeBetweenShows = 12 * 60 * 1000;
const maximumDailyShows = 3;

function count(value: number | undefined) {
  return value !== undefined && Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

export function readInterstitialHistory(value?: Partial<InterstitialHistory> | null): InterstitialHistory {
  return {
    lastShownAt: count(value?.lastShownAt),
    completedAtLastShow: count(value?.completedAtLastShow),
    showsThatDay: count(value?.showsThatDay),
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

  const sameDay = lastShownAt > 0 && new Date(lastShownAt).toDateString() === new Date(now).toDateString();
  const showsToday = sameDay ? history.showsThatDay : 0;
  if (showsToday >= maximumDailyShows) return;
  return { lastShownAt: now, completedAtLastShow: completed, showsThatDay: showsToday + 1 };
}
