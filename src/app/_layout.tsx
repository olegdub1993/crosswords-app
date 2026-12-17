import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { AnagramProgressProvider } from '@/anagrams/progress';
import { colors, Mark } from '@/crossword/design';
import { ProgressProvider, useProgress } from '@/crossword/progress';

const splashLogoSize = 152;

export default function RootLayout() {
  return <ProgressProvider>
    <AnagramProgressProvider><AppContent /></AnagramProgressProvider>
  </ProgressProvider>;
}

function AppContent() {
  const { ready } = useProgress();

  return <View style={styles.container}>
    <StatusBar style={ready ? 'dark' : 'light'} />
    <View
      style={styles.navigation}
      pointerEvents={ready ? 'auto' : 'none'}
      aria-hidden={!ready}
      importantForAccessibility={ready ? 'auto' : 'no-hide-descendants'}
    >
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Protected guard={__DEV__}>
          <Stack.Screen name="scenarios" />
        </Stack.Protected>
      </Stack>
    </View>
    {!ready && <View style={styles.splash}>
      <Mark size={splashLogoSize} />
      <View style={styles.splashLabel}>
        <Text style={styles.title}>Кросвордик</Text>
        <ActivityIndicator color={colors.yellow} accessibilityLabel="Завантажуємо прогрес" />
      </View>
    </View>}
  </View>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.purple },
  navigation: { flex: 1 },
  splash: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.purple,
  },
  splashLabel: { position: 'absolute', top: '50%', left: 18, right: 18, marginTop: splashLogoSize / 2 + 20, gap: 16, alignItems: 'center' },
  title: { color: colors.white, fontSize: 34, fontWeight: '900', letterSpacing: -1.2, textAlign: 'center' },
});
