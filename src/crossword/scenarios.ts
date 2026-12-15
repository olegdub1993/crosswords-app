import type { Href } from 'expo-router';

import { leagues, puzzles, type League, type SavedProgress } from './puzzles';

type Scenario = {
  title: string;
  destination: Href;
  completed: readonly string[];
  finalPuzzleId?: string;
};

const [bronze, silver, gold] = leagues;
const puzzlesById = new Map(puzzles.map(puzzle => [puzzle.id, puzzle]));
const longestTitlesFirst = [...bronze.collections].sort((a, b) => b.badge.title.length - a.badge.title.length);
const [bronzeNature] = bronze.collections;
const [silverNature] = silver.collections;
const [goldNature] = gold.collections;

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

const idsAtPoints = (league: League, points: number) => league.puzzles.filter(puzzle => puzzle.points === points).map(puzzle => puzzle.id);
const bronzeMedium = idsAtPoints(bronze, 15);
const justUnlockedSilver = [...idsAtPoints(bronze, 10).slice(0, 8), ...bronzeMedium.slice(0, 8), ...idsAtPoints(bronze, 20).slice(0, 4)];
const belowSilver = [...justUnlockedSilver.slice(0, -1), bronzeMedium[8]];
const silverMedium = idsAtPoints(silver, 25);
const silverHard = idsAtPoints(silver, 30);
const belowGold = [...silverMedium.slice(0, 19), ...silverHard.slice(0, 2)];
const justUnlockedGold = [...silverMedium.slice(0, 18), ...silverHard.slice(0, 3)];
const silverAndBronze = [...bronze.starterIds, ...silver.starterIds];
const allStarters = [...silverAndBronze, ...gold.starterIds];

export const scenarioGroups: { title: string; scenarios: Scenario[] }[] = [
  {
    title: 'Бейджі в досягненнях',
    scenarios: [
      achievementScenario('Без бейджів', []),
      ...[1, 2, 3, 4, 10].map(count => achievementScenario(
        count === 1 ? '1 бейдж' : count < 5 ? `${count} бейджі` : `${count} бейджів`,
        longestTitlesFirst.slice(0, count).flatMap(collection => collection.badgePuzzleIds),
      )),
      achievementScenario('Срібна відзнака Натураліста без бронзової', [...justUnlockedSilver, ...silverNature.badgePuzzleIds]),
      achievementScenario('Усі відзнаки Натураліста', [
        ...justUnlockedSilver, ...justUnlockedGold, ...bronzeNature.badgePuzzleIds, ...silverNature.badgePuzzleIds, ...goldNature.badgePuzzleIds,
      ]),
    ],
  },
  {
    title: 'Доступ до ліг',
    scenarios: [
      leagueScenario('Срібна закрита · 275 із 280 балів', 'silver', belowSilver),
      leagueScenario('Срібна відкрита · 280 із 280 балів', 'silver', justUnlockedSilver),
      leagueScenario('Золота закрита · 535 із 540 балів', 'gold', [...justUnlockedSilver, ...belowGold]),
      leagueScenario('Золота відкрита · 540 із 540 балів', 'gold', [...justUnlockedSilver, ...justUnlockedGold]),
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
      finishScenario('Отримати бронзову відзнаку за тему', longestTitlesFirst[0].badgePuzzleIds, longestTitlesFirst[0].badgePuzzleIds[0]),
      finishScenario('Отримати срібну відзнаку за тему', [...justUnlockedSilver, ...silverNature.badgePuzzleIds], silverNature.badgePuzzleIds[0]),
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
