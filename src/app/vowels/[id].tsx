import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { colors, common, Frame, IconButton } from '@/crossword/design';
import { PuzzleGame } from '@/crossword/game';
import { useProgress } from '@/crossword/progress';
import { findVowelPuzzle } from '@/crossword/puzzles';
import { exhibitByVowelPuzzle, exhibitionByExhibit, getExhibitionProgress } from '@/vowels/gallery';
import { ExhibitPopup } from '@/vowels/gallery-ui';

export default function VowelPuzzleScreen() {
  const { id, returnTo } = useLocalSearchParams<{ id: string; returnTo?: string }>();
  const puzzle = findVowelPuzzle(id);

  const { ready, progress } = useProgress();
  const exhibitId = exhibitByVowelPuzzle.get(id);
  const exhibition = exhibitId && exhibitionByExhibit.get(exhibitId);
  const section = exhibition ? getExhibitionProgress(exhibition, progress).sections.find(item => item.id === exhibitId) : undefined;

  if (!ready) return <Frame>
    <ActivityIndicator accessibilityLabel="Завантажуємо прогрес" color={colors.primary} style={{ flex: 1 }} />
  </Frame>;

  if (puzzle && exhibition && section) {
    const backToExhibit = () => returnTo && router.canGoBack() ? router.back() : router.dismissTo({ pathname: '/vowels/exhibit/[id]', params: { id: section.id } });
    if (section.lock) return <Frame>
      <View style={styles.content}>
        <IconButton label="До експоната" icon="‹" onPress={backToExhibit} />
        <Text style={common.strong}>Розділ закрито</Text>
      </View>
    </Frame>;

    return <PuzzleGame key={puzzle.id} puzzle={puzzle} exhibit={{
      title: section.title, puzzles: section.puzzles, onBack: backToExhibit,
      renderReward: section.earned ? (onClose, awards) => <ExhibitPopup section={section} onClose={onClose} workshopRank={awards?.workshopRank} fragments={awards?.fragments}
        onOpenExhibition={() => router.dismissTo({ pathname: '/vowels/exhibition/[id]', params: { id: exhibition.id } })} /> : undefined,
    }} />;
  }

  if (puzzle && !exhibitId) return <PuzzleGame key={puzzle.id} puzzle={puzzle} />;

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
