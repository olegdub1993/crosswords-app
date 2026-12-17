import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { Animated, Easing, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { AwardBadge, badgeTiers, colors, common, MedalIcon, tones } from './design';
import type { PuzzleAwards } from './progress';
import type { LeagueId } from './puzzles';

const completionCells = [[1, 2, 1], [0, 2, 0], [0, 2, 1]] as const;
const confettiColors = [colors.yellow, '#BD9BFF', '#8EE0B0', '#FFAA9C', '#86C7FB'];
const confetti = [
  [-0.96, -0.22, -108], [-0.83, -0.65, 165], [-0.72, 0.42, -205],
  [-0.52, -0.91, 112], [-0.48, 0.66, 140], [-0.28, -0.72, -150],
  [-0.12, 0.54, 190], [0.06, -0.97, -124], [0.29, 0.79, 155],
  [0.34, -0.76, 115], [0.58, 0.54, 210], [0.68, -0.49, -170],
  [0.78, -0.83, 138], [0.98, 0.18, -160], [0.93, -0.25, 200],
] as const;

function CrosswordCompleteMark({ animate, shown }: { animate: boolean; shown: boolean }) {
  const [appearance] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!animate || !shown) return;
    const animation = Animated.timing(appearance, {
      toValue: 1,
      duration: 380,
      easing: Easing.out(Easing.quad),
      useNativeDriver: Platform.OS !== 'web',
      isInteraction: false,
    });
    animation.start();
    return () => animation.stop();
  }, [animate, appearance, shown]);

  return <View aria-hidden style={styles.completionTile}>
    <View style={styles.completionGrid}>
      {completionCells.map((row, rowIndex) => <View key={rowIndex} style={styles.completionRow}>
        {row.map((cell, colIndex) => <View key={colIndex} style={[
          styles.completionCell, cell === 1 && styles.completionLetter, cell === 2 && styles.completionWord,
        ]} />)}
      </View>)}
    </View>
    <Animated.View style={[styles.completionCheck, animate && {
      opacity: appearance.interpolate({ inputRange: [0, 0.55, 1], outputRange: [0, 1, 1] }),
      transform: [{ scale: appearance.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0.72, 1.08, 1] }) }],
    }]}>
      <Text allowFontScaling={false} style={styles.completionTick}>✓</Text>
    </Animated.View>
  </View>;
}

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

