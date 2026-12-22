import { SymbolView } from 'expo-symbols';
import { type PropsWithChildren, useEffect, useState } from 'react';
import { AppState, Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { formatChips, rechargeInterval, rechargeReward, rewardedAdChips, streakLength, streakReward, streakRewardProgress, type ChipReward } from './chip-economy';
import { colors, common } from './design';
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

export function WalletCard({ balance, reward, label, schedule, children }: PropsWithChildren<{
  balance: number;
  reward: number;
  label?: string;
  schedule?: string;
}>) {
  const compact = useWindowDimensions().width < 350;
  return <View style={[styles.panel, styles.wallet, compact && styles.compactPanel]}>
    <View aria-hidden style={styles.ring} />
    <View aria-hidden style={[styles.ring, styles.innerRing]} />
    <View style={styles.heading}>
      <View style={styles.copy}>
        <Text accessibilityRole="header" style={styles.balanceLabel}>{label || 'Мій баланс'}</Text>
        <Text accessibilityLiveRegion="polite" style={[
          styles.amount, compact && styles.compactAmount, balance >= 1000 && styles.largeBalance,
        ]}>
          {formatChips(balance)}
        </Text>
      </View>
      <Image aria-hidden source={require('../../assets/profile/chips.png')} resizeMode="contain"
        style={[styles.coins, compact && styles.compactCoins]} />
    </View>
    <View style={[styles.heading, styles.rule]}>
      <Text style={styles.refill}>+{formatChips(reward)}</Text>
      {schedule && <Text style={styles.schedule}>{schedule}</Text>}
    </View>
    {children}
  </View>;
}

const rechargeHours = rechargeInterval / (60 * 60 * 1000);

export function ChipWalletPanel({ onOpenShop, streakFirst = false }: { onOpenShop: () => void; streakFirst?: boolean }) {
  const { chipWallet, claimChips, ready } = useProgress();
  const compact = useWindowDimensions().width < 350;
  const [now, setNow] = useState(Date.now);
  const [message, setMessage] = useState('');
  const [saveFailed, setSaveFailed] = useState(false);
  const remaining = Math.max(0, chipWallet.rechargeAt - now);
  const days = streakRewardProgress(chipWallet, now);
  const canClaimStreak = chipWallet.pendingStreakRewards > 0;

  useEffect(() => {
    const refresh = () => setNow(Date.now());
    const midnight = new Date(now).setHours(24, 0, 0, 0);
    const timer = setTimeout(refresh, remaining ? Math.min(1000, remaining) : midnight - now + 50);
    return () => clearTimeout(timer);
  }, [now, remaining]);

  useEffect(() => {
    const listener = AppState.addEventListener('change', state => {
      if (state === 'active') setNow(Date.now());
    });
    return () => listener.remove();
  }, []);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(''), 2500);
    return () => clearTimeout(timer);
  }, [message]);

  function claim(reward: ChipReward) {
    const result = claimChips(reward);
    setNow(Date.now());
    setSaveFailed(result === 'storage-error');
    if (result === 'claimed') {
      setMessage('Додано ' + formatChips(reward === 'recharge' ? rechargeReward : streakReward));
    }
  }

  const streakPanel = <View style={[styles.panel, styles.streak, compact && styles.compactPanel]}>
    <View style={styles.streakHeader}>
      <Image aria-hidden source={require('../../assets/profile/streak.png')} resizeMode="contain"
        style={[styles.flame, compact && styles.compactFlame]} />
      <View style={styles.copy}>
        <Text accessibilityRole="header" style={[styles.streakTitle, compact && styles.compactTitle]}>Серія днів</Text>
        <Text style={styles.streakCount}>{days} із {streakLength} днів</Text>
      </View>
      <View style={[styles.reward, compact && styles.compactReward]}>
        <ChipIcon />
        <Text style={styles.rewardText}>+{formatChips(streakReward)}</Text>
      </View>
    </View>
    <View style={styles.days}>
      {Array.from({ length: streakLength }, (_, index) => {
        const done = index < days;
        const day = index + 1;
        return <View key={day} style={[styles.day, done && styles.dayDone]}>
          <View aria-hidden style={[styles.dot, done && styles.dotDone]}>
            <Text allowFontScaling={false} style={[styles.mark, done && styles.check]}>
              {done ? '✓' : day === streakLength ? '✦' : day}
            </Text>
          </View>
          <Text style={[styles.dayLabel, done && styles.completedLabel]}>День {day}</Text>
        </View>;
      })}
    </View>
    {canClaimStreak ? <Pressable accessibilityRole="button" accessibilityLabel={'Забрати ' + formatChips(streakReward) + ' за серію'}
      disabled={!ready} onPress={() => claim('streak')}
      style={({ pressed }) => [common.button, (pressed || !ready) && common.pressed]}>
      <Text style={common.buttonText}>Забрати +{formatChips(streakReward)}</Text>
    </Pressable> : days === streakLength
      ? <Text style={styles.received}>✓ Нагороду за серію отримано</Text>
      : <Text style={styles.note}>Розв’язуй хоча б один кросворд щодня, щоб продовжити серію.</Text>}
  </View>;

  return <View style={styles.content}>
    {saveFailed && <Text accessibilityRole="alert" style={styles.error}>Не вдалося зберегти фішки. Спробуй ще раз.</Text>}
    {streakFirst && streakPanel}
    <WalletCard balance={chipWallet.balance} reward={rechargeReward} label={message}
      schedule={remaining ? 'До поповнення' : 'Кожні ' + rechargeHours + ' годин'}>
      {remaining > 0 ? <View style={[common.button, styles.timer]}>
        <SymbolView aria-hidden name={{ ios: 'clock', android: 'schedule', web: 'schedule' }} size={17} tintColor="#FFF9E9" />
        <Text style={styles.timerValue}>{formatCountdown(remaining)}</Text>
      </View> : <Pressable accessibilityRole="button" disabled={!ready} accessibilityState={{ disabled: !ready }}
        onPress={() => claim('recharge')}
        style={({ pressed }) => [common.button, styles.claim, (pressed || !ready) && common.pressed]}>
        <Text style={styles.claimLabel}>Забрати фішки</Text>
      </Pressable>}
    </WalletCard>
    {!streakFirst && streakPanel}
    <Pressable accessibilityRole="button" onPress={onOpenShop}
      style={({ pressed }) => [styles.shop, pressed && common.pressed]}>
      <Image aria-hidden source={require('../../assets/profile/shop.png')} resizeMode="contain" style={styles.shopIcon} />
      <View style={styles.copy}>
        <Text style={styles.shopTitle}>Магазин</Text>
        <Text style={styles.shopDetail}>+{formatChips(rewardedAdChips)} за відео</Text>
      </View>
      <Text aria-hidden style={styles.arrow}>›</Text>
    </Pressable>
  </View>;
}

