import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { colors, common, Frame, IconButton, Mark, tones } from './design';
import { useProgress } from './progress';
import { dailyPuzzle, emptyProgress, type Puzzle, puzzles, solvedWords } from './puzzles';

function openPuzzle(id: string) {
  router.push({ pathname: '/puzzle/[id]', params: { id } });
}

export function Library({ archive = false }: { archive?: boolean }) {
  const [date, setDate] = useState(() => new Date());
  const { width } = useWindowDimensions();
  const { progress, error } = useProgress();
  useFocusEffect(useCallback(() => { setDate(new Date()); }, []));
  const daily = dailyPuzzle(date);
  const dailyProgress = progress[daily.id] ?? emptyProgress;
  const won = solvedWords(daily, dailyProgress) === daily.words.length;
  const played = Object.keys(dailyProgress.letters).length > 0;
  const done = puzzles.filter(puzzle => solvedWords(puzzle, progress[puzzle.id] ?? emptyProgress) === puzzle.words.length).length;
  const dateLabel = new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'long' }).format(date);

  return <Frame>
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.header}>
        {archive
          ? <IconButton label="На головну" icon="‹" onPress={() => router.canGoBack() ? router.back() : router.replace('/')} />
          : <View style={styles.brand}><Mark /><Text style={styles.brandText}>перетин</Text></View>}
        <View style={styles.progressChip} accessibilityLabel={`Розгадано ${done} із ${puzzles.length}`}>
          <Text style={styles.progressStar}>✦</Text>
          <Text style={styles.progressText}>{done}/{puzzles.length}</Text>
        </View>
      </View>
      <View style={styles.intro}>
        <Text accessibilityRole="header" style={[styles.heading, width < 370 && { fontSize: 37 }]}>
          {archive ? 'Усі кросворди' : <>Міні<Text style={styles.accent}>кросворди</Text></>}
        </Text>
        <Text style={styles.subtitle}>{archive ? 'Обирай тему й розгадуй у своєму темпі.' : 'Кілька хвилин гри українською.'}</Text>
      </View>
      {!archive && <View style={styles.hero}>
        <HeroArt />
        <View style={styles.heroCopy}>
          <View style={styles.date}><Text style={styles.dateText}>{dateLabel}</Text></View>
          <Text style={styles.heroTitle}>Кросворд{'\n'}дня</Text>
          <Text style={styles.heroSubtitle}>{daily.title} · {daily.words.length} слів</Text>
          <Pressable accessibilityRole="button" onPress={() => openPuzzle(daily.id)}
            style={({ pressed }) => [common.button, styles.heroButton, pressed && common.pressed]}>
            <Text style={styles.heroButtonText}>{won ? 'Переглянути' : played ? 'Продовжити' : 'Грати'}</Text>
            <Text style={styles.heroButtonText}>→</Text>
          </Pressable>
        </View>
      </View>}
      {error && <Text accessibilityRole="alert" style={styles.error}>На цьому пристрої не вдалося зберегти або відновити прогрес.</Text>}
      {!archive && <View style={styles.section}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>Обери тему</Text>
        <Pressable accessibilityRole="button" onPress={() => router.push('/explore')} hitSlop={8}>
          <Text style={styles.all}>Усі теми →</Text>
        </Pressable>
      </View>}
      <View style={styles.cards}>
        {(archive ? puzzles : puzzles.slice(0, 4)).map(puzzle => {
          const saved = progress[puzzle.id] ?? emptyProgress;
          return <ThemeCard key={puzzle.id} puzzle={puzzle} played={Object.keys(saved.letters).length > 0} solved={solvedWords(puzzle, saved) === puzzle.words.length} />;
        })}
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

function ThemeCard({ puzzle, played, solved }: { puzzle: Puzzle; played: boolean; solved: boolean }) {
  const tone = tones[puzzle.color];
  return <Pressable accessibilityRole="button" onPress={() => openPuzzle(puzzle.id)}
    accessibilityLabel={`${puzzle.category}. ${puzzle.title}. ${solved ? 'Розгадано' : played ? 'Продовжити' : 'Грати'}`}
    style={({ pressed }) => [styles.card, { backgroundColor: tone.paper }, pressed && common.pressed]}>
    <View pointerEvents="none" style={styles.cardArt}>
      <View style={[styles.cardShape, { backgroundColor: tone.art }]} />
      <View style={[styles.cardTile, { backgroundColor: tone.detail }]}>
        <Text style={[styles.cardLetter, { color: tone.dark }]}>{tone.glyph}</Text>
      </View>
      <Text style={[styles.cardSpark, { color: tone.dark }]}>✦</Text>
    </View>
    <View style={styles.cardCopy}>
      <Text style={[styles.cardTitle, { color: tone.dark }]}>{puzzle.category}</Text>
      <Text style={[styles.cardMeta, { color: tone.dark }]}>{solved ? '✓ Розгадано' : played ? 'Продовжити' : puzzle.title}</Text>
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
  section: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 3 },
  sectionTitle: { color: colors.ink, fontSize: 24, fontWeight: '900', letterSpacing: -0.6 },
  all: { color: colors.purple, fontSize: 14, fontWeight: '800' },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  card: { flexBasis: '47%', flexGrow: 1, maxWidth: '50%', minHeight: 113, borderRadius: 18, padding: 12, overflow: 'hidden', justifyContent: 'flex-end' },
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
