import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { AwardBadge, badgeTiers, colors, common, Frame, MedalIcon, ThemePictogram, tones } from './design';
import { getCollectionProgress, leagues, type CollectionId, type LeagueCollection, type LeagueId, type LeagueProgress, type SavedProgress } from './puzzles';

function lockLabel({ league, prerequisite }: LeagueProgress, compact = false) {
  const label = compact ? 'До відкриття' : `До ліги ${league.name}`;
  return `${label} · ${Math.min(prerequisite, league.pointsToUnlock)} із ${league.pointsToUnlock} балів`;
}

export function LeagueRow({ standing }: { standing: LeagueProgress }) {
  const { width } = useWindowDimensions();
  const compact = width <= 340;
  const { league, unlocked, starterCompleted, medal } = standing;
  const tone = tones[league.tone];
  const detail = unlocked
    ? `Розв’язано ${starterCompleted} із ${league.starterIds.length}`
    : lockLabel(standing, compact);

  return <Pressable accessibilityRole="button" accessibilityLabel={`${league.title}. ${detail}${medal ? '. ' + medal.title : ''}`}
    onPress={() => router.push({ pathname: '/league/[id]', params: { id: league.id } })}
    style={({ pressed }) => [styles.league, { backgroundColor: tone.paper }, pressed && common.pressed]}>
    <View style={[styles.emblem, { backgroundColor: tone.detail }]}>
      {medal ? <MedalIcon leagueId={league.id} size={34} /> : <Text aria-hidden style={styles.emblemText}>{unlocked ? '✦' : '🔒'}</Text>}
    </View>
    <View style={[styles.copy, styles.leagueCopy]}>
      <Text style={[styles.leagueTitle, compact && styles.compactLeagueTitle, { color: tone.dark }]}>{league.title}</Text>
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
  const previous = leagues[leagues.indexOf(league) - 1];
  return <Frame>
    <View style={styles.locked}>
      <Text aria-hidden style={styles.emblemText}>🔒</Text>
      <Text accessibilityRole="header" style={styles.lockTitle}>{league.title}</Text>
      <Text style={styles.lockProgress}>{lockLabel(standing)}</Text>
      <Text style={styles.lockDescription}>Набери {league.pointsToUnlock} балів у кросвордах ліги {previous?.name}.</Text>
      <Pressable accessibilityRole="button" style={common.button} onPress={() => router.dismissTo('/')}>
        <Text style={common.buttonText}>До ліг</Text>
      </Pressable>
    </View>
  </Frame>;
}

