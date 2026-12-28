import { supabase } from '../lib/supabase';
import {
  Bill,
  BillCategoryId,
  BillEntryWithBill,
  BillKind,
  BillStatus,
  CreateBillInput,
} from '../types/bill';
import { addMonthsToKey, buildDueDate, getCurrentMonthKey } from '../utils/date';
import { getCurrentProfile } from './profileStorage';

interface BillRow {
  id: string;
  title: string;
  kind: BillKind;
  category: BillCategoryId;
  owner_label: string;
  default_amount: number | null;
  due_day: number;
  total_installments: number | null;
  start_month: string;
  notify_before_due: boolean;
  active: boolean;
  created_by: string | null;
  created_at: string;
}

interface EntryJoinedRow {
  id: string;
  bill_id: string;
  month_key: string;
  due_date: string;
  installment_number: number | null;
  amount: number | null;
  status: BillStatus;
  paid_at: string | null;
  paid_by: string | null;
  bills: BillRow;
}

function mapBill(row: BillRow): Bill {
  return {
    id: row.id,
    title: row.title,
    kind: row.kind,
    category: row.category,
    ownerLabel: row.owner_label || 'Casa',
    defaultAmount: row.default_amount !== null ? Number(row.default_amount) : null,
    dueDay: row.due_day,
    totalInstallments: row.total_installments,
    startMonth: row.start_month,
    notifyBeforeDue: row.notify_before_due,
    active: row.active,
    createdBy: row.created_by,
    createdAt: row.created_at,
  };
}

function mapJoinedEntry(row: EntryJoinedRow): BillEntryWithBill {
  return {
    id: row.id,
    billId: row.bill_id,
    monthKey: row.month_key,
    dueDate: row.due_date,
    installmentNumber: row.installment_number,
    amount: row.amount !== null ? Number(row.amount) : null,
    status: row.status,
    paidAt: row.paid_at,
    paidBy: row.paid_by,
    bill: mapBill(row.bills),
  };
}

export async function ensureRecurringEntriesForMonth(monthKey: string): Promise<void> {
  const { data: recurringBills, error } = await supabase
    .from('bills')
    .select('*')
    .eq('active', true)
    .in('kind', ['fixed', 'variable'])
    .lte('start_month', monthKey);

  if (error || !recurringBills || recurringBills.length === 0) return;

  const rowsToEnsure = (recurringBills as BillRow[]).map((bill) => ({
    id: `${bill.id}_${monthKey}`,
    bill_id: bill.id,
    month_key: monthKey,
    due_date: buildDueDate(monthKey, bill.due_day),
    installment_number: null,
    amount: bill.kind === 'fixed' ? bill.default_amount : null,
    status: 'pending',
    paid_at: null,
    paid_by: null,
  }));

  await supabase
    .from('bill_entries')
    .upsert(rowsToEnsure, { onConflict: 'bill_id,month_key', ignoreDuplicates: true });
}

export async function getBillEntriesForMonth(
  monthKey: string
): Promise<BillEntryWithBill[]> {
  await ensureRecurringEntriesForMonth(monthKey);

  const { data, error } = await supabase
    .from('bill_entries')
    .select('*, bills!inner(*)')
    .eq('month_key', monthKey)
    .order('due_date', { ascending: true });

  if (error) throw error;
  if (!data) return [];

  return (data as unknown as EntryJoinedRow[]).map(mapJoinedEntry);
}

export async function getUpcomingNotifiableEntries(): Promise<BillEntryWithBill[]> {
  const currentMonth = getCurrentMonthKey();
  const nextMonth = addMonthsToKey(currentMonth, 1);

  await ensureRecurringEntriesForMonth(currentMonth);
  await ensureRecurringEntriesForMonth(nextMonth);

  const { data, error } = await supabase
    .from('bill_entries')
    .select('*, bills!inner(*)')
    .eq('status', 'pending')
    .in('month_key', [currentMonth, nextMonth])
    .order('due_date', { ascending: true });

  if (error || !data) return [];

  return (data as unknown as EntryJoinedRow[])
    .map(mapJoinedEntry)
    .filter((entry) => entry.bill.notifyBeforeDue);
}

