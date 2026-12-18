import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { common, Frame, IconButton, tones } from '@/crossword/design';
import { useProgress } from '@/crossword/progress';
import { currentVowelCollection, formatPuzzleProgress } from '@/crossword/puzzle-collections';
import { getVowelCollectionProgress, isPuzzleComplete, vowelPuzzles } from '@/crossword/puzzles';

export default function VowelStarterScreen() {
  const { progress, error } = useProgress();
  const collectionProgress = getVowelCollectionProgress(currentVowelCollection, progress);

  return <Frame>
    <ScrollView contentContainerStyle={styles.content}>
      <IconButton label="До галереї слів" icon="‹" onPress={() => router.dismissTo('/vowels')} />
      <View style={styles.hero}>
        <Text accessibilityRole="header" style={styles.title}>{currentVowelCollection.title}</Text>
        <Text style={styles.description}>Віднови ціле слово за приголосними й кількістю літер.</Text>
        <Text style={styles.progress}>Розв’язано {formatPuzzleProgress(collectionProgress)}</Text>
      </View>
      {error && <Text accessibilityRole="alert" style={styles.error}>Не вдалося зберегти або відновити прогрес.</Text>}
      {vowelPuzzles.map(puzzle => {
        const saved = progress[puzzle.id];
        const solved = isPuzzleComplete(puzzle, saved);
        const tone = tones[puzzle.color];
        const status = solved ? 'Розв’язано' : saved?.lastPlayed ? 'Розпочато' : 'Ще не розпочато';

        return <Pressable key={puzzle.id} accessibilityRole="button" accessibilityLabel={`${puzzle.title}. ${status}`}
          onPress={() => router.push({ pathname: '/vowels/[id]', params: { id: puzzle.id } })}
          style={({ pressed }) => [styles.row, { backgroundColor: tone.paper }, pressed && common.pressed]}>
          <View style={styles.rowCopy}>
            <Text style={[styles.name, { color: tone.dark }]}>{puzzle.title}</Text>
            <Text style={[styles.status, { color: tone.dark }]}>{status}</Text>
          </View>
          <Text aria-hidden style={[styles.arrow, { color: tone.dark }]}>{solved ? '✓' : '›'}</Text>
        </Pressable>;
      })}
    </ScrollView>
  </Frame>;
}

const styles = StyleSheet.create({
  content: { padding: 18, gap: 10 },
  hero: { padding: 18, borderRadius: 22, backgroundColor: tones.mint.paper, gap: 6, marginBottom: 4 },
  title: { color: tones.mint.dark, fontSize: 32, fontWeight: '900', letterSpacing: -0.9 },
  description: { color: tones.mint.dark, fontSize: 15, lineHeight: 21 },
  progress: { color: tones.mint.dark, fontSize: 15, fontWeight: '800' },
  row: { minHeight: 64, flexDirection: 'row', gap: 12, alignItems: 'center', borderRadius: 16, padding: 12 },
  rowCopy: { flex: 1, gap: 2 },
  name: { fontSize: 17, fontWeight: '800' },
  status: { fontSize: 13, fontWeight: '600' },
  arrow: { fontSize: 25, fontWeight: '800', marginHorizontal: 5 },
  error: { color: '#9A303E', fontSize: 14 },
});
