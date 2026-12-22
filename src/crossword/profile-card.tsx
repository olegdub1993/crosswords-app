import { SymbolView } from 'expo-symbols';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';

import { colors, common, Mark } from './design';
import { loadPlayerProfile, savePlayerProfile } from './storage';
import type { WorkshopRank } from './word-workshop';
import { RankIcon } from './word-workshop-card';

const avatars = {
  man: { label: 'Чоловічий', image: require('../../assets/avatars/man.png') },
  woman: { label: 'Жіночий', image: require('../../assets/avatars/woman.png') },
};

type Avatar = keyof typeof avatars;
type PlayerProfile = { name: string; avatar: Avatar | null };

const avatarOptions: Avatar[] = ['man', 'woman'];
const maxNameLength = 24;
const emptyProfile: PlayerProfile = { name: '', avatar: null };

function readProfile(raw: string | null): PlayerProfile {
  if (!raw) return emptyProfile;
  const value: Partial<PlayerProfile> | null = JSON.parse(raw);
  return {
    name: typeof value?.name === 'string' ? value.name.trim().slice(0, maxNameLength) : '',
    avatar: value?.avatar === 'man' || value?.avatar === 'woman' ? value.avatar : null,
  };
}

export function ProfileCard({ rank, points }: { rank?: WorkshopRank; points: number }) {
  const compact = useWindowDimensions().width < 350;
  const size = compact ? 60 : 74;
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [draft, setDraft] = useState<PlayerProfile | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    loadPlayerProfile().then(readProfile).then(value => {
      if (active) setProfile(value);
    }).catch(() => {
      if (!active) return;
      setProfile(emptyProfile);
      setError('Не вдалося відкрити профіль.');
    });
    return () => { active = false; };
  }, []);

  function save() {
    if (!draft) return;
    const next = { ...draft, name: draft.name.trim() };
    try {
      savePlayerProfile(JSON.stringify(next));
      setProfile(next);
      setDraft(null);
      setError('');
    } catch {
      setError('Не вдалося зберегти профіль. Спробуй ще раз.');
    }
  }

  if (!profile) return <ActivityIndicator accessibilityLabel="Завантажуємо профіль" color={colors.primary} />;

  function cancel() {
    setDraft(null);
    setError('');
  }

  return <>
    <View style={[styles.hero, compact && styles.compactHero]}>
      <View aria-hidden style={styles.ring} />
      <View aria-hidden style={[styles.ring, styles.innerRing]} />
      <View style={[styles.summary, compact && styles.compactSummary]}>
        <View aria-hidden style={[styles.badge, { width: size, height: size }]}>
          {profile.avatar
            ? <Image source={avatars[profile.avatar].image} style={styles.avatar} />
            : <Mark size={size - 18} />}
        </View>
        <View style={styles.identity}>
          <Text accessibilityRole="header" style={[styles.name, (compact || profile.name.length > 12) && styles.shortName]}>
            {profile.name || 'Гравець'}
          </Text>
          <View style={styles.rank}>
            {rank && <RankIcon rank={rank} size={24} />}
            <Text style={styles.rankTitle}>{rank?.title ?? 'Ще без звання'}</Text>
          </View>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Редагувати профіль"
          onPress={() => { setDraft(profile); setError(''); }}
          style={({ pressed }) => [styles.editButton, pressed && common.pressed]}>
          <SymbolView aria-hidden name={{ ios: 'pencil', android: 'edit', web: 'edit' }} size={20} tintColor="#FFF9E9" />
        </Pressable>
      </View>
      <View style={styles.score}>
        <Text aria-hidden style={styles.star}>✦</Text>
        <Text style={styles.scoreLabel}>Майстерність</Text>
        <Text style={styles.points}>{points.toLocaleString('uk-UA')}</Text>
      </View>
    </View>
    {!draft && !!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
    {draft && <Modal transparent animationType="fade" onRequestClose={cancel}>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.dialog} accessibilityViewIsModal onAccessibilityEscape={cancel}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.card} bounces={false}>
            <Text accessibilityRole="header" style={styles.title}>Редагувати профіль</Text>
            <View style={styles.field}>
              <Text style={styles.label}>Ім’я або нік</Text>
              <TextInput
                accessibilityLabel="Ім’я або нік"
                value={draft.name}
                onChangeText={name => setDraft({ ...draft, name })}
                placeholder="Як тебе називати?"
                placeholderTextColor={colors.muted}
                selectionColor={colors.primary}
                autoCapitalize="words"
                autoCorrect={false}
                maxLength={maxNameLength}
                returnKeyType="done"
                style={styles.input}
              />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Аватар</Text>
              <View accessibilityRole="radiogroup" accessibilityLabel="Аватар" style={styles.options}>
                {avatarOptions.map(avatar => {
                  const selected = draft.avatar === avatar;
                  return <Pressable
                    key={avatar}
                    accessibilityRole="radio"
                    accessibilityLabel={avatars[avatar].label + ' аватар'}
                    aria-checked={selected}
                    onPress={() => setDraft({ ...draft, avatar })}
                    style={({ pressed }) => [styles.option, selected && styles.selected, pressed && common.pressed]}>
                    <Image aria-hidden source={avatars[avatar].image} style={styles.portrait} />
                    {selected && <View aria-hidden style={styles.checkmark}><Text style={styles.checkmarkText}>✓</Text></View>}
                  </Pressable>;
                })}
              </View>
            </View>
            <View style={styles.actions}>
              <Pressable accessibilityRole="button" onPress={cancel}
                style={({ pressed }) => [styles.secondaryButton, styles.action, pressed && common.pressed]}>
                <Text style={styles.secondaryLabel}>Скасувати</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={save}
                style={({ pressed }) => [common.button, styles.action, pressed && common.pressed]}>
                <Text style={common.buttonText}>Зберегти</Text>
              </Pressable>
            </View>
            {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>}
  </>;
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.primary, borderRadius: 18, overflow: 'hidden', gap: 13, padding: 15 },
  compactHero: { padding: 12 },
  ring: {
    position: 'absolute', width: 228, height: 228, borderRadius: 114, left: -78, top: -62,
    borderWidth: 1, borderColor: '#FFFFFF1C',
  },
  innerRing: { width: 180, height: 180, borderRadius: 90, left: -53, top: -38, backgroundColor: '#FFFFFF0C' },
  summary: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  compactSummary: { gap: 8 },
  badge: { borderRadius: 40, borderWidth: 3, borderColor: '#FFF9E8', backgroundColor: colors.outer, alignItems: 'center', justifyContent: 'center' },
  avatar: { width: '100%', height: '100%', borderRadius: 40 },
  name: { fontWeight: '900', fontSize: 25, color: '#FFF9E8', letterSpacing: -0.6 },
  shortName: { fontSize: 20 },
  rank: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  rankTitle: { flexShrink: 1, color: '#FFDE8E', fontSize: 14, fontWeight: '800' },
  score: { flexDirection: 'row', gap: 6, alignItems: 'center', paddingTop: 10, borderTopWidth: 1, borderTopColor: '#FFFFFF30' },
  star: { color: colors.yellow, fontSize: 18 },
  scoreLabel: { flex: 1, color: '#D6EFE1', fontSize: 13, fontWeight: '700' },
  points: { color: '#FFF9E8', fontWeight: '900', fontSize: 19 },
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: '#19122777' },
  dialog: { width: '100%', maxWidth: 380, maxHeight: '100%', flexShrink: 1, borderRadius: 20, backgroundColor: colors.background, overflow: 'hidden' },
  card: { gap: 14, padding: 16 },
  identity: { flex: 1, gap: 5 },
  title: { color: colors.ink, fontSize: 21, fontWeight: '900', letterSpacing: -0.35 },
  field: { gap: 6 },
  label: { color: colors.ink, fontSize: 14, fontWeight: '800' },
  input: { minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white, paddingHorizontal: 12, paddingVertical: 8, color: colors.ink, fontSize: 16, fontWeight: '700' },
  options: { flexDirection: 'row', gap: 8 },
  option: { flex: 1, minWidth: 0, alignItems: 'center', position: 'relative', paddingHorizontal: 6, paddingVertical: 9, borderRadius: 14, borderWidth: 2, borderColor: colors.border, backgroundColor: colors.background },
  selected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  portrait: { width: 56, height: 56, borderRadius: 28 },
  checkmark: { position: 'absolute', top: 6, right: 6, width: 19, height: 19, borderRadius: 10, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  checkmarkText: { color: colors.white, fontSize: 11, fontWeight: '900' },
  actions: { flexDirection: 'row', gap: 8 },
  action: { flex: 1, paddingHorizontal: 6 },
  secondaryButton: { minHeight: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.outer },
  editButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14, backgroundColor: '#FFFFFF24' },
  secondaryLabel: { color: colors.primary, fontSize: 14, fontWeight: '800' },
  error: { color: '#9A303E', fontSize: 13 },
});
