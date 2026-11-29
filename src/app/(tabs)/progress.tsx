import Ionicons from '@expo/vector-icons/Ionicons';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useHydration } from '../../context/HydrationContext';
import { formatMl } from '../../lib/hydration';
import { cardShadow, colors, radius, spacing } from '../../lib/theme';

export default function ProgressScreen() {
  const { settings, week, streak, bestStreak, todayKey } = useHydration();
  const ceiling = Math.max(
    settings.goalMl,
    ...week.days.map((day) => day.total),
  );
  const goalHeight = 130;
  const scale = goalHeight / Math.max(ceiling, 1);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <Text style={styles.eyebrow}>Your journey</Text>
        <Text style={styles.title}>Progress</Text>

        <View style={[styles.card, styles.streakCard]}>
          <View style={styles.streakIcon}>
            <Ionicons name="flame" size={26} color={colors.amber} />
          </View>
          <View style={styles.streakInfo}>
            <Text style={styles.streakNumber}>{streak}</Text>
            <Text style={styles.streakLabel}>day streak</Text>
          </View>
          <View style={styles.bestBox}>
            <Text style={styles.bestLabel}>Best</Text>
            <Text style={styles.bestValue}>{bestStreak} days</Text>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Text style={styles.cardTitle}>Last 7 days</Text>
            <Text style={styles.goalNote}>Goal {formatMl(settings.goalMl)} ml</Text>
          </View>

          <View style={styles.chart}>
            <View style={styles.goalLine} />
            {week.days.map((day) => {
              const isToday = day.key === todayKey;
              const height = Math.max(6, Math.min(goalHeight + 10, day.total * scale));
              const complete = day.total >= settings.goalMl;
              return (
                <View key={day.key} style={styles.barColumn}>
                  <View style={styles.barTrack}>
                    <View
                      style={[
                        styles.bar,
                        {
                          height,
                          backgroundColor: complete ? colors.mint : colors.accent,
                          opacity: isToday ? 1 : 0.55,
                        },
                      ]}
                    />
                  </View>
                  <Text style={[styles.dayLabel, isToday && styles.dayLabelToday]}>{day.label}</Text>
                </View>
              );
            })}
          </View>
        </View>

        <View style={styles.statGrid}>
          <View style={[styles.card, styles.statCard]}>
            <Ionicons name="water-outline" size={20} color={colors.accent} />
            <Text style={styles.statValue}>{formatMl(week.average)}</Text>
            <Text style={styles.statLabel}>avg ml / day</Text>
          </View>
          <View style={[styles.card, styles.statCard]}>
            <Ionicons name="checkmark-circle-outline" size={20} color={colors.mint} />
            <Text style={styles.statValue}>{week.completed}</Text>
            <Text style={styles.statLabel}>goal days</Text>
          </View>
          <View style={[styles.card, styles.statCard]}>
            <Ionicons name="stats-chart-outline" size={20} color={colors.accentSoft} />
            <Text style={styles.statValue}>{(week.total / 1000).toFixed(1)}</Text>
            <Text style={styles.statLabel}>litres this week</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Daily goal</Text>
          <View style={styles.goalRow}>
            <Text style={styles.goalValue}>{formatMl(settings.goalMl)} ml</Text>
            <Text style={styles.goalSub}>
              about {Math.max(1, Math.round(settings.goalMl / settings.glassMl))} glasses
            </Text>
          </View>
          <Text style={styles.goalHint}>
            Every glass is roughly {Math.round(settings.glassMl)} ml. Adjust it any time in Settings.
          </Text>
        </View>

        <View style={styles.bottomSpace} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  eyebrow: { color: colors.muted, fontSize: 13 },
  title: { color: colors.text, fontSize: 28, fontWeight: '800', marginBottom: spacing.lg },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...cardShadow,
  },
  streakCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  streakIcon: {
    width: 54,
    height: 54,
    borderRadius: radius.md,
    backgroundColor: colors.cardAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  streakInfo: { flex: 1 },
  streakNumber: { color: colors.text, fontSize: 32, fontWeight: '800', lineHeight: 36 },
  streakLabel: { color: colors.muted, fontSize: 13 },
  bestBox: { alignItems: 'flex-end' },
  bestLabel: { color: colors.dim, fontSize: 11, textTransform: 'uppercase' },
  bestValue: { color: colors.amber, fontSize: 14, fontWeight: '700', marginTop: 3 },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  cardTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  goalNote: { color: colors.dim, fontSize: 12 },
  chart: { height: 172, flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  goalLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 34,
    height: 1,
    backgroundColor: colors.border,
  },
  barColumn: { flex: 1, alignItems: 'center' },
  barTrack: { height: 140, justifyContent: 'flex-end', width: '100%', alignItems: 'center' },
  bar: { width: 18, borderRadius: 9 },
  dayLabel: { color: colors.dim, fontSize: 12, marginTop: 8 },
  dayLabelToday: { color: colors.accent, fontWeight: '800' },
  statGrid: { flexDirection: 'row', gap: spacing.sm },
  statCard: { flex: 1, alignItems: 'center', paddingVertical: spacing.md },
  statValue: { color: colors.text, fontSize: 17, fontWeight: '800', marginTop: 8 },
  statLabel: { color: colors.dim, fontSize: 10, textAlign: 'center', marginTop: 3 },
  goalRow: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm, marginTop: spacing.sm },
  goalValue: { color: colors.accentSoft, fontSize: 24, fontWeight: '800' },
  goalSub: { color: colors.muted, fontSize: 13 },
  goalHint: { color: colors.dim, fontSize: 12, lineHeight: 18, marginTop: spacing.sm },
  bottomSpace: { height: 40 },
});
