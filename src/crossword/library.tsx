import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { AwardBadge, colors, common, Frame, IconButton, Mark, tones } from './design';
import { useProgress } from './progress';
import { collections, dailyPuzzle, getCollectionProgress, isPuzzleComplete, type Collection, type EarnedBadge, puzzles } from './puzzles';

export function Library({ archive = false }: { archive?: boolean }) {
  const [date, setDate] = useState(() => new Date());
  const { width } = useWindowDimensions();
  const { progress, error } = useProgress();
  useFocusEffect(useCallback(() => { setDate(new Date()); }, []));
  const daily = dailyPuzzle(date);
  const dailyProgress = progress[daily.id];
  const won = isPuzzleComplete(daily, dailyProgress);
  const played = !!dailyProgress?.lastPlayed;
  const collectionProgress = collections.map(collection => ({
    collection,
    ...getCollectionProgress(collection, progress),
  }));
  const done = collectionProgress.reduce((total, item) => total + item.completed, 0);
  const dateLabel = new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'long' }).format(date);

  return <Frame>
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.header}>
        {archive
          ? <IconButton label="На головну" icon="‹" onPress={() => router.canGoBack() ? router.back() : router.replace('/')} />
          : <View style={styles.brand}><Mark /><Text style={styles.brandText}>перетин</Text></View>}
        {archive
          ? <View style={styles.progressChip} accessibilityLabel={`Розгадано ${done} із ${puzzles.length}`}>
              <Text style={styles.progressStar}>✦</Text>
              <Text style={styles.progressText}>{done}/{puzzles.length}</Text>
            </View>
          : <Pressable accessibilityRole="button" accessibilityLabel="Профіль"
              accessibilityHint={`Розв’язано ${done} із ${puzzles.length}`}
              onPress={() => router.push('/profile')}
              style={({ pressed }) => [styles.progressChip, styles.profileButton, pressed && common.pressed]}>
              <Text style={styles.profileLabel}>Профіль</Text>
              <Text style={[styles.progressText, styles.profileCount]}>{done}/{puzzles.length}</Text>
            </Pressable>}
      </View>
      <View style={styles.intro}>
        <Text accessibilityRole="header" style={[styles.heading, width < 370 && { fontSize: 37 }]}>
          {archive ? 'Усі колекції' : <>Міні<Text style={styles.accent}>кросворди</Text></>}
        </Text>
        <Text style={styles.subtitle}>{archive ? 'Обирай тему й розгадуй у своєму темпі.' : 'Кілька хвилин гри українською.'}</Text>
      </View>
      {!archive && <View style={styles.hero}>
        <HeroArt />
        <View style={styles.heroCopy}>
          <View style={styles.date}><Text style={styles.dateText}>{dateLabel}</Text></View>
          <Text style={styles.heroTitle}>Кросворд{'\n'}дня</Text>
          <Text style={styles.heroSubtitle}>{daily.title} · {daily.words.length} слів</Text>
          <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/puzzle/[id]', params: { id: daily.id } })}
            style={({ pressed }) => [common.button, styles.heroButton, pressed && common.pressed]}>
            <Text style={styles.heroButtonText}>{won ? 'Переглянути' : played ? 'Продовжити' : 'Грати'}</Text>
            <Text style={styles.heroButtonText}>→</Text>
          </Pressable>
        </View>
      </View>}
      {error && <Text accessibilityRole="alert" style={styles.error}>На цьому пристрої не вдалося зберегти або відновити прогрес.</Text>}
      {!archive && <Text accessibilityRole="header" style={styles.sectionTitle}>Обери тему</Text>}
      <View style={styles.cards}>
        {collectionProgress.map(({ collection, completed, badge }) =>
          <ThemeCard key={collection.id} collection={collection} completed={completed} badge={badge} />,
        )}
      </View>
    </ScrollView>
  </Frame>;
}

function HeroArt() {
  return <View pointerEvents="none" accessible={false} style={styles.canvas}>
    <View style={styles.orbit} />
    <View style={[styles.orbit, styles.orbitInner]} />
    <Text style={styles.artStar}>✦</Text>
    <Text style={styles.artStarSmall}>✧</Text>
    <View style={styles.tiles}>
      {[
        { value: 'С', x: 0, y: 0, color: '#FFF7EB' },
        { value: 'Л', x: 1, y: 0, color: '#CFBAFF' },
        { value: 'О', x: 2, y: 0, color: colors.yellow },
        { value: 'В', x: 2, y: 1, color: '#F9ABCC' },
        { value: 'А', x: 2, y: 2, color: '#A6EBC8' },
      ].map(tile => <View key={tile.value} style={[styles.tile, { left: tile.x * 40, top: tile.y * 40, backgroundColor: tile.color }]}>
        <Text style={styles.tileLetter}>{tile.value}</Text>
      </View>)}
    </View>
  </View>;
}

