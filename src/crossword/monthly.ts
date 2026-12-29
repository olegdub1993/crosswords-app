export const fragmentCount = 20;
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
