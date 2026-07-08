import { createClient } from '@supabase/supabase-js';
import type { Achievement, DocumentFee, DocumentTypeRecord, Medicine, Ordinance } from '../types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl as string, supabaseAnonKey as string)
  : null;

export const validIdBucket = 'valid-ids';
export const announcementImagesBucket = 'announcement-images';
export const proofOfPaymentBucket = 'proof-of-payments';
export const officialPhotosBucket = 'official-photos';
export const achievementPhotosBucket = 'achievement-photos';
export const projectImagesBucket = 'project-images';
export const agricultureImagesBucket = 'agriculture-images';
export const pestReportPhotosBucket = 'pest-report-photos';
export const agricultureDocumentsBucket = 'agriculture-documents';
export const penaltyPaymentsBucket = 'penalty-payments';
export const orImagesBucket = 'or-images';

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
