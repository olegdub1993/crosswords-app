import { Image as ExpoImage } from "expo-image";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import type { PropsWithChildren, ReactNode } from "react";
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type ImageSourcePropType,
} from "react-native";

import { ChipBalance } from "@/crossword/chip-wallet";
import { colors, common, Frame, IconButton } from "@/crossword/design";
import { useProgress } from "@/crossword/progress";

import {
  sectionUnlockPages,
  stampSketchPages,
  type SectionLock,
  type StampAlbum,
  type StampCollection,
  type StampId,
} from "./album";
import type { Anagram } from "./data";

export const stampColors = {
  forest: "#193E34",
  green: "#2C765E",
  mint: "#E4F1E7",
  ivory: "#FFF4D7",
};

const stampAspectRatio = 160 / 194;

const stampArt: Record<
  StampId,
  readonly [ImageSourcePropType, ImageSourcePropType]
> = {
  printshop: [
    require("../../assets/anagram-stamps/printshop-sketch.png"),
    require("../../assets/anagram-stamps/printshop.png"),
  ],
  square: [
    require("../../assets/anagram-stamps/square-sketch.png"),
    require("../../assets/anagram-stamps/square.png"),
  ],
  cafe: [
    require("../../assets/anagram-stamps/cafe-sketch.png"),
    require("../../assets/anagram-stamps/cafe.png"),
  ],
  tram: [
    require("../../assets/anagram-stamps/tram-sketch.png"),
    require("../../assets/anagram-stamps/tram.png"),
  ],
  roofs: [
    require("../../assets/anagram-stamps/roofs-sketch.png"),
    require("../../assets/anagram-stamps/roofs.png"),
  ],
  clock: [
    require("../../assets/anagram-stamps/clock-sketch.png"),
    require("../../assets/anagram-stamps/clock.png"),
  ],
  cinema: [
    require("../../assets/anagram-stamps/cinema-sketch.png"),
    require("../../assets/anagram-stamps/cinema.png"),
  ],
  bridge: [
    require("../../assets/anagram-stamps/bridge-sketch.png"),
    require("../../assets/anagram-stamps/bridge.png"),
  ],
  train: [
    require("../../assets/anagram-stamps/train-sketch.png"),
    require("../../assets/anagram-stamps/train.png"),
  ],
  dawn: [
    require("../../assets/anagram-stamps/dawn-sketch.png"),
    require("../../assets/anagram-stamps/dawn.png"),
  ],
  "attic-suitcase": [
    require("../../assets/anagram-stamps/attic-suitcase-sketch.png"),
    require("../../assets/anagram-stamps/attic-suitcase.png"),
  ],
  "attic-camera": [
    require("../../assets/anagram-stamps/attic-camera-sketch.png"),
    require("../../assets/anagram-stamps/attic-camera.png"),
  ],
  "attic-radio": [
    require("../../assets/anagram-stamps/attic-radio-sketch.png"),
    require("../../assets/anagram-stamps/attic-radio.png"),
  ],
  "attic-typewriter": [
    require("../../assets/anagram-stamps/attic-typewriter-sketch.png"),
    require("../../assets/anagram-stamps/attic-typewriter.png"),
  ],
  "attic-cassette": [
    require("../../assets/anagram-stamps/attic-cassette-sketch.png"),
    require("../../assets/anagram-stamps/attic-cassette.png"),
  ],
  "attic-globe": [
    require("../../assets/anagram-stamps/attic-globe-sketch.png"),
    require("../../assets/anagram-stamps/attic-globe.png"),
  ],
  "attic-binoculars": [
    require("../../assets/anagram-stamps/attic-binoculars-sketch.png"),
    require("../../assets/anagram-stamps/attic-binoculars.png"),
  ],
  "attic-sewing": [
    require("../../assets/anagram-stamps/attic-sewing-sketch.png"),
    require("../../assets/anagram-stamps/attic-sewing.png"),
  ],
  "attic-gramophone": [
    require("../../assets/anagram-stamps/attic-gramophone-sketch.png"),
    require("../../assets/anagram-stamps/attic-gramophone.png"),
  ],
  "attic-chest": [
    require("../../assets/anagram-stamps/attic-chest-sketch.png"),
    require("../../assets/anagram-stamps/attic-chest.png"),
  ],
  "carpathians-signpost": [
    require("../../assets/anagram-stamps/carpathians-signpost-sketch.png"),
    require("../../assets/anagram-stamps/carpathians-signpost.png"),
  ],
  "carpathians-footbridge": [
    require("../../assets/anagram-stamps/carpathians-footbridge-sketch.png"),
    require("../../assets/anagram-stamps/carpathians-footbridge.png"),
  ],
  "carpathians-waterfall": [
    require("../../assets/anagram-stamps/carpathians-waterfall-sketch.png"),
    require("../../assets/anagram-stamps/carpathians-waterfall.png"),
  ],
  "carpathians-hut": [
    require("../../assets/anagram-stamps/carpathians-hut-sketch.png"),
    require("../../assets/anagram-stamps/carpathians-hut.png"),
  ],
  "carpathians-trembita": [
    require("../../assets/anagram-stamps/carpathians-trembita-sketch.png"),
    require("../../assets/anagram-stamps/carpathians-trembita.png"),
  ],
  "carpathians-meadow": [
    require("../../assets/anagram-stamps/carpathians-meadow-sketch.png"),
    require("../../assets/anagram-stamps/carpathians-meadow.png"),
  ],
  "carpathians-flock": [
    require("../../assets/anagram-stamps/carpathians-flock-sketch.png"),
    require("../../assets/anagram-stamps/carpathians-flock.png"),
  ],
  "carpathians-lake": [
    require("../../assets/anagram-stamps/carpathians-lake-sketch.png"),
    require("../../assets/anagram-stamps/carpathians-lake.png"),
  ],
  "carpathians-tent": [
    require("../../assets/anagram-stamps/carpathians-tent-sketch.png"),
    require("../../assets/anagram-stamps/carpathians-tent.png"),
  ],
  "carpathians-summit": [
    require("../../assets/anagram-stamps/carpathians-summit-sketch.png"),
    require("../../assets/anagram-stamps/carpathians-summit.png"),
  ],
};

