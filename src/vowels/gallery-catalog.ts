import type { Color } from '@/crossword/puzzles';

import inventionPuzzles from './invention-puzzles.json';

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
] as const satisfies readonly { id: keyof typeof inventionPuzzles; title: string; color: Color }[];

export const galleryTitle = 'Галерея слів';

export const vowelExhibitions = [{
  id: 'curious-inventions',
  title: 'Дивні винаходи',
  exhibits: inventions.map(exhibit => ({
    ...exhibit,
    puzzles: inventionPuzzles[exhibit.id].map(({ size, entries }, index) => ({
      id: `vowels-inventions-${exhibit.id}-${index + 1}`,
      title: `Кросворд ${index + 1}`,
      color: exhibit.color,
      rows: size,
      cols: size,
      entries,
    })),
  })),
}] as const;

export type VowelExhibition = (typeof vowelExhibitions)[number];
export type ExhibitId = VowelExhibition['exhibits'][number]['id'];

export const galleryVowelGrids = vowelExhibitions.flatMap(exhibition => exhibition.exhibits.flatMap(exhibit => exhibit.puzzles));
