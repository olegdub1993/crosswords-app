import { router } from 'expo-router';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { anagramCollectionPuzzles } from '@/anagrams/data';
import { useAnagramProgress } from '@/anagrams/progress';
import { colors, common, Frame, IconButton, tones } from '@/crossword/design';
import { anagramModeTitle, currentAnagramCollection, formatPuzzleProgress, getAnagramCollectionProgress } from '@/crossword/puzzle-collections';

export default function AnagramsScreen() {
  const { solvedWords, ready, loadFailed } = useAnagramProgress();
  const collectionProgress = getAnagramCollectionProgress(currentAnagramCollection, solvedWords);

  return <Frame>
    <ScrollView contentContainerStyle={styles.content}>
      <IconButton label="На головну" icon="‹" onPress={() => router.dismissTo('/')} />
      <View style={styles.hero}>
        <Text accessibilityRole="header" style={styles.title}>{anagramModeTitle}</Text>
        {ready && <Text style={styles.progress}>Розв’язано {formatPuzzleProgress(collectionProgress)}</Text>}
      </View>
      {!ready && <ActivityIndicator accessibilityLabel="Завантажуємо прогрес" color={colors.purple} />}
      {loadFailed && <Text accessibilityRole="alert" style={styles.error}>Частину прогресу не вдалося відновити.</Text>}
      {ready && anagramCollectionPuzzles.map(({ id, words }, index) => {
        const wordCount = words.filter(word => solvedWords.get(id)?.has(word.id)).length;
        const solved = wordCount === words.length;
        const label = `Анаграма ${index + 1}`;
        const status = solved ? 'Розв’язано' : `Слова · ${wordCount} із ${words.length}`;
        return <Pressable key={id} accessibilityRole="button" accessibilityLabel={`${label}. ${status}`}
          onPress={() => router.push({ pathname: '/anagrams/[id]', params: { id } })}
          style={({ pressed }) => [styles.row, pressed && common.pressed]}>
          {solved && <View aria-hidden style={styles.check}><Text style={styles.checkText}>✓</Text></View>}
          <View style={styles.rowCopy}>
            <Text style={styles.name}>{label}</Text>
            <Text style={styles.status}>{status}</Text>
          </View>
          <Text aria-hidden style={styles.arrow}>›</Text>
        </Pressable>;
      })}
    </ScrollView>
  </Frame>;
}

const styles = StyleSheet.create({
  content: { padding: 18, gap: 10 },
  hero: { padding: 18, borderRadius: 22, backgroundColor: tones.lilac.paper, gap: 5, marginBottom: 4 },
  title: { color: colors.darkPurple, fontSize: 32, fontWeight: '900', letterSpacing: -0.9 },
  progress: { color: colors.darkPurple, fontSize: 15, fontWeight: '700' },
  row: { minHeight: 64, flexDirection: 'row', gap: 11, alignItems: 'center', borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white, borderRadius: 16, padding: 12 },
  rowCopy: { flex: 1, gap: 2 },
  name: { color: colors.ink, fontSize: 17, fontWeight: '800' },
  status: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  check: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: 10, backgroundColor: tones.mint.paper },
  checkText: { color: tones.mint.dark, fontSize: 17, fontWeight: '900' },
  arrow: { color: colors.darkPurple, fontSize: 27, fontWeight: '800', marginHorizontal: 5 },
  error: { color: '#9A303E', fontSize: 14 },
});
