import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Users } from 'lucide-react-native';
import { COLORS, RADIUS } from '../theme/tokens';
import { Goal } from '../types/goal';
import { UserProfile } from '../types/profile';
import { resolveContributorName } from '../storage/profileStorage';
import { formatBRL } from '../utils/format';

interface ContributorChartProps {
  goals: Goal[];
  profiles: UserProfile[];
}

export function ContributorChart({ goals, profiles }: ContributorChartProps) {
  const { items, grandTotal } = useMemo(() => {
    const map: Record<string, { name: string; color: string; amount: number; count: number }> = {};

    profiles.forEach((p) => {
      map[p.displayName] = {
        name: p.displayName,
        color: p.color,
        amount: 0,
        count: 0,
      };
    });

    goals.forEach((goal) => {
      goal.cells.forEach((cell) => {
        if (!cell.completed) return;
        const resolved = resolveContributorName(cell.completedBy, profiles);
        if (!map[resolved.name]) {
          map[resolved.name] = {
            name: resolved.name,
            color: resolved.color,
            amount: 0,
            count: 0,
          };
        }
        map[resolved.name].amount += cell.value;
        map[resolved.name].count += 1;
      });
    });

    const list = Object.values(map).sort((a, b) => b.amount - a.amount);
    const total = list.reduce((acc, item) => acc + item.amount, 0);

    return { items: list, grandTotal: total };
  }, [goals, profiles]);

  if (items.length === 0) return null;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Users size={15} color={COLORS.textSecondary} />
          <Text style={styles.title}>Depósitos por pessoa</Text>
        </View>
        <Text style={styles.total}>{formatBRL(grandTotal)}</Text>
      </View>

      <View style={styles.barTrack}>
        {grandTotal > 0 ? (
          items.map((item) => {
            const pct = (item.amount / grandTotal) * 100;
            if (pct <= 0) return null;
            return (
              <View
                key={item.name}
                style={[
                  styles.barSegment,
                  { width: `${pct}%`, backgroundColor: item.color },
                ]}
              />
            );
          })
        ) : (
          <View style={styles.barEmpty} />
        )}
      </View>

      <View style={styles.rows}>
        {items.map((item) => {
          const pct = grandTotal > 0 ? (item.amount / grandTotal) * 100 : 0;
          return (
            <View key={item.name} style={styles.personRow}>
              <View style={styles.personLeft}>
                <View style={[styles.dot, { backgroundColor: item.color }]} />
                <Text style={styles.personName}>{item.name}</Text>
                <Text style={styles.personCount}>({item.count})</Text>
              </View>
              <View style={styles.personRight}>
                <Text style={styles.personAmount}>{formatBRL(item.amount)}</Text>
                <Text style={[styles.personPct, { color: item.color }]}>
                  {pct.toFixed(0)}%
                </Text>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    marginBottom: 22,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  total: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  barTrack: {
    height: 10,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceElevated,
    flexDirection: 'row',
    overflow: 'hidden',
    marginBottom: 14,
  },
  barSegment: {
    height: '100%',
  },
  barEmpty: {
    flex: 1,
    backgroundColor: COLORS.surfaceElevated,
  },
  rows: {
    gap: 10,
  },
  personRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  personLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  personName: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  personCount: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  personRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  personAmount: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '800',
  },
  personPct: {
    fontSize: 12,
    fontWeight: '800',
    minWidth: 34,
    textAlign: 'right',
  },
});
