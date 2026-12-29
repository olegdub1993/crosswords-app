import { Image } from 'expo-image';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';

import { AlbumPopup, SectionLockIcon, StampMeter } from '@/anagrams/album-ui';
import { colors, common, tones } from '@/crossword/design';
import { FragmentReward } from '@/crossword/monthly-art';
import type { FragmentAwards } from '@/crossword/monthly';
import { useReduceMotion, WorkshopRankArtwork, WorkshopRankCaption, workshopRankRewardTitle } from '@/crossword/puzzle-result';
import type { WorkshopRank } from '@/crossword/word-workshop';

import { exhibitUnlockCount, type ExhibitProgress } from './gallery';
import type { ExhibitId, VowelExhibition } from './gallery-catalog';

const art = {
  airship: require('../../assets/vowel-gallery/airship.jpg'),
  'glass-clock': require('../../assets/vowel-gallery/glass-clock.jpg'),
  beetle: require('../../assets/vowel-gallery/beetle.jpg'),
  telescope: require('../../assets/vowel-gallery/telescope.jpg'),
  'music-box': require('../../assets/vowel-gallery/music-box.jpg'),
  'electric-machine': require('../../assets/vowel-gallery/electric-machine.jpg'),
  'mechanical-bird': require('../../assets/vowel-gallery/mechanical-bird.jpg'),
  compass: require('../../assets/vowel-gallery/compass.jpg'),
  'steam-engine': require('../../assets/vowel-gallery/steam-engine.jpg'),
  orrery: require('../../assets/vowel-gallery/orrery.jpg'),
  'glass-castle': require('../../assets/vowel-gallery/miniature-worlds.jpg'),
  'little-garden': require('../../assets/vowel-gallery/little-garden.jpg'),
  'mountain-village': require('../../assets/vowel-gallery/mountain-village.jpg'),
  'lighthouse-island': require('../../assets/vowel-gallery/lighthouse-island.jpg'),
  'town-square': require('../../assets/vowel-gallery/town-square.jpg'),
  'coral-kingdom': require('../../assets/vowel-gallery/coral-kingdom.jpg'),
  'snow-globe': require('../../assets/vowel-gallery/snow-globe.jpg'),
  'dinosaur-island': require('../../assets/vowel-gallery/dinosaur-island.jpg'),
  'moon-base': require('../../assets/vowel-gallery/moon-base.jpg'),
  'firefly-forest': require('../../assets/vowel-gallery/firefly-forest.jpg'),
  'ocean-coral': require('../../assets/vowel-gallery/ocean-coral.jpg'),
  'ocean-nautilus': require('../../assets/vowel-gallery/ocean-nautilus.jpg'),
  'ocean-urchin': require('../../assets/vowel-gallery/ocean-urchin.jpg'),
  'ocean-star': require('../../assets/vowel-gallery/ocean-star.jpg'),
  'ocean-seahorse': require('../../assets/vowel-gallery/ocean-seahorse.jpg'),
  'ocean-jellyfish': require('../../assets/vowel-gallery/ocean-jellyfish.jpg'),
  'ocean-octopus': require('../../assets/vowel-gallery/ocean-octopus.jpg'),
  'ocean-ray': require('../../assets/vowel-gallery/ocean-ray.jpg'),
  'ocean-lanternfish': require('../../assets/vowel-gallery/ocean-lanternfish.jpg'),
  'ocean-whale': require('../../assets/vowel-gallery/ocean-whale.jpg'),
} satisfies Record<ExhibitId, number>;

const exhibitionArt: Record<VowelExhibition['id'], {
  cover: number; hall: number; color: string; hallAspectRatio?: number;
}> = {
  'curious-inventions': {
    cover: art.airship,
    hall: require('../../assets/vowel-gallery/invention-hall.jpg'),
    color: '#482546',
  },
  'miniature-worlds': {
    cover: art['glass-castle'],
    hall: require('../../assets/vowel-gallery/miniature-hall.jpg'),
    color: '#233E5A',
  },
  'ocean-depths': {
    cover: require('../../assets/vowel-gallery/ocean-cover.jpg'),
    hall: require('../../assets/vowel-gallery/ocean-panorama.jpg'),
    hallAspectRatio: 16 / 9,
    color: '#124B53',
  },
};

