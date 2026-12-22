import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { albumSections, isAnagramComplete, stampAlbums } from '@/anagrams/album';
import { anagramChipReward } from '@/anagrams/progress';
import { rechargeReward, rewardedAdChips, streakReward } from './chip-economy';
import { formatCountdown } from './chip-wallet';
import { colors, common } from './design';
import { mockRewardedAdDuration, useProgress } from './progress';

export function ChipOptions({ onLeave }: { onLeave?: () => void }) {
  const { chipWallet, claimChips, anagramWords, anagramLoadFailed } = useProgress();
  const [now, setNow] = useState(Date.now);
  const [failed, setFailed] = useState(false);
  const remaining = chipWallet.rechargeAt - now;
  const reward = remaining <= 0 ? 'recharge' : chipWallet.pendingStreakRewards ? 'streak' : null;
  useEffect(() => {
    if (reward) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [reward]);

  function playAnagram() {
    for (const album of stampAlbums) {
      for (const section of albumSections(anagramWords, album.collections)) {
        if (section.lock) continue;
        const puzzle = section.collection.puzzles.find(item => !isAnagramComplete(item, anagramWords));
        if (!puzzle) continue;
        onLeave?.();
        router.push({ pathname: '/anagrams/[id]', params: { id: puzzle.id, returnTo: 'game' } });
        return;
      }
    }
  }
  const canPlay = onLeave && !anagramLoadFailed && stampAlbums.some(album => album.collections.some(collection =>
    collection.puzzles.some(item => !isAnagramComplete(item, anagramWords))));

  return <View style={styles.box}>
    <Text style={styles.note}>{reward ? 'Бракує фішок? Уже є нагорода!' : 'До поповнення · ' + formatCountdown(remaining)}</Text>
    {reward && <Pressable accessibilityRole="button" style={styles.claim} onPress={() => {
      setFailed(claimChips(reward) === 'storage-error');
      setNow(Date.now());
    }}>
      <Text style={common.strong}>Забрати +{reward === 'recharge' ? rechargeReward : streakReward} фішок</Text>
    </Pressable>}
    {failed && <Text accessibilityRole="alert" style={styles.note}>Не вдалося зберегти нагороду.</Text>}
    <View style={styles.actions}>
      {canPlay && <Pressable accessibilityRole="button" onPress={playAnagram} style={styles.link}>
        <Text style={styles.label}>Анаграма · +{anagramChipReward}</Text>
      </Pressable>}
      <Pressable accessibilityRole="button" onPress={() => {
        onLeave?.();
        router.push('/shop');
      }} style={styles.link}>
        <Text style={styles.label}>Відео · +{rewardedAdChips} за {mockRewardedAdDuration / 1000} с ›</Text>
      </Pressable>
    </View>
  </View>;
}

const styles = StyleSheet.create({
  box: { padding: 8, borderRadius: 14, gap: 6, backgroundColor: colors.primarySoft },
  note: { color: colors.primaryDark, fontWeight: '700', textAlign: 'center', fontSize: 13 },
  actions: { flexDirection: 'row', gap: 6 },
  claim: { backgroundColor: colors.yellow, minHeight: 44, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  link: { flex: 1, minHeight: 44, borderRadius: 10, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center', padding: 4 },
  label: { textAlign: 'center', fontWeight: '800', color: colors.primary, fontSize: 12 },
});
