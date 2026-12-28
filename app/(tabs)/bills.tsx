import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Plus,
  Receipt,
  RefreshCw,
} from 'lucide-react-native';
import { COLORS, RADIUS } from '../../src/theme/tokens';
import {
  BILL_CATEGORIES,
  BillCategoryId,
  BillEntryWithBill,
  CreateBillInput,
} from '../../src/types/bill';
import { UserProfile } from '../../src/types/profile';
import {
  createBill,
  deleteBillCompletely,
  getBillEntriesForMonth,
  payBillEntry,
  reopenBillEntry,
  stopRecurringBill,
} from '../../src/storage/billsStorage';
import { getProfiles } from '../../src/storage/profileStorage';
import { supabase } from '../../src/lib/supabase';
import {
  addMonthsToKey,
  formatMonthLabel,
  getCurrentMonthKey,
} from '../../src/utils/date';
import { formatBRL } from '../../src/utils/format';
import { syncAllNotifications } from '../../src/utils/notifications';
import { BillCard } from '../../src/components/BillCard';
import { CreateBillModal } from '../../src/components/CreateBillModal';
import { DeleteBillModal, PayBillModal } from '../../src/components/PayBillModal';

export default function BillsScreen() {
  const [monthKey, setMonthKey] = useState(getCurrentMonthKey);
  const [entries, setEntries] = useState<BillEntryWithBill[]>([]);
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [ownerFilter, setOwnerFilter] = useState<string>('Todas');
  const [categoryFilter, setCategoryFilter] = useState<'all' | BillCategoryId>('all');
  const [loadError, setLoadError] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [payTarget, setPayTarget] = useState<BillEntryWithBill | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<BillEntryWithBill | null>(null);

  const loadData = useCallback(async () => {
    try {
      setLoadError('');
      const [entriesData, profilesData] = await Promise.all([
        getBillEntriesForMonth(monthKey),
        getProfiles(),
      ]);
      setEntries(entriesData);
      setProfiles(profilesData);
    } catch {
      setLoadError('Erro ao carregar contas. Toque para tentar de novo.');
    }
  }, [monthKey]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  useEffect(() => {
    const channel = supabase
      .channel('bills-tab-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'bills' },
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
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadData]);

  const ownerOptions = useMemo(
    () => ['Todas', 'Casa', ...profiles.map((p) => p.displayName)],
    [profiles]
  );

  const filteredEntries = useMemo(() => {
    return entries
      .filter((e) => {
        if (ownerFilter !== 'Todas' && e.bill.ownerLabel !== ownerFilter) return false;
        if (categoryFilter !== 'all' && e.bill.category !== categoryFilter) return false;
        return true;
      })
      .sort((a, b) => {
        if (a.status !== b.status) return a.status === 'pending' ? -1 : 1;
        return a.dueDate.localeCompare(b.dueDate);
      });
  }, [entries, ownerFilter, categoryFilter]);

  const summary = useMemo(() => {
    let paid = 0;
    let pending = 0;
    let pendingCount = 0;
    let awaitingValueCount = 0;

    filteredEntries.forEach((e) => {
      if (e.status === 'paid') {
        paid += e.amount ?? 0;
      } else {
        pendingCount += 1;
        if (e.amount === null) {
          awaitingValueCount += 1;
        } else {
          pending += e.amount;
        }
      }
    });

    return {
      total: paid + pending,
      paid,
      pending,
      pendingCount,
      awaitingValueCount,
    };
  }, [filteredEntries]);

  async function handleCreateBill(input: CreateBillInput) {
    await createBill(input);
    await loadData();
    syncAllNotifications().catch(() => {});
  }

  async function handlePressAction(entry: BillEntryWithBill) {
    if (entry.status === 'paid') {
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      await reopenBillEntry(entry.id, entry.bill.kind === 'variable');
      await loadData();
      syncAllNotifications().catch(() => {});
      return;
    }

    setPayTarget(entry);
  }

  async function handleConfirmPay(entryId: string, amount: number) {
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    await payBillEntry(entryId, amount);
    await loadData();
    syncAllNotifications().catch(() => {});
  }

  async function handleStopRecurring(entry: BillEntryWithBill) {
    await stopRecurringBill(entry.billId, monthKey);
    await loadData();
    syncAllNotifications().catch(() => {});
  }

  async function handleDeleteAll(entry: BillEntryWithBill) {
    await deleteBillCompletely(entry.billId);
    await loadData();
    syncAllNotifications().catch(() => {});
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <FlatList
        data={filteredEntries}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View>
            <View style={styles.topBar}>
              <View>
                <Text style={styles.title}>Contas e Dívidas</Text>
                <Text style={styles.subtitle}>
                  {summary.pendingCount} pendente(s) no mês
                </Text>
              </View>
              <Pressable
                style={({ pressed }) => [styles.addBtn, pressed && styles.pressed]}
                onPress={() => setCreateOpen(true)}
              >
                <Plus size={20} color="#09090B" />
              </Pressable>
            </View>

            <View style={styles.monthBar}>
              <Pressable
                style={styles.monthNavBtn}
                onPress={() => setMonthKey((prev) => addMonthsToKey(prev, -1))}
              >
                <ChevronLeft size={18} color={COLORS.textPrimary} />
              </Pressable>
              <Text style={styles.monthLabel}>{formatMonthLabel(monthKey)}</Text>
              <Pressable
                style={styles.monthNavBtn}
                onPress={() => setMonthKey((prev) => addMonthsToKey(prev, 1))}
              >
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

            <View style={styles.summaryRow}>
              <View style={styles.summaryCard}>
                <Text style={styles.summaryLabel}>PAGO</Text>
                <Text style={[styles.summaryValue, { color: COLORS.accent }]}>
                  {formatBRL(summary.paid)}
                </Text>
              </View>
              <View style={styles.summaryCard}>
                <Text style={styles.summaryLabel}>PENDENTE</Text>
                <Text style={styles.summaryValue}>{formatBRL(summary.pending)}</Text>
                {summary.awaitingValueCount > 0 ? (
                  <Text style={styles.awaitingNote}>
                    +{summary.awaitingValueCount} variável(is)
                  </Text>
                ) : null}
              </View>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.filterRow}
            >
              {ownerOptions.map((opt) => {
                const active = ownerFilter === opt;
                return (
                  <Pressable
                    key={opt}
                    style={[styles.pill, active && styles.pillActive]}
                    onPress={() => setOwnerFilter(opt)}
                  >
                    <Text style={[styles.pillText, active && styles.pillTextActive]}>
                      {opt}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.catFilterRow}
            >
              <Pressable
                style={[styles.catPill, categoryFilter === 'all' && styles.catPillActive]}
                onPress={() => setCategoryFilter('all')}
              >
                <Text
                  style={[
                    styles.catPillText,
                    categoryFilter === 'all' && styles.catPillTextActive,
                  ]}
                >
                  Todas categorias
                </Text>
              </Pressable>
              {BILL_CATEGORIES.map((cat) => {
                const active = categoryFilter === cat.id;
                return (
                  <Pressable
                    key={cat.id}
                    style={[
                      styles.catPill,
                      active && {
                        borderColor: cat.color,
                        backgroundColor: `${cat.color}22`,
                      },
                    ]}
                    onPress={() => setCategoryFilter(cat.id)}
                  >
                    <View style={[styles.catDot, { backgroundColor: cat.color }]} />
                    <Text
                      style={[
                        styles.catPillText,
                        active && { color: COLORS.textPrimary },
                      ]}
                    >
                      {cat.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        }
        renderItem={({ item }) => (
          <BillCard
            entry={item}
            onPressAction={handlePressAction}
            onPressDelete={setDeleteTarget}
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Receipt size={34} color={COLORS.textSecondary} />
            <Text style={styles.emptyTitle}>Nenhuma conta neste mês</Text>
            <Text style={styles.emptyDesc}>
              Cadastre contas fixas, água/energia variáveis, parcelamentos ou dívidas avulsas tocando no botão +.
            </Text>
          </View>
        }
      />

      <CreateBillModal
        visible={createOpen}
        monthKey={monthKey}
        profiles={profiles}
        onClose={() => setCreateOpen(false)}
        onSubmit={handleCreateBill}
      />

      <PayBillModal
        entry={payTarget}
        onClose={() => setPayTarget(null)}
        onConfirmPay={handleConfirmPay}
      />

      <DeleteBillModal
        entry={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onStopRecurring={handleStopRecurring}
        onDeleteAll={handleDeleteAll}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 32,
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
  addBtn: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.94 }],
  },
  monthBar: {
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
  monthNavBtn: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthLabel: {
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
  summaryRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: 14,
  },
  summaryLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  summaryValue: {
    color: COLORS.textPrimary,
    fontSize: 19,
    fontWeight: '800',
    marginTop: 4,
  },
  awaitingNote: {
    color: '#FBBF24',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 3,
  },
  filterRow: {
    gap: 8,
    paddingBottom: 10,
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pillActive: {
    backgroundColor: COLORS.textPrimary,
    borderColor: COLORS.textPrimary,
  },
  pillText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  pillTextActive: {
    color: '#09090B',
  },
  catFilterRow: {
    gap: 8,
    paddingBottom: 16,
  },
  catPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  catPillActive: {
    borderColor: COLORS.accent,
    backgroundColor: `${COLORS.accent}20`,
  },
  catDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  catPillText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  catPillTextActive: {
    color: COLORS.accent,
    fontWeight: '700',
  },
  emptyBox: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 30,
    alignItems: 'center',
    marginTop: 8,
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '800',
    marginTop: 12,
  },
  emptyDesc: {
    color: COLORS.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
  },
});
