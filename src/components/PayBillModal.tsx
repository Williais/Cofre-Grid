import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Check, Trash2, X } from 'lucide-react-native';
import { COLORS, RADIUS } from '../theme/tokens';
import { BillEntryWithBill } from '../types/bill';
import { formatShortDateBR } from '../utils/date';

interface PayBillModalProps {
  entry: BillEntryWithBill | null;
  onClose: () => void;
  onConfirmPay: (entryId: string, amount: number) => Promise<void>;
}

export function PayBillModal({ entry, onClose, onConfirmPay }: PayBillModalProps) {
  const [amountText, setAmountText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (entry) {
      setAmountText(entry.amount !== null ? String(entry.amount) : '');
      setErrorMsg('');
      setSaving(false);
    }
  }, [entry]);

  if (!entry) return null;

  async function handleConfirm() {
    if (!entry) return;
    const num = Number(amountText.replace(',', '.'));
    if (!num || num <= 0) {
      setErrorMsg('Informe o valor pago maior que zero.');
      return;
    }

    try {
      setSaving(true);
      await onConfirmPay(entry.id, num);
      onClose();
    } catch {
      setErrorMsg('Erro ao registrar pagamento.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal visible={!!entry} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.topRow}>
            <Text style={styles.title}>Registrar pagamento</Text>
            <Pressable style={styles.closeBtn} onPress={onClose} hitSlop={8}>
              <X size={18} color={COLORS.textSecondary} />
            </Pressable>
          </View>

          <Text style={styles.billName}>{entry.bill.title}</Text>
          <Text style={styles.billMeta}>
            {entry.bill.ownerLabel} • Vencimento {formatShortDateBR(entry.dueDate)}
          </Text>

          <Text style={styles.label}>Valor real pago (R$)</Text>
          <TextInput
            style={styles.input}
            value={amountText}
            onChangeText={setAmountText}
            keyboardType="decimal-pad"
            placeholder="Ex: 148,50"
            placeholderTextColor={COLORS.textSecondary}
            autoFocus
          />

          {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

          <Pressable
            style={[styles.confirmBtn, saving && styles.disabled]}
            onPress={handleConfirm}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color="#09090B" />
            ) : (
              <>
                <Check size={16} color="#09090B" />
                <Text style={styles.confirmText}>Confirmar pagamento</Text>
              </>
            )}
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

interface DeleteBillModalProps {
  entry: BillEntryWithBill | null;
  onClose: () => void;
  onStopRecurring: (entry: BillEntryWithBill) => Promise<void>;
  onDeleteAll: (entry: BillEntryWithBill) => Promise<void>;
}

export function DeleteBillModal({
  entry,
  onClose,
  onStopRecurring,
  onDeleteAll,
}: DeleteBillModalProps) {
  const [loading, setLoading] = useState(false);

  if (!entry) return null;

  const isRecurring = entry.bill.kind === 'fixed' || entry.bill.kind === 'variable';

  async function runAction(fn: () => Promise<void>) {
    try {
      setLoading(true);
      await fn();
      onClose();
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal visible={!!entry} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.dangerCircle}>
            <Trash2 size={22} color={COLORS.danger} />
          </View>
          <Text style={styles.deleteTitle}>Remover &quot;{entry.bill.title}&quot;?</Text>
          <Text style={styles.deleteDesc}>
            {isRecurring
              ? 'Você pode encerrar a recorrência a partir deste mês (mantendo o histórico pago) ou apagar tudo.'
              : 'Essa conta e todas as parcelas vinculadas serão removidas do banco.'}
          </Text>

          {isRecurring ? (
            <Pressable
              style={[styles.stopBtn, loading && styles.disabled]}
              disabled={loading}
              onPress={() => runAction(() => onStopRecurring(entry))}
            >
              <Text style={styles.stopText}>Encerrar a partir deste mês</Text>
            </Pressable>
          ) : null}

          <Pressable
            style={[styles.deleteBtn, loading && styles.disabled]}
            disabled={loading}
            onPress={() => runAction(() => onDeleteAll(entry))}
          >
            <Text style={styles.deleteText}>
              {isRecurring ? 'Apagar histórico completo' : 'Sim, apagar conta'}
            </Text>
          </Pressable>

          <Pressable style={styles.cancelBtn} onPress={onClose} disabled={loading}>
            <Text style={styles.cancelText}>Cancelar</Text>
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
    maxWidth: 370,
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
    marginBottom: 12,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 17,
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
  billName: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  billMeta: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 3,
    marginBottom: 16,
  },
  label: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
  },
  input: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 14,
    color: COLORS.textPrimary,
    fontSize: 20,
    fontWeight: '800',
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 8,
  },
  confirmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.md,
    paddingVertical: 14,
    marginTop: 18,
  },
  confirmText: {
    color: '#09090B',
    fontSize: 15,
    fontWeight: '800',
  },
  dangerCircle: {
    width: 52,
    height: 52,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 14,
  },
  deleteTitle: {
    color: COLORS.textPrimary,
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
  },
  deleteDesc: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 18,
  },
  stopBtn: {
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingVertical: 13,
    alignItems: 'center',
    marginBottom: 10,
  },
  stopText: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  deleteBtn: {
    backgroundColor: COLORS.danger,
    borderRadius: RADIUS.md,
    paddingVertical: 13,
    alignItems: 'center',
    marginBottom: 10,
  },
  deleteText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  cancelBtn: {
    paddingVertical: 10,
    alignItems: 'center',
  },
  cancelText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  disabled: {
    opacity: 0.55,
  },
});
