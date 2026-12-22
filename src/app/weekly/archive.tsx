import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { colors, common, Frame, IconButton } from '@/crossword/design';
import { useProgress } from '@/crossword/progress';
import { emptyProgress, findSolvedWords, hasStarted, isPuzzleComplete } from '@/crossword/puzzles';
import { useWeeklySchedule } from '@/crossword/use-weekly-schedule';

export default function WeeklyArchiveScreen() {
  const { ready, error, progress, weeklyStartDay } = useProgress();
  const { archived } = useWeeklySchedule(weeklyStartDay);
  const completed = archived.filter(puzzle => isPuzzleComplete(puzzle, progress[puzzle.id])).length;

  return <Frame>
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <IconButton label="На головну" icon="‹" onPress={() => router.dismissTo('/')} />
        <Text accessibilityRole="header" style={styles.title}>Архів тижнів</Text>
      </View>
      {error && <Text accessibilityRole="alert" style={styles.error}>Не вдалося зберегти або відновити прогрес.</Text>}
      {ready && archived.length === 0 && <Text style={styles.summary}>Перший кросворд з’явиться в архіві на другому тижні.</Text>}
      {archived.length > 0 && <Text style={styles.summary}>Розв’язано {completed} із {archived.length}</Text>}
      {archived.map((puzzle, index) => {
        const saved = progress[puzzle.id] ?? emptyProgress;
        const solved = isPuzzleComplete(puzzle, saved);
        const words = solved ? puzzle.words.length : findSolvedWords(puzzle, saved).length;
        const status = solved ? 'Розв’язано' : hasStarted(saved) ? 'Розпочато' : 'Ще не розпочато';

        return <Pressable key={puzzle.id} accessibilityRole="button"
          accessibilityLabel={`Тиждень ${index + 1}. ${puzzle.title}. ${status}. Слова ${words} із ${puzzle.words.length}`}
          onPress={() => router.push({ pathname: '/weekly/[id]', params: { id: puzzle.id, from: 'archive' } })}
          style={({ pressed }) => [styles.row, pressed && common.pressed]}>
          <View style={styles.copy}>
            <Text style={styles.detail}>Тиждень {index + 1} · {status}</Text>
            <Text style={styles.name}>{puzzle.title}</Text>
            <Text style={styles.detail}>Слова · {words} із {puzzle.words.length}</Text>
          </View>
          <Text aria-hidden style={styles.icon}>{solved ? '✓' : '›'}</Text>
        </Pressable>;
      })}
    </ScrollView>
  </Frame>;
}

const styles = StyleSheet.create({
  content: { padding: 18, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { color: colors.ink, fontSize: 27, fontWeight: '900', flex: 1 },
  summary: { color: colors.muted, fontSize: 15, fontWeight: '700' },
  row: {
    minHeight: 72, padding: 12, borderRadius: 16, borderWidth: 1, borderColor: colors.border,
    backgroundColor: colors.primarySoft, flexDirection: 'row', alignItems: 'center', gap: 10,
  },
  copy: { flex: 1, gap: 3 },
  name: { color: colors.ink, fontSize: 17, fontWeight: '900' },
  detail: { color: colors.muted, fontSize: 13, fontWeight: '700' },
  icon: { color: colors.primaryDark, fontSize: 23, fontWeight: '800' },
  error: { color: '#9A303E', fontSize: 14 },
});
