import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabase';
import type { AuthResult, ForgotPasswordInput, LoginInput, OtpResult } from '../types/auth';
import { supabaseErrorToAppError, toAppError } from '../utils/errorHandler';
import { normalizeIdentifier } from '../utils/phoneNumber';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL;

const USE_MOCK =
  process.env.EXPO_PUBLIC_USE_MOCK === 'true' || Boolean(!supabase && !API_BASE_URL);

const TOKEN_KEY = 'lafortuna_egov_token';
const REMEMBER_KEY = 'lafortuna_egov_remember_me';

const MOCK_CODE_TTL_MS = 5 * 60 * 1000;

let mockCode = '';
let mockCodeExpiresAt = 0;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function generateMockCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

async function mockSendPasswordResetCode(identifier: string): Promise<OtpResult> {
  await delay(900);
  mockCode = generateMockCode();
  mockCodeExpiresAt = Date.now() + MOCK_CODE_TTL_MS;
  console.info(`[mock] verification code for ${normalizeIdentifier(identifier)}: ${mockCode}`);
  return { ok: true };
}

async function mockVerifyOtp(code: string): Promise<OtpResult> {
  await delay(900);
  if (Date.now() > mockCodeExpiresAt) {
    return { ok: false, message: 'This code has expired. Request a new one.' };
  }
  if (code !== mockCode) {
    return { ok: false, message: 'That code is incorrect. Please check and try again.' };
  }
  mockCode = '';
  return { ok: true };
}

async function mockLogin(input: LoginInput): Promise<AuthResult> {
  await delay(900);
  return {
    ok: true,
    user: {
      id: 'mock-admin-user',
      email: input.identifier.includes('@') ? normalizeIdentifier(input.identifier) : 'admin@lafortuna.gov.ph',
      role: 'admin',
      purokId: null,
    },
  };
}

export async function saveRememberPreference(remember: boolean): Promise<void> {
  await AsyncStorage.setItem(REMEMBER_KEY, remember ? 'true' : 'false');
}

export async function isRemembered(): Promise<boolean> {
  return (await AsyncStorage.getItem(REMEMBER_KEY)) === 'true';
}

export async function login(input: LoginInput): Promise<AuthResult> {
  const identifier = normalizeIdentifier(input.identifier);

  if (USE_MOCK) {
    await saveRememberPreference(input.rememberMe === true);
    return mockLogin({ ...input, identifier });
  }

  if (!supabase) {
    return { ok: false, message: 'Authentication is not configured yet.' };
  }

  try {
    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email: identifier,
      password: input.password,
    });

    if (signInError || !data.session) {
      return { ok: false, message: supabaseErrorToAppError(signInError).message };
    }

    const { data: admin, error: roleError } = await supabase
      .from('admin_users')
      .select('role, purok_id')
      .or(`user_id.eq.${data.session.user.id},email.eq.${identifier}`)
      .maybeSingle();

    if (roleError || !admin) {
      await supabase.auth.signOut();
      return { ok: false, message: 'This account is not authorized as a barangay admin.' };
    }

    await saveToken(data.session.access_token);
    await saveRememberPreference(input.rememberMe === true);
    return {
      ok: true,
      user: {
        id: data.session.user.id,
        email: data.session.user.email ?? identifier,
        role: admin.role,
        purokId: admin.purok_id,
      },
    };
  } catch (error) {
    return { ok: false, message: toAppError(error).message };
  }
}

export async function sendPasswordResetCode(input: ForgotPasswordInput): Promise<OtpResult> {
  const identifier = normalizeIdentifier(input.identifier);

  if (USE_MOCK || !identifier.includes('@') || !supabase) {
    return mockSendPasswordResetCode(identifier);
  }

  try {
    const { error } = await supabase.auth.resetPasswordForEmail(identifier, {
      redirectTo: 'la-fortuna-admin://reset-password',
    });
    if (error) return { ok: false, message: supabaseErrorToAppError(error).message };
    return { ok: true };
  } catch (error) {
    return { ok: false, message: toAppError(error).message };
  }
}

export async function verifyOtp(code: string): Promise<OtpResult> {
  return mockVerifyOtp(code);
}

export async function resendOtp(identifier: string): Promise<OtpResult> {
  return mockSendPasswordResetCode(identifier);
}

export async function logout(): Promise<void> {
  await removeToken();
  if (supabase && !USE_MOCK) {
    await supabase.auth.signOut();
  }
}

export async function saveToken(token: string): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(TOKEN_KEY, token);
    return;
  }
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function getToken(): Promise<string | null> {
  if (Platform.OS === 'web') {
    return AsyncStorage.getItem(TOKEN_KEY);
  }
  return SecureStore.getItemAsync(TOKEN_KEY);
}

export async function removeToken(): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.removeItem(TOKEN_KEY);
    return;
  }
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}
