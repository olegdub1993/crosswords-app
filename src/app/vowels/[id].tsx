import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { colors, common, Frame, IconButton } from '@/crossword/design';
import { PuzzleGame } from '@/crossword/game';
import { useProgress } from '@/crossword/progress';
import { vowelPuzzles } from '@/crossword/puzzles';

export default function VowelPuzzleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const puzzle = vowelPuzzles.find(item => item.id === id);

  const { ready } = useProgress();

  if (!ready) return <Frame>
    <ActivityIndicator accessibilityLabel="Завантажуємо прогрес" color={colors.purple} style={{ flex: 1 }} />
  </Frame>;

  if (puzzle) return <PuzzleGame key={puzzle.id} puzzle={puzzle} />;

  return <Frame>
    <View style={styles.content}>
      <IconButton label="Назад" icon="‹" onPress={() => router.dismissTo('/vowels')} />
      <Text style={common.strong}>Кросворд не знайдено.</Text>
    </View>
  </Frame>;
}

const styles = StyleSheet.create({
  content: { padding: 18, gap: 14 },
});