export const galleryStyles = StyleSheet.create({
  title: { color: colors.ink, fontSize: 30, fontWeight: '900', letterSpacing: -0.8 },
  subtitle: { color: colors.muted, fontSize: 15, fontWeight: '700' },
  error: { color: '#9A303E', fontSize: 14 },
});

export function ExhibitionCover({ exhibition, earned = 0, minHeight, onCopyLayout, onPress }: {
  exhibition: VowelExhibition;
  earned?: number;
  minHeight?: number;
  onCopyLayout?: (event: LayoutChangeEvent) => void;
  onPress?: () => void;
}) {
  const { width } = useWindowDimensions();
  const compact = width <= 340;
  const { title, id } = exhibition;
  const artwork = exhibitionArt[id];
  const status = `${earned} із ${exhibition.exhibits.length} експонатів`;
  const face = <>
    <View onLayout={onCopyLayout} style={[styles.coverCopy, compact && styles.compactCoverCopy]}>
      <Text accessibilityRole={onPress ? undefined : 'header'} style={[styles.coverTitle, compact && styles.compactCoverTitle]}>{title}</Text>
      <View style={[styles.coverMeta, compact && styles.compactCoverMeta]}>
        <Text style={[styles.coverCount, compact && styles.compactCoverCount]}>{status}</Text>
        {onPress && <Text aria-hidden style={styles.coverArrow}>→</Text>}
      </View>
    </View>
    <Image accessible={false} source={artwork.cover} contentFit="cover" style={styles.coverArt} />
  </>;
  const coverStyle = [styles.cover, { backgroundColor: artwork.color }, minHeight !== undefined && { minHeight }];

  return onPress ? <Pressable accessibilityRole="button" accessibilityLabel={`${title}. ${status}`}
    onPress={onPress} style={({ pressed }) => [...coverStyle, pressed && common.pressed]}>{face}</Pressable>
    : <View style={coverStyle}>{face}</View>;
}

export function ExhibitCard({ section, onPress, viewing = false }: {
  section: ExhibitProgress;
  onPress?: () => void;
  viewing?: boolean;
}) {
  const { width } = useWindowDimensions();
  const compact = viewing && width < 400;
  const { id, title, lock, earned, completed, total } = section;
  const tone = tones[earned ? 'mint' : section.color];
  const status = earned ? (viewing ? '✓ Здобуто' : '✓ Пройдено')
    : viewing ? 'Ще не здобуто' : lock ? 'Розділ закрито' : `${completed} із ${total}`;
  const caption = lock && !viewing ? `До відкриття · ${lock.completed} із ${exhibitUnlockCount}` : undefined;
  const cardStyle = [styles.card, { backgroundColor: tone.paper, borderColor: tone.art },
    viewing && styles.collectedCard, compact && styles.compactCollectedCard, viewing && earned && styles.collectedEarned];
  const content = <>
    <View style={[styles.cardArtStrip, { backgroundColor: tone.art }, viewing && styles.collectedArt, compact && styles.compactCollectedArt]}>
      <Image accessible={false} source={art[id]} style={[styles.thumbnail, viewing && styles.collectedThumbnail, compact && styles.compactCollectedArt, !earned && (viewing || lock) && styles.lockedArt]} />
      {!earned && (viewing || lock) && <View aria-hidden style={[styles.lock, { backgroundColor: tone.dark }, viewing && styles.collectedLock]}>
        <SectionLockIcon size={13} color={colors.white} />
      </View>}
    </View>
    <View style={viewing ? styles.collectedCopy : styles.cardCopy}>
      <View style={compact && styles.compactCollectedTitleSlot}>
        <Text style={[styles.cardTitle, viewing && styles.collectedTitle, compact && styles.compactCollectedTitle]}>{title}</Text>
      </View>
      <Text style={[styles.cardStatus, { color: tone.dark }, viewing && styles.collectedStatus]}>{status}</Text>
      {caption && <Text style={[styles.cardStatus, { color: tone.dark }]}>{caption}</Text>}
      {(!viewing || !earned) && <View style={[styles.cardMeter, viewing && styles.collectedMeter]}>
        <StampMeter completed={caption && lock ? lock.completed : completed}
          total={caption ? exhibitUnlockCount : total} accent={tone.dark} />
      </View>}
    </View>
  </>;

  return onPress ? <Pressable accessibilityRole="button" accessibilityLabel={[title, status, caption].filter(Boolean).join('. ')}
    accessibilityHint={viewing ? 'Збільшити експонат' : undefined} onPress={onPress} style={({ pressed }) => [...cardStyle, pressed && common.pressed]}>{content}</Pressable>
    : <View style={cardStyle}>{content}</View>;
}

