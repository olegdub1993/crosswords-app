import { SymbolView } from 'expo-symbols';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { formatChips } from './chip-economy';
import { ChipIcon } from './chip-wallet';
import { BadgeArtwork, badgeTiers, colors, common, MedalIcon, tones } from './design';
import { MockInterstitial, mockInterstitialDuration } from './mock-interstitial';
import { FragmentReward } from './monthly-art';
import type { PuzzleAwards } from './progress';
import type { LeagueId } from './puzzles';
import { RankIcon } from './word-workshop-card';
import { workshopTitle, type WorkshopRank } from './word-workshop';
import type { ReactNode } from 'react';

const completionCells = [[1, 2, 1], [0, 2, 0], [0, 2, 1]] as const;
const confettiColors = [colors.yellow, '#BD9BFF', '#8EE0B0', '#FFAA9C', '#86C7FB'];
const confetti = [
  [-0.96, -0.22, -108], [-0.83, -0.65, 165], [-0.72, 0.42, -205],
  [-0.52, -0.91, 112], [-0.48, 0.66, 140], [-0.28, -0.72, -150],
  [-0.12, 0.54, 190], [0.06, -0.97, -124], [0.29, 0.79, 155],
  [0.34, -0.76, 115], [0.58, 0.54, 210], [0.68, -0.49, -170],
  [0.78, -0.83, 138], [0.98, 0.18, -160], [0.93, -0.25, 200],
] as const;

const badgeSparkles = [
  [-0.79, -0.31, -8], [-0.91, 0.49, 9], [-0.48, -0.84, -5],
  [0.59, -0.72, 9], [0.85, 0.15, 4], [0.66, 0.72, -10],
] as const;

type ResultStage = 'result' | 'badge' | 'medal' | 'rank';

export function useReduceMotion() {
  const [reduceMotion, setReduceMotion] = useState(true);
  useEffect(() => {
    let active = true;
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    AccessibilityInfo.isReduceMotionEnabled().then(enabled => {
      if (active) setReduceMotion(enabled);
    }, () => undefined);
    return () => {
      active = false;
      subscription?.remove();
    };
  }, []);
  return reduceMotion;
}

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

function CelebrationConfetti({ width, stage, animate, shown }: { width: number; stage: ResultStage; animate: boolean; shown: boolean }) {
  const [flight] = useState(() => new Animated.Value(0));
  const badge = stage === 'badge';
  const fullConfetti = stage === 'medal' || stage === 'rank';
  const travelX = Math.min(Math.max(0, (width - 80) / 2), fullConfetti ? 153 : 131);
  const travelY = stage === 'result' ? 22 : 55;
  const opacity = flight.interpolate({ inputRange: [0, 0.15, 0.65, 1], outputRange: [0, 1, 1, 0.87] });

  useEffect(() => {
    if (!animate || !shown) return;
    const animation = Animated.timing(flight, {
      toValue: 1,
      duration: fullConfetti ? 1150 : 750,
      easing: Easing.out(Easing.quad),
      useNativeDriver: Platform.OS !== 'web',
      isInteraction: false,
    });
    animation.start();
    return () => animation.stop();
  }, [animate, flight, fullConfetti, shown]);

  const particles = badge ? badgeSparkles : fullConfetti ? confetti : confetti.filter((_, index) => index % 2 === 0);
  return <Animated.View pointerEvents="none" aria-hidden style={[StyleSheet.absoluteFill, { opacity: animate ? opacity : 0.87 }]}>
    {particles.map(([x, y, rotation], index) => {
      const endX = x * travelX;
      const endY = y * travelY;
      const tilt = rotation + 'deg';
      return <Animated.View key={index} style={[styles.particle, {
        transform: [
          { translateX: animate ? flight.interpolate({ inputRange: [0, 1], outputRange: [0, endX] }) : endX },
          { translateY: animate ? flight.interpolate({ inputRange: [0, 0.65, 1], outputRange: [0, endY - 8, endY] }) : endY },
          { rotate: animate ? flight.interpolate({ inputRange: [0, 1], outputRange: ['0deg', tilt] }) : tilt },
        ],
      }]}>
        {badge ? <Text allowFontScaling={false} style={[styles.sparkle, index % 2 === 1 && styles.smallSparkle]}>
          {index % 2 === 0 ? '✦' : '✧'}
        </Text> : <View style={[styles.confettiTile, {
          backgroundColor: confettiColors[index % confettiColors.length],
          width: index % 3 === 0 ? 5 : 8,
          height: index % 3 === 0 ? 5 : 9,
        }]} />}
      </Animated.View>;
    })}
  </Animated.View>;
}

