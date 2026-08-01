import { type ReactNode } from 'react';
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
import { colors, radii, shadow, softShadow } from '../theme';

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

  return (
    <Pressable
      {...props}
      disabled={isDisabled}
      style={[
        styles.button,
        variant === 'gold' && styles.buttonGold,
        variant === 'danger' && styles.buttonDanger,
        variant === 'ghost' && styles.buttonGhost,
        isDisabled && styles.buttonDisabled,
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
    </Pressable>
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
  const toneStyle = {
    navy: { bg: '#EEF2FF', color: colors.navy },
    gold: { bg: colors.goldSoft, color: '#946200' },
    success: { bg: colors.successSoft, color: colors.success },
    info: { bg: colors.infoSoft, color: colors.info },
  }[tone];

  return (
    <View style={styles.metric}>
      <View style={styles.metricTop}>
        {icon ? (
          <View style={[styles.metricIcon, { backgroundColor: toneStyle.bg }]}>
            <Ionicons name={icon} size={23} color={toneStyle.color} />
          </View>
        ) : null}
        <View style={styles.metricChip}>
          <View style={[styles.metricChipDot, { backgroundColor: toneStyle.color }]} />
          <Text style={styles.metricChipText}>{chip}</Text>
        </View>
      </View>
      <Text style={styles.metricValue}>{typeof value === 'number' ? value.toLocaleString() : value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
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
