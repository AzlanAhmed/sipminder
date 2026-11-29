import Ionicons from '@expo/vector-icons/Ionicons';
import { Alert, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Stepper } from '../../components/Stepper';
import { useHydration } from '../../context/HydrationContext';
import { clamp, formatTimeLabel } from '../../lib/hydration';
import { parseMinutes } from '../../lib/notifications';
import { cardShadow, colors, radius, spacing } from '../../lib/theme';

const pad = (value: number): string => String(value).padStart(2, '0');

function shiftTime(value: string, minutes: number): string {
  const [hours, mins] = value.split(':').map(Number);
  const total = (hours * 60 + mins + minutes + 1440) % 1440;
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

export default function SettingsScreen() {
  const {
    settings,
    permission,
    schedule,
    updateSettings,
    askForPermissions,
    reschedule,
    sendTest,
    resetToday,
    clearAll,
  } = useHydration();

  const changeStart = (delta: number) => {
    const next = shiftTime(settings.windowStart, delta);
    const patch =
      parseMinutes(next) >= parseMinutes(settings.windowEnd)
        ? { windowStart: next, windowEnd: shiftTime(next, 60) }
        : { windowStart: next };
    updateSettings(patch);
  };

  const changeEnd = (delta: number) => {
    const next = shiftTime(settings.windowEnd, delta);
    const patch =
      parseMinutes(next) <= parseMinutes(settings.windowStart)
        ? { windowEnd: next, windowStart: shiftTime(next, -60) }
        : { windowEnd: next };
    updateSettings(patch);
  };

  const confirmReset = () => {
    Alert.alert('Reset today?', 'All drinks logged today will be removed.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Reset', style: 'destructive', onPress: resetToday },
    ]);
  };

  const confirmClear = () => {
    Alert.alert('Clear all history?', 'This removes every day of saved water data.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: clearAll },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <Text style={styles.eyebrow}>Make it yours</Text>
        <Text style={styles.title}>Settings</Text>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.iconBubble}>
              <Ionicons name="notifications-outline" size={19} color={colors.accent} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.cardTitle}>Random reminders</Text>
              <Text style={styles.cardSub}>Nudges throughout your waking hours</Text>
            </View>
            <Switch
              value={settings.remindersEnabled}
              onValueChange={(value) => updateSettings({ remindersEnabled: value })}
              trackColor={{ false: colors.border, true: colors.accent }}
              thumbColor={colors.white}
              accessibilityLabel="Enable random water reminders"
            />
          </View>

          {permission !== 'granted' && settings.remindersEnabled ? (
            <TouchableOpacity style={styles.permissionBanner} onPress={askForPermissions}>
              <Ionicons name="alert-circle-outline" size={18} color={colors.amber} />
              <Text style={styles.permissionText}>
                Notifications are off. Tap to allow reminders.
              </Text>
            </TouchableOpacity>
          ) : null}

          <View style={styles.divider} />
          <Stepper
            label="Reminders per day"
            hint={`Currently ${schedule?.times?.length ?? settings.remindersPerDay} nudges`}
            value={String(settings.remindersPerDay)}
            decreaseDisabled={settings.remindersPerDay <= 1}
            increaseDisabled={settings.remindersPerDay >= 16}
            onDecrease={() =>
              updateSettings({ remindersPerDay: clamp(settings.remindersPerDay - 1, 1, 16) })
            }
            onIncrease={() =>
              updateSettings({ remindersPerDay: clamp(settings.remindersPerDay + 1, 1, 16) })
            }
          />
          <View style={styles.divider} />
          <Stepper
            label="Day starts"
            value={formatTimeLabel(settings.windowStart)}
            decreaseDisabled={settings.windowStart === '00:00'}
            increaseDisabled={settings.windowStart === '23:30'}
            onDecrease={() => changeStart(-30)}
            onIncrease={() => changeStart(30)}
          />
          <View style={styles.divider} />
          <Stepper
            label="Day ends"
            value={formatTimeLabel(settings.windowEnd)}
            decreaseDisabled={settings.windowEnd === '00:00'}
            increaseDisabled={settings.windowEnd === '23:30'}
            onDecrease={() => changeEnd(-30)}
            onIncrease={() => changeEnd(30)}
          />
          <View style={styles.divider} />
          <View style={styles.soundRow}>
            <View style={styles.flex}>
              <Text style={styles.soundLabel}>Reminder sound</Text>
              <Text style={styles.cardSub}>Play a gentle sound with each nudge</Text>
            </View>
            <Switch
              value={settings.soundEnabled}
              onValueChange={(value) => updateSettings({ soundEnabled: value })}
              trackColor={{ false: colors.border, true: colors.accent }}
              thumbColor={colors.white}
              accessibilityLabel="Enable reminder sound"
            />
          </View>

          <View style={styles.buttonRow}>
            <TouchableOpacity style={styles.secondaryButton} onPress={sendTest}>
              <Ionicons name="send-outline" size={16} color={colors.accent} />
              <Text style={styles.secondaryText}>Test</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.secondaryButton} onPress={reschedule}>
              <Ionicons name="shuffle-outline" size={16} color={colors.accent} />
              <Text style={styles.secondaryText}>Shuffle times</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.iconBubble}>
              <Ionicons name="water-outline" size={19} color={colors.mint} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.cardTitle}>Daily goal</Text>
              <Text style={styles.cardSub}>About 16 glasses for 3 L</Text>
            </View>
          </View>
          <View style={styles.divider} />
          <Stepper
            label="Goal amount"
            value={`${settings.goalMl} ml`}
            decreaseDisabled={settings.goalMl <= 1000}
            increaseDisabled={settings.goalMl >= 5000}
            onDecrease={() =>
              updateSettings({ goalMl: clamp(settings.goalMl - 250, 1000, 5000) })
            }
            onIncrease={() =>
              updateSettings({ goalMl: clamp(settings.goalMl + 250, 1000, 5000) })
            }
          />
          <View style={styles.divider} />
          <Stepper
            label="Glass size"
            hint={`${Math.max(1, Math.round(settings.goalMl / settings.glassMl))} glasses per day`}
            value={`${settings.glassMl} ml`}
            decreaseDisabled={settings.glassMl <= 100}
            increaseDisabled={settings.glassMl >= 500}
            onDecrease={() =>
              updateSettings({ glassMl: clamp(settings.glassMl - 10, 100, 500) })
            }
            onIncrease={() =>
              updateSettings({ glassMl: clamp(settings.glassMl + 10, 100, 500) })
            }
          />
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.iconBubble}>
              <Ionicons name="save-outline" size={19} color={colors.accentSoft} />
            </View>
            <View style={styles.flex}>
              <Text style={styles.cardTitle}>Your data</Text>
              <Text style={styles.cardSub}>Everything stays on this device</Text>
            </View>
          </View>
          <View style={styles.divider} />
          <TouchableOpacity style={styles.textButton} onPress={confirmReset}>
            <Ionicons name="refresh-outline" size={17} color={colors.muted} />
            <Text style={styles.textButtonLabel}>Reset today</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.textButton} onPress={confirmClear}>
            <Ionicons name="trash-outline" size={17} color={colors.danger} />
            <Text style={[styles.textButtonLabel, styles.dangerText]}>Clear all history</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.footer}>Sip · drink more, think clearer</Text>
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
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  iconBubble: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    backgroundColor: colors.cardAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1 },
  cardTitle: { color: colors.text, fontSize: 16, fontWeight: '700' },
  cardSub: { color: colors.dim, fontSize: 12, marginTop: 3 },
  permissionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: 'rgba(255, 201, 120, 0.10)',
    borderRadius: radius.sm,
    padding: spacing.sm,
    marginTop: spacing.md,
  },
  permissionText: { color: colors.amber, fontSize: 12, flex: 1 },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.xs },
  soundRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 14 },
  soundLabel: { color: colors.text, fontSize: 16, fontWeight: '600' },
  buttonRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  secondaryButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.cardAlt,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingVertical: 11,
  },
  secondaryText: { color: colors.accent, fontSize: 13, fontWeight: '700' },
  textButton: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 12 },
  textButtonLabel: { color: colors.muted, fontSize: 14 },
  dangerText: { color: colors.danger },
  footer: { color: colors.dim, fontSize: 12, textAlign: 'center', marginTop: spacing.md },
  bottomSpace: { height: 40 },
});
