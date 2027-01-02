import { type ReactNode, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { ModeTutorial } from '@/crossword/mode-tutorial';
import { FragmentReward } from '@/crossword/monthly-art';
import { formatChips } from '@/crossword/chip-economy';
import { ChipIcon } from '@/crossword/chip-wallet';
import { useProgress, type AnagramWordResult } from '@/crossword/progress';
import { useReduceMotion, WorkshopRankArtwork, WorkshopRankCaption, workshopRankRewardTitle } from '@/crossword/puzzle-result';
import { colors, common, HintButton, SolvedBadge, tones, WordProgress } from '@/crossword/design';
import { AnagramHintMenu, type HintDialog } from '@/crossword/hint-menu';

import type { AlbumSection } from './album';
import { AlbumFrame, AlbumPopup, StampMeter, StampPreview, stampColors } from './album-ui';
import type { Anagram, AnagramWord } from './data';
import { anagramHintPrice, getAnagramFilled, getAnagramSparkCost, getAnagramTiles, type AnagramTile as Tile } from './progress';

type Attempt = {
  wordId?: string; selected: Tile[]; hintVisible: boolean; saveFailed: boolean;
};
const boardPadding = 8;
const cellGap = 3;

function startAttempt(wordId?: string): Attempt {
  return { wordId, selected: [], hintVisible: false, saveFailed: false };
}

export function AnagramGame({ anagram, section, heading, onBack, onContinue, hasNext, returnToGame }: {
  anagram: Anagram; section: AlbumSection; heading: ReactNode; onBack: () => void; onContinue: () => void; hasNext: boolean; returnToGame: boolean;
}) {
  const { anagramWords, anagramHints, anagramReveals, drafts, saveDraft, tutorials, chipWallet, completeAnagramWord, revealAnagramHint, revealAnagramSpark } = useProgress();
  const solved = new Set(anagramWords[anagram.id]);
  const [reward, setReward] = useState<AnagramWordResult>();
  const [hintDialog, setHintDialog] = useState<Exclude<HintDialog, 'confirm-word'> | null>(null);
  const [hintMessage, setHintMessage] = useState('');
  const hintApplied = useRef(false);
  const [resultStep, setResultStep] = useState<'result' | 'stamp' | 'rank' | 'closed'>('result');
  const reduceMotion = useReduceMotion();
  const openWords = anagram.words.filter(word => !solved.has(word.id));
  const revealed = anagramReveals[anagram.id] ?? [];
  const filled = getAnagramFilled(anagram, solved, revealed);
  const [attempt, setAttempt] = useState(() => {
    const draft = drafts[anagram.id];
    const active = openWords.find(item => item.id === draft?.wordId);
    if (!active || !draft) return startAttempt(openWords[0]?.id);
    const available = getAnagramTiles(active, filled);
    const selected = draft.tiles.flatMap(id => available.filter(tile => tile.id === id));
    return { ...startAttempt(active.id), selected };
  });
  const currentAttempt = useRef(attempt);
  const word = openWords.find(item => item.id === attempt.wordId);
  const won = openWords.length === 0;
  const showingStamp = resultStep === 'stamp';
  const rank = resultStep === 'rank' ? reward?.workshopRank : undefined;
  const nextStep = section.earned && resultStep === 'result' ? 'stamp'
    : (resultStep === 'result' || showingStamp) && reward?.workshopRank ? 'rank' : undefined;
  const continueLabel = returnToGame ? 'До гри' : hasNext ? 'Наступна сторінка' : 'До розділу';
  const resultAction = nextStep ? {
    label: nextStep === 'stamp' ? 'Переглянути марку' : 'Переглянути звання →', onPress: closeResult,
  } : showingStamp || (rank && section.earned) ? { label: returnToGame ? 'До гри' : 'До розділу', onPress: onBack }
    : { label: continueLabel, onPress: onContinue };
  const hintPurchased = !!word && anagramHints[anagram.id]?.includes(word.id);

  const emptyCells = word?.cells.filter(key => !filled.has(key)) ?? [];
  const placed = new Map(emptyCells.map((key, index) => [key, attempt.selected[index]]));
  const tiles = getAnagramTiles(word, filled);
  const incorrect = tiles.length > 0 && attempt.selected.length === tiles.length && !attempt.saveFailed;

  function updateAttempt(next: Attempt, persist = true) {
    if (persist && next.wordId && !next.saveFailed) saveDraft(anagram.id, next.wordId, next.selected.map(tile => tile.id));
    currentAttempt.current = next;
    setAttempt(next);
  }

  function saveWord(answered: AnagramWord, completedAttempt: Attempt) {
    const completed = completeAnagramWord(anagram.id, answered.id);
    if (completed === false) {
      updateAttempt({ ...completedAttempt, saveFailed: true });
      return;
    }
    applyTurn(completed);
  }

  function applyTurn(turn: AnagramWordResult) {
    if (turn.chips > 0) setReward(turn);
    const next = anagram.words.find(item => item.id === turn.wordId);
    const selected = next ? turn.tiles.map(id => ({ id, letter: next.letters[id] })) : [];
    const current = currentAttempt.current;
    updateAttempt({
      ...startAttempt(turn.wordId),
      selected,
      hintVisible: turn.wordId === current.wordId && current.hintVisible,
    }, false);
  }

  function selectTile(tile: Tile) {
    const current = currentAttempt.current;
    if (!word || current.wordId !== word.id || current.selected.some(item => item.id === tile.id)) return;
    setHintMessage('');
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
    if (nextId) {
      setHintMessage('');
      updateAttempt(startAttempt(nextId));
    }
  }

  function openHints() {
    hintApplied.current = false;
    setHintDialog('menu');
  }

  function showMeaning() {
    const current = currentAttempt.current;
    if (!word || current.wordId !== word.id || hintApplied.current) return;
    hintApplied.current = true;
    setHintDialog(null);
    const result = revealAnagramHint(anagram.id, word.id);
    if (result === 'revealed') updateAttempt({ ...current, hintVisible: true }, false);
    setHintMessage(result === 'storage-error' ? 'Не вдалося зберегти підказку.'
      : result === 'no-chips' ? 'Бракує фішок для підказки.' : '');
  }

  function useSpark() {
    if (!word || currentAttempt.current.wordId !== word.id || hintApplied.current) return;
    hintApplied.current = true;
    setHintDialog(null);
    const result = revealAnagramSpark(anagram.id, word.id);
    if (result.status === 'revealed') applyTurn(result.turn);
    setHintMessage(result.status === 'revealed' ? 'Іскра відкрила літеру.'
      : result.status === 'storage-error' ? 'Не вдалося зберегти підказку.'
      : result.status === 'no-chips' ? 'Бракує фішок для підказки.' : '');
  }

  function closeResult() {
    setResultStep(nextStep ?? 'closed');
  }

  return <>
    <AlbumFrame backLabel={returnToGame ? 'До гри' : 'Назад'} onBack={onBack} toolbarAction={word && <HintButton
      expanded={hintDialog !== null} onPress={openHints} />}>
      {heading}
      <WordProgress completed={anagram.words.length - openWords.length} total={anagram.words.length}
        filledColor={stampColors.green} emptyColor={stampColors.mint} />
      <AnagramBoard anagram={anagram} filled={filled} placed={placed} word={word} solved={solved} revealed={new Set(revealed)}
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
        {hintPurchased && attempt.hintVisible && <Text accessibilityLiveRegion="polite" style={styles.hint}>{word.clue}</Text>}
        {!!hintMessage && <Text accessibilityLiveRegion="polite" style={styles.feedback}>{hintMessage}</Text>}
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
        <SolvedBadge />
        <Pressable accessibilityRole="button" onPress={onContinue}
          style={({ pressed }) => [common.button, pressed && common.pressed]}>
          <Text style={common.buttonText}>{continueLabel}</Text>
        </Pressable>
      </>}
    </AlbumFrame>
    {hintDialog && word && <AnagramHintMenu dialog={hintDialog} wallet={chipWallet}
      meaningCost={hintPurchased ? 0 : anagramHintPrice} sparkCost={getAnagramSparkCost(revealed)} canSpark={emptyCells.length > 0}
      onClose={() => setHintDialog(null)} onBack={() => setHintDialog('menu')} onWallet={() => setHintDialog('wallet')}
      onMeaning={showMeaning} onSpark={useSpark} />}
    {!won && !tutorials.anagrams && <ModeTutorial mode="anagrams" />}
    {won && reward && resultStep !== 'closed' && <AlbumPopup
      title={rank ? workshopRankRewardTitle : showingStamp ? 'Марку здобуто!' : 'Розв’язано!'}
      artwork={rank ? <WorkshopRankArtwork rank={rank} reduceMotion={reduceMotion} />
        : showingStamp ? <StampPreview collection={section.collection} completed={section.completed} />
        : <View aria-hidden style={styles.resultIcon}><Text style={styles.resultCheck}>✓</Text></View>}
      primary={resultAction} dismissLabel={nextStep ? undefined : 'До сітки'} onClose={closeResult}>
      {rank ? <WorkshopRankCaption rank={rank} /> : showingStamp ? <Text style={styles.stampRewardName}>{section.collection.title}</Text> : <>
        <View style={styles.reward}><ChipIcon /><Text style={styles.rewardText}>+{formatChips(reward.chips)} до балансу</Text></View>
        <FragmentReward fragments={reward.fragments} />
        <View style={styles.resultProgress}>
          <Text style={styles.resultProgressText}>У розділі пройдено {section.completed} із {section.total} сторінок</Text>
          <StampMeter completed={section.completed} total={section.total} />
        </View>
      </>}
    </AlbumPopup>}
  </>;
}