export function ExhibitionHall({ exhibition }: { exhibition: VowelExhibition }) {
  const artwork = exhibitionArt[exhibition.id];
  return <View style={styles.hall}>
    <Text accessibilityRole="header" style={styles.hallTitle}>Повна виставка</Text>
    <Image source={artwork.hall} accessibilityLabel={`Зал виставки «${exhibition.title}»`}
      style={[styles.hallArt, { aspectRatio: artwork.hallAspectRatio ?? 1.5 }]} contentFit="cover" />
  </View>;
}

export function ExhibitPopup({ section, onClose, onOpenExhibition, workshopRank, fragments }: {
  section: ExhibitProgress;
  onClose: () => void;
  onOpenExhibition?: () => void;
  workshopRank?: WorkshopRank;
  fragments?: FragmentAwards;
}) {
  const [showRank, setShowRank] = useState(false);
  const reduceMotion = useReduceMotion();
  const rank = showRank ? workshopRank : undefined;
  const openRank = workshopRank && !showRank ? () => setShowRank(true) : undefined;
  const title = rank ? workshopRankRewardTitle : onOpenExhibition ? 'Експонат здобуто!' : section.title;
  const primary = openRank ? { label: 'Переглянути звання →', onPress: openRank }
    : onOpenExhibition ? { label: 'До виставки', onPress: onOpenExhibition }
    : { label: 'Закрити', onPress: onClose };
  return <AlbumPopup title={title} titleAboveArtwork={!rank && section.earned}
    artwork={rank ? <WorkshopRankArtwork rank={rank} reduceMotion={reduceMotion} /> : <View style={styles.popupArt}>
      {onOpenExhibition && [styles.confettiOne, styles.confettiTwo, styles.confettiThree, styles.confettiFour].map((style, index) =>
        <View key={index} aria-hidden style={[styles.confetti, style]} />)}
      <Image accessible={false} source={art[section.id]} style={[styles.largeArt, !section.earned && styles.lockedArt]} />
    </View>}
    primary={primary} dismissLabel={rank ? 'До сітки' : undefined} onClose={openRank ?? onClose}>
    {rank ? <WorkshopRankCaption rank={rank} /> : <>
      {onOpenExhibition && <Text style={styles.popupName}>{section.title}</Text>}
      <FragmentReward fragments={fragments} />
      {!section.earned && <>
        <Text style={styles.popupStatus}>Ще не здобуто</Text>
        <Text style={styles.popupRequirement}>Розв’яжи всі кросворди цього розділу, щоб здобути експонат.</Text>
      </>}
      <Text style={styles.popupCount}>{!section.earned && 'Розв’язано '}{section.completed} із {section.total} кросвордів</Text>
      {section.lock && <Text style={[styles.popupRequirement, styles.popupLocked]}>
        Розділ відкриється після {exhibitUnlockCount} розв’язаних кросвордів {section.lock.eitherStarter
          ? 'в одному з двох стартових розділів.'
          : <>у розділі <Text style={common.strong}>«{section.lock.title}»</Text>.</>}
      </Text>}
    </>}
  </AlbumPopup>;
}

