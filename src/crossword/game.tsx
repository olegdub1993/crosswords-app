import { router, useFocusEffect } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { type ComponentRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { formatChips } from './chip-economy';
import { ChipBalance } from './chip-wallet';
import { colors, common, Frame, IconButton } from './design';
import { HintMenu, type HintDialog } from './hint-menu';
import { getRevealableCells, type HintKind } from './hints';
import { type PuzzleAwards, useProgress } from './progress';
import { PuzzleResult } from './puzzle-result';
import { cellKey, emptyProgress, findSolvedWords, formatLetterCount, isLetter, isPuzzleComplete, keyboard, type Cell, type Collection, type League, type Puzzle, type VowelPuzzle, vowelModeTitle, vowelPuzzles, type Word } from './puzzles';

const boardPadding = 8;
const cellGap = 3;
const screenBottomPadding = 15;
const boardInset = 2 * boardPadding - cellGap;
const minOverviewCellSize = 24;
const pulseRise = 95;
const pulseFall = 165;
const pulseStep = 28;
const lastPulseStep = 8;
const AnimatedCell = Animated.createAnimatedComponent(Pressable);

type PuzzleGameProps =
  | { puzzle: Puzzle; collection?: Collection; league: League }
  | { puzzle: VowelPuzzle; collection?: never; league?: never };

export function PuzzleGame({ puzzle, collection, league }: PuzzleGameProps) {
  const { progress, visit, updateLetter, reveal, error, chipWallet } = useProgress();
  const { width, height } = useWindowDimensions();
  const saved = progress[puzzle.id] ?? emptyProgress;
  const solvedWords = useMemo(() => findSolvedWords(puzzle, saved), [puzzle, saved]);
  const solvedCells = new Set(solvedWords.flatMap(word => word.cells));
  const lockedCells = new Set([...saved.revealed, ...solvedCells]);
  const [activeWord, setActiveWord] = useState(puzzle.words[0]);
  const [selected, setSelected] = useState(() => firstEditableCell(puzzle.words[0]));
  const [message, setMessage] = useState('');
  const [hintDialog, setHintDialog] = useState<HintDialog | null>(null);
  const hintApplied = useRef(false);
  const [awards, setAwards] = useState<PuzzleAwards>();
  const [resultMode, setResultMode] = useState<'celebrate' | 'review' | null>(null);
  const [reduceMotion, setReduceMotion] = useState(true);
  const [cellScales] = useState(() => Object.fromEntries(
    Object.keys(puzzle.cells).map(key => [key, new Animated.Value(1)]),
  ));
  const previousSolvedWords = useRef(solvedWords);
  const stopPulse = useRef<() => void>(null);
  const [zoomed, setZoomed] = useState(false);
  const vertical = useRef<ComponentRef<typeof ScrollView>>(null);
  const horizontal = useRef<ComponentRef<typeof ScrollView>>(null);
  const [boardTop, setBoardTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(0);
  const offsets = useRef({ x: 0, y: 0 });
  const done = solvedWords.length;
  const won = isPuzzleComplete(puzzle, saved);
  useFocusEffect(useCallback(() => { visit(puzzle); }, [puzzle, visit]));
  const compact = height < 740;
  const viewportWidth = Math.min(width, 520) - 28;
  const widthCellSize = Math.min(48, Math.floor((viewportWidth - boardInset) / puzzle.cols));
  const heightCellSize = viewportHeight && boardTop
    ? Math.floor((viewportHeight - boardTop - screenBottomPadding - boardInset) / puzzle.rows)
    : widthCellSize;
  const overviewSize = Math.min(widthCellSize, Math.max(minOverviewCellSize, heightCellSize));
  const cellSize = zoomed ? Math.max(40, widthCellSize) : overviewSize;
  const letterCount = formatLetterCount(activeWord.cells.length);

  useEffect(() => {
    let active = true;
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    AccessibilityInfo.isReduceMotionEnabled().then(enabled => {
      if (active) setReduceMotion(enabled);
    }, () => undefined);

    return () => {
      active = false;
      subscription?.remove();
      stopPulse.current?.();
    };
  }, []);

  useEffect(() => {
    const newWords = solvedWords.filter(word => !previousSolvedWords.current.includes(word));
    previousSolvedWords.current = solvedWords;
    if (reduceMotion) {
      stopPulse.current?.();
      return;
    }
    if (!newWords.length) return;

    stopPulse.current?.();
    const scales = [...new Set(newWords.flatMap(word => word.cells))].map(key => cellScales[key]);
    const useNativeDriver = Platform.OS !== 'web';
    const wave = Animated.parallel(scales.map((scale, index) => Animated.sequence([
      Animated.timing(scale, {
        toValue: 1.1, duration: pulseRise, delay: Math.min(index, lastPulseStep) * pulseStep, useNativeDriver,
      }),
      Animated.timing(scale, { toValue: 1, duration: pulseFall, useNativeDriver }),
    ])));
    stopPulse.current = () => {
      wave.stop();
      scales.forEach(scale => scale.setValue(1));
      stopPulse.current = null;
    };
    wave.start(({ finished }) => {
      if (finished) stopPulse.current = null;
    });
  }, [cellScales, reduceMotion, solvedWords]);

  function firstEditableCell(word: Word) {
    return word.cells.find(key => !lockedCells.has(key) && !saved.letters[key])
      ?? word.cells.find(key => !lockedCells.has(key)) ?? word.cells[0];
  }

  function activate(word: Word, key = firstEditableCell(word)) {
    setActiveWord(word);
    setSelected(key);
    setMessage('');
  }

  function select(cell: Cell) {
    if (solvedCells.has(cell.key)) {
      const crossing = cell.words.find(word => !solvedWords.includes(word));
      if (crossing) {
        activate(crossing);
        return;
      }
    }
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

  function finish(completedAwards: PuzzleAwards) {
    setAwards(completedAwards);
    setZoomed(false);
    horizontal.current?.scrollTo({ x: 0, animated: false });
    vertical.current?.scrollTo({ y: 0, animated: false });
    setResultMode('celebrate');
  }

  function enter(key: string, letter: string) {
    if (won) return;
    if (!lockedCells.has(key)) {
      const completedAwards = updateLetter(puzzle, key, letter);
      if (completedAwards) finish(completedAwards);
    }
    const index = activeWord.cells.indexOf(key);
    const next = activeWord.cells.slice(index + 1).find(cell => !lockedCells.has(cell));
    const blank = activeWord.cells.find(cell => cell !== key && !lockedCells.has(cell) && !saved.letters[cell]);
    setSelected(next ?? blank ?? key);
    setMessage('');
  }

  function erase() {
    if (won) return;
    const index = activeWord.cells.indexOf(selected);
    const before = activeWord.cells.slice(0, index).reverse().find(key => !lockedCells.has(key));
    const key = saved.letters[selected] && !lockedCells.has(selected) ? selected : before;
    if (!key) return;
    updateLetter(puzzle, key);
    setSelected(key);
    setMessage('');
  }

  function openHints() {
    hintApplied.current = false;
    setHintDialog('menu');
  }

  function applyHint(kind: HintKind) {
    if (!('leagueId' in puzzle) || hintApplied.current) return;
    hintApplied.current = true;
    setHintDialog(null);
    const result = reveal(puzzle, kind, activeWord.id, selected);
    switch (result.status) {
      case 'revealed':
        if (result.awards) finish(result.awards);
        if (result.keys.includes(selected)) {
          const blank = activeWord.cells.find(key => !saved.letters[key] && !result.keys.includes(key));
          setSelected(blank ?? selected);
        }
        setMessage(kind === 'word' ? 'Слово відкрито.' : 'Літеру відкрито.');
        break;
      case 'no-chips':
        setMessage('Бракує фішок для підказки.');
        break;
      case 'storage-error':
        setMessage('Не вдалося зберегти підказку.');
        break;
      case 'unchanged':
        break;
    }
  }

  useEffect(() => {
    if (Platform.OS !== 'web' || won || hintDialog) return;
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

  useEffect(() => {
    if (won) return;
    const [row, col] = selected.split('-').map(Number);
    const x = boardPadding + col * cellSize;
    const y = boardTop + boardPadding + row * cellSize;
    if (zoomed && (x < offsets.current.x || x + cellSize > offsets.current.x + viewportWidth)) {
      horizontal.current?.scrollTo({ x: Math.max(0, x - viewportWidth / 2), animated: false });
    }
    if (viewportHeight && (y < offsets.current.y || y + cellSize > offsets.current.y + viewportHeight)) {
      vertical.current?.scrollTo({ y: Math.max(0, y - viewportHeight / 2), animated: false });
    }
  }, [boardTop, cellSize, selected, viewportHeight, viewportWidth, won, zoomed]);

  function goBack() {
    if (!league) router.dismissTo('/vowels');
    else if (router.canGoBack()) router.back();
    else if (collection) router.replace({ pathname: '/collection/[id]', params: { id: collection.id, league: league.id } });
    else router.replace('/');
  }

  const candidates = collection?.puzzles ?? league?.puzzles ?? vowelPuzzles;
  const currentIndex = candidates.findIndex(item => item.id === puzzle.id);
  const nextPuzzle = [...candidates.slice(currentIndex + 1), ...candidates].find(next =>
    next.id !== puzzle.id && !isPuzzleComplete(next, progress[next.id]),
  );

  function continuePlaying() {
    setResultMode(null);
    if (!nextPuzzle) {
      goBack();
      return;
    }
    if (league) router.replace({
      pathname: '/puzzle/[id]',
      params: { id: nextPuzzle.id, ...(collection && { fromCollection: collection.id }) },
    });
    else router.replace({ pathname: '/vowels/[id]', params: { id: nextPuzzle.id } });
  }

  return <Frame>
    <ScrollView ref={vertical} style={styles.main} contentContainerStyle={[styles.screen, compact && { rowGap: 8 }]}
      showsVerticalScrollIndicator={false}
      onLayout={event => setViewportHeight(event.nativeEvent.layout.height)}
      onScroll={event => { offsets.current.y = event.nativeEvent.contentOffset.y; }} scrollEventThrottle={16}>
      <View style={styles.header}>
        <IconButton label="Назад" icon="‹" onPress={goBack} />
        <View style={styles.headerText}>
          <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>{puzzle.title}</Text>
          <Text style={styles.category}>{'category' in puzzle && league ? `${puzzle.category} · ${league.title}` : vowelModeTitle}</Text>
        </View>
        {league && !won && <Pressable accessibilityRole="button" accessibilityLabel={formatChips(chipWallet.balance)}
          onPress={() => setHintDialog('wallet')} style={({ pressed }) => [styles.balanceButton, pressed && common.pressed]}>
          <ChipBalance balance={chipWallet.balance} compact />
        </Pressable>}
        {league && !won && <Pressable accessibilityRole="button" accessibilityLabel="Підказка"
          accessibilityState={{ expanded: hintDialog !== null }} onPress={openHints}
          style={({ pressed }) => [styles.hintButton, pressed && common.pressed]}>
          <SymbolView aria-hidden name={{ ios: 'lightbulb', android: 'lightbulb', web: 'lightbulb' }}
            size={22} tintColor={colors.darkPurple} />
        </Pressable>}
      </View>
      <View accessibilityRole="progressbar" accessibilityLabel="Розгадані слова"
        aria-valuemin={0} aria-valuenow={done} aria-valuemax={puzzle.words.length} style={styles.track}>
        {puzzle.words.map((word, index) => <View key={word.id} style={[styles.trackSegment, index < done && styles.filled]} />)}
      </View>
      {Math.max(puzzle.rows, puzzle.cols) >= 10 && !won && <Pressable accessibilityRole="button" accessibilityState={{ expanded: zoomed }}
        onPress={() => {
          if (zoomed) horizontal.current?.scrollTo({ x: 0, animated: false });
          setZoomed(!zoomed);
        }}
        style={({ pressed }) => [styles.zoomButton, pressed && common.pressed]}>
        <Text style={styles.zoomText}>{zoomed ? 'Зменшити сітку' : 'Збільшити сітку'}</Text>
      </Pressable>}
      <View onLayout={event => setBoardTop(event.nativeEvent.layout.y)}>
        <ScrollView ref={horizontal} horizontal nestedScrollEnabled={zoomed} scrollEnabled={zoomed}
          contentContainerStyle={styles.boardLane} showsHorizontalScrollIndicator={zoomed}
          onScroll={event => { offsets.current.x = event.nativeEvent.contentOffset.x; }} scrollEventThrottle={16}>
          <View style={styles.board} accessibilityLabel={`Сітка кросворду ${puzzle.rows} × ${puzzle.cols}`}>
            {Array.from({ length: puzzle.rows }, (_, row) =>
              <View key={row} style={styles.boardRow}>
                {Array.from({ length: puzzle.cols }, (_, col) => {
                  const key = cellKey(row, col);
                  const cell = puzzle.cells[key];
                  const size = { width: cellSize - cellGap, height: cellSize - cellGap };
                  if (!cell) return <View key={key} style={[styles.block, size]} />;
                  const active = !won && key === selected;
                  const inWord = !won && activeWord.cells.includes(key);
                  const revealed = saved.revealed.includes(key);
                  const solved = won || solvedCells.has(key);
                  const letter = saved.letters[key];
                  return <AnimatedCell key={key} accessibilityRole="button" accessibilityState={{ selected: active, disabled: won }}
                    accessibilityLabel={`Рядок ${row + 1}, клітинка ${col + 1}${cell.number ? ', слово ' + cell.number : ''}, ${letter || 'порожньо'}`}
                    accessibilityHint={solved ? 'Літера розв’язаного слова захищена від редагування' : undefined}
                    disabled={won} onPress={() => select(cell)}
                    style={[styles.cell, size, revealed && styles.revealed, inWord && styles.activeWord,
                      active && styles.activeCell, solved && styles.solvedCell, { transform: [{ scale: cellScales[key] }] }]}>
                    {cell.number && <Text style={[styles.number, cellSize < 26 && styles.smallNumber]}>{cell.number}</Text>}
                    <Text style={[styles.letter, { fontSize: Math.max(12, cellSize * 0.56) }]}>{letter}</Text>
                  </AnimatedCell>;
                })}
              </View>,
            )}
          </View>
        </ScrollView>
      </View>
    </ScrollView>
    {won && <View style={styles.resultBar}>
      <Text style={styles.resultStatus}>✓ Розгадано</Text>
      <Pressable accessibilityRole="button" onPress={() => setResultMode('review')}
        style={({ pressed }) => [styles.resultButton, pressed && common.pressed]}>
        <Text style={styles.resultButtonText}>Результат</Text>
      </Pressable>
    </View>}
    {!won && <View style={styles.playPanel}>
      <View style={styles.clue}>
        <IconButton label="Попереднє слово" icon="‹" onPress={() => page(-1)} style={styles.clueButton} />
        <View style={styles.clueBody}>
          <Text style={styles.direction}>{activeWord.number} {activeWord.direction === 'across' ? '→ По горизонталі' : '↓ По вертикалі'}{league && ` · ${letterCount}`}</Text>
          <Text accessibilityLiveRegion="polite" style={styles.clueText}>{activeWord.clue}</Text>
        </View>
        <IconButton label="Наступне слово" icon="›" onPress={() => page(1)} style={styles.clueButton} />
      </View>
      {!!message && <Text accessibilityLiveRegion="polite" style={styles.feedback}>{message}</Text>}
      <View accessibilityLabel="Українська клавіатура" style={styles.keyboard}>
        {keyboard.map((keys, index) => <View key={keys} style={styles.keyRow}>
          {Array.from(keys, letter => <Key key={letter} label={letter} onPress={() => enter(selected, letter)} small={compact} />)}
          {index === 2 && <Key label="⌫" onPress={erase} erase small={compact} />}
        </View>)}
      </View>
    </View>}
    {won && resultMode && <PuzzleResult awards={awards}
      celebrate={resultMode === 'celebrate' && !reduceMotion}
      continueLabel={nextPuzzle ? 'Наступний кросворд →' : collection ? 'До колекції →' : 'До кросвордів →'}
      onClose={() => setResultMode(null)} onContinue={continuePlaying}
      onOpenLeague={id => {
        setResultMode(null);
        router.replace({ pathname: '/league/[id]', params: { id } });
      }} />}
    {hintDialog && !won && <HintMenu dialog={hintDialog} progress={saved} wallet={chipWallet}
      revealable={getRevealableCells(puzzle, activeWord, saved)} selected={selected}
      onClose={() => setHintDialog(null)}
      onBack={() => setHintDialog('menu')}
      onWallet={() => setHintDialog('wallet')}
      onChoose={kind => kind === 'word' ? setHintDialog('confirm-word') : applyHint(kind)}
      onConfirm={() => applyHint('word')} />}
    {error && <Text accessibilityRole="alert" style={styles.feedback}>Не вдалося зберегти або відновити прогрес.</Text>}
  </Frame>;
}

function Key({ label, onPress, erase, small }: { label: string; onPress: () => void; erase?: boolean; small: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={erase ? 'Стерти літеру' : label} onPress={onPress}
    style={({ pressed }) => [styles.key, small && { minHeight: 36 }, erase && styles.erase, pressed && common.pressed]}>
    <Text style={styles.keyText}>{label}</Text>
  </Pressable>;
}

const styles = StyleSheet.create({
  main: { flex: 1 },
  screen: { paddingHorizontal: 14, paddingTop: 9, paddingBottom: screenBottomPadding, rowGap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  headerText: { flex: 1, gap: 1 },
  title: { color: colors.ink, fontSize: 22, fontWeight: '900', letterSpacing: -0.55 },
  category: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  balanceButton: { minHeight: 44, justifyContent: 'center' },
  hintButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: '#FFE8A9' },
  track: { flexDirection: 'row', height: 5, gap: 4, marginBottom: 1 },
  trackSegment: { flex: 1, backgroundColor: '#EADFF4', borderRadius: 4 },
  filled: { backgroundColor: colors.purple },
  boardLane: { flexGrow: 1, justifyContent: 'center' },
  zoomButton: { alignSelf: 'flex-end', minHeight: 36, justifyContent: 'center', paddingHorizontal: 10, backgroundColor: colors.lavender, borderRadius: 10 },
  zoomText: { color: colors.darkPurple, fontSize: 12, fontWeight: '800' },
  board: { gap: cellGap, alignSelf: 'center', backgroundColor: colors.darkPurple, padding: boardPadding, borderRadius: 16 },
  boardRow: { flexDirection: 'row', gap: cellGap },
  block: { borderRadius: 4, backgroundColor: '#422B70' },
  cell: { backgroundColor: '#FFF9F0', borderRadius: 4, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'transparent' },
  activeWord: { backgroundColor: '#E4D4FF' },
  activeCell: { backgroundColor: colors.yellow, borderColor: '#E5A923' },
  solvedCell: { backgroundColor: '#AFE6BB' },
  revealed: { backgroundColor: '#BFF0D7' },
  number: { position: 'absolute', top: 0, left: 2, color: '#543965', fontSize: 9, fontWeight: '800', lineHeight: 11 },
  smallNumber: { fontSize: 7.5, lineHeight: 9 },
  letter: { color: colors.ink, fontWeight: '900', marginTop: 3 },
  clue: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 15, backgroundColor: '#EDE3FF', paddingHorizontal: 6, paddingVertical: 8, minHeight: 67 },
  clueButton: { backgroundColor: '#F9F2FF', width: 34, height: 41, borderRadius: 10 },
  clueBody: { flex: 1, gap: 3 },
  direction: { color: '#6034A7', fontWeight: '900', fontSize: 11 },
  clueText: { color: colors.ink, fontSize: 15, fontWeight: '700', lineHeight: 19 },
  feedback: { color: '#69487E', minHeight: 14, fontSize: 12, fontWeight: '700', textAlign: 'center', marginVertical: -4 },
  playPanel: { paddingHorizontal: 14, paddingTop: 6, paddingBottom: 6, gap: 6 },
  keyboard: { backgroundColor: '#ECE2F7', padding: 5, borderRadius: 13, rowGap: 5 },
  keyRow: { flexDirection: 'row', columnGap: 3 },
  key: { flex: 1, backgroundColor: colors.white, minHeight: 43, borderRadius: 5, borderBottomWidth: 2, borderBottomColor: '#D1BEDF', alignItems: 'center', justifyContent: 'center' },
  erase: { backgroundColor: '#D9C5F4', flex: 1.3 },
  keyText: { color: colors.ink, fontSize: 16, fontWeight: '900' },
  resultBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginHorizontal: 14, marginBottom: 10, borderRadius: 14, paddingHorizontal: 12, backgroundColor: '#D4F2DF' },
  resultStatus: { color: '#315743', fontSize: 14, fontWeight: '800' },
  resultButton: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 },
  resultButtonText: { color: colors.darkPurple, fontSize: 14, fontWeight: '900' },
});
