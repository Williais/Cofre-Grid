import AsyncStorage from '@react-native-async-storage/async-storage';
import { Goal } from '../types/goal';

const STORAGE_KEY = '@cofre_grid:goals_v1';

export async function getGoals(): Promise<Goal[]> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as Goal[];
  } catch {
    return [];
  }
}

export async function saveGoals(goals: Goal[]): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(goals));
}

export async function getGoalById(id: string): Promise<Goal | null> {
  const goals = await getGoals();
  return goals.find((g) => g.id === id) ?? null;
}

export async function addGoal(goal: Goal): Promise<void> {
  const goals = await getGoals();
  await saveGoals([goal, ...goals]);
}

export async function toggleCellDeposit(goalId: string, cellId: string): Promise<Goal | null> {
  const goals = await getGoals();
  let updatedGoal: Goal | null = null;

  const nextGoals = goals.map((goal) => {
    if (goal.id !== goalId) return goal;

    const nextCells = goal.cells.map((cell) => {
      if (cell.id !== cellId) return cell;
      const nextCompleted = !cell.completed;
      return {
        ...cell,
        completed: nextCompleted,
        completedAt: nextCompleted ? new Date().toISOString() : null,
      };
    });

    updatedGoal = { ...goal, cells: nextCells };
    return updatedGoal;
  });

  await saveGoals(nextGoals);
  return updatedGoal;
}

export async function markCellsCompleted(goalId: string, cellIds: string[]): Promise<Goal | null> {
  const goals = await getGoals();
  const idSet = new Set(cellIds);
  const now = new Date().toISOString();
  let updatedGoal: Goal | null = null;

  const nextGoals = goals.map((goal) => {
    if (goal.id !== goalId) return goal;

    const nextCells = goal.cells.map((cell) => {
      if (!idSet.has(cell.id)) return cell;
      return {
        ...cell,
        completed: true,
        completedAt: cell.completedAt ?? now,
      };
    });

    updatedGoal = { ...goal, cells: nextCells };
    return updatedGoal;
  });

  await saveGoals(nextGoals);
  return updatedGoal;
}

export async function deleteGoal(goalId: string): Promise<void> {
  const goals = await getGoals();
  await saveGoals(goals.filter((g) => g.id !== goalId));
}
