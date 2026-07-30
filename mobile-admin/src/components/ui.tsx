import { useEffect, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { colors, radii, shadow, softShadow } from '../theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type HeaderProps = {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  right?: ReactNode;
  showBack?: boolean;
};

export function AppHeader({ title, subtitle, eyebrow, right, showBack = true }: HeaderProps) {
  return (
    <View style={styles.headerShell}>
      <View style={styles.headerTop}>
        {showBack ? (
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.navy} />
          </Pressable>
        ) : (
          <View style={styles.backSpace} />
        )}
        {right ?? <View style={styles.backSpace} />}
      </View>
      {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
      <Text style={styles.headerTitle}>{title}</Text>
      {subtitle ? <Text style={styles.headerSubtitle}>{subtitle}</Text> : null}
    </View>
  );
}

type EmptyStateProps = {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
};

export function EmptyState({ icon, title, subtitle }: EmptyStateProps) {
  return (
    <View style={styles.empty}>
      {icon ? (
        <View style={styles.emptyIconWrap}>
          <Ionicons name={icon} size={24} color={colors.faint} />
        </View>
      ) : null}
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptySubtitle}>{subtitle}</Text>
    </View>
  );
}

type PrimaryButtonProps = PressableProps & {
  label: string;
  loading?: boolean;
  variant?: 'navy' | 'gold' | 'danger' | 'ghost';
  icon?: keyof typeof Ionicons.glyphMap;
  style?: StyleProp<ViewStyle>;
};

export function PrimaryButton({ label, loading, variant = 'navy', icon, style, disabled, ...props }: PrimaryButtonProps) {
  const isDisabled = disabled || loading;
  const pressedScale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressedScale.value }],
  }));

  return (
    <AnimatedPressable
      {...props}
      disabled={isDisabled}
      onPressIn={(e) => {
        pressedScale.value = withSpring(0.975, { damping: 14, stiffness: 240 });
        props.onPressIn?.(e);
      }}
      onPressOut={(e) => {
        pressedScale.value = withSpring(1, { damping: 12, stiffness: 260 });
        props.onPressOut?.(e);
      }}
      style={[
        styles.button,
        variant === 'gold' && styles.buttonGold,
        variant === 'danger' && styles.buttonDanger,
        variant === 'ghost' && styles.buttonGhost,
        isDisabled && styles.buttonDisabled,
        animatedStyle,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'ghost' ? colors.navy : '#fff'} />
      ) : (
        <View style={styles.buttonInner}>
          {icon ? <Ionicons name={icon} size={18} color={variant === 'ghost' ? colors.navy : '#fff'} /> : null}
          <Text style={[styles.buttonText, variant === 'ghost' && styles.buttonTextGhost]}>{label}</Text>
        </View>
      )}
    </AnimatedPressable>
  );
}

type MetricProps = {
  label: string;
  value: number | string;
  tone?: 'navy' | 'gold' | 'success' | 'info';
  icon?: keyof typeof Ionicons.glyphMap;
  chip?: string;
};