const styles = StyleSheet.create({
  cover: { minHeight: 128, flexDirection: 'row', alignItems: 'center', overflow: 'hidden', borderRadius: 18 },
  coverCopy: { flex: 1, padding: 15, gap: 8, minWidth: 0, zIndex: 1 },
  coverTitle: { color: '#FFF3DA', fontSize: 24, fontWeight: '900', letterSpacing: -0.5 },
  coverMeta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  coverCount: { color: '#38254A', backgroundColor: '#FFE8A5', borderRadius: 8, paddingHorizontal: 7, paddingVertical: 4, fontSize: 12, fontWeight: '900' },
  coverArrow: { color: '#FFF3DA', fontSize: 18, fontWeight: '900' },
  compactCoverCopy: { padding: 12, gap: 6 },
  compactCoverTitle: { fontSize: 20, lineHeight: 24 },
  compactCoverMeta: { gap: 4 },
  compactCoverCount: { fontSize: 11 },
  coverArt: { width: '40%', alignSelf: 'stretch', minHeight: 128, borderRadius: 14 },
  card: { flexDirection: 'row', minHeight: 86, borderRadius: 12, borderWidth: 1, overflow: 'hidden' },
  cardArtStrip: { width: 78, justifyContent: 'center', alignItems: 'center' },
  thumbnail: { width: 60, height: 60, borderRadius: 9 },
  lockedArt: { opacity: 0.65 },
  lock: { position: 'absolute', bottom: 9, right: 5, width: 23, height: 23, borderRadius: 12,
    borderColor: colors.white, borderWidth: 1, justifyContent: 'center', alignItems: 'center' },
  cardCopy: { flex: 1, minWidth: 0, justifyContent: 'center', gap: 3, paddingVertical: 9, paddingHorizontal: 10 },
  cardTitle: { color: colors.ink, fontSize: 16, fontWeight: '900' },
  cardStatus: { fontSize: 13, fontWeight: '700' },
  cardMeter: { marginTop: 5 },
  collectedCard: { width: '49%', minHeight: 142, flexDirection: 'column', alignItems: 'center',
    gap: 6, padding: 9, borderRadius: 13, borderColor: colors.border, backgroundColor: colors.white },
  compactCollectedCard: { gap: 4, paddingHorizontal: 6, paddingVertical: 8 },
  compactCollectedArt: { width: 60, height: 60 },
  compactCollectedTitleSlot: { alignSelf: 'stretch', minHeight: 32, justifyContent: 'center' },
  compactCollectedTitle: { fontSize: 13, lineHeight: 16 },
  collectedEarned: { borderColor: '#C7E1D1', backgroundColor: '#F2F8F1' },
  collectedArt: { width: 66, height: 66, backgroundColor: 'transparent' },
  collectedThumbnail: { width: 66, height: 66 },
  collectedLock: { bottom: 0, right: 0 },
  collectedCopy: { alignSelf: 'stretch', alignItems: 'center', gap: 3, minWidth: 0 },
  collectedTitle: { fontSize: 14, textAlign: 'center' },
  collectedStatus: { fontSize: 12, textAlign: 'center' },
  collectedMeter: { alignSelf: 'stretch', marginTop: 2 },
  hall: { gap: 10, marginTop: 4, padding: 12, borderRadius: 16, backgroundColor: tones.yellow.detail },
  hallTitle: { color: colors.ink, fontSize: 21, fontWeight: '900' },
  hallArt: { width: '100%', borderRadius: 12 },
  popupArt: { alignSelf: 'stretch', alignItems: 'center', paddingHorizontal: 28 },
  largeArt: { width: '100%', maxWidth: 216, aspectRatio: 1, borderRadius: 14 },
  confetti: { position: 'absolute', width: 9, height: 9, borderRadius: 2, backgroundColor: '#EBA828', transform: [{ rotate: '32deg' }] },
  confettiOne: { top: '22%', left: '6%' },
  confettiTwo: { top: '31%', right: '6%' },
  confettiThree: { bottom: '28%', left: '8%' },
  confettiFour: { bottom: '18%', right: '8%' },
  popupName: { color: colors.ink, fontSize: 23, fontWeight: '900', textAlign: 'center' },
  popupStatus: { color: colors.muted, fontSize: 14, fontWeight: '800', textAlign: 'center' },
  popupRequirement: { color: colors.ink, fontSize: 14, lineHeight: 19, textAlign: 'center' },
  popupLocked: { color: colors.muted, fontSize: 13 },
  popupCount: { color: tones.lilac.dark, fontSize: 14, fontWeight: '800', textAlign: 'center' },
});
