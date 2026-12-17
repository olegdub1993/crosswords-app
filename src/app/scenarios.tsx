import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { colors, common, Frame, IconButton } from '@/crossword/design';
import { useProgress } from '@/crossword/progress';
import { createScenarioProgress, scenarioGroups } from '@/crossword/scenarios';

export default function ScenariosScreen() {
  const { ready, previewTitle, setPreview } = useProgress();

  return <Frame>
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <IconButton label="Назад" icon="‹" onPress={() => router.dismissTo('/')} />
        <Text accessibilityRole="header" style={styles.title}>Сценарії</Text>
      </View>
      <Text style={styles.description}>
        {previewTitle ? `Активний сценарій · ${previewTitle}` : 'Зараз відкрито твій прогрес.'}
      </Text>
      {previewTitle && <Pressable accessibilityRole="button" style={common.button} onPress={() => {
        setPreview(null);
        router.dismissTo('/');
      }}>
        <Text style={common.buttonText}>Мій прогрес</Text>
      </Pressable>}
      {scenarioGroups.map(group => <View key={group.title} style={styles.section}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>{group.title}</Text>
        {group.scenarios.map(scenario => <Pressable key={scenario.title} accessibilityRole="button"
          disabled={!ready} accessibilityState={{ disabled: !ready }}
          onPress={() => {
            setPreview({
              title: scenario.title, progress: createScenarioProgress(scenario), anagramWords: scenario.anagramWords,
            });
            router.replace(scenario.destination);
          }}
          style={({ pressed }) => [styles.row, (pressed || !ready) && common.pressed]}>
          <Text style={styles.rowTitle}>{scenario.title}</Text>
          <Text aria-hidden style={styles.arrow}>›</Text>
        </Pressable>)}
      </View>)}
    </ScrollView>
  </Frame>;
}

const styles = StyleSheet.create({
  content: { padding: 18, gap: 14 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  title: { color: colors.ink, fontSize: 30, fontWeight: '900' },
  description: { color: colors.muted, fontSize: 14 },
  section: { gap: 6 },
  sectionTitle: { color: colors.ink, fontSize: 19, fontWeight: '800', marginVertical: 4 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 44, paddingHorizontal: 12, paddingVertical: 6, borderWidth: 1, borderColor: colors.border, borderRadius: 12, backgroundColor: colors.white },
  rowTitle: { color: colors.ink, fontWeight: '700', fontSize: 15, flex: 1 },
  arrow: { color: colors.purple, fontWeight: '800', fontSize: 23 },
});
