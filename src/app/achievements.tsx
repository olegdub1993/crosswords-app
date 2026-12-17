import { router } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { albumProgress, anagramAlbumTitle, stampCollections, stampProgress } from '@/anagrams/album';
import { Stamp } from '@/anagrams/album-ui';
import { badgeTiers, colors, common, Frame, IconButton, MedalIcon, ThemeBadgeIcon, tones } from '@/crossword/design';
import { useProgress } from '@/crossword/progress';
import { vowelCollections } from '@/crossword/puzzle-collections';
import { collections, findBadgeCollection, getBadgeProgress, getVowelCollectionProgress, type LeagueId, vowelModeTitle } from '@/crossword/puzzles';

export default function AchievementsScreen() {
  const { progress, ready, error, leagueProgress, legacyBadges, anagramWords, anagramLoadFailed } = useProgress();
  const album = albumProgress(anagramWords);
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
            return <View key={league.id} style={[
              styles.medalRow, medal && { backgroundColor: tone.detail, borderColor: tone.art },
            ]}>
              <MedalIcon leagueId={league.id} size={56} muted={!medal} />
              <View style={styles.medalCopy}>
                <Text style={styles.medalTitle}>{league.medal}</Text>
                <Text style={[styles.status, medal && [styles.earnedStatus, { color: tone.dark, backgroundColor: tone.paper }]]}>
                  {medal ? 'Здобуто' : 'Ще не здобуто'}
                </Text>
              </View>
            </View>;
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
          <Text accessibilityRole="header" style={styles.sectionTitle}>{anagramAlbumTitle}</Text>
          <Pressable accessibilityRole="button" onPress={() => router.push('/anagrams')}
            style={({ pressed }) => [styles.medalRow, pressed && common.pressed]}>
            <View style={styles.medalCopy}>
              <Text style={styles.medalTitle}>Відкрити альбом</Text>
              <Text style={styles.status}>{album.earned} із {stampCollections.length} марок</Text>
            </View>
            <Text aria-hidden style={styles.arrow}>›</Text>
          </Pressable>
          {anagramLoadFailed && <Text accessibilityRole="alert" style={styles.error}>Частину прогресу анаграм не вдалося відновити.</Text>}
          {stampCollections.map(collection => {
            const { completed, total, earned } = stampProgress(collection, anagramWords);
            return earned && <View key={collection.id} style={styles.medalRow}>
              <Stamp id={collection.id} completed={completed} total={total} size={38} />
              <View style={styles.medalCopy}>
                <Text style={styles.medalTitle}>{collection.title}</Text>
                <Text style={styles.status}>Марку здобуто</Text>
              </View>
            </View>;
          })}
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
          {puzzleBadges.length === 0 && <Text style={styles.empty}>Пройди добірку «Додай голосні», щоб здобути бейдж.</Text>}
        </View>
      </> : <ActivityIndicator accessibilityLabel="Завантажуємо досягнення" color={colors.purple} />}
    </ScrollView>
  </Frame>;
}

const styles = StyleSheet.create({
  content: { padding: 18, gap: 20 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { flex: 1, color: colors.ink, fontSize: 30, fontWeight: '900', letterSpacing: -0.8 },
  section: { gap: 9 },
  sectionTitle: { color: colors.ink, fontSize: 21, fontWeight: '900', letterSpacing: -0.35 },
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
  arrow: { color: colors.darkPurple, fontSize: 25, fontWeight: '800' },
  error: { color: '#9A303E', fontSize: 13 },
});
