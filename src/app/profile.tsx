import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ChipBalance } from '@/crossword/chip-wallet';
import { colors, common, Frame, IconButton } from '@/crossword/design';
import { ProfileCard } from '@/crossword/profile-card';
import { useProgress } from '@/crossword/progress';

export default function ProfileScreen() {
  const { error, ready, chipWallet, totalPoints } = useProgress();

  return <Frame>
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <View style={styles.header}>
        <IconButton label="Назад" icon="‹" onPress={() => router.canGoBack() ? router.back() : router.replace('/')} />
        <Text accessibilityRole="header" style={styles.title}>Профіль</Text>
      </View>
      <ProfileCard />
      {ready && <View style={styles.totals}>
        <View style={styles.total}>
          <Text style={styles.totalLabel}>Майстерність</Text>
          <Text style={styles.totalValue}>{totalPoints}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Фішки й серія" onPress={() => router.push('/chips')}
          style={({ pressed }) => [styles.total, pressed && common.pressed]}>
          <Text style={styles.totalLabel}>Фішки й серія ›</Text>
          <View style={styles.profileBalance}><ChipBalance balance={chipWallet.balance} /></View>
        </Pressable>
      </View>}
      <Pressable accessibilityRole="button" onPress={() => router.push('/achievements')}
        style={({ pressed }) => [styles.achievements, pressed && common.pressed]}>
        <Text style={styles.achievementsTitle}>Досягнення</Text>
        <Text aria-hidden style={styles.arrow}>›</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={() => router.push('/shop')}
        style={({ pressed }) => [styles.achievements, pressed && common.pressed]}>
        <Text style={styles.achievementsTitle}>Магазин</Text>
        <Text aria-hidden style={styles.arrow}>›</Text>
      </Pressable>
      {error && <Text accessibilityRole="alert" style={styles.error}>На цьому пристрої не вдалося зберегти або відновити прогрес.</Text>}
    </ScrollView>
  </Frame>;
}

const styles = StyleSheet.create({
  content: { padding: 18, gap: 16 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { color: colors.ink, fontSize: 30, fontWeight: '900', letterSpacing: -0.8 },
  totals: { flexDirection: 'row', gap: 10 },
  total: { flex: 1, padding: 12, gap: 4, backgroundColor: colors.white, borderColor: colors.border, borderWidth: 1, borderRadius: 14 },
  profileBalance: { alignSelf: 'flex-start' },
  totalLabel: { color: colors.muted, fontSize: 13, fontWeight: '700' },
  totalValue: { color: colors.ink, fontSize: 22, fontWeight: '900' },
  achievements: {
    minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    gap: 12, paddingHorizontal: 15, paddingVertical: 10, borderRadius: 16, backgroundColor: colors.primarySoft,
  },
  achievementsTitle: { flex: 1, color: colors.primaryDark, fontSize: 18, fontWeight: '800' },
  arrow: { color: colors.primary, fontSize: 24, fontWeight: '800' },
  error: { color: '#9A303E', fontSize: 13 },
});
