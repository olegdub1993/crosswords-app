import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { albumSections, findAnagramInAlbum, isAnagramComplete } from '@/anagrams/album';
import { AlbumFrame, SectionLockNotice } from '@/anagrams/album-ui';
import { AnagramGame } from '@/anagrams/game';
import { colors } from '@/crossword/design';
import { useProgress } from '@/crossword/progress';

export default function AnagramScreen() {
  const { id, returnTo } = useLocalSearchParams<{ id: string; returnTo?: string }>();
  const entry = findAnagramInAlbum(id);
  const { anagramWords, ready } = useProgress();
  const section = entry && albumSections(anagramWords, entry.album.collections)[entry.collection.order - 1];

  function backToCollection() {
    if (returnTo && router.canGoBack()) return router.back();
    if (entry) router.dismissTo({ pathname: '/anagrams/collection/[id]', params: { id: entry.collection.id } });
    else router.dismissTo('/anagrams');
  }

  const next = entry?.collection.puzzles.find(puzzle => puzzle.id !== id && !isAnagramComplete(puzzle, anagramWords));

  function continuePlaying() {
    if (returnTo === 'game') return backToCollection();
    if (next) router.replace({ pathname: '/anagrams/[id]', params: { id: next.id } });
    else backToCollection();
  }

  const heading = entry && <View style={styles.heading}>
    <Text style={styles.subtitle}>{entry.collection.title}</Text>
    <Text accessibilityRole="header" style={styles.title}>Сторінка {entry.index + 1} із {entry.collection.puzzles.length}</Text>
  </View>;

  if (ready && entry && section && !section.lock) {
    return <AnagramGame key={entry.anagram.id} anagram={entry.anagram} section={section} heading={heading} onBack={backToCollection}
      hasNext={!!next} returnToGame={returnTo === 'game'} onContinue={continuePlaying} />;
  }

  return <AlbumFrame backLabel={entry ? 'До розділу' : 'До колекцій анаграм'} onBack={backToCollection}>
    {!ready ? <ActivityIndicator accessibilityLabel="Завантажуємо прогрес" color={colors.primary} />
      : entry && section?.lock ? <>
        {heading}
        <SectionLockNotice section={entry.collection} lock={section.lock} />
      </> : <Text accessibilityRole="header" style={styles.title}>Сторінку не знайдено</Text>}
  </AlbumFrame>;
}

const styles = StyleSheet.create({
  heading: { gap: 3 },
  subtitle: { color: colors.muted, fontSize: 13, fontWeight: '700' },
  title: { color: colors.primaryDark, fontSize: 25, fontWeight: '900' },
});
