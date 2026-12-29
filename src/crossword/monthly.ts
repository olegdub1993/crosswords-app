import { localDay } from './puzzles';

export const fragmentCount = 20;
export const welcomeTitle = 'На крилах слів';
export const welcomeGoal = 5;
export const welcomeDuration = 7;
export type WelcomePicture = { startDay: number; days: readonly number[] };
export type FragmentAwards = { monthly?: number; welcome?: number };
export type IllustrationDays = Record<string, readonly number[]>;

// Use the local calendar rather than elapsed hours (including DST changes).
export function monthKey(date: Date) {
  return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0');
}

export function readIllustrationDays(value: unknown): IllustrationDays {
  const result: IllustrationDays = {};
  if (!value || typeof value !== 'object') return result;
  for (const [key, days] of Object.entries(value)) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(key) || !Array.isArray(days)) continue;
    const last = new Date(Number(key.slice(0, 4)), Number(key.slice(5)), 0).getDate();
    const valid = days.filter(day => Number.isInteger(day) && day >= 1 && day <= last);
    if (valid.length) result[key] = [...new Set<number>(valid)].slice(0, fragmentCount);
  }
  return result;
}

export function illustrationProgress(history: IllustrationDays, date: Date) {
  const key = monthKey(date);
  const days = history[key] ?? [];
  return { key, days, count: days.length, today: days.includes(date.getDate()), complete: days.length >= fragmentCount };
}

export function collectFragment(history: IllustrationDays, date: Date) {
  const { key, days, today, complete } = illustrationProgress(history, date);
  if (today || complete) return;
  const updated = [...days, date.getDate()];
  return { history: { ...history, [key]: updated }, count: updated.length };
}

export function collectedMonths(history: IllustrationDays) {
  return Object.keys(history).filter(key => history[key].length === fragmentCount).sort().reverse();
}

export function readWelcomePicture(value: unknown): WelcomePicture | undefined {
  if (!value || typeof value !== 'object' || !('startDay' in value) || !('days' in value)) return;
  const { startDay, days } = value;
  if (typeof startDay !== 'number' || !Number.isInteger(startDay) || !Array.isArray(days)) return;
  if (!Number.isFinite(new Date((startDay + fragmentCount - 1) * 86_400_000).getTime())) return;
  const valid = days.filter(day => Number.isInteger(day) && day >= startDay && day < startDay + welcomeDuration);
  return { startDay, days: [...new Set<number>(valid)].slice(0, welcomeGoal) };
}

export function welcomeProgress(welcome: WelcomePicture | undefined, date: Date) {
  if (!welcome) return;
  const day = localDay(date);
  const elapsed = day - welcome.startDay;
  const count = welcome.days.length;
  const complete = count >= welcomeGoal;
  const active = elapsed >= 0 && elapsed < welcomeDuration;
  const today = welcome.days.includes(day);
  // localDay encodes local calendar dates as UTC day numbers, independent of DST.
  // The first eligible month is the month containing the 20th calendar day.
  const firstMonth = new Date((welcome.startDay + fragmentCount - 1) * 86_400_000).toISOString().slice(0, 7);
  const pending = monthKey(date) < firstMonth;
  const featured = active || (pending && complete);
  return { day, count, complete, active, today, dayNumber: elapsed + 1, pending, featured };
}

export function collectIllustrations(player: { illustrationDays: IllustrationDays; welcome?: WelcomePicture }, date: Date) {
  const { illustrationDays, welcome } = player;
  const info = welcomeProgress(welcome, date);
  const monthly = info?.pending ? undefined : collectFragment(illustrationDays, date);
  const updated = welcome && info?.active && !info.complete && !info.today
    ? { ...welcome, days: [...welcome.days, info.day] } : undefined;
  if (!monthly && !updated) return;
  return {
    progress: { illustrationDays: monthly?.history ?? illustrationDays, welcome: updated ?? welcome },
    awards: { monthly: monthly?.count, welcome: updated?.days.length },
  };
}
