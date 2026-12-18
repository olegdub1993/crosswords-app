import type { Color } from '@/crossword/puzzles';

import inventionPuzzles from './invention-puzzles.json';
import miniaturePuzzles from './miniature-puzzles.json';

const inventions = [
  { id: 'airship', title: 'Літальна машина', color: 'mint' },
  { id: 'glass-clock', title: 'Годинник у склі', color: 'yellow' },
  { id: 'beetle', title: 'Механічний жук', color: 'lilac' },
  { id: 'telescope', title: 'Місячний телескоп', color: 'sky' },
  { id: 'music-box', title: 'Музична скринька', color: 'rose' },
  { id: 'electric-machine', title: 'Електрична машина', color: 'aqua' },
  { id: 'mechanical-bird', title: 'Механічний птах', color: 'sage' },
  { id: 'compass', title: 'Мандрівний компас', color: 'blue' },
  { id: 'steam-engine', title: 'Мініатюрний паровоз', color: 'apricot' },
  { id: 'orrery', title: 'Модель Сонячної системи', color: 'periwinkle' },
] as const satisfies readonly ExhibitDefinition<keyof typeof inventionPuzzles>[];

const miniatures = [
  { id: 'glass-castle', title: 'Замок під склом', color: 'sky' },
  { id: 'little-garden', title: 'Крихітний сад', color: 'mint' },
  { id: 'mountain-village', title: 'Село в горах', color: 'sage' },
  { id: 'lighthouse-island', title: 'Острів маяка', color: 'aqua' },
  { id: 'town-square', title: 'Місто на долоні', color: 'peach' },
  { id: 'coral-kingdom', title: 'Підводне царство', color: 'blue' },
  { id: 'snow-globe', title: 'Світ у сніговій кулі', color: 'lilac' },
  { id: 'dinosaur-island', title: 'Острів динозаврів', color: 'lime' },
  { id: 'moon-base', title: 'Станція на Місяці', color: 'slate' },
  { id: 'firefly-forest', title: 'Ліс світляків', color: 'periwinkle' },
] as const satisfies readonly ExhibitDefinition<keyof typeof miniaturePuzzles>[];

export type ExhibitId = keyof typeof inventionPuzzles | keyof typeof miniaturePuzzles;
type ExhibitionId = 'curious-inventions' | 'miniature-worlds';

type ExhibitDefinition<Id extends ExhibitId> = { id: Id; title: string; color: Color };
type Grid = { size: number; entries: { answer: string; row: number; col: number; direction: string }[] };
type Exhibit = ExhibitDefinition<ExhibitId> & {
  puzzles: { id: string; title: string; color: Color; rows: number; cols: number; entries: Grid['entries'] }[];
};

export type VowelExhibition = { id: ExhibitionId; title: string; exhibits: readonly Exhibit[] };

function buildExhibits<Id extends ExhibitId>(
  definitions: readonly ExhibitDefinition<Id>[], catalog: Record<Id, Grid[]>, prefix: string,
): Exhibit[] {
  return definitions.map(exhibit => ({
    ...exhibit,
    puzzles: catalog[exhibit.id].map(({ size, entries }, index) => ({
      id: `vowels-${prefix}-${exhibit.id}-${index + 1}`,
      title: `Кросворд ${index + 1}`,
      color: exhibit.color,
      rows: size,
      cols: size,
      entries,
    })),
  }));
}

export const galleryTitle = 'Галерея слів';

export const vowelExhibitions: readonly VowelExhibition[] = [
  { id: 'curious-inventions', title: 'Дивні винаходи', exhibits: buildExhibits(inventions, inventionPuzzles, 'inventions') },
  { id: 'miniature-worlds', title: 'Мініатюрні світи', exhibits: buildExhibits(miniatures, miniaturePuzzles, 'miniatures') },
];

export const galleryVowelGrids = vowelExhibitions.flatMap(exhibition => exhibition.exhibits.flatMap(exhibit => exhibit.puzzles));
