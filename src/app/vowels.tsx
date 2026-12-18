import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AlbumFrame } from '@/anagrams/album-ui';
import { colors, common } from '@/crossword/design';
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
    <ExhibitionCover upcoming />
    <Pressable accessibilityRole="button" onPress={() => router.push('/vowels/starter')}
      style={({ pressed }) => [styles.starter, pressed && common.pressed]}>
      <Text style={styles.starterText}>Стартова добірка</Text>
      <Text aria-hidden style={styles.starterText}>›</Text>
    </Pressable>
  </AlbumFrame>;
}

const styles = StyleSheet.create({
  heading: { gap: 4, marginBottom: 4 },
  starter: { minHeight: 44, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'space-between',
    flexDirection: 'row', gap: 8, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  starterText: { color: colors.darkPurple, fontSize: 14, fontWeight: '800' },
});
