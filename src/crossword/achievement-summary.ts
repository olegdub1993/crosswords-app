import { albumProgress, allStampCollections } from '@/anagrams/album';
import { getExhibitionProgress } from '@/vowels/gallery';
import { vowelExhibitions } from '@/vowels/gallery-catalog';

import { collectedMonths, welcomeGoal } from './monthly';
import { useProgress } from './progress';
import { getBadgeProgress, leagues } from './puzzles';
import { getWorkshopStanding } from './word-workshop';

const themes = leagues.flatMap(league => league.collections);
export const badgeCount = themes.length;
export const exhibitCount = vowelExhibitions.reduce((sum, exhibition) => sum + exhibition.exhibits.length, 0);

export function useAchievementSummary() {
  const { progress, leagueProgress, anagramWords, anagramLoadFailed, illustrationDays, welcome } = useProgress();
  const { current, earned } = getWorkshopStanding(progress, anagramWords);
  const medals = leagueProgress.filter(item => item.medal).length;
  const badges = themes.filter(theme => getBadgeProgress(theme, progress).earned).length;
  const stamps = albumProgress(anagramWords, allStampCollections).earned;
  const exhibits = vowelExhibitions.reduce((sum, exhibition) => sum + getExhibitionProgress(exhibition, progress).earned, 0);

  return {
    current, earned, medals, badges, stamps, exhibits, anagramLoadFailed,
    totalEarned: earned + medals + badges + stamps + exhibits + collectedMonths(illustrationDays).length
      + (welcome?.days.length === welcomeGoal ? 1 : 0),
  };
}
