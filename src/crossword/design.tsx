import { SymbolView } from 'expo-symbols';
import type { PropsWithChildren } from 'react';
import { Image, type ImageSourcePropType, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { formatChips } from './chip-economy';
import { leagues, type CollectionId, type EarnedBadge, type LeagueId } from './puzzles';

export const colors = {
  background: '#FAF7F1', outer: '#E4EEE7', ink: '#261C37', muted: '#665A73',
  primary: '#214E40', primaryDark: '#193E34', primaryMedium: '#3D6957',
  primarySoft: '#DCEEE3', primaryTint: '#CCE8D8', primaryEdge: '#A9C5B6',
  yellow: '#FFDA69', white: '#FFFDFC', border: '#D8E6DD', pink: '#F9A5CB',
};

export const tones = {
  mint: { paper: '#C8F1D9', dark: '#214A37', art: '#57B88A', detail: '#E9FFF2' },
  peach: { paper: '#FFD9CE', dark: '#6A2D25', art: '#F38671', detail: '#FFF2E9' },
  sky: { paper: '#CDEAFF', dark: '#1E4466', art: '#63A5EB', detail: '#EAF8FF' },
  yellow: { paper: '#FFE9A7', dark: '#5D3E13', art: '#EAB74B', detail: '#FFF8DD' },
  lilac: { paper: '#EDDBFF', dark: '#553280', art: '#AE82E9', detail: '#F9EEFF' },
  aqua: { paper: '#A7E6E8', dark: '#124A50', art: '#42AFB8', detail: '#E4FCFA' },
  lime: { paper: '#DCEA9D', dark: '#3D491B', art: '#A6BB4C', detail: '#F3F8D9' },
  blue: { paper: '#B6C8FA', dark: '#22386C', art: '#6A88D4', detail: '#E8EFFF' },
  orchid: { paper: '#E3B9EC', dark: '#60286E', art: '#BF72C8', detail: '#FAE9FE' },
  rose: { paper: '#FBC2D9', dark: '#702649', art: '#E47CA5', detail: '#FFF0F6' },
  apricot: { paper: '#F8BF8F', dark: '#713A21', art: '#DD8651', detail: '#FFF0DF' },
  sand: { paper: '#E8D6B8', dark: '#584326', art: '#BE9B67', detail: '#F9EFDE' },
  slate: { paper: '#D2DCE4', dark: '#334655', art: '#859DAE', detail: '#EFF4F7' },
  coral: { paper: '#F8AEA9', dark: '#702B35', art: '#DA6A70', detail: '#FFE9E6' },
  sage: { paper: '#B8CAA6', dark: '#384B29', art: '#84A268', detail: '#ECF3E2' },
  periwinkle: { paper: '#D1C6F4', dark: '#433368', art: '#9A83D6', detail: '#F1EBFD' },
};

const tierColors = {
  bronze: { paper: '#F8E6D7', dark: '#693B26', border: '#B9754B' },
  silver: { paper: '#E7EDF5', dark: '#34455D', border: '#879CB2' },
  gold: { paper: '#FCE9B5', dark: '#614100', border: '#B98A28' },
  master: { paper: tones.mint.paper, dark: tones.mint.dark, border: tones.mint.art },
  virtuoso: { paper: tones.lilac.paper, dark: tones.lilac.dark, border: tones.lilac.art },
};
export const badgeTiers = Object.fromEntries(leagues.map(league => [
  league.id, { label: league.tier, ...tierColors[league.id] },
])) as Record<LeagueId, { label: string; paper: string; dark: string; border: string }>;

export function Frame({ children }: PropsWithChildren) {
  return <View style={styles.outer}>
    <SafeAreaView style={styles.frame}>{children}</SafeAreaView>
  </View>;
}

const brandMark = require('../../assets/krosvordyk/splash.png');

export function Mark({ size = 38 }: { size?: number }) {
  return <Image aria-hidden source={brandMark} resizeMode="contain" style={{ width: size, height: size }} />;
}

const themeArtwork: Record<CollectionId, ImageSourcePropType> = {
  nature: require('../../assets/theme-illustrations/nature.jpg'),
  food: require('../../assets/theme-illustrations/food.jpg'),
  travel: require('../../assets/theme-illustrations/travel.jpg'),
  home: require('../../assets/theme-illustrations/home.jpg'),
  weather: require('../../assets/theme-illustrations/weather.jpg'),
  science: require('../../assets/theme-illustrations/science.jpg'),
  sport: require('../../assets/theme-illustrations/sport.jpg'),
  history: require('../../assets/theme-illustrations/history.jpg'),
  music: require('../../assets/theme-illustrations/music.jpg'),
  cinema: require('../../assets/theme-illustrations/cinema.jpg'),
  traditions: require('../../assets/theme-illustrations/traditions.jpg'),
  literature: require('../../assets/theme-illustrations/literature.jpg'),
  architecture: require('../../assets/theme-illustrations/architecture.jpg'),
  art: require('../../assets/theme-illustrations/art.jpg'),
  dialects: require('../../assets/theme-illustrations/dialects.jpg'),
  etymology: require('../../assets/theme-illustrations/etymology.jpg'),
};

export function ThemePictogram({ collectionId, size }: { collectionId: CollectionId; size: number }) {
  return <Image aria-hidden source={themeArtwork[collectionId]} resizeMode="contain"
    style={{ width: size, height: size, borderRadius: Math.round(size * 0.18) }} />;
}

const badgeArtwork: Record<CollectionId, ImageSourcePropType> = {
  nature: require('../../assets/theme-awards/nature.png'),
  food: require('../../assets/theme-awards/food.png'),
  travel: require('../../assets/theme-awards/travel.png'),
  home: require('../../assets/theme-awards/home.png'),
  weather: require('../../assets/theme-awards/weather.png'),
  science: require('../../assets/theme-awards/science.png'),
  sport: require('../../assets/theme-awards/sport.png'),
  history: require('../../assets/theme-awards/history.png'),
  music: require('../../assets/theme-awards/music.png'),
  cinema: require('../../assets/theme-awards/cinema.png'),
  traditions: require('../../assets/theme-awards/traditions.png'),
  literature: require('../../assets/theme-awards/literature.png'),
  architecture: require('../../assets/theme-awards/architecture.png'),
  art: require('../../assets/theme-awards/art.png'),
  dialects: require('../../assets/theme-awards/dialects.png'),
  etymology: require('../../assets/theme-awards/etymology.png'),
};

export function BadgeArtwork({ collectionId, size, muted = false }: {
  collectionId: CollectionId; size: number; muted?: boolean;
}) {
  return <Image aria-hidden source={badgeArtwork[collectionId]} resizeMode="contain"
    style={{ width: size, height: size, opacity: muted ? 0.46 : 1 }} />;
}

export function ThemeBadgeIcon({ collectionId, leagueId, size = 24 }: {
  collectionId: CollectionId; leagueId?: LeagueId; size?: number;
}) {
  const tier = leagueId ? badgeTiers[leagueId] : undefined;
  return <View aria-hidden style={[styles.badgeIcon, {
    width: size + 6, height: size + 6, borderRadius: size / 3,
    backgroundColor: tier?.paper ?? colors.background, borderColor: tier?.border ?? colors.border,
  }]}>
    <BadgeArtwork collectionId={collectionId} size={size} />
  </View>;
}

export function AwardBadge({ badge, large = false, tone }: {
  badge: EarnedBadge; large?: boolean; tone?: (typeof tones)[keyof typeof tones];
}) {
  const tier = badgeTiers[badge.leagueId];
  if (tone) return <View style={[styles.cardBadge, { backgroundColor: tone.detail }]}>
    <Text style={[styles.cardBadgeTitle, { color: tone.dark }]}>{badge.title}</Text>
    <View style={styles.cardBadgeMeta}>
      <BadgeArtwork collectionId={badge.collectionId} size={20} />
      <Text style={[styles.cardBadgeTier, { color: tone.dark }]}>{tier.label}</Text>
    </View>
  </View>;
  return <View style={[styles.award, styles.themeBadge, { borderColor: tier.border }, large && styles.largeAward]}>
    <ThemeBadgeIcon collectionId={badge.collectionId} leagueId={badge.leagueId} size={large ? 36 : 20} />
    <View style={styles.themeBadgeCopy}>
      <Text style={[styles.awardText, styles.themeBadgeText, large && styles.largeAwardText]}>{badge.title}</Text>
      <Text style={[styles.themeBadgeTier, { color: tier.dark }]}>{tier.label}</Text>
    </View>
  </View>;
}

const medalIcons: Record<LeagueId, ImageSourcePropType> = {
  bronze: require('../../assets/medals/workshop-student.png'),
  silver: require('../../assets/medals/workshop-apprentice.png'),
  gold: require('../../assets/medals/workshop-expert.png'),
  master: require('../../assets/medals/workshop-master.png'),
  virtuoso: require('../../assets/medals/workshop-virtuoso.png'),
};

export function MedalIcon({ leagueId, size = 36, muted = false }: {
  leagueId: LeagueId; size?: number; muted?: boolean;
}) {
  return <Image aria-hidden source={medalIcons[leagueId]} resizeMode="contain"
    style={[{ width: size, height: size }, muted && styles.dim]} />;
}

export function MedalPlate({ leagueId, size = 146 }: { leagueId: LeagueId; size?: number }) {
  const tier = badgeTiers[leagueId];
  return <View aria-hidden style={[styles.medalPlate, {
    width: size, height: size, borderRadius: size / 2,
    backgroundColor: tier.paper, borderColor: tier.border,
  }]}>
    <MedalIcon leagueId={leagueId} size={Math.round(size * 112 / 146)} />
  </View>;
}

export function IconButton({ label, icon, onPress, style, iconColor, disabled = false }: {
  label: string;
  icon: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  iconColor?: string;
  disabled?: boolean;
}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.iconButton, style, (pressed || disabled) && styles.dim]}>
    <Text style={[styles.icon, iconColor && { color: iconColor }]}>{icon}</Text>
  </Pressable>;
}

