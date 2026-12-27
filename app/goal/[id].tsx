import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { ArrowUpDown, Shuffle, Trash2, Zap } from 'lucide-react-native';
import { COLORS, RADIUS } from '../../src/theme/tokens';
import { DepositCell, Goal } from '../../src/types/goal';
import {
  deleteGoal,
  getGoalById,
  markCellsCompleted,
  toggleCellDeposit,
} from '../../src/storage/goalsStorage';
import { DepositBubble } from '../../src/components/DepositBubble';
import { DonutChart } from '../../src/components/DonutChart';
import { DrawModal } from '../../src/components/DrawModal';
import { SmartDepositModal } from '../../src/components/SmartDepositModal';
import { ConfirmDeleteModal } from '../../src/components/ConfirmDeleteModal';
import { formatBRL } from '../../src/utils/format';
import { supabase } from '@/lib/supabase';

type FilterType = 'all' | 'pending' | 'completed';
type SortType = 'default' | 'asc' | 'desc';

const COLUMNS = 5;
const H_PADDING = 20;
const GAP = 10;

export default function GoalDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { width } = useWindowDimensions();
  const [goal, setGoal] = useState<Goal | null>(null);
  const [filter, setFilter] = useState<FilterType>('all');
  const [sort, setSort] = useState<SortType>('default');
  const [drawOpen, setDrawOpen] = useState(false);
  const [smartOpen, setSmartOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const bubbleSize = Math.floor((width - H_PADDING * 2 - GAP * (COLUMNS - 1)) / COLUMNS);

  useEffect(() => {
    if (id) {
      getGoalById(id).then(setGoal);
    }
  }, [id]);

    useEffect(() => {
    if (!id) return;

    const channel = supabase
      .channel(`goal-${id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'deposit_cells',
          filter: `goal_id=eq.${id}`,
        },
        () => {
          getGoalById(id).then(setGoal);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id]);


  const handleToggleCell = useCallback(
    async (cellId: string) => {
      if (!goal) return;
      if (Platform.OS !== 'web') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
      const updated = await toggleCellDeposit(goal.id, cellId);
      if (updated) setGoal(updated);
    },
    [goal]
  );

  const handleConfirmDraw = useCallback(
    async (cellId: string) => {
      if (!goal) return;
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      const updated = await markCellsCompleted(goal.id, [cellId]);
      if (updated) setGoal(updated);
      setDrawOpen(false);
    },
    [goal]
  );

  const handleConfirmSmart = useCallback(
    async (cellIds: string[]) => {
      if (!goal) return;
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      const updated = await markCellsCompleted(goal.id, cellIds);
      if (updated) setGoal(updated);
      setSmartOpen(false);
    },
    [goal]
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!goal) return;
    await deleteGoal(goal.id);
    setDeleteOpen(false);
    router.replace('/');
  }, [goal]);

  function cycleSort() {
    setSort((prev) => (prev === 'default' ? 'asc' : prev === 'asc' ? 'desc' : 'default'));
  }

  const pendingCells = useMemo(() => {
    if (!goal) return [];
    return goal.cells.filter((c) => !c.completed);
  }, [goal]);

    const contributors = useMemo(() => {
    if (!goal) return [];
    const map: Record<string, number> = {};
    goal.cells.forEach((c) => {
      if (c.completed && c.completedBy) {
        map[c.completedBy] = (map[c.completedBy] || 0) + c.value;
      }
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [goal]);


  const displayedCells = useMemo(() => {
    if (!goal) return [];
    let list = goal.cells;

    if (filter === 'pending') list = list.filter((c) => !c.completed);
    if (filter === 'completed') list = list.filter((c) => c.completed);

    if (sort === 'asc') return [...list].sort((a, b) => a.value - b.value);
    if (sort === 'desc') return [...list].sort((a, b) => b.value - a.value);
    return list;
  }, [goal, filter, sort]);

  if (!goal) {
    return <View style={styles.container} />;
  }

  const accent = goal.color ?? COLORS.accent;
  const savedAmount = goal.cells.reduce((acc, c) => (c.completed ? acc + c.value : acc), 0);
  const remainingAmount = Math.max(0, goal.targetAmount - savedAmount);
  const completedCount = goal.cells.filter((c) => c.completed).length;
  const progress = goal.targetAmount > 0 ? Math.min(100, (savedAmount / goal.targetAmount) * 100) : 0;
  const sortLabel = sort === 'default' ? 'Grade' : sort === 'asc' ? 'Menor' : 'Maior';

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: goal.title,
          headerRight: () => (
            <Pressable
              onPress={() => setDeleteOpen(true)}
              style={({ pressed }) => [styles.deleteHeaderBtn, pressed && styles.pressed]}
              hitSlop={8}
            >
              <Trash2 size={17} color={COLORS.danger} />
            </Pressable>
          ),
        }}
      />

      <FlatList
        data={displayedCells}
        keyExtractor={(item: DepositCell) => item.id}
        numColumns={COLUMNS}
        showsVerticalScrollIndicator={false}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.headerWrapper}>
            <View style={styles.summaryCard}>
              <View style={styles.summaryInfo}>
                <Text style={styles.label}>GUARDADO</Text>
                <Text style={styles.savedValue}>{formatBRL(savedAmount)}</Text>
                <Text style={styles.remainingText}>
                  Falta {formatBRL(remainingAmount)}
                </Text>
                <Text style={styles.countText}>
                  {completedCount} de {goal.cells.length} bolinhas pagas
                </Text>
              </View>
              <DonutChart percentage={progress} color={accent} size={88} />
            </View>

            {contributors.length > 0 ? (
              <View style={styles.contribRow}>
                {contributors.map(([name, total]) => (
                  <View key={name} style={styles.contribChip}>
                    <Text style={styles.contribName}>{name}</Text>
                    <Text style={[styles.contribVal, { color: accent }]}>
                      {formatBRL(total)}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}


            <View style={styles.actionsRow}>
              <Pressable
                style={({ pressed }) => [
                  styles.smartBtn,
                  { backgroundColor: accent },
                  pressed && styles.pressed,
                ]}
                onPress={() => setSmartOpen(true)}
              >
                <Zap size={16} color="#09090B" />
                <Text style={styles.smartText}>Tenho R$ X</Text>
              </Pressable>

              <Pressable
                style={({ pressed }) => [
                  styles.drawBtn,
                  { borderColor: `${accent}55` },
                  pressed && styles.pressed,
                ]}
                onPress={() => setDrawOpen(true)}
              >
                <Shuffle size={15} color={accent} />
                <Text style={[styles.drawText, { color: accent }]}>Sortear</Text>
              </Pressable>
            </View>

            <View style={styles.controlsRow}>
              <View style={styles.filterGroup}>
                {(['all', 'pending', 'completed'] as FilterType[]).map((f) => (
                  <Pressable
                    key={f}
                    style={[styles.pill, filter === f && styles.pillActive]}
                    onPress={() => setFilter(f)}
                  >
                    <Text style={[styles.pillText, filter === f && styles.pillTextActive]}>
                      {f === 'all' ? 'Todas' : f === 'pending' ? 'Faltam' : 'Pagas'}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <Pressable style={styles.sortBtn} onPress={cycleSort}>
                <ArrowUpDown size={14} color={COLORS.textPrimary} />
                <Text style={styles.sortText}>{sortLabel}</Text>
              </Pressable>
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <DepositBubble
            cell={item}
            size={bubbleSize}
            accentColor={accent}
            onPress={handleToggleCell}
          />
        )}
      />

      <DrawModal
        visible={drawOpen}
        pendingCells={pendingCells}
        accentColor={accent}
        onClose={() => setDrawOpen(false)}
        onConfirm={handleConfirmDraw}
      />

      <SmartDepositModal
        visible={smartOpen}
        pendingCells={pendingCells}
        accentColor={accent}
        onClose={() => setSmartOpen(false)}
        onConfirm={handleConfirmSmart}
      />

      <ConfirmDeleteModal
        visible={deleteOpen}
        goalTitle={goal.title}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  deleteHeaderBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 4,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.96 }],
  },
  listContent: {
    paddingHorizontal: H_PADDING,
    paddingBottom: 40,
  },
  row: {
    gap: GAP,
    marginBottom: GAP,
  },
  headerWrapper: {
    marginBottom: 16,
  },
  summaryCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryInfo: {
    flex: 1,
    paddingRight: 12,
  },
  label: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  savedValue: {
    color: COLORS.textPrimary,
    fontSize: 25,
    fontWeight: '800',
    marginTop: 4,
  },
  remainingText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginTop: 4,
  },
  countText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 6,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  smartBtn: {
    flex: 1.35,
    borderRadius: RADIUS.md,
    paddingVertical: 13,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  smartText: {
    color: '#09090B',
    fontSize: 14,
    fontWeight: '800',
  },
  drawBtn: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderRadius: RADIUS.md,
    paddingVertical: 13,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  drawText: {
    fontSize: 14,
    fontWeight: '700',
  },
  controlsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  filterGroup: {
    flexDirection: 'row',
    gap: 6,
  },
    contribRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  contribChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  contribName: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  contribVal: {
    fontSize: 12,
    fontWeight: '800',
  },

  pill: {
    paddingHorizontal: 12,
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
    fontWeight: '600',
  },
  pillTextActive: {
    color: '#09090B',
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceElevated,
  },
  sortText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '600',
  },
});
