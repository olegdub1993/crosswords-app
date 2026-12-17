import { Stack } from 'expo-router';

import { colors } from '@/crossword/design';

export default function AnagramsLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />;
}
