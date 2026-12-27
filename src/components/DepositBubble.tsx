import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { COLORS, RADIUS } from '../theme/tokens';
import { DepositCell } from '../types/goal';
import { formatShortValue } from '../utils/format';

interface DepositBubbleProps {
  cell: DepositCell;
  size: number;
  accentColor?: string;
  highlighted?: boolean;
  onPress: (cellId: string) => void;
}

export const DepositBubble = React.memo(
  ({
    cell,
    size,
    accentColor = COLORS.accent,
    highlighted = false,
    onPress,
  }: DepositBubbleProps) => {
    return (
      <Pressable
        onPress={() => onPress(cell.id)}
        style={({ pressed }) => [
          styles.bubble,
          {
            width: size,
            height: size,
            borderRadius: RADIUS.full,
          },
          cell.completed
            ? { backgroundColor: accentColor, borderColor: accentColor }
            : highlighted
            ? {
                backgroundColor: `${accentColor}22`,
                borderColor: accentColor,
                borderWidth: 2,
              }
            : styles.pending,
          pressed && styles.pressed,
        ]}
      >
        <Text style={[styles.currency, cell.completed && styles.completedText]}>R$</Text>
        <Text style={[styles.value, cell.completed && styles.completedText]}>
          {formatShortValue(cell.value)}
        </Text>
      </Pressable>
    );
  }
);

const styles = StyleSheet.create({
  bubble: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  pending: {
    backgroundColor: COLORS.surface,
    borderColor: COLORS.border,
  },
  pressed: {
    transform: [{ scale: 0.91 }],
    opacity: 0.85,
  },
  currency: {
    fontSize: 9,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: -2,
  },
  value: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  completedText: {
    color: '#09090B',
  },
});
