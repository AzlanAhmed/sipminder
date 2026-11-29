import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { clamp, formatMl } from '../lib/hydration';
import { colors } from '../lib/theme';

interface ProgressRingProps {
  progress: number;
  ml: number;
  goalMl: number;
  glasses: number;
  goalGlasses: number;
}

const SIZE = 250;
const STROKE = 16;
const RADIUS = (SIZE - STROKE) / 2 - 8;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function ProgressRing({ progress, ml, goalMl, glasses, goalGlasses }: ProgressRingProps) {
  const filled = CIRCUMFERENCE * clamp(progress, 0, 1);

  return (
    <View style={styles.wrap}>
      <Svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`}>
        <Defs>
          <LinearGradient id="sipRing" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor={colors.accentSoft} />
            <Stop offset="100%" stopColor={colors.accent} />
          </LinearGradient>
        </Defs>
        <Circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke="#17465D"
          strokeWidth={STROKE}
        />
        <Circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          stroke="url(#sipRing)"
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={`${filled} ${CIRCUMFERENCE}`}
          transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
        />
      </Svg>
      <View style={styles.center} pointerEvents="none">
        <Text style={styles.amount}>{formatMl(ml)}</Text>
        <Text style={styles.unit}>ml of {formatMl(goalMl)} ml</Text>
        <View style={styles.divider} />
        <Text style={styles.glasses}>
          {glasses.toFixed(1)} / {goalGlasses} glasses
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: SIZE,
    height: SIZE,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  amount: {
    color: colors.text,
    fontSize: 46,
    fontWeight: '800',
    letterSpacing: -1.5,
  },
  unit: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 2,
  },
  divider: {
    width: 46,
    height: 1,
    backgroundColor: colors.border,
    marginVertical: 12,
  },
  glasses: {
    color: colors.accentSoft,
    fontSize: 14,
    fontWeight: '600',
  },
});
