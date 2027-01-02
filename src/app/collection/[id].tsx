import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { AwardBadge, badgeTiers, colors, common, Frame, IconButton, ThemePictogram, tones } from '@/crossword/design';
import { LockedLeague } from '@/crossword/league-ui';
import { useProgress } from '@/crossword/progress';
import { getBadgeProgress, getCollectionProgress, hasStarted, isPuzzleComplete } from '@/crossword/puzzles';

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

  if (!ready) return <Frame><ActivityIndicator accessibilityLabel="Завантажуємо прогрес" color={colors.primary} style={styles.center} /></Frame>;
  if (!standing.unlocked) return <LockedLeague standing={standing} />;

  const { league } = standing;
  const goBack = () => router.canGoBack() ? router.back() : router.replace({ pathname: '/league/[id]', params: { id: league.id } });
  const tone = tones[collection.color];
  const { completed, resume, badge } = getCollectionProgress(collection, progress);
  const badgeProgress = getBadgeProgress(collection, progress);
  const openPuzzle = (id: string) => router.push({
    pathname: '/puzzle/[id]',
    params: { id, fromCollection: collection.id },
  });

  return <Frame>
    <ScrollView contentContainerStyle={styles.content}>
      <IconButton label="Назад" icon="‹" onPress={goBack} />
      <View style={[styles.hero, { backgroundColor: tone.paper }]}>
        <View style={styles.heroMain}>
          <View style={styles.heroCopy}>
            <Text accessibilityRole="header" style={[styles.title, { color: tone.dark }]}>{collection.title}</Text>
            <Text style={[styles.progress, { color: tone.dark }]}>{`${league.title}\u00a0· ${league.size}\u00a0×\u00a0${league.size}`}</Text>
            <Text style={[styles.progress, { color: tone.dark }]}>{`Розв’язано ${completed}\u00a0з\u00a0${collection.puzzles.length}`}</Text>
          </View>
          <View aria-hidden style={[styles.heroTile, { backgroundColor: tone.detail, borderColor: tone.art }]}>
            <ThemePictogram collectionId={collection.id} size={42} />
          </View>
        </View>
        {badge && <AwardBadge badge={badge} />}
        {!badge && badgeProgress.total > 0 && <Text style={[styles.progress, { color: tone.dark }]}>
          {`Відзнака «${badgeTiers[league.id].label}»\u00a0· ${badgeProgress.completed}\u00a0із\u00a0${badgeProgress.total}`}
        </Text>}
      </View>
      {resume && <Pressable accessibilityRole="button" onPress={() => openPuzzle(resume.id)}
        style={({ pressed }) => [common.button, pressed && common.pressed]}>
        <Text style={common.buttonText}>{hasStarted(progress[resume.id]) ? 'Продовжити' : completed ? 'Наступний кросворд' : 'Почати'}</Text>
        <Text aria-hidden style={common.buttonText}>→</Text>
      </Pressable>}
      <View style={styles.list}>
        {collection.puzzles.map((puzzle, index) => {
          const saved = progress[puzzle.id];
          const complete = isPuzzleComplete(puzzle, saved);
          const status = hasStarted(saved) ? 'Розпочато' : `${puzzle.words.length}\u00a0слів`;
          const points = complete ? saved?.earnedPoints ?? puzzle.points : puzzle.points;
          const details = [
            puzzle.difficulty.label,
            `${points}\u00a0балів`,
            !complete && status,
          ].filter(Boolean).join('\u00a0· ');
          return <PuzzleRow key={puzzle.id} title={puzzle.title} number={index + 1} details={details}
            complete={complete} tone={tone} onPress={() => openPuzzle(puzzle.id)} />;
        })}
      </View>
    </ScrollView>
  </Frame>;
}

function PuzzleRow({ title, number, details, complete, tone, onPress }: {
  title: string;
  number: number;
  details: string;
  complete: boolean;
  tone: (typeof tones)[keyof typeof tones];
  onPress: () => void;
}) {
  const [titleWidth, setTitleWidth] = useState(0);
  const [metadataWidth, setMetadataWidth] = useState(0);
  const metadataBelow = titleWidth > 0 && metadataWidth > titleWidth;
  const metadata = <View style={styles.rowMeta}>
    <Text style={styles.status}>{details}</Text>
    {complete && <Text style={styles.completedLabel}>Розв’язано</Text>}
  </View>;

  return <Pressable accessibilityRole="button"
    accessibilityLabel={[title, complete ? 'Розв’язано' : '', details].filter(Boolean).join(', ')}
    onPress={onPress}
    style={({ pressed }) => [styles.row, complete && styles.completedRow, pressed && common.pressed]}>
    <View aria-hidden importantForAccessibility="no-hide-descendants" pointerEvents="none"
      style={[styles.rowMeta, styles.metadataMeasure]}
      onLayout={({ nativeEvent }) => setMetadataWidth(nativeEvent.layout.width)}>
      <Text numberOfLines={1} style={styles.status}>{details}</Text>
      {complete && <Text numberOfLines={1} style={styles.completedLabel}>Розв’язано</Text>}
    </View>
    <View style={styles.rowMain}>
      <View aria-hidden style={[styles.numberTile, { backgroundColor: complete ? tones.mint.dark : tone.paper }]}>
        <Text style={[styles.number, { color: complete ? colors.white : tone.dark }]}>{complete ? '✓' : number}</Text>
      </View>
      <View style={styles.rowCopy} onLayout={({ nativeEvent }) => setTitleWidth(nativeEvent.layout.width)}>
        <Text style={styles.puzzleName}>{title}</Text>
        {!metadataBelow && metadata}
      </View>
      <Text aria-hidden style={[styles.arrow, { color: complete ? tones.mint.dark : tone.dark }]}>›</Text>
    </View>
    {metadataBelow && metadata}
  </Pressable>;
}

const styles = StyleSheet.create({
  content: { padding: 18, gap: 14 },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },
  center: { flex: 1 },
  hero: { minHeight: 120, borderRadius: 22, padding: 16, justifyContent: 'center', gap: 4 },
  heroMain: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroCopy: { flex: 1, minWidth: 0, gap: 4 },
  title: { fontSize: 32, fontWeight: '900', letterSpacing: -0.9 },
  progress: { fontSize: 14, fontWeight: '700' },
  heroTile: { width: 57, height: 57, borderRadius: 14, borderBottomWidth: 3, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '9deg' }] },
  list: { gap: 9 },
  row: { minHeight: 67, justifyContent: 'center', gap: 4, padding: 10, backgroundColor: colors.white, borderColor: colors.border, borderWidth: 1, borderRadius: 16 },
  rowMain: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  completedRow: { backgroundColor: tones.mint.detail, borderColor: tones.mint.art },
  numberTile: { minWidth: 37, minHeight: 37, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  number: { fontSize: 16, fontWeight: '900' },
  rowCopy: { flex: 1, minWidth: 0, gap: 2 },
  rowMeta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 8, rowGap: 4 },
  metadataMeasure: { position: 'absolute', top: 0, left: 0, opacity: 0, flexWrap: 'nowrap', justifyContent: 'flex-start' },
  puzzleName: { color: colors.ink, fontSize: 17, fontWeight: '800' },
  status: { flexShrink: 1, color: colors.muted, fontSize: 13, fontWeight: '600' },
  completedLabel: { paddingHorizontal: 7, paddingVertical: 3, borderRadius: 8, backgroundColor: tones.mint.paper, color: tones.mint.dark, fontSize: 12, fontWeight: '800' },
  arrow: { fontSize: 27, fontWeight: '700', marginHorizontal: 5 },
});
