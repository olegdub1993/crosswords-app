import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { AwardBadge, colors, common, Frame, IconButton, tones } from './design';
import { useProgress } from './progress';
import { cellKey, emptyProgress, findSolvedWords, isLetter, isPuzzleComplete, keyboard, type Cell, type Collection, type EarnedBadge, type Puzzle, puzzles, type Word } from './puzzles';

export function PuzzleGame({ puzzle, collection }: { puzzle: Puzzle; collection?: Collection }) {
  const { progress, visit, update, error } = useProgress();
  const { width, height } = useWindowDimensions();
  const saved = progress[puzzle.id] ?? emptyProgress;
  const [activeWord, setActiveWord] = useState(puzzle.words[0]);
  const [selected, setSelected] = useState(() => firstBlank(puzzle.words[0]));
  const [checked, setChecked] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [newBadge, setNewBadge] = useState<EarnedBadge>();
  const solvedWords = findSolvedWords(puzzle, saved);
  const done = solvedWords.length;
  const solvedCells = new Set(solvedWords.flatMap(word => word.cells));
  const won = isPuzzleComplete(puzzle, saved);
  useFocusEffect(useCallback(() => { visit(puzzle); }, [puzzle, visit]));
  const compact = height < 740;
  const cellSize = Math.floor(Math.min(
    (Math.min(width, 520) - 46) / puzzle.cols,
    (compact ? 263 : 317) / puzzle.rows,
    48,
  ));
  const palette = tones[puzzle.color];
  const length = activeWord.cells.length;
  const letterCount = length + (length === 1 ? ' літера' : length <= 4 ? ' літери' : ' літер');

  function firstBlank(word: Word) {
    return word.cells.find(key => !saved.letters[key]) ?? word.cells[0];
  }

  function activate(word: Word, key = firstBlank(word)) {
    setActiveWord(word);
    setSelected(key);
    setChecked([]);
    setMessage('');
  }

  function select(cell: Cell) {
    const alternate = cell.words.find(word => word.id !== activeWord.id);
    if (selected === cell.key && alternate) {
      activate(alternate, cell.key);
      return;
    }
    const current = cell.words.find(word => word.id === activeWord.id);
    activate(current ?? cell.words.find(word => word.direction === activeWord.direction) ?? cell.words[0], cell.key);
  }

  function page(step: number) {
    const index = puzzle.words.indexOf(activeWord);
    activate(puzzle.words[(index + step + puzzle.words.length) % puzzle.words.length]);
  }

  function enter(key: string, letter: string, reveal = false) {
    if (won) return;
    const locked = saved.revealed.includes(key);
    const updated = { ...saved.letters };
    if (!locked) {
      updated[key] = letter;
      const award = update(puzzle, { letters: updated, revealed: reveal ? [...saved.revealed, key] : saved.revealed });
      if (award) setNewBadge(award);
    }
    const index = activeWord.cells.indexOf(key);
    const next = activeWord.cells.slice(index + 1).find(cell => !saved.revealed.includes(cell));
    const blank = activeWord.cells.find(cell => !updated[cell]);
    setSelected(next ?? blank ?? key);
    setChecked([]);
    setMessage(reveal ? 'Літеру відкрито.' : '');
  }

  function erase() {
    if (won) return;
    const index = activeWord.cells.indexOf(selected);
    const before = activeWord.cells.slice(0, index).reverse().find(key => !saved.revealed.includes(key));
    const key = saved.letters[selected] && !saved.revealed.includes(selected) ? selected : before;
    if (!key) return;
    const letters = { ...saved.letters };
    delete letters[key];
    update(puzzle, { letters, revealed: saved.revealed });
    setSelected(key);
    setChecked([]);
    setMessage('');
  }

  function checkWord() {
    const incorrect = activeWord.cells.filter(key => saved.letters[key] && saved.letters[key] !== puzzle.cells[key].letter);
    setChecked(incorrect);
    setMessage(incorrect.length ? 'Перевір виділені літери.'
      : activeWord.cells.some(key => !saved.letters[key]) ? 'Допиши слово, щоб перевірити його.' : 'Слово розгадано!');
  }

  function revealLetter() {
    const incorrect = (key: string) => saved.letters[key] !== puzzle.cells[key].letter;
    const key = incorrect(selected) ? selected : activeWord.cells.find(incorrect);
    if (key) enter(key, puzzle.cells[key].letter, true);
    else setMessage('Це слово вже розгадано.');
  }

  useEffect(() => {
    if (Platform.OS !== 'web' || won) return;
    function onKey(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const letter = event.key.toUpperCase();
      if (isLetter(letter)) {
        event.preventDefault();
        enter(selected, letter);
      } else if (event.key === 'Backspace') {
        event.preventDefault();
        erase();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  function goBack() {
    if (router.canGoBack()) router.back();
    else if (collection) router.replace({ pathname: '/collection/[id]', params: { id: collection.id } });
    else router.replace('/');
  }

  const candidates = collection?.puzzles ?? puzzles;
  const nextPuzzle = candidates.slice(candidates.indexOf(puzzle) + 1).concat(candidates).find(next =>
    next.id !== puzzle.id && !isPuzzleComplete(next, progress[next.id]),
  );

  return <Frame>
    <ScrollView contentContainerStyle={[styles.screen, compact && { rowGap: 8 }]}>
      <View style={styles.header}>
        <IconButton label="Назад" icon="‹" onPress={goBack} />
        <View style={styles.headerText}>
          <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>{puzzle.title}</Text>
          <Text style={styles.category}>{puzzle.category}</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: palette.paper }]}>
          <Text style={[styles.badgeText, { color: palette.dark }]}>{done}/{puzzle.words.length}</Text>
        </View>
      </View>
      <View accessibilityRole="progressbar" accessibilityLabel="Розгадані слова"
        accessibilityValue={{ min: 0, now: done, max: puzzle.words.length }} style={styles.track}>
        {puzzle.words.map((word, index) => <View key={word.id} style={[styles.trackSegment, index < done && styles.filled]} />)}
      </View>
      <View style={styles.board} accessibilityLabel="Сітка кросворду">
        {Array.from({ length: puzzle.rows }, (_, row) =>
          <View key={row} style={styles.boardRow}>
            {Array.from({ length: puzzle.cols }, (_, col) => {
              const key = cellKey(row, col);
              const cell = puzzle.cells[key];
              const size = { width: cellSize - 3, height: cellSize - 3 };
              if (!cell) return <View key={key} style={[styles.block, size]} />;
              const active = !won && key === selected;
              const inWord = !won && activeWord.cells.includes(key);
              const wrong = checked.includes(key);
              const revealed = saved.revealed.includes(key);
              const solved = won || solvedCells.has(key);
              const letter = saved.letters[key];
              return <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected: active, disabled: won }}
                accessibilityLabel={`Рядок ${row + 1}, клітинка ${col + 1}${cell.number ? ', слово ' + cell.number : ''}, ${letter || 'порожньо'}`}
                accessibilityHint={solved ? 'Належить до розв’язаного слова' : undefined}
                disabled={won} onPress={() => select(cell)}
                style={[styles.cell, size, revealed && styles.revealed, inWord && styles.activeWord,
                  active && styles.activeCell, solved && styles.solvedCell, wrong && styles.wrongCell]}>
                {cell.number && <Text style={styles.number}>{cell.number}</Text>}
                <Text style={[styles.letter, { fontSize: Math.max(14, cellSize * 0.56) }]}>{letter}</Text>
              </Pressable>;
            })}
          </View>,
        )}
      </View>
      {won ? <View style={styles.win}>
        <Text style={styles.winStar}>✦</Text>
        <Text accessibilityRole="header" style={styles.winTitle}>Розгадано!</Text>
        <Text style={styles.winText}>Усі {puzzle.words.length} слів на своїх місцях.</Text>
        {newBadge && <View style={styles.winAward}>
          <Text accessibilityLiveRegion="polite" style={styles.winText}>Здобуто бейдж</Text>
          <AwardBadge badge={newBadge} large />
        </View>}
        <Pressable accessibilityRole="button"
          onPress={() => nextPuzzle ? router.replace({
            pathname: '/puzzle/[id]',
            params: { id: nextPuzzle.id, ...(collection && { fromCollection: collection.id }) },
          }) : goBack()}
          style={({ pressed }) => [common.button, pressed && common.pressed]}>
          <Text style={common.buttonText}>{nextPuzzle ? 'Наступний кросворд →' : collection ? 'До колекції →' : 'До кросвордів →'}</Text>
        </Pressable>
      </View> : <>
        <View style={styles.clue}>
          <IconButton label="Попереднє слово" icon="‹" onPress={() => page(-1)} style={styles.clueButton} />
          <View style={styles.clueBody}>
            <Text style={styles.direction}>{activeWord.number} {activeWord.direction === 'across' ? '→ По горизонталі' : '↓ По вертикалі'} · {letterCount}</Text>
            <Text accessibilityLiveRegion="polite" style={styles.clueText}>{activeWord.clue}</Text>
          </View>
          <IconButton label="Наступне слово" icon="›" onPress={() => page(1)} style={styles.clueButton} />
        </View>
        <View style={styles.tools}>
          <Pressable accessibilityRole="button" onPress={checkWord} style={({ pressed }) => [styles.tool, styles.check, pressed && common.pressed]}>
            <Text style={styles.toolText}>✓  Перевірити слово</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={revealLetter} style={({ pressed }) => [styles.tool, styles.hint, pressed && common.pressed]}>
            <Text style={styles.toolText}>✦  Відкрити літеру</Text>
          </Pressable>
        </View>
        <Text accessibilityLiveRegion="polite" style={styles.feedback}>{message}</Text>
        <View accessibilityLabel="Українська клавіатура" style={styles.keyboard}>
          {keyboard.map((keys, index) => <View key={keys} style={styles.keyRow}>
            {Array.from(keys, letter => <Key key={letter} label={letter} onPress={() => enter(selected, letter)} small={compact} />)}
            {index === 2 && <Key label="⌫" onPress={erase} erase small={compact} />}
          </View>)}
        </View>
      </>}
      {error && <Text accessibilityRole="alert" style={styles.feedback}>Не вдалося зберегти або відновити прогрес.</Text>}
    </ScrollView>
  </Frame>;
}

