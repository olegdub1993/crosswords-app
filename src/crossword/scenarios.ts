import type { Href } from 'expo-router';

import { allCrosswords, leagues, type League, type LeagueId, type SavedProgress } from './puzzles';

type Scenario = {
  title: string;
  destination: Href;
  completed: readonly string[];
  finalPuzzleId?: string;
};

const [students, apprentices] = leagues;
const puzzlesById = new Map(allCrosswords.map(puzzle => [puzzle.id, puzzle]));
const longestTitlesFirst = [...students.collections].sort((a, b) => b.badge.title.length - a.badge.title.length);
const [apprenticeNature] = apprentices.collections;
const allStarters = leagues.flatMap(league => league.starterIds);

const achievementScenario = (title: string, completed: readonly string[]): Scenario =>
  ({ title, destination: '/achievements', completed });

const leagueScenario = (title: string, id: LeagueId, completed: readonly string[]): Scenario =>
  ({ title, destination: { pathname: '/league/[id]', params: { id } }, completed });

const finishScenario = (title: string, completed: readonly string[], finalPuzzleId: string): Scenario => ({
  title,
  destination: { pathname: '/puzzle/[id]', params: { id: finalPuzzleId } },
  completed: completed.filter(id => id !== finalPuzzleId),
  finalPuzzleId,
});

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

const accessScenarios = leagues.slice(1).flatMap((league, index) => {
  const prerequisite = leagues[index];
  const earlier = leagues.slice(0, index).flatMap(item => item.starterIds);
  return [league.pointsToUnlock - 5, league.pointsToUnlock].map(score => leagueScenario(
    `${league.title} · ${score} із ${league.pointsToUnlock} балів`, league.id,
    [...earlier, ...completedAtScore(prerequisite, score)],
  ));
});

const justUnlockedApprentices = completedAtScore(students, apprentices.pointsToUnlock);

export const scenarioGroups: { title: string; scenarios: Scenario[] }[] = [
  {
    title: 'Бейджі в досягненнях',
    scenarios: [
      achievementScenario('Без бейджів', []),
      ...[1, 2, 3, 4, 8].map(count => achievementScenario(
        count === 1 ? '1 бейдж' : count < 5 ? `${count} бейджі` : `${count} бейджів`,
        longestTitlesFirst.slice(0, count).flatMap(collection => collection.badgePuzzleIds),
      )),
      achievementScenario('Відзнака Натураліста в Лізі підмайстрів', [...justUnlockedApprentices, ...apprenticeNature.badgePuzzleIds]),
      achievementScenario('Усі відзнаки Натураліста', [
        ...leagues.slice(0, -1).flatMap(league => league.starterIds),
        ...leagues[leagues.length - 1].collections[0].badgePuzzleIds,
      ]),
    ],
  },
  { title: 'Доступ до ліг', scenarios: accessScenarios },
  {
    title: 'Медалі в досягненнях',
    scenarios: [
      achievementScenario(students.medal, students.starterIds),
      achievementScenario('Перші дві медалі', [...students.starterIds, ...apprentices.starterIds]),
      achievementScenario('Усі п’ять медалей', allStarters),
    ],
  },
  {
    title: 'Одна літера до нагороди',
    scenarios: [
      finishScenario('Отримати відзнаку за тему', longestTitlesFirst[0].badgePuzzleIds, longestTitlesFirst[0].badgePuzzleIds[0]),
      ...leagues.map((league, index) => finishScenario(
        `Отримати медаль · ${league.title}`,
        leagues.slice(0, index + 1).flatMap(item => item.starterIds),
        league.starterIds[0],
      )),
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
