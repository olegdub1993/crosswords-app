import { router } from 'expo-router';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AwardBadge, colors, Frame, IconButton, MedalIcon, tones } from '@/crossword/design';
import { useProgress } from '@/crossword/progress';
import { collections, earnedBadge, getLeaguesProgress } from '@/crossword/puzzles';

const medalTones = { bronze: tones.peach, silver: tones.sky, gold: tones.yellow };

export default function AchievementsScreen() {
  const { progress, ready, error } = useProgress();
  const standings = getLeaguesProgress(progress);
  const badges = collections.flatMap(collection => {
    const badge = earnedBadge(collection, progress);
    return badge ? [badge] : [];
  });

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
          {standings.map(({ league, medal }) => {
            const tone = medalTones[league.id];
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
          {badges.length > 0
            ? <View style={styles.badges}>
                {badges.map(badge => <AwardBadge key={badge.collectionId} badge={badge} large />)}
              </View>
            : <Text style={styles.empty}>Розв’яжи п’ять стартових кросвордів будь-якої теми, щоб здобути перший бейдж.</Text>}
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
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  empty: {
    padding: 13, borderRadius: 15, backgroundColor: colors.lavender, color: colors.darkPurple,
    fontSize: 14, fontWeight: '600', lineHeight: 20,
  },
  error: { color: '#9A303E', fontSize: 13 },
});
