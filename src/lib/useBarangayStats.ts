import { useEffect, useState } from 'react';
import { supabase } from './supabaseClient';
import { barangayPopulation as fallbackPopulation } from '../data';

type BarangayStats = {
  population: number;
  updatedAt: string | null;
};

export function useBarangayStats() {
  const [stats, setStats] = useState<BarangayStats>({ population: fallbackPopulation, updatedAt: null });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    async function fetchStats() {
      const { data } = await supabase!.from('barangay_stats').select('population, updated_at').limit(1).maybeSingle();
      if (data) {
        setStats({ population: (data as { population: number; updated_at: string | null }).population, updatedAt: (data as { population: number; updated_at: string | null }).updated_at });
      }
      setLoading(false);
    }

    void fetchStats();
  }, []);

  return { ...stats, loading };
}
