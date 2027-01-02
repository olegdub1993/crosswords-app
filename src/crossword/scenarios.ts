import type { Href } from 'expo-router';

import { sectionUnlockPages, stampAlbums, stampSketchPages, type AnagramWords, type StampAlbum } from '@/anagrams/album';
import type { Anagram } from '@/anagrams/data';
import { galleryTitle, vowelExhibitions, type VowelExhibition } from '@/vowels/gallery-catalog';
import { fragmentCount, monthKey, welcomeTitle, type IllustrationDays } from './monthly';

import { allCrosswords, findVowelPuzzle, leagues, localDay, puzzles, weeklyPuzzles, type League, type LeagueId, type SavedProgress } from './puzzles';

import { weeklyPuzzleTitle } from './weekly';
import { workshopTitle } from './word-workshop';

type Scenario = {
  title: string;
  destination: Href;
  completed: readonly string[];
  finalPuzzleId?: string;
  weeklyElapsedDays?: number;
  illustration?: 'partial' | 'today' | 'final' | 'complete';
  welcome?: 'first' | 'final' | 'earned';
  anagramWords?: AnagramWords;
  mockNoAdsPurchased?: boolean;
  previousAd?: { minutesAgo: number; completedAtLastShow: number };
};

const [students, apprentices] = leagues;
const puzzlesById = new Map([...allCrosswords, ...weeklyPuzzles].map(puzzle => [puzzle.id, puzzle]));
const longestTitlesFirst = [...students.collections].sort((a, b) => b.badge.title.length - a.badge.title.length);
const [apprenticeNature] = apprentices.collections;
const allStarters = leagues.flatMap(league => league.starterIds);
const adPuzzle = students.puzzles[0];
const adScenarioCompleted = students.puzzles.filter(puzzle => puzzle.collectionId !== adPuzzle.collectionId).map(puzzle => puzzle.id);

const badgeScenario = (title: string, completed: readonly string[]): Scenario =>
  ({ title, destination: '/achievements/badges', completed });

const medalScenario = (title: string, completed: readonly string[]): Scenario =>
  ({ title, destination: '/achievements/medals', completed });

const leagueScenario = (title: string, id: LeagueId, completed: readonly string[]): Scenario =>
  ({ title, destination: { pathname: '/league/[id]', params: { id } }, completed });

const finishScenario = (title: string, completed: readonly string[], finalPuzzleId: string): Scenario => ({
  title,
  destination: { pathname: '/puzzle/[id]', params: { id: finalPuzzleId } },
  completed: completed.filter(id => id !== finalPuzzleId),
  finalPuzzleId,
});

const advertisingScenarios: Scenario[] = [
  finishScenario('Другий кросворд · ще без реклами', adScenarioCompleted.slice(0, 1), adPuzzle.id),
  finishScenario('Перший показ · третій кросворд', adScenarioCompleted.slice(0, 2), adPuzzle.id),
  {
    ...finishScenario('Повторний показ · 2 нові кросворди, 10 хв минули', adScenarioCompleted.slice(0, 4), adPuzzle.id),
    previousAd: { minutesAgo: 11, completedAtLastShow: 3 },
  },
  {
    ...finishScenario('Без показу · 10 хв ще не минули', adScenarioCompleted.slice(0, 4), adPuzzle.id),
    previousAd: { minutesAgo: 2, completedAtLastShow: 3 },
  },
  {
    ...finishScenario('Без показу · лише 1 новий кросворд', adScenarioCompleted.slice(0, 3), adPuzzle.id),
    previousAd: { minutesAgo: 11, completedAtLastShow: 3 },
  },
  {
    ...finishScenario('«Без реклами» · наступний кросворд без показу', adScenarioCompleted.slice(0, 2), adPuzzle.id),
    mockNoAdsPurchased: true,
  },
  { title: 'Магазин · тестова покупка «Без реклами»', destination: '/shop', completed: [] },
  { title: 'Магазин · ролик за +20 фішок після покупки', destination: '/shop', completed: [], mockNoAdsPurchased: true },
];

