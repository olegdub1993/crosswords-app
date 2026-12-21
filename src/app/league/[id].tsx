import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { colors, common, Frame, IconButton, MedalPlate, tones } from '@/crossword/design';
import { CardProgressBar, LeagueCollections, LockedLeague } from '@/crossword/league-ui';
import { useProgress } from '@/crossword/progress';

export default function LeagueScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { progress, ready, leagueProgress } = useProgress();
  const standing = leagueProgress.find(item => item.league.id === id);
  const goBack = () => router.dismissTo('/');

  if (!ready) return <Frame><ActivityIndicator accessibilityLabel="Завантажуємо прогрес" color={colors.primary} style={styles.center} /></Frame>;
  if (!standing) return <Frame>
    <View style={styles.content}>
      <IconButton label="Назад" icon="‹" onPress={goBack} />
      <Text accessibilityRole="header" style={styles.title}>Лігу не знайдено</Text>
    </View>
  </Frame>;

  const nextLocked = leagueProgress.find(item => !item.unlocked);
  if (!standing.unlocked && standing !== nextLocked) return <LockedLeague standing={standing} />;

  const { league, unlocked, starterCompleted, medal, points, prerequisite } = standing;
  const tone = tones[league.tone];
  const summaryTextColor = { color: tone.dark };
  const previousLeague = leagueProgress[leagueProgress.indexOf(standing) - 1]?.league;
  const previousThemes = new Set(previousLeague?.collections.map(collection => collection.id));
  const newThemes = new Set(previousLeague ? league.collections
    .filter(collection => !previousThemes.has(collection.id)).map(collection => collection.id) : []);
  const unlockProgress = Math.min(prerequisite, league.pointsToUnlock);

  return <Frame>
    <ScrollView contentContainerStyle={styles.content}>
      <IconButton label="Назад" icon="‹" onPress={goBack} />
      <View style={[styles.summary, { backgroundColor: tone.paper }, unlocked && medal && styles.summaryWithMedal]}>
        <View style={[styles.summaryCopy, unlocked && medal && styles.summaryText]}>
          <Text accessibilityRole="header" style={[styles.title, summaryTextColor]}>{league.title}</Text>
          {unlocked ? <>
            <Text style={[styles.status, summaryTextColor]}>{league.size} × {league.size} · Розв’язано {starterCompleted} із {league.starterIds.length}</Text>
            <Text style={[styles.status, summaryTextColor]}>Майстерність · {points}</Text>
          </> : <>
            <Text style={[styles.status, summaryTextColor]}>До відкриття · {unlockProgress} із {league.pointsToUnlock} балів</Text>
            <CardProgressBar completed={unlockProgress} total={league.pointsToUnlock} tone={tone} />
            {previousLeague && <Pressable accessibilityRole="button"
              onPress={() => router.push({ pathname: '/league/[id]', params: { id: previousLeague.id } })}
              style={({ pressed }) => [common.button, styles.previousLeagueButton, pressed && common.pressed]}>
              <Text style={common.buttonText}>До Ліги {previousLeague.name}</Text>
            </Pressable>}
          </>}
        </View>
        {unlocked && medal && <View style={styles.medal}>
          <MedalPlate leagueId={medal.leagueId} size={82} />
          <Text style={[styles.medalTitle, summaryTextColor]}>{medal.title}</Text>
        </View>}
      </View>
      <Text accessibilityRole="header" style={styles.section}>{unlocked ? 'Обери тему' : 'Теми ліги'}</Text>
      <LeagueCollections leagueId={league.id} collections={league.collections} progress={progress}
        locked={!unlocked} newThemes={newThemes} />
    </ScrollView>
  </Frame>;
}

const styles = StyleSheet.create({
  content: { padding: 18, gap: 14 },
  center: { flex: 1 },
  summary: { borderRadius: 18, padding: 15 },
  summaryWithMedal: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  summaryCopy: { gap: 6 },
  summaryText: { flex: 1, minWidth: 0 },
  medal: { width: 92, alignItems: 'center', gap: 4 },
  medalTitle: { fontSize: 12, fontWeight: '800', textAlign: 'center' },
  previousLeagueButton: { alignSelf: 'flex-start', marginTop: 5 },
  title: { color: colors.ink, fontSize: 30, fontWeight: '900', letterSpacing: -0.7 },
  status: { fontSize: 14, fontWeight: '700' },
  section: { color: colors.ink, fontSize: 21, fontWeight: '900' },
});
