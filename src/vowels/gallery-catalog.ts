import type { Color } from '@/crossword/puzzles';

import inventionPuzzles from './invention-puzzles.json';
import miniaturePuzzles from './miniature-puzzles.json';
import oceanPuzzles from './ocean-puzzles.json';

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

const oceanExhibits = [
  { id: 'ocean-coral', title: 'Коралова гілка', color: 'rose' },
  { id: 'ocean-urchin', title: 'Морський їжак', color: 'lilac' },
  { id: 'ocean-nautilus', title: 'Мушля наутилуса', color: 'sand' },
  { id: 'ocean-star', title: 'Морська зірка', color: 'apricot' },
  { id: 'ocean-seahorse', title: 'Морський коник', color: 'mint' },
  { id: 'ocean-jellyfish', title: 'Медуза', color: 'periwinkle' },
  { id: 'ocean-octopus', title: 'Восьминіг', color: 'coral' },
  { id: 'ocean-ray', title: 'Скат', color: 'sky' },
  { id: 'ocean-lanternfish', title: 'Риба-ліхтарик', color: 'aqua' },
  { id: 'ocean-whale', title: 'Кит', color: 'blue' },
] as const satisfies readonly ExhibitDefinition<keyof typeof oceanPuzzles>[];

export type ExhibitId = keyof typeof inventionPuzzles | keyof typeof miniaturePuzzles | keyof typeof oceanPuzzles;
type ExhibitionId = 'curious-inventions' | 'miniature-worlds' | 'ocean-depths';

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
  { id: 'ocean-depths', title: 'На дні океану', exhibits: buildExhibits(oceanExhibits, oceanPuzzles, 'ocean') },
];

export const galleryVowelGrids = vowelExhibitions.flatMap(exhibition => exhibition.exhibits.flatMap(exhibit => exhibit.puzzles));
