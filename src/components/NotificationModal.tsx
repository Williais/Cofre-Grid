import React, { useEffect, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Bell, Check, Send, X } from 'lucide-react-native';
import { COLORS, RADIUS } from '../theme/tokens';
import {
  getNotificationPrefs,
  NotificationPrefs,
  scheduleDailyBatch,
  sendTestNotification,
} from '../utils/notifications';

interface NotificationModalProps {
  visible: boolean;
  onClose: () => void;
}

const TIME_PRESETS = [
  { label: '09:00', hour: 9, minute: 0 },
  { label: '12:30', hour: 12, minute: 30 },
  { label: '18:00', hour: 18, minute: 0 },
  { label: '20:00', hour: 20, minute: 0 },
  { label: '21:30', hour: 21, minute: 30 },
];

export function NotificationModal({ visible, onClose }: NotificationModalProps) {
  const [prefs, setPrefs] = useState<NotificationPrefs>({
    enabled: true,
    hour: 20,
    minute: 0,
  });
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (visible) {
      setFeedback('');
      getNotificationPrefs().then(setPrefs);
    }
  }, [visible]);

  async function handleSave() {
    const ok = await scheduleDailyBatch(prefs);
    if (Platform.OS === 'web') {
      setFeedback('Salvo! Notificações funcionam no APK Android.');
      return;
    }
    if (!ok && prefs.enabled) {
      setFeedback('Permissão de notificação negada no Android.');
      return;
    }
    onClose();
  }

  async function handleTest() {
    if (Platform.OS === 'web') {
      setFeedback('Teste disponível apenas no celular Android.');
      return;
    }
    const ok = await sendTestNotification();
    setFeedback(
      ok
        ? 'Notificação agendada para daqui a 3 segundos.'
        : 'Ative as permissões de notificação do app.'
    );
  }

  const formattedTime = `${String(prefs.hour).padStart(2, '0')}:${String(
    prefs.minute
  ).padStart(2, '0')}`;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.topRow}>
            <View style={styles.titleRow}>
              <Bell size={18} color={COLORS.accent} />
              <Text style={styles.title}>Lembrete Diário</Text>
            </View>
            <Pressable style={styles.closeBtn} onPress={onClose} hitSlop={8}>
              <X size={18} color={COLORS.textSecondary} />
            </Pressable>
          </View>

          <View style={styles.switchRow}>
            <View style={styles.switchTextWrap}>
              <Text style={styles.switchLabel}>Notificações ativas</Text>
              <Text style={styles.switchSub}>
                Frases variadas todo dia às {formattedTime}
              </Text>
            </View>
            <Switch
              value={prefs.enabled}
              onValueChange={(enabled) => setPrefs((p) => ({ ...p, enabled }))}
              trackColor={{ false: COLORS.surfaceElevated, true: `${COLORS.accent}66` }}
              thumbColor={prefs.enabled ? COLORS.accent : COLORS.textSecondary}
            />
          </View>

          {prefs.enabled ? (
            <>
              <Text style={styles.sectionLabel}>Horário do lembrete</Text>
              <View style={styles.presetRow}>
                {TIME_PRESETS.map((preset) => {
                  const active =
                    prefs.hour === preset.hour && prefs.minute === preset.minute;
                  return (
                    <Pressable
                      key={preset.label}
                      style={[
                        styles.presetChip,
                        active && styles.presetChipActive,
                      ]}
                      onPress={() =>
                        setPrefs((p) => ({
                          ...p,
                          hour: preset.hour,
                          minute: preset.minute,
                        }))
                      }
                    >
                      <Text
                        style={[
                          styles.presetText,
                          active && styles.presetTextActive,
                        ]}
                      >
                        {preset.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Pressable style={styles.testBtn} onPress={handleTest}>
                <Send size={14} color={COLORS.textPrimary} />
                <Text style={styles.testText}>Testar notificação (3s)</Text>
              </Pressable>
            </>
          ) : null}

          {feedback ? <Text style={styles.feedback}>{feedback}</Text> : null}

          <Pressable style={styles.saveBtn} onPress={handleSave}>
            <Check size={16} color="#09090B" />
            <Text style={styles.saveText}>Salvar preferências</Text>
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
    marginBottom: 18,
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
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 14,
    marginBottom: 16,
  },
  switchTextWrap: {
    flex: 1,
    paddingRight: 12,
  },
  switchLabel: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  switchSub: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  sectionLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  presetChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  presetChipActive: {
    backgroundColor: `${COLORS.accent}22`,
    borderColor: COLORS.accent,
  },
  presetText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  presetTextActive: {
    color: COLORS.accent,
  },
  testBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.surfaceElevated,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingVertical: 12,
    marginBottom: 14,
  },
  testText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  feedback: {
    color: COLORS.accent,
    fontSize: 12,
    textAlign: 'center',
    marginBottom: 12,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.accent,
    borderRadius: RADIUS.md,
    paddingVertical: 14,
    marginTop: 4,
  },
  saveText: {
    color: '#09090B',
    fontSize: 15,
    fontWeight: '800',
  },
});
