import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { albumProgress, stampAlbums } from '@/anagrams/album';
import { AlbumCoverArt, albumCoverColors, AlbumFrame, stampColors } from '@/anagrams/album-ui';
import { colors, common } from '@/crossword/design';
import { useProgress } from '@/crossword/progress';

export default function AnagramCatalogScreen() {
  const { album: previousAlbumId } = useLocalSearchParams<{ album?: string }>();
  const previousAlbum = stampAlbums.find(item => item.id === previousAlbumId);
  const { anagramWords, anagramLoadFailed } = useProgress();

  if (previousAlbum) return <Redirect href={{ pathname: '/anagrams/album/[id]', params: { id: previousAlbum.id } }} />;

  return <AlbumFrame backLabel="Назад" onBack={() => router.canGoBack() ? router.back() : router.replace('/')}>
    <Text accessibilityRole="header" style={styles.heading}>Колекції анаграм</Text>
    {anagramLoadFailed && <Text accessibilityRole="alert" style={styles.error}>Частину прогресу анаграм не вдалося відновити.</Text>}
    {stampAlbums.map(album => {
      const { earned } = albumProgress(anagramWords, album.collections);
      const count = `${earned} з ${album.collections.length} розділів`;
      return <Pressable key={album.id} accessibilityRole="button" accessibilityLabel={`${album.title}. ${count}`}
        accessibilityHint="Відкрити колекцію анаграм"
        onPress={() => router.push({ pathname: '/anagrams/album/[id]', params: { id: album.id } })}
        style={({ pressed }) => [styles.cover, { backgroundColor: albumCoverColors[album.id] }, pressed && common.pressed]}>
        <AlbumCoverArt id={album.id} />
        <View style={styles.copy}>
          <Text style={styles.title}>{album.title}</Text>
          <View style={styles.meta}>
            <Text style={styles.count}>{count}</Text>
            <Text aria-hidden style={styles.arrow}>→</Text>
          </View>
        </View>
      </Pressable>;
    })}
  </AlbumFrame>;
}

const styles = StyleSheet.create({
  heading: { color: colors.ink, fontSize: 30, fontWeight: '900', letterSpacing: -0.75 },
  cover: { minHeight: 128, padding: 15, borderRadius: 18, overflow: 'hidden', justifyContent: 'center' },
  copy: { width: '57%', gap: 7 },
  title: { color: stampColors.ivory, fontSize: 23, fontWeight: '900', letterSpacing: -0.4 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  count: { color: stampColors.forest, backgroundColor: '#F9E4A2', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 7, fontSize: 12, fontWeight: '800' },
  arrow: { color: stampColors.ivory, fontSize: 17, fontWeight: '800' },
  error: { color: '#9A303E', fontSize: 14 },
});
