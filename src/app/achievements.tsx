import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { albumProgress, stampAlbums, type StampAlbum } from '@/anagrams/album';
import { AlbumCoverArt, albumCoverColors, stampColors } from '@/anagrams/album-ui';
import { badgeTiers, colors, common, Frame, IconButton, MedalIcon, MedalPlate, ThemeBadgeIcon, tones } from '@/crossword/design';
import { CardProgressBar } from '@/crossword/league-ui';
import { useProgress } from '@/crossword/progress';
import { vowelCollections } from '@/crossword/puzzle-collections';
import { collections, findBadgeCollection, getBadgeProgress, getVowelCollectionProgress, leagues, type LeagueId, type LeagueProgress, vowelModeTitle } from '@/crossword/puzzles';
import { getExhibitionProgress } from '@/vowels/gallery';
import { galleryTitle, vowelExhibitions } from '@/vowels/gallery-catalog';
import { ExhibitionCover } from '@/vowels/gallery-ui';

export default function AchievementsScreen() {
  const { progress, ready, error, leagueProgress, legacyBadges, anagramWords, anagramLoadFailed } = useProgress();
  const [selectedMedal, setSelectedMedal] = useState<LeagueId | null>(null);
  const medalDetails = leagueProgress.find(({ league }) => league.id === selectedMedal);
  const badges = collections.flatMap(({ id, badge }) => {
    const tiers = leagueProgress.flatMap(({ league }) => {
      const collection = findBadgeCollection(league, id);
      if (!collection) return [];
      const status = getBadgeProgress(collection, progress);
      return league.collections.includes(collection) || status.earned ? [{ leagueId: league.id, ...status }] : [];
    });
    const highestTier = tiers.reduce<LeagueId | undefined>((highest, tier) => tier.earned ? tier.leagueId : highest, undefined);
    return highestTier || legacyBadges.includes(id) ? [{ id, title: badge.title, tiers, highestTier }] : [];
  });

  const puzzleBadges = vowelCollections.filter(collection => getVowelCollectionProgress(collection, progress).earned);

  return <Frame>
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <IconButton label="Назад" icon="‹" onPress={() => router.dismissTo('/profile')} />
        <Text accessibilityRole="header" style={styles.title}>Досягнення</Text>
      </View>
      {error && <Text accessibilityRole="alert" style={styles.error}>Не вдалося відновити прогрес на цьому пристрої.</Text>}
      {ready ? <>
        <View style={styles.section}>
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
        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>Бейджі за теми</Text>
          {badges.length > 0 ? badges.map(badge => <View key={badge.id} style={styles.badgeCard}>
            <View style={styles.badgeHeader}>
              <ThemeBadgeIcon collectionId={badge.id} leagueId={badge.highestTier} size={38} />
              <View style={styles.medalCopy}>
                <Text accessibilityRole="header" style={styles.medalTitle}>{badge.title}</Text>
                {!badge.highestTier && <Text style={styles.status}>Здобуто раніше</Text>}
              </View>
            </View>
            <View style={styles.tiers}>
              {badge.tiers.map(({ leagueId, completed, total, earned }) => {
                const tier = badgeTiers[leagueId];
                return <View key={leagueId} style={[styles.tier, earned && { backgroundColor: tier.paper, borderColor: tier.border }]}>
                  <Text style={[styles.tierTitle, earned && { color: tier.dark }]}>{tier.label}</Text>
                  <Text style={[styles.tierStatus, earned && { color: tier.dark }]}>
                    {earned ? '✓ Здобуто' : `${completed} із ${total}`}
                  </Text>
                </View>;
              })}
            </View>
          </View>) : <Text style={styles.empty}>Розв’яжи всі кросворди однієї теми в будь-якій лізі, щоб здобути першу відзнаку.</Text>}
        </View>
        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>Альбоми марок</Text>
          {stampAlbums.map(album => <StampAlbumCard key={album.id} album={album}
            earned={albumProgress(anagramWords, album.collections).earned} />)}
          {anagramLoadFailed && <Text accessibilityRole="alert" style={styles.error}>Частину прогресу анаграм не вдалося відновити.</Text>}
        </View>
        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>{galleryTitle}</Text>
          {vowelExhibitions.map(exhibition => <ExhibitionCover key={exhibition.id} exhibition={exhibition}
            earned={getExhibitionProgress(exhibition, progress).earned} onPress={() =>
              router.push({ pathname: '/vowel-exhibitions/[id]', params: { id: exhibition.id } })} />)}
        </View>
        <View style={styles.section}>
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
          {puzzleBadges.length === 0 && <Text style={styles.empty}>Пройди стартову добірку «Додай голосні», щоб здобути бейдж.</Text>}
        </View>
      </> : <ActivityIndicator accessibilityLabel="Завантажуємо досягнення" color={colors.purple} />}
    </ScrollView>
    {medalDetails && <MedalDetails standing={medalDetails} onClose={() => setSelectedMedal(null)} />}
  </Frame>;
}

