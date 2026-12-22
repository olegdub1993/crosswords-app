import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AlbumFrame } from '@/anagrams/album-ui';
import { colors, common, tones } from '@/crossword/design';
import { useProgress } from '@/crossword/progress';
import { hasStarted, isPuzzleComplete } from '@/crossword/puzzles';
import { exhibitUnlockCount, exhibitionByExhibit, getExhibitionProgress } from '@/vowels/gallery';
import type { ExhibitId } from '@/vowels/gallery-catalog';
import { ExhibitCard, galleryStyles } from '@/vowels/gallery-ui';

export default function ExhibitScreen() {
  const { id } = useLocalSearchParams<{ id: ExhibitId }>();
  const exhibition = exhibitionByExhibit.get(id);
  const { progress, error } = useProgress();
  const section = exhibition && getExhibitionProgress(exhibition, progress).sections.find(item => item.id === id);
  const next = section?.puzzles.filter(puzzle => !isPuzzleComplete(puzzle, progress[puzzle.id]))
    .sort((a, b) => order(b.id) - order(a.id))[0];

  function order(id: string) {
    return hasStarted(progress[id]) ? progress[id].lastPlayed ?? 1 : 0;
  }

  function back() {
    if (exhibition) router.dismissTo({ pathname: '/vowels/exhibition/[id]', params: { id: exhibition.id } });
    else router.dismissTo('/vowels');
  }

  return <AlbumFrame backLabel="До виставки" onBack={back}>
    {section ? <>
      <ExhibitCard section={section} />
      {section.lock ? <Text style={styles.notice}>
        {section.lock.eitherStarter ? `Розв’яжи ${exhibitUnlockCount} кросвордів в одному з двох стартових розділів.`
          : <>Розв’яжи {exhibitUnlockCount} кросвордів у розділі <Text style={common.strong}>«{section.lock.title}»</Text>.</>}
      </Text> : !section.earned && <Text style={styles.notice}>Розв’яжи всі кросворди розділу, щоб здобути експонат.</Text>}
      {error && <Text accessibilityRole="alert" style={galleryStyles.error}>Не вдалося зберегти або відновити прогрес.</Text>}
      {section.puzzles.map(puzzle => {
        const saved = progress[puzzle.id];
        const solved = isPuzzleComplete(puzzle, saved);
        const status = solved ? 'Розв’язано' : section.lock ? 'Закрито' : hasStarted(saved) ? 'Розпочато' : '';
        const featured = !section.lock && puzzle.id === next?.id;
        const action = hasStarted(saved) ? 'Продовжити' : section.completed ? 'Далі' : 'Почати';
        return <Pressable key={puzzle.id} accessibilityRole="button" disabled={!!section.lock}
          accessibilityLabel={[puzzle.title, status, featured && action].filter(Boolean).join('. ')}
          onPress={() => router.push({ pathname: '/vowels/[id]', params: { id: puzzle.id } })}
          style={({ pressed }) => [styles.row, solved && styles.solved, featured && styles.featured, pressed && common.pressed]}>
          <View style={styles.copy}>
            <Text accessibilityRole="header" style={styles.name}>{puzzle.title}</Text>
            <Text style={styles.meta}>{puzzle.rows} × {puzzle.cols}{status ? ` · ${status}` : ''}</Text>
          </View>
          <Text aria-hidden style={styles.action}>{solved ? '✓' : featured ? action + ' →' : section.lock ? 'Закрито' : '›'}</Text>
        </Pressable>;
      })}
    </> : <Text accessibilityRole="header" style={galleryStyles.title}>Розділ не знайдено</Text>}
  </AlbumFrame>;
}

const styles = StyleSheet.create({
  notice: { color: colors.muted, fontSize: 14, lineHeight: 20 },
  row: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 11, borderRadius: 13,
    borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  solved: { backgroundColor: tones.mint.detail, borderColor: tones.mint.art },
  featured: { backgroundColor: tones.lilac.detail, borderColor: tones.lilac.art },
  copy: { flex: 1, minWidth: 0, gap: 2 },
  name: { color: colors.ink, fontSize: 16, fontWeight: '900' },
  meta: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  action: { color: colors.primaryDark, fontSize: 13, fontWeight: '900' },
});
