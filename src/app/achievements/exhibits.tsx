import { router } from 'expo-router';
import { View } from 'react-native';

import { AchievementPage, useCoverHeights } from '@/crossword/achievement-page';
import { useProgress } from '@/crossword/progress';
import { getExhibitionProgress } from '@/vowels/gallery';
import { galleryTitle, vowelExhibitions } from '@/vowels/gallery-catalog';
import { ExhibitionCover } from '@/vowels/gallery-ui';

export default function ExhibitionsScreen() {
  const { progress } = useProgress();
  const { coverHeight, measureCover } = useCoverHeights();
  return <AchievementPage title={galleryTitle}>
    <View style={{ gap: 9 }}>
      {vowelExhibitions.map(exhibition => <ExhibitionCover key={exhibition.id} exhibition={exhibition}
        earned={getExhibitionProgress(exhibition, progress).earned} minHeight={coverHeight}
        onCopyLayout={event => measureCover(exhibition.id, event.nativeEvent.layout.height)} onPress={() =>
          router.push({ pathname: '/vowel-exhibitions/[id]', params: { id: exhibition.id } })} />)}
    </View>
  </AchievementPage>;
}
