import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatChips, rechargeReward, streakLength, streakReward, streakRewardProgress, type ChipReward } from './chip-economy';
import { colors, common, tones } from './design';
import { useProgress } from './progress';

export function ChipIcon({ large = false }: { large?: boolean }) {
  return <View aria-hidden style={[styles.token, large && styles.largeToken]}>
    <View style={[styles.tokenInset, large && styles.largeTokenInset]} />
  </View>;
}

export function ChipBalance({ balance, compact = false }: { balance: number; compact?: boolean }) {
  return <View style={styles.balance}>
    <ChipIcon />
    <Text style={styles.balanceText}>{compact ? balance : formatChips(balance)}</Text>
  </View>;
}

export function formatCountdown(milliseconds: number) {
  const seconds = Math.ceil(milliseconds / 1000);
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map(part => String(part).padStart(2, '0')).join(':');
}

export function ChipWalletPanel({ onOpenShop, streakFirst = false }: { onOpenShop: () => void; streakFirst?: boolean }) {
  const { chipWallet, claimChips, ready } = useProgress();
  const [now, setNow] = useState(Date.now);
  const [message, setMessage] = useState('');
  const remaining = Math.max(0, chipWallet.rechargeAt - now);
  const days = streakRewardProgress(chipWallet, now);
  const canClaimStreak = chipWallet.pendingStreakRewards > 0;

  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(tick);
  }, []);

  function claim(reward: ChipReward) {
    const result = claimChips(reward);
    setNow(Date.now());
    if (result === 'claimed') {
      const amount = reward === 'recharge' ? rechargeReward : streakReward;
      setMessage('Додано ' + formatChips(amount) + '.');
    } else if (result === 'storage-error') {
      setMessage('Не вдалося зберегти фішки. Спробуй ще раз.');
    }
  }

  const streakPanel = <View style={styles.block}>
    <View style={styles.heading}>
      <Text accessibilityRole="header" style={styles.sectionTitle}>Серія днів</Text>
      <Text style={styles.streakCount}>{days} із {streakLength} днів</Text>
    </View>
    <View style={styles.days}>
      {Array.from({ length: streakLength }, (_, index) => {
        const done = index < days;
        const target = index + 1 === streakLength;
        return <View key={index} style={[styles.day, done ? styles.dayDone : target ? styles.dayTarget : undefined]}>
          <Text aria-hidden style={styles.dayMark}>{done ? '✓' : target ? '✦' : '·'}</Text>
          <Text style={styles.dayLabel}>День {index + 1}</Text>
        </View>;
      })}
    </View>
    <View style={styles.heading}>
      <Text style={styles.reward}>Нагорода · +{formatChips(streakReward)}</Text>
      {canClaimStreak ? <Pressable accessibilityRole="button" accessibilityLabel={'Забрати ' + formatChips(streakReward) + ' за серію'}
        onPress={() => claim('streak')} style={({ pressed }) => [styles.streakButton, pressed && common.pressed]}>
        <Text style={styles.streakButtonText}>Забрати +{streakReward}</Text>
      </Pressable> : <Text style={styles.detail}>{days === streakLength ? 'Забрано ✓' : (streakLength - days === 1 ? 'Ще 1 день' : 'Ще ' + (streakLength - days) + ' дні')}</Text>}
    </View>
    <Text style={styles.detail}>Розв’яжи хоча б один кросворд за день, щоб продовжити серію.</Text>
  </View>;

  return <View style={styles.content}>
    <View style={styles.heading}>
      <Text accessibilityRole="header" style={styles.title}>Фішки</Text>
      <ChipBalance balance={chipWallet.balance} />
    </View>
    {streakFirst && streakPanel}
    <View style={[styles.block, styles.recharge]}>
      <View style={styles.rechargeHeader}>
        <ChipIcon large />
        <View style={styles.rechargeCopy}>
          <Text style={styles.detail}>Регулярне поповнення</Text>
          <Text style={styles.amount}>+{formatChips(rechargeReward)}</Text>
        </View>
      </View>
      {remaining > 0 ? <View style={styles.timer}>
        <SymbolView aria-hidden name={{ ios: 'clock', android: 'schedule', web: 'schedule' }} size={17} tintColor={colors.primaryDark} />
        <Text style={styles.timerValue}>{formatCountdown(remaining)}</Text>
      </View> : <Pressable accessibilityRole="button" disabled={!ready}
        accessibilityState={{ disabled: !ready }} onPress={() => claim('recharge')}
        style={({ pressed }) => [common.button, styles.button, (pressed || !ready) && common.pressed]}>
        <Text style={common.buttonText}>Забрати фішки</Text>
      </Pressable>}
      <Text style={styles.detail}>{remaining > 0 ? 'До наступного поповнення' : 'Можна забирати раз на 6 годин.'}</Text>
    </View>
    {!streakFirst && streakPanel}
    <Pressable accessibilityRole="button" onPress={onOpenShop}
      style={({ pressed }) => [styles.shopLink, pressed && common.pressed]}>
      <View style={styles.shopCopy}>
        <Text style={styles.sectionTitle}>Магазин</Text>
        <Text style={styles.detail}>Фішки за перегляд реклами</Text>
      </View>
      <Text aria-hidden style={styles.shopArrow}>›</Text>
    </Pressable>
    {!!message && <Text accessibilityLiveRegion="polite" style={styles.message}>{message}</Text>}
  </View>;
}

