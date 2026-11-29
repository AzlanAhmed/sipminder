import Ionicons from '@expo/vector-icons/Ionicons';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { colors, radius } from '../lib/theme';

interface StepperProps {
  label: string;
  value: string;
  hint?: string;
  decreaseDisabled?: boolean;
  increaseDisabled?: boolean;
  onDecrease: () => void;
  onIncrease: () => void;
}

export function Stepper({
  label,
  value,
  hint,
  decreaseDisabled,
  increaseDisabled,
  onDecrease,
  onIncrease,
}: StepperProps) {
  return (
    <View style={styles.row}>
      <View style={styles.labelWrap}>
        <Text style={styles.label}>{label}</Text>
        {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      </View>
      <View style={styles.controls}>
        <TouchableOpacity
          accessibilityLabel={`Decrease ${label}`}
          style={[styles.button, decreaseDisabled && styles.buttonDisabled]}
          disabled={decreaseDisabled}
          onPress={onDecrease}>
          <Ionicons name="remove" size={18} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.value}>{value}</Text>
        <TouchableOpacity
          accessibilityLabel={`Increase ${label}`}
          style={[styles.button, increaseDisabled && styles.buttonDisabled]}
          disabled={increaseDisabled}
          onPress={onIncrease}>
          <Ionicons name="add" size={18} color={colors.text} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    gap: 12,
  },
  labelWrap: { flexShrink: 1 },
  label: { color: colors.text, fontSize: 16, fontWeight: '600' },
  hint: { color: colors.dim, fontSize: 12, marginTop: 3 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  button: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    backgroundColor: colors.cardAlt,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  buttonDisabled: { opacity: 0.35 },
  value: {
    color: colors.accentSoft,
    fontSize: 15,
    fontWeight: '700',
    minWidth: 62,
    textAlign: 'center',
  },
});
