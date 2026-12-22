import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { type PropsWithChildren, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { colors, common } from './design';

const artwork = require('../../assets/ads/paper-crosswords.jpg');

export const mockInterstitialDuration = 15_000;

function secondsUntil(closesAt: number) {
  return Math.max(0, Math.ceil((closesAt - Date.now()) / 1000));
}

export function MockInterstitial({ closesAt, onClose }: { closesAt: number; onClose: () => void }) {
  const [seconds, setSeconds] = useState(() => secondsUntil(closesAt));

  useEffect(() => {
    const timer = setInterval(() => {
      const remaining = secondsUntil(closesAt);
      setSeconds(remaining);
      if (remaining === 0) clearInterval(timer);
    }, 150);
    return () => clearInterval(timer);
  }, [closesAt]);

  return <MockAdScreen onClose={onClose} closeIn={seconds} />;
}

export function MockAdScreen({ onClose, closeIn = 0, children }: PropsWithChildren<{
  onClose: () => void;
  closeIn?: number;
}>) {
  const canClose = closeIn === 0;
  return <SafeAreaProvider style={styles.screen}>
    <StatusBar style="light" />
    <View accessibilityViewIsModal onAccessibilityEscape={canClose ? onClose : undefined} style={styles.creative}>
      <Image aria-hidden source={artwork} contentFit="cover" style={StyleSheet.absoluteFill} />
      <SafeAreaView style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.adLabel}>Демо-реклама</Text>
          {canClose ? <Pressable accessibilityRole="button" accessibilityLabel="Закрити рекламу" onPress={onClose}
            style={({ pressed }) => [styles.closeButton, pressed && common.pressed]}>
            <Text aria-hidden allowFontScaling={false} style={styles.closeIcon}>×</Text>
          </Pressable> : <Text style={[styles.adLabel, styles.countdown]}>Закрити через {closeIn} с</Text>}
        </View>
        <View style={styles.caption}>
          <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.title}>Паперові кросворди</Text>
          {children}
        </View>
      </SafeAreaView>
    </View>
  </SafeAreaProvider>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', backgroundColor: '#25182B' },
  creative: { flex: 1, width: '100%', maxWidth: 560, backgroundColor: '#3B2340', overflow: 'hidden' },
  content: { flex: 1, justifyContent: 'space-between', padding: 16, gap: 12 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  adLabel: {
    flexShrink: 1, borderRadius: 8, backgroundColor: '#211528E8',
    color: colors.white, paddingHorizontal: 10, paddingVertical: 6, fontSize: 12, fontWeight: '700',
  },
  countdown: { minHeight: 44, textAlignVertical: 'center', paddingVertical: 12, fontVariant: ['tabular-nums'] },
  closeButton: {
    width: 44, height: 44, borderRadius: 22, borderColor: '#FFFFFF55', borderWidth: 1,
    alignItems: 'center', justifyContent: 'center', backgroundColor: '#211528E8',
  },
  closeIcon: { color: colors.white, fontSize: 30, lineHeight: 32, fontWeight: '500', includeFontPadding: false },
  caption: { alignSelf: 'flex-start', maxWidth: '100%', paddingVertical: 12, paddingHorizontal: 16, backgroundColor: '#211528E8', borderRadius: 14 },
  title: { color: colors.white, fontSize: 24, fontWeight: '900', letterSpacing: -0.45 },
});
