import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View, ScrollView } from 'react-native';

import { colors, common, tones } from './design';
import { useProgress } from './progress';

export function ModeTutorial({ mode }: { mode: 'anagrams' | 'vowels' }) {
  const { finishTutorial } = useProgress();
  const [answer, setAnswer] = useState('');
  const [wrong, setWrong] = useState(false);
  const anagram = mode === 'anagrams';
  const tint = anagram ? tones.mint : tones.sky;
  const target = 'ЛІС';
  const done = answer === target;
  const close = () => finishTutorial(mode);
  function pick(letter: string) {
    const correct = target[answer.length] === letter;
    setWrong(!correct);
    if (correct) setAnswer(answer + letter);
  }

  return <Modal transparent animationType="fade" onRequestClose={close}>
    <View style={styles.shade}>
      <ScrollView style={styles.panel} contentContainerStyle={styles.content} bounces={false}>
        <Text accessibilityRole="header" style={styles.title}>{anagram ? 'Анаграми' : 'Додай голосні'}</Text>
        <Text style={styles.copy}>{anagram
          ? 'Обери слово в сітці й склади його з плиток. Спробуй скласти «ЛІС».'
          : 'У підказці лише приголосні. Введи слово повністю. Спробуй перетворити «ЛС» на «ЛІС».'}</Text>
        <View style={[styles.board, { backgroundColor: tint.dark }]}>
          {!anagram && <Text style={styles.clue}>ЛС →</Text>}
          {Array.from(target, (_, index) => <Text key={index} style={[styles.cell,
            { backgroundColor: answer[index] ? tones.mint.paper : index === answer.length ? colors.yellow : colors.white }]}>
            {answer[index] ?? ''}
          </Text>)}
        </View>
        <View style={styles.keys}>
          {Array.from(anagram ? 'СЛІ' : 'ІСЛА', letter => {
            const used = anagram && answer.includes(letter);
            return <Pressable key={letter} accessibilityRole="button" disabled={used || done} onPress={() => pick(letter)}
              style={({ pressed }) => [styles.key, { backgroundColor: anagram ? tones.yellow.paper : tint.paper },
                pressed && common.pressed, used && { opacity: 0.25 }]}>
              <Text style={styles.letter}>{letter}</Text>
            </Pressable>;
          })}
        </View>
        <Text accessibilityLiveRegion="polite" style={styles.copy}>{done
          ? anagram ? 'Готово! У грі торкнись поставленої літери, щоб повернути її в набір.' : 'Готово! Правильні слова стануть зеленими.'
          : wrong ? 'Спробуй літеру «' + target[answer.length] + '».' : 'Натискай літери по черзі.'}</Text>
        <Pressable accessibilityRole="button" onPress={close} style={done ? common.button : styles.skip}>
          <Text style={done ? common.buttonText : common.strong}>{done ? 'До гри →' : 'Пропустити навчання'}</Text>
        </Pressable>
      </ScrollView>
    </View>
  </Modal>;
}

const styles = StyleSheet.create({
  shade: { flex: 1, backgroundColor: '#21193488', alignItems: 'center', justifyContent: 'center', padding: 18 },
  panel: { flexGrow: 0, width: '100%', maxWidth: 370, backgroundColor: colors.background, borderRadius: 22 },
  content: { gap: 14, padding: 18 },
  title: { fontSize: 23, fontWeight: '900', color: colors.ink, textAlign: 'center' },
  copy: { fontSize: 15, lineHeight: 21, color: colors.ink, textAlign: 'center' },
  board: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', padding: 12, borderRadius: 14, gap: 5 },
  clue: { color: colors.white, fontSize: 18, marginRight: 6, fontWeight: '800' },
  cell: { width: 42, lineHeight: 44, height: 44, textAlign: 'center', fontWeight: '900', fontSize: 23, color: colors.ink, borderRadius: 6 },
  keys: { flexDirection: 'row', gap: 8, justifyContent: 'center' },
  key: { width: 48, height: 48, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  letter: { fontSize: 20, fontWeight: '900', color: colors.ink },
  skip: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