function completedAtScore(league: League, target: number) {
  const combinations = new Map<number, string[]>([[0, []]]);
  for (const puzzle of league.puzzles) {
    for (const [score, ids] of Array.from(combinations)) {
      const next = score + puzzle.points;
      if (next <= target && !combinations.has(next)) combinations.set(next, [...ids, puzzle.id]);
    }
    const result = combinations.get(target);
    if (result) return result;
  }
  throw new Error('Недосяжний бал сценарію для ' + league.id);
}

const firstLeaguePreview = leagueScenario(
  `Перегляд Ліги ${apprentices.name} · ${apprenticeNature.puzzles.length} кросвордів на тему`,
  apprentices.id,
  [],
);

const accessScenarios = leagues.slice(1).flatMap((league, index) => {
  const prerequisite = leagues[index];
  const earlier = leagues.slice(0, index).flatMap(item => item.starterIds);
  return [league.pointsToUnlock - 5, league.pointsToUnlock].map(score => leagueScenario(
    `${league.title} · ${score} із ${league.pointsToUnlock} балів`, league.id,
    [...earlier, ...completedAtScore(prerequisite, score)],
  ));
});

function completedToUnlockLeague(index: number) {
  return leagues.slice(0, index).flatMap((league, previous) => completedAtScore(league, leagues[previous + 1].pointsToUnlock));
}

const justUnlockedApprentices = completedToUnlockLeague(1);
const finishThemeScenarios = leagues.map((league, index) => {
  const collection = index === 0 ? longestTitlesFirst[0] : league.collections[0];
  const { puzzles, badgePuzzleIds } = collection;
  const finalPuzzle = puzzles.find(puzzle => puzzle.bonus) ?? puzzles[0];
  const total = badgePuzzleIds.length;
  return finishScenario(
    `Відзнака за тему · ${league.title} · ${total - 1} із ${total}`,
    [...completedToUnlockLeague(index), ...badgePuzzleIds],
    finalPuzzle.id,
  );
});

const finishLeagueScenarios = leagues.map((league, index) => finishScenario(
  `Отримати медаль · ${league.title}`,
  leagues.slice(0, index + 1).flatMap(item => item.starterIds),
  league.starterIds[0],
));

const leagueProgressScenarios = leagues.map((league, index) => {
  const { completed, finalPuzzleId } = finishLeagueScenarios[index];
  const total = league.starterIds.length;
  return {
    ...leagueScenario(`${league.title} · ${total - 1} із ${total} кросвордів`, league.id, completed),
    finalPuzzleId,
  };
});

function completedAnagramWords(pages: readonly Anagram[]): AnagramWords {
  return Object.fromEntries(pages.map(({ id, words }) => [id, words.map(word => word.id)]));
}

function albumScenario(
  title: string, destination: Href, completedPages: readonly Anagram[], partialPage?: Anagram,
): Scenario {
  const anagramWords = completedAnagramWords(completedPages);
  return {
    title, destination, completed: [],
    anagramWords: partialPage ? { ...anagramWords, [partialPage.id]: partialPage.words.slice(0, -1).map(word => word.id) } : anagramWords,
  };
}

function stampAlbumScenarios(album: StampAlbum, rewardTitle: string): Scenario[] {
  const [first, second, third] = album.collections;
  const pages = album.collections.flatMap(collection => collection.puzzles);
  const lastPage = pages.at(-1)!;
  const collection: Href = { pathname: '/anagrams/album/[id]', params: { id: album.id } };

  return [
    albumScenario('Порожній альбом · 0 із 10 марок', collection, []),
    albumScenario(
      `До відкриття розділу · ${sectionUnlockPages - 1} із ${sectionUnlockPages} сторінок`,
      collection, first.puzzles.slice(0, sectionUnlockPages - 1), first.puzzles[sectionUnlockPages - 1],
    ),
    albumScenario(
      'Здобута марка, ескіз і остання сторінка',
      collection, [...first.puzzles, ...second.puzzles.slice(0, stampSketchPages), ...third.puzzles.slice(0, -1)],
      third.puzzles.at(-1),
    ),
    albumScenario(
      'Останнє слово до десятої марки',
      { pathname: '/anagrams/[id]', params: { id: lastPage.id } }, pages.slice(0, -1), lastPage,
    ),
    albumScenario(`Усі 10 марок · ${rewardTitle}`, collection, pages),
  ];
}