const styles = StyleSheet.create({
  content: { gap: 12 },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { color: colors.ink, fontSize: 26, fontWeight: '900', letterSpacing: -0.5 },
  sectionTitle: { color: colors.ink, fontSize: 17, fontWeight: '900' },
  balance: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 33, paddingHorizontal: 8, borderRadius: 10, backgroundColor: colors.primarySoft },
  balanceText: { color: colors.primaryDark, fontSize: 13, fontWeight: '900' },
  token: {
    width: 18, height: 18, borderRadius: 5, borderWidth: 1, borderBottomWidth: 2,
    borderColor: '#CF9439', backgroundColor: colors.yellow, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-10deg' }],
  },
  largeToken: { width: 39, height: 39, borderRadius: 11, borderBottomWidth: 4 },
  tokenInset: { width: 8, height: 8, borderRadius: 2, borderWidth: 1, borderColor: '#896129' },
  largeTokenInset: { width: 16, height: 16, borderWidth: 2, borderRadius: 4 },
  block: { padding: 12, gap: 9, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  recharge: { backgroundColor: colors.primarySoft },
  rechargeHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rechargeCopy: { flexShrink: 1 },
  amount: { color: colors.ink, fontSize: 24, lineHeight: 28, fontWeight: '900', letterSpacing: -0.5 },
  detail: { color: colors.muted, fontSize: 12, lineHeight: 16, flexShrink: 1 },
  button: { minHeight: 42, paddingVertical: 8, borderRadius: 11 },
  timer: { minHeight: 42, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 11, backgroundColor: colors.primaryTint },
  timerValue: { color: colors.primaryDark, fontSize: 16, fontWeight: '900', letterSpacing: 0.5, fontVariant: ['tabular-nums'] },
  streakCount: { color: tones.mint.dark, fontSize: 12, fontWeight: '800' },
  days: { flexDirection: 'row', gap: 6 },
  day: { flex: 1, minHeight: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 9, backgroundColor: colors.background, padding: 4 },
  dayDone: { backgroundColor: '#E0F5E8' },
  dayTarget: { backgroundColor: '#FFF0BD' },
  dayMark: { color: tones.mint.dark, fontSize: 16, lineHeight: 18, fontWeight: '900' },
  dayLabel: { color: colors.ink, fontSize: 11, fontWeight: '700' },
  reward: { color: colors.ink, fontSize: 12, fontWeight: '800', flexShrink: 1 },
  streakButton: { minHeight: 42, justifyContent: 'center', borderRadius: 9, backgroundColor: colors.yellow, paddingHorizontal: 9 },
  streakButtonText: { color: '#503511', fontSize: 12, fontWeight: '900' },
  shopLink: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 57, padding: 12, borderRadius: 16, backgroundColor: colors.primarySoft },
  shopCopy: { flex: 1, gap: 2 },
  shopArrow: { color: colors.primaryDark, fontSize: 24, fontWeight: '800' },
  message: { color: colors.primaryDark, fontSize: 13, fontWeight: '700' },
});
