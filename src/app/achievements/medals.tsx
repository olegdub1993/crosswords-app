import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { AchievementPage } from '@/crossword/achievement-page';
import { colors, common, MedalIcon, MedalPlate, tones } from '@/crossword/design';
import { CardProgressBar } from '@/crossword/league-ui';
import { useProgress } from '@/crossword/progress';
import { leagues, type LeagueId, type LeagueProgress } from '@/crossword/puzzles';

export default function MedalsScreen() {
  const { leagueProgress } = useProgress();
  const [selectedMedal, setSelectedMedal] = useState<LeagueId | null>(null);
  const medalDetails = leagueProgress.find(({ league }) => league.id === selectedMedal);

  return <AchievementPage title="Медалі за ліги">
    <View style={styles.section}>
      {leagueProgress.map(({ league, medal }) => {
        const tone = tones[league.tone];
        const status = medal ? 'Здобуто' : 'Ще не здобуто';
        return <Pressable key={league.id} accessibilityRole="button" accessibilityLabel={`${league.medal}. ${status}`}
          onPress={() => setSelectedMedal(league.id)}
          style={({ pressed }) => [
            styles.medalRow, medal && { backgroundColor: tone.detail, borderColor: tone.art }, pressed && common.pressed,
          ]}>
          <MedalIcon leagueId={league.id} size={56} muted={!medal} />
          <View style={styles.medalCopy}>
            <Text style={styles.medalTitle}>{league.medal}</Text>
            <Text style={[styles.status, medal && [styles.earnedStatus, { color: tone.dark, backgroundColor: tone.paper }]]}>
              {status}
            </Text>
          </View>
          <Text aria-hidden style={styles.arrow}>›</Text>
        </Pressable>;
      })}
    </View>
    {medalDetails && <MedalDetails standing={medalDetails} onClose={() => setSelectedMedal(null)} />}
  </AchievementPage>;
}

function MedalDetails({ standing, onClose }: { standing: LeagueProgress; onClose: () => void }) {
  const { height } = useWindowDimensions();
  const { league, medal, starterCompleted, unlocked } = standing;
  const total = league.starterIds.length;
  const tone = tones[league.tone];
  const previousLeague = leagues[leagues.indexOf(league) - 1];

  return <Modal transparent animationType="fade" onRequestClose={onClose}>
    <View style={styles.modalBackdrop}>
      <View accessibilityViewIsModal onAccessibilityEscape={onClose} style={[styles.modalSheet, { maxHeight: height - 32 }]}>
        <ScrollView style={styles.modalBody} contentContainerStyle={styles.modalContent} bounces={false}>
          <MedalPlate leagueId={league.id} size={102} />
          <Text accessibilityRole="header" style={styles.modalTitle}>{league.medal}</Text>
          <Text style={[styles.modalStatus, medal && { color: tone.dark, backgroundColor: tone.paper }]}>
            {medal ? 'Здобуто' : 'Ще не здобуто'}
          </Text>
          {medal ? <Text style={styles.modalDescription}>
            {starterCompleted === total ? 'Усі кросворди ліги розв’язано.' : 'Медаль збережено за попереднє проходження ліги.'}
          </Text> : <>
            <Text style={styles.modalDescription}>Розв’яжи всі кросворди цієї ліги, щоб здобути медаль.</Text>
            <View style={[styles.modalProgress, { backgroundColor: tone.paper }]}>
              <Text style={[styles.modalProgressText, { color: tone.dark }]}>Розв’язано {starterCompleted} із {total}</Text>
              <CardProgressBar completed={starterCompleted} total={total} tone={tone} />
            </View>
            {!unlocked && previousLeague && <Text style={styles.modalDescription}>
              Щоб відкрити лігу, набери {league.pointsToUnlock} балів у Лізі {previousLeague.name}.
            </Text>}
          </>}
        </ScrollView>
        <Pressable accessibilityRole="button" onPress={onClose}
          style={({ pressed }) => [common.button, styles.modalClose, pressed && common.pressed]}>
          <Text style={common.buttonText}>Закрити</Text>
        </Pressable>
      </View>
    </View>
  </Modal>;
}

const styles = StyleSheet.create({
  section: { gap: 9 },
  medalRow: {
    flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 16,
    borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white,
  },
  medalCopy: { flex: 1, gap: 4 },
  medalTitle: { color: colors.ink, fontSize: 17, fontWeight: '800' },
  status: { color: colors.muted, fontSize: 13, fontWeight: '700', alignSelf: 'flex-start' },
  earnedStatus: { paddingVertical: 3, paddingHorizontal: 8, borderRadius: 8 },
  modalBackdrop: {
    flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: '#261C377D',
  },
  modalSheet: { width: '100%', maxWidth: 388, borderRadius: 23, backgroundColor: colors.background, overflow: 'hidden' },
  modalBody: { flexGrow: 0, flexShrink: 1 },
  modalContent: { padding: 18, gap: 10, alignItems: 'center' },
  modalTitle: { color: colors.ink, fontSize: 25, fontWeight: '900', textAlign: 'center' },
  modalStatus: { color: colors.muted, backgroundColor: colors.outer, fontSize: 13, fontWeight: '800', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 8 },
  modalDescription: { color: colors.muted, fontSize: 14, lineHeight: 20, fontWeight: '600', textAlign: 'center' },
  modalProgress: { alignSelf: 'stretch', borderRadius: 12, padding: 10, gap: 5 },
  modalProgressText: { fontSize: 14, fontWeight: '800' },
  modalClose: { marginHorizontal: 18, marginBottom: 18 },
  arrow: { color: colors.primaryDark, fontSize: 25, fontWeight: '800' },
});
