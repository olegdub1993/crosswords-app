import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { AchievementPage } from '@/crossword/achievement-page';
import { colors, common } from '@/crossword/design';
import { collectedMonths, fragmentCount, illustrationProgress, welcomeDuration, welcomeGoal, welcomeProgress } from '@/crossword/monthly';
import { illustrations, MonthlyPicture, welcomeArt, type PictureId } from '@/crossword/monthly-art';
import { useProgress } from '@/crossword/progress';
import { useLocalDate } from '@/crossword/use-weekly-schedule';

export default function IllustrationsScreen() {
  const { from } = useLocalSearchParams<{ from?: string }>();
  const { illustrationDays, welcome } = useProgress();
  const date = useLocalDate();
  const intro = welcomeProgress(welcome, date);
  const showIntro = intro?.featured;
  const month = date.getMonth();
  const art = illustrations[month];
  const { key, count, today, complete } = illustrationProgress(illustrationDays, date);
  type GalleryItem = { id: PictureId; title: string; caption: string };
  const past: GalleryItem[] = collectedMonths(illustrationDays).filter(id => id !== key).map(id => {
    const index = Number(id.slice(5)) - 1;
    const item = illustrations[index];
    return { id: index, title: item.title, caption: item.month + ' ' + id.slice(0, 4) };
  });
  if (intro?.complete && !showIntro) past.push({ id: 'welcome', title: welcomeArt.title, caption: 'Вітальна ілюстрація' });
  const [selected, setSelected] = useState<GalleryItem>();
  const close = () => setSelected(undefined);
  const { height } = useWindowDimensions();
  const daysLeft = new Date(date.getFullYear(), month + 1, 0).getDate() - date.getDate();
  const canFinish = count + daysLeft + (today ? 0 : 1) >= fragmentCount;
  const remaining = fragmentCount - count;
  const unit = remaining === 1 ? 'день' : remaining >= 2 && remaining <= 4 ? 'дні' : 'днів';
  const event = complete ? 'Наступна ілюстрація з’явиться першого числа нового місяця.'
    : today ? '✓ Фрагмент за сьогодні відкрито.' : 'Сьогодні можна відкрити один фрагмент.';

  return <AchievementPage title={showIntro || intro?.complete ? 'Ілюстрації' : 'Ілюстрація місяця'} fromHome={from === 'home'}>
    {showIntro && <>
      <View style={[styles.frame, styles.intro]}>
        <MonthlyPicture month="welcome" count={intro.count} />
        <View style={styles.legend}>
          <Text style={styles.month}>{intro.complete ? welcomeArt.title : `День ${intro.dayNumber} із ${welcomeDuration}`}</Text>
          <Text style={styles.count}>{intro.complete ? '✓ Зібрано' : `${intro.count} із ${welcomeGoal} фрагментів`}</Text>
        </View>
      </View>
      <View style={styles.copy}>
        <Text accessibilityRole="header" style={styles.heading}>Вітальна ілюстрація</Text>
        <Text style={styles.body}>{intro.complete ? `«${welcomeArt.title}» тепер у твоїй колекції назавжди.`
          : 'Збери картину за 5 із перших 7 днів. Щодня перша розв’язана сітка в будь-якому режимі відкриває один фрагмент.'}</Text>
        {!intro.complete && <Text style={styles.event}>{intro.today ? '✓ Фрагмент за сьогодні відкрито.' : 'Розв’яжи сітку сьогодні, щоб відкрити фрагмент.'}</Text>}
      </View>
    </>}
    {showIntro && <Text accessibilityRole="header" style={styles.heading}>Ілюстрація місяця</Text>}
    {intro?.pending ? <View style={styles.copy}>
      <Text style={styles.body}>Перша місячна картина з’явиться {new Date(date.getFullYear(), month + 1, 1).toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' })}. У тебе буде цілий місяць, щоб зібрати 20 фрагментів.</Text>
    </View> : <>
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
      <Text style={styles.event}>{showIntro && !intro.complete ? 'Одна сітка зараховується одразу для обох картин.' : event}{today && !complete && canFinish && ` До повної картини ще ${remaining} ${unit} гри.`}</Text>
    </>}
    <Pressable accessibilityRole="button" onPress={() => router.dismissTo(from === 'home' ? '/' : '/achievements')}
      style={({ pressed }) => [common.button, pressed && common.pressed]}>
      <Text style={common.buttonText}>{from === 'home' ? 'На головну' : 'До досягнень'}</Text>
    </Pressable>
    {past.length > 0 && <>
      <Text accessibilityRole="header" style={styles.heading}>Зібрані ілюстрації</Text>
      <View style={styles.gallery}>
        {past.map(item => (
          <Pressable key={item.caption} accessibilityRole="button" onPress={() => setSelected(item)}
            style={({ pressed }) => [styles.item, pressed && common.pressed]}>
            <MonthlyPicture month={item.id} />
            <Text style={styles.itemName}>{item.title}</Text>
            <Text style={styles.caption}>{item.caption}</Text>
          </Pressable>
        ))}
      </View>
    </>}
    {selected && <Modal transparent animationType="fade" onRequestClose={close}>
      <View style={styles.backdrop}>
        <View accessibilityViewIsModal onAccessibilityEscape={close} style={[styles.sheet, { maxHeight: height - 50 }]}>
          <ScrollView bounces={false} contentContainerStyle={styles.content}>
            <MonthlyPicture month={selected.id} />
            <Text accessibilityRole="header" style={styles.heading}>{selected.title}</Text>
            <Text style={styles.body}>{selected.caption}</Text>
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
  intro: { backgroundColor: '#204F41' },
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