const styles = StyleSheet.create({
  balance: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 33, paddingHorizontal: 8, borderRadius: 10, backgroundColor: colors.primarySoft },
  balanceText: { color: colors.primaryDark, fontSize: 13, fontWeight: '900' },
  token: {
    width: 18, height: 18, borderRadius: 5, borderWidth: 1, borderBottomWidth: 2,
    borderColor: '#CF9439', backgroundColor: colors.yellow, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-10deg' }],
  },
  largeToken: { width: 39, height: 39, borderRadius: 11, borderBottomWidth: 4 },
  tokenInset: { width: 8, height: 8, borderRadius: 2, borderWidth: 1, borderColor: '#896129' },
  largeTokenInset: { width: 16, height: 16, borderWidth: 2, borderRadius: 4 },
  content: { gap: 12 },
  panel: { padding: 15, gap: 12, borderRadius: 18, overflow: 'hidden' },
  compactPanel: { padding: 13 },
  wallet: { backgroundColor: colors.primary },
  ring: {
    position: 'absolute', width: 212, height: 212, borderRadius: 106, top: -68, right: -67,
    borderWidth: 1, borderColor: '#FFFFFF22', backgroundColor: '#FFFFFF09',
  },
  innerRing: { width: 173, height: 173, borderRadius: 87, top: -48, right: -47 },
  heading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  copy: { flex: 1, gap: 4 },
  balanceLabel: { color: '#D6EFE1', fontSize: 13, fontWeight: '700' },
  amount: { color: '#FFF9E9', fontSize: 31, fontWeight: '900', letterSpacing: -1, fontVariant: ['tabular-nums'] },
  compactAmount: { fontSize: 27 },
  largeBalance: { fontSize: 22, letterSpacing: -0.5 },
  coins: { width: 102, height: 82 },
  compactCoins: { width: 80, height: 73 },
  rule: { paddingTop: 11, borderTopWidth: 1, borderTopColor: '#FFFFFF33' },
  refill: { color: '#FFDF8B', fontSize: 14, fontWeight: '900' },
  schedule: { color: '#D6EFE1', fontSize: 12, fontWeight: '700', flexShrink: 1, textAlign: 'right' },
  claim: { backgroundColor: colors.yellow },
  claimLabel: { color: '#332914', fontSize: 14, fontWeight: '900' },
  timer: { backgroundColor: '#FFFFFF22', gap: 6 },
  timerValue: { color: '#FFF9E9', fontSize: 15, fontWeight: '900', fontVariant: ['tabular-nums'] },
  streak: { backgroundColor: '#FBD6C7', gap: 10 },
  streakHeader: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  flame: { width: 47, height: 45, marginLeft: -5 },
  compactFlame: { width: 40 },
  streakTitle: { color: '#753628', fontSize: 19, fontWeight: '900', letterSpacing: -0.5 },
  compactTitle: { fontSize: 17 },
  streakCount: { color: '#753628', fontSize: 12, fontWeight: '700' },
  reward: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 10, backgroundColor: '#FFF5DE' },
  compactReward: { gap: 4, paddingHorizontal: 6 },
  rewardText: { color: '#683915', fontSize: 12, fontWeight: '800' },
  days: { flexDirection: 'row', gap: 7 },
  day: { flex: 1, minHeight: 65, alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: 12, backgroundColor: '#FFF0E9', padding: 5 },
  dayDone: { backgroundColor: '#FFF8EE' },
  dot: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.yellow },
  dotDone: { backgroundColor: '#287257' },
  mark: { color: '#775017', fontSize: 16, lineHeight: 20, fontWeight: '900' },
  check: { color: colors.white },
  dayLabel: { color: '#85432C', fontSize: 12, fontWeight: '700', textAlign: 'center' },
  completedLabel: { color: colors.primary },
  note: { color: '#753628', fontWeight: '600', fontSize: 13, lineHeight: 18 },
  received: { color: colors.primaryDark, fontWeight: '800', fontSize: 14, textAlign: 'center', paddingVertical: 10 },
  shop: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 82, paddingHorizontal: 13, paddingVertical: 10, borderRadius: 18, backgroundColor: '#CFE5F7' },
  shopIcon: { width: 65, height: 56 },
  shopTitle: { color: '#204866', fontSize: 17, fontWeight: '900', letterSpacing: -0.5 },
  shopDetail: { color: '#204866', fontSize: 12, fontWeight: '700' },
  arrow: { color: '#204866', fontSize: 24, fontWeight: '800' },
  error: { color: '#9A303E', fontSize: 13 },
});
