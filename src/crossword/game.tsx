import { router, useFocusEffect } from 'expo-router';
import { type ComponentRef, useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { AwardBadge, AwardMedal, colors, common, Frame, IconButton, tones } from './design';
import { HintMenu, type HintDialog } from './hint-menu';
import { getRevealableCells, type HintKind } from './hints';
import { type PuzzleAwards, useProgress } from './progress';
import { cellKey, emptyProgress, findSolvedWords, formatLetterCount, isLetter, isPuzzleComplete, keyboard, type Cell, type Collection, type League, type Puzzle, type VowelPuzzle, vowelModeTitle, vowelPuzzles, type Word } from './puzzles';

const boardPadding = 8;
const cellGap = 3;
const screenBottomPadding = 15;
const boardInset = 2 * boardPadding - cellGap;
const minOverviewCellSize = 24;

type PuzzleGameProps =
  | { puzzle: Puzzle; collection?: Collection; league: League }
  | { puzzle: VowelPuzzle; collection?: never; league?: never };

export function PuzzleGame({ puzzle, collection, league }: PuzzleGameProps) {
  const { progress, visit, update, reveal, error, coins } = useProgress();
  const { width, height } = useWindowDimensions();
  const saved = progress[puzzle.id] ?? emptyProgress;
  const [activeWord, setActiveWord] = useState(puzzle.words[0]);
  const [selected, setSelected] = useState(() => firstBlank(puzzle.words[0]));
  const [message, setMessage] = useState('');
  const [hintDialog, setHintDialog] = useState<HintDialog | null>(null);
  const hintApplied = useRef(false);
  const [awards, setAwards] = useState<PuzzleAwards>();
  const [zoomed, setZoomed] = useState(false);
  const vertical = useRef<ComponentRef<typeof ScrollView>>(null);
  const horizontal = useRef<ComponentRef<typeof ScrollView>>(null);
  const [boardTop, setBoardTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(0);
  const offsets = useRef({ x: 0, y: 0 });
  const solvedWords = findSolvedWords(puzzle, saved);
  const done = solvedWords.length;
  const solvedCells = new Set(solvedWords.flatMap(word => word.cells));
  const won = isPuzzleComplete(puzzle, saved);
  useFocusEffect(useCallback(() => { visit(puzzle); }, [puzzle, visit]));
  const compact = height < 740;
  const viewportWidth = Math.min(width, 520) - 28;
  const widthCellSize = Math.min(48, Math.floor((viewportWidth - boardInset) / puzzle.cols));
  const heightCellSize = viewportHeight && boardTop && !won
    ? Math.floor((viewportHeight - boardTop - screenBottomPadding - boardInset) / puzzle.rows)
    : widthCellSize;
  const overviewSize = Math.min(widthCellSize, Math.max(minOverviewCellSize, heightCellSize));
  const cellSize = zoomed ? Math.max(40, widthCellSize) : overviewSize;
  const palette = tones[puzzle.color];
  const letterCount = formatLetterCount(activeWord.cells.length);

  function firstBlank(word: Word) {
    return word.cells.find(key => !saved.letters[key]) ?? word.cells[0];
  }

  function activate(word: Word, key = firstBlank(word)) {
    setActiveWord(word);
    setSelected(key);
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

  function enter(key: string, letter: string) {
    if (won) return;
    const locked = saved.revealed.includes(key);
    const updated = { ...saved.letters };
    if (!locked) {
      updated[key] = letter;
      const completedAwards = update(puzzle, { letters: updated, revealed: saved.revealed });
      if (completedAwards) setAwards(completedAwards);
    }
    advance(key, updated);
    setMessage('');
  }

  function advance(key: string, letters: Record<string, string>) {
    const index = activeWord.cells.indexOf(key);
    const next = activeWord.cells.slice(index + 1).find(cell => !saved.revealed.includes(cell));
    const blank = activeWord.cells.find(cell => !letters[cell]);
    setSelected(next ?? blank ?? key);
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
        if (result.awards) setAwards(result.awards);
        if (result.keys.includes(selected)) {
          const blank = activeWord.cells.find(key => !saved.letters[key] && !result.keys.includes(key));
          setSelected(blank ?? selected);
        }
        setMessage(kind === 'word' ? 'Слово відкрито.' : 'Літеру відкрито.');
        break;
      case 'no-coins':
        setMessage('Бракує монет для підказки.');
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
        <View style={[styles.badge, { backgroundColor: palette.paper }]}>
          <Text style={[styles.badgeText, { color: palette.dark }]}>{done}/{puzzle.words.length}</Text>
        </View>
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
                  return <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected: active, disabled: won }}
                    accessibilityLabel={`Рядок ${row + 1}, клітинка ${col + 1}${cell.number ? ', слово ' + cell.number : ''}, ${letter || 'порожньо'}`}
                    accessibilityHint={solved ? 'Належить до розв’язаного слова' : undefined}
                    disabled={won} onPress={() => select(cell)}
                    style={[styles.cell, size, revealed && styles.revealed, inWord && styles.activeWord,
                      active && styles.activeCell, solved && styles.solvedCell]}>
                    {cell.number && <Text style={[styles.number, cellSize < 26 && styles.smallNumber]}>{cell.number}</Text>}
                    <Text style={[styles.letter, { fontSize: Math.max(12, cellSize * 0.56) }]}>{letter}</Text>
                  </Pressable>;
                })}
              </View>,
            )}
          </View>
        </ScrollView>
      </View>
      {won && <View style={styles.win} onLayout={awards ? () => {
        vertical.current?.scrollToEnd({ animated: true });
      } : undefined}>
        <Text style={styles.winStar}>✦</Text>
        <Text accessibilityRole="header" style={styles.winTitle}>Розгадано!</Text>
        <Text style={styles.winText}>Усі {puzzle.words.length} слів на своїх місцях.</Text>
        {awards?.points !== undefined && <Text accessibilityLiveRegion="polite" style={styles.winText}>+{awards.points} балів</Text>}
        {awards?.badge && <View style={styles.winAward}>
          <Text accessibilityLiveRegion="polite" style={styles.winText}>Здобуто відзнаку за тему</Text>
          <AwardBadge badge={awards.badge} large />
        </View>}
        {awards?.medal && <View style={styles.winAward}>
          <Text accessibilityLiveRegion="polite" style={styles.winText}>Здобуто медаль</Text>
          <AwardMedal medal={awards.medal} />
        </View>}
        <Pressable accessibilityRole="button"
          onPress={continuePlaying}
          style={({ pressed }) => [common.button, pressed && common.pressed]}>
          <Text style={common.buttonText}>{nextPuzzle ? 'Наступний кросворд →' : collection ? 'До колекції →' : 'До кросвордів →'}</Text>
        </Pressable>
      </View>}
    </ScrollView>
    {!won && <View style={styles.playPanel}>
      <View style={styles.clue}>
        <IconButton label="Попереднє слово" icon="‹" onPress={() => page(-1)} style={styles.clueButton} />
        <View style={styles.clueBody}>
          <Text style={styles.direction}>{activeWord.number} {activeWord.direction === 'across' ? '→ По горизонталі' : '↓ По вертикалі'}{league && ` · ${letterCount}`}</Text>
          <Text accessibilityLiveRegion="polite" style={styles.clueText}>{activeWord.clue}</Text>
        </View>
        <IconButton label="Наступне слово" icon="›" onPress={() => page(1)} style={styles.clueButton} />
      </View>
      {league && <Pressable accessibilityRole="button" onPress={openHints}
        style={({ pressed }) => [styles.hint, pressed && common.pressed]}>
        <Text style={styles.hintText}>Підказка</Text>
      </Pressable>}
      {!!message && <Text accessibilityLiveRegion="polite" style={styles.feedback}>{message}</Text>}
      <View accessibilityLabel="Українська клавіатура" style={styles.keyboard}>
        {keyboard.map((keys, index) => <View key={keys} style={styles.keyRow}>
          {Array.from(keys, letter => <Key key={letter} label={letter} onPress={() => enter(selected, letter)} small={compact} />)}
          {index === 2 && <Key label="⌫" onPress={erase} erase small={compact} />}
        </View>)}
      </View>
    </View>}
    {hintDialog && !won && <HintMenu dialog={hintDialog} progress={saved} coins={coins}
      revealable={getRevealableCells(puzzle, activeWord, saved)} selected={selected}
      onClose={() => setHintDialog(null)}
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
  badge: { borderRadius: 13, paddingHorizontal: 12, paddingVertical: 9 },
  badgeText: { fontSize: 14, fontWeight: '900' },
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
  hint: { minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 11, padding: 6, backgroundColor: '#FFE8A9' },
  hintText: { color: colors.ink, fontSize: 12, fontWeight: '800', textAlign: 'center' },
  feedback: { color: '#69487E', minHeight: 14, fontSize: 12, fontWeight: '700', textAlign: 'center', marginVertical: -4 },
  playPanel: { paddingHorizontal: 14, paddingTop: 6, paddingBottom: 6, gap: 6 },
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
