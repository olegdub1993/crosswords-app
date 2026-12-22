import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { stampAlbums, stampProgress, stampSketchPages, type StampCollection, type StampId } from '@/anagrams/album';
import { AlbumCoverArt, albumCoverColors, AlbumReward, Stamp, stampColors, StampPopup } from '@/anagrams/album-ui';
import { colors, common, Frame, IconButton } from '@/crossword/design';
import { useProgress } from '@/crossword/progress';

type StampEntry = ReturnType<typeof stampProgress> & { collection: StampCollection; label: string };

export default function StampAlbumScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { width } = useWindowDimensions();
  const compact = width < 400;
  const { anagramWords, anagramLoadFailed, ready } = useProgress();
  const [selectedId, setSelectedId] = useState<StampId>();
  const album = stampAlbums.find(item => item.id === id);
  const entries = album?.collections.map(collection => {
    const progress = stampProgress(collection, anagramWords);
    const label = progress.earned ? 'Марку здобуто'
      : progress.completed >= stampSketchPages ? 'Ескіз відкрито' : 'Ще не здобуто';
    return { collection, ...progress, label };
  }) ?? [];
  const earnedCount = entries.filter(entry => entry.earned).length;
  const albumComplete = earnedCount === entries.length;
  const selected = entries.find(entry => entry.collection.id === selectedId);

  return <Frame>
    <ScrollView contentContainerStyle={styles.content}>
      <IconButton label="До альбомів марок" icon="‹" onPress={() => router.dismissTo('/achievements/stamps')} />
      {!ready ? <ActivityIndicator accessibilityLabel="Завантажуємо альбом" color={colors.primary} />
        : album ? <>
          <View style={[styles.cover, { backgroundColor: albumCoverColors[album.id] }]}>
            <AlbumCoverArt id={album.id} />
            <View style={styles.coverCopy}>
              <Text accessibilityRole="header" style={[styles.title, compact && styles.compactCoverTitle]}>{album.title}</Text>
              <Text style={styles.count}>{earnedCount} із {entries.length} марок</Text>
            </View>
          </View>
          {!albumComplete && <AlbumReward id={album.id} earned={false} />}
          {anagramLoadFailed && <Text accessibilityRole="alert" style={styles.error}>Частину прогресу марок не вдалося відновити.</Text>}
          <View style={styles.grid}>
            {entries.map(entry => {
              const { collection, completed, total, earned, label } = entry;
              return <Pressable key={collection.id} accessibilityRole="button"
                accessibilityLabel={`${collection.title}. ${label}`} accessibilityHint="Збільшити марку"
                onPress={() => setSelectedId(collection.id)}
                style={({ pressed }) => [styles.card, compact && styles.compactCard, earned && styles.earnedCard, pressed && common.pressed]}>
                <Stamp id={collection.id} completed={completed} total={total} size={compact ? 60 : 66} />
                <View style={compact && styles.compactTitleSlot}>
                  <Text style={[styles.stampTitle, compact && styles.compactTitle]}>{collection.title}</Text>
                </View>
                <Text style={[styles.stampStatus, earned && styles.earnedStatus]}>{label}</Text>
              </Pressable>;
            })}
          </View>
          {albumComplete && <AlbumReward id={album.id} earned />}
        </> : <Text accessibilityRole="header" style={styles.missing}>Альбом не знайдено</Text>}
    </ScrollView>
    {ready && selected && <StampDetails entry={selected} onClose={() => setSelectedId(undefined)} />}
  </Frame>;
}

function StampDetails({ entry, onClose }: { entry: StampEntry; onClose: () => void }) {
  const { collection, completed, total, earned, label } = entry;
  return <StampPopup collection={collection} completed={completed} title={collection.title} onClose={onClose}>
    <Text style={[styles.detailStatus, earned && styles.earnedStatus]}>{label}</Text>
    {!earned && <>
      <Text style={styles.stampRequirement}>Розв’яжи всі анаграми цього розділу, щоб здобути марку.</Text>
      <Text style={styles.stampStatus}>Розв’язано {completed} із {total} сторінок</Text>
    </>}
  </StampPopup>;
}

const styles = StyleSheet.create({
  content: { padding: 18, gap: 13 },
  cover: { minHeight: 138, padding: 16, borderRadius: 18, overflow: 'hidden', justifyContent: 'center' },
  coverCopy: { width: '59%', alignItems: 'flex-start', gap: 8 },
  title: { color: stampColors.ivory, fontSize: 28, lineHeight: 33, fontWeight: '900', letterSpacing: -0.6 },
  count: { color: stampColors.forest, backgroundColor: '#F9E4A2', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 8, fontSize: 12, fontWeight: '800' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 9 },
  card: { width: '49%', minHeight: 146, justifyContent: 'center', alignItems: 'center', gap: 5, padding: 9, borderRadius: 13, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  compactCoverTitle: { fontSize: 23, lineHeight: 28 },
  compactCard: { paddingHorizontal: 6, paddingVertical: 8, gap: 4 },
  compactTitleSlot: { alignSelf: 'stretch', justifyContent: 'center', minHeight: 32 },
  compactTitle: { fontSize: 13, lineHeight: 16 },
  earnedCard: { borderColor: '#C7E1D1', backgroundColor: '#F2F8F1' },
  stampTitle: { color: colors.ink, fontSize: 14, fontWeight: '800', textAlign: 'center' },
  stampStatus: { color: colors.muted, fontSize: 12, fontWeight: '700', textAlign: 'center' },
  earnedStatus: { color: stampColors.forest },
  missing: { color: colors.ink, fontSize: 24, fontWeight: '900' },
  error: { color: '#9A303E', fontSize: 13 },
  stampRequirement: { alignSelf: 'center', maxWidth: 280, color: colors.ink, fontSize: 14, lineHeight: 19, textAlign: 'center' },
  detailStatus: { color: colors.muted, fontSize: 14, fontWeight: '800', textAlign: 'center' },
});