function ThemeCard({ collection, completed, badge }: { collection: Collection; completed: number; badge?: EarnedBadge }) {
  const tone = tones[collection.color];
  const status = `Розв’язано ${completed} з ${collection.puzzles.length}`;
  return <Pressable accessibilityRole="button"
    onPress={() => router.push({ pathname: '/collection/[id]', params: { id: collection.id } })}
    accessibilityLabel={`${collection.title}. ${status}${badge ? '. Бейдж ' + badge.title : ''}`}
    style={({ pressed }) => [styles.card, { backgroundColor: tone.paper }, pressed && common.pressed]}>
    <View pointerEvents="none" style={styles.cardArt}>
      <View style={[styles.cardShape, { backgroundColor: tone.art }]} />
      <View style={[styles.cardTile, { backgroundColor: tone.detail }]}>
        <Text style={[styles.cardLetter, { color: tone.dark }]}>{collection.glyph}</Text>
      </View>
      <Text style={[styles.cardSpark, { color: tone.dark }]}>✦</Text>
    </View>
    <View style={styles.cardCopy}>
      <Text style={[styles.cardTitle, { color: tone.dark }]}>{collection.title}</Text>
      <Text style={[styles.cardMeta, { color: tone.dark }]}>{status}</Text>
      {badge && <AwardBadge badge={badge} />}
    </View>
  </Pressable>;
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 18, paddingTop: 14, paddingBottom: 24, gap: 16 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  brandText: { color: colors.ink, fontWeight: '900', fontSize: 27, letterSpacing: -1.5 },
  progressChip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#F0E6FD', paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20 },
  progressStar: { color: colors.purple, fontSize: 16 },
  progressText: { color: '#543489', fontWeight: '900', fontSize: 13 },
  profileButton: { minHeight: 44, borderRadius: 14, gap: 7, paddingHorizontal: 9 },
  profileLabel: { color: colors.purple, fontWeight: '800', fontSize: 14 },
  profileCount: { borderRadius: 8, backgroundColor: colors.white, paddingHorizontal: 5, paddingVertical: 3, fontSize: 12 },
  intro: { gap: 2, marginTop: 2, marginBottom: 1 },
  heading: { color: colors.ink, fontSize: 44, fontWeight: '900', letterSpacing: -2.5 },
  accent: { color: colors.purple },
  subtitle: { color: colors.muted, fontSize: 15, fontWeight: '500' },
  hero: { minHeight: 238, backgroundColor: colors.purple, borderRadius: 24, overflow: 'hidden', padding: 18, justifyContent: 'center' },
  heroCopy: { alignItems: 'flex-start', gap: 9, width: '66%' },
  date: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20, backgroundColor: '#794FE4' },
  dateText: { color: colors.white, fontSize: 12, fontWeight: '800' },
  heroTitle: { color: '#FFF9F0', fontWeight: '900', fontSize: 38, lineHeight: 37, letterSpacing: -1.6 },
  heroSubtitle: { color: '#FAF1FF', fontSize: 13, fontWeight: '600' },
  heroButton: { backgroundColor: colors.yellow, marginTop: 4 },
  heroButtonText: { fontSize: 15, fontWeight: '900', color: '#302147' },
  canvas: { width: 164, height: 221, position: 'absolute', right: 0, bottom: -4 },
  orbit: { width: 224, height: 224, borderWidth: 1, borderColor: '#9877F0', borderRadius: 112, position: 'absolute', left: 6, top: -6 },
  orbitInner: { width: 178, height: 178, left: 28, top: 16, backgroundColor: '#7041DB' },
  tiles: { position: 'absolute', top: 51, right: 18, width: 118, height: 118, transform: [{ rotate: '-12deg' }] },
  tile: { position: 'absolute', width: 37, height: 37, borderRadius: 9, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 3, borderBottomColor: '#29145040' },
  tileLetter: { color: colors.ink, fontSize: 25, fontWeight: '900', lineHeight: 30 },
  artStar: { position: 'absolute', bottom: 39, left: 21, fontSize: 32, color: colors.yellow },
  artStarSmall: { position: 'absolute', top: 18, right: 26, fontSize: 25, color: '#F5CDF8' },
  sectionTitle: { color: colors.ink, fontSize: 24, fontWeight: '900', letterSpacing: -0.6, marginTop: 3 },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: { flexBasis: '47%', flexGrow: 1, maxWidth: '50%', minHeight: 113, borderRadius: 18, padding: 12, paddingTop: 58, overflow: 'hidden', justifyContent: 'flex-end' },
  cardCopy: { gap: 2 },
  cardTitle: { fontSize: 18, fontWeight: '900', letterSpacing: -0.35 },
  cardMeta: { fontSize: 11, fontWeight: '700' },
  cardArt: { position: 'absolute', right: 0, top: 0, width: 77, height: 66 },
  cardShape: { position: 'absolute', right: -12, top: -24, width: 81, height: 81, borderRadius: 28, transform: [{ rotate: '24deg' }] },
  cardTile: { position: 'absolute', right: 14, top: 10, width: 36, height: 36, borderRadius: 9, transform: [{ rotate: '12deg' }], alignItems: 'center', justifyContent: 'center' },
  cardLetter: { fontSize: 23, fontWeight: '900' },
  cardSpark: { position: 'absolute', left: 0, top: 29, fontSize: 19 },
  error: { color: '#9A303E', fontSize: 13 },
});
