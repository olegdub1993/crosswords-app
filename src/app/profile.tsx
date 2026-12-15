import { router } from 'expo-router';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AwardBadge, AwardMedal, colors, Frame, IconButton, tones } from '@/crossword/design';
import { ProfileCard } from '@/crossword/profile-card';
import { useProgress } from '@/crossword/progress';
import { collections, getCollectionProgress, getLeaguesProgress } from '@/crossword/puzzles';

const leagueColors = { bronze: 'peach', silver: 'sky', gold: 'yellow' } as const;

export default function ProfileScreen() {
  const { progress, ready, error } = useProgress();
  const topics = collections.map(collection => ({ collection, ...getCollectionProgress(collection, progress) }));
  const leagueProgress = getLeaguesProgress(progress);
  const badges = topics.flatMap(topic => topic.badge ? [topic.badge] : []);
  const medals = leagueProgress.flatMap(standing => standing.medal ? [standing.medal] : []);

  return <Frame>
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <View style={styles.header}>
        <IconButton label="Назад" icon="‹" onPress={() => router.canGoBack() ? router.back() : router.replace('/')} />
        <Text accessibilityRole="header" style={styles.title}>Профіль</Text>
      </View>
      <ProfileCard />
      {error && <Text accessibilityRole="alert" style={styles.error}>На цьому пристрої не вдалося зберегти або відновити прогрес.</Text>}
      {ready ? <>
        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>Бейджі й медалі</Text>
          {badges.length > 0 || medals.length > 0
            ? <View style={styles.awards}>
                {medals.map(medal => <AwardMedal key={medal.leagueId} medal={medal} />)}
                {badges.map(badge => <AwardBadge key={badge.collectionId} badge={badge} large />)}
              </View>
            : <Text style={styles.empty}>Розв’яжи п’ять стартових кросвордів будь-якої теми, щоб здобути перший бейдж</Text>}
        </View>
        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>Прогрес за лігами</Text>
          <View style={styles.topics}>
            {leagueProgress.map(({ league, completed }) =>
              <ProgressLine key={league.id} title={league.title} completed={completed} total={league.puzzles.length} color={leagueColors[league.id]} />,
            )}
          </View>
        </View>
        <View style={styles.section}>
          <Text accessibilityRole="header" style={styles.sectionTitle}>Прогрес за темами</Text>
          <View style={styles.topics}>
            {topics.map(({ collection, completed }) =>
              <ProgressLine key={collection.id} title={collection.title} completed={completed} total={collection.puzzles.length} color={collection.color} />,
            )}
          </View>
        </View>
      </> : <ActivityIndicator accessibilityLabel="Завантажуємо прогрес" color={colors.purple} />}
    </ScrollView>
  </Frame>;
}

function ProgressLine({ title, completed, total, color }: {
  title: string; completed: number; total: number; color: keyof typeof tones;
}) {
  const tone = tones[color];
  return <View style={styles.topic}>
    <View style={styles.topicHeader}>
      <Text style={[styles.topicTitle, { color: tone.dark }]}>{title}</Text>
      <Text style={styles.count}>{completed} із {total}</Text>
    </View>
    <View accessible accessibilityRole="progressbar" accessibilityLabel={title}
      aria-valuemin={0} aria-valuenow={completed} aria-valuemax={total} aria-valuetext={`Розв’язано ${completed} із ${total}`}
      style={[styles.track, { backgroundColor: tone.paper }]}>
      <View style={[styles.fill, { backgroundColor: tone.art, width: `${completed / total * 100}%` }]} />
    </View>
  </View>;
}

const styles = StyleSheet.create({
  content: { padding: 18, gap: 19 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { color: colors.ink, fontSize: 30, fontWeight: '900', letterSpacing: -0.8 },
  section: { gap: 9 },
  sectionTitle: { color: colors.ink, fontSize: 21, fontWeight: '900', letterSpacing: -0.35 },
  awards: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  empty: { borderRadius: 15, padding: 13, color: colors.muted, backgroundColor: '#F0E6FD', fontSize: 14, fontWeight: '600', lineHeight: 20 },
  topics: { backgroundColor: colors.white, borderColor: colors.border, borderWidth: 1, borderRadius: 16, padding: 11, gap: 14 },
  topic: { gap: 5 },
  topicHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 7 },
  topicTitle: { flexShrink: 1, fontSize: 15, fontWeight: '800' },
  count: { color: colors.muted, fontSize: 13, fontWeight: '700' },
  track: { height: 7, overflow: 'hidden', borderRadius: 5 },
  fill: { height: '100%', borderRadius: 5 },
  error: { color: '#9A303E', fontSize: 13 },
});
