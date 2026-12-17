import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { albumProgress, albumSections, anagramSeriesTitle, sectionUnlockPages } from '@/anagrams/album';
import { AlbumFrame, CitySkyline, Stamp, StampMeter, stampColors } from '@/anagrams/album-ui';
import { colors, common } from '@/crossword/design';
import { useProgress } from '@/crossword/progress';

export default function AnagramCatalogScreen() {
  const { anagramWords, anagramLoadFailed } = useProgress();
  const { completed, total, earned } = albumProgress(anagramWords);
  const sections = albumSections(anagramWords);

  return <AlbumFrame backLabel="Назад" onBack={() => router.canGoBack() ? router.back() : router.replace('/')}>
    <View style={styles.heading}>
      <Text accessibilityRole="header" style={styles.title}>Колекція анаграм</Text>
      <Text style={styles.description}>Розв’яжи всі анаграми розділу, щоб здобути його марку.</Text>
    </View>
    <View style={styles.cover}>
      <CitySkyline />
      <View style={styles.coverCopy}>
        <Text accessibilityRole="header" style={styles.series}>{anagramSeriesTitle}</Text>
        <Text style={styles.medallion}>{earned} із {sections.length} марок</Text>
      </View>
    </View>
    <View style={styles.progress}>
      <Text style={styles.progressText}>Розв’язано {completed} із {total} анаграм</Text>
      <StampMeter completed={completed} total={total} />
    </View>
    {anagramLoadFailed && <Text accessibilityRole="alert" style={styles.error}>Частину прогресу анаграм не вдалося відновити.</Text>}
    <View style={styles.grid}>
      {sections.map(({ collection, completed, total, earned, lock }) => {
        const status = lock ? `До відкриття · ${lock.completed} із ${sectionUnlockPages}` : `${completed} із ${total}`;
        const label = [collection.title, lock && 'Розділ закрито', status, earned && 'Марку здобуто'].filter(Boolean).join('. ');
        return <Pressable key={collection.id} accessibilityRole="button" accessibilityLabel={label}
          onPress={() => router.push({ pathname: '/anagrams/collection/[id]', params: { id: collection.id } })}
          style={({ pressed }) => [styles.card, lock ? styles.locked : earned && styles.earned, pressed && common.pressed]}>
          <Stamp id={collection.id} completed={completed} total={total} size={34} locked={!!lock} />
          <View style={styles.cardCopy}>
            <Text style={styles.cardTitle}>{collection.title}</Text>
            <Text style={[styles.cardStatus, lock && styles.lockStatus]}>{earned && !lock ? '✓ ' : ''}{status}</Text>
            {lock && <StampMeter completed={lock.completed} total={sectionUnlockPages} />}
          </View>
        </Pressable>;
      })}
    </View>
    {earned === sections.length
      ? <View style={styles.panorama}>
        <Image source={require('../../../assets/anagram-stamps/city-panorama.jpg')}
          accessible accessibilityLabel="Місто після заходу сонця. Ліхтарі освітлюють міст, яким їде трамвай."
          contentFit="cover" style={styles.panoramaArt} />
        <Text accessibilityRole="header" style={styles.panoramaTitle}>Панорама міста</Text>
      </View>
      : <Text style={styles.footer}>За всі {sections.length} марок відкривається панорама міста.</Text>}
  </AlbumFrame>;
}

const styles = StyleSheet.create({
  heading: { gap: 4 },
  title: { color: colors.ink, fontSize: 30, fontWeight: '900', letterSpacing: -0.75 },
  description: { color: colors.muted, fontSize: 14, lineHeight: 19 },
  cover: { minHeight: 152, padding: 15, borderRadius: 18, backgroundColor: stampColors.forest, overflow: 'hidden', justifyContent: 'center' },
  coverCopy: { width: '59%', gap: 5, alignItems: 'flex-start' },
  series: { color: stampColors.ivory, fontSize: 28, lineHeight: 33, fontWeight: '900', letterSpacing: -0.65 },
  medallion: { color: stampColors.forest, backgroundColor: '#F9E4A2', paddingVertical: 5, paddingHorizontal: 8, borderRadius: 7, fontSize: 12, fontWeight: '800' },
  progress: { gap: 6 },
  progressText: { color: stampColors.forest, fontSize: 13, fontWeight: '800' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 7 },
  card: { width: '49%', minHeight: 65, padding: 7, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white, flexDirection: 'row', alignItems: 'center', gap: 7 },
  locked: { backgroundColor: '#F7F1FA' },
  lockStatus: { color: colors.darkPurple },
  earned: { backgroundColor: stampColors.mint, borderColor: '#A8C9B7' },
  cardCopy: { flex: 1, gap: 3 },
  cardTitle: { color: colors.ink, fontSize: 13, fontWeight: '800' },
  cardStatus: { color: stampColors.forest, fontSize: 11, fontWeight: '700' },
  panorama: { borderRadius: 18, padding: 7, borderWidth: 1, borderColor: '#E6D7B5', backgroundColor: '#FFF9E9' },
  panoramaArt: { width: '100%', aspectRatio: 1.5, borderRadius: 11, backgroundColor: '#24374C' },
  panoramaTitle: { color: stampColors.forest, fontSize: 20, fontWeight: '900', paddingHorizontal: 8, paddingVertical: 9 },
  footer: { color: colors.muted, fontSize: 12, lineHeight: 17, fontWeight: '600' },
  error: { color: '#9A303E', fontSize: 14 },
});
