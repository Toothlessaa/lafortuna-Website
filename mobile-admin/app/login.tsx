import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import AuthHeader from '../src/components/auth/AuthHeader';
import AuthInput from '../src/components/auth/AuthInput';
import PasswordInput from '../src/components/auth/PasswordInput';
import AppButton from '../src/components/common/AppButton';
import Checkbox from '../src/components/common/Checkbox';
import ErrorMessage from '../src/components/common/ErrorMessage';
import { loginSchema, type LoginSchema } from '../src/schemas/loginSchema';
import { login } from '../src/services/authService';
import { getIsOnline } from '../src/utils/connectivity';
import { colors, gradient } from '../src/constants/colors';
import { radii, shadow, spacing } from '../src/constants/spacing';

export default function LoginScreen() {
  const [loading, setLoading] = useState(false);
  const [bannerError, setBannerError] = useState('');
  const [rememberMe, setRememberMe] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginSchema>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: '', password: '', rememberMe: false },
  });

  async function onSubmit(data: LoginSchema) {
    setLoading(true);
    setBannerError('');

    const online = await getIsOnline();
    if (!online) {
      setLoading(false);
      setBannerError('No internet connection. Please turn on your data or connect to Wi-Fi to sign in.');
      return;
    }

    const result = await login({
      identifier: data.identifier,
      password: data.password,
      rememberMe: rememberMe,
    });

    setLoading(false);

    if (!result.ok) {
      setBannerError(result.message ?? 'Unable to sign in. Please try again.');
      return;
    }

    router.replace('/dashboard');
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
                title="Welcome Back"
                subtitle="Sign in to continue accessing your barangay services."
                showBack={false}
              />
            </View>

            <View style={styles.card}>
              <ErrorMessage message={bannerError} banner />

              <View style={styles.form}>
                <Controller
                  control={control}
                  name="identifier"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <AuthInput
                      label="Email or Mobile Number"
                      icon="person-outline"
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

                <Controller
                  control={control}
                  name="password"
                  render={({ field: { onChange, onBlur, value } }) => (
                    <PasswordInput
                      label="Password"
                      placeholder="Enter your password"
                      autoCapitalize="none"
                      autoCorrect={false}
                      editable={!loading}
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      error={errors.password?.message}
                      onSubmitEditing={() => !loading && handleSubmit(onSubmit)()}
                    />
                  )}
                />

                <View style={styles.rowBetween}>
                  <Checkbox
                    checked={rememberMe}
                    onToggle={setRememberMe}
                    label="Remember me"
                  />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Forgot password"
                    onPress={() => router.push('/forgot-password')}
                    hitSlop={8}
                  >
                    <Text style={styles.link}>Forgot Password?</Text>
                  </Pressable>
                </View>

                <AppButton
                  label="Sign In"
                  loading={loading}
                  onPress={handleSubmit(onSubmit)}
                  disabled={Object.keys(errors).length > 0}
                />

                <View style={styles.footer}>
                  <Text style={styles.footerText}>Don’t have an account?</Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Back to welcome screen"
                    onPress={() => router.replace('/welcome')}
                    hitSlop={8}
                  >
                    <Text style={styles.footerLink}>Get Started</Text>
                  </Pressable>
                </View>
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
    ...shadow.card,
  },
  form: {
    gap: spacing.xl,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  link: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.primary,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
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
