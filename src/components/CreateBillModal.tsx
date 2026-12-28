import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Bell, BellOff, Check, X } from 'lucide-react-native';
import { COLORS, RADIUS } from '../theme/tokens';
import {
  BILL_CATEGORIES,
  BillCategoryId,
  BillKind,
  CreateBillInput,
} from '../types/bill';
import { UserProfile } from '../types/profile';
import { formatMonthLabel } from '../utils/date';

interface CreateBillModalProps {
  visible: boolean;
  monthKey: string;
  profiles: UserProfile[];
  onClose: () => void;
  onSubmit: (input: CreateBillInput) => Promise<void>;
}

const KINDS: { key: BillKind; label: string; desc: string }[] = [
  { key: 'fixed', label: 'Fixa', desc: 'Todo mês igual' },
  { key: 'variable', label: 'Variável', desc: 'Água / Energia' },
  { key: 'installment', label: 'Parcelada', desc: 'Ex: 1/10' },
  { key: 'one_time', label: 'Avulsa', desc: 'Apenas 1x' },
];

export function CreateBillModal({
  visible,
  monthKey,
  profiles,
  onClose,
  onSubmit,
}: CreateBillModalProps) {
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<BillKind>('fixed');
  const [category, setCategory] = useState<BillCategoryId>('contas');
  const [ownerLabel, setOwnerLabel] = useState('Casa');
  const [amountText, setAmountText] = useState('');
  const [dueDayText, setDueDayText] = useState('10');
  const [installmentsText, setInstallmentsText] = useState('3');
  const [notifyBeforeDue, setNotifyBeforeDue] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setTitle('');
      setKind('fixed');
      setCategory('contas');
      setOwnerLabel('Casa');
      setAmountText('');
      setDueDayText('10');
      setInstallmentsText('3');
      setNotifyBeforeDue(true);
      setErrorMsg('');
      setSaving(false);
    }
  }, [visible]);

  const ownerOptions = ['Casa', ...profiles.map((p) => p.displayName)];

  async function handleSave() {
    setErrorMsg('');

    if (!title.trim()) {
      setErrorMsg('Informe o nome da conta ou dívida.');
      return;
    }

    const dueDay = Number(dueDayText);
    if (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 31) {
      setErrorMsg('Informe um dia de vencimento entre 1 e 31.');
      return;
    }

    let parsedAmount: number | null = null;
    if (kind !== 'variable') {
      const num = Number(amountText.replace(',', '.'));
      if (!num || num <= 0) {
        setErrorMsg('Informe um valor válido maior que zero.');
        return;
      }
      parsedAmount = num;
    }

    let totalInst: number | null = null;
    if (kind === 'installment') {
      const inst = Number(installmentsText);
      if (!Number.isInteger(inst) || inst < 2 || inst > 60) {
        setErrorMsg('Informe entre 2 e 60 parcelas.');
        return;
      }
      totalInst = inst;
    }

    try {
      setSaving(true);
      await onSubmit({
        title: title.trim(),
        kind,
        category,
        ownerLabel,
        defaultAmount: parsedAmount,
        dueDay,
        totalInstallments: totalInst,
        startMonth: monthKey,
        notifyBeforeDue,
      });
      onClose();
    } catch {
      setErrorMsg('Não foi possível salvar. Verifique sua conexão.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Nova conta ou dívida</Text>
              <Text style={styles.sub}>Início em {formatMonthLabel(monthKey)}</Text>
            </View>
            <Pressable style={styles.closeBtn} onPress={onClose} hitSlop={8}>
              <X size={18} color={COLORS.textSecondary} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
            <Text style={styles.label}>Descrição</Text>
            <TextInput
              style={styles.input}
              value={title}
              onChangeText={setTitle}
              placeholder="Ex: Energia, Internet, Ingresso show..."
              placeholderTextColor={COLORS.textSecondary}
            />

            <Text style={styles.label}>Tipo de lançamento</Text>
            <View style={styles.kindGrid}>
              {KINDS.map((item) => {
                const active = kind === item.key;
                return (
                  <Pressable
                    key={item.key}
                    style={[styles.kindBtn, active && styles.kindBtnActive]}
                    onPress={() => setKind(item.key)}
                  >
                    <Text style={[styles.kindLabel, active && styles.kindLabelActive]}>
                      {item.label}
                    </Text>
                    <Text style={styles.kindDesc}>{item.desc}</Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.rowInputs}>
              {kind !== 'variable' ? (
                <View style={styles.flexBig}>
                  <Text style={styles.label}>
                    {kind === 'installment' ? 'Valor da parcela (R$)' : 'Valor (R$)'}
                  </Text>
                  <TextInput
                    style={styles.input}
                    value={amountText}
                    onChangeText={setAmountText}
                    keyboardType="decimal-pad"
                    placeholder="0,00"
                    placeholderTextColor={COLORS.textSecondary}
                  />
                </View>
              ) : (
                <View style={styles.flexBig}>
                  <Text style={styles.label}>Valor</Text>
                  <View style={styles.variableHintBox}>
                    <Text style={styles.variableHintText}>
                      Você informa o valor real ao pagar
                    </Text>
                  </View>
                </View>
              )}

              <View style={styles.flexSmall}>
                <Text style={styles.label}>Dia venc.</Text>
                <TextInput
                  style={styles.input}
                  value={dueDayText}
                  onChangeText={setDueDayText}
                  keyboardType="numeric"
                  maxLength={2}
                  placeholder="10"
                  placeholderTextColor={COLORS.textSecondary}
                />
              </View>
            </View>

            {kind === 'installment' ? (
              <View>
                <Text style={styles.label}>Quantidade de parcelas</Text>
                <TextInput
                  style={styles.input}
                  value={installmentsText}
                  onChangeText={setInstallmentsText}
                  keyboardType="numeric"
                  maxLength={2}
                  placeholder="Ex: 10"
                  placeholderTextColor={COLORS.textSecondary}
                />
              </View>
            ) : null}

            <Text style={styles.label}>Responsável</Text>
            <View style={styles.chipWrap}>
              {ownerOptions.map((opt) => {
                const active = ownerLabel === opt;
                return (
                  <Pressable
                    key={opt}
                    style={[styles.chip, active && styles.chipActive]}
                    onPress={() => setOwnerLabel(opt)}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {opt}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.label}>Categoria</Text>
            <View style={styles.chipWrap}>
              {BILL_CATEGORIES.map((cat) => {
                const active = category === cat.id;
                return (
                  <Pressable
                    key={cat.id}
                    style={[
                      styles.chip,
                      active && {
                        borderColor: cat.color,
                        backgroundColor: `${cat.color}20`,
                      },
                    ]}
                    onPress={() => setCategory(cat.id)}
                  >
                    <View style={[styles.catDot, { backgroundColor: cat.color }]} />
                    <Text
                      style={[
                        styles.chipText,
                        active && { color: COLORS.textPrimary },
                      ]}
                    >
                      {cat.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.label}>Notificar 5 dias antes do vencimento?</Text>
            <View style={styles.radioRow}>
              <Pressable
                style={[styles.radioCard, notifyBeforeDue && styles.radioCardActive]}
                onPress={() => setNotifyBeforeDue(true)}
              >
                <View
                  style={[
                    styles.radioOuter,
                    notifyBeforeDue && styles.radioOuterActive,
                  ]}
                >
                  {notifyBeforeDue ? <View style={styles.radioInner} /> : null}
                </View>
                <Bell
                  size={15}
                  color={notifyBeforeDue ? COLORS.accent : COLORS.textSecondary}
                />
                <Text
                  style={[
                    styles.radioLabel,
                    notifyBeforeDue && styles.radioLabelActive,
                  ]}
                >
                  Sim, avisar
                </Text>
              </Pressable>

              <Pressable
                style={[styles.radioCard, !notifyBeforeDue && styles.radioCardActive]}
                onPress={() => setNotifyBeforeDue(false)}
              >
                <View
                  style={[
                    styles.radioOuter,
                    !notifyBeforeDue && styles.radioOuterActive,
                  ]}
                >
                  {!notifyBeforeDue ? <View style={styles.radioInner} /> : null}
                </View>
                <BellOff
                  size={15}
                  color={!notifyBeforeDue ? COLORS.accent : COLORS.textSecondary}
                />
                <Text
                  style={[
                    styles.radioLabel,
                    !notifyBeforeDue && styles.radioLabelActive,
                  ]}
                >
                  Não avisar
                </Text>
              </Pressable>
            </View>

            {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

            <Pressable
              style={[styles.submitBtn, saving && styles.disabled]}
              onPress={handleSave}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color="#09090B" />
              ) : (
                <>
                  <Check size={17} color="#09090B" />
                  <Text style={styles.submitText}>Cadastrar conta</Text>
                </>
              )}
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '90%',
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingTop: 20,
    paddingHorizontal: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '800',
  },
  sub: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    paddingBottom: 34,
  },
  label: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 14,
    marginBottom: 7,
  },
  input: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: COLORS.textPrimary,
    fontSize: 15,
  },
  kindGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  kindBtn: {
    width: '48.5%',
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 12,
  },
  kindBtnActive: {
    backgroundColor: COLORS.accentDark,
    borderColor: COLORS.accent,
  },
  kindLabel: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  kindLabelActive: {
    color: COLORS.accent,
  },
  kindDesc: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  rowInputs: {
    flexDirection: 'row',
    gap: 10,
  },
  flexBig: {
    flex: 2,
  },
  flexSmall: {
    flex: 1,
  },
  variableHintBox: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 13,
    justifyContent: 'center',
  },
  variableHintText: {
    color: '#FBBF24',
    fontSize: 12,
    fontWeight: '600',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.full,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipActive: {
    borderColor: COLORS.accent,
    backgroundColor: `${COLORS.accent}20`,
  },
  catDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  chipText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  chipTextActive: {
    color: COLORS.accent,
  },
  radioRow: {
    flexDirection: 'row',
    gap: 10,
  },
  radioCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 13,
  },
  radioCardActive: {
    borderColor: COLORS.accent,
    backgroundColor: `${COLORS.accent}15`,
  },
  radioOuter: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: COLORS.textSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterActive: {
    borderColor: COLORS.accent,
  },
  radioInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.accent,
  },
  radioLabel: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  radioLabelActive: {
    color: COLORS.textPrimary,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 12,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.md,
    paddingVertical: 15,
    marginTop: 20,
  },
  submitText: {
    color: '#09090B',
    fontSize: 15,
    fontWeight: '800',
  },
  disabled: {
    opacity: 0.6,
  },
});
