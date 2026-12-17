import { type ReactNode, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { formatChips } from '@/crossword/chip-economy';
import { ChipIcon } from '@/crossword/chip-wallet';
import { useProgress } from '@/crossword/progress';
import { colors, common, HintButton, tones } from '@/crossword/design';

import type { StampCollection } from './album';
import { AlbumFrame, stampColors, StampPopup } from './album-ui';
import type { Anagram, AnagramWord } from './data';
import { anagramHintPrice } from './progress';

type Tile = { id: number; letter: string };
type Attempt = {
  wordId?: string; selected: Tile[]; hintVisible: boolean; saveFailed: boolean;
  hintError?: 'no-chips' | 'storage-error';
};
const boardPadding = 8;
const cellGap = 3;

function startAttempt(wordId?: string): Attempt {
  return { wordId, selected: [], hintVisible: false, saveFailed: false };
}

function getTiles(word: AnagramWord | undefined, filled: ReadonlyMap<string, string>) {
  if (!word) return [];
  const tiles = Array.from(word.letters, (letter, id) => ({ id, letter }));
  for (const key of word.cells) {
    const letter = filled.get(key);
    if (letter) {
      const index = tiles.findIndex(tile => tile.letter === letter);
      if (index >= 0) tiles.splice(index, 1);
    }
  }
  return tiles;
}

export function AnagramGame({ anagram, heading, onBack, onContinue, hasNext, earnedStamp }: {
  anagram: Anagram; heading: ReactNode; onBack: () => void; onContinue: () => void; hasNext: boolean; earnedStamp?: StampCollection;
}) {
  const { anagramWords, anagramHints, completeAnagramWord, revealAnagramHint } = useProgress();
  const solved = new Set(anagramWords[anagram.id]);
  const [reward, setReward] = useState(0);
  const [stampDismissed, setStampDismissed] = useState(false);
  const openWords = anagram.words.filter(word => !solved.has(word.id));
  const [attempt, setAttempt] = useState(() => startAttempt(openWords[0]?.id));
  const currentAttempt = useRef(attempt);
  const word = openWords.find(item => item.id === attempt.wordId);
  const won = openWords.length === 0;
  const newStamp = won && reward > 0 && !stampDismissed ? earnedStamp : undefined;
  const hintPurchased = !!word && anagramHints[anagram.id]?.includes(word.id);

  const filled = new Map<string, string>();
  for (const item of anagram.words) {
    if (solved.has(item.id)) item.cells.forEach((key, index) => filled.set(key, item.answer[index]));
  }
  const emptyCells = word?.cells.filter(key => !filled.has(key)) ?? [];
  const placed = new Map(emptyCells.map((key, index) => [key, attempt.selected[index]]));
  const tiles = getTiles(word, filled);
  const incorrect = tiles.length > 0 && attempt.selected.length === tiles.length && !attempt.saveFailed;

  function updateAttempt(next: Attempt) {
    currentAttempt.current = next;
    setAttempt(next);
  }

  function saveWord(answered: AnagramWord, completedAttempt: Attempt) {
    const chips = completeAnagramWord(anagram.id, answered.id);
    if (chips === false) {
      updateAttempt({ ...completedAttempt, saveFailed: true });
      return;
    }
    if (chips > 0) setReward(chips);
    const nextWord = openWords.find(item => item.id !== answered.id);
    updateAttempt(startAttempt(nextWord?.id));
  }

  function selectTile(tile: Tile) {
    const current = currentAttempt.current;
    if (!word || current.wordId !== word.id || current.selected.some(item => item.id === tile.id)) return;
    const updated = { ...current, selected: [...current.selected, tile] };
    const answer = word.cells.map(key => filled.get(key) ?? updated.selected[emptyCells.indexOf(key)]?.letter).join('');
    if (updated.selected.length === tiles.length && answer === word.answer) saveWord(word, updated);
    else updateAttempt(updated);
  }

  function pressCell(key: string, wordIds: string[]) {
    const current = currentAttempt.current;
    if (current.wordId !== word?.id) return;
    const tile = current.selected[emptyCells.indexOf(key)];
    if (tile) {
      updateAttempt({ ...current, selected: current.selected.filter(item => item.id !== tile.id), saveFailed: false });
      return;
    }
    const nextId = wordIds.find(id => id !== current.wordId && !solved.has(id));
    if (nextId) updateAttempt(startAttempt(nextId));
  }

  function toggleHint() {
    const current = currentAttempt.current;
    if (!word || current.wordId !== word.id) return;
    if (current.hintVisible) {
      updateAttempt({ ...current, hintVisible: false });
      return;
    }
    const result = revealAnagramHint(anagram.id, word.id);
    if (result === 'unavailable') return;
    updateAttempt({
      ...current, hintVisible: result === 'revealed', hintError: result === 'revealed' ? undefined : result,
    });
  }

  return <>
    <AlbumFrame backLabel="До розділу" onBack={onBack} toolbarAction={word && <HintButton
      expanded={attempt.hintVisible} price={hintPurchased ? undefined : anagramHintPrice} onPress={toggleHint} />}>
      {heading}
      <Text accessibilityLiveRegion="polite" style={styles.progress}>Слова · {anagram.words.length - openWords.length} із {anagram.words.length}</Text>
      {word && hintPurchased && attempt.hintVisible && <Text accessibilityLiveRegion="polite" style={styles.hint}>{word.clue}</Text>}
      {attempt.hintError && <Text accessibilityRole="alert" style={styles.error}>
        {attempt.hintError === 'no-chips' ? `Для підказки потрібно ${formatChips(anagramHintPrice)}.`
          : 'Не вдалося зберегти підказку. Спробуй ще раз.'}
      </Text>}
      <AnagramBoard anagram={anagram} filled={filled} placed={placed} word={word} solved={solved}
        incorrect={incorrect} onCellPress={pressCell} />
      {word && <>
        <Text style={styles.wordTitle}>
          {word.number} {word.direction === 'across' ? '→ По горизонталі' : '↓ По вертикалі'}
        </Text>
        <View style={styles.tiles}>
          {tiles.map(tile => {
            if (attempt.selected.some(item => item.id === tile.id)) return <View key={tile.id} style={styles.tile} />;
            return <Pressable key={tile.id} accessibilityRole="button"
              accessibilityLabel={`Вибрати ${tile.letter}, плитка ${tile.id + 1}`}
              onPress={() => selectTile(tile)}
              style={({ pressed }) => [styles.tile, styles.bankTile, pressed && common.pressed]}>
              <Text style={styles.tileLetter}>{tile.letter}</Text>
            </Pressable>;
          })}
        </View>
        {incorrect && <Text accessibilityRole="alert" style={styles.error}>
          Слово не збігається. Торкнись літери в сітці, щоб повернути її в набір.
        </Text>}
        {attempt.saveFailed && <>
          <Text accessibilityRole="alert" style={styles.error}>Не вдалося зберегти слово.</Text>
          <Pressable accessibilityRole="button" onPress={() => saveWord(word, currentAttempt.current)} style={common.button}>
            <Text style={common.buttonText}>Спробувати зберегти ще раз</Text>
          </Pressable>
        </>}
      </>}
      {won && <>
        <Text accessibilityLiveRegion="polite" style={styles.success}>Усі слова розв’язано!</Text>
        {reward > 0 && <View style={styles.reward}><ChipIcon /><Text style={styles.rewardText}>+{formatChips(reward)} до балансу</Text></View>}
        <Pressable accessibilityRole="button" onPress={onContinue}
          style={({ pressed }) => [common.button, pressed && common.pressed]}>
          <Text style={common.buttonText}>{hasNext ? 'Наступна сторінка' : 'До розділу'}</Text>
        </Pressable>
      </>}
    </AlbumFrame>
    {newStamp && <StampPopup collection={newStamp} completed={newStamp.puzzles.length} title="Марку здобуто!"
      onClose={() => setStampDismissed(true)} onContinue={onBack}>
      <Text style={styles.stampRewardName}>{newStamp.title}</Text>
    </StampPopup>}
  </>;
}

function AnagramBoard({ anagram, filled, placed, word, solved, incorrect, onCellPress }: {
  anagram: Anagram;
  filled: ReadonlyMap<string, string>;
  placed: ReadonlyMap<string, Tile | undefined>;
  word?: AnagramWord;
  solved: ReadonlySet<string>;
  incorrect: boolean;
  onCellPress: (key: string, wordIds: string[]) => void;
}) {
  const { width } = useWindowDimensions();
  const cols = anagram.grid[0].length;
  const availableWidth = Math.min(width, 520) - 32 - 2 * boardPadding - (cols - 1) * cellGap;
  const size = Math.min(48, Math.floor(availableWidth / cols));

  return <View style={styles.board} accessibilityLabel={`Сітка анаграми ${anagram.grid.length} × ${cols}`}>
    {anagram.grid.map((row, rowIndex) => <View key={rowIndex} style={styles.boardRow}>
      {row.map((cell, colIndex) => {
        const dimensions = { width: size, height: size };
        if (!cell) return <View key={colIndex} style={[styles.block, dimensions]} />;
        const fixed = filled.get(cell.key);
        const tile = placed.get(cell.key);
        const letter = fixed ?? tile?.letter;
        const active = word?.cells.includes(cell.key) ?? false;
        const position = `Рядок ${rowIndex + 1}, клітинка ${colIndex + 1}`;
        const label = tile ? `${position}, повернути ${tile.letter}` : `${position}, ${letter ?? 'порожньо'}`;

        return <Pressable key={cell.key} accessibilityRole="button" accessibilityLabel={label}
          accessibilityState={{ selected: active }}
          disabled={cell.wordIds.every(id => solved.has(id))}
          onPress={() => onCellPress(cell.key, cell.wordIds)}
          style={[styles.cell, dimensions, active && styles.activeCell, fixed && styles.fixedCell,
            active && fixed && styles.activeFixedCell, incorrect && tile && styles.incorrectCell]}>
          {cell.number !== undefined && <Text aria-hidden style={styles.cellNumber}>{cell.number}</Text>}
          <Text aria-hidden style={[styles.cellLetter, { fontSize: size * 0.55 }]}>{letter}</Text>
        </Pressable>;
      })}
    </View>)}
  </View>;
}

const styles = StyleSheet.create({
  progress: { color: colors.muted, fontSize: 15, fontWeight: '700' },
  board: { alignSelf: 'center', gap: cellGap, padding: boardPadding, borderRadius: 16, backgroundColor: stampColors.forest },
  boardRow: { flexDirection: 'row', gap: cellGap },
  block: { borderRadius: 4, backgroundColor: '#285145' },
  cell: { borderWidth: 2, borderColor: 'transparent', borderRadius: 5, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFBF1' },
  activeCell: { backgroundColor: '#DCF0E5', borderColor: '#70AC90' },
  fixedCell: { backgroundColor: '#A9DEBF' },
  activeFixedCell: { borderColor: stampColors.green },
  incorrectCell: { borderColor: '#A23839', backgroundColor: tones.peach.paper },
  cellNumber: { position: 'absolute', top: 0, left: 2, color: colors.muted, fontSize: 9, fontWeight: '800' },
  cellLetter: { color: stampColors.forest, fontWeight: '900' },
  wordTitle: { color: stampColors.forest, fontSize: 14, fontWeight: '800' },
  hint: { color: stampColors.forest, backgroundColor: stampColors.mint, borderRadius: 13, padding: 12, fontSize: 15, lineHeight: 21 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 4 },
  tile: { flexBasis: 44, flexGrow: 1, maxWidth: 54, minHeight: 48, paddingVertical: 6, alignItems: 'center', justifyContent: 'center', borderRadius: 10 },
  bankTile: { backgroundColor: tones.yellow.paper, borderColor: tones.yellow.art, borderWidth: 1, borderBottomWidth: 3 },
  tileLetter: { color: colors.ink, fontSize: 24, fontWeight: '900' },
  error: { color: '#9A303E', fontSize: 15, fontWeight: '600' },
  reward: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 10, backgroundColor: tones.yellow.detail },
  rewardText: { color: tones.yellow.dark, fontSize: 14, fontWeight: '800' },
  success: { color: tones.mint.dark, fontSize: 18, fontWeight: '800' },
  stampRewardName: { color: stampColors.forest, fontSize: 16, fontWeight: '800', textAlign: 'center' },
});