function AnagramBoard({ anagram, filled, placed, word, solved, revealed, incorrect, onCellPress }: {
  anagram: Anagram;
  filled: ReadonlyMap<string, string>;
  placed: ReadonlyMap<string, Tile | undefined>;
  word?: AnagramWord;
  solved: ReadonlySet<string>;
  revealed: ReadonlySet<string>;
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
        const hinted = revealed.has(cell.key);
        const tile = placed.get(cell.key);
        const letter = fixed ?? tile?.letter;
        const active = word?.cells.includes(cell.key) ?? false;
        const position = `Рядок ${rowIndex + 1}, клітинка ${colIndex + 1}`;
        const label = tile ? `${position}, повернути ${tile.letter}` : `${position}, ${letter ?? 'порожньо'}`;

        return <Pressable key={cell.key} accessibilityRole="button" accessibilityLabel={label}
          accessibilityHint={hinted ? 'Літеру відкрито Іскрою' : undefined}
          accessibilityState={{ selected: active }}
          disabled={cell.wordIds.every(id => solved.has(id))}
          onPress={() => onCellPress(cell.key, cell.wordIds)}
          style={[styles.cell, dimensions, active && styles.activeCell, fixed && styles.fixedCell,
            hinted && styles.revealedCell, active && fixed && styles.activeFixedCell, incorrect && tile && styles.incorrectCell]}>
          {cell.number !== undefined && <Text aria-hidden style={styles.cellNumber}>{cell.number}</Text>}
          <Text aria-hidden style={[styles.cellLetter, { fontSize: size * 0.55 }]}>{letter}</Text>
        </Pressable>;
      })}
    </View>)}
  </View>;
}

