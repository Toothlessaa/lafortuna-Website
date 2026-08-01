import { useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import AppButton from '../src/components/common/AppButton';
import AppLogo from '../src/components/common/AppLogo';
import { colors, gradient } from '../src/constants/colors';
import { radii, spacing } from '../src/constants/spacing';
import { typography } from '../src/constants/typography';

export default function WelcomeScreen() {
  const navigating = useRef(false);

  function goTo(path: '/login' | '/welcome') {
    if (navigating.current) return;
    navigating.current = true;
    router.push(path);
  }

  return (
    <LinearGradient colors={[...gradient.light]} style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <View style={styles.topRow}>
            <View style={styles.badge}>
              <View style={styles.badgeDot} />
              <Text style={styles.badgeText}>Barangay La Fortuna</Text>
            </View>
            <Text style={styles.adminLabel}>Admin Portal</Text>
          </View>

          <View style={styles.illustration}>
            <View style={styles.illustrationInner}>
              <View style={styles.blob}>
                <Ionicons name="business" size={64} color={colors.primary} />
              </View>
              <View style={[styles.floatIcon, styles.floatA]}>
                <Ionicons name="document-text" size={20} color={colors.primaryDark} />
              </View>
              <View style={[styles.floatIcon, styles.floatB]}>
                <Ionicons name="shield-checkmark" size={20} color={colors.primaryDark} />
              </View>
              <View style={[styles.floatIcon, styles.floatC]}>
                <Ionicons name="megaphone" size={18} color={colors.primaryDark} />
              </View>
            </View>
          </View>

          <View>
            <AppLogo size="md" />
          </View>

          <View style={styles.copy}>
            <Text style={styles.heading}>Government Services Made Easier</Text>
            <Text style={styles.subtext}>
              Request certificates, track applications, receive announcements, and manage barangay
              services from your mobile phone.
            </Text>
          </View>

          <View style={styles.actions}>
            <AppButton label="Get Started" onPress={() => goTo('/login')} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="I already have an account"
              onPress={() => goTo('/login')}
              hitSlop={8}
              style={styles.textButton}
            >
              <Text style={styles.textButtonLabel}>I Already Have an Account</Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.xl,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  badgeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
  },
  badgeText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  adminLabel: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1,
    color: colors.textSecondary,
  },
  illustration: {
    alignItems: 'center',
    marginTop: spacing.xxl,
  },
  illustrationInner: {
    width: 200,
    height: 200,
  },
  blob: {
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatIcon: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatA: {
    top: 6,
    right: 6,
  },
  floatB: {
    bottom: 20,
    left: 0,
  },
  floatC: {
    top: 44,
    left: 8,
  },
  copy: {
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.xl,
  },
  heading: {
    ...typography.display,
    color: colors.textPrimary,
    textAlign: 'center',
    maxWidth: 340,
  },
  subtext: {
    ...typography.subtitle,
    color: colors.textSecondary,
    textAlign: 'center',
    maxWidth: 330,
    lineHeight: 24,
  },
  actions: {
    gap: spacing.md,
    marginTop: spacing.xl,
  },
  textButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textButtonLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.primaryDark,
  },
});
