import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AwardBadge, colors, common, Frame, IconButton, tones } from '@/crossword/design';
import { LockedLeague } from '@/crossword/league-ui';
import { useProgress } from '@/crossword/progress';
import { getCollectionProgress, getLeaguesProgress, isPuzzleComplete } from '@/crossword/puzzles';

export default function CollectionScreen() {
  const { id, league: leagueId = 'bronze' } = useLocalSearchParams<{ id: string; league?: string }>();
  const { progress, ready } = useProgress();
  const standing = getLeaguesProgress(progress).find(item => item.league.id === leagueId);
  const collection = standing?.league.collections.find(item => item.id === id);

  if (!standing || !collection) return <Frame>
    <View style={styles.missing}>
      <Text style={common.strong}>Колекцію не знайдено.</Text>
      <Pressable accessibilityRole="button" style={common.button} onPress={() => router.replace('/')}>
        <Text style={common.buttonText}>На головну</Text>
      </Pressable>
    </View>
  </Frame>;

  if (!ready) return <Frame><ActivityIndicator accessibilityLabel="Завантажуємо прогрес" color={colors.purple} style={styles.center} /></Frame>;
  if (!standing.unlocked) return <LockedLeague standing={standing} />;

  const { league } = standing;
  const goBack = () => router.canGoBack() ? router.back() : router.replace({ pathname: '/league/[id]', params: { id: league.id } });
  const tone = tones[collection.color];
  const { completed, resume, badge } = getCollectionProgress(collection, progress);
  const badgeIds = new Set<string>(collection.badge.starterIds);
  const badgeLevelsInLeague = collection.puzzles.filter(puzzle => badgeIds.has(puzzle.id)).length;
  const openPuzzle = (id: string) => router.push({
    pathname: '/puzzle/[id]',
    params: { id, fromCollection: collection.id },
  });

  return <Frame>
    <ScrollView contentContainerStyle={styles.content}>
      <IconButton label="Назад" icon="‹" onPress={goBack} />
      <View style={[styles.hero, { backgroundColor: tone.paper }]}>
        <View style={styles.heroCopy}>
          <Text accessibilityRole="header" style={[styles.title, { color: tone.dark }]}>{collection.title}</Text>
          <Text style={[styles.progress, { color: tone.dark }]}>{league.title} · {league.size} × {league.size}</Text>
          <Text style={[styles.progress, { color: tone.dark }]}>Розв’язано {completed} з {collection.puzzles.length}</Text>
          {badge && <AwardBadge badge={badge} />}
          {!badge && badgeLevelsInLeague > 0 && badgeLevelsInLeague < badgeIds.size &&
            <Text style={[styles.progress, { color: tone.dark }]}>Завдання для бейджа є в Бронзовій і Срібній лігах.</Text>}
        </View>
        <View aria-hidden style={[styles.heroTile, { backgroundColor: tone.detail, borderColor: tone.art }]}>
          <Text style={[styles.glyph, { color: tone.dark }]}>{collection.glyph}</Text>
        </View>
      </View>
      {resume && <Pressable accessibilityRole="button" onPress={() => openPuzzle(resume.id)}
        style={({ pressed }) => [common.button, pressed && common.pressed]}>
        <Text style={common.buttonText}>Продовжити</Text>
        <Text aria-hidden style={common.buttonText}>→</Text>
      </Pressable>}
      <View style={styles.list}>
        {collection.puzzles.map((puzzle, index) => {
          const saved = progress[puzzle.id];
          const complete = isPuzzleComplete(puzzle, saved);
          const status = complete ? 'Розв’язано' : saved?.lastPlayed ? 'Розпочато' : `${puzzle.words.length} слів`;
          const details = `${puzzle.difficulty.label} · ${status}${!badge && badgeIds.has(puzzle.id) ? ' · Для бейджа' : ''}`;
          return <Pressable key={puzzle.id} accessibilityRole="button" accessibilityLabel={`${puzzle.title}, ${details}`}
            onPress={() => openPuzzle(puzzle.id)}
            style={({ pressed }) => [styles.row, pressed && common.pressed]}>
            <View style={[styles.numberTile, { backgroundColor: tone.paper }]}>
              <Text style={[styles.number, { color: tone.dark }]}>{complete ? '✓' : index + 1}</Text>
            </View>
            <View style={styles.rowCopy}>
              <Text style={styles.puzzleName}>{puzzle.title}</Text>
              <Text style={styles.status}>{details}</Text>
            </View>
            <Text style={[styles.arrow, { color: tone.dark }]}>›</Text>
          </Pressable>;
        })}
      </View>
    </ScrollView>
  </Frame>;
}

const styles = StyleSheet.create({
  content: { padding: 18, gap: 14 },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },
  center: { flex: 1 },
  hero: { minHeight: 120, borderRadius: 22, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroCopy: { flex: 1, gap: 4 },
  title: { fontSize: 32, fontWeight: '900', letterSpacing: -0.9 },
  progress: { fontSize: 14, fontWeight: '700' },
  heroTile: { width: 57, height: 57, borderRadius: 14, borderBottomWidth: 3, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '9deg' }] },
  glyph: { fontSize: 34, fontWeight: '900' },
  list: { gap: 9 },
  row: { minHeight: 67, flexDirection: 'row', alignItems: 'center', gap: 11, padding: 10, backgroundColor: colors.white, borderColor: colors.border, borderWidth: 1, borderRadius: 16 },
  numberTile: { minWidth: 37, minHeight: 37, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  number: { fontSize: 16, fontWeight: '900' },
  rowCopy: { flex: 1, gap: 2 },
  puzzleName: { color: colors.ink, fontSize: 17, fontWeight: '800' },
  status: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  arrow: { fontSize: 27, fontWeight: '700', marginHorizontal: 5 },
});
