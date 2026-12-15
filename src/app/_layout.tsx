import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { colors } from '@/crossword/design';
import { ProgressProvider } from '@/crossword/progress';

export default function RootLayout() {
  return <ProgressProvider>
    <StatusBar style="dark" />
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Protected guard={__DEV__}>
        <Stack.Screen name="scenarios" />
      </Stack.Protected>
    </Stack>
  </ProgressProvider>;
}
