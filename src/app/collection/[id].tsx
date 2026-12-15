import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AwardBadge, badgeTiers, colors, common, Frame, IconButton, tones } from '@/crossword/design';
import { LockedLeague } from '@/crossword/league-ui';
import { useProgress } from '@/crossword/progress';
import { getBadgeProgress, getCollectionProgress, isPuzzleComplete } from '@/crossword/puzzles';

export default function CollectionScreen() {
  const { id, league: leagueId = 'bronze' } = useLocalSearchParams<{ id: string; league?: string }>();
  const { progress, ready, leagueProgress } = useProgress();
  const standing = leagueProgress.find(item => item.league.id === leagueId);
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
  const badgeProgress = getBadgeProgress(collection, progress);
  const badgeIds = new Set(collection.badgePuzzleIds);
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
          {!badge && badgeProgress.total > 0 &&
            <Text style={[styles.progress, { color: tone.dark }]}>Відзнака «{badgeTiers[league.id].label}» · {badgeProgress.completed} із {badgeProgress.total}</Text>}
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
          const status = saved?.lastPlayed ? 'Розпочато' : `${puzzle.words.length} слів`;
          const points = complete ? saved?.earnedPoints ?? puzzle.points : puzzle.points;
          const details = [
            puzzle.difficulty.label,
            `${points} балів`,
            !complete && status,
            !badge && !complete && badgeIds.size < collection.puzzles.length && badgeIds.has(puzzle.id) && 'Для бейджа',
          ].filter(Boolean).join(' · ');
          return <Pressable key={puzzle.id} accessibilityRole="button"
            accessibilityLabel={`${puzzle.title}, ${complete ? 'Розв’язано, ' : ''}${details}`}
            onPress={() => openPuzzle(puzzle.id)}
            style={({ pressed }) => [styles.row, complete && styles.completedRow, pressed && common.pressed]}>
            <View aria-hidden style={[styles.numberTile, { backgroundColor: complete ? tones.mint.dark : tone.paper }]}>
              <Text style={[styles.number, { color: complete ? colors.white : tone.dark }]}>{complete ? '✓' : index + 1}</Text>
            </View>
            <View style={styles.rowCopy}>
              <Text style={styles.puzzleName}>{puzzle.title}</Text>
              <View style={styles.rowMeta}>
                <Text style={styles.status}>{details}</Text>
                {complete && <Text style={styles.completedLabel}>Розв’язано</Text>}
              </View>
            </View>
            <Text aria-hidden style={[styles.arrow, { color: complete ? tones.mint.dark : tone.dark }]}>›</Text>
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
  completedRow: { backgroundColor: tones.mint.detail, borderColor: tones.mint.art },
  numberTile: { minWidth: 37, minHeight: 37, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  number: { fontSize: 16, fontWeight: '900' },
  rowCopy: { flex: 1, gap: 2 },
  rowMeta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 8, rowGap: 4 },
  puzzleName: { color: colors.ink, fontSize: 17, fontWeight: '800' },
  status: { flexShrink: 1, color: colors.muted, fontSize: 13, fontWeight: '600' },
  completedLabel: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 8, backgroundColor: tones.mint.paper, color: tones.mint.dark, fontSize: 12, fontWeight: '800' },
  arrow: { fontSize: 27, fontWeight: '700', marginHorizontal: 5 },
});
