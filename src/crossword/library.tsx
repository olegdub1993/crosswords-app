import { type Href, router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import {
  albumProgress,
  allStampCollections,
  anagramModeTitle,
} from "@/anagrams/album";
import { getExhibitionProgress } from "@/vowels/gallery";
import { vowelExhibitions } from "@/vowels/gallery-catalog";

import { colors, common, Frame, IconButton, Mark, tones } from "./design";
import { LeagueRow } from "./league-ui";
import { useProgress } from "./progress";
import { formatPuzzleProgress } from "./puzzle-collections";
import {
  dailyPuzzle,
  isPuzzleComplete,
  puzzles,
  vowelModeTitle,
} from "./puzzles";

export function Library({ archive = false }: { archive?: boolean }) {
  const [date, setDate] = useState(() => new Date());
  const { width } = useWindowDimensions();
  const compactHeader = width < 400;
  const { progress, error, ready, leagueProgress, totalPoints, previewTitle } =
    useProgress();
  useFocusEffect(
    useCallback(() => {
      setDate(new Date());
    }, []),
  );
  const daily = dailyPuzzle(date, leagueProgress);
  const dailyProgress = progress[daily.id];
  const won = isPuzzleComplete(daily, dailyProgress);
  const played = !!dailyProgress?.lastPlayed;
  const done = leagueProgress.reduce(
    (total, item) => total + item.completed,
    0,
  );
  const pointsLabel = `${totalPoints} балів`;
  const dateLabel = new Intl.DateTimeFormat("uk-UA", {
    day: "numeric",
    month: "long",
  }).format(date);

  return (
    <Frame>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          {archive ? (
            <IconButton
              label="На головну"
              icon="‹"
              onPress={() =>
                router.canGoBack() ? router.back() : router.replace("/")
              }
            />
          ) : (
            <View style={styles.brand}>
              <Mark />
              <Text
                style={[
                  styles.brandText,
                  compactHeader && styles.compactBrandText,
                ]}
              >
                Кросвордик
              </Text>
            </View>
          )}
          {archive ? (
            <View
              style={styles.progressChip}
              accessibilityLabel={`Розгадано ${done} із ${puzzles.length}`}
            >
              <Text style={styles.progressStar}>✦</Text>
              <Text style={styles.progressText}>
                {done}/{puzzles.length}
              </Text>
            </View>
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                ready ? `Профіль. Майстерність · ${totalPoints}` : "Профіль"
              }
              onPress={() => router.push("/profile")}
              style={({ pressed }) => [
                styles.progressChip,
                styles.profileButton,
                compactHeader && styles.compactProfileButton,
                pressed && common.pressed,
              ]}
            >
              <Text style={styles.profileLabel}>Профіль</Text>
              {ready && (
                <Text
                  style={[
                    styles.progressText,
                    styles.profileCount,
                    compactHeader && styles.compactProfileCount,
                  ]}
                >
                  {pointsLabel}
                </Text>
              )}
            </Pressable>
          )}
        </View>
        {__DEV__ && !archive && (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/scenarios")}
            style={({ pressed }) => [
              styles.progressChip,
              styles.scenarioButton,
              pressed && common.pressed,
            ]}
          >
            <Text style={styles.profileLabel}>
              Сценарії{previewTitle ? ` · ${previewTitle}` : ""}
            </Text>
          </Pressable>
        )}
        {!archive && (
          <View style={styles.hero}>
            <HeroArt />
            <View style={styles.heroCopy}>
              <View style={styles.date}>
                <Text style={styles.dateText}>{dateLabel}</Text>
              </View>
              <Text style={styles.heroTitle}>Кросворд{"\n"}дня</Text>
              <Text style={styles.heroSubtitle}>
                {daily.title} · {daily.words.length} слів
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  router.push({
                    pathname: "/puzzle/[id]",
                    params: { id: daily.id },
                  })
                }
                style={({ pressed }) => [
                  common.button,
                  styles.heroButton,
                  pressed && common.pressed,
                ]}
              >
                <Text style={styles.heroButtonText}>
                  {won ? "Переглянути" : played ? "Продовжити" : "Грати"}
                </Text>
                <Text style={styles.heroButtonText}>→</Text>
              </Pressable>
            </View>
          </View>
        )}
        {error && (
          <Text accessibilityRole="alert" style={styles.error}>
            На цьому пристрої не вдалося зберегти або відновити прогрес.
          </Text>
        )}
        {!archive && (
          <Text accessibilityRole="header" style={styles.sectionTitle}>
            Обери лігу
          </Text>
        )}
        <View style={styles.leagues}>
          {leagueProgress.map((standing) => (
            <LeagueRow key={standing.league.id} standing={standing} />
          ))}
        </View>
        {!archive && <PuzzleSection />}
      </ScrollView>
    </Frame>
  );
}