export function AlbumFrame({
  backLabel,
  onBack,
  toolbarAction,
  children,
}: PropsWithChildren<{
  backLabel: string;
  onBack: () => void;
  toolbarAction?: ReactNode;
}>) {
  const { chipWallet } = useProgress();
  return (
    <Frame>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.toolbar}>
          <IconButton label={backLabel} icon="‹" onPress={onBack} />
          <View style={styles.toolbarActions}>
            <Pressable
              accessibilityRole="button"
              accessibilityHint="Відкрити гаманець"
              onPress={() => router.push("/chips")}
              style={({ pressed }) => [
                styles.wallet,
                pressed && common.pressed,
              ]}
            >
              <ChipBalance balance={chipWallet.balance} />
            </Pressable>
            {toolbarAction}
          </View>
        </View>
        {children}
      </ScrollView>
    </Frame>
  );
}

export function StampMeter({
  completed,
  total,
  accent,
}: {
  completed: number;
  total: number;
  accent?: string;
}) {
  const width = `${(completed / total) * 100}%` as const;
  return (
    <View aria-hidden style={[styles.meter, accent && styles.sectionMeter]}>
      <View
        style={[
          styles.fill,
          { width, backgroundColor: accent ?? stampColors.green },
        ]}
      />
    </View>
  );
}

