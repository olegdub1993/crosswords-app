import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { findAnagramInAlbum, isAnagramComplete } from '@/anagrams/album';
import { exhibitByVowelPuzzle } from '@/vowels/gallery';
import { colors, common } from './design';
import { useProgress } from './progress';
import { findSolvedWords, findVowelPuzzle, hasStarted, isPuzzleComplete, puzzles } from './puzzles';

type Resume = { order: number; mode: string; title: string; route: Href; done: number; total: number };

export function ResumeCard({ dailyId }: { dailyId: string }) {
  const { progress, drafts, anagramWords, leagueProgress } = useProgress();
  let recent: Resume | undefined;
  for (const [id, saved] of Object.entries(progress)) {
    if (!hasStarted(saved) || saved.complete || (saved.lastPlayed ?? 1) <= (recent?.order ?? 0)) continue;
    const vowel = exhibitByVowelPuzzle.has(id);
    const puzzle = vowel ? findVowelPuzzle(id) : puzzles.find(item => item.id === id);
    if (!puzzle || isPuzzleComplete(puzzle, saved)) continue;
    if ('leagueId' in puzzle && !leagueProgress.some(item => item.unlocked && item.league.id === puzzle.leagueId)) continue;
    recent = {
      order: saved.lastPlayed ?? 1, mode: vowel ? 'Додай голосні' : 'Кросворд',
      title: puzzle.title, done: findSolvedWords(puzzle, saved).length, total: puzzle.words.length,
      route: vowel ? { pathname: '/vowels/[id]', params: { id, returnTo: 'home' } }
        : { pathname: '/puzzle/[id]', params: { id } },
    };
  }
  for (const id of new Set([...Object.keys(drafts), ...Object.keys(anagramWords)])) {
    const done = anagramWords[id]?.length ?? 0;
    const order = drafts[id]?.lastPlayed ?? (done ? 1 : 0);
    if (order <= (recent?.order ?? 0)) continue;
    const entry = findAnagramInAlbum(id);
    if (!entry || isAnagramComplete(entry.anagram, anagramWords)) continue;
    recent = { order, mode: 'Анаграми', title: entry.collection.title + ' · ' + (entry.index + 1),
      done, total: entry.anagram.words.length,
      route: { pathname: '/anagrams/[id]', params: { id, returnTo: 'home' } } };
  }
  if (!recent || (typeof recent.route === 'object' && recent.route.params?.id === dailyId)) return null;
  const { route, mode, title, done, total } = recent;
  return <Pressable accessibilityRole="button" onPress={() => router.push(route)}
    style={({ pressed }) => [styles.row, pressed && common.pressed]}>
    <View style={{ flex: 1, gap: 3 }}>
      <Text style={styles.caption}>{mode} · Слова {done} із {total}</Text>
      <Text style={styles.title}>{title}</Text>
    </View>
    <Text style={styles.action}>Продовжити →</Text>
  </Pressable>;
}

const styles = StyleSheet.create({
  row: { backgroundColor: colors.primarySoft, padding: 13, borderRadius: 16, flexDirection: 'row', alignItems: 'center', gap: 10 },
  caption: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  title: { color: colors.primaryDark, fontWeight: '900', fontSize: 16 },
  action: { color: colors.primaryDark, fontWeight: '800', fontSize: 13 },
});
