import { SymbolView } from 'expo-symbols';
import { router } from 'expo-router';
import type { PropsWithChildren, ReactNode } from 'react';
import { Image, type ImageSourcePropType, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ChipBalance } from '@/crossword/chip-wallet';
import { colors, common, Frame, IconButton } from '@/crossword/design';
import { useProgress } from '@/crossword/progress';

import { sectionUnlockPages, type SectionLock, type StampCollection, type StampId } from './album';
import type { Anagram } from './data';

export const stampColors = { forest: '#193E34', green: '#2C765E', mint: '#E4F1E7', ivory: '#FFF4D7' };

const stampArt: Record<StampId, readonly [ImageSourcePropType, ImageSourcePropType]> = {
  printshop: [require('../../assets/anagram-stamps/printshop-sketch.png'), require('../../assets/anagram-stamps/printshop.png')],
  square: [require('../../assets/anagram-stamps/square-sketch.png'), require('../../assets/anagram-stamps/square.png')],
  cafe: [require('../../assets/anagram-stamps/cafe-sketch.png'), require('../../assets/anagram-stamps/cafe.png')],
  tram: [require('../../assets/anagram-stamps/tram-sketch.png'), require('../../assets/anagram-stamps/tram.png')],
  roofs: [require('../../assets/anagram-stamps/roofs-sketch.png'), require('../../assets/anagram-stamps/roofs.png')],
  clock: [require('../../assets/anagram-stamps/clock-sketch.png'), require('../../assets/anagram-stamps/clock.png')],
  cinema: [require('../../assets/anagram-stamps/cinema-sketch.png'), require('../../assets/anagram-stamps/cinema.png')],
  bridge: [require('../../assets/anagram-stamps/bridge-sketch.png'), require('../../assets/anagram-stamps/bridge.png')],
  train: [require('../../assets/anagram-stamps/train-sketch.png'), require('../../assets/anagram-stamps/train.png')],
  dawn: [require('../../assets/anagram-stamps/dawn-sketch.png'), require('../../assets/anagram-stamps/dawn.png')],
};

export function AlbumFrame({ backLabel, onBack, toolbarAction, children }: PropsWithChildren<{
  backLabel: string; onBack: () => void; toolbarAction?: ReactNode;
}>) {
  const { chipWallet } = useProgress();
  return <Frame>
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.toolbar}>
        <IconButton label={backLabel} icon="‹" onPress={onBack} />
        <View style={styles.toolbarActions}>
          <Pressable accessibilityRole="button" accessibilityHint="Відкрити гаманець"
            onPress={() => router.push('/chips')} style={({ pressed }) => [styles.wallet, pressed && common.pressed]}>
            <ChipBalance balance={chipWallet.balance} />
          </Pressable>
          {toolbarAction}
        </View>
      </View>
      {children}
    </ScrollView>
  </Frame>;
}

export function StampMeter({ completed, total }: { completed: number; total: number }) {
  const width = `${completed / total * 100}%` as const;
  return <View aria-hidden style={styles.meter}>
    <View style={[styles.fill, { width }]} />
  </View>;
}

export function Stamp({ id, completed, total, size, locked = false }: {
  id: StampId; completed: number; total: number; size: number; locked?: boolean;
}) {
  const earned = completed === total;
  const hidden = completed < 5;
  const art = stampArt[id][earned ? 1 : 0];
  const markSize = Math.round(size * (locked ? 0.55 : 0.29));
  return <View aria-hidden style={[styles.stamp, { width: size, height: Math.round(size * 194 / 160) }]}>
    <Image source={art} resizeMode="contain" style={[styles.stampArt, hidden && styles.silhouette]} />
    {(locked || earned || hidden) && <View style={[
      styles.mark, locked ? styles.stampLock : earned ? styles.postmark : styles.unrevealed,
      { width: markSize, height: markSize, borderRadius: markSize / 2 },
    ]}>
      {locked ? <SectionLockIcon size={Math.round(markSize * 0.63)} />
        : <Text allowFontScaling={false} style={[styles.markText, { fontSize: Math.round(markSize * 0.64) }]}>{earned ? '✓' : '?'}</Text>}
    </View>}
  </View>;
}

export function SectionLockIcon({ size = 12 }: { size?: number }) {
  return <SymbolView aria-hidden name={{ ios: 'lock', android: 'lock', web: 'lock' }} size={size} tintColor={colors.darkPurple} />;
}

export function SectionLockNotice({ section, lock }: { section: StampCollection; lock: SectionLock }) {
  const prerequisite = lock.prerequisite;
  return <View style={styles.lockNotice}>
    <View style={styles.lockTitle}>
      <SectionLockIcon size={17} />
      <Text style={styles.lockHeading}>Розділ закрито</Text>
    </View>
    <Text style={styles.lockHeading}>До відкриття · {lock.completed} із {sectionUnlockPages} сторінок</Text>
    <StampMeter completed={lock.completed} total={sectionUnlockPages} />
    <Text style={styles.lockDescription}>
      {section.order === 3
        ? `Пройди ${sectionUnlockPages} сторінок в одному з двох стартових розділів.`
        : `Пройди ${sectionUnlockPages} сторінок у розділі «${prerequisite.title}».`}
    </Text>
    {lock.prerequisiteLocked && <Text style={styles.lockDescription}>Попередній розділ ще закрито.</Text>}
    <Pressable accessibilityRole="button" onPress={() =>
      router.replace({ pathname: '/anagrams/collection/[id]', params: { id: prerequisite.id } })}
      style={({ pressed }) => [styles.lockLink, pressed && common.pressed]}>
      <Text style={styles.lockLinkText}>До розділу «{prerequisite.title}» →</Text>
    </Pressable>
  </View>;
}