function RewardArtwork({ children, animate, shine = false }: { children: ReactNode; animate: boolean; shine?: boolean }) {
  const [entrance] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!animate) return;
    const animation = Animated.timing(entrance, {
      toValue: 1,
      duration: shine ? 820 : 530,
      easing: Easing.out(Easing.quad),
      useNativeDriver: Platform.OS !== 'web',
      isInteraction: false,
    });
    animation.start();
    return () => animation.stop();
  }, [animate, entrance, shine]);

  return <Animated.View aria-hidden style={[styles.rewardArt, animate && {
    opacity: entrance.interpolate({ inputRange: [0, 0.43, 1], outputRange: [0.35, 1, 1] }),
    transform: [{ scale: entrance.interpolate({ inputRange: [0, 0.56, 1], outputRange: [0.76, 1.07, 1] }) }],
  }]}>
    {children}
    {shine && animate && <View pointerEvents="none" style={styles.glintTrack}>
      <Animated.View style={[styles.glint, {
        opacity: entrance.interpolate({ inputRange: [0, 0.3, 0.5, 0.82, 1], outputRange: [0, 0, 0.62, 0.45, 0] }),
        transform: [
          { translateX: entrance.interpolate({ inputRange: [0, 0.28, 1], outputRange: [-31, -31, 92] }) },
          { rotate: '27deg' },
        ],
      }]} />
    </View>}
  </Animated.View>;
}

export const workshopRankRewardTitle = 'Нове звання!';

export function WorkshopRankArtwork({ rank, reduceMotion, shown = true }: { rank: WorkshopRank; reduceMotion: boolean; shown?: boolean }) {
  const { width } = useWindowDimensions();
  return <View style={styles.celebrationArt}>
    <CelebrationConfetti width={width} stage="rank" animate={!reduceMotion} shown={shown} />
    <RewardArtwork animate={shown && !reduceMotion} shine><RankIcon rank={rank} size={116} /></RewardArtwork>
  </View>;
}

export function WorkshopRankCaption({ rank }: { rank: WorkshopRank }) {
  return <View style={styles.rankCaption}>
    <Text style={styles.awardName}>{rank.title}</Text>
    <Text style={styles.medalDescription}>{workshopTitle}</Text>
  </View>;
}