const [cityAlbum, atticAlbum, carpathianAlbum] = stampAlbums;

function exhibitionScenarios(exhibition: VowelExhibition): Scenario[] {
  const [first] = exhibition.exhibits;
  const finalPuzzle = first.puzzles.at(-1)!;
  return [
    {
      title: `${exhibition.title} · одна літера до першого експоната`,
      destination: { pathname: '/vowels/[id]', params: { id: finalPuzzle.id } },
      completed: first.puzzles.slice(0, -1).map(({ id }) => id),
      finalPuzzleId: finalPuzzle.id,
    },
    {
      title: `${exhibition.title} · усі ${exhibition.exhibits.length} експонатів`,
      destination: { pathname: '/vowel-exhibitions/[id]', params: { id: exhibition.id } },
      completed: exhibition.exhibits.flatMap(exhibit => exhibit.puzzles.map(({ id }) => id)),
    },
  ];
}

function workshopScenarios(): Scenario[] {
  const pages = stampAlbums.flatMap(album => album.collections.flatMap(collection => collection.puzzles));
  const vowelIds = vowelExhibitions.flatMap(exhibition => exhibition.exhibits.flatMap(exhibit => exhibit.puzzles.map(({ id }) => id)));
  const classicIds = puzzles.map(({ id }) => id);
  const lastPage = pages.at(-1)!;
  const lastVowelId = vowelIds.at(-1)!;
  const lastClassicId = classicIds.at(-1)!;

  return [
    {
      title: 'Вітрина · Оглядач і чотири колекції', destination: '/achievements',
      completed: [...students.starterIds, ...apprentices.collections.slice(0, 3).flatMap(item => item.badgePuzzleIds),
        ...apprentices.collections[3].badgePuzzleIds.slice(0, 4), ...vowelIds.slice(0, 29),
        ...vowelExhibitions[1].exhibits.flatMap(exhibit => exhibit.puzzles.map(({ id }) => id)).slice(0, 14)],
      anagramWords: completedAnagramWords([...pages.slice(0, 39), ...atticAlbum.collections[0].puzzles]),
    },
    {
      title: 'Вітрина · усі нагороди', destination: '/achievements',
      completed: [...classicIds, ...vowelIds], anagramWords: completedAnagramWords(pages),
    },
    {
      ...finishScenario('Читач · одна літера в класичному кросворді', [...classicIds.slice(0, 2), ...vowelIds.slice(0, 2)], classicIds[2]),
      anagramWords: completedAnagramWords(pages.slice(0, 2)),
    },
    {
      ...albumScenario('Читач · одне слово в анаграмі', { pathname: '/anagrams/[id]', params: { id: pages[1].id } }, pages.slice(0, 1), pages[1]),
      completed: [...classicIds.slice(0, 3), ...vowelIds.slice(0, 2)],
    },
    {
      title: 'Читач · одна літера в «Додай голосні»',
      destination: { pathname: '/vowels/[id]', params: { id: vowelIds[1] } },
      completed: [...classicIds.slice(0, 3), vowelIds[0]], finalPuzzleId: vowelIds[1],
      anagramWords: completedAnagramWords(pages.slice(0, 2)),
    },
    {
      ...finishScenario('Лексикограф · бейдж, медаль і звання', [...classicIds, ...vowelIds], lastClassicId),
      anagramWords: completedAnagramWords(pages),
    },
    {
      ...albumScenario('Лексикограф · остання марка і звання', { pathname: '/anagrams/[id]', params: { id: lastPage.id } }, pages.slice(0, -1), lastPage),
      completed: [...classicIds, ...vowelIds],
    },
    {
      title: 'Лексикограф · останній експонат і звання',
      destination: { pathname: '/vowels/[id]', params: { id: lastVowelId } },
      completed: [...classicIds, ...vowelIds.slice(0, -1)], finalPuzzleId: lastVowelId,
      anagramWords: completedAnagramWords(pages),
    },
  ];
}