function PuzzleSection() {
  const { progress, ready, anagramWords, anagramLoadFailed } = useProgress();
  const anagramsProgress = albumProgress(anagramWords, allStampCollections);
  const vowelsProgress = vowelExhibitions.reduce(
    (sum, exhibition) => {
      const { completed, total } = getExhibitionProgress(exhibition, progress);
      return { completed: sum.completed + completed, total: sum.total + total };
    },
    { completed: 0, total: 0 },
  );

  return (
    <View style={styles.puzzleSection}>
      <Text accessibilityRole="header" style={styles.sectionTitle}>
        Головоломки
      </Text>
      <View style={styles.modeRow}>
        <ModeCard
          title={anagramModeTitle}
          glyph="А"
          destination="/anagrams"
          progressText={ready ? formatPuzzleProgress(anagramsProgress) : undefined}
        />
        <ModeCard
          title={vowelModeTitle}
          glyph="І"
          destination="/vowels"
          paper={tones.mint.paper}
          ink={tones.mint.dark}
          progressText={ready ? formatPuzzleProgress(vowelsProgress) : undefined}
        />
      </View>
      {anagramLoadFailed && (
        <Text accessibilityRole="alert" style={styles.error}>
          Частину прогресу анаграм не вдалося відновити.
        </Text>
      )}
    </View>
  );
}

function ModeCard({
  title,
  glyph,
  destination,
  progressText,
  paper = colors.lavender,
  ink = colors.darkPurple,
}: {
  title: string;
  glyph: string;
  destination: Href;
  progressText?: string;
  paper?: string;
  ink?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        progressText ? `${title}. Розв’язано ${progressText}` : title
      }
      onPress={() => router.push(destination)}
      style={({ pressed }) => [
        styles.modeCard,
        { backgroundColor: paper },
        pressed && common.pressed,
      ]}
    >
      <View style={styles.modeIcon} aria-hidden>
        <Text style={[styles.modeIconText, { color: ink }]}>{glyph}</Text>
      </View>
      <Text style={[styles.modeTitle, { color: ink }]}>{title}</Text>
      {progressText && (
        <Text style={[styles.modeProgress, { color: ink }]}>{progressText}</Text>
      )}
    </Pressable>
  );
}

