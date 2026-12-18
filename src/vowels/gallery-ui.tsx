import { Image } from 'expo-image';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AlbumPopup, SectionLockIcon, StampMeter } from '@/anagrams/album-ui';
import { colors, common, tones } from '@/crossword/design';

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
} satisfies Record<ExhibitId, number>;

const exhibitionArt = {
  'curious-inventions': {
    cover: art.airship,
    hall: require('../../assets/vowel-gallery/invention-hall.jpg'),
    color: '#482546',
  },
} satisfies Record<VowelExhibition['id'], { cover: number; hall: number; color: string }>;

const upcomingCover = require('../../assets/vowel-gallery/miniature-worlds.jpg');

export const galleryStyles = StyleSheet.create({
  title: { color: colors.ink, fontSize: 30, fontWeight: '900', letterSpacing: -0.8 },
  subtitle: { color: colors.muted, fontSize: 15, fontWeight: '700' },
  error: { color: '#9A303E', fontSize: 14 },
});

export function ExhibitionCover({ exhibition, earned = 0, onPress, upcoming = false }: {
  exhibition?: VowelExhibition;
  earned?: number;
  onPress?: () => void;
  upcoming?: boolean;
}) {
  if (!exhibition && !upcoming) return null;
  const title = exhibition?.title ?? 'Мініатюрні світи';
  const artwork = exhibition ? exhibitionArt[exhibition.id] : { cover: upcomingCover, color: '#233E5A' };
  const status = exhibition ? `${earned} із ${exhibition.exhibits.length} експонатів` : 'Згодом';
  const face = <>
    <View style={styles.coverCopy}>
      <Text accessibilityRole={onPress ? undefined : 'header'} style={styles.coverTitle}>{title}</Text>
      <View style={styles.coverMeta}>
        <Text style={[styles.coverCount, upcoming && styles.upcomingCount]}>{status}</Text>
        {onPress && <Text aria-hidden style={styles.coverArrow}>→</Text>}
      </View>
    </View>
    <Image accessible={false} source={artwork.cover} contentFit="cover" style={styles.coverArt} />
  </>;
  const coverStyle = [styles.cover, { backgroundColor: artwork.color }];

  return onPress ? <Pressable accessibilityRole="button" accessibilityLabel={`${title}. ${status}`}
    onPress={onPress} style={({ pressed }) => [...coverStyle, pressed && common.pressed]}>{face}</Pressable>
    : <View style={coverStyle}>{face}</View>;
}

export function ExhibitCard({ section, onPress, viewing = false }: {
  section: ExhibitProgress;
  onPress?: () => void;
  viewing?: boolean;
}) {
  const { id, title, lock, earned, completed, total } = section;
  const tone = tones[earned ? 'mint' : section.color];
  const status = earned ? (viewing ? '✓ Здобуто' : '✓ Пройдено')
    : viewing ? 'Ще не здобуто' : lock ? 'Розділ закрито' : `${completed} із ${total}`;
  const caption = lock && !viewing ? `До відкриття · ${lock.completed} із ${exhibitUnlockCount}` : undefined;
  const rowStyle = [styles.card, { backgroundColor: tone.paper, borderColor: tone.art }];
  const content = <>
    <View style={[styles.cardArtStrip, { backgroundColor: tone.art }]}>
      <Image accessible={false} source={art[id]} style={[styles.thumbnail, !earned && (viewing || lock) && styles.lockedArt]} />
      {!earned && (viewing || lock) && <View aria-hidden style={[styles.lock, { backgroundColor: tone.dark }]}>
        <SectionLockIcon size={13} color={colors.white} />
      </View>}
    </View>
    <View style={styles.cardCopy}>
      <Text style={styles.cardTitle}>{title}</Text>
      <Text style={[styles.cardStatus, { color: tone.dark }]}>{status}</Text>
      {caption && <Text style={[styles.cardStatus, { color: tone.dark }]}>{caption}</Text>}
      <View style={styles.cardMeter}>
        <StampMeter completed={caption && lock ? lock.completed : completed}
          total={caption ? exhibitUnlockCount : total} accent={tone.dark} />
      </View>
    </View>
  </>;

  return onPress ? <Pressable accessibilityRole="button" accessibilityLabel={[title, status, caption].filter(Boolean).join('. ')}
    onPress={onPress} style={({ pressed }) => [...rowStyle, pressed && common.pressed]}>{content}</Pressable>
    : <View style={rowStyle}>{content}</View>;
}

