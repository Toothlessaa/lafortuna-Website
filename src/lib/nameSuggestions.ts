import { supabase } from './supabaseClient';
import type { AddressSuggestion } from './addressSuggestions';

export type ResidentName = {
  id: number;
  first_name: string | null;
  middle_name: string | null;
  last_name: string | null;
  extension_name: string | null;
};

export async function searchResidentNames(value: string): Promise<ResidentName[]> {
  const query = value.trim();
  if (!supabase || query.length < 2 || query.length > 150) return [];
  const { data } = await supabase.rpc('resident_name_suggestions', { p_query: query });
  return data ?? [];
}

export async function fetchNameSuggestions(query: string): Promise<AddressSuggestion[]> {
  const residents = await searchResidentNames(query);
  const names = new Set(residents.map(r =>
    [r.first_name, r.middle_name, r.last_name, r.extension_name].filter(Boolean).join(' ').trim()
  ));
  return Array.from(names).filter(Boolean).map(value => ({ label: value, value }));
}