const styles = StyleSheet.create({
  board: { alignSelf: 'center', gap: cellGap, padding: boardPadding, borderRadius: 16, backgroundColor: stampColors.forest },
  boardRow: { flexDirection: 'row', gap: cellGap },
  block: { borderRadius: 4, backgroundColor: '#285145' },
  cell: { borderWidth: 2, borderColor: 'transparent', borderRadius: 5, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFBF1' },
  activeCell: { backgroundColor: '#DCF0E5', borderColor: '#70AC90' },
  fixedCell: { backgroundColor: '#A9DEBF' },
  revealedCell: { backgroundColor: tones.yellow.paper },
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
  feedback: { color: colors.primaryDark, fontSize: 14, fontWeight: '700' },
  error: { color: '#9A303E', fontSize: 15, fontWeight: '600' },
  resultIcon: { width: 46, height: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: stampColors.mint },
  resultCheck: { color: stampColors.forest, fontSize: 27, fontWeight: '900' },
  resultProgress: { alignSelf: 'stretch', gap: 7, padding: 12, borderRadius: 12, backgroundColor: colors.white },
  resultProgressText: { color: stampColors.forest, fontSize: 13, fontWeight: '800', textAlign: 'center' },
  reward: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: 10, backgroundColor: tones.yellow.detail },
  rewardText: { color: tones.yellow.dark, fontSize: 14, fontWeight: '800' },
  stampRewardName: { color: stampColors.forest, fontSize: 16, fontWeight: '800', textAlign: 'center' },
});
