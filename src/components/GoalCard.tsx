import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { COLORS, RADIUS } from '../theme/tokens';
import { Goal } from '../types/goal';
import { formatBRL } from '../utils/format';
import { GoalIcon } from './GoalIcon';

interface GoalCardProps {
  goal: Goal;
  onPress: () => void;
}

export function GoalCard({ goal, onPress }: GoalCardProps) {
  const accent = goal.color ?? COLORS.accent;
  const savedAmount = goal.cells.reduce((acc, c) => (c.completed ? acc + c.value : acc), 0);
  const remainingAmount = Math.max(0, goal.targetAmount - savedAmount);
  const completedCount = goal.cells.filter((c) => c.completed).length;
  const totalCount = goal.cells.length;
  const progress = goal.targetAmount > 0 ? Math.min(100, (savedAmount / goal.targetAmount) * 100) : 0;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.header}>
        <View style={styles.leftHeader}>
          <GoalIcon name={goal.icon} color={accent} />
          <View style={styles.titleBlock}>
            <Text style={styles.title} numberOfLines={1}>
              {goal.title}
            </Text>
            <Text style={styles.badge}>
              {goal.mode === 'variable' ? 'Diversificada' : 'Valor Fixo'} • {completedCount}/{totalCount}
            </Text>
          </View>
        </View>
        <View style={[styles.percentPill, { backgroundColor: `${accent}1F` }]}>
          <Text style={[styles.percentPillText, { color: accent }]}>
            {progress.toFixed(0)}%
          </Text>
        </View>
      </View>

      <View style={styles.amountsRow}>
        <Text style={styles.saved}>{formatBRL(savedAmount)}</Text>
        <Text style={styles.target}>falta {formatBRL(remainingAmount)}</Text>
      </View>

      <View style={styles.track}>
        <View style={[styles.fill, { width: `${progress}%`, backgroundColor: accent }]} />
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerMeta}>Meta: {formatBRL(goal.targetAmount)}</Text>
        <View style={styles.openRow}>
          <Text style={[styles.openText, { color: accent }]}>Depositar</Text>
          <ChevronRight size={15} color={accent} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 18,
    marginBottom: 14,
  },
  pressed: {
    transform: [{ scale: 0.985 }],
    opacity: 0.9,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  leftHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  titleBlock: {
    flex: 1,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  badge: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  percentPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
  },
  percentPillText: {
    fontSize: 12,
    fontWeight: '800',
  },
  amountsRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  saved: {
    color: COLORS.textPrimary,
    fontSize: 22,
    fontWeight: '800',
  },
  target: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  track: {
    height: 8,
    backgroundColor: COLORS.surfaceElevated,
    borderRadius: RADIUS.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: RADIUS.full,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  footerMeta: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  openRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  openText: {
    fontSize: 12,
    fontWeight: '700',
  },
});
