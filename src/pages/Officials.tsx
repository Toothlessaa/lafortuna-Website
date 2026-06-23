import { useEffect, useState } from 'react';
import LoadingSpinner from '../components/LoadingSpinner';
import OfficialsHierarchy from '../components/OfficialsHierarchy';
import SectionHeader from '../components/SectionHeader';
import { fallbackOfficials } from '../data';
import { supabase } from '../lib/supabaseClient';
import type { Official } from '../types';

export default function Officials() {
  const [officials, setOfficials] = useState<Official[]>(fallbackOfficials);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [error, setError] = useState('');

  useEffect(() => {
    if (!supabase) return;

    async function loadOfficials() {
      const { data, error: fetchError } = await supabase!.from('officials').select('*').order('sort_order', { ascending: true }).limit(30);
      if (fetchError) setError(fetchError.message);
      if (data?.length) setOfficials(data as Official[]);
      setLoading(false);
    }

    void loadOfficials();
  }, []);

  return (
    <section className="container-page py-8 sm:py-12">
      <SectionHeader eyebrow="Officials" title="Barangay Officials" description="The elected and appointed officials serving Barangay La Fortuna." />
      {error ? <p className="mb-5 rounded-lg bg-amber-50 p-4 text-sm font-bold text-amber-800">Showing local sample data. Supabase error: {error}</p> : null}
      {loading ? <LoadingSpinner label="Loading officials" /> : <OfficialsHierarchy officials={officials} />}
    </section>
  );
}
