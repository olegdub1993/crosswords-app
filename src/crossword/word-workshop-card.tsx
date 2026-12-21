import { useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native';

import { anagramModeTitle } from '@/anagrams/album';
import { AlbumPopup, StampMeter } from '@/anagrams/album-ui';

import { colors, common } from './design';
import { useProgress } from './progress';
import { vowelModeTitle } from './puzzles';
import { getWorkshopStanding, workshopRanks, workshopTitle, type WorkshopCounts, type WorkshopRank } from './word-workshop';

const rankIcons = {
  reader: require('../../assets/workshop-ranks/reader.png'),
  contributor: require('../../assets/workshop-ranks/contributor.png'),
  storyteller: require('../../assets/workshop-ranks/storyteller.png'),
  author: require('../../assets/workshop-ranks/author.png'),
  essayist: require('../../assets/workshop-ranks/essayist.png'),
  columnist: require('../../assets/workshop-ranks/columnist.png'),
  reviewer: require('../../assets/workshop-ranks/reviewer.png'),
  publicist: require('../../assets/workshop-ranks/publicist.png'),
  proofreader: require('../../assets/workshop-ranks/proofreader.png'),
  editor: require('../../assets/workshop-ranks/editor.png'),
  compiler: require('../../assets/workshop-ranks/compiler.png'),
  publisher: require('../../assets/workshop-ranks/publisher.png'),
  chronicler: require('../../assets/workshop-ranks/chronicler.png'),
  'dictionary-maker': require('../../assets/workshop-ranks/dictionary-maker.png'),
  lexicographer: require('../../assets/workshop-ranks/lexicographer.png'),
} satisfies Record<WorkshopRank['id'], ImageSourcePropType>;

const modes = [
  { key: 'crosswords', title: 'Класичні кросворди' },
  { key: 'anagrams', title: anagramModeTitle },
  { key: 'vowels', title: vowelModeTitle },
] as const;

const noRank = 'Звання ще не здобуто';
const allRanksEarned = `Усі ${workshopRanks.length} звань здобуто`;

export function RankIcon({ rank, size, muted = false }: { rank: WorkshopRank; size: number; muted?: boolean }) {
  return <Image aria-hidden source={rankIcons[rank.id]} resizeMode="contain"
    style={[{ width: size, height: size }, muted && styles.unearnedArtwork]} />;
}

function RankProgress({ counts, rank }: { counts: WorkshopCounts; rank: WorkshopRank }) {
  return <View style={styles.metrics}>
    {modes.map(({ key, title }) => {
      const target = rank.requirements[key];
      const completed = Math.min(counts[key], target);
      return <View key={key} style={styles.metric}>
        <View style={styles.metricHeader}>
          <Text style={styles.metricLabel}>{title}</Text>
          <Text style={styles.metricValue}>{completed} із {target}</Text>
        </View>
        <StampMeter completed={completed} total={target} />
      </View>;
    })}
  </View>;
}

function rankStatus(index: number, earned: number) {
  if (index === earned - 1) return 'Поточне звання';
  return index < earned ? 'Здобуто' : 'Ще не здобуто';
}

export function WordWorkshopCard() {
  const { progress, anagramWords, anagramLoadFailed } = useProgress();
  const [expanded, setExpanded] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const { counts, earned, current, next } = getWorkshopStanding(progress, anagramWords);
  const details = selectedIndex === null ? undefined : {
    rank: workshopRanks[selectedIndex],
    earned: selectedIndex < earned,
    status: rankStatus(selectedIndex, earned),
  };
  const closeDetails = () => setSelectedIndex(null);

  return <View style={styles.card}>
    <View style={styles.header}>
      <View style={styles.headerCopy}>
        <Text accessibilityRole="header" style={styles.heading}>{workshopTitle}</Text>
        <Text style={styles.rank}>{current?.title ?? noRank}</Text>
      </View>
      {current && <RankIcon rank={current} size={62} />}
    </View>
    <View style={styles.body}>
      {next ? <>
        <View style={styles.next}>
          <RankIcon rank={next} size={36} />
          <Text accessibilityRole="header" style={styles.nextTitle}>До звання «{next.title}»</Text>
        </View>
        <RankProgress counts={counts} rank={next} />
      </> : <Text style={styles.complete}>{allRanksEarned}</Text>}
      {anagramLoadFailed && <Text accessibilityRole="alert" style={styles.warning}>
        Частину прогресу анаграм не вдалося відновити.
      </Text>}
      <Pressable accessibilityRole="button" aria-expanded={expanded} accessibilityLabel="Усі звання"
        onPress={() => setExpanded(open => !open)}
        style={({ pressed }) => [styles.toggle, pressed && common.pressed]}>
        <Text style={styles.toggleLabel}>Усі звання</Text>
        <Text style={styles.toggleCount}>{earned} із {workshopRanks.length}</Text>
        <Text aria-hidden style={styles.chevron}>{expanded ? '⌃' : '⌄'}</Text>
      </Pressable>
      {expanded && <View style={styles.rankGrid}>
        {workshopRanks.map((rank, index) => {
          const isEarned = index < earned;
          const status = rankStatus(index, earned);
          return <Pressable key={rank.id} accessibilityRole="button"
            accessibilityLabel={`${rank.title}. ${status}`} accessibilityHint="Переглянути прогрес і вимоги"
            onPress={() => setSelectedIndex(index)}
            style={({ pressed }) => [
              styles.rankCard,
              isEarned ? styles.earnedCard : styles.unearnedCard,
              rank.id === current?.id && styles.currentCard,
              pressed && common.pressed,
            ]}>
            <RankIcon rank={rank} size={52} muted={!isEarned} />
            <Text style={[styles.cardTitle, !isEarned && styles.unearnedTitle]}>{rank.title}</Text>
            <Text style={[styles.rankStatus, isEarned && styles.earnedStatus]}>
              {isEarned ? 'Здобуто' : status}
            </Text>
          </Pressable>;
        })}
      </View>}
    </View>
    {details && <AlbumPopup
      title={details.rank.title}
      artwork={<View style={styles.detailArtwork}>
        <RankIcon rank={details.rank} size={132} muted={!details.earned} />
      </View>}
      primary={{ label: 'Закрити', onPress: closeDetails }}
      onClose={closeDetails}>
      <Text style={[styles.detailStatus, details.earned && { color: colors.primary }]}>{details.status}</Text>
      {!details.earned && <Text style={styles.detailRequirement}>
        Щоб здобути звання, виконай вимоги в кожному режимі.
      </Text>}
      <RankProgress counts={counts} rank={details.rank} />
    </AlbumPopup>}
  </View>;
}

const styles = StyleSheet.create({
  card: { borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white, overflow: 'hidden' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, backgroundColor: colors.primaryDark },
  headerCopy: { flex: 1, minWidth: 0, gap: 4 },
  heading: { color: '#DBEDE0', fontSize: 13, fontWeight: '800' },
  rank: { color: '#FFF6DF', fontSize: 24, lineHeight: 29, fontWeight: '900', letterSpacing: -0.5 },
  body: { gap: 10, padding: 14 },
  next: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  nextTitle: { flex: 1, color: colors.ink, fontSize: 16, fontWeight: '900' },
  metrics: { alignSelf: 'stretch', gap: 10 },
  metric: { gap: 5 },
  metricHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 },
  metricLabel: { flexShrink: 1, color: colors.ink, fontSize: 13, fontWeight: '700' },
  metricValue: { color: colors.primaryDark, fontSize: 13, fontWeight: '800', fontVariant: ['tabular-nums'] },
  complete: { color: colors.primaryDark, fontSize: 15, fontWeight: '800' },
  toggle: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 9,
    borderRadius: 9, backgroundColor: colors.primarySoft },
  toggleLabel: { flex: 1, color: colors.primaryDark, fontSize: 14, fontWeight: '800' },
  toggleCount: { color: colors.primaryDark, fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] },
  chevron: { color: colors.primaryDark, fontSize: 18, fontWeight: '700' },
  rankGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 8 },
  rankCard: { width: '49%', minHeight: 108, alignItems: 'center', justifyContent: 'center', gap: 4,
    paddingHorizontal: 6, paddingVertical: 8, borderRadius: 12, borderWidth: 1,
    borderColor: colors.border, backgroundColor: colors.background },
  earnedCard: { borderColor: '#C7E1D1', backgroundColor: '#F2F8F1' },
  unearnedCard: { backgroundColor: '#F5F2EC' },
  currentCard: { borderColor: colors.primaryEdge, backgroundColor: colors.primarySoft },
  cardTitle: { color: colors.ink, fontSize: 14, fontWeight: '800', textAlign: 'center' },
  unearnedTitle: { color: colors.muted },
  rankStatus: { color: colors.muted, fontSize: 11, fontWeight: '800', textAlign: 'center' },
  earnedStatus: { color: colors.primary },
  detailArtwork: { alignSelf: 'center' },
  unearnedArtwork: { opacity: 0.62 },
  detailStatus: { color: colors.muted, fontSize: 14, fontWeight: '800', textAlign: 'center' },
  detailRequirement: { color: colors.ink, fontSize: 13, lineHeight: 18, textAlign: 'center' },
  warning: { color: '#9A303E', fontSize: 13 },
});
