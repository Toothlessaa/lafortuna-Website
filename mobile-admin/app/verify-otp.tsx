import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import AuthHeader from '../src/components/auth/AuthHeader';
import OtpInput from '../src/components/auth/OtpInput';
import AppButton from '../src/components/common/AppButton';
import ErrorMessage from '../src/components/common/ErrorMessage';
import { resendOtp, verifyOtp } from '../src/services/authService';
import { maskMobile } from '../src/utils/phoneNumber';
import { colors, gradient } from '../src/constants/colors';
import { radii, shadow, spacing } from '../src/constants/spacing';

const RESEND_SECONDS = 30;

export default function VerifyOtpScreen() {
  const params = useLocalSearchParams<{ identifier?: string }>();
  const identifier = params.identifier ?? '';

  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [bannerError, setBannerError] = useState('');
  const [codeError, setCodeError] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const destination = identifier.includes('@')
    ? (() => {
        const [local, domain] = identifier.split('@');
        const masked = local.length > 2 ? `${local.slice(0, 2)}•••` : '•••';
        return `${masked}@${domain}`;
      })()
    : maskMobile(identifier);

  useEffect(() => {
    timerRef.current = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1 && timerRef.current) {
          clearInterval(timerRef.current);
        }
        return Math.max(0, s - 1);
      });
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  async function handleVerify() {
    if (otp.length !== 6 || loading) return;

    setLoading(true);
    setBannerError('');
    setCodeError('');

    const result = await verifyOtp(otp);

    setLoading(false);

    if (!result.ok) {
      setCodeError(result.message ?? 'Invalid verification code.');
      setOtp('');
      return;
    }

    router.replace('/login');
  }

  async function handleResend() {
    setBannerError('');
    setCodeError('');
    setOtp('');
    const result = await resendOtp(identifier);
    if (!result.ok) {
      setBannerError(result.message ?? 'Unable to resend the code.');
      return;
    }
    setSecondsLeft(RESEND_SECONDS);
  }

  const canVerify = otp.length === 6;

  return (
    <LinearGradient colors={[...gradient.light]} style={styles.flex}>
      <SafeAreaView style={styles.flex}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View>
              <AuthHeader
                title="Verify Your Account"
                subtitle={`We sent a 6-digit code to ${destination}.`}
              />
            </View>

            <View style={styles.card}>
              <ErrorMessage message={bannerError} banner />

              <OtpInput value={otp} onChange={setOtp} disabled={loading} />
              <ErrorMessage message={codeError} />

              <AppButton
                label="Verify"
                loading={loading}
                onPress={handleVerify}
                disabled={!canVerify}
              />

              <View style={styles.resendRow}>
                <Text style={styles.resendText}>Didn’t receive the code?</Text>
                {secondsLeft > 0 ? (
                  <Text style={styles.timerText}>Resend in 0:{String(secondsLeft).padStart(2, '0')}</Text>
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Resend code"
                    onPress={handleResend}
                    hitSlop={8}
                  >
                    <Text style={styles.resendLink}>Resend Code</Text>
                  </Pressable>
                )}
              </View>

              <View style={styles.footer}>
                <Text style={styles.footerText}>Wrong contact info?</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Change email or phone number"
                  onPress={() => router.replace('/forgot-password')}
                  hitSlop={8}
                >
                  <Text style={styles.footerLink}>Change Email or Number</Text>
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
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
    justifyContent: 'center',
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.xxl,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.xxl,
    padding: spacing.xxl,
    gap: spacing.xl,
    alignItems: 'stretch',
    ...shadow.card,
  },
  resendRow: {
    alignItems: 'center',
    gap: 4,
  },
  resendText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  timerText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  resendLink: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.primary,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 6,
    paddingTop: spacing.sm,
  },
  footerText: {
    fontSize: 14,
    color: colors.textSecondary,
  },
  footerLink: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.primaryDark,
  },
});
