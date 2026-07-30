import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { colors } from '../theme';

type Props = {
  width?: number | string;
  height?: number | string;
  borderRadius?: number;
  style?: any;
};

export default function Skeleton({ width = '100%', height = 20, borderRadius = 8, style }: Props) {
  const opacity = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.3, duration: 900, useNativeDriver: true }),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[{ width: width as any, height: height as any, borderRadius, backgroundColor: '#DCE6F0', opacity }, style]}
    />
  );
}

export function SkeletonCard({ style }: { style?: any }) {
  return (
    <View style={[styles.card, style]}>
      <View style={styles.cardRow}>
        <Skeleton width={48} height={48} borderRadius={16} />
        <View style={styles.cardText}>
          <Skeleton width="60%" height={16} />
          <Skeleton width="85%" height={12} style={{ marginTop: 8 }} />
        </View>
      </View>
    </View>
  );
}

export function SkeletonMetric() {
  return (
    <View style={styles.metric}>
      <Skeleton width={50} height={32} borderRadius={6} />
      <Skeleton width={80} height={10} style={{ marginTop: 8 }} borderRadius={4} />
    </View>
  );
}

export function SkeletonAchievementCard() {
  return (
    <View style={styles.achCard}>
      <Skeleton height={130} borderRadius={0} />
      <View style={styles.achBody}>
        <Skeleton width="70%" height={16} />
        <Skeleton width={60} height={14} style={{ marginTop: 8 }} borderRadius={999} />
        <Skeleton width="90%" height={12} style={{ marginTop: 6 }} />
      </View>
    </View>
  );
}

export function SkeletonListCard() {
  return (
    <View style={styles.listCard}>
      <Skeleton width={6} height="100%" borderRadius={3} style={styles.sidebar} />
      <View style={styles.listBody}>
        <Skeleton width="50%" height={16} />
        <Skeleton width="40%" height={12} style={{ marginTop: 6 }} />
        <Skeleton width={100} height={11} style={{ marginTop: 6 }} />
      </View>
    </View>
  );
}

export function SkeletonMessageCard() {
  return (
    <View style={styles.msgCard}>
      <Skeleton width={42} height={42} borderRadius={14} />
      <View style={styles.msgBody}>
        <Skeleton width="45%" height={16} />
        <Skeleton width="55%" height={12} style={{ marginTop: 5 }} />
        <Skeleton width="80%" height={12} style={{ marginTop: 5 }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.line,
  },
  cardRow: { flexDirection: 'row', gap: 14, alignItems: 'center' },
  cardText: { flex: 1, gap: 0 },
  metric: {
    flex: 1,
    minWidth: 138,
    borderRadius: 24,
    padding: 18,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
  },
  achCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: 'hidden',
  },
  achBody: { padding: 14 },
  listCard: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.line,
    flexDirection: 'row',
    overflow: 'hidden',
    height: 72,
  },
  sidebar: { alignSelf: 'stretch' },
  listBody: { flex: 1, padding: 14, gap: 0 },
  msgCard: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.line,
    flexDirection: 'row',
    gap: 12,
    alignItems: 'flex-start',
  },
  msgBody: { flex: 1 },
});
