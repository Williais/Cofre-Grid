import { supabase } from '../lib/supabase';
import { CreateIncomeInput, Income } from '../types/income';
import { buildDueDate } from '../utils/date';
import { getCurrentProfile } from './profileStorage';

interface IncomeRow {
  id: string;
  title: string;
  amount: number;
  month_key: string;
  received_date: string;
  owner_label: string;
  created_by: string | null;
  created_at: string;
}

function mapIncome(row: IncomeRow): Income {
  return {
    id: row.id,
    title: row.title,
    amount: Number(row.amount),
    monthKey: row.month_key,
    receivedDate: row.received_date,
    ownerLabel: row.owner_label || 'Casa',
    createdBy: row.created_by,
    createdAt: row.created_at,
  };
}

export async function getIncomesForMonths(monthKeys: string[]): Promise<Income[]> {
  if (monthKeys.length === 0) return [];

  const { data, error } = await supabase
    .from('incomes')
    .select('*')
    .in('month_key', monthKeys)
    .order('received_date', { ascending: false });

  if (error) throw error;
  if (!data) return [];

  return (data as IncomeRow[]).map(mapIncome);
}

export async function createIncome(input: CreateIncomeInput): Promise<void> {
  const profile = await getCurrentProfile();
  const id = `inc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

  const { error } = await supabase.from('incomes').insert({
    id,
    title: input.title.trim(),
    amount: input.amount,
    month_key: input.monthKey,
    received_date: buildDueDate(input.monthKey, input.day),
    owner_label: input.ownerLabel || 'Casa',
    created_by: profile?.displayName ?? null,
  });

  if (error) throw error;
}

export async function deleteIncome(incomeId: string): Promise<void> {
  const { error } = await supabase.from('incomes').delete().eq('id', incomeId);
  if (error) throw error;
}
