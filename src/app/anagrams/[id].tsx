import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, ScrollView, StyleSheet, Text } from 'react-native';

import { anagramCollectionPuzzles } from '@/anagrams/data';
import { AnagramGame } from '@/anagrams/game';
import { useAnagramProgress } from '@/anagrams/progress';
import { colors, Frame, IconButton } from '@/crossword/design';

function goToAnagrams() {
  router.dismissTo('/anagrams');
}

export default function AnagramScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const index = anagramCollectionPuzzles.findIndex(anagram => anagram.id === id);
  const anagram = anagramCollectionPuzzles[index];
  const next = anagramCollectionPuzzles[index + 1];
  const { ready } = useAnagramProgress();

  function continuePlaying() {
    if (next) router.replace({ pathname: '/anagrams/[id]', params: { id: next.id } });
    else goToAnagrams();
  }

  return <Frame>
    <ScrollView contentContainerStyle={styles.content}>
      <IconButton label="До анаграм" icon="‹" onPress={goToAnagrams} />
      {!anagram ? <Text accessibilityRole="header" style={styles.title}>Анаграму не знайдено</Text>
        : <>
          <Text accessibilityRole="header" style={styles.title}>Анаграма {index + 1} із {anagramCollectionPuzzles.length}</Text>
          {ready ? <AnagramGame key={anagram.id} anagram={anagram} hasNext={!!next} onContinue={continuePlaying} />
            : <ActivityIndicator accessibilityLabel="Завантажуємо прогрес" color={colors.purple} />}
        </>}
    </ScrollView>
  </Frame>;
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 24, gap: 14 },
  title: { color: colors.darkPurple, fontSize: 25, fontWeight: '900' },
});
