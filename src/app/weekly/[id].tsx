import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { colors, common, Frame, IconButton } from '@/crossword/design';
import { PuzzleGame } from '@/crossword/game';
import { useProgress } from '@/crossword/progress';
import { useWeeklySchedule } from '@/crossword/use-weekly-schedule';

export default function WeeklyPuzzleScreen() {
  const { id, from } = useLocalSearchParams<{ id: string; from?: string }>();
  const { ready, weeklyStartDay } = useProgress();
  const { current, archived } = useWeeklySchedule(weeklyStartDay);
  const archivedPuzzle = archived.find(puzzle => puzzle.id === id);
  const puzzle = current?.id === id ? current : archivedPuzzle;
  const returnToArchive = from === 'archive' || (!from && !!archivedPuzzle);
  const onBack = () => router.dismissTo(returnToArchive ? '/weekly/archive' : '/');

  if (!ready) return <Frame>
    <ActivityIndicator accessibilityLabel="Завантажуємо прогрес" color={colors.primary} style={styles.loading} />
  </Frame>;

  if (!puzzle) return <Frame>
    <View style={styles.content}>
      <IconButton label="Назад" icon="‹" onPress={onBack} />
      <Text style={common.strong}>Цей кросворд поки недоступний.</Text>
    </View>
  </Frame>;

  return <PuzzleGame key={puzzle.id} puzzle={puzzle} weekly={{
    onBack,
    backLabel: returnToArchive ? 'До архіву →' : 'На головну →',
  }} />;
}

const styles = StyleSheet.create({
  content: { padding: 18, gap: 14 },
  loading: { flex: 1 },
});
