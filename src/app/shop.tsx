import { router, useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Image, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { formatChips, rewardedAdChips } from '@/crossword/chip-economy';
import { WalletCard } from '@/crossword/chip-wallet';
import { colors, common, Frame, IconButton, tones } from '@/crossword/design';
import { MockAdArtwork } from '@/crossword/mock-interstitial';
import { mockRewardedAdDuration, useProgress, type MockRewardedAd } from '@/crossword/progress';

const playIcon = { ios: 'play.rectangle.fill', android: 'smart_display', web: 'smart_display' } as const;
const shield = require('../../assets/profile/shield.png');
const rewardLabel = '+' + formatChips(rewardedAdChips);

export default function ShopScreen() {
  const { chipWallet, ready, mockNoAdsPurchased, beginMockRewardedAd, buyMockNoAds } = useProgress();
  const { height, width } = useWindowDimensions();
  const compact = width < 350;
  const [dialog, setDialog] = useState<'ad' | 'purchase' | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [message, setMessage] = useState('');
  const [dialogError, setDialogError] = useState('');
  const ad = useRef<MockRewardedAd | null>(null);

  const closeAd = useCallback(() => {
    if (!ad.current) return;
    ad.current.cancel();
    ad.current = null;
    setDialog(null);
  }, []);

  useFocusEffect(useCallback(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state !== 'active') closeAd();
    });
    return () => {
      subscription.remove();
      closeAd();
    };
  }, [closeAd]));

  const claimAd = useCallback(() => {
    const session = ad.current;
    if (!session) return;
    const result = session.claim();
    if (result === 'storage-error') {
      setDialogError('Не вдалося зберегти нагороду. Спробуй зарахувати її ще раз.');
      return;
    }
    closeAd();
    setMessage(result === 'claimed' ? 'До балансу додано ' + formatChips(rewardedAdChips) + '.' : 'Нагорода недоступна.');
  }, [closeAd]);

  useEffect(() => {
    if (dialog !== 'ad') return;
    const timer = setInterval(() => {
      if (!ad.current) return;
      const remaining = Math.max(0, Math.ceil((ad.current.completesAt - Date.now()) / 1000));
      setSeconds(remaining);
      if (remaining === 0) {
        clearInterval(timer);
        claimAd();
      }
    }, 200);
    return () => clearInterval(timer);
  }, [claimAd, dialog]);

  function watchAd() {
    if (ad.current) return;
    const session = beginMockRewardedAd();
    if (!session) {
      setMessage('Не вдалося відкрити рекламу. Спробуй ще раз.');
      return;
    }
    ad.current = session;
    setSeconds(mockRewardedAdDuration / 1000);
    setMessage('');
    setDialogError('');
    setDialog('ad');
  }

  function openPurchase() {
    setDialogError('');
    setMessage('');
    setDialog('purchase');
  }

  function confirmPurchase() {
    const result = buyMockNoAds();
    if (result === 'purchased') {
      setDialog(null);
    } else {
      setDialogError('Не вдалося активувати опцію. Спробуй ще раз.');
    }
  }

  const dismiss = dialog === 'ad' ? closeAd : () => setDialog(null);

  return <Frame>
    <ScrollView contentContainerStyle={styles.page} bounces={false}>
      <View style={styles.header}>
        <IconButton label="Назад" icon="‹" onPress={() => router.canGoBack() ? router.back() : router.replace('/')} />
        <Text accessibilityRole="header" style={[styles.title, compact && styles.compactTitle]}>Магазин</Text>
      </View>

      <WalletCard balance={chipWallet.balance} reward={rewardedAdChips}>
        <Pressable accessibilityRole="button" onPress={watchAd} disabled={!ready}
          accessibilityHint={'За повний перегляд отримаєш ' + formatChips(rewardedAdChips)}
          style={({ pressed }) => [common.button, styles.watchButton, (pressed || !ready) && common.pressed]}>
          <SymbolView aria-hidden name={playIcon} size={18} tintColor="#332914" />
          <Text style={styles.watchText}>Переглянути рекламу</Text>
        </Pressable>
      </WalletCard>
      {!!message && <Text accessibilityLiveRegion="polite" style={styles.feedback}>{message}</Text>}

      <View style={[styles.offer, compact && styles.compactOffer]}>
        <View style={styles.offerHeader}>
          <Image aria-hidden source={shield} resizeMode="contain" style={styles.shield} />
          <View style={styles.copy}>
            <Text accessibilityRole="header" style={styles.offerTitle}>Без реклами</Text>
            <Text style={styles.tag}>Разова покупка</Text>
          </View>
        </View>
        <Text style={styles.benefit}>
          {mockNoAdsPurchased ? 'Рекламу між кросвордами вимкнено.' : 'Вимикає рекламу між кросвордами.'}
          {' '}Відео за фішки можна дивитися й після покупки.
        </Text>
        {mockNoAdsPurchased ? <View style={styles.purchased}>
          <Text accessibilityLiveRegion="polite" style={styles.purchasedText}>✓ Активовано</Text>
        </View> : <Pressable accessibilityRole="button" onPress={openPurchase} disabled={!ready}
          style={({ pressed }) => [common.button, styles.purchaseButton, (pressed || !ready) && common.pressed]}>
          <Text style={styles.purchaseText}>Спробувати покупку</Text>
        </Pressable>}
      </View>
    </ScrollView>

    {dialog && <Modal transparent animationType="fade" onRequestClose={dismiss}>
      <View style={styles.backdrop}>
        <View accessibilityViewIsModal onAccessibilityEscape={dismiss} style={[styles.dialog, { maxHeight: height - 32 }]}>
          <ScrollView bounces={false} contentContainerStyle={styles.dialogContent}>
            {dialog === 'ad' ? <>
              <View style={styles.adPreview}>
                <MockAdArtwork />
                <View aria-hidden style={[StyleSheet.absoluteFill, styles.adShade]} />
                <Text accessibilityRole="header" style={styles.adTitle}>Тестова реклама</Text>
                <Text style={styles.adReward}>{rewardLabel} за повний перегляд</Text>
                {seconds > 0 && <Text style={styles.countdown}>До нагороди · {seconds} с</Text>}
              </View>
              {seconds === 0 && <Pressable accessibilityRole="button" onPress={claimAd}
                style={({ pressed }) => [common.button, pressed && common.pressed]}>
                <Text style={common.buttonText}>Зарахувати фішки ще раз</Text>
              </Pressable>}
            </> : <>
              <Image aria-hidden source={shield} resizeMode="contain" style={styles.dialogShield} />
              <Text accessibilityRole="header" style={styles.cardTitle}>Без реклами</Text>
              <Text style={styles.description}>Це тестова активація разової покупки. Гроші не списуються.</Text>
              <Pressable accessibilityRole="button" onPress={confirmPurchase}
                style={({ pressed }) => [common.button, pressed && common.pressed]}>
                <Text style={[common.buttonText, styles.confirmText]}>Підтвердити тестову покупку</Text>
              </Pressable>
            </>}
            {!!dialogError && <Text accessibilityRole="alert" style={styles.error}>{dialogError}</Text>}
            <Pressable accessibilityRole="button" onPress={dismiss}
              style={({ pressed }) => [common.button, styles.outlineButton, pressed && common.pressed]}>
              <Text style={styles.outlineText}>{dialog === 'ad' ? 'Закрити рекламу' : 'Скасувати'}</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>}
  </Frame>;
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 11, marginBottom: 3 },
  title: { flex: 1, color: colors.ink, fontSize: 28, fontWeight: '900', letterSpacing: -0.8 },
  compactTitle: { fontSize: 24 },
  watchButton: { backgroundColor: colors.yellow, gap: 7 },
  watchText: { color: '#332914', fontSize: 14, fontWeight: '900', flexShrink: 1, textAlign: 'center' },
  offer: { padding: 15, gap: 12, borderRadius: 18, backgroundColor: '#CFE5F7' },
  compactOffer: { padding: 13 },
  offerHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  shield: { width: 72, height: 70 },
  copy: { flex: 1, gap: 5 },
  offerTitle: { color: '#204866', fontSize: 21, fontWeight: '900', letterSpacing: -0.5 },
  tag: { alignSelf: 'flex-start', color: '#204866', backgroundColor: '#E7F2FB', paddingVertical: 4, paddingHorizontal: 8, borderRadius: 8, fontSize: 12, fontWeight: '800' },
  benefit: { color: '#204866', fontSize: 13, lineHeight: 18, fontWeight: '600' },
  purchaseButton: { backgroundColor: '#F3F9FF' },
  purchaseText: { color: '#204866', fontSize: 14, fontWeight: '900', textAlign: 'center', flexShrink: 1 },
  purchased: { minHeight: 46, padding: 8, borderRadius: 14, backgroundColor: '#E6F6E8', alignItems: 'center', justifyContent: 'center' },
  purchasedText: { color: tones.mint.dark, fontSize: 14, fontWeight: '900' },
  feedback: { color: colors.primaryDark, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  dialogShield: { width: 104, height: 90, alignSelf: 'center' },
  cardTitle: { color: colors.ink, fontSize: 22, fontWeight: '900', letterSpacing: -0.4, textAlign: 'center' },
  description: { color: colors.muted, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  confirmText: { textAlign: 'center', flexShrink: 1 },
  outlineButton: { backgroundColor: colors.primarySoft },
  outlineText: { color: colors.primaryDark, fontSize: 14, fontWeight: '800', textAlign: 'center', flexShrink: 1 },
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: '#261C377D' },
  dialog: { width: '100%', maxWidth: 388, borderRadius: 23, backgroundColor: colors.background, overflow: 'hidden' },
  dialogContent: { padding: 16, gap: 12 },
  adPreview: { minHeight: 210, justifyContent: 'center', alignItems: 'center', gap: 7, borderRadius: 16, padding: 20,
    backgroundColor: colors.primaryDark, overflow: 'hidden' },
  adShade: { backgroundColor: '#211528AE' },
  adTitle: { color: colors.white, fontSize: 21, fontWeight: '900', textAlign: 'center' },
  adReward: { color: colors.yellow, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  countdown: { color: colors.white, marginTop: 7, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8,
    backgroundColor: '#211528E8', textAlign: 'center', fontSize: 14, fontWeight: '800', fontVariant: ['tabular-nums'] },
  error: { fontSize: 13, color: '#9A303E' },
});
