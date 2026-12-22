import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ChipWalletPanel } from '@/crossword/chip-wallet';
import { Frame, IconButton, Mark } from '@/crossword/design';

export default function ChipsScreen() {
  const { section } = useLocalSearchParams<{ section?: string }>();
  return <Frame>
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <IconButton label="Назад" icon="‹" onPress={() => router.canGoBack() ? router.back() : router.replace('/')} />
        <Mark size={32} />
      </View>
      <ChipWalletPanel streakFirst={section === 'streak'} onOpenShop={() => router.push('/shop')} />
    </ScrollView>
  </Frame>;
}

const styles = StyleSheet.create({
  content: { padding: 18, gap: 14 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
});
