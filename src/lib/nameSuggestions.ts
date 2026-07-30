import { supabase } from './supabaseClient';
import type { AddressSuggestion } from './addressSuggestions';

export type ResidentName = {
  first_name: string;
  last_name: string;
  middle_name: string;
  extension_name: string;
};

let cached: ResidentName[] | null = null;

function formatName(r: ResidentName): string {
  const parts = [r.first_name, r.middle_name, r.last_name, r.extension_name].filter(Boolean);
  return parts.join(' ').trim();
}

export async function fetchAllResidents(): Promise<ResidentName[]> {
  if (cached) return cached;
  if (!supabase) return [];
  try {
    const all: ResidentName[] = [];
    const PAGE_SIZE = 1000;

    const { count } = await supabase
      .from('residents')
      .select('*', { count: 'exact', head: true });

    const pages = Math.ceil((count || 0) / PAGE_SIZE);
    const promises = [];
    for (let i = 0; i < pages; i++) {
      promises.push(
        supabase
          .from('residents')
          .select('first_name, middle_name, last_name, extension_name')
          .order('last_name')
          .range(i * PAGE_SIZE, (i + 1) * PAGE_SIZE - 1),
      );
    }

    const results = await Promise.all(promises);
    for (const { data, error } of results) {
      if (error) {
        console.warn('nameSuggestions residents query error:', error);
        continue;
      }
      if (data) all.push(...(data as ResidentName[]));
    }

    if (all.length > 0) {
      console.warn(`nameSuggestions: loaded ${all.length} residents`);
      cached = all;
      return cached;
    }
    console.warn('nameSuggestions: no data from residents, falling back to generated_certificates');
    const { data: certs, error: certsError } = await supabase
      .from('generated_certificates')
      .select('requestor_name')
      .order('requestor_name');
    if (certsError) console.warn('nameSuggestions certs query error:', certsError);
    if (certs) {
      const seen = new Set<string>();
      const fallback: ResidentName[] = [];
      for (const c of certs) {
        const n = (c.requestor_name || '').trim();
        if (!n || seen.has(n)) continue;
        seen.add(n);
        const parts = n.split(' ');
        fallback.push({
          first_name: parts[0] || '',
          middle_name: parts.length > 2 ? parts.slice(1, -1).join(' ') : '',
          last_name: parts.length > 1 ? parts[parts.length - 1] : parts[0] || '',
          extension_name: '',
        });
      }
      return fallback;
    }
    return [];
  } catch (err) {
    console.warn('nameSuggestions exception:', err);
    return [];
  }
}

export async function fetchNameSuggestions(): Promise<AddressSuggestion[]> {
  const residents = await fetchAllResidents();
  const seen = new Set<string>();
  const result: AddressSuggestion[] = [];
  for (const r of residents) {
    const full = formatName(r);
    if (!full || seen.has(full)) continue;
    seen.add(full);
    result.push({ label: full, value: full });
  }
  return result;
}
