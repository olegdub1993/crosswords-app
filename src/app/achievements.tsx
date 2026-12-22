import { router } from 'expo-router';
import { type ComponentRef, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';

import { albumProgress, stampAlbums, type StampAlbum } from '@/anagrams/album';
import { AlbumCoverArt, albumCoverColors, stampColors } from '@/anagrams/album-ui';
import { colors, common, Frame, IconButton, MedalIcon, MedalPlate, tones } from '@/crossword/design';
import { ThemeBadgeCollection } from '@/crossword/badge-collection';
import { CardProgressBar } from '@/crossword/league-ui';
import { useProgress } from '@/crossword/progress';
import { WordWorkshopCard } from '@/crossword/word-workshop-card';
import { vowelCollections } from '@/crossword/puzzle-collections';
import { getVowelCollectionProgress, leagues, type LeagueId, type LeagueProgress, vowelModeTitle } from '@/crossword/puzzles';
import { getExhibitionProgress } from '@/vowels/gallery';
import { galleryTitle, vowelExhibitions } from '@/vowels/gallery-catalog';
import { ExhibitionCover } from '@/vowels/gallery-ui';

const albumCoverPadding = 15;
const categories = ['Медалі', 'Бейджі', 'Марки', 'Експонати'] as const;
const minimumCoverHeight = 128;

export default function AchievementsScreen() {
  const { progress, ready, error, leagueProgress, legacyBadges, anagramWords } = useProgress();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const anchors = useRef<Partial<Record<typeof categories[number], number>>>({});
  const measure = (category: typeof categories[number], event: LayoutChangeEvent) => {
    anchors.current[category] = event.nativeEvent.layout.y;
  };
  const [selectedMedal, setSelectedMedal] = useState<LeagueId | null>(null);
  const [coverContentHeights, setCoverContentHeights] = useState<Record<string, number>>({});
  const coverHeight = Math.max(minimumCoverHeight, ...Object.values(coverContentHeights));
  const medalDetails = leagueProgress.find(({ league }) => league.id === selectedMedal);
  const puzzleBadges = vowelCollections.filter(collection => getVowelCollectionProgress(collection, progress).earned);

  function measureCover(id: string, height: number) {
    const measured = Math.ceil(height);
    setCoverContentHeights(previous => previous[id] === measured ? previous : { ...previous, [id]: measured });
  }

  return <Frame>
    <ScrollView ref={scroll} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <IconButton label="Назад" icon="‹" onPress={() => router.dismissTo('/profile')} />
        <Text accessibilityRole="header" style={styles.title}>Досягнення</Text>
      </View>
      {error && <Text accessibilityRole="alert" style={styles.error}>Не вдалося відновити прогрес на цьому пристрої.</Text>}
      {ready ? <>
        <WordWorkshopCard />
        <View style={styles.shortcuts}>
          {categories.map(category => <Pressable key={category} accessibilityRole="button"
            onPress={() => {
              const y = anchors.current[category];
              if (y !== undefined) scroll.current?.scrollTo({ y: Math.max(0, y - 12), animated: true });
            }}
            style={({ pressed }) => [styles.shortcut, pressed && common.pressed]}>
            <Text style={styles.shortcutText}>{category} ↓</Text>
          </Pressable>)}
        </View>
        <View onLayout={event => measure('Медалі', event)} style={styles.section}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>Медалі за ліги</Text>
          {leagueProgress.map(({ league, medal }) => {
            const tone = tones[league.tone];
            const status = medal ? 'Здобуто' : 'Ще не здобуто';
            return <Pressable key={league.id} accessibilityRole="button" accessibilityLabel={`${league.medal}. ${status}`}
              onPress={() => setSelectedMedal(league.id)}
              style={({ pressed }) => [
                styles.medalRow, medal && { backgroundColor: tone.detail, borderColor: tone.art }, pressed && common.pressed,
              ]}>
              <MedalIcon leagueId={league.id} size={56} muted={!medal} />
              <View style={styles.medalCopy}>
                <Text style={styles.medalTitle}>{league.medal}</Text>
                <Text style={[styles.status, medal && [styles.earnedStatus, { color: tone.dark, backgroundColor: tone.paper }]]}>
                  {status}
                </Text>
              </View>
              <Text aria-hidden style={styles.arrow}>›</Text>
            </Pressable>;
          })}
        </View>
        <View onLayout={event => measure('Бейджі', event)}>
          <ThemeBadgeCollection progress={progress} legacyBadges={legacyBadges} />
        </View>
        <View onLayout={event => measure('Марки', event)} style={styles.section}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>Альбоми марок</Text>
          {stampAlbums.map(album => <StampAlbumCard key={album.id} album={album}
            earned={albumProgress(anagramWords, album.collections).earned} minHeight={coverHeight}
            onCopyLayout={event => measureCover(album.id, event.nativeEvent.layout.height + albumCoverPadding * 2)} />)}
        </View>
        <View onLayout={event => measure('Експонати', event)} style={styles.section}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>{galleryTitle}</Text>
          {vowelExhibitions.map(exhibition => <ExhibitionCover key={exhibition.id} exhibition={exhibition}
            earned={getExhibitionProgress(exhibition, progress).earned} minHeight={coverHeight}
            onCopyLayout={event => measureCover(exhibition.id, event.nativeEvent.layout.height)} onPress={() =>
              router.push({ pathname: '/vowel-exhibitions/[id]', params: { id: exhibition.id } })} />)}
        </View>
        {puzzleBadges.length > 0 && <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>Бейджі за головоломки</Text>
          {puzzleBadges.map(({ id, title }) => <View key={id} style={styles.medalRow}>
            <View aria-hidden style={[styles.puzzleBadgeIcon, { backgroundColor: tones.mint.paper, borderColor: tones.mint.art }]}>
              <Text style={[styles.puzzleBadgeGlyph, { color: tones.mint.dark }]}>І</Text>
            </View>
            <View style={styles.medalCopy}>
              <Text accessibilityRole="header" style={styles.medalTitle}>{vowelModeTitle}</Text>
              <Text style={styles.status}>{title} · Здобуто</Text>
            </View>
          </View>)}
        </View>}
      </> : <ActivityIndicator accessibilityLabel="Завантажуємо досягнення" color={colors.primary} />}
    </ScrollView>
    {medalDetails && <MedalDetails standing={medalDetails} onClose={() => setSelectedMedal(null)} />}
  </Frame>;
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

function MedalDetails({ standing, onClose }: { standing: LeagueProgress; onClose: () => void }) {
  const { height } = useWindowDimensions();
  const { league, medal, starterCompleted, unlocked } = standing;
  const total = league.starterIds.length;
  const tone = tones[league.tone];
  const previousLeague = leagues[leagues.indexOf(league) - 1];

  return <Modal transparent animationType="fade" onRequestClose={onClose}>
    <View style={styles.modalBackdrop}>
      <View accessibilityViewIsModal onAccessibilityEscape={onClose} style={[styles.modalSheet, { maxHeight: height - 32 }]}>
        <ScrollView style={styles.modalBody} contentContainerStyle={styles.modalContent} bounces={false}>
          <MedalPlate leagueId={league.id} size={102} />
          <Text accessibilityRole="header" style={styles.modalTitle}>{league.medal}</Text>
          <Text style={[styles.modalStatus, medal && { color: tone.dark, backgroundColor: tone.paper }]}>
            {medal ? 'Здобуто' : 'Ще не здобуто'}
          </Text>
          {medal ? <Text style={styles.modalDescription}>
            {starterCompleted === total ? 'Усі кросворди ліги розв’язано.' : 'Медаль збережено за попереднє проходження ліги.'}
          </Text> : <>
            <Text style={styles.modalDescription}>Розв’яжи всі кросворди цієї ліги, щоб здобути медаль.</Text>
            <View style={[styles.modalProgress, { backgroundColor: tone.paper }]}>
              <Text style={[styles.modalProgressText, { color: tone.dark }]}>Розв’язано {starterCompleted} із {total}</Text>
              <CardProgressBar completed={starterCompleted} total={total} tone={tone} />
            </View>
            {!unlocked && previousLeague && <Text style={styles.modalDescription}>
              Щоб відкрити лігу, набери {league.pointsToUnlock} балів у Лізі {previousLeague.name}.
            </Text>}
          </>}
        </ScrollView>
        <Pressable accessibilityRole="button" onPress={onClose}
          style={({ pressed }) => [common.button, styles.modalClose, pressed && common.pressed]}>
          <Text style={common.buttonText}>Закрити</Text>
        </Pressable>
      </View>
    </View>
  </Modal>;
}

const styles = StyleSheet.create({
  content: { padding: 18, gap: 20 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { flex: 1, color: colors.ink, fontSize: 30, fontWeight: '900', letterSpacing: -0.8 },
  shortcuts: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  shortcut: { flexBasis: '47%', flexGrow: 1, backgroundColor: colors.primarySoft, minHeight: 44, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  shortcutText: { fontSize: 14, color: colors.primaryDark, fontWeight: '800' },
  section: { gap: 9 },
  sectionTitle: { color: colors.ink, fontSize: 21, fontWeight: '900', letterSpacing: -0.35 },
  albumCard: { borderRadius: 18, overflow: 'hidden' },
  albumFace: { justifyContent: 'center', padding: albumCoverPadding },
  albumCopy: { width: '58%', gap: 8 },
  albumTitle: { color: stampColors.ivory, fontSize: 23, fontWeight: '900', letterSpacing: -0.4 },
  compactAlbumCopy: { width: '53%', gap: 6 },
  compactAlbumTitle: { fontSize: 20, lineHeight: 24 },
  albumMeta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  albumCount: { color: stampColors.forest, backgroundColor: '#F9E4A2', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, fontSize: 12, fontWeight: '800' },
  albumArrow: { color: stampColors.ivory, fontSize: 17, fontWeight: '800' },
  medalRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 16,
    borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white,
  },
  medalCopy: { flex: 1, gap: 4 },
  medalTitle: { color: colors.ink, fontSize: 17, fontWeight: '800' },
  status: { color: colors.muted, fontSize: 13, fontWeight: '700', alignSelf: 'flex-start' },
  earnedStatus: { paddingVertical: 3, paddingHorizontal: 8, borderRadius: 8 },
  puzzleBadgeIcon: {
    width: 44, height: 44, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center',
  },
  puzzleBadgeGlyph: { fontSize: 24, fontWeight: '900' },
  empty: {
    padding: 13, borderRadius: 15, backgroundColor: colors.primarySoft, color: colors.primaryDark,
    fontSize: 14, fontWeight: '600', lineHeight: 20,
  },
  modalBackdrop: {
    flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: '#261C377D',
  },
  modalSheet: { width: '100%', maxWidth: 388, borderRadius: 23, backgroundColor: colors.background, overflow: 'hidden' },
  modalBody: { flexGrow: 0, flexShrink: 1 },
  modalContent: { padding: 18, gap: 10, alignItems: 'center' },
  modalTitle: { color: colors.ink, fontSize: 25, fontWeight: '900', textAlign: 'center' },
  modalStatus: { color: colors.muted, backgroundColor: colors.outer, fontSize: 13, fontWeight: '800', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8 },
  modalDescription: { color: colors.muted, fontSize: 14, lineHeight: 20, fontWeight: '600', textAlign: 'center' },
  modalProgress: { alignSelf: 'stretch', borderRadius: 12, padding: 10, gap: 5 },
  modalProgressText: { fontSize: 14, fontWeight: '800' },
  modalClose: { marginHorizontal: 18, marginBottom: 18 },
  arrow: { color: colors.primaryDark, fontSize: 25, fontWeight: '800' },
  error: { color: '#9A303E', fontSize: 13 },
});
