import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { albumProgress, albumSections, sectionUnlockPages, stampAlbums, type AnagramWords, type StampAlbum } from '@/anagrams/album';
import { AlbumCoverArt, albumCoverColors, AlbumFrame, AlbumReward, Stamp, StampMeter, stampColors } from '@/anagrams/album-ui';
import { colors, common } from '@/crossword/design';
import { useProgress } from '@/crossword/progress';

export default function AnagramAlbumScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const album = stampAlbums.find(item => item.id === id);
  const { anagramWords, anagramLoadFailed } = useProgress();

  return <AlbumFrame backLabel="До колекцій анаграм" onBack={() => router.dismissTo('/anagrams')}>
    {album ? <AlbumContent album={album} anagramWords={anagramWords} anagramLoadFailed={anagramLoadFailed} />
      : <Text accessibilityRole="header" style={styles.title}>Колекцію не знайдено</Text>}
  </AlbumFrame>;
}

function AlbumContent({ album, anagramWords, anagramLoadFailed }: {
  album: StampAlbum; anagramWords: AnagramWords; anagramLoadFailed: boolean;
}) {
  const { completed, total, earned } = albumProgress(anagramWords, album.collections);
  const sections = albumSections(anagramWords, album.collections);

  return <>
    <View style={[styles.cover, { backgroundColor: albumCoverColors[album.id] }]}>
      <AlbumCoverArt id={album.id} />
      <View style={styles.coverCopy}>
        <Text accessibilityRole="header" style={styles.series}>{album.title}</Text>
        <Text style={styles.medallion}>{earned} із {sections.length} марок</Text>
      </View>
    </View>
    <Text style={styles.description}>Розв’яжи всі анаграми розділу, щоб здобути його марку.</Text>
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
    <AlbumReward id={album.id} earned={earned === sections.length} />
  </>;
}

const styles = StyleSheet.create({
  title: { color: colors.ink, fontSize: 30, fontWeight: '900', letterSpacing: -0.75 },
  description: { color: colors.muted, fontSize: 14, lineHeight: 19 },
  cover: { minHeight: 152, padding: 15, borderRadius: 18, overflow: 'hidden', justifyContent: 'center' },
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
  error: { color: '#9A303E', fontSize: 14 },
});
