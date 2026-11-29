import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ProgressRing } from '../../components/ProgressRing';
import { useHydration } from '../../context/HydrationContext';
import { encouragement, formatMl, formatTimeLabel } from '../../lib/hydration';
import { cardShadow, colors, radius, spacing } from '../../lib/theme';

const PRESET_AMOUNTS = [150, 250, 350, 500];

export default function HomeScreen() {
  const {
    settings,
    schedule,
    permission,
    todayMl,
    todayGlasses,
    goalGlasses,
    percent,
    todayLog,
    nextReminder,
    addDrink,
    undoLast,
    askForPermissions,
  } = useHydration();

  const [customOpen, setCustomOpen] = useState(false);
  const [customAmount, setCustomAmount] = useState('250');

  const status = encouragement(percent);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const dateLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
  const recent = [...todayLog.entries].reverse().slice(0, 3);

  const logCustom = () => {
    const amount = Number(customAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      Alert.alert('Enter an amount', 'Use a number greater than zero.');
      return;
    }
    addDrink(amount);
    setCustomOpen(false);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.glowTop} pointerEvents="none" />
      <View style={styles.glowBottom} pointerEvents="none" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>{greeting}</Text>
            <Text style={styles.date}>{dateLabel}</Text>
          </View>
          <View style={styles.badge}>
            <Ionicons name="water" size={22} color={colors.accent} />
          </View>
        </View>

        <View style={[styles.card, styles.hero]}>
          <ProgressRing
            progress={percent}
            ml={todayMl}
            goalMl={settings.goalMl}
            glasses={todayGlasses}
            goalGlasses={goalGlasses}
          />
          <Text style={styles.heroTitle}>{status.title}</Text>
          <Text style={styles.heroBody}>{status.body}</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.row}>
            <View style={styles.iconBubble}>
              <Ionicons name="notifications-outline" size={18} color={colors.accent} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.cardTitle}>Next reminder</Text>
              <Text style={styles.cardValue}>
                {nextReminder
                  ? formatTimeLabel(nextReminder)
                  : permission !== 'granted'
                    ? 'Notifications are off'
                    : 'Reminders paused'}
              </Text>
            </View>
            {permission === 'granted' && settings.remindersEnabled ? (
              <View style={styles.liveDot} />
            ) : null}
          </View>

          {permission !== 'granted' && settings.remindersEnabled ? (
            <TouchableOpacity style={styles.enableButton} onPress={askForPermissions}>
              <Ionicons name="notifications" size={16} color={colors.bg} />
              <Text style={styles.enableText}>Turn on notifications</Text>
            </TouchableOpacity>
          ) : null}

          {schedule?.times?.length ? (
            <View style={styles.timeChips}>
              {schedule.times.slice(0, 5).map((time) => (
                <View key={time} style={styles.timeChip}>
                  <Text style={styles.timeChipText}>{formatTimeLabel(time)}</Text>
                </View>
              ))}
            </View>
          ) : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Log a drink</Text>
          <TouchableOpacity
            accessibilityLabel={`Log one glass, ${Math.round(settings.glassMl)} milliliters`}
            style={styles.primaryButton}
            onPress={() => addDrink(settings.glassMl)}>
            <Ionicons name="water" size={22} color={colors.bg} />
            <Text style={styles.primaryText}>
              + 1 glass · {Math.round(settings.glassMl)} ml
            </Text>
          </TouchableOpacity>

          <View style={styles.quickRow}>
            <TouchableOpacity
              style={styles.quickButton}
              onPress={() => addDrink(settings.glassMl / 2)}>
              <Text style={styles.quickLabel}>½ glass</Text>
              <Text style={styles.quickAmount}>{Math.round(settings.glassMl / 2)} ml</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.quickButton} onPress={() => addDrink(500)}>
              <Text style={styles.quickLabel}>Bottle</Text>
              <Text style={styles.quickAmount}>500 ml</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.quickButton, customOpen && styles.quickButtonActive]}
              onPress={() => setCustomOpen((open) => !open)}>
              <Text style={styles.quickLabel}>Custom</Text>
              <Text style={styles.quickAmount}>ml</Text>
            </TouchableOpacity>
          </View>

          {customOpen ? (
            <View style={styles.customPanel}>
              <View style={styles.customInputRow}>
                <TextInput
                  style={styles.input}
                  keyboardType="numeric"
                  value={customAmount}
                  onChangeText={setCustomAmount}
                  accessibilityLabel="Custom amount in milliliters"
                />
                <Text style={styles.inputUnit}>ml</Text>
                <TouchableOpacity style={styles.addButton} onPress={logCustom}>
                  <Text style={styles.addButtonText}>Add</Text>
                </TouchableOpacity>
              </View>
              <View style={styles.presetRow}>
                {PRESET_AMOUNTS.map((amount) => (
                  <TouchableOpacity
                    key={amount}
                    style={styles.preset}
                    onPress={() => setCustomAmount(String(amount))}>
                    <Text style={styles.presetText}>{amount}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          ) : null}

          {todayLog.entries.length > 0 ? (
            <TouchableOpacity style={styles.undoButton} onPress={undoLast}>
              <Ionicons name="arrow-undo" size={15} color={colors.muted} />
              <Text style={styles.undoText}>Undo last sip</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {recent.length > 0 ? (
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Today so far</Text>
            {recent.map((entry) => (
              <View key={entry.id} style={styles.entryRow}>
                <View style={styles.entryIcon}>
                  <Ionicons name="water-outline" size={16} color={colors.accentSoft} />
                </View>
                <Text style={styles.entryAmount}>{formatMl(entry.amountMl)} ml</Text>
                <Text style={styles.entryTime}>
                  {new Date(entry.at).toLocaleTimeString('en-US', {
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        <View style={styles.bottomSpace} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg, overflow: 'hidden' },
  glowTop: {
    position: 'absolute',
    top: -140,
    right: -110,
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: 'rgba(58, 217, 242, 0.10)',
  },
  glowBottom: {
    position: 'absolute',
    bottom: -180,
    left: -140,
    width: 360,
    height: 360,
    borderRadius: 180,
    backgroundColor: 'rgba(99, 224, 180, 0.07)',
  },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  eyebrow: { color: colors.muted, fontSize: 13 },
  date: { color: colors.text, fontSize: 22, fontWeight: '700', marginTop: 2 },
  badge: {
    width: 46,
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.cardAlt,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...cardShadow,
  },
  hero: { alignItems: 'center', paddingTop: spacing.md },
  heroTitle: { color: colors.text, fontSize: 20, fontWeight: '700', marginTop: spacing.xs },
  heroBody: {
    color: colors.muted,
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  flex: { flex: 1 },
  iconBubble: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    backgroundColor: colors.cardAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: { color: colors.muted, fontSize: 12 },
  cardValue: { color: colors.text, fontSize: 17, fontWeight: '700', marginTop: 2 },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.mint },
  enableButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.accent,
    borderRadius: radius.sm,
    paddingVertical: 12,
    marginTop: spacing.md,
  },
  enableText: { color: colors.bg, fontWeight: '700', fontSize: 14 },
  timeChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: spacing.md },
  timeChip: {
    backgroundColor: colors.cardAlt,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  timeChipText: { color: colors.muted, fontSize: 11 },
  sectionTitle: { color: colors.text, fontSize: 16, fontWeight: '700', marginBottom: spacing.md },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    paddingVertical: 17,
  },
  primaryText: { color: colors.bg, fontSize: 16, fontWeight: '800' },
  quickRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  quickButton: {
    flex: 1,
    backgroundColor: colors.cardAlt,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingVertical: 12,
    alignItems: 'center',
  },
  quickButtonActive: { borderColor: colors.accent },
  quickLabel: { color: colors.text, fontSize: 13, fontWeight: '600' },
  quickAmount: { color: colors.dim, fontSize: 11, marginTop: 3 },
  customPanel: { marginTop: spacing.sm },
  customInputRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  input: {
    flex: 1,
    backgroundColor: colors.bgDeep,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    color: colors.text,
    paddingHorizontal: spacing.md,
    paddingVertical: 12,
    fontSize: 16,
  },
  inputUnit: { color: colors.muted },
  addButton: {
    backgroundColor: colors.accentSoft,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 13,
  },
  addButtonText: { color: colors.bg, fontWeight: '800' },
  presetRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  preset: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 7,
    borderRadius: radius.sm,
    backgroundColor: colors.bgDeep,
  },
  presetText: { color: colors.muted, fontSize: 12 },
  undoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: spacing.md,
  },
  undoText: { color: colors.muted, fontSize: 13 },
  entryRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 8 },
  entryIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.cardAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  entryAmount: { color: colors.text, fontSize: 14, flex: 1 },
  entryTime: { color: colors.dim, fontSize: 12 },
  bottomSpace: { height: 40 },
});
