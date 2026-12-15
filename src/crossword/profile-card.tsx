import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, common, Mark } from './design';
import { loadPlayerProfile, savePlayerProfile } from './storage';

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

export function ProfileCard() {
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

  if (!profile) return <ActivityIndicator accessibilityLabel="Завантажуємо профіль" color={colors.purple} />;

  return <View style={styles.card}>
    {draft ? <>
      <Text accessibilityRole="header" style={styles.title}>Оформлення профілю</Text>
      <View style={styles.field}>
        <Text style={styles.label}>Ім’я або нік</Text>
        <TextInput
          accessibilityLabel="Ім’я або нік"
          value={draft.name}
          onChangeText={name => setDraft({ ...draft, name })}
          placeholder="Як тебе називати?"
          placeholderTextColor={colors.muted}
          selectionColor={colors.purple}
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
              <Text style={styles.optionLabel}>{avatars[avatar].label}</Text>
              {selected && <View aria-hidden style={styles.checkmark}><Text style={styles.checkmarkText}>✓</Text></View>}
            </Pressable>;
          })}
        </View>
      </View>
      <View style={styles.actions}>
        <Pressable accessibilityRole="button" onPress={() => { setDraft(null); setError(''); }}
          style={({ pressed }) => [styles.secondaryButton, styles.action, pressed && common.pressed]}>
          <Text style={styles.secondaryLabel}>Скасувати</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={save}
          style={({ pressed }) => [common.button, styles.action, pressed && common.pressed]}>
          <Text style={common.buttonText}>Зберегти</Text>
        </Pressable>
      </View>
    </> : <View style={styles.summary}>
      <View aria-hidden style={styles.badge}>
        {profile.avatar
          ? <Image source={avatars[profile.avatar].image} style={styles.portrait} />
          : <Mark />}
      </View>
      <View style={styles.identity}>
        <Text accessibilityRole="header" style={styles.title}>{profile.name || 'Твій профіль'}</Text>
        <Pressable accessibilityRole="button" onPress={() => { setDraft(profile); setError(''); }}
          style={({ pressed }) => [styles.editButton, pressed && common.pressed]}>
          <Text style={styles.secondaryLabel}>{profile.name || profile.avatar ? 'Змінити профіль' : 'Налаштувати профіль'}</Text>
        </Pressable>
      </View>
    </View>}
    {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
  </View>;
}

const styles = StyleSheet.create({
  card: { gap: 14, borderRadius: 20, padding: 14, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  summary: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  badge: { width: 60, height: 60, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.outer },
  identity: { flex: 1, gap: 5 },
  title: { color: colors.ink, fontSize: 21, fontWeight: '900', letterSpacing: -0.35 },
  field: { gap: 6 },
  label: { color: colors.ink, fontSize: 14, fontWeight: '800' },
  input: { minHeight: 48, borderRadius: 12, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.background, paddingHorizontal: 12, paddingVertical: 8, color: colors.ink, fontSize: 16, fontWeight: '700' },
  options: { flexDirection: 'row', gap: 8 },
  option: { flex: 1, minWidth: 0, alignItems: 'center', gap: 5, position: 'relative', paddingHorizontal: 6, paddingVertical: 9, borderRadius: 14, borderWidth: 2, borderColor: colors.border, backgroundColor: colors.background },
  selected: { borderColor: colors.purple, backgroundColor: '#F1E9FF' },
  portrait: { width: 56, height: 56, borderRadius: 28 },
  optionLabel: { color: colors.ink, fontSize: 13, fontWeight: '800', textAlign: 'center' },
  checkmark: { position: 'absolute', top: 6, right: 6, width: 19, height: 19, borderRadius: 10, backgroundColor: colors.purple, alignItems: 'center', justifyContent: 'center' },
  checkmarkText: { color: colors.white, fontSize: 11, fontWeight: '900' },
  actions: { flexDirection: 'row', gap: 8 },
  action: { flex: 1, paddingHorizontal: 6 },
  secondaryButton: { minHeight: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.outer },
  editButton: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  secondaryLabel: { color: colors.purple, fontSize: 14, fontWeight: '800' },
  error: { color: '#9A303E', fontSize: 13 },
});
