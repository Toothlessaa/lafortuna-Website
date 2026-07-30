import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { colors, radii } from '../theme';

type Props = {
  label?: string;
};

export default function LoadingScreen({ label = 'Loading...' }: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={styles.mark}>
          <Text style={styles.markText}>LF</Text>
        </View>
        <ActivityIndicator size="large" color={colors.gold} />
        <Text style={styles.label}>{label}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.bg,
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 320,
    borderRadius: radii.xl,
    backgroundColor: colors.surface,
    padding: 28,
    alignItems: 'center',
    gap: 14,
    borderWidth: 1,
    borderColor: colors.line,
  },
  mark: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.navy,
    justifyContent: 'center',
    alignItems: 'center',
  },
  markText: {
    color: colors.goldSoft,
    fontSize: 15,
    fontWeight: '900',
  },
  label: {
    fontSize: 14,
    color: colors.muted,
    fontWeight: '700',
    textAlign: 'center',
  },
});