const [firstWeekly, secondWeekly] = weeklyPuzzles;
const lastWeekly = weeklyPuzzles[weeklyPuzzles.length - 1];
const completeWeeklyArchiveDay = weeklyPuzzles.length * 7;
const weeklyScenarios: Scenario[] = [
  { title: 'День 1 · перший тиждень', destination: '/', completed: [], weeklyElapsedDays: 0 },
  { title: 'День 7 · перший кросворд розпочато', destination: '/', completed: [], finalPuzzleId: firstWeekly.id, weeklyElapsedDays: 6 },
  { title: 'День 8 · другий тиждень і прогрес в архіві', destination: '/', completed: [], finalPuzzleId: firstWeekly.id, weeklyElapsedDays: 7 },
  { title: 'День 15 · перші два кросворди в архіві', destination: '/weekly/archive', completed: [firstWeekly.id], finalPuzzleId: secondWeekly.id, weeklyElapsedDays: 14 },
  { title: `Тиждень ${weeklyPuzzles.length} · останній кросворд`, destination: '/', completed: [], weeklyElapsedDays: completeWeeklyArchiveDay - 7 },
  {
    title: `День ${completeWeeklyArchiveDay + 1} · усі ${weeklyPuzzles.length} кросворди в архіві`,
    destination: '/weekly/archive',
    completed: weeklyPuzzles.slice(0, -1).map(puzzle => puzzle.id),
    finalPuzzleId: lastWeekly.id,
    weeklyElapsedDays: completeWeeklyArchiveDay,
  },
];

export const scenarioGroups: { title: string; scenarios: Scenario[] }[] = [
  { title: 'Таємна ілюстрація місяця', scenarios: [
    { title: '12 із 20 · до гри', destination: '/', completed: [], illustration: 'partial' },
    { title: 'Фрагмент дня вже відкрито', destination: '/achievements', completed: [], illustration: 'today' },
    { ...finishScenario('19 із 20 · одна літера до картини', [], students.puzzles[0].id), illustration: 'final' },
    { title: 'Усі 12 ілюстрацій', destination: '/achievements/illustrations', completed: [], illustration: 'complete' },
    { title: 'Вітальна ілюстрація · день 1', destination: '/', completed: [], welcome: 'first' },
    { ...finishScenario('Вітальна ілюстрація · останній фрагмент', [], students.puzzles[0].id), welcome: 'final' },
    { title: `«${welcomeTitle}» у колекції`, destination: '/achievements/illustrations', completed: [], welcome: 'earned' },
  ] },
  { title: weeklyPuzzleTitle, scenarios: weeklyScenarios },
  { title: workshopTitle, scenarios: workshopScenarios() },
  { title: 'Реклама й магазин', scenarios: advertisingScenarios },
  {
    title: 'Колекції анаграм',
    scenarios: [
      albumScenario('Анаграми · значення слова й Іскра', { pathname: '/anagrams/[id]', params: { id: 'kvitka' } }, []),
      albumScenario('Три колекції · місто 1, горище 5, Карпати 2 марки', '/anagrams', [
        ...cityAlbum.collections[0].puzzles,
        ...atticAlbum.collections.slice(0, 5).flatMap(collection => collection.puzzles),
        ...carpathianAlbum.collections.slice(0, 2).flatMap(collection => collection.puzzles),
      ]),
    ],
  },
  { title: cityAlbum.title, scenarios: stampAlbumScenarios(cityAlbum, 'панорама міста') },
  { title: atticAlbum.title, scenarios: stampAlbumScenarios(atticAlbum, 'ілюстрація горища') },
  { title: carpathianAlbum.title, scenarios: stampAlbumScenarios(carpathianAlbum, 'панорама Карпат') },
  { title: galleryTitle, scenarios: vowelExhibitions.flatMap(exhibitionScenarios) },
  {
    title: 'Бейджі в досягненнях',
    scenarios: [
      badgeScenario('Без бейджів', []),
      ...[1, 2, 3, 4, 8].map(count => badgeScenario(
        count === 1 ? '1 бейдж' : count < 5 ? `${count} бейджі` : `${count} бейджів`,
        longestTitlesFirst.slice(0, count).flatMap(collection => collection.badgePuzzleIds),
      )),
      badgeScenario('Відзнака Натураліста в Лізі підмайстрів', [...justUnlockedApprentices, ...apprenticeNature.badgePuzzleIds]),
      badgeScenario('Усі відзнаки Натураліста', [
        ...leagues.slice(0, -1).flatMap(league => league.starterIds),
        ...leagues[leagues.length - 1].collections[0].badgePuzzleIds,
      ]),
    ],
  },
  { title: 'Доступ до ліг', scenarios: [firstLeaguePreview, ...accessScenarios] },
  { title: 'Прогрес ліг', scenarios: leagueProgressScenarios },
  {
    title: 'Медалі в досягненнях',
    scenarios: [
      medalScenario(students.medal, students.starterIds),
      medalScenario('Перші дві медалі', [...students.starterIds, ...apprentices.starterIds]),
      medalScenario('Усі п’ять медалей', allStarters),
    ],
  },
  {
    title: 'Одна літера до нагороди',
    scenarios: [
      ...finishThemeScenarios,
      ...finishLeagueScenarios,
    ],
  },
];

