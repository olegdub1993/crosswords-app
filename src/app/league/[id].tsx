import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AwardMedal, colors, Frame, IconButton } from '@/crossword/design';
import { LeagueCollections, LockedLeague } from '@/crossword/league-ui';
import { useProgress } from '@/crossword/progress';

export default function LeagueScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { progress, ready, leagueProgress } = useProgress();
  const standing = leagueProgress.find(item => item.league.id === id);
  const goBack = () => router.dismissTo('/');

  if (!ready) return <Frame><ActivityIndicator accessibilityLabel="Завантажуємо прогрес" color={colors.purple} style={styles.center} /></Frame>;
  if (!standing) return <Frame>
    <View style={styles.content}>
      <IconButton label="Назад" icon="‹" onPress={goBack} />
      <Text accessibilityRole="header" style={styles.title}>Лігу не знайдено</Text>
    </View>
  </Frame>;
  if (!standing.unlocked) return <LockedLeague standing={standing} />;

  const { league, starterCompleted, medal, points } = standing;
  return <Frame>
    <ScrollView contentContainerStyle={styles.content}>
      <IconButton label="Назад" icon="‹" onPress={goBack} />
      <View style={styles.summary}>
        <Text accessibilityRole="header" style={styles.title}>{league.title}</Text>
        <Text style={styles.status}>{league.size} × {league.size} · Розв’язано {starterCompleted} із {league.starterIds.length}</Text>
        <Text style={styles.status}>Бали ліги · {points}</Text>
        {medal && <AwardMedal medal={medal} />}
      </View>
      <Text accessibilityRole="header" style={styles.section}>Обери тему</Text>
      <LeagueCollections leagueId={league.id} collections={league.collections} progress={progress} />
    </ScrollView>
  </Frame>;
}

const styles = StyleSheet.create({
  content: { padding: 18, gap: 14 },
  center: { flex: 1 },
  summary: { backgroundColor: colors.lavender, borderRadius: 18, padding: 15, gap: 6 },
  title: { color: colors.ink, fontSize: 30, fontWeight: '900', letterSpacing: -0.7 },
  status: { color: colors.muted, fontSize: 14, fontWeight: '700' },
  section: { color: colors.ink, fontSize: 21, fontWeight: '900' },
});
