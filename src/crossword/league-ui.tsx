import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AwardBadge, badgeTiers, colors, common, Frame, MedalIcon, tones } from './design';
import { getCollectionProgress, type LeagueCollection, type LeagueId, type LeagueProgress, type SavedProgress } from './puzzles';

const leagueTones = {
  bronze: tones.peach,
  silver: tones.sky,
  gold: tones.yellow,
};

function lockLabel({ league, prerequisite }: LeagueProgress) {
  return `${league.goalLabel} · ${Math.min(prerequisite, league.pointsToUnlock)} із ${league.pointsToUnlock} балів`;
}

export function LeagueRow({ standing }: { standing: LeagueProgress }) {
  const { league, unlocked, starterCompleted, medal } = standing;
  const tone = leagueTones[league.id];
  const detail = unlocked
    ? `Розв’язано ${starterCompleted} із ${league.starterIds.length}`
    : lockLabel(standing);

  return <Pressable accessibilityRole="button" accessibilityLabel={`${league.title}. ${detail}${medal ? '. ' + medal.title : ''}`}
    onPress={() => router.push({ pathname: '/league/[id]', params: { id: league.id } })}
    style={({ pressed }) => [styles.league, { backgroundColor: tone.paper }, pressed && common.pressed]}>
    <View style={[styles.emblem, { backgroundColor: tone.detail }]}>
      {medal ? <MedalIcon leagueId={league.id} size={34} /> : <Text aria-hidden style={styles.emblemText}>{unlocked ? '✦' : '🔒'}</Text>}
    </View>
    <View style={[styles.copy, styles.leagueCopy]}>
      <Text style={[styles.leagueTitle, { color: tone.dark }]}>{league.title}</Text>
      <Text style={[styles.leagueDetail, { color: tone.dark }]}>
        {unlocked ? `${league.size} × ${league.size} · ${detail}` : detail}
      </Text>
      <CardProgressBar
        completed={unlocked ? starterCompleted : standing.prerequisite}
        total={unlocked ? league.starterIds.length : league.pointsToUnlock}
        tone={tone}
      />
    </View>
    <Text aria-hidden style={[styles.arrow, { color: tone.dark }]}>›</Text>
  </Pressable>;
}

export function LockedLeague({ standing }: { standing: LeagueProgress }) {
  const { league } = standing;
  const previous = league.id === 'silver' ? 'Бронзової' : 'Срібної';
  return <Frame>
    <View style={styles.locked}>
      <Text aria-hidden style={styles.emblemText}>🔒</Text>
      <Text accessibilityRole="header" style={styles.lockTitle}>{league.title}</Text>
      <Text style={styles.lockProgress}>{lockLabel(standing)}</Text>
      <Text style={styles.lockDescription}>Набери {league.pointsToUnlock} балів у кросвордах {previous} ліги.</Text>
      <Pressable accessibilityRole="button" style={common.button} onPress={() => router.dismissTo('/')}>
        <Text style={common.buttonText}>До ліг</Text>
      </Pressable>
    </View>
  </Frame>;
}

export function LeagueCollections({ leagueId, collections, progress }: {
  leagueId: LeagueId; collections: LeagueCollection[]; progress: SavedProgress;
}) {
  return <View style={styles.cards}>
    {collections.map(collection => {
      const { completed, badge } = getCollectionProgress(collection, progress);
      const tone = tones[collection.color];
      const status = `Розв’язано ${completed} із ${collection.puzzles.length}`;
      return <Pressable key={collection.id} accessibilityRole="button"
        onPress={() => router.push({ pathname: '/collection/[id]', params: { id: collection.id, league: leagueId } })}
        accessibilityLabel={`${collection.title}. ${status}${badge ? `. Бейдж ${badge.title}, ${badgeTiers[badge.leagueId].label}` : ''}`}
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
          <CardProgressBar completed={completed} total={collection.puzzles.length} tone={tone} />
          {badge && <AwardBadge badge={badge} />}
        </View>
      </Pressable>;
    })}
  </View>;
}

function CardProgressBar({ completed, total, tone }: {
  completed: number; total: number; tone: (typeof tones)[keyof typeof tones];
}) {
  const percent = total > 0 ? Math.min(completed / total, 1) * 100 : 0;
  return <View aria-hidden style={[styles.track, { backgroundColor: tone.detail }]}>
    <View style={[styles.fill, { width: `${percent}%`, backgroundColor: tone.dark }]} />
  </View>;
}

const styles = StyleSheet.create({
  league: { minHeight: 72, borderRadius: 17, padding: 11, flexDirection: 'row', gap: 10, alignItems: 'center' },
  emblem: { width: 43, height: 43, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  emblemText: { fontSize: 22, color: colors.darkPurple },
  copy: { minWidth: 0, gap: 4 },
  leagueCopy: { flex: 1 },
  track: { height: 6, borderRadius: 3, overflow: 'hidden', marginTop: 2 },
  fill: { height: '100%', borderRadius: 3 },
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
