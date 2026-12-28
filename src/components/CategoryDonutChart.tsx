import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { COLORS, RADIUS } from '../theme/tokens';
import { BillEntryWithBill, getCategoryMeta } from '../types/bill';
import { formatBRL } from '../utils/format';

interface CategoryDonutChartProps {
  entries: BillEntryWithBill[];
}

export function CategoryDonutChart({ entries }: CategoryDonutChartProps) {
  const { slices, total } = useMemo(() => {
    const map: Record<
      string,
      { id: string; label: string; color: string; amount: number; count: number }
    > = {};

    entries.forEach((entry) => {
      const val = entry.amount ?? 0;
      if (val <= 0) return;

      const meta = getCategoryMeta(entry.bill.category);
      if (!map[meta.id]) {
        map[meta.id] = {
          id: meta.id,
          label: meta.label,
          color: meta.color,
          amount: 0,
          count: 0,
        };
      }
      map[meta.id].amount += val;
      map[meta.id].count += 1;
    });

    const list = Object.values(map).sort((a, b) => b.amount - a.amount);
    const sum = list.reduce((acc, item) => acc + item.amount, 0);

    return { slices: list, total: sum };
  }, [entries]);

  const size = 148;
  const strokeWidth = 18;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  let cumulativeRatio = 0;

  return (
    <View style={styles.card}>
      <Text style={styles.title}>Gastos por categoria</Text>
      <Text style={styles.sub}>Distribuição das contas com valor no período</Text>

      {total <= 0 ? (
        <View style={styles.emptyWrap}>
          <Text style={styles.emptyText}>
            Nenhuma conta com valor definido neste período.
          </Text>
        </View>
      ) : (
        <>
          <View style={styles.donutWrap}>
            <View style={[styles.svgBox, { width: size, height: size }]}>
              <Svg width={size} height={size}>
                <Circle
                  cx={center}
                  cy={center}
                  r={radius}
                  stroke={COLORS.surfaceElevated}
                  strokeWidth={strokeWidth}
                  fill="none"
                />
                {slices.map((slice) => {
                  const ratio = slice.amount / total;
                  const startAngle = -90 + cumulativeRatio * 360;
                  cumulativeRatio += ratio;
                  const gap = slices.length > 1 ? 2.5 : 0;
                  const segLength = Math.max(1, circumference * ratio - gap);

                  return (
                    <Circle
                      key={slice.id}
                      cx={center}
                      cy={center}
                      r={radius}
                      stroke={slice.color}
                      strokeWidth={strokeWidth}
                      strokeDasharray={`${segLength} ${circumference}`}
                      strokeDashoffset={0}
                      strokeLinecap="butt"
                      fill="none"
                      transform={`rotate(${startAngle} ${center} ${center})`}
                    />
                  );
                })}
              </Svg>
              <View style={styles.centerOverlay}>
                <Text style={styles.centerLabel}>TOTAL</Text>
                <Text style={styles.centerValue} numberOfLines={1}>
                  {formatBRL(total)}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.legendList}>
            {slices.map((slice) => {
              const pct = (slice.amount / total) * 100;
              return (
                <View key={slice.id} style={styles.legendRow}>
                  <View style={styles.legendLeft}>
                    <View style={[styles.dot, { backgroundColor: slice.color }]} />
                    <Text style={styles.catLabel}>{slice.label}</Text>
                    <Text style={styles.catCount}>({slice.count})</Text>
                  </View>
                  <View style={styles.legendRight}>
                    <Text style={styles.catAmount}>{formatBRL(slice.amount)}</Text>
                    <Text style={[styles.catPct, { color: slice.color }]}>
                      {pct.toFixed(0)}%
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        </>
      )}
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
  emptyWrap: {
    paddingVertical: 24,
    alignItems: 'center',
  },
  emptyText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    textAlign: 'center',
  },
  donutWrap: {
    alignItems: 'center',
    marginVertical: 18,
  },
  svgBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerOverlay: {
    position: 'absolute',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  centerLabel: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  centerValue: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
    marginTop: 2,
  },
  legendList: {
    gap: 10,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  legendLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  catLabel: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  catCount: {
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  legendRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  catAmount: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '800',
  },
  catPct: {
    fontSize: 12,
    fontWeight: '800',
    minWidth: 34,
    textAlign: 'right',
  },
});