export function LeagueCollections({ leagueId, collections, progress, locked, newThemes }: {
  leagueId: LeagueId; collections: LeagueCollection[]; progress: SavedProgress;
  locked: boolean; newThemes: ReadonlySet<CollectionId>;
}) {
  const { width } = useWindowDimensions();
  const narrow = width <= 350;
  const titleSize = narrow ? 14 : width <= 390 ? 15 : 18;
  const ordered = [...collections].sort((a, b) => Number(newThemes.has(b.id)) - Number(newThemes.has(a.id)));
  return <View style={styles.cards}>
    {ordered.map(collection => {
      const { completed, badge } = getCollectionProgress(collection, progress);
      const isNew = newThemes.has(collection.id);
      const tone = tones[collection.color];
      const status = locked ? `${collection.puzzles.length} кросвордів` : `Розв’язано ${completed} із ${collection.puzzles.length}`;
      const label = [collection.title, isNew && 'Нова тема', status, locked && 'Заблоковано',
        !locked && badge && `Бейдж ${badge.title}, ${badgeTiers[badge.leagueId].label}`].filter(Boolean).join('. ');
      return <Pressable key={collection.id} accessibilityRole="button" accessibilityLabel={label}
        disabled={locked} accessibilityState={{ disabled: locked }}
        onPress={locked ? undefined : () => router.push({ pathname: '/collection/[id]', params: { id: collection.id, league: leagueId } })}
        style={({ pressed }) => [styles.card, narrow && styles.narrowCard, { backgroundColor: tone.paper }, pressed && common.pressed]}>
        <View aria-hidden pointerEvents="none" style={styles.cardArt}>
          <View style={[styles.cardShape, { backgroundColor: tone.art }]} />
          <View style={[styles.cardTile, { backgroundColor: tone.detail }]}>
            <ThemePictogram collectionId={collection.id} size={30} />
          </View>
          {locked ? <View style={[styles.cardLock, { backgroundColor: tone.detail }]}>
            <SymbolView name={{ ios: 'lock', android: 'lock', web: 'lock' }} tintColor={tone.dark} size={13} />
          </View> : !isNew && !badge && <Text style={[styles.cardSpark, { color: tone.dark }]}>✦</Text>}
        </View>
        <View style={styles.cardTop}>
          {!locked && badge && <AwardBadge badge={badge} tone={tone} />}
        </View>
        <View style={styles.copy}>
          {isNew && <View style={styles.newTheme}>
            <Text aria-hidden style={styles.newThemeSpark}>✦</Text>
            <Text style={styles.newThemeText}>Нова тема</Text>
          </View>}
          <Text style={[styles.cardTitle, { color: tone.dark, fontSize: titleSize }]}>{collection.title}</Text>
          <Text style={[styles.leagueDetail, { color: tone.dark }]}>{status}</Text>
          {!locked && <CardProgressBar completed={completed} total={collection.puzzles.length} tone={tone} />}
        </View>
      </Pressable>;
    })}
  </View>;
}

export function CardProgressBar({ completed, total, tone }: {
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
  emblemText: { fontSize: 22, color: '#301E55' },
  copy: { minWidth: 0, gap: 4 },
  leagueCopy: { flex: 1 },
  track: { height: 6, borderRadius: 3, overflow: 'hidden', marginTop: 2 },
  fill: { height: '100%', borderRadius: 3 },
  leagueTitle: { fontSize: 18, fontWeight: '900' },
  compactLeagueTitle: { fontSize: 17 },
  leagueDetail: { fontSize: 12, fontWeight: '700' },
  arrow: { marginLeft: 'auto', paddingHorizontal: 4, fontSize: 28, fontWeight: '800' },
  locked: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 13 },
  lockTitle: { color: colors.ink, fontSize: 29, fontWeight: '900', textAlign: 'center' },
  lockProgress: { color: colors.primary, fontSize: 16, fontWeight: '800', textAlign: 'center' },
  lockDescription: { color: colors.muted, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: { flexBasis: '47%', flexGrow: 1, maxWidth: '50%', minHeight: 113, borderRadius: 18, padding: 12, overflow: 'hidden' },
  narrowCard: { paddingHorizontal: 8 },
  cardTop: { minHeight: 46, paddingRight: 41, paddingBottom: 5 },
  newTheme: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 7, backgroundColor: colors.primary },
  newThemeSpark: { color: colors.yellow, fontSize: 12, lineHeight: 14 },
  newThemeText: { color: colors.white, fontSize: 11, lineHeight: 14, fontWeight: '800' },
  cardTitle: { fontWeight: '900', letterSpacing: -0.35 },
  cardArt: { position: 'absolute', right: 0, top: 0, width: 77, height: 66 },
  cardShape: { position: 'absolute', right: -12, top: -24, width: 81, height: 81, borderRadius: 28, transform: [{ rotate: '24deg' }] },
  cardTile: { position: 'absolute', right: 14, top: 10, width: 36, height: 36, borderRadius: 9, transform: [{ rotate: '12deg' }], alignItems: 'center', justifyContent: 'center' },
  cardLock: { position: 'absolute', left: 0, top: 34, padding: 3, borderRadius: 6 },
  cardSpark: { position: 'absolute', left: 0, top: 29, fontSize: 19 },
});
