import { supabase } from '../lib/supabase';
import { DepositCell, Goal, GoalIconName, GoalMode } from '../types/goal';

interface GoalRow {
  id: string;
  title: string;
  target_amount: number;
  mode: GoalMode;
  icon: GoalIconName | null;
  color: string | null;
  created_at: string;
  deposit_cells: CellRow[];
}

interface CellRow {
  id: string;
  goal_id: string;
  value: number;
  completed: boolean;
  completed_at: string | null;
  completed_by: string | null;
  position: number;
}

function mapGoal(row: GoalRow): Goal {
  const sortedCells: DepositCell[] = (row.deposit_cells ?? [])
    .sort((a, b) => a.position - b.position)
    .map((c) => ({
      id: c.id,
      value: Number(c.value),
      completed: c.completed,
      completedAt: c.completed_at,
      completedBy: c.completed_by,
    }));

  return {
    id: row.id,
    title: row.title,
    targetAmount: Number(row.target_amount),
    mode: row.mode,
    icon: row.icon ?? 'piggy',
    color: row.color ?? '#A3E635',
    createdAt: row.created_at,
    cells: sortedCells,
  };
}

async function getCurrentUserLabel(): Promise<string> {
  const { data } = await supabase.auth.getUser();
  const email = data.user?.email ?? '';
  if (!email) return 'Alguém';
  const rawName = email.split('@')[0];
  return rawName.charAt(0).toUpperCase() + rawName.slice(1);
}

export async function getGoals(): Promise<Goal[]> {
  const { data, error } = await supabase
    .from('goals')
    .select('*, deposit_cells(*)')
    .order('created_at', { ascending: false });

  if (error || !data) return [];
  return (data as GoalRow[]).map(mapGoal);
}

export async function getGoalById(id: string): Promise<Goal | null> {
  const { data, error } = await supabase
    .from('goals')
    .select('*, deposit_cells(*)')
    .eq('id', id)
    .single();

  if (error || !data) return null;
  return mapGoal(data as GoalRow);
}

export async function addGoal(goal: Goal): Promise<void> {
  const { error: goalError } = await supabase.from('goals').insert({
    id: goal.id,
    title: goal.title,
    target_amount: goal.targetAmount,
    mode: goal.mode,
    icon: goal.icon ?? 'piggy',
    color: goal.color ?? '#A3E635',
    created_at: goal.createdAt,
  });

  if (goalError) throw goalError;

  const cellRows = goal.cells.map((cell, index) => ({
    id: cell.id,
    goal_id: goal.id,
    value: cell.value,
    completed: cell.completed,
    completed_at: cell.completedAt,
    completed_by: cell.completedBy ?? null,
    position: index,
  }));

  const chunkSize = 200;
  for (let i = 0; i < cellRows.length; i += chunkSize) {
    const chunk = cellRows.slice(i, i + chunkSize);
    const { error: cellsError } = await supabase.from('deposit_cells').insert(chunk);
    if (cellsError) throw cellsError;
  }
}

export async function toggleCellDeposit(goalId: string, cellId: string): Promise<Goal | null> {
  const { data: current } = await supabase
    .from('deposit_cells')
    .select('completed')
    .eq('id', cellId)
    .single();

  if (!current) return getGoalById(goalId);

  const nextCompleted = !current.completed;
  const userLabel = nextCompleted ? await getCurrentUserLabel() : null;

  await supabase
    .from('deposit_cells')
    .update({
      completed: nextCompleted,
      completed_at: nextCompleted ? new Date().toISOString() : null,
      completed_by: userLabel,
    })
    .eq('id', cellId);

  return getGoalById(goalId);
}

export async function markCellsCompleted(goalId: string, cellIds: string[]): Promise<Goal | null> {
  if (cellIds.length === 0) return getGoalById(goalId);

  const userLabel = await getCurrentUserLabel();

  await supabase
    .from('deposit_cells')
    .update({
      completed: true,
      completed_at: new Date().toISOString(),
      completed_by: userLabel,
    })
    .in('id', cellIds);

  return getGoalById(goalId);
}

export async function deleteGoal(goalId: string): Promise<void> {
  await supabase.from('goals').delete().eq('id', goalId);
}
