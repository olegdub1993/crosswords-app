import { router, type Href } from 'expo-router';
import type { ReactNode } from 'react';
import { Image, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { albumProgress, allStampCollections } from '@/anagrams/album';
import { AchievementPage } from '@/crossword/achievement-page';
import { BadgeArtwork, colors, common, MedalIcon } from '@/crossword/design';
import { useProgress } from '@/crossword/progress';
import { getBadgeProgress, leagues } from '@/crossword/puzzles';
import { getWorkshopStanding, workshopRanks, workshopTitle } from '@/crossword/word-workshop';
import { RankIcon } from '@/crossword/word-workshop-card';
import { getExhibitionProgress } from '@/vowels/gallery';
import { vowelExhibitions } from '@/vowels/gallery-catalog';

const themes = leagues.flatMap(league => league.collections);
const exhibitCount = vowelExhibitions.reduce((sum, exhibition) => sum + exhibition.exhibits.length, 0);
const categories = {
  medals: { title: 'Медалі', unit: 'медалей', paper: '#FFDFAD', ink: '#67411C', href: '/achievements/medals' },
  badges: { title: 'Бейджі', unit: 'бейджів', paper: '#C9EAD5', ink: '#194C3A', href: '/achievements/badges' },
  stamps: { title: 'Марки', unit: 'марок', paper: '#F9D5C8', ink: '#703631', href: '/achievements/stamps' },
  exhibits: { title: 'Експонати', unit: 'експонатів', paper: '#CFE6F7', ink: '#1D4766', href: '/achievements/exhibits' },
} as const satisfies Record<string, { title: string; unit: string; paper: string; ink: string; href: Href }>;

type Category = keyof typeof categories;

export default function AchievementsScreen() {
  return <AchievementPage overview title="Досягнення">
    <Showcase />
  </AchievementPage>;
}

function Showcase() {
  const { progress, leagueProgress, anagramWords, anagramLoadFailed } = useProgress();
  const { width } = useWindowDimensions();
  const compact = width < 350;
  const { current, earned } = getWorkshopStanding(progress, anagramWords);
  const rankCount = `${earned} із ${workshopRanks.length} звань`;
  const rankLabel = current?.title ?? 'Ще без звання';
  const medals = leagueProgress.filter(item => item.medal).length;
  const badges = themes.filter(theme => getBadgeProgress(theme, progress).earned).length;
  const stamps = albumProgress(anagramWords, allStampCollections).earned;
  const exhibits = vowelExhibitions.reduce((sum, exhibition) => sum + getExhibitionProgress(exhibition, progress).earned, 0);

  return <>
    <Pressable accessibilityRole="button" accessibilityLabel={`${workshopTitle}. ${rankLabel}. ${rankCount}`}
      onPress={() => router.push('/achievements/ranks')}
      style={({ pressed }) => [styles.hero, compact && styles.compactHero, pressed && common.pressed]}>
      <View aria-hidden style={styles.ring} />
      <View aria-hidden style={[styles.ring, styles.innerRing]} />
      <View aria-hidden style={styles.rankArt}>
        <RankIcon rank={current ?? workshopRanks[0]} muted={!current} size={compact ? 60 : 76} />
        <Text allowFontScaling={false} style={styles.star}>✦</Text>
      </View>
      <View style={styles.rankCopy}>
        <Text style={styles.kicker}>{workshopTitle}</Text>
        <Text style={[styles.rankTitle, (!current || compact) && styles.shortTitle]}>{rankLabel}</Text>
        <Text style={styles.rankCount}>{rankCount}</Text>
        <Meter earned={earned} total={workshopRanks.length} color={colors.yellow} />
      </View>
      <Text aria-hidden style={styles.heroArrow}>›</Text>
    </Pressable>
    {anagramLoadFailed && <Text accessibilityRole="alert" style={styles.error}>Частину прогресу анаграм не вдалося відновити.</Text>}
    <View style={styles.group}>
      <Text accessibilityRole="header" style={styles.heading}>Мої колекції</Text>
      <View style={styles.row}>
        <CollectionTile category="medals" earned={medals} total={leagues.length} />
        <CollectionTile category="badges" earned={badges} total={themes.length} />
      </View>
      <View style={styles.row}>
        <CollectionTile category="stamps" earned={stamps} total={allStampCollections.length} />
        <CollectionTile category="exhibits" earned={exhibits} total={exhibitCount} />
      </View>
    </View>
  </>;
}

function Meter({ earned, total, color }: { earned: number; total: number; color: string }) {
  return <View aria-hidden style={[styles.track, color === colors.yellow && styles.heroTrack]}>
    <View style={[styles.fill, { backgroundColor: color, width: total ? `${earned / total * 100}%` : 0 }]} />
  </View>;
}

function CollectionTile({ category, earned, total }: { category: Category; earned: number; total: number }) {
  const { title, paper, ink, unit, href } = categories[category];
  const { width } = useWindowDimensions();
  const count = `${earned} із ${total} ${unit}`;
  const size = width < 350 ? 57 : 68;
  return <Pressable accessibilityRole="button" accessibilityLabel={`${title}. ${count}`}
    onPress={() => router.push(href)}
    style={({ pressed }) => [styles.tile, { backgroundColor: paper }, width < 350 && styles.compactTile, pressed && common.pressed]}>
    <Text aria-hidden style={[styles.arrow, { color: ink }]}>›</Text>
    <View aria-hidden style={styles.art}>
      <View style={[styles.side, { transform: [{ translateX: -size * 0.46 }, { rotate: '-14deg' }, { scale: 0.82 }] }]}>
        <Illustration category={category} index={0} size={size} />
      </View>
      <View style={[styles.side, { transform: [{ translateX: size * 0.46 }, { rotate: '14deg' }, { scale: 0.82 }] }]}>
        <Illustration category={category} index={2} size={size} />
      </View>
      <Illustration category={category} index={1} size={size} />
    </View>
    <View style={styles.tileCopy}>
      <Text style={[styles.name, { color: ink }]}>{title}</Text>
      <Text style={[styles.count, { color: ink }]}>{count}</Text>
      <Meter earned={earned} total={total} color={ink} />
    </View>
  </Pressable>;
}

const medalArt = ['silver', 'bronze', 'gold'] as const;
const badgeArt = ['food', 'nature', 'travel'] as const;
const stampArt = [
  require('../../assets/anagram-stamps/attic-suitcase.png'),
  require('../../assets/anagram-stamps/tram.png'),
  require('../../assets/anagram-stamps/carpathians-lake.png'),
];
const exhibitArt = [
  require('../../assets/vowel-gallery/ocean-cover.jpg'),
  require('../../assets/vowel-gallery/airship.jpg'),
  require('../../assets/vowel-gallery/miniature-worlds.jpg'),
];

function Illustration({ category, index, size }: { category: Category; index: 0 | 1 | 2; size: number }): ReactNode {
  switch (category) {
    case 'medals': return <MedalIcon leagueId={medalArt[index]} size={size} />;
    case 'badges': return <BadgeArtwork collectionId={badgeArt[index]} size={size} />;
    case 'stamps': return <Image source={stampArt[index]} resizeMode="stretch" style={{ width: size * 0.86, height: size * 1.07 }} />;
    case 'exhibits': return <Image source={exhibitArt[index]} style={[styles.exhibit, { width: size * 0.93, height: size * 0.93 }]} />;
  }
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: 19, overflow: 'hidden', padding: 16, minHeight: 131, gap: 12, flexDirection: 'row',
    alignItems: 'center', backgroundColor: colors.primary,
  },
  compactHero: { padding: 12, gap: 9, minHeight: 120 },
  ring: {
    position: 'absolute', width: 206, height: 206, borderRadius: 103, left: -67, top: -39,
    borderWidth: 1, borderColor: '#FFFFFF1F', backgroundColor: '#FFFFFF08',
  },
  innerRing: { width: 168, height: 168, left: -48, top: -20, backgroundColor: '#FFFFFF0D' },
  rankArt: { transform: [{ rotate: '-7deg' }] },
  star: { position: 'absolute', color: '#FFE08C', fontSize: 18, top: -7, right: -4 },
  rankCopy: { flex: 1, gap: 5 },
  kicker: { color: '#CBEAD9', fontSize: 12, fontWeight: '800' },
  rankTitle: { color: '#FFF9E9', fontSize: 25, fontWeight: '900', letterSpacing: -0.7 },
  shortTitle: { fontSize: 20 },
  rankCount: { color: '#FFF9E9', fontWeight: '700', fontSize: 12 },
  heroArrow: { color: colors.white, fontSize: 24, fontWeight: '800' },
  group: { gap: 10 },
  heading: { color: colors.ink, fontWeight: '900', fontSize: 21, letterSpacing: -0.5 },
  row: { flexDirection: 'row', gap: 10 },
  tile: { flex: 1, minWidth: 0, borderRadius: 18, padding: 13, minHeight: 169, justifyContent: 'space-between', gap: 6 },
  compactTile: { padding: 10, minHeight: 157 },
  arrow: { position: 'absolute', top: 5, right: 11, fontSize: 19, fontWeight: '800' },
  art: { height: 79, alignItems: 'center', justifyContent: 'center' },
  side: { position: 'absolute', top: 9 },
  exhibit: { borderRadius: 13, borderWidth: 2, borderColor: '#FFE7AC' },
  tileCopy: { gap: 5 },
  name: { fontWeight: '900', fontSize: 17, letterSpacing: -0.4 },
  count: { fontWeight: '700', fontSize: 12 },
  track: { height: 5, borderRadius: 3, backgroundColor: '#FFFFFF99', overflow: 'hidden', marginTop: 3 },
  heroTrack: { backgroundColor: '#FFFFFF36' },
  fill: { height: '100%', borderRadius: 3 },
  error: { color: '#9A303E', fontSize: 13 },
});
