import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import {
  AlertCircle,
  ArrowDownLeft,
  ChevronLeft,
  ChevronRight,
  PiggyBank,
  Plus,
  RefreshCw,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react-native';
import { COLORS, RADIUS } from '../../src/theme/tokens';
import { BillEntryWithBill } from '../../src/types/bill';
import { Goal } from '../../src/types/goal';
import { CreateIncomeInput, Income } from '../../src/types/income';
import { UserProfile } from '../../src/types/profile';
import { getBillEntriesForMonths } from '../../src/storage/billsStorage';
import { getGoals } from '../../src/storage/goalsStorage';
import {
  createIncome,
  deleteIncome,
  getIncomesForMonths,
} from '../../src/storage/incomesStorage';
import { getProfiles } from '../../src/storage/profileStorage';
import { supabase } from '../../src/lib/supabase';
import {
  addMonthsToKey,
  formatMonthLabel,
  formatShortDateBR,
  getCurrentMonthKey,
} from '../../src/utils/date';
import { formatBRL } from '../../src/utils/format';
import { CashFlowChart, MonthlyFlowPoint } from '../../src/components/CashFlowChart';
import { CategoryDonutChart } from '../../src/components/CategoryDonutChart';
import {
  CreateIncomeModal,
  DeleteIncomeModal,
} from '../../src/components/CreateIncomeModal';

type PeriodMode = 'month' | 'quarter';

function getMonthKeyFromTimestamp(isoTimestamp: string): string {
  const d = new Date(isoTimestamp);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function getDaysInMonthKey(monthKey: string): number {
  const [yStr, mStr] = monthKey.split('-');
  return new Date(Number(yStr), Number(mStr), 0).getDate();
}

function getPeriodDaysInfo(monthKeys: string[]): { days: number; isRemaining: boolean } {
  const today = new Date();
  const currentKey = getCurrentMonthKey();
  const firstKey = monthKeys[0];
  const lastKey = monthKeys[monthKeys.length - 1];

  if (currentKey >= firstKey && currentKey <= lastKey) {
    const [endY, endM] = lastKey.split('-').map(Number);
    const periodEnd = new Date(endY, endM, 0);
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const diffMs = periodEnd.getTime() - todayStart.getTime();
    const remaining = Math.max(1, Math.round(diffMs / (1000 * 60 * 60 * 24)) + 1);
    return { days: remaining, isRemaining: true };
  }

  const totalDays = monthKeys.reduce((acc, key) => acc + getDaysInMonthKey(key), 0);
  return { days: Math.max(1, totalDays), isRemaining: false };
}

export default function BalanceScreen() {
  const [periodMode, setPeriodMode] = useState<PeriodMode>('month');
  const [anchorMonth, setAnchorMonth] = useState(getCurrentMonthKey);
  const [entries, setEntries] = useState<BillEntryWithBill[]>([]);
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [loadError, setLoadError] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Income | null>(null);

  const monthKeys = useMemo(() => {
    if (periodMode === 'month') return [anchorMonth];
    return [
      addMonthsToKey(anchorMonth, -2),
      addMonthsToKey(anchorMonth, -1),
      anchorMonth,
    ];
  }, [periodMode, anchorMonth]);

  const periodLabel = useMemo(() => {
    if (periodMode === 'month') return formatMonthLabel(anchorMonth);
    const first = formatMonthLabel(monthKeys[0]).split(' ')[0];
    const last = formatMonthLabel(monthKeys[2]);
    return `${first} – ${last}`;
  }, [periodMode, anchorMonth, monthKeys]);

  const loadData = useCallback(async () => {
    try {
      setLoadError('');
      const [billsData, incomesData, goalsData, profilesData] = await Promise.all([
        getBillEntriesForMonths(monthKeys),
        getIncomesForMonths(monthKeys),
        getGoals(),
        getProfiles(),
      ]);
      setEntries(billsData);
      setIncomes(incomesData);
      setGoals(goalsData);
      setProfiles(profilesData);
    } catch {
      setLoadError('Erro ao carregar balanço. Toque para tentar novamente.');
    }
  }, [monthKeys]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  useEffect(() => {
    const channel = supabase
      .channel('balance-tab-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'incomes' },
        () => {
          loadData();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'bill_entries' },
        () => {
          loadData();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'bills' },
        () => {
          loadData();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'deposit_cells' },
        () => {
          loadData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadData]);

  const metrics = useMemo(() => {
    const totalIncome = incomes.reduce((acc, inc) => acc + inc.amount, 0);
    let totalPaid = 0;
    let totalPending = 0;
    let awaitingCount = 0;

    entries.forEach((entry) => {
      if (entry.status === 'paid') {
        totalPaid += entry.amount ?? 0;
      } else if (entry.amount === null) {
        awaitingCount += 1;
      } else {
        totalPending += entry.amount;
      }
    });

    const periodSet = new Set(monthKeys);
    let totalVaultAllTime = 0;
    let savedInPeriod = 0;
    const savedByMonth: Record<string, number> = {};

    goals.forEach((goal) => {
      goal.cells.forEach((cell) => {
        if (!cell.completed) return;
        totalVaultAllTime += cell.value;
        if (cell.completedAt) {
          const mKey = getMonthKeyFromTimestamp(cell.completedAt);
          if (periodSet.has(mKey)) {
            savedInPeriod += cell.value;
            savedByMonth[mKey] = (savedByMonth[mKey] || 0) + cell.value;
          }
        }
      });
    });

    const totalExpenses = totalPaid + totalPending;
    const netBalance = totalIncome - totalExpenses;
    const freeAfterVault = netBalance - savedInPeriod;
    const daysInfo = getPeriodDaysInfo(monthKeys);
    const dailyAllowance = freeAfterVault > 0 ? freeAfterVault / daysInfo.days : 0;

    const ownerTotalsMap: Record<string, number> = {};
    entries.forEach((entry) => {
      const val = entry.amount ?? 0;
      if (val <= 0) return;
      const owner = entry.bill.ownerLabel || 'Casa';
      ownerTotalsMap[owner] = (ownerTotalsMap[owner] || 0) + val;
    });

    const ownerTotals = Object.entries(ownerTotalsMap).sort((a, b) => b[1] - a[1]);

    const monthlyPoints: MonthlyFlowPoint[] = monthKeys.map((key) => {
      const mIncome = incomes
        .filter((i) => i.monthKey === key)
        .reduce((acc, i) => acc + i.amount, 0);
      const mExpense = entries
        .filter((e) => e.monthKey === key)
        .reduce((acc, e) => acc + (e.amount ?? 0), 0);

      return {
        monthKey: key,
        label: formatMonthLabel(key).split(' ')[0],
        income: mIncome,
        saved: savedByMonth[key] || 0,
        expense: mExpense,
      };
    });

    return {
      totalIncome,
      totalPaid,
      totalPending,
      totalExpenses,
      netBalance,
      freeAfterVault,
      dailyAllowance,
      daysCount: daysInfo.days,
      isRemainingDays: daysInfo.isRemaining,
      totalVaultAllTime,
      savedInPeriod,
      awaitingCount,
      ownerTotals,
      monthlyPoints,
    };
  }, [entries, incomes, goals, monthKeys]);

  function stepPeriod(direction: -1 | 1) {
    const delta = periodMode === 'month' ? direction : direction * 3;
    setAnchorMonth((prev) => addMonthsToKey(prev, delta));
  }

  async function handleCreateIncome(input: CreateIncomeInput) {
    await createIncome(input);
    await loadData();
  }

  async function handleDeleteIncome(incomeId: string) {
    await deleteIncome(incomeId);
    await loadData();
  }

  const isPositive = metrics.netBalance >= 0;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.topBar}>
          <View>
            <Text style={styles.title}>Balanço</Text>
            <Text style={styles.subtitle}>Visão consolidada do período</Text>
          </View>
          <Pressable
            style={({ pressed }) => [styles.addIncomeBtn, pressed && styles.pressed]}
            onPress={() => setCreateOpen(true)}
          >
            <Plus size={16} color="#09090B" />
            <Text style={styles.addIncomeText}>Receita</Text>
          </Pressable>
        </View>

        <View style={styles.segmentWrap}>
          <Pressable
            style={[
              styles.segmentBtn,
              periodMode === 'month' && styles.segmentBtnActive,
            ]}
            onPress={() => setPeriodMode('month')}
          >
            <Text
              style={[
                styles.segmentText,
                periodMode === 'month' && styles.segmentTextActive,
              ]}
            >
              Mensal
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.segmentBtn,
              periodMode === 'quarter' && styles.segmentBtnActive,
            ]}
            onPress={() => setPeriodMode('quarter')}
          >
            <Text
              style={[
                styles.segmentText,
                periodMode === 'quarter' && styles.segmentTextActive,
              ]}
            >
              Trimestral
            </Text>
          </Pressable>
        </View>

        <View style={styles.periodBar}>
          <Pressable style={styles.navBtn} onPress={() => stepPeriod(-1)}>
            <ChevronLeft size={18} color={COLORS.textPrimary} />
          </Pressable>
          <Text style={styles.periodLabel}>{periodLabel}</Text>
          <Pressable style={styles.navBtn} onPress={() => stepPeriod(1)}>
            <ChevronRight size={18} color={COLORS.textPrimary} />
          </Pressable>
        </View>

        {loadError ? (
          <Pressable style={styles.errorBanner} onPress={loadData}>
            <AlertCircle size={16} color={COLORS.danger} />
            <Text style={styles.errorText}>{loadError}</Text>
            <RefreshCw size={14} color={COLORS.textPrimary} />
          </Pressable>
        ) : null}

        <View style={styles.heroCard}>
          <View style={styles.heroHeader}>
            <Text style={styles.heroLabel}>SALDO DO PERÍODO</Text>
            <View
              style={[
                styles.trendPill,
                {
                  backgroundColor: isPositive
                    ? 'rgba(163, 230, 53, 0.14)'
                    : 'rgba(239, 68, 68, 0.14)',
                },
              ]}
            >
              {isPositive ? (
                <TrendingUp size={13} color={COLORS.accent} />
              ) : (
                <TrendingDown size={13} color={COLORS.danger} />
              )}
              <Text
                style={[
                  styles.trendText,
                  { color: isPositive ? COLORS.accent : COLORS.danger },
                ]}
              >
                {isPositive ? 'Positivo' : 'Negativo'}
              </Text>
            </View>
          </View>

          <Text
            style={[
              styles.heroValue,
              { color: isPositive ? COLORS.accent : COLORS.danger },
            ]}
          >
            {metrics.netBalance >= 0 ? '' : '-'}
            {formatBRL(Math.abs(metrics.netBalance))}
          </Text>

          <View style={styles.heroSplit}>
            <View style={styles.heroCol}>
              <Text style={styles.heroColLabel}>Entradas</Text>
              <Text style={styles.heroColVal}>{formatBRL(metrics.totalIncome)}</Text>
            </View>
            <View style={styles.heroDivider} />
            <View style={styles.heroCol}>
              <Text style={styles.heroColLabel}>Contas</Text>
              <Text style={styles.heroColVal}>{formatBRL(metrics.totalExpenses)}</Text>
            </View>
            <View style={styles.heroDivider} />
            <View style={styles.heroCol}>
              <Text style={styles.heroColLabel}>No cofre</Text>
              <Text style={[styles.heroColVal, { color: '#22D3EE' }]}>
                {formatBRL(metrics.savedInPeriod)}
              </Text>
            </View>
          </View>

          <View style={styles.freeBox}>
            <View style={styles.freeTopRow}>
              <Text style={styles.freeLabel}>Margem para o dia a dia</Text>
              <Text
                style={[
                  styles.freeVal,
                  {
                    color:
                      metrics.freeAfterVault >= 0
                        ? COLORS.textPrimary
                        : COLORS.danger,
                  },
                ]}
              >
                {metrics.freeAfterVault >= 0 ? '' : '-'}
                {formatBRL(Math.abs(metrics.freeAfterVault))}
              </Text>
            </View>
            <Text style={styles.freeSub}>
              {metrics.freeAfterVault > 0
                ? `~${formatBRL(metrics.dailyAllowance)}/dia (${metrics.daysCount}d ${
                    metrics.isRemainingDays ? 'restantes' : 'no período'
                  }) para gastos miúdos`
                : 'Sem folga restante após contas e aportes no cofre'}
            </Text>
          </View>

          {metrics.awaitingCount > 0 ? (
            <Text style={styles.awaitingNote}>
              * {metrics.awaitingCount} conta(s) variável(is) ainda sem valor informado.
            </Text>
          ) : null}
        </View>

        <View style={styles.vaultCard}>
          <View style={styles.vaultLeft}>
            <View style={styles.vaultIconBox}>
              <PiggyBank size={20} color="#22D3EE" />
            </View>
            <View style={styles.vaultTextCol}>
              <Text style={styles.vaultLabel}>PATRIMÔNIO NO COFRE</Text>
              <Text style={styles.vaultValue}>
                {formatBRL(metrics.totalVaultAllTime)}
              </Text>
            </View>
          </View>
          <View style={styles.vaultBadge}>
            <Text style={styles.vaultBadgeText}>
              +{formatBRL(metrics.savedInPeriod)}
            </Text>
            <Text style={styles.vaultBadgeSub}>no período</Text>
          </View>
        </View>

        <CashFlowChart
          mode={periodMode}
          totalIncome={metrics.totalIncome}
          totalSaved={metrics.savedInPeriod}
          totalPaid={metrics.totalPaid}
          totalPending={metrics.totalPending}
          monthlyPoints={metrics.monthlyPoints}
        />

        <CategoryDonutChart entries={entries} />

        {metrics.ownerTotals.length > 0 ? (
          <View style={styles.ownerCard}>
            <Text style={styles.sectionTitle}>Contas por responsável</Text>
            <View style={styles.ownerChips}>
              {metrics.ownerTotals.map(([owner, total]) => (
                <View key={owner} style={styles.ownerItem}>
                  <Text style={styles.ownerName}>{owner}</Text>
                  <Text style={styles.ownerValue}>{formatBRL(total)}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        <View style={styles.incomesSection}>
          <View style={styles.incomesHeader}>
            <Text style={styles.sectionTitle}>Entradas registradas</Text>
            <Text style={styles.incomesCount}>{incomes.length}</Text>
          </View>

          {incomes.length === 0 ? (
            <View style={styles.emptyIncomes}>
              <Text style={styles.emptyIncomesText}>
                Nenhuma entrada cadastrada neste período. Toque em + Receita para lançar.
              </Text>
            </View>
          ) : (
            incomes.map((inc) => (
              <View key={inc.id} style={styles.incomeRow}>
                <View style={styles.incomeIcon}>
                  <ArrowDownLeft size={16} color={COLORS.accent} />
                </View>
                <View style={styles.incomeInfo}>
                  <Text style={styles.incomeTitle} numberOfLines={1}>
                    {inc.title}
                  </Text>
                  <Text style={styles.incomeMeta}>
                    {inc.ownerLabel} • {formatShortDateBR(inc.receivedDate)}
                  </Text>
                </View>
                <Text style={styles.incomeAmount}>+{formatBRL(inc.amount)}</Text>
                <Pressable
                  style={styles.trashBtn}
                  onPress={() => setDeleteTarget(inc)}
                  hitSlop={8}
                >
                  <Trash2 size={15} color={COLORS.textSecondary} />
                </Pressable>
              </View>
            ))
          )}
        </View>
      </ScrollView>

      <CreateIncomeModal
        visible={createOpen}
        monthKey={anchorMonth}
        profiles={profiles}
        onClose={() => setCreateOpen(false)}
        onSubmit={handleCreateIncome}
      />

      <DeleteIncomeModal
        income={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteIncome}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 36,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 22,
    fontWeight: '800',
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  addIncomeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.accent,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADIUS.full,
  },
  addIncomeText: {
    color: '#09090B',
    fontSize: 13,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.96 }],
  },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 4,
    marginBottom: 10,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: COLORS.surfaceElevated,
  },
  segmentText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  segmentTextActive: {
    color: COLORS.textPrimary,
  },
  periodBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 14,
  },
  navBtn: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodLabel: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '800',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.35)',
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginBottom: 14,
  },
  errorText: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '600',
  },
  heroCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
    marginBottom: 12,
  },
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  trendPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
  },
  trendText: {
    fontSize: 11,
    fontWeight: '700',
  },
  heroValue: {
    fontSize: 30,
    fontWeight: '800',
    marginTop: 8,
    marginBottom: 16,
  },
  heroSplit: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 14,
  },
  heroCol: {
    flex: 1,
  },
  heroDivider: {
    width: 1,
    height: 30,
    backgroundColor: COLORS.border,
    marginHorizontal: 10,
  },
  heroColLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  heroColVal: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
    marginTop: 3,
  },
  freeBox: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 14,
  },
  freeTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  freeLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  freeVal: {
    fontSize: 13,
    fontWeight: '800',
  },
  freeSub: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 4,
  },
  awaitingNote: {
    color: '#FBBF24',
    fontSize: 11,
    marginTop: 12,
  },
  vaultCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: 'rgba(34, 211, 238, 0.28)',
    padding: 16,
    marginBottom: 14,
    gap: 10,
  },
  vaultLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  vaultIconBox: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.md,
    backgroundColor: 'rgba(34, 211, 238, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(34, 211, 238, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  vaultTextCol: {
    flex: 1,
  },
  vaultLabel: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  vaultValue: {
    color: COLORS.textPrimary,
    fontSize: 20,
    fontWeight: '800',
    marginTop: 2,
  },
  vaultBadge: {
    alignItems: 'flex-end',
    backgroundColor: 'rgba(34, 211, 238, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.md,
  },
  vaultBadgeText: {
    color: '#22D3EE',
    fontSize: 12,
    fontWeight: '800',
  },
  vaultBadgeSub: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '600',
  },
  ownerCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginBottom: 14,
  },
  sectionTitle: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '800',
  },
  ownerChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 12,
  },
  ownerItem: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minWidth: '30%',
  },
  ownerName: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  ownerValue: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
    marginTop: 3,
  },
  incomesSection: {
    marginTop: 4,
  },
  incomesHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  incomesCount: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  emptyIncomes: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
    alignItems: 'center',
  },
  emptyIncomesText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  incomeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    marginBottom: 8,
  },
  incomeIcon: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.sm,
    backgroundColor: 'rgba(163, 230, 53, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  incomeInfo: {
    flex: 1,
  },
  incomeTitle: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  incomeMeta: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  incomeAmount: {
    color: COLORS.accent,
    fontSize: 14,
    fontWeight: '800',
  },
  trashBtn: {
    width: 30,
    height: 30,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
