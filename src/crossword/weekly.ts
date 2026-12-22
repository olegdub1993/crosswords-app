import { localDay, weeklyPuzzles, type WeeklyPuzzle } from './puzzles';

export const weeklyPuzzleTitle = 'Кросворд тижня';

export function getWeeklySchedule(startDay: number, date: Date) {
  const weekIndex = Math.floor(Math.max(0, localDay(date) - startDay) / 7);
  const current: WeeklyPuzzle | undefined = weeklyPuzzles[weekIndex];
  return {
    week: weekIndex + 1,
    current,
    archived: weeklyPuzzles.slice(0, weekIndex),
  };
}
