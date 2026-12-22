import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { findStampSection, isAnagramComplete, stampSketchPages, type AlbumSection, type AnagramWords } from '@/anagrams/album';
import { AlbumFrame, AnagramMiniGrid, SectionLockIcon, SectionLockNotice, Stamp, StampMeter, stampColors } from '@/anagrams/album-ui';
import { anagramGridSize } from '@/anagrams/data';
import { anagramChipReward } from '@/anagrams/progress';
import { formatChips } from '@/crossword/chip-economy';
import { ChipIcon } from '@/crossword/chip-wallet';
import { colors, common } from '@/crossword/design';
import { useProgress } from '@/crossword/progress';

export default function AnagramCollectionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { anagramWords, ready } = useProgress();
  const entry = findStampSection(id, anagramWords);

  function backToAlbum() {
    if (entry) {
      router.dismissTo({ pathname: '/anagrams/album/[id]', params: { id: entry.album.id } });
    } else {
      router.dismissTo('/anagrams');
    }
  }

  return <AlbumFrame backLabel="До колекції анаграм" onBack={backToAlbum}>
    {!ready ? <ActivityIndicator accessibilityLabel="Завантажуємо прогрес" color={colors.primary} />
      : entry ? <SectionContent section={entry.section} anagramWords={anagramWords} />
      : <Text accessibilityRole="header" style={styles.title}>Розділ не знайдено</Text>}
  </AlbumFrame>;
}

function SectionContent({ section, anagramWords }: { section: AlbumSection; anagramWords: AnagramWords }) {
  const { collection, completed, total, earned, lock } = section;
  const { drafts } = useProgress();
  const order = (id: string) => drafts[id]?.lastPlayed ?? (anagramWords[id]?.length ? 1 : 0);
  const next = lock ? undefined : collection.puzzles.filter(puzzle => !isAnagramComplete(puzzle, anagramWords))
    .sort((a, b) => order(b.id) - order(a.id))[0];
  return <>
    <View style={[styles.hero, lock && styles.lockedHero]}>
      <View style={styles.heroHeader}>
        <View style={styles.heroCopy}>
          <Text style={styles.sequence}>Розділ {collection.order}</Text>
          <Text accessibilityRole="header" style={styles.title}>{collection.title}</Text>
          {!lock && <>
            <Text style={styles.progressText}>{completed} із {total} сторінок{earned ? ' · Марку здобуто' : completed >= stampSketchPages ? ' · Ескіз відкрито' : ''}</Text>
            <StampMeter completed={completed} total={total} />
          </>}
        </View>
        <Stamp id={collection.id} completed={completed} total={total} size={68} locked={!!lock} />
      </View>
      {lock && <SectionLockNotice section={collection} lock={lock} embedded />}
    </View>
    {!lock && !earned && <Text style={styles.description}>Розв’яжи всі анаграми розділу, щоб здобути його марку.</Text>}
    {!lock && <View style={styles.reward}>
      <ChipIcon />
      <View style={styles.rowCopy}>
        <Text style={styles.rewardTitle}>+{formatChips(anagramChipReward)} за перше проходження</Text>
        <Text style={styles.rewardText}>Фішки можна витрачати на підказки в кросвордах.</Text>
      </View>
    </View>}
    <View style={styles.list}>
      {collection.puzzles.map((anagram, index) => {
        const solved = isAnagramComplete(anagram, anagramWords);
        const isNext = next?.id === anagram.id;
        const label = `Сторінка ${index + 1}`;
        const count = anagram.words.length;
        const detail = `${anagramGridSize(anagram)} · ${count} ${count === 1 ? 'слово' : count <= 4 ? 'слова' : 'слів'}`;
        const action = order(anagram.id) ? 'Продовжити' : completed ? 'Далі' : 'Почати';
        const status = solved ? 'Пройдено' : isNext ? action : '';
        return <Pressable key={anagram.id} accessibilityRole="button" disabled={!!lock}
          accessibilityLabel={[label, detail, status, lock && 'Розділ закрито'].filter(Boolean).join('. ')}
          onPress={() => router.push({ pathname: '/anagrams/[id]', params: { id: anagram.id } })}
          style={({ pressed }) => [styles.row, solved && styles.doneRow, isNext && styles.nextRow, pressed && common.pressed]}>
          <AnagramMiniGrid anagram={anagram} solved={solved} active={isNext} />
          <View style={styles.rowCopy}>
            <Text style={styles.rowTitle}>{label}</Text>
            <Text style={styles.rowDetail}>{detail}</Text>
          </View>
          {lock ? <SectionLockIcon /> : <Text aria-hidden style={[styles.rowStatus, solved && styles.doneStatus, isNext && styles.nextStatus]}>
            {solved ? '✓ Пройдено' : isNext ? action + ' →' : '›'}
          </Text>}
        </Pressable>;
      })}
    </View>
  </>;
}

const styles = StyleSheet.create({
  hero: { padding: 15, borderRadius: 18, backgroundColor: '#CDEBDB' },
  lockedHero: { gap: 8, backgroundColor: colors.primarySoft, borderWidth: 1, borderColor: colors.border },
  heroHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  heroCopy: { flex: 1, gap: 5 },
  sequence: { color: stampColors.forest, fontSize: 12, fontWeight: '700' },
  title: { color: stampColors.forest, fontSize: 28, fontWeight: '900', letterSpacing: -0.7 },
  progressText: { color: stampColors.forest, fontSize: 13, fontWeight: '800' },
  description: { color: colors.muted, fontSize: 14, lineHeight: 19 },
  reward: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 10, borderRadius: 12, borderWidth: 1, borderColor: '#EFDBAB', backgroundColor: '#FFF2CA' },
  rewardTitle: { fontSize: 13, color: '#60411F', fontWeight: '800' },
  rewardText: { fontSize: 11, color: '#66513A', fontWeight: '600' },
  list: { gap: 6 },
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 8, paddingVertical: 5, borderWidth: 1, borderRadius: 10, borderColor: colors.border, backgroundColor: colors.white },
  rowCopy: { flex: 1, gap: 3 },
  doneRow: { borderColor: '#CDDFD0', backgroundColor: '#F4F9F4' },
  nextRow: { borderColor: colors.primaryEdge, backgroundColor: colors.primarySoft },
  rowTitle: { color: colors.ink, fontSize: 14, fontWeight: '800' },
  rowDetail: { color: colors.muted, fontSize: 11, fontWeight: '600' },
  rowStatus: { color: colors.muted, fontSize: 12, fontWeight: '700', flexShrink: 1 },
  doneStatus: { color: stampColors.forest },
  nextStatus: { color: colors.primaryDark },
});
