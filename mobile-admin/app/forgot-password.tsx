import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import AuthHeader from '../src/components/auth/AuthHeader';
import AuthInput from '../src/components/auth/AuthInput';
import AppButton from '../src/components/common/AppButton';
import ErrorMessage from '../src/components/common/ErrorMessage';
import { forgotPasswordSchema, type ForgotPasswordSchema } from '../src/schemas/forgotPasswordSchema';
import { sendPasswordResetCode } from '../src/services/authService';
import { colors, gradient } from '../src/constants/colors';
import { radii, shadow, spacing } from '../src/constants/spacing';

const USE_MOCK =
  process.env.EXPO_PUBLIC_USE_MOCK === 'true' || !process.env.EXPO_PUBLIC_SUPABASE_URL;

export default function ForgotPasswordScreen() {
  const params = useLocalSearchParams<{ identifier?: string }>();
  const [loading, setLoading] = useState(false);
  const [bannerError, setBannerError] = useState('');
  const [sent, setSent] = useState(false);

  const {
    control,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<ForgotPasswordSchema>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { identifier: params.identifier ?? '' },
  });

  async function onSubmit() {
    setLoading(true);
    setBannerError('');

    const result = await sendPasswordResetCode({ identifier: getValues('identifier') });

    setLoading(false);

    if (!result.ok) {
      setBannerError(result.message ?? 'Unable to send the code. Please try again.');
      return;
    }

    if (USE_MOCK) {
      router.push({ pathname: '/verify-otp', params: { identifier: getValues('identifier') } });
      return;
    }

    setSent(true);
  }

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
                title="Reset Your Password"
                subtitle="Enter your registered email address or mobile number. We’ll send you a verification code."
                showBack={false}
              />
            </View>

            <View style={styles.card}>
              <View style={styles.iconWrap}>
                <Ionicons name="lock-closed" size={26} color={colors.primary} />
              </View>

              <ErrorMessage message={bannerError} banner />

              {sent ? (
                <View style={styles.successBlock} accessibilityRole="alert">
                  <Ionicons name="checkmark-circle" size={34} color={colors.success} />
                  <Text style={styles.successTitle}>Check Your Email</Text>
                  <Text style={styles.successText}>
                    If that address is registered, we sent a password reset link. Follow the link
                    to choose a new password, then sign in again.
                  </Text>
                </View>
              ) : (
                <View style={styles.form}>
                  <Controller
                    control={control}
                    name="identifier"
                    render={({ field: { onChange, onBlur, value } }) => (
                      <AuthInput
                        label="Email or Mobile Number"
                        icon="mail-outline"
                        placeholder="Enter your email"
                        keyboardType={value.includes('+') ? 'phone-pad' : 'email-address'}
                        autoCapitalize="none"
                        autoCorrect={false}
                        editable={!loading}
                        value={value}
                        onChangeText={onChange}
                        onBlur={onBlur}
                        error={errors.identifier?.message}
                      />
                    )}
                  />

                  <AppButton
                    label="Send Verification Code"
                    loading={loading}
                    onPress={handleSubmit(onSubmit)}
                    disabled={Object.keys(errors).length > 0}
                  />
                </View>
              )}

              <View style={styles.footer}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Return to sign in"
                  onPress={() => router.replace('/login')}
                  hitSlop={8}
                >
                  <Text style={styles.footerLink}>Return to Sign In</Text>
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
  iconWrap: {
    alignSelf: 'center',
    width: 64,
    height: 64,
    borderRadius: 22,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  form: {
    gap: spacing.xl,
  },
  successBlock: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
  },
  successTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: colors.textPrimary,
  },
  successText: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  footer: {
    alignItems: 'center',
    paddingTop: spacing.sm,
  },
  footerLink: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.primaryDark,
  },
});
