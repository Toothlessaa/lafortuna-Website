import { useEffect } from 'react';
import { supabase } from './supabaseClient';

export function useRealtime(table: string, onChange: () => void) {
  useEffect(() => {
    const client = supabase;
    if (!client) return;

    const channel = client
      .channel(`admin-${table}-changes`)
      .on('postgres_changes', { event: '*', schema: 'public', table }, () => {
        onChange();
      })
      .subscribe();

    return () => { client.removeChannel(channel); };
  }, [table, onChange]);
}
