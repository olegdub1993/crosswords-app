import type { PropsWithChildren } from 'react';
import { Image, type ImageSourcePropType, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { CollectionId, EarnedBadge, EarnedMedal, LeagueId } from './puzzles';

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

export function Frame({ children }: PropsWithChildren) {
  return <View style={styles.outer}>
    <SafeAreaView style={styles.frame}>{children}</SafeAreaView>
  </View>;
}

export function Mark() {
  return <View accessible={false} style={styles.mark}>
    <View style={[styles.dot, { backgroundColor: '#FFF7EA' }]} />
    <View style={[styles.dot, { backgroundColor: colors.yellow }]} />
    <View style={[styles.dot, { backgroundColor: '#B59AFF' }]} />
    <View style={[styles.dot, { backgroundColor: '#A8F0C9' }]} />
  </View>;
}

const awardIcons: Record<CollectionId, ImageSourcePropType> = {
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

export function AwardBadge({ badge, large = false }: { badge: EarnedBadge; large?: boolean }) {
  return <View style={[styles.award, styles.themeBadge, large && styles.largeAward]}>
    <Image aria-hidden source={awardIcons[badge.collectionId]} style={[styles.awardIcon, large && styles.largeAwardIcon]} />
    <Text style={[styles.awardText, styles.themeBadgeText, large && styles.largeAwardText]}>{badge.title}</Text>
  </View>;
}

const medalIcons: Record<LeagueId, ImageSourcePropType> = {
  bronze: require('../../assets/medals/bronze.png'),
  silver: require('../../assets/medals/silver.png'),
  gold: require('../../assets/medals/gold.png'),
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
  mark: { width: 38, height: 38, padding: 9, backgroundColor: colors.purple, borderRadius: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 2 },
  dot: { width: 9, height: 9, borderRadius: 2 },
  award: { alignSelf: 'flex-start', maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 7, paddingVertical: 4, borderRadius: 10, backgroundColor: '#FFE7A3' },
  themeBadge: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  themeBadgeText: { color: colors.ink },
  awardIcon: { width: 24, height: 24 },
  awardText: { flexShrink: 1, color: '#573715', fontSize: 11, fontWeight: '800', lineHeight: 15 },
  largeAward: { gap: 8, paddingHorizontal: 11, paddingVertical: 7, borderRadius: 13 },
  largeAwardIcon: { width: 36, height: 36 },
  largeAwardText: { fontSize: 14, lineHeight: 19 },
  iconButton: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white, borderColor: colors.border, borderWidth: 1 },
  icon: { color: colors.ink, fontSize: 25, fontWeight: '700', lineHeight: 31 },
  dim: { opacity: 0.45 },
});
