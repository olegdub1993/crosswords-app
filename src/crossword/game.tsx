import { router, useFocusEffect } from 'expo-router';
import { type ComponentRef, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { resolveCursor } from './cursor';
import { ModeTutorial } from './mode-tutorial';
import { formatChips } from './chip-economy';
import { ChipBalance } from './chip-wallet';
import { colors, common, Frame, HintButton, IconButton, SolvedBadge, WordProgress } from './design';
import { HintMenu, type HintDialog } from './hint-menu';
import { getRevealableCells, type HintKind } from './hints';
import { type PuzzleAwards, useProgress } from './progress';
import { PuzzleResult, useReduceMotion } from './puzzle-result';
import type { WorkshopRank } from './word-workshop';
import { cellKey, emptyProgress, formatLetterCount, isLetter, isPuzzleComplete, keyboard, type Cell, type Collection, type League, type Puzzle, type VowelPuzzle, vowelModeTitle, vowelPuzzles, type WeeklyPuzzle, type Word } from './puzzles';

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
  | { puzzle: Puzzle; collection?: Collection; league: League; exhibit?: never; weekly?: never }
  | { puzzle: WeeklyPuzzle; collection?: never; league?: never; exhibit?: never; weekly: {
    onBack: () => void;
    backLabel: string;
  } }
  | { puzzle: VowelPuzzle; collection?: never; league?: never; weekly?: never; exhibit?: {
    title: string;
    puzzles: readonly VowelPuzzle[];
    onBack: () => void;
    renderReward?: (onClose: () => void, workshopRank?: WorkshopRank) => ReactNode;
  } };

export function PuzzleGame({ puzzle, collection, league, exhibit, weekly }: PuzzleGameProps) {
  const { progress, moveCursor, tutorials, updateLetter, reveal, error, chipWallet, tryShowMockInterstitial } = useProgress();
  const { width, height } = useWindowDimensions();
  const classicClues = !!league || !!weekly;
  const theme = weekly ? weeklyTheme : exhibit ? galleryTheme : undefined;
  const gridColors = theme?.grid ?? (league ? classicGridColors : starterGridColors);
  const panelColors = theme?.panel;
  const saved = progress[puzzle.id] ?? emptyProgress;
  const { activeWord, selected, solved: solvedWords, locked: lockedCells } = useMemo(
    () => resolveCursor(puzzle, saved), [puzzle, saved]);
  const solvedCells = new Set(solvedWords.flatMap(word => word.cells));
  const [message, setMessage] = useState('');
  const [hintDialog, setHintDialog] = useState<HintDialog | null>(null);
  const hintApplied = useRef(false);
  const [awards, setAwards] = useState<PuzzleAwards>();
  const [showResult, setShowResult] = useState(false);
  const resultOpened = useRef(false);
  const reduceMotion = useReduceMotion();
  const [cellScales] = useState(() => Object.fromEntries(
    Object.keys(puzzle.cells).map(key => [key, new Animated.Value(1)]),
  ));
  const previousSolvedWords = useRef(solvedWords);
  const stopPulse = useRef<() => void>(null);
  const vertical = useRef<ComponentRef<typeof ScrollView>>(null);
  const [boardTop, setBoardTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(0);
  const scrollOffset = useRef(0);
  const done = solvedWords.length;
  const won = isPuzzleComplete(puzzle, saved);
  const teach = !classicClues && !won && !tutorials.vowels;
  const compact = height < 740;
  const viewportWidth = Math.min(width, 520) - 28;
  const widthCellSize = Math.min(48, Math.floor((viewportWidth - boardInset) / puzzle.cols));
  const heightCellSize = viewportHeight && boardTop
    ? Math.floor((viewportHeight - boardTop - screenBottomPadding - boardInset) / puzzle.rows)
    : widthCellSize;
  const cellSize = Math.min(widthCellSize, Math.max(minOverviewCellSize, heightCellSize));
  const letterCount = formatLetterCount(activeWord.cells.length);

  useEffect(() => () => stopPulse.current?.(), []);

  useEffect(() => {
    const newWords = solvedWords.filter(word => !previousSolvedWords.current.includes(word));
    previousSolvedWords.current = solvedWords;
    if (reduceMotion || won) {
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
  }, [cellScales, reduceMotion, solvedWords, won]);

  useEffect(() => {
    if (!won || !awards || resultOpened.current) return;

    function openResult() {
      resultOpened.current = true;
      setShowResult(true);
    }

    if (reduceMotion) {
      const timer = setTimeout(openResult, 0);
      return () => clearTimeout(timer);
    }

    const useNativeDriver = Platform.OS !== 'web';
    const cells = Object.entries(cellScales);
    const wave = Animated.parallel(cells.map(([key, scale]) => {
      const [row, col] = key.split('-').map(Number);
      return Animated.sequence([
        Animated.timing(scale, { toValue: 1.08, duration: 125, delay: Math.min((row + col) * 18, 270),
          useNativeDriver, isInteraction: false }),
        Animated.timing(scale, { toValue: 1, duration: 155, useNativeDriver, isInteraction: false }),
      ]);
    }));
    wave.start(({ finished }) => {
      if (finished) openResult();
    });
    return () => {
      wave.stop();
      cells.forEach(([, scale]) => scale.setValue(1));
    };
  }, [awards, cellScales, reduceMotion, won]);

  function firstEditableCell(word: Word) {
    return word.cells.find(key => !lockedCells.has(key) && !saved.letters[key])
      ?? word.cells.find(key => !lockedCells.has(key)) ?? word.cells[0];
  }

  function activate(word: Word, key = firstEditableCell(word)) {
    moveCursor(puzzle, word.id, key);
    setMessage('');
  }

  function select(cell: Cell) {
    if (solvedCells.has(cell.key)) {
      const crossing = cell.words.find(word => !solvedWords.includes(word));
      if (crossing) {
        activate(crossing);
        return;
      }
      return;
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
    const pending = puzzle.words.filter(word => !solvedWords.includes(word));
    const index = pending.indexOf(activeWord);
    if (pending.length) activate(pending[(index + step + pending.length) % pending.length]);
  }

  const finish = useCallback((completedAwards: PuzzleAwards) => {
    setAwards(completedAwards);
    vertical.current?.scrollTo({ y: 0, animated: false });
  }, []);

  const enter = useCallback((key: string, letter: string) => {
    if (won) return;
    if (!lockedCells.has(key)) {
      const completedAwards = updateLetter(puzzle, key, letter);
      if (completedAwards) finish(completedAwards);
    }
    setMessage('');
  }, [won, lockedCells, updateLetter, puzzle, finish]);

  const erase = useCallback(() => {
    if (won) return;
    const index = activeWord.cells.indexOf(selected);
    const before = activeWord.cells.slice(0, index).reverse().find(key => !lockedCells.has(key));
    const key = saved.letters[selected] && !lockedCells.has(selected) ? selected : before;
    if (!key) return;
    updateLetter(puzzle, key);
    setMessage('');
  }, [won, activeWord, selected, lockedCells, saved, updateLetter, puzzle]);

  function openHints() {
    hintApplied.current = false;
    setHintDialog('menu');
  }

  function applyHint(kind: HintKind) {
    if (won || hintApplied.current) return;
    hintApplied.current = true;
    setHintDialog(null);
    const result = reveal(puzzle, kind, activeWord.id, selected);
    switch (result.status) {
      case 'revealed':
        if (result.awards) finish(result.awards);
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

  useFocusEffect(useCallback(() => {
    if (Platform.OS !== 'web' || won || hintDialog || teach) return;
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
  }, [won, hintDialog, teach, selected, enter, erase]));

  useEffect(() => {
    if (won) return;
    const row = Number(selected.split('-')[0]);
    const y = boardTop + boardPadding + row * cellSize;
    if (viewportHeight && (y < scrollOffset.current || y + cellSize > scrollOffset.current + viewportHeight)) {
      vertical.current?.scrollTo({ y: Math.max(0, y - viewportHeight / 2), animated: false });
    }
  }, [boardTop, cellSize, selected, viewportHeight, won]);

  function goBack() {
    if (weekly) weekly.onBack();
    else if (exhibit) exhibit.onBack();
    else if (!league) router.dismissTo('/vowels/starter');
    else if (router.canGoBack()) router.back();
    else if (collection) router.replace({ pathname: '/collection/[id]', params: { id: collection.id, league: league.id } });
    else router.replace('/');
  }

  const candidates = collection?.puzzles ?? league?.puzzles ?? exhibit?.puzzles ?? (weekly ? [] : vowelPuzzles);
  const currentIndex = candidates.findIndex(item => item.id === puzzle.id);
  const nextPuzzle = [...candidates.slice(currentIndex + 1), ...candidates].find(next =>
    next.id !== puzzle.id && !isPuzzleComplete(next, progress[next.id]),
  );

  function continuePlaying() {
    setShowResult(false);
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
      onScroll={event => { scrollOffset.current = event.nativeEvent.contentOffset.y; }} scrollEventThrottle={16}>
      <View style={styles.header}>
        <IconButton label="Назад" icon="‹" onPress={goBack} />
        <View style={styles.headerText}>
          <Text accessibilityRole="header" numberOfLines={1} style={styles.title}>{puzzle.title}</Text>
          <Text style={styles.category}>{'category' in puzzle && league ? `${puzzle.category} · ${league.title}` : weekly ? 'Кросворд тижня' : exhibit?.title ?? vowelModeTitle}</Text>
        </View>
        {!won && <Pressable accessibilityRole="button" accessibilityLabel={formatChips(chipWallet.balance)}
          onPress={() => setHintDialog('wallet')} style={({ pressed }) => [styles.balanceButton, pressed && common.pressed]}>
          <ChipBalance balance={chipWallet.balance} compact />
        </Pressable>}
        {!won && <HintButton expanded={hintDialog !== null} onPress={openHints} />}
      </View>
      <WordProgress completed={done} total={puzzle.words.length} {...theme?.progress} />
      <View style={[styles.board, gridColors.board]} accessibilityLabel={`Сітка кросворду ${puzzle.rows} × ${puzzle.cols}`}
        onLayout={event => setBoardTop(event.nativeEvent.layout.y)}>
        {Array.from({ length: puzzle.rows }, (_, row) =>
          <View key={row} style={styles.boardRow}>
            {Array.from({ length: puzzle.cols }, (_, col) => {
              const key = cellKey(row, col);
              const cell = puzzle.cells[key];
              const size = { width: cellSize - cellGap, height: cellSize - cellGap };
              if (!cell) return <View key={key} style={[styles.block, gridColors.block, size]} />;
              const solved = won || solvedCells.has(key);
              const active = !solved && key === selected;
              const inWord = !solved && activeWord.cells.includes(key);
              const revealed = saved.revealed.includes(key);
              const letter = saved.letters[key];
              return <AnimatedCell key={key} accessibilityRole="button" accessibilityState={{ selected: active, disabled: won }}
                accessibilityLabel={`Рядок ${row + 1}, клітинка ${col + 1}${cell.number ? ', слово ' + cell.number : ''}, ${letter || 'порожньо'}`}
                accessibilityHint={solved ? 'Літера розв’язаного слова захищена від редагування' : undefined}
                disabled={won} onPress={() => select(cell)}
                style={[styles.cell, gridColors.cell, size, revealed && styles.revealed, inWord && gridColors.activeWord,
                  active && gridColors.activeCell, solved && gridColors.solvedCell, { transform: [{ scale: cellScales[key] }] }]}>
                {cell.number && <Text style={[styles.number, gridColors.number, cellSize < 26 && styles.smallNumber]}>{cell.number}</Text>}
                <Text style={[styles.letter, gridColors.letter, { fontSize: Math.max(12, cellSize * 0.56) }]}>{letter}</Text>
              </AnimatedCell>;
            })}
          </View>,
        )}
      </View>
      {won && <SolvedBadge />}
    </ScrollView>
    {!won && <View style={styles.playPanel}>
      <View style={[styles.clue, panelColors?.clue]}>
        <IconButton label="Попереднє слово" icon="‹" onPress={() => page(-1)}
          iconColor={theme?.arrowColor} style={[styles.clueButton, panelColors?.clueButton]} />
        <View style={styles.clueBody}>
          <Text style={[styles.direction, panelColors?.direction]}>{activeWord.number} {activeWord.direction === 'across' ? '→ По горизонталі' : '↓ По вертикалі'}{classicClues && ` · ${letterCount}`}</Text>
          <Text accessibilityLiveRegion="polite" style={[styles.clueText, panelColors?.clueText]}>{activeWord.clue}</Text>
        </View>
        <IconButton label="Наступне слово" icon="›" onPress={() => page(1)}
          iconColor={theme?.arrowColor} style={[styles.clueButton, panelColors?.clueButton]} />
      </View>
      {!!message && <Text accessibilityLiveRegion="polite" style={styles.feedback}>{message}</Text>}
      <View accessibilityLabel="Українська клавіатура" style={[styles.keyboard, panelColors?.keyboard]}>
        {keyboard.map((keys, index) => <View key={keys} style={styles.keyRow}>
          {Array.from(keys, letter => <Key key={letter} label={letter} onPress={() => enter(selected, letter)} small={compact} panel={panelColors} />)}
          {index === 2 && <Key label="⌫" onPress={erase} erase small={compact} panel={panelColors} />}
        </View>)}
      </View>
    </View>}
    {won && showResult && (exhibit?.renderReward?.(() => setShowResult(false), awards?.workshopRank) ?? <PuzzleResult awards={awards} reduceMotion={reduceMotion}
      continueLabel={weekly?.backLabel ?? (nextPuzzle ? 'Наступний кросворд →' : collection ? 'До колекції →' : exhibit ? 'До експоната →' : 'До кросвордів →')}
      onClose={() => setShowResult(false)} onContinue={continuePlaying}
      onTryShowAd={league && nextPuzzle ? tryShowMockInterstitial : undefined}
      onOpenCollection={() => {
        if (!('leagueId' in puzzle)) return;
        setShowResult(false);
        router.dismissTo({ pathname: '/collection/[id]', params: { id: puzzle.collectionId, league: puzzle.leagueId } });
      }}
      onOpenLeague={id => {
        setShowResult(false);
        router.replace({ pathname: '/league/[id]', params: { id } });
      }} />)}
    {teach && <ModeTutorial mode="vowels" />}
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

function Key({ label, onPress, erase, small, panel }: {
  label: string; onPress: () => void; erase?: boolean; small: boolean; panel?: typeof galleryPanelColors;
}) {
  return <Pressable accessibilityRole="button" accessibilityLabel={erase ? 'Стерти літеру' : label} onPress={onPress}
    style={({ pressed }) => [styles.key, small && { minHeight: 36 }, erase && styles.erase,
      panel?.key, erase && panel?.erase, pressed && common.pressed]}>
    <Text style={[styles.keyText, panel?.keyText, erase && panel?.eraseText]}>{label}</Text>
  </Pressable>;
}

const starterGridColors = StyleSheet.create({
  board: { backgroundColor: colors.primaryDark },
  block: { backgroundColor: colors.primary },
  cell: { backgroundColor: '#FFF9F0' },
  activeWord: { backgroundColor: colors.primaryTint },
  activeCell: { backgroundColor: colors.yellow, borderColor: '#E5A923' },
  solvedCell: { backgroundColor: '#AFE6BB' },
  number: { color: colors.primaryDark },
  letter: { color: colors.ink },
});

const classicGridColors = {
  ...starterGridColors,
  ...StyleSheet.create({
    board: { backgroundColor: '#472930' },
    block: { backgroundColor: '#754550' },
    cell: { backgroundColor: '#FFF6EC' },
    activeWord: { backgroundColor: '#EFD5D8' },
    number: { color: '#472930' },
    letter: { color: '#29261F' },
  }),
};

const galleryGridColors = StyleSheet.create({
  board: { backgroundColor: '#203451' },
  block: { backgroundColor: '#304C70' },
  cell: { backgroundColor: '#FFF9EE' },
  activeWord: { backgroundColor: '#CBE5F8' },
  activeCell: { backgroundColor: '#FFD476', borderColor: '#D48B22' },
  solvedCell: { backgroundColor: '#B5E4C9' },
  number: { color: '#182A3E' },
  letter: { color: '#182A3E' },
});

const galleryProgressColors = { filledColor: '#3B6895', emptyColor: '#D6E4F0' };

const galleryPanelColors = StyleSheet.create({
  clue: { backgroundColor: '#E1EDF7' },
  clueButton: { backgroundColor: '#F1F7FC', borderColor: '#CDDFED' },
  direction: { color: '#2E5A80' },
  clueText: { color: '#182A3E' },
  keyboard: { backgroundColor: '#D6E5F2' },
  key: { backgroundColor: '#FAFCFF', borderBottomColor: '#A7BED1' },
  erase: { backgroundColor: '#BED7EB' },
  keyText: { color: '#182A3E' },
  eraseText: { color: '#182A3E' },
});

const galleryTheme = {
  grid: galleryGridColors,
  progress: galleryProgressColors,
  panel: galleryPanelColors,
  arrowColor: colors.ink,
};

const weeklyTheme = {
  grid: StyleSheet.create({
    ...starterGridColors,
    board: { backgroundColor: '#222833' },
    block: { backgroundColor: '#3F4856' },
    cell: { backgroundColor: '#FFFAF3' },
    activeWord: { backgroundColor: '#FFC8A2' },
    number: { color: '#202833' },
    letter: { color: '#202833' },
  }),
  progress: { filledColor: '#E56724', emptyColor: '#E8DDD4' },
  panel: StyleSheet.create({
    clue: { backgroundColor: '#323B49' },
    clueButton: { backgroundColor: '#4B5666', borderColor: '#4B5666' },
    direction: { color: '#FFB581' },
    clueText: { color: '#FFFCF5' },
    keyboard: { backgroundColor: '#272F3A' },
    key: { backgroundColor: '#454F5F', borderBottomColor: '#151D28' },
    erase: { backgroundColor: '#FF9658' },
    keyText: { color: '#FFFCF7' },
    eraseText: { color: '#312315' },
  }),
  arrowColor: '#FFFFFF',
};

const styles = StyleSheet.create({
  main: { flex: 1 },
  screen: { paddingHorizontal: 14, paddingTop: 9, paddingBottom: screenBottomPadding, rowGap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  headerText: { flex: 1, gap: 1 },
  title: { color: colors.ink, fontSize: 22, fontWeight: '900', letterSpacing: -0.55 },
  category: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  balanceButton: { minHeight: 44, justifyContent: 'center' },
  board: { gap: cellGap, alignSelf: 'center', padding: boardPadding, borderRadius: 16 },
  boardRow: { flexDirection: 'row', gap: cellGap },
  block: { borderRadius: 4 },
  cell: { borderRadius: 4, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'transparent' },
  revealed: { backgroundColor: '#BFF0D7' },
  number: { position: 'absolute', top: 0, left: 2, fontSize: 9, fontWeight: '800', lineHeight: 11 },
  smallNumber: { fontSize: 7.5, lineHeight: 9 },
  letter: { fontWeight: '900', marginTop: 3 },
  clue: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 15, backgroundColor: colors.primarySoft, paddingHorizontal: 6, paddingVertical: 8, minHeight: 67 },
  clueButton: { backgroundColor: colors.white, width: 34, height: 41, borderRadius: 10 },
  clueBody: { flex: 1, gap: 3 },
  direction: { color: colors.primary, fontWeight: '900', fontSize: 11 },
  clueText: { color: colors.ink, fontSize: 15, fontWeight: '700', lineHeight: 19 },
  feedback: { color: colors.primaryDark, minHeight: 14, fontSize: 12, fontWeight: '700', textAlign: 'center', marginVertical: -4 },
  playPanel: { paddingHorizontal: 14, paddingTop: 6, paddingBottom: 6, gap: 6 },
  keyboard: { backgroundColor: colors.primarySoft, padding: 5, borderRadius: 13, rowGap: 5 },
  keyRow: { flexDirection: 'row', columnGap: 3 },
  key: { flex: 1, backgroundColor: colors.white, minHeight: 43, borderRadius: 5, borderBottomWidth: 2, borderBottomColor: colors.primaryEdge, alignItems: 'center', justifyContent: 'center' },
  erase: { backgroundColor: colors.primaryTint, flex: 1.3 },
  keyText: { color: colors.ink, fontSize: 16, fontWeight: '900' },
});