function previewIllustrations(stage: Scenario['illustration']): IllustrationDays {
  if (!stage) return {};
  const date = new Date();
  const history: IllustrationDays = {};
  const days = Array.from({ length: fragmentCount }, (_, i) => i + 1);
  for (let i = 1; i <= (stage === 'complete' ? 11 : 2); i++) {
    history[monthKey(new Date(date.getFullYear(), date.getMonth() - i, 1))] = days;
  }
  const previous = days.filter(day => day !== date.getDate());
  history[monthKey(date)] = stage === 'complete' ? days : stage === 'final' ? previous.slice(0, fragmentCount - 1)
    : stage === 'today' ? [...previous.slice(0, 12), date.getDate()] : previous.slice(0, 12);
  return history;
}

export function createScenarioPreview(scenario: Scenario) {
  const { title, anagramWords, mockNoAdsPurchased, previousAd, weeklyElapsedDays } = scenario;
  const today = localDay(new Date());
  const startDay = today - (scenario.welcome === 'earned' ? 30 : scenario.welcome === 'final' ? 6 : 0);
  const days = scenario.welcome === 'earned' ? [0, 1, 3, 5, 6] : scenario.welcome === 'final' ? [0, 1, 3, 5] : [];
  return {
    title, progress: createScenarioProgress(scenario), anagramWords, mockNoAdsPurchased,
    welcome: scenario.welcome && { startDay, days: days.map(offset => startDay + offset) },
    illustrationDays: previewIllustrations(scenario.illustration),
    weeklyStartDay: weeklyElapsedDays === undefined ? undefined : today - weeklyElapsedDays,
    interstitialHistory: previousAd ? {
      lastShownAt: Date.now() - previousAd.minutesAgo * 60_000,
      completedAtLastShow: previousAd.completedAtLastShow,
    } : undefined,
  };
}

export function createScenarioProgress({ completed, finalPuzzleId }: Scenario): SavedProgress {
  const progress: SavedProgress = {};
  const ids = finalPuzzleId ? [...completed, finalPuzzleId] : completed;
  for (const id of ids) {
    const puzzle = puzzlesById.get(id) ?? findVowelPuzzle(id);
    if (!puzzle) throw new Error('Unknown crossword in preview: ' + id);
    const complete = id !== finalPuzzleId;
    // The game starts on the first empty cell of its first word.
    const blank = complete ? undefined : puzzle.words[0].cells[0];
    const letters = Object.fromEntries(
      Object.values(puzzle.cells).filter(cell => cell.key !== blank).map(cell => [cell.key, cell.letter]),
    );
    progress[id] = { letters, revealed: [], complete };
  }
  return progress;
}
