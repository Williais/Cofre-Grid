import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Rect } from 'react-native-svg';
import { COLORS, RADIUS } from '../theme/tokens';
import { formatBRL } from '../utils/format';

export interface MonthlyFlowPoint {
  monthKey: string;
  label: string;
  income: number;
  saved: number;
  expense: number;
}

interface CashFlowChartProps {
  mode: 'month' | 'quarter';
  totalIncome: number;
  totalSaved: number;
  totalPaid: number;
  totalPending: number;
  monthlyPoints: MonthlyFlowPoint[];
}

export function CashFlowChart({
  mode,
  totalIncome,
  totalSaved,
  totalPaid,
  totalPending,
  monthlyPoints,
}: CashFlowChartProps) {
  if (mode === 'month') {
    const bars = [
      { key: 'inc', label: 'Entradas', value: totalIncome, color: COLORS.accent },
      { key: 'sav', label: 'Guardado no cofre', value: totalSaved, color: '#22D3EE' },
      { key: 'paid', label: 'Contas pagas', value: totalPaid, color: '#A855F7' },
      { key: 'pend', label: 'Contas pendentes', value: totalPending, color: '#FBBF24' },
    ];
    const maxVal = Math.max(1, ...bars.map((b) => b.value));

    return (
      <View style={styles.card}>
        <Text style={styles.title}>Fluxo do mês</Text>
        <Text style={styles.sub}>Entradas, aportes no cofre e contas do mês</Text>

        <View style={styles.horizontalList}>
          {bars.map((bar) => {
            const pct = bar.value > 0 ? Math.max(4, (bar.value / maxVal) * 100) : 0;
            return (
              <View key={bar.key} style={styles.hBarBlock}>
                <View style={styles.hBarTop}>
                  <View style={styles.hBarLabelRow}>
                    <View style={[styles.dot, { backgroundColor: bar.color }]} />
                    <Text style={styles.hBarLabel}>{bar.label}</Text>
                  </View>
                  <Text style={styles.hBarValue}>{formatBRL(bar.value)}</Text>
                </View>
                <View style={styles.track}>
                  <View
                    style={[
                      styles.fill,
                      { width: `${pct}%`, backgroundColor: bar.color },
                    ]}
                  />
                </View>
              </View>
            );
          })}
        </View>
      </View>
    );
  }

  const maxVal = Math.max(
    1,
    ...monthlyPoints.flatMap((p) => [p.income, p.saved, p.expense])
  );
  const chartHeight = 104;
  const barWidth = 14;
  const pairGap = 4;
  const groupWidth = barWidth * 3 + pairGap * 2;
  const groupGap = 28;
  const svgWidth =
    monthlyPoints.length * groupWidth +
    Math.max(0, monthlyPoints.length - 1) * groupGap;

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>Evolução trimestral</Text>
          <Text style={styles.sub}>Entradas, cofre e contas por mês</Text>
        </View>
      </View>

      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: COLORS.accent }]} />
          <Text style={styles.legendText}>Entradas</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: '#22D3EE' }]} />
          <Text style={styles.legendText}>Cofre</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.dot, { backgroundColor: '#FB7185' }]} />
          <Text style={styles.legendText}>Contas</Text>
        </View>
      </View>

      <View style={styles.svgCenter}>
        <Svg width={svgWidth} height={chartHeight}>
          {monthlyPoints.map((point, idx) => {
            const baseX = idx * (groupWidth + groupGap);
            const incH =
              point.income > 0
                ? Math.max(8, Math.round((point.income / maxVal) * chartHeight))
                : 4;
            const savH =
              point.saved > 0
                ? Math.max(8, Math.round((point.saved / maxVal) * chartHeight))
                : 4;
            const expH =
              point.expense > 0
                ? Math.max(8, Math.round((point.expense / maxVal) * chartHeight))
                : 4;

            return (
              <React.Fragment key={point.monthKey}>
                <Rect
                  x={baseX}
                  y={chartHeight - incH}
                  width={barWidth}
                  height={incH}
                  rx={5}
                  fill={point.income > 0 ? COLORS.accent : COLORS.surfaceElevated}
                />
                <Rect
                  x={baseX + barWidth + pairGap}
                  y={chartHeight - savH}
                  width={barWidth}
                  height={savH}
                  rx={5}
                  fill={point.saved > 0 ? '#22D3EE' : COLORS.surfaceElevated}
                />
                <Rect
                  x={baseX + (barWidth + pairGap) * 2}
                  y={chartHeight - expH}
                  width={barWidth}
                  height={expH}
                  rx={5}
                  fill={point.expense > 0 ? '#FB7185' : COLORS.surfaceElevated}
                />
              </React.Fragment>
            );
          })}
        </Svg>

        <View style={[styles.monthLabelsRow, { width: svgWidth }]}>
          {monthlyPoints.map((point) => (
            <View key={point.monthKey} style={[styles.monthCol, { width: groupWidth }]}>
              <Text style={styles.monthText}>{point.label}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.quarterTable}>
        {monthlyPoints.map((point) => {
          const net = point.income - point.expense;
          return (
            <View key={point.monthKey} style={styles.quarterRow}>
              <Text style={styles.qMonth}>{point.label}</Text>
              <Text style={styles.qMeta} numberOfLines={1}>
                Cofre: {formatBRL(point.saved)}
              </Text>
              <Text
                style={[
                  styles.qNet,
                  { color: net >= 0 ? COLORS.accent : COLORS.danger },
                ]}
              >
                {net >= 0 ? '+' : ''}
                {formatBRL(net)}
              </Text>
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
    padding: 18,
    marginBottom: 14,
  },
  headerRow: {
    marginBottom: 10,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '800',
  },
  sub: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  horizontalList: {
    marginTop: 16,
    gap: 14,
  },
  hBarBlock: {
    gap: 6,
  },
  hBarTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  hBarLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  hBarLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  hBarValue: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  track: {
    height: 9,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceElevated,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: RADIUS.full,
  },
  legendRow: {
    flexDirection: 'row',
    gap: 14,
    marginBottom: 18,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  legendText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  svgCenter: {
    alignItems: 'center',
    marginBottom: 14,
  },
  monthLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  monthCol: {
    alignItems: 'center',
  },
  monthText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  quarterTable: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 12,
    gap: 8,
  },
  quarterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  qMonth: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
    width: 38,
  },
  qMeta: {
    color: '#22D3EE',
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
  },
  qNet: {
    fontSize: 12,
    fontWeight: '800',
  },
});
