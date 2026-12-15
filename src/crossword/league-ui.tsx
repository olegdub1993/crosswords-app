import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AwardBadge, colors, common, Frame, tones } from './design';
import { getCollectionProgress, type Collection, type LeagueId, type LeagueProgress, leagueUnlockCount, type SavedProgress } from './puzzles';

const leagueTones = {
  bronze: tones.peach,
  silver: tones.sky,
  gold: tones.yellow,
};

function lockLabel(standing: LeagueProgress) {
  return `${standing.league.goalLabel} · ${Math.min(standing.prerequisite, leagueUnlockCount)} із ${leagueUnlockCount}`;
}

export function LeagueRow({ standing }: { standing: LeagueProgress }) {
  const { league, unlocked, completed } = standing;
  const tone = leagueTones[league.id];
  const detail = unlocked
    ? `${league.size} × ${league.size} · Розв’язано ${completed} із ${league.puzzles.length}`
    : lockLabel(standing);

  return <Pressable accessibilityRole="button" accessibilityLabel={`${league.title}. ${detail}`}
    onPress={() => router.push({ pathname: '/league/[id]', params: { id: league.id } })}
    style={({ pressed }) => [styles.league, { backgroundColor: tone.paper }, pressed && common.pressed]}>
    <View style={[styles.emblem, { backgroundColor: tone.detail }]}>
      <Text aria-hidden style={styles.medal}>{standing.medal ? league.icon : unlocked ? '✦' : '🔒'}</Text>
    </View>
    <View style={styles.copy}>
      <Text style={[styles.leagueTitle, { color: tone.dark }]}>{league.title}</Text>
      <Text style={[styles.leagueDetail, { color: tone.dark }]}>{detail}</Text>
    </View>
    <Text aria-hidden style={[styles.arrow, { color: tone.dark }]}>›</Text>
  </Pressable>;
}

export function LockedLeague({ standing }: { standing: LeagueProgress }) {
  const { league } = standing;
  const previous = league.id === 'silver' ? 'Бронзової' : 'Срібної';
  return <Frame>
    <View style={styles.locked}>
      <Text aria-hidden style={styles.medal}>🔒</Text>
      <Text accessibilityRole="header" style={styles.lockTitle}>{league.title}</Text>
      <Text style={styles.lockProgress}>{lockLabel(standing)}</Text>
      <Text style={styles.lockDescription}>Розв’яжи {leagueUnlockCount} кросвордів {previous} ліги, щоб відкрити цю лігу.</Text>
      <Pressable accessibilityRole="button" style={common.button} onPress={() => router.dismissTo('/')}>
        <Text style={common.buttonText}>До ліг</Text>
      </Pressable>
    </View>
  </Frame>;
}

export function LeagueCollections({ leagueId, collections, progress }: {
  leagueId: LeagueId; collections: Collection[]; progress: SavedProgress;
}) {
  return <View style={styles.cards}>
    {collections.map(collection => {
      const { completed, badge } = getCollectionProgress(collection, progress);
      const tone = tones[collection.color];
      const status = `Розв’язано ${completed} з ${collection.puzzles.length}`;
      return <Pressable key={collection.id} accessibilityRole="button"
        onPress={() => router.push({ pathname: '/collection/[id]', params: { id: collection.id, league: leagueId } })}
        accessibilityLabel={`${collection.title}. ${status}${badge ? '. Бейдж ' + badge.title : ''}`}
        style={({ pressed }) => [styles.card, { backgroundColor: tone.paper }, pressed && common.pressed]}>
        <View pointerEvents="none" style={styles.cardArt}>
          <View style={[styles.cardShape, { backgroundColor: tone.art }]} />
          <View style={[styles.cardTile, { backgroundColor: tone.detail }]}>
            <Text style={[styles.cardLetter, { color: tone.dark }]}>{collection.glyph}</Text>
          </View>
          <Text style={[styles.cardSpark, { color: tone.dark }]}>✦</Text>
        </View>
        <View style={styles.copy}>
          <Text style={[styles.cardTitle, { color: tone.dark }]}>{collection.title}</Text>
          <Text style={[styles.leagueDetail, { color: tone.dark }]}>{status}</Text>
          {badge && <AwardBadge badge={badge} />}
        </View>
      </Pressable>;
    })}
  </View>;
}

const styles = StyleSheet.create({
  league: { minHeight: 72, borderRadius: 17, padding: 11, flexDirection: 'row', gap: 10, alignItems: 'center' },
  emblem: { width: 43, height: 43, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  medal: { fontSize: 22, color: colors.darkPurple },
  copy: { flexShrink: 1, gap: 3 },
  leagueTitle: { fontSize: 18, fontWeight: '900' },
  leagueDetail: { fontSize: 12, fontWeight: '700' },
  arrow: { marginLeft: 'auto', paddingHorizontal: 4, fontSize: 28, fontWeight: '800' },
  locked: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 13 },
  lockTitle: { color: colors.ink, fontSize: 29, fontWeight: '900', textAlign: 'center' },
  lockProgress: { color: colors.purple, fontSize: 16, fontWeight: '800', textAlign: 'center' },
  lockDescription: { color: colors.muted, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: { flexBasis: '47%', flexGrow: 1, maxWidth: '50%', minHeight: 113, borderRadius: 18, padding: 12, paddingTop: 58, overflow: 'hidden', justifyContent: 'flex-end' },
  cardTitle: { fontSize: 18, fontWeight: '900', letterSpacing: -0.35 },
  cardArt: { position: 'absolute', right: 0, top: 0, width: 77, height: 66 },
  cardShape: { position: 'absolute', right: -12, top: -24, width: 81, height: 81, borderRadius: 28, transform: [{ rotate: '24deg' }] },
  cardTile: { position: 'absolute', right: 14, top: 10, width: 36, height: 36, borderRadius: 9, transform: [{ rotate: '12deg' }], alignItems: 'center', justifyContent: 'center' },
  cardLetter: { fontSize: 23, fontWeight: '900' },
  cardSpark: { position: 'absolute', left: 0, top: 29, fontSize: 19 },
});
