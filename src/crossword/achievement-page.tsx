import { router } from 'expo-router';
import { type PropsWithChildren, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { colors, Frame, IconButton } from './design';
import { useProgress } from './progress';

export function AchievementPage({ title, overview = false, fromHome = false, children }: PropsWithChildren<{
  title: string; overview?: boolean; fromHome?: boolean;
}>) {
  const { ready, error } = useProgress();
  const { width } = useWindowDimensions();
  return <Frame>
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <IconButton label={fromHome ? 'На головну' : overview ? 'До профілю' : 'До досягнень'} icon="‹"
          onPress={() => router.dismissTo(fromHome ? '/' : overview ? '/profile' : '/achievements')} />
        <Text accessibilityRole="header" style={[styles.title, !overview && styles.category, width < 350 && styles.compact]}>
          {title}
        </Text>
      </View>
      {error && <Text accessibilityRole="alert" style={styles.error}>Не вдалося відновити прогрес на цьому пристрої.</Text>}
      {ready ? children : <ActivityIndicator accessibilityLabel="Завантажуємо досягнення" color={colors.primary} />}
    </ScrollView>
  </Frame>;
}

export function useCoverHeights() {
  const [coverContentHeights, setCoverContentHeights] = useState<Record<string, number>>({});
  const coverHeight = Math.max(128, ...Object.values(coverContentHeights));
  function measureCover(id: string, height: number) {
    const measured = Math.ceil(height);
    setCoverContentHeights(previous => previous[id] === measured ? previous : { ...previous, [id]: measured });
  }

  return { coverHeight, measureCover };
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 15 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  title: { flex: 1, color: colors.ink, fontSize: 28, fontWeight: '900', letterSpacing: -0.8 },
  category: { fontSize: 23 },
  compact: { fontSize: 21 },
  error: { color: '#9A303E', fontSize: 13 },
});
