import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { AlbumFrame } from '@/anagrams/album-ui';
import { useProgress } from '@/crossword/progress';
import { vowelModeTitle } from '@/crossword/puzzles';
import { getExhibitionProgress } from '@/vowels/gallery';
import { galleryTitle, vowelExhibitions } from '@/vowels/gallery-catalog';
import { ExhibitionCover, galleryStyles } from '@/vowels/gallery-ui';

export default function VowelsScreen() {
  const { progress, error } = useProgress();

  return <AlbumFrame backLabel="На головну" onBack={() => router.dismissTo('/')}>
    <View style={styles.heading}>
      <Text accessibilityRole="header" style={galleryStyles.title}>{galleryTitle}</Text>
      <Text style={galleryStyles.subtitle}>{vowelModeTitle}</Text>
    </View>
    {error && <Text accessibilityRole="alert" style={galleryStyles.error}>Не вдалося зберегти або відновити прогрес.</Text>}
    {vowelExhibitions.map(exhibition => <ExhibitionCover key={exhibition.id} exhibition={exhibition}
      earned={getExhibitionProgress(exhibition, progress).earned} onPress={() =>
        router.push({ pathname: '/vowels/exhibition/[id]', params: { id: exhibition.id } })} />)}
  </AlbumFrame>;
}

const styles = StyleSheet.create({
  heading: { gap: 4, marginBottom: 4 },
});
