import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { albumProgress, albumSections, sectionUnlockPages, stampAlbums, type AnagramWords, type StampAlbum, type StampId } from '@/anagrams/album';
import { AlbumCoverArt, albumCoverColors, AlbumFrame, AlbumReward, Stamp, StampMeter, stampColors } from '@/anagrams/album-ui';
import { colors, common, tones } from '@/crossword/design';
import { useProgress } from '@/crossword/progress';

const sectionTones: Record<StampId, keyof typeof tones> = {
  printshop: 'apricot',
  square: 'yellow',
  cafe: 'peach',
  tram: 'mint',
  roofs: 'periwinkle',
  clock: 'slate',
  cinema: 'rose',
  bridge: 'sky',
  train: 'sand',
  dawn: 'coral',
  'attic-suitcase': 'coral',
  'attic-camera': 'sky',
  'attic-radio': 'sage',
  'attic-typewriter': 'yellow',
  'attic-cassette': 'blue',
  'attic-globe': 'mint',
  'attic-binoculars': 'rose',
  'attic-sewing': 'aqua',
  'attic-gramophone': 'periwinkle',
  'attic-chest': 'apricot',
  'carpathians-signpost': 'sage',
  'carpathians-footbridge': 'sand',
  'carpathians-waterfall': 'aqua',
  'carpathians-hut': 'apricot',
  'carpathians-trembita': 'rose',
  'carpathians-meadow': 'mint',
  'carpathians-flock': 'yellow',
  'carpathians-lake': 'sky',
  'carpathians-tent': 'coral',
  'carpathians-summit': 'periwinkle',
};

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
  const albumComplete = earned === sections.length;

  return <>
    <View style={[styles.cover, { backgroundColor: albumCoverColors[album.id] }]}>
      <AlbumCoverArt id={album.id} />
      <View style={styles.coverCopy}>
        <Text accessibilityRole="header" style={styles.series}>{album.title}</Text>
        <Text style={styles.medallion}>{earned} з {sections.length} розділів</Text>
      </View>
    </View>
    {!albumComplete && <Text style={styles.description}>{album.completionHint}</Text>}
    <View style={styles.progress}>
      <Text style={styles.progressText}>Розв’язано {completed} із {total} анаграм</Text>
      <StampMeter completed={completed} total={total} />
    </View>
    {anagramLoadFailed && <Text accessibilityRole="alert" style={styles.error}>Частину прогресу анаграм не вдалося відновити.</Text>}
    <View style={styles.list}>
      {sections.map(({ collection, completed, total, earned, lock }) => {
        const tone = tones[sectionTones[collection.id]];
        const shownAsComplete = earned && !lock;
        const status = lock ? `До відкриття · ${lock.completed} із ${sectionUnlockPages}` : `${completed} із ${total}`;
        const label = [collection.title, lock && 'Розділ закрито', status, earned && 'Марку здобуто'].filter(Boolean).join('. ');
        return <Pressable key={collection.id} accessibilityRole="button" accessibilityLabel={label}
          onPress={() => router.push({ pathname: '/anagrams/collection/[id]', params: { id: collection.id } })}
          style={({ pressed }) => [styles.card, { backgroundColor: tone.paper, borderColor: tone.art },
            shownAsComplete && styles.earned, pressed && common.pressed]}>
          <View style={[styles.stampPanel, { backgroundColor: shownAsComplete ? tones.mint.paper : tone.art }]}>
            <Stamp id={collection.id} completed={completed} total={total} size={44} locked={!!lock} lockColor={tone.dark} />
          </View>
          <View style={styles.cardCopy}>
            <Text style={styles.cardTitle}>{collection.title}</Text>
            <Text style={[styles.cardStatus, { color: shownAsComplete ? stampColors.forest : tone.dark }]}>
              {shownAsComplete ? '✓ Пройдено' : status}
            </Text>
            <View style={styles.cardMeter}>
              <StampMeter completed={lock?.completed ?? completed} total={lock ? sectionUnlockPages : total} accent={tone.dark} />
            </View>
          </View>
        </Pressable>;
      })}
    </View>
    {albumComplete && <AlbumReward id={album.id} earned />}
  </>;
}

const styles = StyleSheet.create({
  title: { color: colors.ink, fontSize: 30, fontWeight: '900', letterSpacing: -0.75 },
  description: { color: colors.muted, fontSize: 14, lineHeight: 19 },
  cover: { minHeight: 152, padding: 15, borderRadius: 18, overflow: 'hidden', justifyContent: 'center' },
  coverCopy: { width: '54%', gap: 5, alignItems: 'flex-start' },
  series: { color: stampColors.ivory, fontSize: 28, lineHeight: 33, fontWeight: '900', letterSpacing: -0.65 },
  medallion: { color: stampColors.forest, backgroundColor: '#F9E4A2', paddingVertical: 5, paddingHorizontal: 8, borderRadius: 7, fontSize: 12, fontWeight: '800' },
  progress: { gap: 6 },
  progressText: { color: stampColors.forest, fontSize: 13, fontWeight: '800' },
  list: { gap: 7 },
  card: { minHeight: 86, borderRadius: 12, borderWidth: 1, overflow: 'hidden', flexDirection: 'row' },
  stampPanel: { width: 66, justifyContent: 'center', alignItems: 'center' },
  earned: { backgroundColor: stampColors.mint, borderColor: '#A8C9B7' },
  cardCopy: { flex: 1, minWidth: 0, gap: 3, justifyContent: 'center', paddingVertical: 7, paddingHorizontal: 7 },
  cardTitle: { color: colors.ink, fontSize: 15, fontWeight: '800' },
  cardStatus: { fontSize: 12, fontWeight: '700' },
  cardMeter: { marginTop: 6 },
  error: { color: '#9A303E', fontSize: 14 },
});
