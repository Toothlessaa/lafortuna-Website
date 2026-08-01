import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../constants/colors';
import { radii } from '../../constants/spacing';

type AppLogoProps = {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
};

export default function AppLogo({ size = 'md', showText = true }: AppLogoProps) {
  const dimension = size === 'lg' ? 96 : size === 'md' ? 72 : 48;

  return (
    <View style={styles.shell}>
      <View style={[styles.seal, { width: dimension, height: dimension, borderRadius: dimension / 2 }]}>
        <View style={styles.sealInner}>
          <Ionicons name="business" size={dimension * 0.28} color={colors.white} />
          <Text style={[styles.sealTitle, { fontSize: dimension * 0.11 }]}>LA FORTUNA</Text>
        </View>
      </View>
      {showText ? (
        <View style={styles.textBlock}>
          <Text style={styles.name}>La Fortuna eGov</Text>
          <Text style={styles.subtitle}>Digital Barangay Services</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    alignItems: 'center',
    gap: 12,
  },
  seal: {
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sealInner: {
    alignItems: 'center',
    gap: 1,
  },
  sealTitle: {
    color: colors.white,
    fontWeight: '900',
    letterSpacing: 1,
  },
  textBlock: {
    alignItems: 'center',
    gap: 2,
  },
  name: {
    fontSize: 20,
    fontWeight: '900',
    color: colors.textPrimary,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    letterSpacing: 0.4,
  },
});
