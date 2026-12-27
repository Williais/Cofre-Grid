import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { ACCENT_PRESETS, COLORS, RADIUS } from '../src/theme/tokens';
import { Goal, GoalIconName, GoalMode } from '../src/types/goal';
import { generateCells } from '../src/utils/generator';
import { addGoal } from '../src/storage/goalsStorage';
import { GOAL_ICONS, GoalIcon } from '../src/components/GoalIcon';

const TEMPLATES = [
  {
    label: 'Desafio 10K',
    title: 'Desafio 10K',
    target: '10000',
    mode: 'variable' as GoalMode,
    min: '1',
    max: '100',
    fixed: '50',
    icon: 'piggy' as GoalIconName,
    color: '#A3E635',
  },
  {
    label: 'Reserva 3K',
    title: 'Reserva de Emergência',
    target: '3000',
    mode: 'variable' as GoalMode,
    min: '5',
    max: '60',
    fixed: '50',
    icon: 'shield' as GoalIconName,
    color: '#22D3EE',
  },
  {
    label: 'Fixo 5K',
    title: 'Meta R$ 50 Fixo',
    target: '5000',
    mode: 'fixed' as GoalMode,
    min: '1',
    max: '100',
    fixed: '50',
    icon: 'rocket' as GoalIconName,
    color: '#A855F7',
  },
];

