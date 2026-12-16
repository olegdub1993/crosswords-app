import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { AwardBadge, AwardMedal, colors, common, tones } from './design';
import type { PuzzleAwards } from './progress';
import type { LeagueId } from './puzzles';

const confettiColors = [colors.yellow, '#BD9BFF', '#8EE0B0', '#FFAA9C', '#86C7FB'];
const confetti = [
  [-0.96, -0.22, -108], [-0.83, -0.65, 165], [-0.72, 0.42, -205],
  [-0.52, -0.91, 112], [-0.48, 0.66, 140], [-0.28, -0.72, -150],
  [-0.12, 0.54, 190], [0.06, -0.97, -124], [0.29, 0.79, 155],
  [0.34, -0.76, 115], [0.58, 0.54, 210], [0.68, -0.49, -170],
  [0.78, -0.83, 138], [0.98, 0.18, -160], [0.93, -0.25, 200],
] as const;

function TileConfetti({ width, height }: { width: number; height: number }) {
  const [flight] = useState(() => new Animated.Value(0));
  const travelX = Math.min(width / 2 - 16, 220);
  const travelY = Math.min(height / 2 - 20, 240);
  const opacity = flight.interpolate({ inputRange: [0, 0.12, 0.72, 1], outputRange: [0, 1, 1, 0] });

  useEffect(() => {
    const animation = Animated.timing(flight, {
      toValue: 1,
      duration: 1250,
      easing: Easing.out(Easing.quad),
      useNativeDriver: Platform.OS !== 'web',
      isInteraction: false,
    });
    animation.start();
    return () => animation.stop();
  }, [flight]);

  return <Animated.View pointerEvents="none" aria-hidden style={[StyleSheet.absoluteFill, { opacity }]}>
    {confetti.map(([x, y, rotation], index) => (
      <Animated.View key={index} style={[
        styles.particle,
        {
          backgroundColor: confettiColors[index % confettiColors.length],
          width: index % 3 === 0 ? 8 : 11,
          transform: [
            { translateX: flight.interpolate({ inputRange: [0, 1], outputRange: [0, x * travelX] }) },
            { translateY: flight.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, y * travelY, y * travelY + 36] }) },
            { rotate: flight.interpolate({ inputRange: [0, 1], outputRange: ['0deg', rotation + 'deg'] }) },
          ],
        },
      ]} />
    ))}
  </Animated.View>;
}

