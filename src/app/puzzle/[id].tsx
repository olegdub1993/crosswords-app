import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { colors, common, Frame } from '@/crossword/design';
import { PuzzleGame } from '@/crossword/game';
import { LockedLeague } from '@/crossword/league-ui';
import { useProgress } from '@/crossword/progress';
import { getLeaguesProgress, puzzles } from '@/crossword/puzzles';

export default function PuzzleScreen() {
  const { id, fromCollection } = useLocalSearchParams<{ id: string; fromCollection?: string }>();
  const puzzle = puzzles.find(item => item.id === id);
  const { ready, progress } = useProgress();
  const standing = getLeaguesProgress(progress).find(item => item.league.id === puzzle?.leagueId);

  if (!puzzle || !standing) return <Frame>
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 }}>
      <Text style={common.strong}>Кросворд не знайдено.</Text>
      <Pressable accessibilityRole="button" style={common.button} onPress={() => router.replace('/explore')}>
        <Text style={common.buttonText}>До ліг</Text>
      </Pressable>
    </View>
  </Frame>;

  if (!ready) return <Frame>
    <ActivityIndicator accessibilityLabel="Завантажуємо прогрес" color={colors.purple} style={{ flex: 1 }} />
  </Frame>;

  if (!standing.unlocked) return <LockedLeague standing={standing} />;

  const { league } = standing;
  const collection = league.collections.find(item => item.id === fromCollection && item.id === puzzle.collectionId);
  return <PuzzleGame key={puzzle.id} puzzle={puzzle} collection={collection} league={league} />;
}
