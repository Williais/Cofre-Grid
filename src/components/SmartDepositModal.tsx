import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Check, X, Zap } from 'lucide-react-native';
import { COLORS, RADIUS } from '../theme/tokens';
import { DepositCell } from '../types/goal';
import { findBestBubbleCombination } from '../utils/matcher';
import { formatBRL, formatShortValue } from '../utils/format';

interface SmartDepositModalProps {
  visible: boolean;
  pendingCells: DepositCell[];
  accentColor: string;
  onClose: () => void;
  onConfirm: (cellIds: string[]) => void;
}

const QUICK_AMOUNTS = [20, 50, 100, 200];

export function SmartDepositModal({
  visible,
  pendingCells,
  accentColor,
  onClose,
  onConfirm,
}: SmartDepositModalProps) {
  const [inputValue, setInputValue] = useState('');

  useEffect(() => {
    if (visible) {
      setInputValue('');
    }
  }, [visible]);

  const numericBudget = Number(inputValue.replace(',', '.')) || 0;

  const matchedCells = useMemo(() => {
    if (numericBudget <= 0) return [];
    return findBestBubbleCombination(pendingCells, numericBudget);
  }, [pendingCells, numericBudget]);

  const matchedTotal = matchedCells.reduce((acc, c) => acc + c.value, 0);
  const leftover = Math.max(0, numericBudget - matchedTotal);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.topRow}>
            <View style={styles.titleRow}>
              <Zap size={18} color={accentColor} />
              <Text style={styles.title}>Aporte Rápido</Text>
            </View>
            <Pressable style={styles.closeBtn} onPress={onClose} hitSlop={8}>
              <X size={18} color={COLORS.textSecondary} />
            </Pressable>
          </View>

          <Text style={styles.subtitle}>
            Digite quanto você tem hoje e o app combina as melhores bolinhas automaticamente.
          </Text>

          <TextInput
            style={styles.input}
            value={inputValue}
            onChangeText={setInputValue}
            keyboardType="numeric"
            placeholder="Ex: 53"
            placeholderTextColor={COLORS.textSecondary}
          />

          <View style={styles.quickRow}>
            {QUICK_AMOUNTS.map((val) => (
              <Pressable
                key={val}
                style={styles.quickChip}
                onPress={() => setInputValue(String(val))}
              >
                <Text style={styles.quickText}>R$ {val}</Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.resultBox}>
            {numericBudget <= 0 ? (
              <Text style={styles.resultPlaceholder}>
                Informe um valor acima para ver a combinação.
              </Text>
            ) : matchedCells.length === 0 ? (
              <Text style={styles.resultPlaceholder}>
                Nenhuma bolinha pendente cabe nesse valor.
              </Text>
            ) : (
              <>
                <View style={styles.resultHeader}>
                  <Text style={styles.resultLabel}>
                    {matchedCells.length} {matchedCells.length === 1 ? 'bolinha' : 'bolinhas'}
                  </Text>
                  <Text style={[styles.resultSum, { color: accentColor }]}>
                    {formatBRL(matchedTotal)}
                  </Text>
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.bubblesRow}
                >
                  {matchedCells.map((cell) => (
                    <View
                      key={cell.id}
                      style={[
                        styles.miniBubble,
                        { borderColor: `${accentColor}66`, backgroundColor: `${accentColor}1A` },
                      ]}
                    >
                      <Text style={[styles.miniBubbleText, { color: accentColor }]}>
                        R$ {formatShortValue(cell.value)}
                      </Text>
                    </View>
                  ))}
                </ScrollView>

                {leftover > 0 ? (
                  <Text style={styles.leftoverText}>
                    Troco não alocado: {formatBRL(leftover)}
                  </Text>
                ) : null}
              </>
            )}
          </View>

          <Pressable
            style={[
              styles.confirmBtn,
              { backgroundColor: accentColor },
              matchedCells.length === 0 && styles.disabled,
            ]}
            disabled={matchedCells.length === 0}
            onPress={() => onConfirm(matchedCells.map((c) => c.id))}
          >
            <Check size={16} color="#09090B" />
            <Text style={styles.confirmText}>
              {matchedCells.length > 0
                ? `Marcar ${formatBRL(matchedTotal)}`
                : 'Marcar combinação'}
            </Text>
          </Pressable>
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
    maxWidth: 380,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 22,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
    lineHeight: 19,
    marginBottom: 16,
  },
  input: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: COLORS.textPrimary,
    fontSize: 20,
    fontWeight: '800',
  },
  quickRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
    marginBottom: 16,
  },
  quickChip: {
    flex: 1,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.full,
    paddingVertical: 7,
    alignItems: 'center',
  },
  quickText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  resultBox: {
    backgroundColor: COLORS.bg,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    minHeight: 84,
    justifyContent: 'center',
    marginBottom: 18,
  },
  resultPlaceholder: {
    color: COLORS.textSecondary,
    fontSize: 12,
    textAlign: 'center',
  },
  resultHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  resultLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  resultSum: {
    fontSize: 16,
    fontWeight: '800',
  },
  bubblesRow: {
    gap: 8,
  },
  miniBubble: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.full,
    borderWidth: 1,
  },
  miniBubbleText: {
    fontSize: 13,
    fontWeight: '800',
  },
  leftoverText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 10,
  },
  confirmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: RADIUS.md,
    paddingVertical: 15,
  },
  confirmText: {
    color: '#09090B',
    fontSize: 15,
    fontWeight: '800',
  },
  disabled: {
    opacity: 0.4,
  },
});
