import { AchievementPage } from '@/crossword/achievement-page';
import { workshopTitle } from '@/crossword/word-workshop';
import { WordWorkshopCard } from '@/crossword/word-workshop-card';

export default function RanksScreen() {
  return <AchievementPage title={workshopTitle}>
    <WordWorkshopCard />
  </AchievementPage>;
}