export function ExhibitionHall({ exhibition }: { exhibition: VowelExhibition }) {
  return <View style={styles.hall}>
    <Text accessibilityRole="header" style={styles.hallTitle}>Повна виставка</Text>
    <Image source={exhibitionArt[exhibition.id].hall} accessibilityLabel={`Зал виставки «${exhibition.title}»`}
      style={styles.hallArt} contentFit="cover" />
  </View>;
}

export function ExhibitPopup({ section, onClose, onOpenExhibition }: {
  section: ExhibitProgress;
  onClose: () => void;
  onOpenExhibition?: () => void;
}) {
  return <AlbumPopup title={onOpenExhibition ? 'Експонат здобуто!' : section.title} titleAboveArtwork
    artwork={<View style={styles.popupArt}>
      {onOpenExhibition && [styles.confettiOne, styles.confettiTwo, styles.confettiThree, styles.confettiFour].map((style, index) =>
        <View key={index} aria-hidden style={[styles.confetti, style]} />)}
      <Image accessible={false} source={art[section.id]} style={styles.largeArt} />
    </View>}
    primary={onOpenExhibition ? { label: 'До виставки', onPress: onOpenExhibition } : { label: 'Закрити', onPress: onClose }}
    onClose={onClose}>
    {onOpenExhibition && <Text style={styles.popupName}>{section.title}</Text>}
    <Text style={styles.popupCount}>{section.completed} із {section.total} кросвордів</Text>
  </AlbumPopup>;
}

const styles = StyleSheet.create({
  cover: { minHeight: 128, flexDirection: 'row', alignItems: 'center', overflow: 'hidden', borderRadius: 18 },
  coverCopy: { flex: 1, padding: 15, gap: 8, minWidth: 0, zIndex: 1 },
  coverTitle: { color: '#FFF3DA', fontSize: 24, fontWeight: '900', letterSpacing: -0.5 },
  coverMeta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 },
  coverCount: { color: '#38254A', backgroundColor: '#FFE8A5', borderRadius: 8, paddingHorizontal: 7, paddingVertical: 4, fontSize: 12, fontWeight: '900' },
  upcomingCount: { backgroundColor: '#EEE6F9' },
  coverArrow: { color: '#FFF3DA', fontSize: 18, fontWeight: '900' },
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
  hall: { gap: 10, marginTop: 4, padding: 12, borderRadius: 16, backgroundColor: tones.yellow.detail },
  hallTitle: { color: colors.ink, fontSize: 21, fontWeight: '900' },
  hallArt: { width: '100%', aspectRatio: 1.5, borderRadius: 12 },
  popupArt: { alignSelf: 'stretch', alignItems: 'center', paddingHorizontal: 28 },
  largeArt: { width: '100%', maxWidth: 216, aspectRatio: 1, borderRadius: 14 },
  confetti: { position: 'absolute', width: 9, height: 9, borderRadius: 2, backgroundColor: '#EBA828', transform: [{ rotate: '32deg' }] },
  confettiOne: { top: '22%', left: '6%' },
  confettiTwo: { top: '31%', right: '6%' },
  confettiThree: { bottom: '28%', left: '8%' },
  confettiFour: { bottom: '18%', right: '8%' },
  popupName: { color: colors.ink, fontSize: 23, fontWeight: '900', textAlign: 'center' },
  popupCount: { color: tones.lilac.dark, fontSize: 14, fontWeight: '800', textAlign: 'center' },
});
