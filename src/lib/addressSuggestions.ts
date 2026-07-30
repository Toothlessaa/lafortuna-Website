import { supabase } from './supabaseClient';

export interface AddressSuggestion {
  label: string;
  value: string;
}

const SUFFIX = 'La Fortuna, Impasugong, Bukidnon';

let cached: AddressSuggestion[] | null = null;

export async function fetchAddressSuggestions(): Promise<AddressSuggestion[]> {
  if (cached) return cached;
  if (!supabase) return [];

  const { data } = await supabase.from('puroks').select('name').order('name');
  if (!data) return [];

  cached = data.map((p: { name: string }) => ({
    label: `${p.name}, ${SUFFIX}`,
    value: `${p.name}, ${SUFFIX}`,
  }));

  return cached;
}