export function HintButton({ expanded, onPress, price }: { expanded: boolean; onPress: () => void; price?: number }) {
  const cost = price === undefined ? undefined : formatChips(price);
  return <Pressable accessibilityRole="button" accessibilityLabel={cost ? `Підказка за ${cost}` : 'Підказка'}
    aria-expanded={expanded} onPress={onPress}
    style={({ pressed }) => [styles.hintButton, cost && styles.pricedHintButton, pressed && common.pressed]}>
    <SymbolView aria-hidden name={{ ios: 'lightbulb', android: 'lightbulb', web: 'lightbulb' }}
      size={22} tintColor={colors.primaryDark} />
    {cost && <Text style={styles.hintPrice}>{cost}</Text>}
  </Pressable>;
}

export function WordProgress({ completed, total, filledColor = colors.primary, emptyColor = colors.primarySoft }: {
  completed: number;
  total: number;
  filledColor?: string;
  emptyColor?: string;
}) {
  return <View accessibilityRole="progressbar" accessibilityLabel="Розгадані слова"
    aria-valuemin={0} aria-valuenow={completed} aria-valuemax={total} style={styles.wordProgress}>
    {Array.from({ length: total }, (_, index) => <View key={index}
      style={[styles.wordProgressSegment, { backgroundColor: index < completed ? filledColor : emptyColor }]} />)}
  </View>;
}