function Key({ label, onPress, erase, small }: { label: string; onPress: () => void; erase?: boolean; small: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={erase ? 'Стерти літеру' : label} onPress={onPress}
    style={({ pressed }) => [styles.key, small && { minHeight: 36 }, erase && styles.erase, pressed && common.pressed]}>
    <Text style={styles.keyText}>{label}</Text>
  </Pressable>;
}

const styles = StyleSheet.create({
  screen: { paddingHorizontal: 14, paddingTop: 9, paddingBottom: 15, rowGap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  headerText: { flex: 1, gap: 1 },
  title: { color: colors.ink, fontSize: 22, fontWeight: '900', letterSpacing: -0.55 },
  category: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  badge: { borderRadius: 13, paddingHorizontal: 12, paddingVertical: 9 },
  badgeText: { fontSize: 14, fontWeight: '900' },
  track: { flexDirection: 'row', height: 5, gap: 4, marginBottom: 1 },
  trackSegment: { flex: 1, backgroundColor: '#EADFF4', borderRadius: 4 },
  filled: { backgroundColor: colors.purple },
  board: { gap: 3, alignSelf: 'center', backgroundColor: colors.darkPurple, padding: 8, borderRadius: 16 },
  boardRow: { flexDirection: 'row', gap: 3 },
  block: { borderRadius: 4, backgroundColor: '#422B70' },
  cell: { backgroundColor: '#FFF9F0', borderRadius: 4, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'transparent' },
  activeWord: { backgroundColor: '#E4D4FF' },
  activeCell: { backgroundColor: colors.yellow, borderColor: '#E5A923' },
  solvedCell: { backgroundColor: '#AFE6BB' },
  wrongCell: { borderColor: '#AF3757', backgroundColor: '#FFD5DA' },
  revealed: { backgroundColor: '#BFF0D7' },
  number: { position: 'absolute', top: 0, left: 2, color: '#543965', fontSize: 9, fontWeight: '800', lineHeight: 11 },
  letter: { color: colors.ink, fontWeight: '900', marginTop: 3 },
  clue: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 15, backgroundColor: '#EDE3FF', paddingHorizontal: 6, paddingVertical: 8, minHeight: 67 },
  clueButton: { backgroundColor: '#F9F2FF', width: 34, height: 41, borderRadius: 10 },
  clueBody: { flex: 1, gap: 3 },
  direction: { color: '#6034A7', fontWeight: '900', fontSize: 11 },
  clueText: { color: colors.ink, fontSize: 15, fontWeight: '700', lineHeight: 19 },
  tools: { flexDirection: 'row', gap: 7 },
  tool: { flex: 1, minHeight: 42, alignItems: 'center', justifyContent: 'center', borderRadius: 11, paddingHorizontal: 6, paddingVertical: 6 },
  toolText: { color: colors.ink, fontSize: 12, fontWeight: '800', textAlign: 'center' },
  check: { backgroundColor: '#CBEFDC' },
  hint: { backgroundColor: '#FFE8A9' },
  feedback: { color: '#69487E', minHeight: 14, fontSize: 12, fontWeight: '700', textAlign: 'center', marginVertical: -4 },
  keyboard: { backgroundColor: '#ECE2F7', padding: 5, borderRadius: 13, rowGap: 5 },
  keyRow: { flexDirection: 'row', columnGap: 3 },
  key: { flex: 1, backgroundColor: colors.white, minHeight: 43, borderRadius: 5, borderBottomWidth: 2, borderBottomColor: '#D1BEDF', alignItems: 'center', justifyContent: 'center' },
  erase: { backgroundColor: '#D9C5F4', flex: 1.3 },
  keyText: { color: colors.ink, fontSize: 16, fontWeight: '900' },
  win: { backgroundColor: '#D4F2DF', borderRadius: 20, alignItems: 'center', gap: 9, padding: 17 },
  winStar: { color: colors.purple, fontSize: 29, lineHeight: 32 },
  winTitle: { color: colors.ink, fontSize: 30, fontWeight: '900', letterSpacing: -0.9 },
  winText: { color: '#315743', fontSize: 14, fontWeight: '700', marginBottom: 4 },
  winAward: { alignItems: 'center', marginBottom: 5 },
});
