import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../constants/colors';
import { radii } from '../../constants/spacing';

type ErrorMessageProps = {
  message?: string;
  banner?: boolean;
};

export default function ErrorMessage({ message, banner = false }: ErrorMessageProps) {
  if (!message) return null;

  if (banner) {
    return (
      <View style={styles.banner} accessibilityRole="alert">
        <Ionicons name="alert-circle" size={18} color={colors.error} />
        <Text style={styles.bannerText}>{message}</Text>
      </View>
    );
  }

  return (
    <View style={styles.inline} accessibilityRole="alert">
      <Text style={styles.inlineText}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.errorSoft,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  bannerText: {
    flex: 1,
    color: colors.error,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  inline: {
    marginTop: 6,
  },
  inlineText: {
    color: colors.error,
    fontSize: 12,
    fontWeight: '600',
  },
});
