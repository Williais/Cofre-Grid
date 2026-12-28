import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Bell,
  Car,
  Check,
  Gamepad2,
  HeartPulse,
  Home,
  RotateCcw,
  ShoppingBag,
  Tag,
  Trash2,
  Utensils,
  Zap,
} from 'lucide-react-native';
import { COLORS, RADIUS } from '../theme/tokens';
import { BillCategoryId, BillEntryWithBill, getCategoryMeta } from '../types/bill';
import { formatShortDateBR, getDaysUntilDue } from '../utils/date';
import { formatBRL } from '../utils/format';

interface BillCardProps {
  entry: BillEntryWithBill;
  onPressAction: (entry: BillEntryWithBill) => void;
  onPressDelete: (entry: BillEntryWithBill) => void;
}

function renderCategoryIcon(category: BillCategoryId, color: string) {
  switch (category) {
    case 'moradia':
      return <Home size={18} color={color} />;
    case 'contas':
      return <Zap size={18} color={color} />;
    case 'alimentacao':
      return <Utensils size={18} color={color} />;
    case 'transporte':
      return <Car size={18} color={color} />;
    case 'lazer':
      return <Gamepad2 size={18} color={color} />;
    case 'saude':
      return <HeartPulse size={18} color={color} />;
    case 'compras':
      return <ShoppingBag size={18} color={color} />;
    default:
      return <Tag size={18} color={color} />;
  }
}

export function BillCard({ entry, onPressAction, onPressDelete }: BillCardProps) {
  const cat = getCategoryMeta(entry.bill.category);
  const isPaid = entry.status === 'paid';
  const daysLeft = getDaysUntilDue(entry.dueDate);

  const kindLabel =
    entry.bill.kind === 'fixed'
      ? 'Fixa'
      : entry.bill.kind === 'variable'
      ? 'Variável'
      : entry.bill.kind === 'installment'
      ? `${entry.installmentNumber ?? 1}/${entry.bill.totalInstallments ?? 1}`
      : 'Avulsa';

  let dueBadgeText = `Vence ${formatShortDateBR(entry.dueDate)}`;
  let dueBadgeColor = COLORS.textSecondary;

  if (isPaid) {
    dueBadgeText = entry.paidBy ? `Paga por ${entry.paidBy}` : 'Paga';
    dueBadgeColor = COLORS.accent;
  } else if (daysLeft < 0) {
    dueBadgeText = `Venceu há ${Math.abs(daysLeft)}d`;
    dueBadgeColor = COLORS.danger;
  } else if (daysLeft === 0) {
    dueBadgeText = 'Vence hoje';
    dueBadgeColor = '#FBBF24';
  } else if (daysLeft <= 5) {
    dueBadgeText = `Vence em ${daysLeft}d`;
    dueBadgeColor = '#FBBF24';
  }

  return (
    <View style={[styles.card, isPaid && styles.cardPaid]}>
      <View style={styles.topRow}>
        <View
          style={[
            styles.iconBox,
            { backgroundColor: `${cat.color}1A`, borderColor: `${cat.color}40` },
          ]}
        >
          {renderCategoryIcon(entry.bill.category, cat.color)}
        </View>

        <View style={styles.infoCol}>
          <View style={styles.titleRow}>
            <Text style={[styles.title, isPaid && styles.titlePaid]} numberOfLines={1}>
              {entry.bill.title}
            </Text>
            {entry.bill.notifyBeforeDue && !isPaid ? (
              <Bell size={13} color="#FBBF24" />
            ) : null}
          </View>

          <View style={styles.metaRow}>
            <Text style={[styles.metaChip, { color: cat.color }]}>{cat.label}</Text>
            <Text style={styles.dot}>•</Text>
            <Text style={styles.metaText}>{kindLabel}</Text>
            <Text style={styles.dot}>•</Text>
            <Text style={styles.metaText}>{entry.bill.ownerLabel}</Text>
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [styles.deleteBtn, pressed && styles.pressed]}
          onPress={() => onPressDelete(entry)}
          hitSlop={8}
        >
          <Trash2 size={15} color={COLORS.textSecondary} />
        </Pressable>
      </View>

      <View style={styles.bottomRow}>
        <View>
          {entry.amount !== null ? (
            <Text style={[styles.amount, isPaid && styles.amountPaid]}>
              {formatBRL(entry.amount)}
            </Text>
          ) : (
            <Text style={styles.awaitingText}>Aguardando valor</Text>
          )}
          <Text style={[styles.dueText, { color: dueBadgeColor }]}>{dueBadgeText}</Text>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.actionBtn,
            isPaid ? styles.reopenBtn : styles.payBtn,
            pressed && styles.pressed,
          ]}
          onPress={() => onPressAction(entry)}
        >
          {isPaid ? (
            <>
              <RotateCcw size={14} color={COLORS.textSecondary} />
              <Text style={styles.reopenText}>Reabrir</Text>
            </>
          ) : (
            <>
              <Check size={15} color="#09090B" />
              <Text style={styles.payText}>
                {entry.amount === null ? 'Informar e pagar' : 'Pagar'}
              </Text>
            </>
          )}
        </Pressable>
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
    padding: 15,
    marginBottom: 12,
  },
  cardPaid: {
    opacity: 0.78,
    borderColor: 'rgba(163, 230, 53, 0.25)',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCol: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '700',
    flexShrink: 1,
  },
  titlePaid: {
    textDecorationLine: 'line-through',
    color: COLORS.textSecondary,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 5,
    marginTop: 3,
  },
  metaChip: {
    fontSize: 11,
    fontWeight: '700',
  },
  metaText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  dot: {
    color: COLORS.border,
    fontSize: 11,
  },
  deleteBtn: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  amount: {
    color: COLORS.textPrimary,
    fontSize: 19,
    fontWeight: '800',
  },
  amountPaid: {
    color: COLORS.accent,
  },
  awaitingText: {
    color: '#FBBF24',
    fontSize: 14,
    fontWeight: '700',
  },
  dueText: {
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
  },
  payBtn: {
    backgroundColor: COLORS.accent,
  },
  payText: {
    color: '#09090B',
    fontSize: 13,
    fontWeight: '800',
  },
  reopenBtn: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  reopenText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.96 }],
  },
});