function StampAlbumCard({ album, earned }: { album: StampAlbum; earned: number }) {
  const [width, setWidth] = useState(0);
  const total = album.collections.length;
  const count = `${earned} із ${total} марок`;
  const complete = earned === total;

  return <Pressable accessibilityRole="button"
    accessibilityLabel={`${album.title}. ${count}`} accessibilityHint="Відкрити альбом"
    onPress={() => router.push({ pathname: '/stamp-albums/[id]', params: { id: album.id } })}
    onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
    style={({ pressed }) => [styles.albumCard, pressed && common.pressed]}>
    <StampAlbumFace album={album} count={count} monochrome={!complete} />
    {earned > 0 && !complete && width > 0 && <View aria-hidden pointerEvents="none"
      style={[styles.albumReveal, { width: width * earned / total }]}>
      <StampAlbumFace album={album} count={count} width={width} />
    </View>}
  </Pressable>;
}

function StampAlbumFace({ album, count, monochrome = false, width }: {
  album: StampAlbum; count: string; monochrome?: boolean; width?: number;
}) {
  return <View aria-hidden style={[styles.albumFace, { backgroundColor: albumCoverColors[album.id] },
    monochrome && styles.albumMonochrome, width !== undefined && { width, height: '100%' }]}>
    <AlbumCoverArt id={album.id} monochrome={monochrome} />
    <View style={styles.albumCopy}>
      <Text style={[styles.albumTitle, monochrome && styles.albumMonochromeText]}>{album.title}</Text>
      <View style={styles.albumMeta}>
        <Text style={[styles.albumCount, monochrome && styles.albumMonochromeCount]}>{count}</Text>
        <Text style={[styles.albumArrow, monochrome && styles.albumMonochromeText]}>→</Text>
      </View>
    </View>
  </View>;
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
  section: { gap: 9 },
  sectionTitle: { color: colors.ink, fontSize: 21, fontWeight: '900', letterSpacing: -0.35 },
  albumCard: { borderRadius: 18, overflow: 'hidden' },
  albumFace: { minHeight: 128, justifyContent: 'center', padding: 15 },
  albumMonochrome: { backgroundColor: '#363636' },
  albumMonochromeText: { color: '#F5F5F5' },
  albumMonochromeCount: { color: '#303030', backgroundColor: '#E5E5E5' },
  albumReveal: { position: 'absolute', top: 0, bottom: 0, left: 0, overflow: 'hidden' },
  albumCopy: { width: '58%', gap: 8 },
  albumTitle: { color: stampColors.ivory, fontSize: 23, fontWeight: '900', letterSpacing: -0.4 },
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
  badgeCard: { backgroundColor: colors.white, borderColor: colors.border, borderWidth: 1, borderRadius: 16, padding: 12, gap: 10 },
  puzzleBadgeIcon: {
    width: 44, height: 44, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center',
  },
  puzzleBadgeGlyph: { fontSize: 24, fontWeight: '900' },
  badgeHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tiers: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tier: { flexGrow: 1, flexBasis: 74, backgroundColor: colors.background, borderColor: colors.border, borderWidth: 1, borderRadius: 10, gap: 3, padding: 7 },
  tierTitle: { color: colors.ink, fontSize: 13, fontWeight: '800' },
  tierStatus: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  empty: {
    padding: 13, borderRadius: 15, backgroundColor: colors.lavender, color: colors.darkPurple,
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
  arrow: { color: colors.darkPurple, fontSize: 25, fontWeight: '800' },
  error: { color: '#9A303E', fontSize: 13 },
});