export function PuzzleResult({ awards, continueLabel, newlySolved, reduceMotion, onClose, onContinue, onOpenCollection, onOpenLeague }: {
  awards?: PuzzleAwards;
  continueLabel: string;
  newlySolved: boolean;
  reduceMotion: boolean;
  onClose: () => void;
  onContinue: () => void;
  onOpenCollection: () => void;
  onOpenLeague: (id: LeagueId) => void;
}) {
  const { width, height } = useWindowDimensions();
  const [shown, setShown] = useState(false);
  const [showMedal, setShowMedal] = useState(false);
  const medal = showMedal ? awards?.medal : undefined;
  const medalPending = newlySolved && !!awards?.medal && !showMedal;
  const celebrate = newlySolved && !reduceMotion;
  const unlockedLeagues = awards?.unlockedLeagues ?? [];
  const hasUnlock = !awards?.medal && unlockedLeagues.length > 0;

  return <Modal transparent animationType={celebrate ? 'fade' : 'none'} onShow={() => setShown(true)}
    onRequestClose={medalPending ? () => setShowMedal(true) : onClose}>
    <View style={styles.backdrop}>
      <View accessibilityViewIsModal style={[styles.sheet, { maxHeight: height - 32 }]}>
        <ScrollView key={medal ? 'medal' : 'result'} style={styles.body} contentContainerStyle={styles.content} bounces={false}>
          {medal ? <View style={styles.medalHeading}>
            <Text style={styles.medalCaption}>Здобуто медаль</Text>
            <View aria-hidden style={[styles.medalPlate, {
              backgroundColor: badgeTiers[medal.leagueId].paper,
              borderColor: badgeTiers[medal.leagueId].border,
            }]}>
              <MedalIcon leagueId={medal.leagueId} size={112} />
            </View>
            <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.title}>{medal.title}</Text>
            <Text style={styles.medalDescription}>Усі кросворди ліги розв’язано.</Text>
          </View> : <>
            <View style={styles.heading}>
              <CrosswordCompleteMark animate={celebrate} shown={shown} />
              <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.title}>Розгадано!</Text>
              {awards?.points !== undefined && <Text style={styles.points}>+{awards.points} до майстерності</Text>}
            </View>
            {hasUnlock && unlockedLeagues.map(league => {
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
          </>}
        </ScrollView>
        <View style={styles.actions}>
          {medal ? <>
            <Pressable accessibilityRole="button" onPress={onOpenCollection}
              style={({ pressed }) => [common.button, pressed && common.pressed]}>
              <Text style={common.buttonText}>До колекції</Text>
              <Text aria-hidden style={common.buttonText}>→</Text>
            </Pressable>
            {unlockedLeagues.map(league => <Pressable key={league.id} accessibilityRole="button"
              accessibilityLabel={'Перейти до ліги ' + league.name} onPress={() => onOpenLeague(league.id)}
              style={({ pressed }) => [styles.close, pressed && common.pressed]}>
              <Text style={styles.closeText}>Відкрито нову лігу · {league.title} →</Text>
            </Pressable>)}
          </> : <>
            <Pressable accessibilityRole="button" onPress={awards?.medal ? () => setShowMedal(true) : onContinue}
              style={({ pressed }) => [common.button, hasUnlock && styles.secondaryButton, pressed && common.pressed]}>
              <Text style={[common.buttonText, hasUnlock && styles.secondaryText]}>
                {awards?.medal ? 'Переглянути медаль →' : continueLabel}
              </Text>
            </Pressable>
          </>}
          {!medalPending && <Pressable accessibilityRole="button" onPress={onClose}
            style={({ pressed }) => [styles.close, pressed && common.pressed]}>
            <Text style={styles.closeText}>До сітки</Text>
          </Pressable>}
        </View>
      </View>
      {celebrate && shown && (!awards?.medal || medal) && <TileConfetti width={width} height={height} />}
    </View>
  </Modal>;
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: '#261C377D' },
  sheet: { width: '100%', maxWidth: 388, borderRadius: 23, backgroundColor: colors.background, overflow: 'hidden' },
  body: { flexGrow: 0, flexShrink: 1 },
  content: { padding: 16, paddingBottom: 10, gap: 12 },
  heading: { alignItems: 'center', gap: 7 },
  completionTile: { width: 52, height: 50, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingRight: 4, paddingBottom: 4, backgroundColor: '#DDF2E5', borderWidth: 1, borderColor: '#C2DFCC' },
  completionGrid: { padding: 3, gap: 2, borderRadius: 5, backgroundColor: '#235440', transform: [{ rotate: '-8deg' }] },
  completionRow: { flexDirection: 'row', gap: 2 },
  completionCell: { width: 7, height: 7, borderRadius: 1.5, backgroundColor: '#43765E' },
  completionLetter: { backgroundColor: '#FDF7E8' },
  completionWord: { backgroundColor: '#B6E7C5' },
  completionCheck: { position: 'absolute', right: 1, bottom: 1, width: 23, height: 23, borderRadius: 12, borderWidth: 2, borderColor: colors.background, backgroundColor: '#215E46', alignItems: 'center', justifyContent: 'center' },
  completionTick: { color: colors.white, fontSize: 14, lineHeight: 16, fontWeight: '900', includeFontPadding: false },
  title: { color: colors.ink, fontSize: 30, fontWeight: '900', letterSpacing: -0.9, textAlign: 'center' },
  medalHeading: { alignItems: 'center', gap: 10, paddingVertical: 8 },
  medalPlate: { width: 146, height: 146, borderRadius: 73, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  medalCaption: { color: colors.muted, fontSize: 13, fontWeight: '800' },
  medalDescription: { color: colors.muted, fontSize: 14, fontWeight: '600', textAlign: 'center' },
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
  closeText: { color: colors.darkPurple, fontSize: 14, fontWeight: '800', textAlign: 'center' },
  particle: { position: 'absolute', top: '42%', left: '50%', height: 10, borderRadius: 2 },
});
