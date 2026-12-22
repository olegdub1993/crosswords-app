import { StyleSheet, Text, View } from 'react-native';

import { AchievementPage } from '@/crossword/achievement-page';
import { ThemeBadgeCollection } from '@/crossword/badge-collection';
import { colors, tones } from '@/crossword/design';
import { useProgress } from '@/crossword/progress';
import { vowelCollections } from '@/crossword/puzzle-collections';
import { getVowelCollectionProgress, vowelModeTitle } from '@/crossword/puzzles';

export default function BadgesScreen() {
  const { progress, legacyBadges } = useProgress();
  const puzzleBadges = vowelCollections.filter(collection => getVowelCollectionProgress(collection, progress).earned);
  return <AchievementPage title="Бейджі за теми">
    <ThemeBadgeCollection progress={progress} legacyBadges={legacyBadges} />
    {puzzleBadges.length > 0 && <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.sectionTitle}>Бейджі за головоломки</Text>
      {puzzleBadges.map(({ id, title }) => <View key={id} style={styles.row}>
        <View aria-hidden style={[styles.puzzleBadgeIcon, { backgroundColor: tones.mint.paper, borderColor: tones.mint.art }]}>
          <Text style={[styles.puzzleBadgeGlyph, { color: tones.mint.dark }]}>І</Text>
        </View>
        <View style={styles.copy}>
          <Text accessibilityRole="header" style={styles.title}>{vowelModeTitle}</Text>
          <Text style={styles.status}>{title} · Здобуто</Text>
        </View>
      </View>)}
    </View>}
  </AchievementPage>;
}

const styles = StyleSheet.create({
  section: { gap: 9 },
  sectionTitle: { color: colors.ink, fontSize: 21, fontWeight: '900', letterSpacing: -0.35 },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 16,
    borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white,
  },
  copy: { flex: 1, gap: 4 },
  title: { color: colors.ink, fontSize: 17, fontWeight: '800' },
  status: { color: colors.muted, fontSize: 13, fontWeight: '700', alignSelf: 'flex-start' },
  puzzleBadgeIcon: {
    width: 44, height: 44, borderRadius: 14, borderWidth: 2, alignItems: 'center', justifyContent: 'center',
  },
  puzzleBadgeGlyph: { fontSize: 24, fontWeight: '900' },
});