export function SolvedBadge() {
  return <View style={styles.solvedBadge}>
    <View aria-hidden style={styles.solvedBadgeArt}>
      <View style={[styles.solvedConfetti, styles.solvedConfettiTop]} />
      <View style={[styles.solvedConfetti, styles.solvedConfettiBottom]} />
      <View style={styles.solvedBadgeSeal}>
        <Text allowFontScaling={false} style={styles.solvedBadgeCheck}>✓</Text>
      </View>
    </View>
    <Text style={styles.solvedBadgeText}>Розгадано!</Text>
  </View>;
}

export const common = StyleSheet.create({
  button: { minHeight: 46, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary, flexDirection: 'row', gap: 10 },
  buttonText: { color: colors.white, fontSize: 15, fontWeight: '800' },
  pressed: { opacity: 0.76 },
  strong: { color: colors.ink, fontWeight: '900' },
});

const styles = StyleSheet.create({
  outer: { flex: 1, backgroundColor: colors.outer, alignItems: 'center' },
  frame: { width: '100%', maxWidth: 520, flex: 1, backgroundColor: colors.background },
  award: { alignSelf: 'flex-start', maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 7, paddingVertical: 4, borderRadius: 10, backgroundColor: '#FFE7A3' },
  themeBadge: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  badgeIcon: { borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  cardBadge: { alignSelf: 'flex-start', maxWidth: '100%', gap: 3, paddingHorizontal: 6, paddingVertical: 5, borderRadius: 9 },
  cardBadgeTitle: { fontSize: 11, lineHeight: 14, fontWeight: '800' },
  cardBadgeMeta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 4, rowGap: 2 },
  cardBadgeTier: { fontSize: 10, lineHeight: 13, fontWeight: '800' },
  themeBadgeCopy: { flexShrink: 1, minWidth: 0 },
  themeBadgeText: { color: colors.ink },
  themeBadgeTier: { fontSize: 11, fontWeight: '800' },
  awardText: { flexShrink: 1, color: '#573715', fontSize: 11, fontWeight: '800', lineHeight: 15 },
  medalPlate: { borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  largeAward: { gap: 8, paddingHorizontal: 11, paddingVertical: 7, borderRadius: 13 },
  largeAwardText: { fontSize: 14, lineHeight: 19 },
  hintButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: '#FFE8A9' },
  pricedHintButton: { width: 'auto', flexDirection: 'row', gap: 5, paddingHorizontal: 9 },
  hintPrice: { color: colors.primaryDark, fontSize: 12, fontWeight: '800' },
  iconButton: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white, borderColor: colors.border, borderWidth: 1 },
  icon: { color: colors.ink, fontSize: 25, fontWeight: '700', lineHeight: 31 },
  wordProgress: { flexDirection: 'row', height: 5, gap: 4, marginBottom: 1 },
  wordProgressSegment: { flex: 1, borderRadius: 4 },
  solvedBadge: { alignSelf: 'center', maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 6 },
  solvedBadgeArt: { width: 64, height: 52, justifyContent: 'center', alignItems: 'center' },
  solvedBadgeSeal: {
    width: 48, height: 48, borderRadius: 24, borderWidth: 3, borderColor: tones.mint.detail,
    alignItems: 'center', justifyContent: 'center', backgroundColor: tones.mint.paper,
  },
  solvedBadgeCheck: { color: tones.mint.dark, fontSize: 26, fontWeight: '900', includeFontPadding: false },
  solvedConfetti: { position: 'absolute', backgroundColor: tones.yellow.art, borderRadius: 2 },
  solvedConfettiTop: { width: 6, height: 6, top: 4, right: 3, transform: [{ rotate: '30deg' }] },
  solvedConfettiBottom: { width: 5, height: 5, bottom: 8, left: 2, transform: [{ rotate: '-22deg' }] },
  solvedBadgeText: { flexShrink: 1, color: tones.mint.dark, fontSize: 19, fontWeight: '900' },
  dim: { opacity: 0.45 },
});
