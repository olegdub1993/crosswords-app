import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { colors, common, Frame } from '@/crossword/design';
import { PuzzleGame } from '@/crossword/game';
import { useProgress } from '@/crossword/progress';
import { puzzles } from '@/crossword/puzzles';

export default function PuzzleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const puzzle = puzzles.find(item => item.id === id);
  const { ready } = useProgress();

  if (!puzzle) return <Frame>
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 }}>
      <Text style={common.strong}>Кросворд не знайдено.</Text>
      <Pressable accessibilityRole="button" style={common.button} onPress={() => router.replace('/explore')}>
        <Text style={common.buttonText}>Усі кросворди</Text>
      </Pressable>
    </View>
  </Frame>;

  if (!ready) return <Frame>
    <ActivityIndicator accessibilityLabel="Завантажуємо прогрес" color={colors.purple} style={{ flex: 1 }} />
  </Frame>;

  return <PuzzleGame key={puzzle.id} puzzle={puzzle} />;
}
