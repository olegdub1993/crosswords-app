import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, common } from './design';
import { getHintCost, type HintKind } from './hints';
import type { Progress } from './puzzles';

export type HintDialog = 'menu' | 'confirm-word';

const hintOptions = [
  { kind: 'random', title: 'Випадкова літера', description: 'Одна літера в поточному слові' },
  { kind: 'cell', title: 'Вибрана літера', description: 'Літера у виділеній клітинці' },
  { kind: 'word', title: 'Відкрити слово', description: 'Усі літери поточного слова' },
] as const;

const coinUnits = { 1: 'монета', 2: 'монети', 5: 'монет' } as const;

export function HintMenu({ dialog, progress, coins, revealable, selected, onClose, onChoose, onConfirm }: {
  dialog: HintDialog;
  progress: Progress;
  coins: number;
  revealable: string[];
  selected: string;
  onClose: () => void;
  onChoose: (kind: HintKind) => void;
  onConfirm: () => void;
}) {
  const wordCost = getHintCost('word', progress);
  return <Modal transparent animationType="fade" onRequestClose={onClose}>
    <View style={styles.backdrop}>
      <View accessibilityViewIsModal style={styles.sheet}>
        {dialog === 'confirm-word' ? <>
          <Text accessibilityRole="header" style={styles.title}>Відкрити слово?</Text>
          <Text style={styles.detail}>Усі літери поточного слова заповняться. Вартість — {wordCost} монет.</Text>
          <Pressable accessibilityRole="button" onPress={onConfirm}
            style={({ pressed }) => [common.button, pressed && common.pressed]}>
            <Text style={common.buttonText}>Відкрити за {wordCost} монет</Text>
          </Pressable>
        </> : <>
          <Text accessibilityRole="header" style={styles.title}>Підказка</Text>
          <Text style={styles.detail}>Баланс · {coins}</Text>
          {hintOptions.map(({ kind, title, description }) => {
            const cost = getHintCost(kind, progress);
            const price = cost ? `${cost} ${coinUnits[cost]}` : 'Безкоштовно';
            const hasCell = kind === 'cell' ? revealable.includes(selected) : revealable.length > 0;
            const disabled = !hasCell || coins < cost;
            return <Pressable key={kind} accessibilityRole="button" disabled={disabled}
              accessibilityState={{ disabled }} onPress={() => onChoose(kind)}
              style={({ pressed }) => [styles.option, disabled && styles.disabled, pressed && common.pressed]}>
              <View style={styles.optionText}>
                <Text style={styles.optionTitle}>{title}</Text>
                <Text style={styles.detail}>{description}</Text>
              </View>
              <Text style={styles.price}>{price}</Text>
            </Pressable>;
          })}
          {!revealable.length && <Text style={styles.detail}>Поточне слово вже розгадано.</Text>}
        </>}
        <Pressable accessibilityRole="button" onPress={onClose} style={styles.cancel}>
          <Text style={styles.cancelText}>Скасувати</Text>
        </Pressable>
      </View>
    </View>
  </Modal>;
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: '#261C3777' },
  sheet: { width: '100%', maxWidth: 420, borderRadius: 20, backgroundColor: colors.background, padding: 16, gap: 9 },
  title: { color: colors.ink, fontSize: 23, fontWeight: '900' },
  detail: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  option: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 12, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  optionText: { flex: 1, gap: 3 },
  optionTitle: { color: colors.ink, fontSize: 15, fontWeight: '800' },
  price: { color: colors.darkPurple, backgroundColor: colors.lavender, paddingHorizontal: 7, paddingVertical: 4, borderRadius: 8, fontSize: 12, fontWeight: '800' },
  disabled: { opacity: 0.5 },
  cancel: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  cancelText: { color: colors.darkPurple, fontSize: 15, fontWeight: '800' },
});
