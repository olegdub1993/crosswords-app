import { router, useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { formatChips, rewardedAdChips } from '@/crossword/chip-economy';
import { ChipBalance, ChipIcon } from '@/crossword/chip-wallet';
import { colors, common, Frame, IconButton, tones } from '@/crossword/design';
import { MockAdArtwork } from '@/crossword/mock-interstitial';
import { mockRewardedAdDuration, useProgress, type MockRewardedAd } from '@/crossword/progress';

const playIcon = { ios: 'play.rectangle.fill', android: 'smart_display', web: 'smart_display' } as const;
const shieldIcon = { ios: 'checkmark.shield.fill', android: 'verified_user', web: 'verified_user' } as const;
const rewardLabel = '+' + formatChips(rewardedAdChips);

export default function ShopScreen() {
  const { chipWallet, ready, mockNoAdsPurchased, beginMockRewardedAd, buyMockNoAds } = useProgress();
  const { height } = useWindowDimensions();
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
      setMessage('«Без реклами» активовано.');
    } else {
      setDialogError('Не вдалося активувати опцію. Спробуй ще раз.');
    }
  }

  const dismiss = dialog === 'ad' ? closeAd : () => setDialog(null);

  return <Frame>
    <ScrollView contentContainerStyle={styles.page} bounces={false}>
      <View style={styles.header}>
        <IconButton label="Назад" icon="‹" onPress={() => router.canGoBack() ? router.back() : router.replace('/')} />
        <Text accessibilityRole="header" style={styles.title}>Магазин</Text>
        <ChipBalance balance={chipWallet.balance} />
      </View>

      <View style={[styles.card, styles.rewardCard]}>
        <View style={styles.cardHeader}>
          <ChipIcon large />
          <View style={styles.copy}>
            <Text accessibilityRole="header" style={styles.cardTitle}>{rewardLabel}</Text>
            <Text style={styles.description}>Додивися рекламу до кінця й отримай фішки на підказки.</Text>
          </View>
        </View>
        <Pressable accessibilityRole="button" onPress={watchAd} disabled={!ready}
          style={({ pressed }) => [common.button, (pressed || !ready) && common.pressed]}>
          <SymbolView aria-hidden name={playIcon} size={20} tintColor={colors.white} />
          <Text style={common.buttonText}>Переглянути рекламу</Text>
        </Pressable>
        <Text style={styles.caption}>Демо-ролик · {mockRewardedAdDuration / 1000} с</Text>
      </View>

      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View aria-hidden style={styles.shield}>
            <SymbolView name={shieldIcon} size={24} tintColor={tones.mint.dark} />
          </View>
          <View style={styles.copy}>
            <Text accessibilityRole="header" style={styles.cardTitle}>Без реклами</Text>
            <Text style={styles.description}>Разова покупка прибирає автоматичні покази реклами. Ролики за фішки доступні за бажанням.</Text>
          </View>
        </View>
        {mockNoAdsPurchased ? <View style={styles.purchased}>
          <Text style={styles.purchasedText}>✓ Активовано</Text>
        </View> : <Pressable accessibilityRole="button" onPress={openPurchase} disabled={!ready}
          style={({ pressed }) => [common.button, styles.outlineButton, (pressed || !ready) && common.pressed]}>
          <Text style={styles.outlineText}>Спробувати покупку</Text>
        </Pressable>}
      </View>

      {!!message && <Text accessibilityLiveRegion="polite" style={styles.feedback}>{message}</Text>}
      {!mockNoAdsPurchased && <View style={styles.adBanner}>
        <Text style={styles.adLabel}>Реклама</Text>
        <Text style={styles.description}>Демо-банер</Text>
      </View>}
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
              <Text accessibilityRole="header" style={styles.cardTitle}>Без реклами</Text>
              <Text style={styles.description}>Це тестова активація разової покупки. Гроші не списуються.</Text>
              <Pressable accessibilityRole="button" onPress={confirmPurchase}
                style={({ pressed }) => [common.button, pressed && common.pressed]}>
                <Text style={common.buttonText}>Підтвердити тестову покупку</Text>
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
  page: { padding: 18, gap: 14 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 2 },
  title: { flex: 1, color: colors.ink, fontSize: 28, fontWeight: '900', letterSpacing: -0.7 },
  card: { padding: 14, gap: 13, borderWidth: 1, borderColor: colors.border, borderRadius: 18, backgroundColor: colors.white },
  rewardCard: { backgroundColor: colors.primarySoft },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 11 },
  copy: { flex: 1, gap: 3 },
  cardTitle: { color: colors.ink, fontSize: 22, fontWeight: '900', letterSpacing: -0.4 },
  description: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  caption: { color: colors.muted, textAlign: 'center', fontSize: 12 },
  shield: { width: 39, height: 39, borderRadius: 11, backgroundColor: tones.mint.paper, alignItems: 'center', justifyContent: 'center' },
  outlineButton: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  outlineText: { color: colors.primaryDark, fontSize: 14, fontWeight: '800', textAlign: 'center', flexShrink: 1 },
  purchased: { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 9, backgroundColor: tones.mint.paper },
  purchasedText: { color: tones.mint.dark, fontSize: 13, fontWeight: '800' },
  feedback: { color: colors.primaryDark, fontSize: 14, fontWeight: '700' },
  adBanner: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, padding: 11, borderRadius: 12, borderWidth: 1, borderColor: colors.border },
  adLabel: { color: colors.primaryDark, fontSize: 11, fontWeight: '800', backgroundColor: colors.primarySoft, paddingHorizontal: 6, paddingVertical: 3, borderRadius: 5 },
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
