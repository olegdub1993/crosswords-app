import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AlbumFrame } from '@/anagrams/album-ui';
import { useProgress } from '@/crossword/progress';
import { getExhibitionProgress } from '@/vowels/gallery';
import { vowelExhibitions, type ExhibitId } from '@/vowels/gallery-catalog';
import { ExhibitCard, ExhibitPopup, ExhibitionCover, ExhibitionHall, galleryStyles } from '@/vowels/gallery-ui';

export default function CollectedExhibitionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const exhibition = vowelExhibitions.find(item => item.id === id);
  const { progress } = useProgress();
  const [selectedId, setSelectedId] = useState<ExhibitId>();
  const gallery = exhibition && getExhibitionProgress(exhibition, progress);
  const selected = gallery?.sections.find(section => section.earned && section.id === selectedId);

  return <>
    <AlbumFrame backLabel="До досягнень" onBack={() => router.dismissTo('/achievements')}>
      {exhibition && gallery ? <>
        <ExhibitionCover exhibition={exhibition} earned={gallery.earned} />
        {gallery.completed === gallery.total ? <ExhibitionHall exhibition={exhibition} />
          : <Text style={galleryStyles.subtitle}>Збери всі експонати, щоб відкрити повну виставку.</Text>}
        <View style={styles.grid}>
          {gallery.sections.map(section => <ExhibitCard key={section.id} section={section} viewing
            onPress={section.earned ? () => setSelectedId(section.id) : undefined} />)}
        </View>
      </> : <Text accessibilityRole="header" style={galleryStyles.title}>Виставку не знайдено</Text>}
    </AlbumFrame>
    {selected && <ExhibitPopup section={selected} onClose={() => setSelectedId(undefined)} />}
  </>;
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 9 },
});