export default function CreateGoalScreen() {
  const [title, setTitle] = useState('Desafio 10K');
  const [target, setTarget] = useState('10000');
  const [mode, setMode] = useState<GoalMode>('variable');
  const [minVal, setMinVal] = useState('1');
  const [maxVal, setMaxVal] = useState('100');
  const [fixedVal, setFixedVal] = useState('50');
  const [icon, setIcon] = useState<GoalIconName>('piggy');
  const [color, setColor] = useState<string>(ACCENT_PRESETS[0]);

  function applyTemplate(t: (typeof TEMPLATES)[number]) {
    setTitle(t.title);
    setTarget(t.target);
    setMode(t.mode);
    setMinVal(t.min);
    setMaxVal(t.max);
    setFixedVal(t.fixed);
    setIcon(t.icon);
    setColor(t.color);
  }

  async function handleCreate() {
    const targetNum = Number(target.replace(',', '.'));
    if (!title.trim()) {
      Alert.alert('Atenção', 'Informe um nome para a meta.');
      return;
    }
    if (!targetNum || targetNum < 10) {
      Alert.alert('Atenção', 'Informe uma meta válida de pelo menos R$ 10.');
      return;
    }

    const minNum = Number(minVal) || 1;
    const maxNum = Number(maxVal) || 100;
    const fixedNum = Number(fixedVal) || 50;

    if (mode === 'variable' && minNum > maxNum) {
      Alert.alert('Atenção', 'O valor mínimo não pode ser maior que o máximo.');
      return;
    }

    const cells = generateCells(targetNum, mode, minNum, maxNum, fixedNum);

    const newGoal: Goal = {
      id: `${Date.now()}`,
      title: title.trim(),
      targetAmount: targetNum,
      mode,
      icon,
      color,
      createdAt: new Date().toISOString(),
      cells,
    };

    await addGoal(newGoal);
    router.replace({ pathname: '/goal/[id]', params: { id: newGoal.id } });
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.label}>Modelos rápidos</Text>
      <View style={styles.templateRow}>
        {TEMPLATES.map((t) => (
          <Pressable
            key={t.label}
            style={styles.templateChip}
            onPress={() => applyTemplate(t)}
          >
            <View style={[styles.dot, { backgroundColor: t.color }]} />
            <Text style={styles.templateText}>{t.label}</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>Ícone</Text>
      <View style={styles.iconGrid}>
        {GOAL_ICONS.map((item) => {
          const active = icon === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => setIcon(item.key)}
              style={[
                styles.iconOption,
                active && { borderColor: color, backgroundColor: `${color}15` },
              ]}
            >
              <GoalIcon name={item.key} color={active ? color : COLORS.textSecondary} size={18} boxSize={34} />
              <Text style={[styles.iconLabel, active && { color: COLORS.textPrimary }]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.label}>Cor de destaque</Text>
      <View style={styles.colorRow}>
        {ACCENT_PRESETS.map((preset) => {
          const active = color === preset;
          return (
            <Pressable
              key={preset}
              onPress={() => setColor(preset)}
              style={[
                styles.colorCircle,
                { backgroundColor: preset },
                active && styles.colorActive,
              ]}
            />
          );
        })}
      </View>

      <Text style={styles.label}>Nome do objetivo</Text>
      <TextInput
        style={styles.input}
        value={title}
        onChangeText={setTitle}
        placeholder="Ex: Reserva de Emergência"
        placeholderTextColor={COLORS.textSecondary}
      />

      <Text style={styles.label}>Valor total da meta (R$)</Text>
      <TextInput
        style={styles.input}
        value={target}
        onChangeText={setTarget}
        keyboardType="numeric"
        placeholder="10000"
        placeholderTextColor={COLORS.textSecondary}
      />

      <Text style={styles.label}>Formato dos depósitos</Text>
      <View style={styles.modeRow}>
        <Pressable
          style={[
            styles.modeBtn,
            mode === 'variable' && {
              borderColor: color,
              backgroundColor: `${color}18`,
            },
          ]}
          onPress={() => setMode('variable')}
        >
          <Text style={[styles.modeText, mode === 'variable' && { color }]}>
            Grade Diversificada
          </Text>
          <Text style={styles.modeSub}>Valores variados até bater a meta</Text>
        </Pressable>

        <Pressable
          style={[
            styles.modeBtn,
            mode === 'fixed' && {
              borderColor: color,
              backgroundColor: `${color}18`,
            },
          ]}
          onPress={() => setMode('fixed')}
        >
          <Text style={[styles.modeText, mode === 'fixed' && { color }]}>
            Valor Fixo
          </Text>
          <Text style={styles.modeSub}>Todas as bolinhas iguais</Text>
        </Pressable>
      </View>

      {mode === 'variable' ? (
        <View style={styles.rowInputs}>
          <View style={styles.half}>
            <Text style={styles.label}>Mínimo (R$)</Text>
            <TextInput
              style={styles.input}
              value={minVal}
              onChangeText={setMinVal}
              keyboardType="numeric"
            />
          </View>
          <View style={styles.half}>
            <Text style={styles.label}>Máximo (R$)</Text>
            <TextInput
              style={styles.input}
              value={maxVal}
              onChangeText={setMaxVal}
              keyboardType="numeric"
            />
          </View>
        </View>
      ) : (
        <View>
          <Text style={styles.label}>Valor de cada depósito (R$)</Text>
          <TextInput
            style={styles.input}
            value={fixedVal}
            onChangeText={setFixedVal}
            keyboardType="numeric"
          />
        </View>
      )}

      <Pressable
        style={[styles.submitBtn, { backgroundColor: color }]}
        onPress={handleCreate}
      >
        <Text style={styles.submitText}>Gerar Bolinhas</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  content: {
    padding: 20,
    paddingBottom: 48,
  },
  label: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 14,
  },
  templateRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  templateChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  templateText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  iconGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  iconOption: {
    width: '23%',
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 6,
  },
  iconLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  colorRow: {
    flexDirection: 'row',
    gap: 12,
  },
  colorCircle: {
    width: 34,
    height: 34,
    borderRadius: RADIUS.full,
  },
  colorActive: {
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  input: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: COLORS.textPrimary,
    fontSize: 16,
  },
  modeRow: {
    flexDirection: 'row',
    gap: 10,
  },
  modeBtn: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 14,
  },
  modeText: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  modeSub: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 4,
  },
  rowInputs: {
    flexDirection: 'row',
    gap: 12,
  },
  half: {
    flex: 1,
  },
  submitBtn: {
    borderRadius: RADIUS.md,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 28,
  },
  submitText: {
    color: '#09090B',
    fontSize: 16,
    fontWeight: '800',
  },
});