export function PuzzleResult({ awards, continueLabel, reduceMotion, onClose, onContinue, onTryShowAd, onOpenCollection, onOpenLeague }: {
  awards?: PuzzleAwards;
  continueLabel: string;
  reduceMotion: boolean;
  onClose: () => void;
  onContinue: () => void;
  onTryShowAd?: () => boolean;
  onOpenCollection: () => void;
  onOpenLeague: (id: LeagueId) => void;
}) {
  const { width, height } = useWindowDimensions();
  const [shown, setShown] = useState(false);
  const [stage, setStage] = useState<ResultStage>('result');
  const [adClosesAt, setAdClosesAt] = useState<number>();
  const showAd = adClosesAt !== undefined;
  const continuation = useRef<'ready' | 'ad' | 'done'>('ready');
  const badge = stage === 'badge' ? awards?.badge : undefined;
  const medal = stage === 'medal' ? awards?.medal : undefined;
  const rank = stage === 'rank' ? awards?.workshopRank : undefined;
  const nextStage = stage === 'result' && awards?.badge ? 'badge'
    : (stage === 'result' || stage === 'badge') && awards?.medal ? 'medal'
    : stage !== 'rank' && awards?.workshopRank ? 'rank' : undefined;
  const goToCollection = !!awards?.medal && (stage === 'medal' || stage === 'rank');
  const animate = shown && !reduceMotion;
  const unlockedLeagues = awards?.unlockedLeagues ?? [];
  const showUnlockCard = stage === 'result' && !nextStage && unlockedLeagues.length > 0;
  const primaryLabel = nextStage === 'badge' ? 'Переглянути бейдж →'
    : nextStage === 'medal' ? 'Переглянути медаль →'
    : nextStage === 'rank' ? 'Переглянути звання →' : goToCollection ? 'До колекції →' : continueLabel;
  const requireContinue = !!onTryShowAd && !nextStage && !goToCollection;
  const primary = nextStage ? dismiss : goToCollection ? onOpenCollection : requestContinue;

  function dismiss() {
    if (nextStage) setStage(nextStage);
    else if (!requireContinue) onClose();
  }

  function requestContinue() {
    if (continuation.current !== 'ready') return;
    if (onTryShowAd?.()) {
      continuation.current = 'ad';
      setAdClosesAt(Date.now() + mockInterstitialDuration);
      return;
    }
    continuation.current = 'done';
    onContinue();
  }

  function closeAd() {
    if (continuation.current !== 'ad' || adClosesAt === undefined || Date.now() < adClosesAt) return;
    continuation.current = 'done';
    onContinue();
  }

  return <Modal transparent animationType={reduceMotion ? 'none' : 'fade'} onShow={() => setShown(true)}
    statusBarTranslucent={showAd} navigationBarTranslucent={showAd}
    onRequestClose={showAd ? closeAd : dismiss}>
    {showAd ? <MockInterstitial closesAt={adClosesAt} onClose={closeAd} /> : <View style={styles.backdrop}>
      <View accessibilityViewIsModal onAccessibilityEscape={requireContinue ? undefined : dismiss} style={[styles.sheet, { maxHeight: height - 32 }]}>
        <ScrollView key={stage} style={styles.body} contentContainerStyle={[styles.content, stage === 'result' && styles.resultContent]} bounces={false}>
          {badge ? <View style={styles.awardHeading}>
            <View style={styles.celebrationArt}>
              <CelebrationConfetti width={width} stage={stage} animate={!reduceMotion} shown={shown} />
              <RewardArtwork animate={animate} shine><BadgeArtwork collectionId={badge.collectionId} size={112} /></RewardArtwork>
            </View>
            <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.title}>Бейдж здобуто!</Text>
            <Text style={styles.awardName}>{badge.title}</Text>
            <Text style={[styles.medalDescription, { color: badgeTiers[badge.leagueId].dark }]}>{badgeTiers[badge.leagueId].label}</Text>
          </View> : medal ? <View style={styles.awardHeading}>
            <View style={styles.celebrationArt}>
              <CelebrationConfetti width={width} stage={stage} animate={!reduceMotion} shown={shown} />
              <RewardArtwork animate={animate}><MedalIcon leagueId={medal.leagueId} size={116} /></RewardArtwork>
            </View>
            <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.title}>Медаль здобуто!</Text>
            <Text style={styles.awardName}>{medal.title}</Text>
            <Text style={styles.medalDescription}>Усі кросворди ліги розв’язано.</Text>
          </View> : rank ? <View style={styles.awardHeading}>
            <WorkshopRankArtwork rank={rank} reduceMotion={reduceMotion} shown={shown} />
            <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.title}>{workshopRankRewardTitle}</Text>
            <WorkshopRankCaption rank={rank} />
          </View> : <View style={styles.resultHeading}>
            <View style={[styles.celebrationArt, styles.completionArt]}>
              <CelebrationConfetti width={width} stage={stage} animate={!reduceMotion} shown={shown} />
              <CrosswordCompleteMark animate={!reduceMotion} shown={shown} />
            </View>
            <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={styles.title}>Розгадано!</Text>
            {awards?.points !== undefined && <Text style={styles.points}>+{awards.points} до майстерності</Text>}
            {awards?.chips !== undefined && <View style={styles.chipReward}>
              <ChipIcon />
              <Text style={styles.chipRewardText}>+{formatChips(awards.chips)} до балансу</Text>
            </View>}
            <FragmentReward fragments={awards?.fragments} />
          </View>}
          {showUnlockCard && unlockedLeagues.map(league => {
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
        </ScrollView>
        <View style={[styles.actions, stage === 'result' && styles.resultActions]}>
          <Pressable accessibilityRole="button" onPress={primary}
            style={({ pressed }) => [common.button, showUnlockCard && styles.secondaryButton, pressed && common.pressed]}>
            <Text style={[common.buttonText, showUnlockCard && styles.secondaryText]}>{primaryLabel}</Text>
          </Pressable>
          {!nextStage && stage !== 'result' && unlockedLeagues.map(league => <Pressable key={league.id} accessibilityRole="button"
            accessibilityLabel={'Перейти до ліги ' + league.name} onPress={() => onOpenLeague(league.id)}
            style={({ pressed }) => [styles.close, pressed && common.pressed]}>
            <Text style={styles.closeText}>Відкрито нову лігу · {league.title} →</Text>
          </Pressable>)}
          {!nextStage && (requireContinue ? <View aria-hidden style={styles.close} />
            : <Pressable accessibilityRole="button" onPress={onClose}
              style={({ pressed }) => [styles.close, pressed && common.pressed]}>
              <Text style={styles.closeText}>До сітки</Text>
            </Pressable>)}
        </View>
      </View>
    </View>}
  </Modal>;
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: '#261C377D' },
  sheet: { width: '100%', maxWidth: 388, borderRadius: 23, backgroundColor: colors.background, overflow: 'hidden' },
  body: { flexGrow: 0, flexShrink: 1 },
  content: { padding: 16, paddingBottom: 10, gap: 12 },
  resultContent: { paddingTop: 20, paddingBottom: 14 },
  resultHeading: { alignItems: 'center', gap: 12 },
  completionArt: { minHeight: 62, justifyContent: 'center' },
  completionTile: { width: 60, height: 58, borderRadius: 17, alignItems: 'center', justifyContent: 'center', paddingRight: 4, paddingBottom: 4, backgroundColor: '#DDF2E5', borderWidth: 1, borderColor: '#C2DFCC' },
  completionGrid: { padding: 4, gap: 2, borderRadius: 5, backgroundColor: '#235440', transform: [{ rotate: '-8deg' }] },
  completionRow: { flexDirection: 'row', gap: 2 },
  completionCell: { width: 8, height: 8, borderRadius: 1.5, backgroundColor: '#43765E' },
  completionLetter: { backgroundColor: '#FDF7E8' },
  completionWord: { backgroundColor: '#B6E7C5' },
  completionCheck: { position: 'absolute', right: 2, bottom: 2, width: 25, height: 25, borderRadius: 13, borderWidth: 2, borderColor: colors.background, backgroundColor: '#215E46', alignItems: 'center', justifyContent: 'center' },
  completionTick: { color: colors.white, fontSize: 14, lineHeight: 16, fontWeight: '900', includeFontPadding: false },
  title: { color: colors.ink, fontSize: 30, fontWeight: '900', letterSpacing: -0.9, textAlign: 'center' },
  awardHeading: { alignItems: 'center', gap: 10, paddingVertical: 8 },
  celebrationArt: { alignSelf: 'stretch', alignItems: 'center' },
  rewardArt: { width: 124, height: 124, alignItems: 'center', justifyContent: 'center' },
  glintTrack: { position: 'absolute', top: 15, left: 22, width: 80, height: 73, borderRadius: 28, overflow: 'hidden' },
  glint: { position: 'absolute', top: -14, width: 14, height: 108, backgroundColor: '#FFF4BA', borderRadius: 8 },
  rankCaption: { alignItems: 'center', gap: 6 },
  awardName: { color: colors.ink, fontSize: 21, fontWeight: '900', textAlign: 'center' },
  medalDescription: { color: colors.muted, fontSize: 14, fontWeight: '600', textAlign: 'center' },
  points: { color: tones.mint.dark, backgroundColor: tones.mint.paper, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 9, fontSize: 13, fontWeight: '800' },
  chipReward: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 9, backgroundColor: tones.yellow.paper,
  },
  chipRewardText: { color: tones.yellow.dark, fontSize: 13, fontWeight: '800', flexShrink: 1 },
  unlockCard: { gap: 10, padding: 11, borderRadius: 16, borderWidth: 1 },
  unlockHeader: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  unlockIcon: { width: 39, height: 39, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  unlockCopy: { flex: 1, gap: 2 },
  unlockCaption: { fontSize: 12, fontWeight: '800' },
  unlockTitle: { color: colors.ink, fontSize: 18, fontWeight: '900' },
  actions: { paddingHorizontal: 16, paddingBottom: 9, gap: 2 },
  resultActions: { paddingBottom: 14 },
  secondaryButton: { backgroundColor: colors.white, borderColor: colors.border, borderWidth: 1 },
  secondaryText: { color: colors.primaryDark },
  close: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  closeText: { color: colors.primaryDark, fontSize: 14, fontWeight: '800', textAlign: 'center' },
  particle: { position: 'absolute', top: '50%', left: '50%', width: 22, height: 22, marginLeft: -11, marginTop: -11, alignItems: 'center', justifyContent: 'center' },
  confettiTile: { borderRadius: 2 },
  sparkle: { color: '#BF8515', fontSize: 18, lineHeight: 22, fontWeight: '700', includeFontPadding: false },
  smallSparkle: { fontSize: 13 },
});
