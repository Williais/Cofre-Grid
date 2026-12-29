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
import { ArrowDownLeft, Car, Check, Trash2, X } from 'lucide-react-native';
import { COLORS, RADIUS } from '../theme/tokens';
import { CreateIncomeInput, Income } from '../types/income';
import { UserProfile } from '../types/profile';
import { formatMonthLabel } from '../utils/date';
import { formatBRL } from '../utils/format';

type IncomeMode = 'common' | 'weekly';

const WEEK_OPTIONS = [1, 2, 3, 4, 5];
const APP_OPTIONS = ['Uber', '99', 'App'];

interface CreateIncomeModalProps {
  visible: boolean;
  monthKey: string;
  profiles: UserProfile[];
  onClose: () => void;
  onSubmit: (input: CreateIncomeInput) => Promise<void>;
}

function getDefaultWeekOfMonth(): number {
  return Math.min(5, Math.max(1, Math.ceil(new Date().getDate() / 7)));
}

export function CreateIncomeModal({
  visible,
  monthKey,
  profiles,
  onClose,
  onSubmit,
}: CreateIncomeModalProps) {
  const [mode, setMode] = useState<IncomeMode>('common');
  const [title, setTitle] = useState('');
  const [amountText, setAmountText] = useState('');
  const [costsText, setCostsText] = useState('');
  const [selectedApp, setSelectedApp] = useState('Uber');
  const [selectedWeek, setSelectedWeek] = useState(getDefaultWeekOfMonth);
  const [dayText, setDayText] = useState(String(new Date().getDate()));
  const [ownerLabel, setOwnerLabel] = useState('Casa');
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setMode('common');
      setTitle('');
      setAmountText('');
      setCostsText('');
      setSelectedApp('Uber');
      setSelectedWeek(getDefaultWeekOfMonth());
      setDayText(String(new Date().getDate()));
      setOwnerLabel('Casa');
      setErrorMsg('');
      setSaving(false);
    }
  }, [visible]);

  const ownerOptions = ['Casa', ...profiles.map((p) => p.displayName)];

  const parsedGross = Number(amountText.replace(',', '.')) || 0;
  const parsedCosts = Number(costsText.replace(',', '.')) || 0;
  const netWeeklyAmount = parsedGross - parsedCosts;

  function handleSelectMode(nextMode: IncomeMode) {
    setMode(nextMode);
    setErrorMsg('');
    if (nextMode === 'weekly' && !title.trim()) {
      setTitle(`${selectedApp} • Sem ${selectedWeek}`);
    }
  }

  function handleSelectApp(appName: string) {
    const prevAuto = `${selectedApp} • Sem ${selectedWeek}`;
    setSelectedApp(appName);
    if (!title.trim() || title.trim() === prevAuto) {
      setTitle(`${appName} • Sem ${selectedWeek}`);
    }
  }

  function handleSelectWeek(week: number) {
    const prevAuto = `${selectedApp} • Sem ${selectedWeek}`;
    setSelectedWeek(week);
    if (!title.trim() || title.trim() === prevAuto) {
      setTitle(`${selectedApp} • Sem ${week}`);
    }
  }

  async function handleSave() {
    setErrorMsg('');

    const finalTitle =
      title.trim() || (mode === 'weekly' ? `${selectedApp} • Sem ${selectedWeek}` : '');

    if (!finalTitle) {
      setErrorMsg('Informe a descrição da entrada.');
      return;
    }

    const gross = Number(amountText.replace(',', '.'));
    if (!gross || gross <= 0) {
      setErrorMsg(
        mode === 'weekly'
          ? 'Informe o valor bruto da semana maior que zero.'
          : 'Informe um valor válido maior que zero.'
      );
      return;
    }

    let finalAmount = gross;

    if (mode === 'weekly') {
      const costs = costsText.trim() ? Number(costsText.replace(',', '.')) : 0;
      if (Number.isNaN(costs) || costs < 0) {
        setErrorMsg('Informe um valor de custos válido.');
        return;
      }
      finalAmount = gross - costs;
      if (finalAmount <= 0) {
        setErrorMsg('O valor líquido (bruto menos custos) precisa ser maior que zero.');
        return;
      }
    }

    const day = Number(dayText);
    if (!Number.isInteger(day) || day < 1 || day > 31) {
      setErrorMsg('Informe um dia entre 1 e 31.');
      return;
    }

    try {
      setSaving(true);
      await onSubmit({
        title: finalTitle,
        amount: finalAmount,
        monthKey,
        day,
        ownerLabel,
      });
      onClose();
    } catch {
      setErrorMsg('Não foi possível salvar a entrada.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.card}>
          <View style={styles.topRow}>
            <View style={styles.titleRow}>
              {mode === 'weekly' ? (
                <Car size={18} color={COLORS.accent} />
              ) : (
                <ArrowDownLeft size={18} color={COLORS.accent} />
              )}
              <Text style={styles.title}>Nova entrada</Text>
            </View>
            <Pressable style={styles.closeBtn} onPress={onClose} hitSlop={8}>
              <X size={18} color={COLORS.textSecondary} />
            </Pressable>
          </View>

          <Text style={styles.sub}>Referente a {formatMonthLabel(monthKey)}</Text>

          <View style={styles.modeSwitch}>
            <Pressable
              style={[styles.modeBtn, mode === 'common' && styles.modeBtnActive]}
              onPress={() => handleSelectMode('common')}
            >
              <Text
                style={[styles.modeText, mode === 'common' && styles.modeTextActive]}
              >
                Comum
              </Text>
            </Pressable>
            <Pressable
              style={[styles.modeBtn, mode === 'weekly' && styles.modeBtnActive]}
              onPress={() => handleSelectMode('weekly')}
            >
              <Text
                style={[styles.modeText, mode === 'weekly' && styles.modeTextActive]}
              >
                Semanal (App)
              </Text>
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollBody}
          >
            {mode === 'weekly' ? (
              <>
                <Text style={styles.label}>Plataforma</Text>
                <View style={styles.chipWrap}>
                  {APP_OPTIONS.map((appName) => {
                    const active = selectedApp === appName;
                    return (
                      <Pressable
                        key={appName}
                        style={[styles.chip, active && styles.chipActive]}
                        onPress={() => handleSelectApp(appName)}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {appName}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <Text style={styles.label}>Semana do mês</Text>
                <View style={styles.chipWrap}>
                  {WEEK_OPTIONS.map((week) => {
                    const active = selectedWeek === week;
                    return (
                      <Pressable
                        key={week}
                        style={[styles.chip, active && styles.chipActive]}
                        onPress={() => handleSelectWeek(week)}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          Sem {week}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            ) : null}

            <Text style={styles.label}>Descrição</Text>
            <TextInput
              style={styles.input}
              value={title}
              onChangeText={setTitle}
              placeholder={
                mode === 'weekly'
                  ? `${selectedApp} • Sem ${selectedWeek}`
                  : 'Ex: Salário, Freela, Reembolso...'
              }
              placeholderTextColor={COLORS.textSecondary}
            />

            <View style={styles.rowInputs}>
              <View style={styles.flexBig}>
                <Text style={styles.label}>
                  {mode === 'weekly' ? 'Bruto da semana (R$)' : 'Valor (R$)'}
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
              <View style={styles.flexSmall}>
                <Text style={styles.label}>Dia</Text>
                <TextInput
                  style={styles.input}
                  value={dayText}
                  onChangeText={setDayText}
                  keyboardType="numeric"
                  maxLength={2}
                />
              </View>
            </View>

            {mode === 'weekly' ? (
              <>
                <Text style={styles.label}>
                  Custos da semana — combustível/manutenção (opcional)
                </Text>
                <TextInput
                  style={styles.input}
                  value={costsText}
                  onChangeText={setCostsText}
                  keyboardType="decimal-pad"
                  placeholder="0,00"
                  placeholderTextColor={COLORS.textSecondary}
                />

                {parsedGross > 0 ? (
                  <View style={styles.netPreviewBox}>
                    <Text style={styles.netPreviewLabel}>Líquido a lançar</Text>
                    <Text
                      style={[
                        styles.netPreviewValue,
                        {
                          color:
                            netWeeklyAmount > 0 ? COLORS.accent : COLORS.danger,
                        },
                      ]}
                    >
                      {netWeeklyAmount >= 0 ? '' : '-'}
                      {formatBRL(Math.abs(netWeeklyAmount))}
                    </Text>
                  </View>
                ) : null}
              </>
            ) : null}

            <Text style={styles.label}>Origem</Text>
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
                  <Check size={16} color="#09090B" />
                  <Text style={styles.submitText}>
                    {mode === 'weekly' ? 'Salvar líquido da semana' : 'Salvar entrada'}
                  </Text>
                </>
              )}
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

interface DeleteIncomeModalProps {
  income: Income | null;
  onClose: () => void;
  onConfirm: (incomeId: string) => Promise<void>;
}

export function DeleteIncomeModal({
  income,
  onClose,
  onConfirm,
}: DeleteIncomeModalProps) {
  const [loading, setLoading] = useState(false);

  if (!income) return null;

  async function handleConfirm() {
    if (!income) return;
    try {
      setLoading(true);
      await onConfirm(income.id);
      onClose();
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal visible={!!income} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.dangerCircle}>
            <Trash2 size={22} color={COLORS.danger} />
          </View>
          <Text style={styles.deleteTitle}>Excluir entrada?</Text>
          <Text style={styles.deleteDesc}>
            Remover &quot;{income.title}&quot; ({formatBRL(income.amount)}) do balanço?
          </Text>

          <View style={styles.deleteActions}>
            <Pressable style={styles.cancelBtn} onPress={onClose} disabled={loading}>
              <Text style={styles.cancelText}>Cancelar</Text>
            </Pressable>
            <Pressable
              style={[styles.deleteBtn, loading && styles.disabled]}
              onPress={handleConfirm}
              disabled={loading}
            >
              <Text style={styles.deleteText}>Excluir</Text>
            </Pressable>
          </View>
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
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 390,
    maxHeight: '88%',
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
  sub: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 4,
    marginBottom: 12,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeSwitch: {
    flexDirection: 'row',
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 4,
    marginBottom: 4,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
  },
  modeBtnActive: {
    backgroundColor: COLORS.surfaceElevated,
  },
  modeText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  modeTextActive: {
    color: COLORS.accent,
  },
  scrollBody: {
    paddingBottom: 6,
  },
  label: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 12,
    marginBottom: 6,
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
  netPreviewBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: 'rgba(163, 230, 53, 0.28)',
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginTop: 10,
  },
  netPreviewLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  netPreviewValue: {
    fontSize: 15,
    fontWeight: '800',
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.full,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chipActive: {
    borderColor: COLORS.accent,
    backgroundColor: `${COLORS.accent}20`,
  },
  chipText: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  chipTextActive: {
    color: COLORS.accent,
  },
  errorText: {
    color: COLORS.danger,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 10,
  },
  submitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.md,
    paddingVertical: 14,
    marginTop: 18,
  },
  submitText: {
    color: '#09090B',
    fontSize: 15,
    fontWeight: '800',
  },
  dangerCircle: {
    width: 50,
    height: 50,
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
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 20,
    lineHeight: 19,
  },
  deleteActions: {
    flexDirection: 'row',
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingVertical: 13,
    alignItems: 'center',
  },
  cancelText: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  deleteBtn: {
    flex: 1,
    backgroundColor: COLORS.danger,
    borderRadius: RADIUS.md,
    paddingVertical: 13,
    alignItems: 'center',
  },
  deleteText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  disabled: {
    opacity: 0.55,
  },
});
