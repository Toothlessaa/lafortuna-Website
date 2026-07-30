import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { supabase } from '../src/lib/supabase';
import { PrimaryButton, sharedStyles } from '../src/components/ui';
import AnimatedEntry from '../src/components/AnimatedEntry';
import { colors, radii, shadow } from '../src/theme';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    if (!supabase) {
      Alert.alert('Configuration Error', 'Supabase is not configured. Please set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY.');
      return;
    }

    if (!email.trim() || !password.trim()) {
      Alert.alert('Validation', 'Please enter your email and password.');
      return;
    }

    setLoading(true);

    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password: password.trim(),
    });

    if (signInError || !data.session) {
      Alert.alert('Login Failed', signInError?.message ?? 'Invalid credentials');
      setLoading(false);
      return;
    }

    const { data: admin, error: roleError } = await supabase
      .from('admin_users')
      .select('role, purok_id')
      .or(`user_id.eq.${data.session.user.id},email.eq.${email.trim()}`)
      .maybeSingle();

    if (roleError || !admin) {
      await supabase.auth.signOut();
      Alert.alert('Access Denied', 'You are not registered as an admin.');
      setLoading(false);
      return;
    }

    setLoading(false);
    router.replace('/dashboard');
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.backdropA} />
        <View style={styles.backdropB} />

        <View style={styles.shell}>
          <AnimatedEntry delay={0}>
            <View style={styles.brandPanel}>
              <View style={styles.seal}>
                <Text style={styles.sealText}>LF</Text>
              </View>
              <Text style={styles.kicker}>Barangay La Fortuna</Text>
              <Text style={styles.heroTitle}>Admin command center</Text>
              <Text style={styles.heroCopy}>
                Manage public updates, achievements, requests, and citizen messages from one secure workspace.
              </Text>

              <View style={styles.statusCard}>
                <Text style={styles.statusLabel}>Portal status</Text>
                <View style={styles.statusRow}>
                  <View style={styles.statusDot} />
                  <Text style={styles.statusText}>Supabase connected</Text>
                </View>
              </View>
            </View>
          </AnimatedEntry>

          <AnimatedEntry delay={120} slideUp={true}>
            <View style={styles.card}>
              <Text style={styles.cardEyebrow}>Secure access</Text>
              <Text style={styles.cardTitle}>Sign in</Text>
              <Text style={styles.cardSub}>Use your authorized barangay admin account.</Text>

              <View style={styles.form}>
                <View style={styles.field}>
                  <Text style={sharedStyles.label}>Email</Text>
                  <TextInput
                    style={sharedStyles.input}
                    placeholder="admin@barangay.gov"
                    placeholderTextColor={colors.faint}
                    value={email}
                    onChangeText={setEmail}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    editable={!loading}
                  />
                </View>

                <View style={styles.field}>
                  <Text style={sharedStyles.label}>Password</Text>
                  <TextInput
                    style={sharedStyles.input}
                    placeholder="Enter your password"
                    placeholderTextColor={colors.faint}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                    editable={!loading}
                  />
                </View>

                <PrimaryButton label="Sign in" loading={loading} onPress={handleLogin} />
              </View>
            </View>
          </AnimatedEntry>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.ink,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 22,
    paddingVertical: 44,
    overflow: 'hidden',
  },
  backdropA: {
    position: 'absolute',
    top: -120,
    right: -80,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: 'rgba(200,155,60,0.22)',
  },
  backdropB: {
    position: 'absolute',
    bottom: -130,
    left: -80,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(67,111,164,0.24)',
  },
  shell: {
    width: '100%',
    maxWidth: 980,
    alignSelf: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 18,
    alignItems: 'stretch',
  },
  brandPanel: {
    flex: 1.25,
    minWidth: 300,
    borderRadius: radii.xl,
    backgroundColor: colors.navy,
    padding: 30,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
    overflow: 'hidden',
  },
  seal: {
    width: 68,
    height: 68,
    borderRadius: 22,
    backgroundColor: colors.gold,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 28,
  },
  sealText: {
    color: colors.navy,
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -1,
  },
  kicker: {
    color: colors.goldSoft,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  heroTitle: {
    color: '#fff',
    fontSize: 42,
    fontWeight: '900',
    letterSpacing: -1.5,
    lineHeight: 46,
    maxWidth: 390,
  },
  heroCopy: {
    color: '#C8D6E7',
    fontSize: 16,
    lineHeight: 24,
    marginTop: 16,
    maxWidth: 430,
  },
  statusCard: {
    marginTop: 48,
    borderRadius: radii.lg,
    backgroundColor: 'rgba(255,255,255,0.08)',
    padding: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  statusLabel: {
    color: '#9FB3CB',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#47CD89',
  },
  statusText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '800',
  },
  card: {
    flex: 1,
    minWidth: 300,
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: 30,
    justifyContent: 'center',
    ...shadow,
  },
  cardEyebrow: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: '900',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  cardTitle: {
    fontSize: 30,
    fontWeight: '900',
    color: colors.ink,
    letterSpacing: -1,
  },
  cardSub: {
    fontSize: 14,
    color: colors.muted,
    marginTop: 6,
    marginBottom: 28,
  },
  form: {
    gap: 16,
  },
  field: {
    gap: 8,
  },
});
