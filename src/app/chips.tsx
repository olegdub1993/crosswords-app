import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { ChipWalletPanel } from '@/crossword/chip-wallet';
import { colors, Frame, IconButton } from '@/crossword/design';

export default function ChipsScreen() {
  const { section } = useLocalSearchParams<{ section?: string }>();
  const compact = useWindowDimensions().width < 350;
  return <Frame>
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <IconButton label="Назад" icon="‹" onPress={() => router.canGoBack() ? router.back() : router.replace('/')} />
        <Text accessibilityRole="header" style={[styles.title, compact && styles.compactTitle]}>Фішки й серія</Text>
      </View>
      <ChipWalletPanel streakFirst={section === 'streak'} onOpenShop={() => router.push('/shop')} />
    </ScrollView>
  </Frame>;
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 15 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  title: { flex: 1, fontSize: 28, fontWeight: '900', color: colors.ink, letterSpacing: -0.8 },
  compactTitle: { fontSize: 24 },
});
