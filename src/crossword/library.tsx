import { router } from "expo-router";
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

import { formatChips } from "./chip-economy";
import { colors, common, Frame, IconButton, Mark, tones } from "./design";
import { LeagueRow } from "./league-ui";
import { MonthlyCard } from "./monthly-art";
import { useProgress } from "./progress";
import { formatPuzzleProgress } from "./puzzle-collections";
import { hasStarted, isPuzzleComplete, puzzles, vowelModeTitle } from "./puzzles";
import { useWeeklySchedule } from "./use-weekly-schedule";
import { weeklyPuzzleTitle } from "./weekly";

export function Library({ archive = false }: { archive?: boolean }) {
  const { width } = useWindowDimensions();
  const compactHeader = width < 400;
  const narrowHeader = width <= 340;
  const compactHero = width <= 375;
  const { progress, error, ready, leagueProgress, totalPoints, previewTitle, weeklyStartDay } = useProgress();
  const { week, current: weeklyPuzzle, archived, date } = useWeeklySchedule(weeklyStartDay, !archive);
  const savedWeekly = weeklyPuzzle && progress[weeklyPuzzle.id];
  const won = weeklyPuzzle && isPuzzleComplete(weeklyPuzzle, savedWeekly);
  const played = hasStarted(savedWeekly);
  const done = leagueProgress.reduce(
    (total, item) => total + item.completed,
    0,
  );
  const pointsLabel = `${totalPoints} балів`;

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
              <Mark size={narrowHeader ? 32 : 38} />
              <Text
                numberOfLines={1}
                style={[
                  styles.brandText,
                  compactHeader && styles.compactBrandText,
                  narrowHeader && styles.narrowBrandText,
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
              <Text numberOfLines={1} style={styles.profileLabel}>Профіль</Text>
              {ready && (
                <Text
                  numberOfLines={1}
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
        {!archive && ready && (
          <View style={[styles.hero, compactHero && styles.compactHero]}>
            <HeroArt compact={compactHero} />
            <View style={[styles.heroCopy, compactHero && styles.compactHeroCopy]}>
              {weeklyPuzzle && (
                <View style={styles.date}>
                  <Text style={styles.dateText}>Тиждень {week}</Text>
                </View>
              )}
              <Text accessibilityRole="header" style={[styles.heroTitle, compactHero && styles.compactHeroTitle]}>
                {weeklyPuzzleTitle}
              </Text>
              <Text style={styles.heroSubtitle}>
                {weeklyPuzzle?.title ?? "Добірка завершилась"}
                {won && " · Розв’язано"}
              </Text>
              {weeklyPuzzle && !won && (
                <Text style={styles.heroSubtitle}>+{formatChips(weeklyPuzzle.chipReward)}</Text>
              )}
              <Pressable
                accessibilityRole="button"
                onPress={() => weeklyPuzzle
                  ? router.push({ pathname: "/weekly/[id]", params: { id: weeklyPuzzle.id, from: "home" } })
                  : router.push("/weekly/archive")}
                style={({ pressed }) => [common.button, styles.heroButton, pressed && common.pressed]}
              >
                <Text style={styles.heroButtonText}>
                  {weeklyPuzzle ? (won ? "Переглянути" : played ? "Продовжити" : "Грати") : "Відкрити архів"}
                </Text>
              </Pressable>
              {weeklyPuzzle && archived.length > 0 && (
                <Pressable accessibilityRole="button" onPress={() => router.push("/weekly/archive")}
                  style={({ pressed }) => [styles.weeklyArchiveButton, pressed && common.pressed]}>
                  <Text style={styles.weeklyArchiveText}>Архів тижнів · {archived.length} →</Text>
                </Pressable>
              )}
            </View>
          </View>
        )}
        {!archive && ready && <MonthlyCard date={date} />}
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

const modeCards = {
  anagrams: {
    title: anagramModeTitle,
    destination: "/anagrams",
    paper: "#C2D8B1",
    ink: "#26402D",
    iconPaper: "#EBF2E2",
  },
  vowels: {
    title: vowelModeTitle,
    destination: "/vowels",
    paper: "#2A616B",
    ink: "#FFF7E5",
    iconPaper: "#37747E",
  },
} as const;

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
          mode="anagrams"
          progressText={ready ? formatPuzzleProgress(anagramsProgress) : undefined}
        />
        <ModeCard
          mode="vowels"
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
  mode,
  progressText,
}: {
  mode: keyof typeof modeCards;
  progressText?: string;
}) {
  const { title, destination, paper, ink, iconPaper } = modeCards[mode];
  const anagrams = mode === "anagrams";
  const tileTone = { backgroundColor: iconPaper, borderColor: ink };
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
      <View style={[styles.modeIcon, { backgroundColor: iconPaper }]} aria-hidden>
        <View style={[styles.modeTile, anagrams ? styles.modeTileLeft : styles.modeTileVowel, tileTone]}>
          <Text allowFontScaling={false} style={[styles.modeTileText, { color: ink }]}>
            {anagrams ? "Л" : "І"}
          </Text>
        </View>
        {anagrams ? (
          <View style={[styles.modeTile, styles.modeTileRight, tileTone]}>
            <Text allowFontScaling={false} style={[styles.modeTileText, { color: ink }]}>С</Text>
          </View>
        ) : (
          <View style={styles.modeTilePlus}>
            <Text allowFontScaling={false} style={[styles.modeTileText, styles.modePlusText]}>+</Text>
          </View>
        )}
      </View>
      <Text style={[styles.modeTitle, { color: ink }]}>{title}</Text>
      {progressText && (
        <Text style={[styles.modeProgress, { color: ink }]}>{progressText}</Text>
      )}
    </Pressable>
  );
}

function HeroArt({ compact }: { compact: boolean }) {
  return (
    <View pointerEvents="none" accessible={false} style={[styles.canvas, compact && styles.compactCanvas]}>
      <View style={styles.orbit} />
      <View style={[styles.orbit, styles.orbitInner]} />
      <Text style={styles.artStar}>✦</Text>
      <Text style={styles.artStarSmall}>✧</Text>
      <View style={[styles.tiles, compact && styles.compactTiles]}>
        {[
          { value: "С", x: 0, y: 0, color: "#FFF7EB" },
          { value: "Л", x: 1, y: 0, color: tones.sky.paper },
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
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    minHeight: 44,
  },
  brand: { flexDirection: "row", alignItems: "center", gap: 8, flexShrink: 1, minWidth: 0 },
  brandText: {
    flexShrink: 1,
    color: colors.ink,
    fontWeight: "900",
    fontSize: 27,
    letterSpacing: -1.5,
  },
  compactBrandText: { fontSize: 20 },
  narrowBrandText: { fontSize: 19 },
  progressChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  progressStar: { color: colors.primary, fontSize: 16 },
  progressText: { color: colors.primaryDark, fontWeight: "900", fontSize: 13 },
  profileButton: {
    maxWidth: "60%",
    minHeight: 44,
    borderRadius: 14,
    gap: 7,
    paddingHorizontal: 9,
  },
  compactProfileButton: { gap: 3, paddingHorizontal: 5 },
  profileLabel: { color: colors.primary, fontWeight: "800", fontSize: 14 },
  profileCount: {
    flexShrink: 1,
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
  accent: { color: colors.primary },
  subtitle: { color: colors.muted, fontSize: 15, fontWeight: "500" },
  hero: {
    minHeight: 238,
    backgroundColor: colors.primary,
    borderRadius: 24,
    overflow: "hidden",
    padding: 18,
    justifyContent: "center",
  },
  compactHero: { padding: 16, minHeight: 220 },
  heroCopy: { alignItems: "flex-start", gap: 9, width: "66%" },
  compactHeroCopy: { width: "auto", marginRight: 104 },
  date: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    backgroundColor: colors.primaryMedium,
  },
  dateText: { color: colors.white, fontSize: 12, fontWeight: "800" },
  heroTitle: {
    color: "#FFF9F0",
    fontWeight: "900",
    fontSize: 38,
    lineHeight: 37,
    letterSpacing: -1.6,
  },
  compactHeroTitle: { fontSize: 30, lineHeight: 32, letterSpacing: -1 },
  heroSubtitle: { color: "#FFF6DF", fontSize: 13, fontWeight: "600" },
  heroButton: { backgroundColor: colors.yellow, marginTop: 4 },
  heroButtonText: { fontSize: 15, fontWeight: "900", color: "#2E251B" },
  weeklyArchiveButton: { minHeight: 44, justifyContent: "center" },
  weeklyArchiveText: { color: colors.white, fontWeight: "800", fontSize: 13 },
  canvas: {
    width: 164,
    height: 221,
    position: "absolute",
    right: 0,
    bottom: -4,
  },
  compactCanvas: { width: 132 },
  orbit: {
    width: 224,
    height: 224,
    borderWidth: 1,
    borderColor: "#FFF6DF50",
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
    backgroundColor: colors.primaryMedium,
  },
  tiles: {
    position: "absolute",
    top: 51,
    right: 18,
    width: 118,
    height: 118,
    transform: [{ rotate: "-12deg" }],
  },
  compactTiles: { right: 8, transform: [{ rotate: "-12deg" }, { scale: 0.8 }] },
  tile: {
    position: "absolute",
    width: 37,
    height: 37,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    borderBottomWidth: 3,
    borderBottomColor: "#193E3440",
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
    color: "#FFF6DF",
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
  modeIcon: { width: 32, height: 32, borderRadius: 9 },
  modeTile: {
    position: "absolute",
    width: 14,
    height: 16,
    borderRadius: 3,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  modeTileLeft: { left: 5, top: 8, transform: [{ rotate: "-13deg" }] },
  modeTileRight: { left: 14, top: 9, transform: [{ rotate: "11deg" }] },
  modeTileVowel: { left: 7, top: 8 },
  modeTilePlus: {
    position: "absolute",
    right: 3,
    top: 4,
    width: 11,
    height: 11,
    borderRadius: 5,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F4D88C",
  },
  modeTileText: { fontSize: 10, lineHeight: 10, fontWeight: "900", includeFontPadding: false },
  modePlusText: { color: "#243E35" },
  modeTitle: { fontSize: 16, fontWeight: "900" },
  modeProgress: { fontSize: 12, fontWeight: "700", fontVariant: ["tabular-nums"] },
  leagues: { gap: 10 },
  error: { color: "#9A303E", fontSize: 13 },
});