export async function createBill(input: CreateBillInput): Promise<void> {
  const profile = await getCurrentProfile();
  const billId = `bill_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const totalInst =
    input.kind === 'installment' ? Math.max(2, input.totalInstallments ?? 2) : null;

  const { error: billError } = await supabase.from('bills').insert({
    id: billId,
    title: input.title.trim(),
    kind: input.kind,
    category: input.category,
    owner_label: input.ownerLabel || 'Casa',
    default_amount: input.kind === 'variable' ? null : input.defaultAmount,
    due_day: input.dueDay,
    total_installments: totalInst,
    start_month: input.startMonth,
    notify_before_due: input.notifyBeforeDue,
    active: true,
    created_by: profile?.displayName ?? null,
  });

  if (billError) throw billError;

  const entries: {
    id: string;
    bill_id: string;
    month_key: string;
    due_date: string;
    installment_number: number | null;
    amount: number | null;
    status: BillStatus;
  }[] = [];

  if (input.kind === 'installment' && totalInst) {
    for (let i = 0; i < totalInst; i++) {
      const mKey = addMonthsToKey(input.startMonth, i);
      entries.push({
        id: `${billId}_${mKey}`,
        bill_id: billId,
        month_key: mKey,
        due_date: buildDueDate(mKey, input.dueDay),
        installment_number: i + 1,
        amount: input.defaultAmount,
        status: 'pending',
      });
    }
  } else {
    entries.push({
      id: `${billId}_${input.startMonth}`,
      bill_id: billId,
      month_key: input.startMonth,
      due_date: buildDueDate(input.startMonth, input.dueDay),
      installment_number: null,
      amount: input.kind === 'variable' ? null : input.defaultAmount,
      status: 'pending',
    });
  }

  const { error: entriesError } = await supabase
    .from('bill_entries')
    .upsert(entries, { onConflict: 'bill_id,month_key', ignoreDuplicates: true });

  if (entriesError) throw entriesError;
}

export async function payBillEntry(entryId: string, amount: number): Promise<void> {
  const profile = await getCurrentProfile();
  const { error } = await supabase
    .from('bill_entries')
    .update({
      status: 'paid',
      amount,
      paid_at: new Date().toISOString(),
      paid_by: profile?.displayName ?? 'Alguém',
    })
    .eq('id', entryId);

  if (error) throw error;
}

export async function reopenBillEntry(entryId: string, isVariable: boolean): Promise<void> {
  const payload: {
    status: BillStatus;
    paid_at: null;
    paid_by: null;
    amount?: null;
  } = {
    status: 'pending',
    paid_at: null,
    paid_by: null,
  };

  if (isVariable) {
    payload.amount = null;
  }

  const { error } = await supabase
    .from('bill_entries')
    .update(payload)
    .eq('id', entryId);

  if (error) throw error;
}

export async function stopRecurringBill(
  billId: string,
  fromMonthKey: string
): Promise<void> {
  await supabase.from('bills').update({ active: false }).eq('id', billId);
  await supabase
    .from('bill_entries')
    .delete()
    .eq('bill_id', billId)
    .eq('status', 'pending')
    .gte('month_key', fromMonthKey);
}

export async function getBillEntriesForMonths(
  monthKeys: string[]
): Promise<BillEntryWithBill[]> {
  if (monthKeys.length === 0) return [];

  await Promise.all(monthKeys.map((key) => ensureRecurringEntriesForMonth(key)));

  const { data, error } = await supabase
    .from('bill_entries')
    .select('*, bills!inner(*)')
    .in('month_key', monthKeys)
    .order('due_date', { ascending: true });

  if (error) throw error;
  if (!data) return [];

  return (data as unknown as EntryJoinedRow[]).map(mapJoinedEntry);
}


export async function deleteBillCompletely(billId: string): Promise<void> {
  const { error } = await supabase.from('bills').delete().eq('id', billId);
  if (error) throw error;
}