export function AnagramMiniGrid({ anagram, solved = false, active = false }: {
  anagram: Anagram; solved?: boolean; active?: boolean;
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
  return <View aria-hidden style={[styles.miniGrid, solved && styles.miniSolved, active && styles.miniActive]}>
    {grid.flatMap((row, rowIndex) => row.map((cell, colIndex) => <View key={rowIndex * cols + colIndex}
      style={[styles.miniCell, cell && (solved ? styles.miniSolvedCell : active ? styles.miniActiveCell : styles.miniPlayableCell),
        { width: cellSize, height: cellSize, left: insetX + colIndex * step, top: insetY + rowIndex * step }]} />))}
  </View>;
}

const buildings = [
  { left: 0, height: 30, width: '22%' },
  { left: '17%', height: 50, width: '20%' },
  { left: '34%', height: 39, width: '19%' },
  { left: '49%', height: 61, width: '17%' },
  { left: '63%', height: 44, width: '21%' },
  { left: '80%', height: 69, width: '17%' },
] as const;

export function CitySkyline({ full = false }: { full?: boolean }) {
  return <View aria-hidden pointerEvents="none" style={[styles.skyline, full && styles.fullSkyline]}>
    <View style={styles.moon} />
    {buildings.map(({ left, height, width }, index) => <View key={left} style={[styles.building, { left, height, width }]}>
      <View style={styles.windows}>
        {Array.from({ length: height >= 45 ? 4 : 2 }, (_, window) =>
          <View key={window} style={[styles.window, index % 2 === 1 && styles.goldWindow]} />)}
      </View>
    </View>)}
  </View>;
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16, paddingTop: 13, paddingBottom: 28, gap: 11 },
  toolbar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  toolbarActions: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  wallet: { minHeight: 44, justifyContent: 'center' },
  meter: { height: 6, width: '100%', overflow: 'hidden', borderRadius: 6, backgroundColor: '#E8F5EB' },
  fill: { height: '100%', borderRadius: 6, backgroundColor: stampColors.green },
  stamp: { transform: [{ rotate: '-5deg' }] },
  stampArt: { width: '100%', height: '100%' },
  silhouette: { opacity: 0.43 },
  mark: { position: 'absolute', borderWidth: 1, borderColor: '#7C5B86', alignItems: 'center', justifyContent: 'center' },
  postmark: { right: 1, bottom: '9%', backgroundColor: '#EEE3F2E6' },
  unrevealed: { right: '33%', bottom: '40%', backgroundColor: stampColors.ivory, borderColor: '#BCA879' },
  markText: { color: colors.darkPurple, fontWeight: '900', includeFontPadding: false },
  lockNotice: { padding: 12, gap: 7, borderRadius: 14, borderWidth: 1, borderColor: '#D9C9EE', backgroundColor: '#F1E9FA' },
  lockTitle: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  lockHeading: { color: colors.darkPurple, fontSize: 14, fontWeight: '800' },
  lockDescription: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  lockLink: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center' },
  lockLinkText: { color: colors.purple, fontSize: 13, fontWeight: '800' },
  stampLock: { right: 0, bottom: 1, backgroundColor: '#F3EAFB', borderColor: '#CDBCE1' },
  miniGrid: { width: 40, height: 40, borderRadius: 7, backgroundColor: '#EDE4F4' },
  miniSolved: { backgroundColor: '#E3F0E6' },
  miniActive: { backgroundColor: '#E4D6FB' },
  miniCell: { position: 'absolute', borderRadius: 0.75, backgroundColor: '#D9CBE8' },
  miniPlayableCell: { backgroundColor: '#835CBD' },
  miniSolvedCell: { backgroundColor: '#579278' },
  miniActiveCell: { backgroundColor: '#6337B4' },
  skyline: { width: '46%', height: 110, position: 'absolute', right: 8, bottom: 17 },
  fullSkyline: { width: '93%', right: 13, bottom: 12 },
  moon: { position: 'absolute', right: '13%', top: 4, width: 36, height: 36, borderRadius: 18, backgroundColor: '#F8DE9F', borderWidth: 4, borderColor: '#D9C98C' },
  building: { position: 'absolute', bottom: 0, borderColor: '#90B19A', borderWidth: 1, borderRadius: 2, backgroundColor: '#235247', alignItems: 'center', paddingTop: 6 },
  windows: { width: 16, gap: 4, flexDirection: 'row', flexWrap: 'wrap' },
  window: { width: 5, height: 7, borderRadius: 1, backgroundColor: '#B1C9A9' },
  goldWindow: { backgroundColor: '#EACB86' },
});
