import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { AlbumFrame, StampMeter } from '@/anagrams/album-ui';
import { colors, tones } from '@/crossword/design';
import { useProgress } from '@/crossword/progress';
import { getExhibitionProgress } from '@/vowels/gallery';
import { vowelExhibitions } from '@/vowels/gallery-catalog';
import { ExhibitCard, ExhibitionCover, galleryStyles } from '@/vowels/gallery-ui';

export default function ExhibitionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const exhibition = vowelExhibitions.find(item => item.id === id);
  const { progress, error } = useProgress();
  const gallery = exhibition && getExhibitionProgress(exhibition, progress);

  return <AlbumFrame backLabel="До галереї слів" onBack={() => router.dismissTo('/vowels')}>
    {exhibition && gallery ? <>
      <ExhibitionCover exhibition={exhibition} earned={gallery.earned} />
      {gallery.earned < gallery.sections.length &&
        <Text style={styles.description}>Збери всі експонати, щоб завершити виставку.</Text>}
      <View style={styles.progress} accessibilityRole="progressbar" accessibilityLabel="Розв’язано кросвордів"
        aria-valuemin={0} aria-valuenow={gallery.completed} aria-valuemax={gallery.total}>
        <Text style={styles.progressText}>Розв’язано {gallery.completed} із {gallery.total}</Text>
        <StampMeter completed={gallery.completed} total={gallery.total} accent={tones.mint.dark} />
      </View>
      {error && <Text accessibilityRole="alert" style={galleryStyles.error}>Не вдалося зберегти або відновити прогрес.</Text>}
      {gallery.sections.map(section => <ExhibitCard key={section.id} section={section}
        onPress={() => router.push({ pathname: '/vowels/exhibit/[id]', params: { id: section.id } })} />)}
    </> : <Text accessibilityRole="header" style={galleryStyles.title}>Виставку не знайдено</Text>}
  </AlbumFrame>;
}

const styles = StyleSheet.create({
  description: { color: colors.muted, fontSize: 14, lineHeight: 19 },
  progress: { gap: 6, marginBottom: 2 },
  progressText: { color: colors.ink, fontSize: 15, fontWeight: '900' },
});