function HeroArt() {
  return (
    <View pointerEvents="none" accessible={false} style={styles.canvas}>
      <View style={styles.orbit} />
      <View style={[styles.orbit, styles.orbitInner]} />
      <Text style={styles.artStar}>✦</Text>
      <Text style={styles.artStarSmall}>✧</Text>
      <View style={styles.tiles}>
        {[
          { value: "С", x: 0, y: 0, color: "#FFF7EB" },
          { value: "Л", x: 1, y: 0, color: "#CFBAFF" },
          { value: "О", x: 2, y: 0, color: colors.yellow },
          { value: "В", x: 2, y: 1, color: "#F9ABCC" },
          { value: "А", x: 2, y: 2, color: "#A6EBC8" },
        ].map((tile) => (
          <View
            key={tile.value}
            style={[
              styles.tile,
              {
                left: tile.x * 40,
                top: tile.y * 40,
                backgroundColor: tile.color,
              },
            ]}
          >
            <Text style={styles.tileLetter}>{tile.value}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 24,
    gap: 16,
  },
  header: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 44,
  },
  brand: { flexDirection: "row", alignItems: "center", gap: 8 },
  brandText: {
    color: colors.ink,
    fontWeight: "900",
    fontSize: 27,
    letterSpacing: -1.5,
  },
  compactBrandText: { fontSize: 20 },
  progressChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#F0E6FD",
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  progressStar: { color: colors.purple, fontSize: 16 },
  progressText: { color: "#543489", fontWeight: "900", fontSize: 13 },
  profileButton: {
    minHeight: 44,
    borderRadius: 14,
    gap: 7,
    paddingHorizontal: 9,
  },
  compactProfileButton: { gap: 3, paddingHorizontal: 5 },
  profileLabel: { color: colors.purple, fontWeight: "800", fontSize: 14 },
  profileCount: {
    borderRadius: 8,
    backgroundColor: colors.white,
    paddingHorizontal: 5,
    paddingVertical: 3,
    fontSize: 12,
  },
  compactProfileCount: { fontSize: 11 },
  scenarioButton: { alignSelf: "flex-start", minHeight: 44 },
  intro: { gap: 2, marginTop: 2, marginBottom: 1 },
  heading: {
    color: colors.ink,
    fontSize: 44,
    fontWeight: "900",
    letterSpacing: -2.5,
  },
  accent: { color: colors.purple },
  subtitle: { color: colors.muted, fontSize: 15, fontWeight: "500" },
  hero: {
    minHeight: 238,
    backgroundColor: colors.purple,
    borderRadius: 24,
    overflow: "hidden",
    padding: 18,
    justifyContent: "center",
  },
  heroCopy: { alignItems: "flex-start", gap: 9, width: "66%" },
  date: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: "#794FE4",
  },
  dateText: { color: colors.white, fontSize: 12, fontWeight: "800" },
  heroTitle: {
    color: "#FFF9F0",
    fontWeight: "900",
    fontSize: 38,
    lineHeight: 37,
    letterSpacing: -1.6,
  },
  heroSubtitle: { color: "#FAF1FF", fontSize: 13, fontWeight: "600" },
  heroButton: { backgroundColor: colors.yellow, marginTop: 4 },
  heroButtonText: { fontSize: 15, fontWeight: "900", color: "#302147" },
  canvas: {
    width: 164,
    height: 221,
    position: "absolute",
    right: 0,
    bottom: -4,
  },
  orbit: {
    width: 224,
    height: 224,
    borderWidth: 1,
    borderColor: "#9877F0",
    borderRadius: 112,
    position: "absolute",
    left: 6,
    top: -6,
  },
  orbitInner: {
    width: 178,
    height: 178,
    left: 28,
    top: 16,
    backgroundColor: "#7041DB",
  },
  tiles: {
    position: "absolute",
    top: 51,
    right: 18,
    width: 118,
    height: 118,
    transform: [{ rotate: "-12deg" }],
  },
  tile: {
    position: "absolute",
    width: 37,
    height: 37,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    borderBottomWidth: 3,
    borderBottomColor: "#29145040",
  },
  tileLetter: {
    color: colors.ink,
    fontSize: 25,
    fontWeight: "900",
    lineHeight: 30,
  },
  artStar: {
    position: "absolute",
    bottom: 39,
    left: 21,
    fontSize: 32,
    color: colors.yellow,
  },
  artStarSmall: {
    position: "absolute",
    top: 18,
    right: 26,
    fontSize: 25,
    color: "#F5CDF8",
  },
  sectionTitle: {
    color: colors.ink,
    fontSize: 24,
    fontWeight: "900",
    letterSpacing: -0.6,
    marginTop: 3,
  },
  puzzleSection: { gap: 10 },
  modeRow: { flexDirection: "row", gap: 10 },
  modeCard: {
    flex: 1,
    minWidth: 0,
    alignItems: "flex-start",
    gap: 7,
    minHeight: 105,
    padding: 11,
    borderRadius: 16,
  },
  modeIcon: {
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
    backgroundColor: "#FFFFFFB3",
  },
  modeIconText: { fontSize: 17, fontWeight: "900" },
  modeTitle: { fontSize: 16, fontWeight: "900" },
  modeProgress: { fontSize: 12, fontWeight: "700", fontVariant: ["tabular-nums"] },
  leagues: { gap: 10 },
  error: { color: "#9A303E", fontSize: 13 },
});
