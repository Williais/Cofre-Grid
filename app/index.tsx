import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NotificationModal } from '../src/components/NotificationModal';
import { router, useFocusEffect } from 'expo-router';
import { CheckCircle2, Flame, Plus, Bell } from 'lucide-react-native';
import { COLORS, RADIUS } from '../src/theme/tokens';
import { Goal } from '../src/types/goal';
import { getGoals } from '../src/storage/goalsStorage';
import { GoalCard } from '../src/components/GoalCard';
import { MascotBadge } from '../src/components/MascotBadge';
import { DonutChart } from '../src/components/DonutChart';
import { WeeklyActivityChart } from '../src/components/WeeklyActivityChart';
import { formatBRL } from '../src/utils/format';

export default function HomeScreen() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);


  useFocusEffect(
    useCallback(() => {
      let active = true;
      getGoals().then((data) => {
        if (active) setGoals(data);
      });
      return () => {
        active = false;
      };
    }, [])
  );

  const stats = useMemo(() => {
    let saved = 0;
    let target = 0;
    let completedBubbles = 0;
    let totalBubbles = 0;
    const activeDays = new Set<string>();

    goals.forEach((g) => {
      target += g.targetAmount;
      totalBubbles += g.cells.length;
      g.cells.forEach((c) => {
        if (c.completed) {
          saved += c.value;
          completedBubbles += 1;
          if (c.completedAt) {
            activeDays.add(c.completedAt.slice(0, 10));
          }
        }
      });
    });

    const progress = target > 0 ? (saved / target) * 100 : 0;
    const mood: 'idle' | 'happy' | 'fire' =
      progress >= 50 ? 'fire' : saved > 0 ? 'happy' : 'idle';

    return {
      saved,
      target,
      remaining: Math.max(0, target - saved),
      completedBubbles,
      totalBubbles,
      activeDaysCount: activeDays.size,
      progress,
      mood,
    };
  }, [goals]);

  const statusMessage =
    stats.saved === 0
      ? 'Escolha uma bolinha e comece hoje'
      : stats.progress >= 50
      ? 'Ritmo forte! Passou da metade'
      : 'Cada depósito conta no longo prazo';

  return (
    <SafeAreaView style={styles.safe}>
      <FlatList
        data={goals}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View>
            <View style={styles.topBar}>
              <View style={styles.brandRow}>
                <MascotBadge mood={stats.mood} size={50} />
                <View>
                  <Text style={styles.brandTitle}>CofreGrid</Text>
                  <Text style={styles.brandSub}>{statusMessage}</Text>
                </View>
              </View>
              <View style={styles.topActions}>
                <Pressable
                  style={({ pressed }) => [styles.bellBtn, pressed && styles.pressed]}
                  onPress={() => setNotifOpen(true)}
                >
                  <Bell size={20} color={COLORS.textPrimary} />
                </Pressable>
                <Pressable
                  style={({ pressed }) => [styles.addBtn, pressed && styles.pressed]}
                  onPress={() => router.push('/create')}
                >
                  <Plus size={22} color="#09090B" />
                </Pressable>
              </View>
            </View>
            <View style={styles.heroCard}>
              <View style={styles.heroLeft}>
                <Text style={styles.heroLabel}>PATRIMÔNIO GUARDADO</Text>
                <Text style={styles.heroValue}>{formatBRL(stats.saved)}</Text>
                <Text style={styles.heroSub}>
                  Meta global: {formatBRL(stats.target)}
                </Text>
              </View>
              <DonutChart percentage={stats.progress} size={86} label="geral" />
            </View>

            <View style={styles.bentoRow}>
              <WeeklyActivityChart goals={goals} />

              <View style={styles.rightBentoCol}>
                <View style={styles.miniCard}>
                  <View style={styles.miniHeader}>
                    <CheckCircle2 size={15} color={COLORS.accent} />
                    <Text style={styles.miniLabel}>Bolinhas</Text>
                  </View>
                  <Text style={styles.miniValue}>
                    {stats.completedBubbles}
                    <Text style={styles.miniTotal}>/{stats.totalBubbles}</Text>
                  </Text>
                </View>

                <View style={styles.miniCard}>
                  <View style={styles.miniHeader}>
                    <Flame size={15} color="#FBBF24" />
                    <Text style={styles.miniLabel}>Dias ativos</Text>
                  </View>
                  <Text style={styles.miniValue}>{stats.activeDaysCount}</Text>
                </View>
              </View>
            </View>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Seus desafios</Text>
              <Text style={styles.sectionCount}>{goals.length} ativos</Text>
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <GoalCard
            goal={item}
            onPress={() =>
              router.push({ pathname: '/goal/[id]', params: { id: item.id } })
            }
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <MascotBadge mood="happy" size={68} />
            <Text style={styles.emptyTitle}>Crie seu primeiro desafio</Text>
            <Text style={styles.emptyDesc}>
              Gere bolinhas diversificadas de R$ 1 a R$ 100 até bater R$ 10.000 no seu ritmo.
            </Text>
            <Pressable
              style={styles.emptyCta}
              onPress={() => router.push('/create')}
            >
              <Text style={styles.emptyCtaText}>Criar desafio agora</Text>
            </Pressable>
          </View>
        }
      />
            <NotificationModal visible={notifOpen} onClose={() => setNotifOpen(false)} />

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 40,
  },
    topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bellBtn: {
    width: 46,
    height: 46,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },

  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  brandTitle: {
    color: COLORS.textPrimary,
    fontSize: 19,
    fontWeight: '800',
  },
  brandSub: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  addBtn: {
    width: 46,
    height: 46,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.94 }],
  },
  heroCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  heroLeft: {
    flex: 1,
    paddingRight: 12,
  },
  heroLabel: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.9,
  },
  heroValue: {
    color: COLORS.textPrimary,
    fontSize: 28,
    fontWeight: '800',
    marginTop: 6,
  },
  heroSub: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 6,
  },
  bentoRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  rightBentoCol: {
    flex: 1,
    gap: 12,
  },
  miniCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    justifyContent: 'center',
  },
  miniHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  miniLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  miniValue: {
    color: COLORS.textPrimary,
    fontSize: 20,
    fontWeight: '800',
  },
  miniTotal: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    color: COLORS.textPrimary,
    fontSize: 17,
    fontWeight: '800',
  },
  sectionCount: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  emptyBox: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 28,
    alignItems: 'center',
    marginTop: 8,
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 17,
    fontWeight: '800',
    marginTop: 14,
  },
  emptyDesc: {
    color: COLORS.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
  },
  emptyCta: {
    backgroundColor: COLORS.accent,
    paddingHorizontal: 22,
    paddingVertical: 13,
    borderRadius: RADIUS.full,
    marginTop: 18,
  },
  emptyCtaText: {
    color: '#09090B',
    fontSize: 14,
    fontWeight: '800',
  },
});
