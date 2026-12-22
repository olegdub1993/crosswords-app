import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { formatChips, type ChipWallet } from './chip-economy';
import { ChipOptions } from './chip-options';
import { ChipBalance, ChipWalletPanel } from './chip-wallet';
import { colors, common } from './design';
import { getHintOffer, type HintKind } from './hints';
import type { Progress } from './puzzles';

export type HintDialog = 'menu' | 'confirm-word' | 'wallet';

const hintOptions = [
  { kind: 'random', title: 'Іскра', description: 'Випадкова літера в поточному слові', paper: '#FFEDB8', ink: '#714900' },
  { kind: 'cell', title: 'Лупа', description: 'Літера у вибраній клітинці', paper: '#D9EFFF', ink: '#1E4466',
    icon: { ios: 'magnifyingglass', android: 'search', web: 'search' } },
  { kind: 'word', title: 'Ключ', description: 'Усі літери поточного слова', paper: '#E5D9FF', ink: '#56329A',
    icon: { ios: 'key', android: 'key', web: 'key' } },
] as const;

export function HintMenu({ dialog, progress, wallet, revealable, selected, onClose, onBack, onWallet, onChoose, onConfirm }: {
  dialog: HintDialog;
  progress: Progress;
  wallet: ChipWallet;
  revealable: string[];
  selected: string;
  onClose: () => void;
  onBack: () => void;
  onWallet: () => void;
  onChoose: (kind: HintKind) => void;
  onConfirm: () => void;
}) {
  const { height } = useWindowDimensions();
  const wordOffer = getHintOffer('word', progress, wallet);
  const needsChips = hintOptions.some(({ kind }) =>
    (kind === 'cell' ? revealable.includes(selected) : revealable.length > 0) && getHintOffer(kind, progress, wallet).cost > wallet.balance);
  const confirmLabel = wordOffer.usesStock ? 'Застосувати ключ' : 'Відкрити за ' + formatChips(wordOffer.cost);

  return <Modal transparent animationType="fade" onRequestClose={dialog === 'menu' ? onClose : onBack}>
    <View style={styles.backdrop}>
      <View accessibilityViewIsModal style={[styles.sheet, { maxHeight: height - 32 }]}>
        <ScrollView contentContainerStyle={styles.content} bounces={false} keyboardShouldPersistTaps="handled">
          {dialog === 'wallet' ? <ChipWalletPanel onOpenShop={() => {
            onClose();
            router.push('/shop');
          }} /> : <>
            <View style={styles.heading}>
              <Text accessibilityRole="header" style={styles.title}>{dialog === 'confirm-word' ? 'Відкрити слово?' : 'Підказки'}</Text>
              <ChipBalance balance={wallet.balance} />
            </View>
            {dialog === 'confirm-word' ? <>
              <Text style={styles.detail}>Ключ заповнить усі клітинки поточного слова.</Text>
              <Pressable accessibilityRole="button" disabled={wallet.balance < wordOffer.cost} onPress={onConfirm}
                style={({ pressed }) => [common.button, (pressed || wallet.balance < wordOffer.cost) && common.pressed]}>
                <Text style={common.buttonText}>{confirmLabel}</Text>
              </Pressable>
            </> : <>
              <Pressable accessibilityRole="button" onPress={onWallet}
                style={({ pressed }) => [styles.walletLink, pressed && common.pressed]}>
                <Text style={styles.walletText}>Фішки й серія</Text>
                <Text aria-hidden style={styles.arrow}>›</Text>
              </Pressable>
              {hintOptions.map(option => {
                const { kind, title, description, paper, ink } = option;
                const { cost, free, usesStock } = getHintOffer(kind, progress, wallet);
                const action = free ? 'Безкоштовно' : usesStock ? 'Застосувати' : formatChips(cost);
                const hasCell = kind === 'cell' ? revealable.includes(selected) : revealable.length > 0;
                const disabled = !hasCell || wallet.balance < cost;
                return <Pressable key={kind} accessibilityRole="button" accessibilityState={{ disabled }}
                  accessibilityLabel={[title, description, action].join('. ')} disabled={disabled} onPress={() => onChoose(kind)}
                  style={({ pressed }) => [styles.option, disabled && styles.disabled, pressed && common.pressed]}>
                  <View aria-hidden style={[styles.optionIcon, { backgroundColor: paper }]}>
                    {'icon' in option ? <SymbolView name={option.icon} size={19} tintColor={ink} />
                      : <Text style={[styles.spark, { color: ink }]}>✦</Text>}
                  </View>
                  <View style={styles.optionText}>
                    <Text style={styles.optionTitle}>{title}</Text>
                    <Text style={styles.detail}>{description}</Text>
                    {!free && wallet.hints[kind] > 0 && <Text style={styles.stock}>У запасі · {wallet.hints[kind]}</Text>}
                  </View>
                  <Text style={[styles.price, free && styles.free]}>{action}</Text>
                </Pressable>;
              })}
              {needsChips && <ChipOptions onLeave={onClose} />}
              {!revealable.length && <Text style={styles.detail}>Поточне слово вже розгадано.</Text>}
            </>}
          </>}
          <Pressable accessibilityRole="button" onPress={dialog === 'menu' ? onClose : onBack}
            style={({ pressed }) => [styles.cancel, pressed && common.pressed]}>
            <Text style={styles.cancelText}>{dialog === 'menu' ? 'До кросворда' : 'До підказок'}</Text>
          </Pressable>
        </ScrollView>
      </View>
    </View>
  </Modal>;
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: '#261C3777' },
  sheet: { width: '100%', maxWidth: 420, borderRadius: 20, backgroundColor: colors.background, overflow: 'hidden' },
  content: { padding: 14, gap: 8 },
  heading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 2 },
  title: { color: colors.ink, fontSize: 23, fontWeight: '900', flexShrink: 1 },
  detail: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  walletLink: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44, paddingHorizontal: 10, borderRadius: 11, marginBottom: 2, backgroundColor: colors.primarySoft },
  walletText: { color: colors.primaryDark, fontSize: 13, fontWeight: '800' },
  arrow: { color: colors.primaryDark, fontSize: 22, fontWeight: '700' },
  option: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 8, padding: 8, borderRadius: 12, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border },
  optionIcon: { width: 34, height: 34, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  spark: { fontSize: 22, lineHeight: 26, fontWeight: '900' },
  optionText: { flex: 1, minWidth: 0, gap: 2 },
  optionTitle: { color: colors.ink, fontSize: 15, fontWeight: '800' },
  stock: { color: '#214A37', fontSize: 11, fontWeight: '800' },
  price: { color: colors.primaryDark, backgroundColor: colors.primarySoft, paddingHorizontal: 6, paddingVertical: 4, borderRadius: 8, fontSize: 11, fontWeight: '800', flexShrink: 1 },
  free: { backgroundColor: '#DAF4E5', color: '#214A37' },
  disabled: { backgroundColor: colors.background, opacity: 0.68 },
  cancel: { minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 11, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white, marginTop: 3 },
  cancelText: { color: colors.primaryDark, fontSize: 14, fontWeight: '800' },
});
