import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { formatChips } from '@/crossword/chip-economy';
import { ChipIcon } from '@/crossword/chip-wallet';
import { useProgress } from '@/crossword/progress';
import { colors, common, tones } from '@/crossword/design';

import type { Anagram, AnagramWord } from './data';

type Tile = { id: number; letter: string };
type Attempt = { wordId?: string; selected: Tile[]; hintVisible: boolean; saveFailed: boolean };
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

export function AnagramGame({ anagram, onContinue, hasNext, stampEarned }: {
  anagram: Anagram; onContinue: () => void; hasNext: boolean; stampEarned: boolean;
}) {
  const { anagramWords, completeAnagramWord } = useProgress();
  const solved = new Set(anagramWords[anagram.id]);
  const [reward, setReward] = useState(0);
  const openWords = anagram.words.filter(word => !solved.has(word.id));
  const [attempt, setAttempt] = useState(() => startAttempt(openWords[0]?.id));
  const currentAttempt = useRef(attempt);
  const word = openWords.find(item => item.id === attempt.wordId);
  const won = openWords.length === 0;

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

  return <>
    <Text accessibilityLiveRegion="polite" style={styles.progress}>Слова · {anagram.words.length - openWords.length} із {anagram.words.length}</Text>
    <AnagramBoard anagram={anagram} filled={filled} placed={placed} word={word} solved={solved}
      incorrect={incorrect} onCellPress={pressCell} />
    {word && <>
      <View style={styles.wordHeader}>
        <Text style={styles.wordTitle}>
          {word.number} {word.direction === 'across' ? '→ По горизонталі' : '↓ По вертикалі'}
        </Text>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: attempt.hintVisible }}
          onPress={() => updateAttempt({ ...currentAttempt.current, hintVisible: !currentAttempt.current.hintVisible })}
          style={({ pressed }) => [styles.hintButton, pressed && common.pressed]}>
          <Text style={styles.hintButtonText}>{attempt.hintVisible ? 'Сховати підказку' : 'Показати підказку'}</Text>
        </Pressable>
      </View>
      {attempt.hintVisible && <Text accessibilityLiveRegion="polite" style={styles.hint}>{word.clue}</Text>}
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
      {stampEarned && <Text style={styles.success}>Марку здобуто!</Text>}
      <Pressable accessibilityRole="button" onPress={onContinue}
        style={({ pressed }) => [common.button, pressed && common.pressed]}>
        <Text style={common.buttonText}>{hasNext ? 'Наступна сторінка' : 'До розділу'}</Text>
      </Pressable>
    </>}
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
        if (!cell) return <View key={colIndex} style={dimensions} />;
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
  board: { alignSelf: 'center', gap: cellGap, padding: boardPadding, borderRadius: 16, backgroundColor: colors.darkPurple },
  boardRow: { flexDirection: 'row', gap: cellGap },
  cell: { borderWidth: 2, borderColor: 'transparent', borderRadius: 5, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.white },
  activeCell: { backgroundColor: colors.lavender, borderColor: tones.lilac.art },
  fixedCell: { backgroundColor: tones.mint.paper },
  activeFixedCell: { borderColor: tones.mint.art },
  incorrectCell: { borderColor: '#A23839', backgroundColor: tones.peach.paper },
  cellNumber: { position: 'absolute', top: 0, left: 2, color: colors.muted, fontSize: 9, fontWeight: '800' },
  cellLetter: { color: colors.ink, fontWeight: '900' },
  wordHeader: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, justifyContent: 'space-between' },
  wordTitle: { color: colors.darkPurple, fontSize: 14, fontWeight: '800' },
  hintButton: { minHeight: 44, paddingHorizontal: 10, borderRadius: 12, justifyContent: 'center', backgroundColor: tones.lilac.detail },
  hintButtonText: { color: colors.purple, fontSize: 13, fontWeight: '800' },
  hint: { color: colors.ink, backgroundColor: tones.lilac.detail, borderRadius: 13, padding: 12, fontSize: 15, lineHeight: 21 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 4 },
  tile: { flexBasis: 44, flexGrow: 1, maxWidth: 54, minHeight: 48, paddingVertical: 6, alignItems: 'center', justifyContent: 'center', borderRadius: 10 },
  bankTile: { backgroundColor: tones.yellow.paper, borderColor: tones.yellow.art, borderWidth: 1, borderBottomWidth: 3 },
  tileLetter: { color: colors.ink, fontSize: 24, fontWeight: '900' },
  error: { color: '#9A303E', fontSize: 15, fontWeight: '600' },
  reward: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 10, backgroundColor: tones.yellow.detail },
  rewardText: { color: tones.yellow.dark, fontSize: 14, fontWeight: '800' },
  success: { color: tones.mint.dark, fontSize: 18, fontWeight: '800' },
});
