import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';

import { albumProgress, stampAlbums, type StampAlbum } from '@/anagrams/album';
import { AlbumCoverArt, albumCoverColors, stampColors } from '@/anagrams/album-ui';
import { AchievementPage, useCoverHeights } from '@/crossword/achievement-page';
import { common } from '@/crossword/design';
import { useProgress } from '@/crossword/progress';

const albumCoverPadding = 15;

export default function StampAlbumsScreen() {
  const { anagramWords, anagramLoadFailed } = useProgress();
  const { coverHeight, measureCover } = useCoverHeights();
  return <AchievementPage title="Альбоми марок">
    {anagramLoadFailed && <Text accessibilityRole="alert" style={styles.error}>Частину прогресу анаграм не вдалося відновити.</Text>}
    <View style={styles.section}>
      {stampAlbums.map(album => <StampAlbumCard key={album.id} album={album}
        earned={albumProgress(anagramWords, album.collections).earned} minHeight={coverHeight}
        onCopyLayout={event => measureCover(album.id, event.nativeEvent.layout.height + albumCoverPadding * 2)} />)}
    </View>
  </AchievementPage>;
}

function StampAlbumCard({ album, earned, minHeight, onCopyLayout }: {
  album: StampAlbum;
  earned: number;
  minHeight: number;
  onCopyLayout: (event: LayoutChangeEvent) => void;
}) {
  const { width } = useWindowDimensions();
  const compact = width <= 340;
  const count = `${earned} із ${album.collections.length} марок`;
  return <Pressable accessibilityRole="button"
    accessibilityLabel={`${album.title}. ${count}`} accessibilityHint="Відкрити альбом"
    onPress={() => router.push({ pathname: '/stamp-albums/[id]', params: { id: album.id } })}
    style={({ pressed }) => [styles.albumCard, pressed && common.pressed]}>
    <View aria-hidden style={[styles.albumFace, { minHeight, backgroundColor: albumCoverColors[album.id] }]}>
      <AlbumCoverArt id={album.id} />
      <View onLayout={onCopyLayout} style={[styles.albumCopy, compact && styles.compactAlbumCopy]}>
        <Text style={[styles.albumTitle, compact && styles.compactAlbumTitle]}>{album.title}</Text>
        <View style={styles.albumMeta}>
          <Text style={styles.albumCount}>{count}</Text>
          <Text style={styles.albumArrow}>→</Text>
        </View>
      </View>
    </View>
  </Pressable>;
}

const styles = StyleSheet.create({
  section: { gap: 9 },
  error: { color: '#9A303E', fontSize: 13 },
  albumCard: { borderRadius: 18, overflow: 'hidden' },
  albumFace: { justifyContent: 'center', padding: albumCoverPadding },
  albumCopy: { width: '58%', gap: 8 },
  albumTitle: { color: stampColors.ivory, fontSize: 23, fontWeight: '900', letterSpacing: -0.4 },
  compactAlbumCopy: { width: '53%', gap: 6 },
  compactAlbumTitle: { fontSize: 20, lineHeight: 24 },
  albumMeta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  albumCount: { color: stampColors.forest, backgroundColor: '#F9E4A2', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, fontSize: 12, fontWeight: '800' },
  albumArrow: { color: stampColors.ivory, fontSize: 17, fontWeight: '800' },
});
