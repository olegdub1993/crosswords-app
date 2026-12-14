import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { colors, common, Frame, IconButton, tones } from '@/crossword/design';
import { useProgress } from '@/crossword/progress';
import { collections, emptyProgress, solvedWords } from '@/crossword/puzzles';

export default function CollectionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const collection = collections.find(item => item.id === id);
  const { progress } = useProgress();
  const goBack = () => router.canGoBack() ? router.back() : router.replace('/');

  if (!collection) return <Frame>
    <View style={styles.missing}>
      <Text style={common.strong}>Колекцію не знайдено.</Text>
      <Pressable accessibilityRole="button" style={common.button} onPress={() => router.replace('/')}>
        <Text style={common.buttonText}>На головну</Text>
      </Pressable>
    </View>
  </Frame>;

  const tone = tones[collection.color];
  const levels = collection.puzzles.map(puzzle => {
    const saved = progress[puzzle.id] ?? emptyProgress;
    return {
      puzzle,
      complete: solvedWords(puzzle, saved) === puzzle.words.length,
      started: Object.keys(saved.letters).length > 0,
    };
  });
  const completed = levels.filter(level => level.complete).length;

  return <Frame>
    <ScrollView contentContainerStyle={styles.content}>
      <IconButton label="Назад" icon="‹" onPress={goBack} />
      <View style={[styles.hero, { backgroundColor: tone.paper }]}>
        <View style={styles.heroCopy}>
          <Text accessibilityRole="header" style={[styles.title, { color: tone.dark }]}>{collection.title}</Text>
          <Text style={[styles.progress, { color: tone.dark }]}>{completed}/{levels.length} розгадано</Text>
        </View>
        <View aria-hidden style={[styles.heroTile, { backgroundColor: tone.detail, borderColor: tone.art }]}>
          <Text style={[styles.glyph, { color: tone.dark }]}>{collection.glyph}</Text>
        </View>
      </View>
      <View style={styles.list}>
        {levels.map(({ puzzle, complete, started }, index) => {
          const status = complete ? 'Розгадано' : started ? 'Продовжити' : `${puzzle.words.length} слів`;
          return <Pressable key={puzzle.id} accessibilityRole="button" accessibilityLabel={`${puzzle.title}, ${status}`}
            onPress={() => router.push({ pathname: '/puzzle/[id]', params: { id: puzzle.id, fromCollection: collection.id } })}
            style={({ pressed }) => [styles.row, pressed && common.pressed]}>
            <View style={[styles.numberTile, { backgroundColor: tone.paper }]}>
              <Text style={[styles.number, { color: tone.dark }]}>{complete ? '✓' : index + 1}</Text>
            </View>
            <View style={styles.rowCopy}>
              <Text style={styles.puzzleName}>{puzzle.title}</Text>
              <Text style={styles.status}>{status}</Text>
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
