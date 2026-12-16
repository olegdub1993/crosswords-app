import type { PropsWithChildren } from 'react';
import { Image, type ImageSourcePropType, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { collections, leagues, type CollectionId, type EarnedBadge, type EarnedMedal, type LeagueId } from './puzzles';

export const colors = {
  background: '#FAF7F1', outer: '#EDE5FA', ink: '#261C37', muted: '#665A73',
  purple: '#5A31C9', darkPurple: '#301E55', yellow: '#FFDA69', lavender: '#E5D9FF',
  white: '#FFFDFC', border: '#E7DCF0', pink: '#F9A5CB',
};

export const tones = {
  mint: { paper: '#C8F1D9', dark: '#214A37', art: '#57B88A', detail: '#E9FFF2' },
  peach: { paper: '#FFD9CE', dark: '#6A2D25', art: '#F38671', detail: '#FFF2E9' },
  sky: { paper: '#CDEAFF', dark: '#1E4466', art: '#63A5EB', detail: '#EAF8FF' },
  yellow: { paper: '#FFE9A7', dark: '#5D3E13', art: '#EAB74B', detail: '#FFF8DD' },
  lilac: { paper: '#EDDBFF', dark: '#553280', art: '#AE82E9', detail: '#F9EEFF' },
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

const awardIcons: Partial<Record<CollectionId, ImageSourcePropType>> = {
  nature: require('../../assets/badges/nature.png'),
  food: require('../../assets/badges/food.png'),
  travel: require('../../assets/badges/travel.png'),
  home: require('../../assets/badges/home.png'),
  weather: require('../../assets/badges/weather.png'),
  science: require('../../assets/badges/science.png'),
  sport: require('../../assets/badges/sport.png'),
  history: require('../../assets/badges/history.png'),
  music: require('../../assets/badges/music.png'),
  cinema: require('../../assets/badges/cinema.png'),
};

export function ThemeBadgeIcon({ collectionId, leagueId, size = 24 }: {
  collectionId: CollectionId; leagueId?: LeagueId; size?: number;
}) {
  const tier = leagueId ? badgeTiers[leagueId] : undefined;
  const icon = awardIcons[collectionId];
  const glyph = icon ? undefined : collections.find(collection => collection.id === collectionId)?.glyph;
  return <View aria-hidden style={[styles.badgeIcon, {
    width: size + 6, height: size + 6, borderRadius: size / 3,
    backgroundColor: tier?.paper ?? colors.background, borderColor: tier?.border ?? colors.border,
  }]}>
    {icon ? <Image source={icon} style={{ width: size, height: size }} />
      : <Text style={{ color: tier?.dark ?? colors.ink, fontSize: Math.round(size * 0.7), fontWeight: '900' }}>{glyph}</Text>}
  </View>;
}

export function AwardBadge({ badge, large = false }: { badge: EarnedBadge; large?: boolean }) {
  const tier = badgeTiers[badge.leagueId];
  return <View style={[styles.award, styles.themeBadge, { borderColor: tier.border }, large && styles.largeAward]}>
    <ThemeBadgeIcon collectionId={badge.collectionId} leagueId={badge.leagueId} size={large ? 36 : 20} />
    <View style={styles.themeBadgeCopy}>
      <Text style={[styles.awardText, styles.themeBadgeText, large && styles.largeAwardText]}>{badge.title}</Text>
      <Text style={[styles.themeBadgeTier, { color: tier.dark }]}>{tier.label}</Text>
    </View>
  </View>;
}

const medalIcons: Record<LeagueId, ImageSourcePropType> = {
  bronze: require('../../assets/medals/bronze.png'),
  silver: require('../../assets/medals/silver.png'),
  gold: require('../../assets/medals/gold.png'),
  master: require('../../assets/medals/gold.png'),
  virtuoso: require('../../assets/medals/gold.png'),
};

export function MedalIcon({ leagueId, size = 36, muted = false }: {
  leagueId: LeagueId; size?: number; muted?: boolean;
}) {
  return <Image aria-hidden source={medalIcons[leagueId]} resizeMode="contain"
    style={[{ width: size, height: size }, muted && styles.dim]} />;
}

export function AwardMedal({ medal }: { medal: EarnedMedal }) {
  return <View style={[styles.award, styles.largeAward]}>
    <MedalIcon leagueId={medal.leagueId} />
    <Text style={[styles.awardText, styles.largeAwardText]}>{medal.title}</Text>
  </View>;
}

export function IconButton({ label, icon, onPress, style, disabled = false }: {
  label: string;
  icon: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [styles.iconButton, style, (pressed || disabled) && styles.dim]}>
    <Text style={styles.icon}>{icon}</Text>
  </Pressable>;
}

export const common = StyleSheet.create({
  button: { minHeight: 46, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.purple, flexDirection: 'row', gap: 10 },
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
  themeBadgeCopy: { flexShrink: 1, minWidth: 0 },
  themeBadgeText: { color: colors.ink },
  themeBadgeTier: { fontSize: 11, fontWeight: '800' },
  awardText: { flexShrink: 1, color: '#573715', fontSize: 11, fontWeight: '800', lineHeight: 15 },
  largeAward: { gap: 8, paddingHorizontal: 11, paddingVertical: 7, borderRadius: 13 },
  largeAwardText: { fontSize: 14, lineHeight: 19 },
  iconButton: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white, borderColor: colors.border, borderWidth: 1 },
  icon: { color: colors.ink, fontSize: 25, fontWeight: '700', lineHeight: 31 },
  dim: { opacity: 0.45 },
});