export function PuzzleResult({ awards, continueLabel, celebrate, onClose, onContinue, onOpenLeague }: {
  awards?: PuzzleAwards;
  continueLabel: string;
  celebrate: boolean;
  onClose: () => void;
  onContinue: () => void;
  onOpenLeague: (id: LeagueId) => void;
}) {
  const { width, height } = useWindowDimensions();
  const [shown, setShown] = useState(false);
  const unlockedLeagues = awards?.unlockedLeagues ?? [];
  const hasUnlock = unlockedLeagues.length > 0;

  return <Modal transparent animationType={celebrate ? 'fade' : 'none'} onShow={() => setShown(true)} onRequestClose={onClose}>
    <View style={styles.backdrop}>
      <View accessibilityViewIsModal style={[styles.sheet, { maxHeight: height - 32 }]}>
        <ScrollView style={styles.body} contentContainerStyle={styles.content} bounces={false}>
          <View style={styles.heading}>
            <View aria-hidden style={styles.starTile}><Text style={styles.star}>✦</Text></View>
            <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.title}>Розгадано!</Text>
            {awards?.points !== undefined && <Text style={styles.points}>+{awards.points} до майстерності</Text>}
          </View>
          {unlockedLeagues.map(league => {
            const tone = tones[league.tone];
            return <View key={league.id} style={[styles.unlockCard, { backgroundColor: tone.detail, borderColor: tone.art }]}>
              <View style={styles.unlockHeader}>
                <View aria-hidden style={[styles.unlockIcon, { backgroundColor: tone.paper }]}>
                  <SymbolView name={{ ios: 'lock.open', android: 'lock_open', web: 'lock_open' }} size={23} tintColor={tone.dark} />
                </View>
                <View accessibilityLiveRegion="polite" style={styles.unlockCopy}>
                  <Text style={[styles.unlockCaption, { color: tone.dark }]}>Відкрито нову лігу</Text>
                  <Text accessibilityRole="header" style={styles.unlockTitle}>{league.title}</Text>
                </View>
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel={'Перейти до ліги ' + league.name}
                onPress={() => onOpenLeague(league.id)} style={({ pressed }) => [common.button, pressed && common.pressed]}>
                <Text style={common.buttonText}>Перейти до ліги</Text>
                <Text aria-hidden style={common.buttonText}>→</Text>
              </Pressable>
            </View>;
          })}
          {awards?.badge && <View style={styles.award}>
            <Text style={styles.awardCaption}>Здобуто відзнаку за тему</Text>
            <View style={styles.awardIcon}><AwardBadge badge={awards.badge} large /></View>
          </View>}
          {awards?.medal && <View style={styles.award}>
            <Text style={styles.awardCaption}>Здобуто медаль</Text>
            <View style={styles.awardIcon}><AwardMedal medal={awards.medal} /></View>
          </View>}
        </ScrollView>
        <View style={styles.actions}>
          <Pressable accessibilityRole="button" onPress={onContinue}
            style={({ pressed }) => [common.button, hasUnlock && styles.secondaryButton, pressed && common.pressed]}>
            <Text style={[common.buttonText, hasUnlock && styles.secondaryText]}>{continueLabel}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={onClose}
            style={({ pressed }) => [styles.close, pressed && common.pressed]}>
            <Text style={styles.closeText}>До сітки</Text>
          </Pressable>
        </View>
      </View>
      {celebrate && shown && <TileConfetti width={width} height={height} />}
    </View>
  </Modal>;
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: '#261C377D' },
  sheet: { width: '100%', maxWidth: 388, borderRadius: 23, backgroundColor: colors.background, overflow: 'hidden' },
  body: { flexGrow: 0, flexShrink: 1 },
  content: { padding: 16, paddingBottom: 10, gap: 12 },
  heading: { alignItems: 'center', gap: 7 },
  starTile: { width: 45, height: 45, borderRadius: 14, backgroundColor: colors.yellow, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-8deg' }] },
  star: { color: colors.darkPurple, fontSize: 26, fontWeight: '900', lineHeight: 30 },
  title: { color: colors.ink, fontSize: 30, fontWeight: '900', letterSpacing: -0.9, textAlign: 'center' },
  points: { color: tones.mint.dark, backgroundColor: tones.mint.paper, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 9, fontSize: 13, fontWeight: '800' },
  unlockCard: { gap: 10, padding: 11, borderRadius: 16, borderWidth: 1 },
  unlockHeader: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  unlockIcon: { width: 39, height: 39, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  unlockCopy: { flex: 1, gap: 2 },
  unlockCaption: { fontSize: 12, fontWeight: '800' },
  unlockTitle: { color: colors.ink, fontSize: 18, fontWeight: '900' },
  award: { alignItems: 'center', gap: 3 },
  awardIcon: { maxWidth: '100%' },
  awardCaption: { color: colors.muted, fontSize: 12, fontWeight: '800' },
  actions: { paddingHorizontal: 16, paddingBottom: 9, gap: 2 },
  secondaryButton: { backgroundColor: colors.white, borderColor: colors.border, borderWidth: 1 },
  secondaryText: { color: colors.darkPurple },
  close: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  closeText: { color: colors.darkPurple, fontSize: 14, fontWeight: '800' },
  particle: { position: 'absolute', top: '42%', left: '50%', height: 10, borderRadius: 2 },
});
