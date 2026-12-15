import type { Href } from 'expo-router';

import { collections, leagues, leagueUnlockCount, puzzles, type SavedProgress } from './puzzles';

type Scenario = {
  title: string;
  destination: Href;
  completed: readonly string[];
  finalPuzzleId?: string;
};

const [bronze, silver, gold] = leagues;
const puzzlesById = new Map(puzzles.map(puzzle => [puzzle.id, puzzle]));
const longestTitlesFirst = [...collections].sort((a, b) => b.badge.title.length - a.badge.title.length);
const bronzeStarterIds = new Set(bronze.starterIds);
const bronzeBadgeCollections = longestTitlesFirst.filter(collection =>
  collection.badge.starterIds.every(id => bronzeStarterIds.has(id)),
);

const achievementScenario = (title: string, completed: readonly string[]): Scenario =>
  ({ title, destination: '/achievements', completed });

const leagueScenario = (title: string, id: 'silver' | 'gold', completed: readonly string[]): Scenario =>
  ({ title, destination: { pathname: '/league/[id]', params: { id } }, completed });

const finishScenario = (title: string, completed: readonly string[], finalPuzzleId: string): Scenario => ({
  title,
  destination: { pathname: '/puzzle/[id]', params: { id: finalPuzzleId } },
  completed: completed.filter(id => id !== finalPuzzleId),
  finalPuzzleId,
});

const justUnlockedSilver = bronze.starterIds.slice(0, leagueUnlockCount);
const silverAndBronze = [...bronze.starterIds, ...silver.starterIds];
const allStarters = [...silverAndBronze, ...gold.starterIds];

export const scenarioGroups: { title: string; scenarios: Scenario[] }[] = [
  {
    title: 'Бейджі в досягненнях',
    scenarios: [
      achievementScenario('Без бейджів', []),
      ...[1, 2, 3, 4, 10].map(count => achievementScenario(
        count === 1 ? '1 бейдж' : count < 5 ? `${count} бейджі` : `${count} бейджів`,
        (count === 10 ? longestTitlesFirst : bronzeBadgeCollections.slice(0, count))
          .flatMap(collection => collection.badge.starterIds),
      )),
    ],
  },
  {
    title: 'Доступ до ліг',
    scenarios: [
      leagueScenario('Срібна закрита · 14 із 15', 'silver', justUnlockedSilver.slice(0, -1)),
      leagueScenario('Срібна відкрита · 15 із 15', 'silver', justUnlockedSilver),
      leagueScenario('Золота закрита · 14 із 15', 'gold', [...justUnlockedSilver, ...silver.starterIds.slice(0, leagueUnlockCount - 1)]),
      leagueScenario('Золота відкрита · 15 із 15', 'gold', [...justUnlockedSilver, ...silver.starterIds.slice(0, leagueUnlockCount)]),
    ],
  },
  {
    title: 'Медалі в досягненнях',
    scenarios: [
      achievementScenario('Бронзова медаль', bronze.starterIds),
      achievementScenario('Бронзова та Срібна медалі', silverAndBronze),
      achievementScenario('Усі три медалі', allStarters),
    ],
  },
  {
    title: 'Одна літера до нагороди',
    scenarios: [
      finishScenario('Отримати тематичний бейдж', longestTitlesFirst[0].badge.starterIds, longestTitlesFirst[0].badge.starterIds[0]),
      finishScenario('Отримати Срібну медаль', [...justUnlockedSilver, ...silver.starterIds], 'silver-nature-1'),
      finishScenario('Отримати бейдж і Бронзову медаль', bronze.starterIds, bronze.starterIds[0]),
      finishScenario('Отримати Золоту медаль', allStarters, gold.starterIds[0]),
    ],
  },
];

export function createScenarioProgress({ completed, finalPuzzleId }: Scenario): SavedProgress {
  const progress: SavedProgress = {};
  const ids = finalPuzzleId ? [...completed, finalPuzzleId] : completed;
  for (const id of ids) {
    const puzzle = puzzlesById.get(id);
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
