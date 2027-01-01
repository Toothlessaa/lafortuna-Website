import { createClient } from '@supabase/supabase-js';
import type { Achievement, DocumentFee, DocumentTypeRecord, Medicine, Ordinance } from '../types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

const authKey = `sb-${supabaseUrl ? new URL(supabaseUrl).hostname.split('.')[0] : 'local'}-auth-token`;
let storage = sessionStorage.getItem(authKey) ? sessionStorage : localStorage;

// Supabase uses the same adapter for initial sign-in and later token refreshes.
const staffStorage = {
  getItem(key: string) {
    return storage.getItem(key);
  },
  setItem(key: string, value: string) {
    storage.setItem(key, value);
    if (key === authKey) {
      const other = storage === sessionStorage ? localStorage : sessionStorage;
      other.removeItem(key);
    }
  },
  removeItem(key: string) {
    storage.removeItem(key);
  },
};

export function setRememberMe(enabled: boolean) {
  storage = enabled ? localStorage : sessionStorage;
}

export function lastActivity(userId: string) {
  const timestamp = Number(storage.getItem(`${authKey}:activity:${userId}`));
  return Number.isFinite(timestamp) && timestamp <= Date.now() ? timestamp : 0;
}

export function recordActivity(userId: string) {
  storage.setItem(`${authKey}:activity:${userId}`, String(Date.now()));
}

export async function signOutStaff() {
  try {
    await supabase?.auth.signOut({ scope: 'local' });
  } finally {
    // Also close the local session when the remote sign-out cannot be reached.
    staffStorage.removeItem(authKey);
  }
}

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl as string, supabaseAnonKey as string, {
      auth: { storageKey: authKey, storage: staffStorage },
    })
  : null;

export const validIdBucket = 'valid-ids';
export const announcementImagesBucket = 'announcement-images';
export const officialPhotosBucket = 'official-photos';
export const achievementPhotosBucket = 'achievement-photos';
export const projectImagesBucket = 'project-images';
export const agricultureImagesBucket = 'agriculture-images';
export const pestReportPhotosBucket = 'pest-report-photos';
export const agricultureDocumentsBucket = 'agriculture-documents';
export const paymentProofsBucket = 'payment-proofs';

export async function fetchDocumentFees(): Promise<DocumentFee[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from('document_fees').select('*');
  if (error) {
    console.warn('Failed to fetch document fees:', error.message);
    return [];
  }
  return (data ?? []) as DocumentFee[];
}

export async function fetchMedicines(): Promise<Medicine[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from('medicines').select('*').order('category', { ascending: true }).order('name', { ascending: true });
  if (error) {
    console.warn('Failed to fetch medicines:', error.message);
    return [];
  }
  return (data ?? []) as Medicine[];
}

export async function fetchAchievements(): Promise<Achievement[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from('achievements').select('*').order('sort_order', { ascending: true }).limit(100);
  if (error) {
    console.warn('Failed to fetch achievements:', error.message);
    return [];
  }
  return (data ?? []) as Achievement[];
}

export async function fetchDocumentTypes(): Promise<DocumentTypeRecord[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from('document_types').select('*').order('sort_order', { ascending: true });
  if (error) {
    console.warn('Failed to fetch document types:', error.message);
    return [];
  }
  return (data ?? []) as DocumentTypeRecord[];
}

export async function fetchOrdinances(): Promise<Ordinance[]> {
  if (!supabase) return [];
  const { data, error } = await supabase.from('ordinances').select('*').order('title', { ascending: true }).limit(100);
  if (error) {
    console.warn('Failed to fetch ordinances:', error.message);
    return [];
  }
  return (data ?? []) as Ordinance[];
}
