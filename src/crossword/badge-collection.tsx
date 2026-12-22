import { useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { AlbumPopup } from '@/anagrams/album-ui';

import { BadgeArtwork, badgeTiers, colors, common, tones } from './design';
import { CardProgressBar } from './league-ui';
import { collections, findBadgeCollection, getBadgeProgress, leagues, type CollectionId, type League, type SavedProgress } from './puzzles';

export function ThemeBadgeCollection({ progress, legacyBadges }: {
  progress: SavedProgress;
  legacyBadges: readonly CollectionId[];
}) {
  const { width } = useWindowDimensions();
  const compact = width < 400;
  const [selectedId, setSelectedId] = useState<CollectionId>();
  const badges = collections.map(collection => {
    const tiers = leagues.map(league => {
      const tierCollection = findBadgeCollection(league, collection.id);
      const status = tierCollection && getBadgeProgress(tierCollection, progress);
      const available = tierCollection && (league.collections.includes(tierCollection) || status?.earned);
      return { league, status: available ? status : undefined };
    });
    const highest = tiers.reduce<League | undefined>((best, tier) => tier.status?.earned ? tier.league : best, undefined);
    return { collection, tiers, highest, legacy: legacyBadges.includes(collection.id) };
  });
  const selected = badges.find(badge => badge.collection.id === selectedId);

  function closeDetails() {
    setSelectedId(undefined);
  }

  return <View style={styles.section}>
    <Text accessibilityRole="header" style={styles.heading}>Бейджі за теми</Text>
    <Text style={styles.instructions}>Розв’яжи всі кросворди теми в лізі, щоб здобути її бейдж.</Text>
    <View style={styles.grid}>
      {badges.map(({ collection, tiers, highest, legacy }) => {
        const earned = !!highest || legacy;
        const tone = tones[collection.color];
        const status = highest?.tier ?? (legacy ? 'Здобуто раніше' : 'Ще не здобуто');
        const count = tiers.filter(tier => tier.status?.earned).length;
        return <Pressable key={collection.id} accessibilityRole="button"
          accessibilityLabel={`${collection.badge.title}. ${status}. ${count} із ${tiers.length} рівнів.`}
          accessibilityHint="Переглянути прогрес за лігами" onPress={() => setSelectedId(collection.id)}
          style={({ pressed }) => [styles.card, compact && styles.compactCard, earned && { backgroundColor: tone.detail, borderColor: tone.paper },
            pressed && common.pressed]}>
          <BadgeArtwork collectionId={collection.id} size={compact ? 56 : 64} muted={!earned} />
          <View style={compact && styles.compactTitleSlot}>
            <Text style={[styles.title, compact && styles.compactTitle]}>{collection.badge.title}</Text>
          </View>
          <Text style={[styles.status, earned && { color: tone.dark }]}>{status}</Text>
          <View aria-hidden style={styles.levels}>
            {tiers.map(({ league, status }) => <View key={league.id}
              style={[styles.segment, status?.earned && { backgroundColor: badgeTiers[league.id].dark }]} />)}
          </View>
        </Pressable>;
      })}
    </View>
    {selected && <AlbumPopup title={selected.collection.badge.title}
      artwork={<BadgeArtwork collectionId={selected.collection.id} size={112} />}
      primary={{ label: 'Закрити', onPress: closeDetails }} onClose={closeDetails}>
      <Text style={styles.topic}>{selected.collection.title}</Text>
      {selected.legacy && !selected.highest && <Text style={styles.topic}>Здобуто раніше</Text>}
      <View style={styles.tiers}>
        {selected.tiers.map(({ league, status }) => {
          const tone = tones[league.tone];
          return <View key={league.id} style={[styles.tier, status && { backgroundColor: tone.detail }]}>
            <View style={styles.tierHeader}>
              <Text style={[styles.tierName, status && { color: tone.dark }]}>{league.title}</Text>
              <Text style={[styles.tierStatus, status && { color: tone.dark }]}>
                {status ? (status.earned ? '✓ Здобуто' : `${status.completed} із ${status.total}`) : 'Тема недоступна'}
              </Text>
            </View>
            {status && !status.earned && <CardProgressBar completed={status.completed} total={status.total} tone={tone} />}
          </View>;
        })}
      </View>
    </AlbumPopup>}
  </View>;
}

const styles = StyleSheet.create({
  section: { gap: 9 },
  heading: { color: colors.ink, fontSize: 21, fontWeight: '900', letterSpacing: -0.35 },
  instructions: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 9 },
  card: { width: '49%', minHeight: 132, alignItems: 'center', gap: 5, borderRadius: 13, borderWidth: 1,
    borderColor: colors.border, backgroundColor: colors.white, padding: 10 },
  compactCard: { minHeight: 140, gap: 4, paddingHorizontal: 6, paddingVertical: 8 },
  compactTitleSlot: { alignSelf: 'stretch', justifyContent: 'center', minHeight: 32 },
  compactTitle: { fontSize: 13, lineHeight: 16 },
  title: { color: colors.ink, fontSize: 14, fontWeight: '900', textAlign: 'center' },
  status: { color: colors.muted, fontSize: 12, fontWeight: '700', textAlign: 'center' },
  levels: { flexDirection: 'row', gap: 4, marginTop: 'auto', paddingTop: 3 },
  segment: { width: 15, height: 5, borderRadius: 3, backgroundColor: '#E6DDED' },
  topic: { color: colors.muted, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  tiers: { alignSelf: 'stretch', gap: 6 },
  tier: { gap: 5, paddingHorizontal: 9, paddingVertical: 7, borderRadius: 9, backgroundColor: colors.outer },
  tierHeader: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', columnGap: 7, rowGap: 2 },
  tierName: { color: colors.ink, fontSize: 13, fontWeight: '900', flexShrink: 1 },
  tierStatus: { color: colors.muted, fontSize: 12, fontWeight: '700' },
});
