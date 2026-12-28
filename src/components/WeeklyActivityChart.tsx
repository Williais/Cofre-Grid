import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { COLORS, RADIUS } from '../theme/tokens';
import { Goal } from '../types/goal';
import { UserProfile } from '../types/profile';
import { resolveContributorName } from '../storage/profileStorage';
import { formatBRL } from '../utils/format';

interface WeeklyActivityChartProps {
  goals: Goal[];
  profiles: UserProfile[];
}

const DAY_LETTERS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function WeeklyActivityChart({ goals, profiles }: WeeklyActivityChartProps) {
  const { days, weekTotal, maxDay, legend } = useMemo(() => {
    const dayPersonMap: Record<string, Record<string, { amount: number; color: string }>> = {};
    const legendMap: Record<string, string> = {};

    profiles.forEach((p) => {
      legendMap[p.displayName] = p.color;
    });

    goals.forEach((goal) => {
      goal.cells.forEach((cell) => {
        if (cell.completed && cell.completedAt) {
          const key = toLocalDateKey(new Date(cell.completedAt));
          const resolved = resolveContributorName(cell.completedBy, profiles);
          legendMap[resolved.name] = resolved.color;

          if (!dayPersonMap[key]) dayPersonMap[key] = {};
          if (!dayPersonMap[key][resolved.name]) {
            dayPersonMap[key][resolved.name] = { amount: 0, color: resolved.color };
          }
          dayPersonMap[key][resolved.name].amount += cell.value;
        }
      });
    });

    const list = [];
    let total = 0;
    let highest = 0;

    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = toLocalDateKey(d);
      const entries = Object.entries(dayPersonMap[key] ?? {}).map(([name, info]) => ({
        name,
        amount: info.amount,
        color: info.color,
      }));

      const daySum = entries.reduce((acc, item) => acc + item.amount, 0);
      total += daySum;
      if (daySum > highest) highest = daySum;

      list.push({
        key,
        letter: DAY_LETTERS[d.getDay()],
        amount: daySum,
        segments: entries,
        isToday: i === 0,
      });
    }

    const legendItems = Object.entries(legendMap).map(([name, color]) => ({
      name,
      color,
    }));

    return { days: list, weekTotal: total, maxDay: highest || 1, legend: legendItems };
  }, [goals, profiles]);

  const chartHeight = 56;
  const barWidth = 10;
  const gap = 12;
  const totalWidth = days.length * barWidth + (days.length - 1) * gap;

  return (
    <View style={styles.card}>
      <View>
        <Text style={styles.title}>Últimos 7 dias</Text>
        <Text style={styles.amount}>{formatBRL(weekTotal)}</Text>
      </View>

      <View style={styles.chartWrap}>
        <Svg width={totalWidth} height={chartHeight}>
          {days.map((day, idx) => {
            const x = idx * (barWidth + gap);

            if (day.amount <= 0) {
              const emptyH = 7;
              return (
                <Rect
                  key={day.key}
                  x={x}
                  y={chartHeight - emptyH}
                  width={barWidth}
                  height={emptyH}
                  rx={5}
                  fill={COLORS.surfaceElevated}
                />
              );
            }

            const totalBarHeight = Math.max(12, Math.round((day.amount / maxDay) * chartHeight));
            let currentBottom = chartHeight;

            return day.segments.map((seg) => {
              const segHeight = Math.max(
                4,
                Math.round((seg.amount / day.amount) * totalBarHeight)
              );
              const y = Math.max(0, currentBottom - segHeight);
              const clampedH = currentBottom - y;
              currentBottom = y;

              return (
                <Rect
                  key={`${day.key}-${seg.name}`}
                  x={x}
                  y={y}
                  width={barWidth}
                  height={clampedH}
                  rx={4}
                  fill={seg.color}
                />
              );
            });
          })}
        </Svg>
        <View style={[styles.labelsRow, { width: totalWidth }]}>
          {days.map((day) => (
            <Text
              key={day.key}
              style={[styles.dayLabel, day.isToday && styles.todayLabel]}
            >
              {day.letter}
            </Text>
          ))}
        </View>
      </View>

      {legend.length > 0 ? (
        <View style={styles.legendRow}>
          {legend.map((item) => (
            <View key={item.name} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: item.color }]} />
              <Text style={styles.legendText} numberOfLines={1}>
                {item.name}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1.35,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    justifyContent: 'space-between',
  },
  title: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  amount: {
    color: COLORS.textPrimary,
    fontSize: 17,
    fontWeight: '800',
    marginTop: 2,
    marginBottom: 10,
  },
  chartWrap: {
    alignItems: 'center',
  },
  labelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  dayLabel: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '600',
    width: 10,
    textAlign: 'center',
  },
  todayLabel: {
    color: COLORS.accent,
    fontWeight: '800',
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 10,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  legendText: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '600',
  },
});