export function MetricCard({ label, value, tone = 'navy', icon, chip = 'Live' }: MetricProps) {
  const hover = useSharedValue(0);
  const toneStyle = {
    navy: { bg: '#EEF2FF', color: colors.navy },
    gold: { bg: colors.goldSoft, color: '#946200' },
    success: { bg: colors.successSoft, color: colors.success },
    info: { bg: colors.infoSoft, color: colors.info },
  }[tone];
  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: withSpring(hover.value ? -4 : 0, { damping: 16, stiffness: 220 }) }],
  }));
  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: withSpring(hover.value ? 1.08 : 1, { damping: 12, stiffness: 260 }) }],
  }));

  return (
    <AnimatedPressable
      style={[styles.metric, cardStyle]}
      onHoverIn={() => { hover.value = withTiming(1, { duration: 180 }); }}
      onHoverOut={() => { hover.value = withTiming(0, { duration: 180 }); }}
      onPressIn={() => { hover.value = withTiming(1, { duration: 120 }); }}
      onPressOut={() => { hover.value = withTiming(0, { duration: 220 }); }}
    >
      <View style={styles.metricTop}>
        {icon ? (
          <Animated.View style={[styles.metricIcon, { backgroundColor: toneStyle.bg }, iconStyle]}>
            <Ionicons name={icon} size={23} color={toneStyle.color} />
          </Animated.View>
        ) : null}
        <View style={styles.metricChip}>
          <View style={[styles.metricChipDot, { backgroundColor: toneStyle.color }]} />
          <Text style={styles.metricChipText}>{chip}</Text>
        </View>
      </View>
      <AnimatedCounter value={value} style={styles.metricValue} />
      <Text style={styles.metricLabel}>{label}</Text>
    </AnimatedPressable>
  );
}

function AnimatedCounter({ value, style }: { value: number | string; style?: object }) {
  const target = typeof value === 'number' ? value : Number(value);
  const canAnimate = Number.isFinite(target);
  const animatedValue = useSharedValue(0);
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!canAnimate) return;
    animatedValue.value = 0;
    animatedValue.value = withTiming(target, {
      duration: 850,
      easing: Easing.out(Easing.cubic),
    });
  }, [animatedValue, canAnimate, target]);

  useAnimatedReaction(
    () => Math.round(animatedValue.value),
    (current, previous) => {
      if (current !== previous) runOnJS(setDisplay)(current);
    },
    []
  );

  return <Text style={style}>{canAnimate ? display.toLocaleString() : value}</Text>;
}

export const sharedStyles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    width: '100%',
    maxWidth: 980,
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingBottom: 96,
  },
  narrowContent: {
    width: '100%',
    maxWidth: 620,
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingBottom: 96,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.line,
    ...shadow,
  },
  label: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.navy,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.md,
    paddingHorizontal: 16,
    paddingVertical: 15,
    fontSize: 16,
    color: colors.ink,
  },
});

const styles = StyleSheet.create({
  headerShell: {
    width: '100%',
    maxWidth: 980,
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 18,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  backBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 58,
  },
  backSpace: {
    width: 42,
    height: 42,
  },
  eyebrow: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  headerTitle: {
    color: colors.ink,
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: -1.2,
  },
  headerSubtitle: {
    color: colors.muted,
    fontSize: 15,
    lineHeight: 21,
    marginTop: 6,
    maxWidth: 620,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 72,
    paddingHorizontal: 24,
  },
  emptyIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 22,
    backgroundColor: colors.navy,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    color: colors.ink,
    fontSize: 20,
    fontWeight: '900',
  },
  emptySubtitle: {
    color: colors.muted,
    fontSize: 14,
    marginTop: 6,
    textAlign: 'center',
  },
  button: {
    backgroundColor: colors.navy,
    borderRadius: radii.md,
    paddingVertical: 16,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 54,
    ...softShadow,
  },
  buttonInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  buttonGold: {
    backgroundColor: colors.gold,
  },
  buttonDanger: {
    backgroundColor: colors.danger,
  },
  buttonGhost: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  buttonPressed: {
    opacity: 0.88,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '900',
  },
  buttonTextGhost: {
    color: colors.navy,
  },
  metric: {
    flex: 1,
    minWidth: 148,
    borderRadius: radii.xl,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    minHeight: 152,
    ...softShadow,
  },
  metricTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  metricIcon: {
    width: 48,
    height: 48,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  metricChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  metricChipDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  metricChipText: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '800',
  },
  metricValue: {
    color: colors.ink,
    fontSize: 38,
    fontWeight: '900',
    letterSpacing: -1.4,
    lineHeight: 43,
  },
  metricLabel: {
    fontSize: 14,
    color: colors.muted,
    fontWeight: '800',
    marginTop: 8,
  },
});
