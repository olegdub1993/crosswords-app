import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { AchievementPage } from '@/crossword/achievement-page';
import { colors, common } from '@/crossword/design';
import { collectedMonths, fragmentCount, illustrationProgress } from '@/crossword/monthly';
import { illustrations, MonthlyPicture } from '@/crossword/monthly-art';
import { useProgress } from '@/crossword/progress';
import { useLocalDate } from '@/crossword/use-weekly-schedule';

export default function IllustrationsScreen() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  const { illustrationDays } = useProgress();
  const date = useLocalDate();
  const month = date.getMonth();
  const art = illustrations[month];
  const { key, count, today, complete } = illustrationProgress(illustrationDays, date);
  const past = collectedMonths(illustrationDays).filter(id => id !== key);
  const [selected, setSelected] = useState<{ month: number; year: string }>();
  const close = () => setSelected(undefined);
  const { height } = useWindowDimensions();
  const daysLeft = new Date(date.getFullYear(), month + 1, 0).getDate() - date.getDate();
  const canFinish = count + daysLeft + (today ? 0 : 1) >= fragmentCount;
  const remaining = fragmentCount - count;
  const unit = remaining === 1 ? 'день' : remaining >= 2 && remaining <= 4 ? 'дні' : 'днів';
  const event = complete ? 'Наступна ілюстрація з’явиться першого числа нового місяця.'
    : today ? '✓ Фрагмент за сьогодні відкрито.' : 'Сьогодні можна відкрити один фрагмент.';

  return <AchievementPage title="Ілюстрація місяця" fromHome={from === 'home'}>
    <View style={styles.frame}>
      <MonthlyPicture month={month} count={count} />
      <View style={styles.legend}>
        <Text style={styles.month}>{art.month} {date.getFullYear()}</Text>
        <Text style={styles.count}>{complete ? '✓ Зібрано' : count + ' із ' + fragmentCount}</Text>
      </View>
    </View>
    <View style={styles.copy}>
      <Text accessibilityRole="header" style={styles.heading}>{complete ? art.title : 'Таємна ілюстрація'}</Text>
      <Text style={styles.body}>{complete ? 'Картину додано до твоєї колекції. Вона залишиться в «Досягненнях».'
        : 'Перша розв’язана сітка дня в будь-якому режимі відкриває один фрагмент. Збери всі 20 за місяць. Пропущені дні не скидають прогрес.'}</Text>
      {!canFinish && <Text style={styles.body}>До кінця місяця вже не вистачить днів для повної картини. Першого числа з’явиться нова.</Text>}
    </View>
    <Text style={styles.event}>{event}{today && !complete && canFinish && ` До повної картини ще ${remaining} ${unit} гри.`}</Text>
    <Pressable accessibilityRole="button" onPress={() => router.dismissTo(from === 'home' ? '/' : '/achievements')}
      style={({ pressed }) => [common.button, pressed && common.pressed]}>
      <Text style={common.buttonText}>{from === 'home' ? 'На головну' : 'До досягнень'}</Text>
    </Pressable>
    {past.length > 0 && <>
      <Text accessibilityRole="header" style={styles.heading}>Зібрані ілюстрації</Text>
      <View style={styles.gallery}>
        {past.map(id => {
          const index = Number(id.slice(5)) - 1;
          const item = illustrations[index];
          return <Pressable key={id} accessibilityRole="button" onPress={() => setSelected({ month: index, year: id.slice(0, 4) })}
            style={({ pressed }) => [styles.item, pressed && common.pressed]}>
            <MonthlyPicture month={index} />
            <Text style={styles.itemName}>{item.title}</Text>
            <Text style={styles.caption}>{item.month} {id.slice(0, 4)}</Text>
          </Pressable>;
        })}
      </View>
    </>}
    {selected && <Modal transparent animationType="fade" onRequestClose={close}>
      <View style={styles.backdrop}>
        <View accessibilityViewIsModal onAccessibilityEscape={close} style={[styles.sheet, { maxHeight: height - 50 }]}>
          <ScrollView bounces={false} contentContainerStyle={styles.content}>
            <MonthlyPicture month={selected.month} />
            <Text accessibilityRole="header" style={styles.heading}>{illustrations[selected.month].title}</Text>
            <Text style={styles.body}>{illustrations[selected.month].month} {selected.year}</Text>
            <Pressable accessibilityRole="button" onPress={close} style={({ pressed }) => [common.button, pressed && common.pressed]}>
              <Text style={common.buttonText}>Закрити</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>}
  </AchievementPage>;
}

const styles = StyleSheet.create({
  frame: { backgroundColor: '#263F65', padding: 9, borderRadius: 18, gap: 13 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between', alignItems: 'center', margin: 4 },
  month: { fontSize: 19, fontWeight: '900', color: '#FFFAEB' },
  count: { backgroundColor: '#FFDF83', color: '#39301D', fontSize: 12, fontWeight: '900', paddingVertical: 5, paddingHorizontal: 8, borderRadius: 8 },
  heading: { fontSize: 20, fontWeight: '900', color: colors.ink, letterSpacing: -0.45 },
  copy: { gap: 7 },
  body: { fontSize: 14, lineHeight: 21, color: '#51495B', fontWeight: '500' },
  event: { color: colors.primary, backgroundColor: colors.primarySoft, fontSize: 13, fontWeight: '800', padding: 13, borderRadius: 13 },
  gallery: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 10 },
  item: { width: '48.5%', padding: 8, gap: 5, backgroundColor: colors.white, borderRadius: 14, borderColor: colors.border, borderWidth: 1 },
  itemName: { fontSize: 14, fontWeight: '900', color: colors.ink },
  caption: { fontSize: 12, fontWeight: '600', color: colors.muted },
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: '#261C3780' },
  sheet: { width: '100%', maxWidth: 480, borderRadius: 19, overflow: 'hidden', backgroundColor: colors.background },
  content: { gap: 10, padding: 14 },
});
