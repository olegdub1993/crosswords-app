import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { common } from './design';
import { fragmentCount, illustrationProgress } from './monthly';
import { useProgress } from './progress';

export const illustrations = [
  { month: 'Січень', title: 'Зимова казка', source: require('../../assets/monthly/01.jpg') },
  { month: 'Лютий', title: 'Вечір у книгарні', source: require('../../assets/monthly/02.jpg') },
  { month: 'Березень', title: 'Перші проліски', source: require('../../assets/monthly/03.jpg') },
  { month: 'Квітень', title: 'Квітучий сад', source: require('../../assets/monthly/04.jpg') },
  { month: 'Травень', title: 'Київські каштани', source: require('../../assets/monthly/05.jpg') },
  { month: 'Червень', title: 'Смугастий маяк', source: require('../../assets/monthly/06.jpg') },
  { month: 'Липень', title: 'Під вітрилами', source: require('../../assets/monthly/07.jpg') },
  { month: 'Серпень', title: 'Соняшникове поле', source: require('../../assets/monthly/08.jpg') },
  { month: 'Вересень', title: 'Над долиною', source: require('../../assets/monthly/09.jpg') },
  { month: 'Жовтень', title: 'Осінній трамвай', source: require('../../assets/monthly/10.jpg') },
  { month: 'Листопад', title: 'Кава біля вікна', source: require('../../assets/monthly/11.jpg') },
  { month: 'Грудень', title: 'Святкові вогні', source: require('../../assets/monthly/12.jpg') },
] as const;

// Reveal the same scattered pieces on every screen, including after a restart.
const order = [1, 3, 5, 8, 12, 13, 6, 9, 15, 17, 11, 14, 16, 7, 0, 18, 10, 2, 19, 4];
const rows = Array.from({ length: 4 }, (_, row) =>
  Array.from({ length: 5 }, (_, col) => order.indexOf(row * 5 + col)));

export function MonthlyPicture({ month, count = fragmentCount, small }: {
  month: number; count?: number; small?: boolean;
}) {
  return <View aria-hidden style={styles.picture}>
    {count > 0 && <Image source={illustrations[month].source} contentFit="cover" style={StyleSheet.absoluteFill} />}
    {count < fragmentCount && rows.map((row, i) => <View key={i} style={styles.row}>
      {row.map((index, j) => index < count ? <View key={index} style={styles.space} /> :
        <View key={index} style={[styles.piece, (i + j) % 2 === 1 && styles.alternate]}>
          <Text allowFontScaling={false} style={[styles.star, small && styles.smallStar]}>✦</Text>
        </View>)}
    </View>)}
  </View>;
}

export function MonthlyCard({ date, shelf = false }: { date: Date; shelf?: boolean }) {
  const { illustrationDays } = useProgress();
  const { count, complete, today } = illustrationProgress(illustrationDays, date);
  const compact = useWindowDimensions().width < 360;
  const month = date.getMonth();
  const title = shelf ? 'Ілюстрації місяця' : 'Ілюстрація місяця';
  const status = illustrations[month].month + ' · ' + (complete ? '✓ Зібрано' : count + ' із ' + fragmentCount + ' фрагментів');
  const hint = complete ? 'Переглянути картину' : today ? '✓ Фрагмент дня відкрито' : 'Розв’яжи одну сітку сьогодні';
  const thumb = <View style={[styles.thumb, shelf && styles.print, compact && styles.narrow]}>
    <MonthlyPicture month={month} count={count} small />
  </View>;
  return <Pressable accessibilityRole="button" accessibilityLabel={[title, status, ...(shelf ? [] : [hint])].join('. ')}
    onPress={() => router.push({ pathname: '/achievements/illustrations', params: { from: shelf ? 'awards' : 'home' } })}
    style={({ pressed }) => [styles.card, shelf && styles.shelf, compact && styles.compact, pressed && common.pressed]}>
    {!shelf && thumb}
    <View style={styles.copy}>
      <Text style={[styles.title, compact && styles.shortTitle, shelf && styles.ivory]}>{title}</Text>
      <Text style={[styles.caption, shelf && styles.light]}>{status}</Text>
      <View style={[styles.track, shelf && styles.dim]}>
        <View style={[styles.fill, shelf && styles.gold, { width: `${count * 100 / fragmentCount}%` }]} />
      </View>
      {!shelf && <Text style={styles.hint}>{hint}</Text>}
    </View>
    {shelf && thumb}
    <Text aria-hidden style={[styles.arrow, shelf && styles.ivory]}>›</Text>
  </Pressable>;
}

export function FragmentReward({ count }: { count?: number }) {
  if (!count) return null;
  return <Text style={styles.reward}>{count === fragmentCount
    ? '✓ Ілюстрацію місяця зібрано!' : `+1 фрагмент ілюстрації · ${count} із ${fragmentCount}`}</Text>;
}

const styles = StyleSheet.create({
  picture: { width: '100%', aspectRatio: 5 / 4, overflow: 'hidden', borderRadius: 9, backgroundColor: '#496283' },
  row: { flexDirection: 'row', flex: 1 },
  space: { flex: 1 },
  piece: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#496283',
    borderWidth: StyleSheet.hairlineWidth, borderColor: '#8296AF' },
  alternate: { backgroundColor: '#58708E' },
  star: { color: '#DDDCCB', fontSize: 19, includeFontPadding: false },
  smallStar: { fontSize: 8, lineHeight: 10 },
  card: { flexDirection: 'row', borderRadius: 18, alignItems: 'center', padding: 12, gap: 10, backgroundColor: '#DCE7FC' },
  shelf: { backgroundColor: '#263F65', paddingVertical: 15 },
  compact: { gap: 7, paddingHorizontal: 10 },
  thumb: { width: '30%', maxWidth: 119 },
  print: { width: '33%', transform: [{ rotate: '-4deg' }], borderRadius: 11, padding: 2, backgroundColor: '#FFF0CD' },
  narrow: { width: '28%' },
  copy: { flex: 1, gap: 5 },
  title: { fontWeight: '900', fontSize: 17, letterSpacing: -0.45, color: '#223F66' },
  shortTitle: { fontSize: 15 },
  caption: { fontWeight: '700', fontSize: 11.5, color: '#223F66' },
  hint: { fontSize: 12, lineHeight: 15, color: '#223F66', fontWeight: '600' },
  track: { height: 5, borderRadius: 3, backgroundColor: '#FFFFFFAD' },
  dim: { backgroundColor: '#FFFFFF40' },
  fill: { height: '100%', borderRadius: 3, backgroundColor: '#223F66' },
  gold: { backgroundColor: '#FFDA69' },
  ivory: { color: '#FFF9EA' },
  light: { color: '#DCE8FF' },
  arrow: { fontSize: 19, color: '#223F66', fontWeight: '900' },
  reward: { fontSize: 13, textAlign: 'center', fontWeight: '800', color: '#223F66', backgroundColor: '#DCE7FC',
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 9 },
});
