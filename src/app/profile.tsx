import { router, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, AppState, Image, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { useAchievementSummary } from '@/crossword/achievement-summary';
import { formatChips, streakLength, streakRewardProgress } from '@/crossword/chip-economy';
import { BadgeArtwork, colors, common, Frame, IconButton, MedalIcon } from '@/crossword/design';
import { ProfileCard } from '@/crossword/profile-card';
import { useProgress } from '@/crossword/progress';

const shortcuts = {
  awards: { title: 'Досягнення', paper: '#C8EAD7', ink: '#194C3B', href: '/achievements' },
  chips: { title: 'Фішки', paper: '#FFE6AC', ink: '#674015', href: '/chips' },
  streak: { title: 'Серія днів', paper: '#FBD6C7', ink: '#753628', href: { pathname: '/chips', params: { section: 'streak' } } },
  shop: { title: 'Магазин', paper: '#CFE5F7', ink: '#204866', href: '/shop' },
} as const satisfies Record<string, { title: string; paper: string; ink: string; href: Href }>;

const images = {
  chips: require('../../assets/profile/chips.png'),
  streak: require('../../assets/profile/streak.png'),
  shop: require('../../assets/profile/shop.png'),
};

function formatAwards(count: number) {
  const last = count % 10;
  const teen = count % 100 >= 11 && count % 100 <= 14;
  if (!teen && last === 1) return count + ' нагорода';
  if (!teen && last >= 2 && last <= 4) return count + ' нагороди';
  return count + ' нагород';
}

export default function ProfileScreen() {
  const { error, ready } = useProgress();
  return <Frame>
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <IconButton label="Назад" icon="‹" onPress={() => router.canGoBack() ? router.back() : router.replace('/')} />
        <Text accessibilityRole="header" style={styles.title}>Профіль</Text>
      </View>
      {ready ? <PlayerOverview /> : <ActivityIndicator accessibilityLabel="Завантажуємо профіль" color={colors.primary} />}
      {error && <Text accessibilityRole="alert" style={styles.error}>На цьому пристрої не вдалося зберегти або відновити прогрес.</Text>}
    </ScrollView>
  </Frame>;
}

function PlayerOverview() {
  const { chipWallet, totalPoints, previewTitle } = useProgress();
  const { current, totalEarned, anagramLoadFailed } = useAchievementSummary();
  const [now, setNow] = useState(Date.now);
  const days = streakRewardProgress(chipWallet, now);
  useEffect(() => {
    const midnight = new Date(now).setHours(24, 0, 0, 0);
    const timer = setTimeout(() => setNow(Date.now()), midnight - Date.now() + 50);
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') setNow(Date.now());
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [now]);

  return <>
    <ProfileCard rank={current} points={totalPoints} />
    <View style={styles.group}>
      <Text accessibilityRole="header" style={styles.heading}>Швидкий доступ</Text>
      <View style={styles.row}>
        <Shortcut id="awards" detail={formatAwards(totalEarned)} />
        <Shortcut id="chips" detail={formatChips(chipWallet.balance)} />
      </View>
      <View style={styles.row}>
        <Shortcut id="streak" detail={days + ' із ' + streakLength + ' днів'} />
        <Shortcut id="shop" detail="Фішки за відео" />
      </View>
    </View>
    {__DEV__ && (
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/scenarios')}
        style={({ pressed }) => [styles.scenarioButton, pressed && common.pressed]}
      >
        <Text style={styles.scenarioLabel}>Сценарії{previewTitle ? ` · ${previewTitle}` : ''}</Text>
      </Pressable>
    )}
    {anagramLoadFailed && <Text accessibilityRole="alert" style={styles.error}>Частину прогресу анаграм не вдалося відновити.</Text>}
  </>;
}

function Shortcut({ id, detail }: { id: keyof typeof shortcuts; detail: string }) {
  const { title, href, paper, ink } = shortcuts[id];
  const compact = useWindowDimensions().width < 350;
  const size = compact ? 54 : 62;
  return <Pressable accessibilityRole="button" accessibilityLabel={title + '. ' + detail}
    onPress={() => router.push(href)}
    style={({ pressed }) => [styles.tile, { backgroundColor: paper }, compact && styles.compactTile, pressed && common.pressed]}>
    <Text aria-hidden style={[styles.arrow, { color: ink }]}>›</Text>
    <View aria-hidden style={styles.art}>
      {id === 'awards' ? <>
        <View style={[styles.side, { transform: [{ translateX: -size / 2 }, { rotate: '-15deg' }] }]}>
          <MedalIcon leagueId="bronze" size={size * 0.85} />
        </View>
        <Image source={require('../../assets/anagram-stamps/carpathians-lake.png')} resizeMode="stretch"
          style={[styles.side, { width: size * 0.74, height: size * 0.94, transform: [{ translateX: size / 2 }, { rotate: '15deg' }] }]} />
        <BadgeArtwork collectionId="nature" size={size} />
      </> : <Image source={images[id]} resizeMode="contain" style={styles.image} />}
    </View>
    <View style={styles.copy}>
      <Text style={[styles.name, compact && styles.compactName, { color: ink }]}>{title}</Text>
      <Text style={[styles.detail, { color: ink }]}>{detail}</Text>
    </View>
  </Pressable>;
}

const styles = StyleSheet.create({
  content: { padding: 16, gap: 15 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  title: { flex: 1, color: colors.ink, fontSize: 28, fontWeight: '900', letterSpacing: -0.8 },
  group: { gap: 10 },
  heading: { color: colors.ink, fontWeight: '900', fontSize: 21, letterSpacing: -0.5 },
  row: { flexDirection: 'row', gap: 10 },
  tile: { flex: 1, minWidth: 0, borderRadius: 18, padding: 13, minHeight: 162, justifyContent: 'space-between', gap: 7 },
  compactTile: { paddingHorizontal: 10, minHeight: 154 },
  arrow: { position: 'absolute', top: 5, right: 11, fontSize: 19, fontWeight: '800' },
  art: { height: 80, justifyContent: 'center', alignItems: 'center' },
  side: { position: 'absolute' },
  image: { width: '100%', height: '100%', maxWidth: 100 },
  copy: { gap: 4 },
  name: { fontSize: 17, fontWeight: '900', letterSpacing: -0.4 },
  compactName: { fontSize: 15 },
  detail: { fontSize: 12, fontWeight: '700' },
  scenarioButton: {
    alignSelf: 'flex-start',
    justifyContent: 'center',
    minHeight: 44,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  scenarioLabel: { color: colors.primary, fontWeight: '800', fontSize: 14 },
  error: { color: '#9A303E', fontSize: 13 },
});
