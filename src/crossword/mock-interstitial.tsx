import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { colors, common } from './design';

const artwork = require('../../assets/ads/paper-crosswords.jpg');

export function MockInterstitial({ onClose }: { onClose: () => void }) {
  return <SafeAreaProvider style={styles.screen}>
    <StatusBar style="light" />
    <View accessibilityViewIsModal onAccessibilityEscape={onClose} style={styles.creative}>
      <Image aria-hidden source={artwork} contentFit="cover" style={StyleSheet.absoluteFill} />
      <SafeAreaView style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.adLabel}>Демо-реклама</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Закрити рекламу" onPress={onClose}
            style={({ pressed }) => [styles.closeButton, pressed && common.pressed]}>
            <Text aria-hidden allowFontScaling={false} style={styles.closeIcon}>×</Text>
          </Pressable>
        </View>
        <View style={styles.caption}>
          <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.title}>Паперові кросворди</Text>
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
  closeButton: {
    width: 44, height: 44, borderRadius: 22, borderColor: '#FFFFFF55', borderWidth: 1,
    alignItems: 'center', justifyContent: 'center', backgroundColor: '#211528E8',
  },
  closeIcon: { color: colors.white, fontSize: 30, lineHeight: 32, fontWeight: '500', includeFontPadding: false },
  caption: { alignSelf: 'flex-start', maxWidth: '100%', paddingVertical: 12, paddingHorizontal: 16, backgroundColor: '#211528E8', borderRadius: 14 },
  title: { color: colors.white, fontSize: 24, fontWeight: '900', letterSpacing: -0.45 },
});
