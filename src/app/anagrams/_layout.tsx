import { Stack } from 'expo-router';

import { AnagramProgressProvider } from '@/anagrams/progress';
import { colors } from '@/crossword/design';

export default function AnagramsLayout() {
  return <AnagramProgressProvider>
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
  </AnagramProgressProvider>;
}
