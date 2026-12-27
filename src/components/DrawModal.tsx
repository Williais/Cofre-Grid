import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Check, Shuffle, X } from 'lucide-react-native';
import { COLORS, RADIUS } from '../theme/tokens';
import { DepositCell } from '../types/goal';
import { formatBRL, formatShortValue } from '../utils/format';

interface DrawModalProps {
  visible: boolean;
  pendingCells: DepositCell[];
  accentColor: string;
  onClose: () => void;
  onConfirm: (cellId: string) => void;
}

export function DrawModal({
  visible,
  pendingCells,
  accentColor,
  onClose,
  onConfirm,
}: DrawModalProps) {
  const [currentCell, setCurrentCell] = useState<DepositCell | null>(null);
  const [rolling, setRolling] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearTimer = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const runDraw = useCallback(() => {
    clearTimer();
    if (pendingCells.length === 0) {
      setCurrentCell(null);
      setRolling(false);
      return;
    }

    if (pendingCells.length === 1) {
      setCurrentCell(pendingCells[0]);
      setRolling(false);
      return;
    }

    setRolling(true);
    let ticks = 0;
    const totalTicks = 10;

    intervalRef.current = setInterval(() => {
      const randomCell = pendingCells[Math.floor(Math.random() * pendingCells.length)];
      setCurrentCell(randomCell);
      ticks += 1;

      if (ticks >= totalTicks) {
        clearTimer();
        setRolling(false);
        if (Platform.OS !== 'web') {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        }
      }
    }, 55);
  }, [clearTimer, pendingCells]);

  useEffect(() => {
    if (visible) {
      runDraw();
    } else {
      clearTimer();
    }
    return clearTimer;
  }, [visible, runDraw, clearTimer]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.topRow}>
            <Text style={styles.title}>Sorteio do dia</Text>
            <Pressable style={styles.closeBtn} onPress={onClose} hitSlop={8}>
              <X size={18} color={COLORS.textSecondary} />
            </Pressable>
          </View>

          {pendingCells.length === 0 ? (
            <View style={styles.emptyWrap}>
              <Text style={styles.emptyText}>Todas as bolinhas já foram concluídas.</Text>
              <Pressable
                style={[styles.primaryBtn, { backgroundColor: accentColor }]}
                onPress={onClose}
              >
                <Text style={styles.primaryText}>Fechar</Text>
              </Pressable>
            </View>
          ) : (
            <>
              <Text style={styles.subtitle}>
                {rolling ? 'Escolhendo uma bolinha...' : 'Que tal guardar esse valor hoje?'}
              </Text>

              <View
                style={[
                  styles.bigBubble,
                  {
                    borderColor: accentColor,
                    backgroundColor: `${accentColor}1A`,
                  },
                ]}
              >
                <Text style={[styles.currency, { color: accentColor }]}>R$</Text>
                <Text style={[styles.bigValue, { color: COLORS.textPrimary }]}>
                  {currentCell ? formatShortValue(currentCell.value) : '--'}
                </Text>
              </View>

              <Text style={styles.helperText}>
                {currentCell && !rolling
                  ? `Valor exato: ${formatBRL(currentCell.value)}`
                  : ' '}
              </Text>

              <View style={styles.actions}>
                <Pressable
                  style={styles.secondaryBtn}
                  onPress={runDraw}
                  disabled={rolling}
                >
                  <Shuffle size={16} color={COLORS.textPrimary} />
                  <Text style={styles.secondaryText}>Outro</Text>
                </Pressable>

                <Pressable
                  style={[
                    styles.primaryBtn,
                    { backgroundColor: accentColor },
                    rolling && styles.disabled,
                  ]}
                  disabled={rolling || !currentCell}
                  onPress={() => {
                    if (currentCell) onConfirm(currentCell.id);
                  }}
                >
                  <Check size={16} color="#09090B" />
                  <Text style={styles.primaryText}>Guardar este</Text>
                </Pressable>
              </View>
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 22,
    alignItems: 'center',
  },
  topRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '800',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginBottom: 22,
    alignSelf: 'flex-start',
  },
  bigBubble: {
    width: 132,
    height: 132,
    borderRadius: RADIUS.full,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  currency: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: -4,
  },
  bigValue: {
    fontSize: 40,
    fontWeight: '800',
  },
  helperText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 14,
    marginBottom: 22,
  },
  actions: {
    width: '100%',
    flexDirection: 'row',
    gap: 10,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingVertical: 14,
  },
  secondaryText: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  primaryBtn: {
    flex: 1.4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: RADIUS.md,
    paddingVertical: 14,
  },
  primaryText: {
    color: '#09090B',
    fontSize: 14,
    fontWeight: '800',
  },
  disabled: {
    opacity: 0.5,
  },
  emptyWrap: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: 16,
    gap: 16,
  },
  emptyText: {
    color: COLORS.textSecondary,
    fontSize: 14,
    textAlign: 'center',
  },
});