export function Stamp({
  id,
  completed,
  total,
  size,
  locked = false,
  showMark = true,
  lockColor,
}: {
  id: StampId;
  completed: number;
  total: number;
  size: number;
  locked?: boolean;
  showMark?: boolean;
  lockColor?: string;
}) {
  const earned = completed === total;
  const hidden = completed < stampSketchPages;
  const art = stampArt[id][earned ? 1 : 0];
  const markSize = Math.round(size * (locked ? 0.55 : 0.29));
  return (
    <View
      aria-hidden
      style={[
        styles.stamp,
        { width: size, height: Math.round(size / stampAspectRatio) },
      ]}
    >
      <Image
        source={art}
        resizeMode={id.startsWith("carpathians-") ? "stretch" : "contain"}
        style={[styles.stampArt, hidden && styles.silhouette]}
      />
      {showMark && (locked || earned || hidden) && (
        <View
          style={[
            styles.mark,
            locked
              ? styles.stampLock
              : earned
                ? styles.postmark
                : styles.unrevealed,
            locked &&
              lockColor && {
                backgroundColor: lockColor,
                borderColor: colors.white,
              },
            { width: markSize, height: markSize, borderRadius: markSize / 2 },
          ]}
        >
          {locked ? (
            <SectionLockIcon
              size={Math.round(markSize * 0.63)}
              color={lockColor ? colors.white : undefined}
            />
          ) : (
            <Text
              allowFontScaling={false}
              style={[
                styles.markText,
                { fontSize: Math.round(markSize * 0.64) },
              ]}
            >
              {earned ? "✓" : "?"}
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

export function AlbumPopup({
  title,
  artwork,
  primary,
  dismissLabel,
  onClose,
  children,
  titleAboveArtwork = false,
}: PropsWithChildren<{
  title: string;
  artwork: ReactNode;
  titleAboveArtwork?: boolean;
  primary: { label: string; onPress: () => void };
  dismissLabel?: string;
  onClose: () => void;
}>) {
  const { height } = useWindowDimensions();

  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.popupBackdrop}>
        <View
          accessibilityViewIsModal
          onAccessibilityEscape={onClose}
          style={[styles.popup, { maxHeight: height - 32 }]}
        >
          <ScrollView
            key={title}
            style={styles.popupBody}
            contentContainerStyle={styles.popupContent}
            bounces={false}
          >
            {!titleAboveArtwork && artwork}
            <Text
              accessibilityRole="header"
              accessibilityLiveRegion="polite"
              style={styles.popupTitle}
            >
              {title}
            </Text>
            {titleAboveArtwork && artwork}
            {children}
          </ScrollView>
          <View style={styles.popupActions}>
            <Pressable
              accessibilityRole="button"
              onPress={primary.onPress}
              style={({ pressed }) => [
                common.button,
                pressed && common.pressed,
              ]}
            >
              <Text style={common.buttonText}>{primary.label}</Text>
            </Pressable>
            {dismissLabel && (
              <Pressable
                accessibilityRole="button"
                onPress={onClose}
                style={({ pressed }) => [
                  styles.popupSecondary,
                  pressed && common.pressed,
                ]}
              >
                <Text style={styles.popupSecondaryText}>{dismissLabel}</Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

export function StampPreview({
  collection,
  completed,
}: {
  collection: StampCollection;
  completed: number;
}) {
  return (
    <View style={styles.popupArt}>
      <Stamp
        id={collection.id}
        completed={completed}
        total={collection.puzzles.length}
        size={156}
        showMark={false}
      />
    </View>
  );
}

export function StampPopup({
  collection,
  completed,
  title,
  onClose,
  children,
}: PropsWithChildren<{
  collection: StampCollection;
  completed: number;
  title: string;
  onClose: () => void;
}>) {
  return (
    <AlbumPopup
      title={title}
      artwork={<StampPreview collection={collection} completed={completed} />}
      primary={{ label: "Закрити", onPress: onClose }}
      onClose={onClose}
    >
      {children}
    </AlbumPopup>
  );
}

export function SectionLockIcon({
  size = 12,
  color = colors.primaryDark,
}: {
  size?: number;
  color?: string;
}) {
  return (
    <SymbolView
      aria-hidden
      name={{ ios: "lock", android: "lock", web: "lock" }}
      size={size}
      tintColor={color}
    />
  );
}

export function SectionLockNotice({
  section,
  lock,
  embedded = false,
}: {
  section: StampCollection;
  lock: SectionLock;
  embedded?: boolean;
}) {
  const prerequisite = lock.prerequisite;
  return (
    <View style={[styles.lockContent, !embedded && styles.lockNotice]}>
      <View style={styles.lockTitle}>
        {!embedded && <SectionLockIcon size={17} />}
        <Text style={styles.lockHeading}>Розділ закрито</Text>
      </View>
      <Text style={styles.lockHeading}>
        До відкриття · {lock.completed} із {sectionUnlockPages} сторінок
      </Text>
      <StampMeter completed={lock.completed} total={sectionUnlockPages} />
      <Text style={styles.lockDescription}>
        {section.order === 3 ? (
          `Пройди ${sectionUnlockPages} сторінок в одному з двох стартових розділів.`
        ) : (
          <>
            Пройди {sectionUnlockPages} сторінок у розділі{" "}
            <Text style={styles.lockPrerequisite}>«{prerequisite.title}»</Text>.
          </>
        )}
      </Text>
    </View>
  );
}

export function AnagramMiniGrid({
  anagram,
  solved = false,
  active = false,
}: {
  anagram: Anagram;
  solved?: boolean;
  active?: boolean;
}) {
  const { grid } = anagram;
  const rows = grid.length;
  const cols = grid[0].length;
  const extent = Math.max(rows, cols);
  const edge = 40;
  const cellSize = Math.floor((32 - extent + 1) / extent);
  const step = cellSize + 1;
  const insetX = (edge - cols * step + 1) / 2;
  const insetY = (edge - rows * step + 1) / 2;
  return (
    <View
      aria-hidden
      style={[
        styles.miniGrid,
        solved && styles.miniSolved,
        active && styles.miniActive,
      ]}
    >
      {grid.flatMap((row, rowIndex) =>
        row.map((cell, colIndex) => (
          <View
            key={rowIndex * cols + colIndex}
            style={[
              styles.miniCell,
              cell &&
                (solved
                  ? styles.miniSolvedCell
                  : active
                    ? styles.miniActiveCell
                    : styles.miniPlayableCell),
              {
                width: cellSize,
                height: cellSize,
                left: insetX + colIndex * step,
                top: insetY + rowIndex * step,
              },
            ]}
          />
        )),
      )}
    </View>
  );
}

const buildings = [
  { left: 0, height: 30, width: "22%" },
  { left: "17%", height: 50, width: "20%" },
  { left: "34%", height: 39, width: "19%" },
  { left: "49%", height: 61, width: "17%" },
  { left: "63%", height: 44, width: "21%" },
  { left: "80%", height: 69, width: "17%" },
] as const;

export const albumCoverColors: Record<StampAlbum["id"], string> = {
  "city-after-dark": stampColors.forest,
  "attic-finds": "#563929",
  "carpathian-trails": "#21475B",
};

const albumCoverStamps = {
  "attic-finds": ["attic-radio", "attic-camera", "attic-suitcase"],
  "carpathian-trails": [
    "carpathians-signpost",
    "carpathians-lake",
    "carpathians-summit",
  ],
} as const satisfies Record<Exclude<StampAlbum["id"], "city-after-dark">, readonly StampId[]>;

const coverStampPositions = [
  { left: "5%", angle: "-13deg" },
  { left: "54%", angle: "12deg" },
  { left: "30%", angle: "-3deg" },
] as const;

export function AlbumCoverArt({ id }: { id: StampAlbum["id"] }) {
  if (id === "city-after-dark") return <CitySkyline />;
  const isCarpathian = id === "carpathian-trails";

  return (
    <View aria-hidden pointerEvents="none" style={styles.coverArt}>
      {albumCoverStamps[id].map((stampId, index) => {
        const { left, angle } = coverStampPositions[index];
        return (
          <Image
            key={stampId}
            source={stampArt[stampId][1]}
            resizeMode={isCarpathian ? "stretch" : "contain"}
            style={[
              styles.coverStamp,
              isCarpathian ? styles.wideCoverStamp : styles.atticCoverStamp,
              { left, transform: [{ rotate: angle }] },
            ]}
          />
        );
      })}
    </View>
  );
}

const albumRewards: Record<
  StampAlbum["id"],
  { art: number; title: string; description: string; lockedText: string }
> = {
  "city-after-dark": {
    art: require("../../assets/anagram-stamps/city-panorama.jpg"),
    title: "Панорама міста",
    description:
      "Місто після заходу сонця. Ліхтарі освітлюють міст, яким їде трамвай.",
    lockedText: "Збери 10 марок щоб відкрити панораму міста.",
  },
  "attic-finds": {
    art: require("../../assets/anagram-stamps/attic-panorama.jpg"),
    title: "Горище зі знахідками",
    description:
      "Сонячне горище зі скринею, валізою, фотоапаратом, радіо, друкарською і швейною машинками, касетою, глобусом, біноклем і патефоном.",
    lockedText: "Збери 10 марок щоб відкрити ілюстрацію горища.",
  },
  "carpathian-trails": {
    art: require("../../assets/anagram-stamps/carpathians-panorama.jpg"),
    title: "Панорама Карпат",
    description:
      "Світанок у Карпатах. Стежка веде від колиби й отари через місток до озера й вершин.",
    lockedText: "Збери 10 марок, щоб відкрити панораму Карпат.",
  },
};

export function AlbumReward({
  id,
  earned,
}: {
  id: StampAlbum["id"];
  earned: boolean;
}) {
  const reward = albumRewards[id];
  if (!earned)
    return <Text style={styles.rewardLocked}>{reward.lockedText}</Text>;

  return (
    <View style={styles.albumReward}>
      <ExpoImage
        source={reward.art}
        accessible
        accessibilityLabel={reward.description}
        contentFit="cover"
        style={[
          styles.albumRewardArt,
          { backgroundColor: albumCoverColors[id] },
        ]}
      />
      <Text accessibilityRole="header" style={styles.albumRewardTitle}>
        {reward.title}
      </Text>
    </View>
  );
}

function CitySkyline() {
  return (
    <View aria-hidden pointerEvents="none" style={styles.skyline}>
      <View style={styles.moon} />
      {buildings.map(({ left, height, width }, index) => (
        <View
          key={left}
          style={[
            styles.building,
            { left, height, width },
          ]}
        >
          <View style={styles.windows}>
            {Array.from({ length: height >= 45 ? 4 : 2 }, (_, window) => (
              <View
                key={window}
                style={[
                  styles.window,
                  index % 2 === 1 && styles.goldWindow,
                ]}
              />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 16,
    paddingTop: 13,
    paddingBottom: 28,
    gap: 11,
  },
  toolbar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  toolbarActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  wallet: { minHeight: 44, justifyContent: "center" },
  meter: {
    height: 6,
    width: "100%",
    overflow: "hidden",
    borderRadius: 6,
    backgroundColor: "#E8F5EB",
  },
  sectionMeter: { height: 4, backgroundColor: "#FFFFFFB3" },
  fill: { height: "100%", borderRadius: 6 },
  stamp: { transform: [{ rotate: "-5deg" }] },
  stampArt: { width: "100%", height: "100%" },
  silhouette: { opacity: 0.43 },
  mark: {
    position: "absolute",
    borderWidth: 1,
    borderColor: "#7C5B86",
    alignItems: "center",
    justifyContent: "center",
  },
  postmark: { right: 1, bottom: "9%", backgroundColor: "#EEE3F2E6" },
  unrevealed: {
    right: "33%",
    bottom: "40%",
    backgroundColor: stampColors.ivory,
    borderColor: "#BCA879",
  },
  markText: {
    color: colors.primaryDark,
    fontWeight: "900",
    includeFontPadding: false,
  },
  popupBackdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    backgroundColor: "#261C377D",
  },
  popup: {
    width: "100%",
    maxWidth: 344,
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: colors.background,
  },
  popupBody: { flexGrow: 0, flexShrink: 1 },
  popupContent: { alignItems: "center", gap: 8, padding: 15 },
  popupArt: {
    minHeight: 213,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: "#E4EFE4",
  },
  popupTitle: {
    color: colors.ink,
    fontSize: 24,
    fontWeight: "900",
    textAlign: "center",
  },
  popupActions: { marginHorizontal: 15, marginBottom: 15, gap: 3 },
  popupSecondary: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  popupSecondaryText: {
    color: colors.primaryDark,
    fontSize: 14,
    fontWeight: "800",
  },
  lockContent: { gap: 7 },
  lockNotice: {
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.primarySoft,
  },
  lockTitle: { flexDirection: "row", alignItems: "center", gap: 7 },
  lockHeading: { color: colors.primaryDark, fontSize: 14, fontWeight: "800" },
  lockDescription: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  lockPrerequisite: { color: colors.primaryDark, fontWeight: "800" },
  stampLock: {
    right: 0,
    bottom: 1,
    backgroundColor: "#F3EAFB",
    borderColor: "#CDBCE1",
  },
  miniGrid: {
    width: 40,
    height: 40,
    borderRadius: 7,
    backgroundColor: colors.primarySoft,
  },
  miniSolved: { backgroundColor: "#E3F0E6" },
  miniActive: { backgroundColor: colors.primaryTint },
  miniCell: {
    position: "absolute",
    borderRadius: 0.75,
    backgroundColor: colors.border,
  },
  miniPlayableCell: { backgroundColor: colors.primaryMedium },
  miniSolvedCell: { backgroundColor: "#579278" },
  miniActiveCell: { backgroundColor: colors.primary },
  coverArt: {
    position: "absolute",
    right: 9,
    width: "44%",
    height: 98,
    justifyContent: "center",
  },
  coverStamp: { position: "absolute", width: "41%" },
  atticCoverStamp: { height: "87%" },
  wideCoverStamp: { maxWidth: 70, height: "auto", aspectRatio: stampAspectRatio },
  albumReward: {
    borderRadius: 18,
    padding: 7,
    borderWidth: 1,
    borderColor: "#E6D7B5",
    backgroundColor: "#FFF9E9",
  },
  albumRewardArt: { width: "100%", aspectRatio: 1.5, borderRadius: 11 },
  albumRewardTitle: {
    color: stampColors.forest,
    fontSize: 20,
    fontWeight: "900",
    paddingHorizontal: 8,
    paddingVertical: 9,
  },
  rewardLocked: { color: colors.muted, fontSize: 15, fontWeight: "700" },
  skyline: {
    width: "46%",
    height: 110,
    position: "absolute",
    right: 8,
    bottom: 17,
  },
  moon: {
    position: "absolute",
    right: "13%",
    top: 4,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#F8DE9F",
    borderWidth: 4,
    borderColor: "#D9C98C",
  },
  building: {
    position: "absolute",
    bottom: 0,
    borderColor: "#90B19A",
    borderWidth: 1,
    borderRadius: 2,
    backgroundColor: "#235247",
    alignItems: "center",
    paddingTop: 6,
  },
  windows: { width: 16, gap: 4, flexDirection: "row", flexWrap: "wrap" },
  window: { width: 5, height: 7, borderRadius: 1, backgroundColor: "#B1C9A9" },
  goldWindow: { backgroundColor: "#EACB86" },
});
