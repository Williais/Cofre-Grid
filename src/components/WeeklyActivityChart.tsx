import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { COLORS, RADIUS } from '../theme/tokens';
import { Goal } from '../types/goal';
import { formatBRL } from '../utils/format';

interface WeeklyActivityChartProps {
  goals: Goal[];
}

const DAY_LETTERS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function WeeklyActivityChart({ goals }: WeeklyActivityChartProps) {
  const { days, weekTotal, maxDay } = useMemo(() => {
    const totalsMap: Record<string, number> = {};

    goals.forEach((goal) => {
      goal.cells.forEach((cell) => {
        if (cell.completed && cell.completedAt) {
          const key = toLocalDateKey(new Date(cell.completedAt));
          totalsMap[key] = (totalsMap[key] || 0) + cell.value;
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
      const amount = totalsMap[key] || 0;
      total += amount;
      if (amount > highest) highest = amount;

      list.push({
        key,
        letter: DAY_LETTERS[d.getDay()],
        amount,
        isToday: i === 0,
      });
    }

    return { days: list, weekTotal: total, maxDay: highest || 1 };
  }, [goals]);

  const chartHeight = 56;
  const barWidth = 10;
  const gap = 12;
  const totalWidth = days.length * barWidth + (days.length - 1) * gap;

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Últimos 7 dias</Text>
      <Text style={styles.amount}>{formatBRL(weekTotal)}</Text>

      <View style={styles.chartWrap}>
        <Svg width={totalWidth} height={chartHeight}>
          {days.map((day, idx) => {
            const x = idx * (barWidth + gap);
            const ratio = day.amount > 0 ? Math.max(0.18, day.amount / maxDay) : 0.12;
            const h = Math.round(chartHeight * ratio);
            const y = chartHeight - h;
            const fill =
              day.amount > 0
                ? day.isToday
                  ? COLORS.accent
                  : `${COLORS.accent}99`
                : COLORS.surfaceElevated;

            return (
              <Rect
                key={day.key}
                x={x}
                y={y}
                width={barWidth}
                height={h}
                rx={5}
                fill={fill}
              />
            );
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
    marginBottom: 12,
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
});
