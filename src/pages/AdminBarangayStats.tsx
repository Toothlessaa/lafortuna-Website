import { FormEvent, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';

export default function AdminBarangayStats() {
  const [population, setPopulation] = useState('');
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    void loadStats();
  }, []);

  async function loadStats() {
    if (!supabase) return;
    setLoading(true);
    const { data, error: fetchError } = await supabase.from('barangay_stats').select('*').limit(1).maybeSingle();
    if (fetchError) setError(fetchError.message);
    if (data) {
      const row = data as { population: number; updated_at: string | null };
      setPopulation(String(row.population));
      setLastUpdated(row.updated_at);
    } else {
      setPopulation('4919');
    }
    setLoading(false);
  }

  async function saveStats(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    const parsed = Number(population);
    if (!Number.isFinite(parsed) || parsed < 0 || !Number.isInteger(parsed)) {
      setError('Population must be a whole number.');
      return;
    }
    setSaving(true);
    setError('');
    setNotice('');

    const { data: authData } = await supabase.auth.getUser();
    const payload = { population: parsed, updated_by: authData.user?.id ?? null, updated_at: new Date().toISOString() };

    const { data: existing } = await supabase.from('barangay_stats').select('id').limit(1).maybeSingle();
    let result;
    if (existing) {
      result = await supabase.from('barangay_stats').update(payload).eq('id', (existing as { id: string }).id);
    } else {
      result = await supabase.from('barangay_stats').insert(payload);
    }

    setSaving(false);
    if (result.error) {
      setError(result.error.message);
      return;
    }
    setLastUpdated(payload.updated_at);
    setNotice('Barangay population updated successfully.');
  }

  if (loading) return <AdminPageShell title="Barangay Info"><LoadingSpinner label="Loading stats" variant="card" /></AdminPageShell>;

  return (
    <AdminPageShell title="Barangay Info">
      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-800" role="alert">{error}</p>
      ) : null}
      {notice ? (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm font-bold text-emerald-800" role="status">{notice}</p>
      ) : null}

      <section className="card">
        <h2 className="text-xl font-black text-slate-950">Barangay Population</h2>
        <p className="mt-1 text-sm text-slate-600">Update the official population count shown on the public website.</p>

        <form onSubmit={saveStats} className="mt-6 grid gap-4 sm:max-w-sm">
          <label className="grid gap-1.5 text-sm font-bold text-slate-800">
            <span>Total Residents</span>
            <input
              type="number"
              min={0}
              step={1}
              required
              value={population}
              onChange={(e) => setPopulation(e.target.value)}
              className="input"
            />
          </label>

          {lastUpdated ? (
            <p className="text-xs text-slate-500">
              Last updated: {new Date(lastUpdated).toLocaleString()}
            </p>
          ) : null}

          <div className="flex gap-3">
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? 'Saving...' : 'Save'}
            </button>
            <button type="button" onClick={loadStats} className="btn-secondary">
              Discard Changes
            </button>
          </div>
        </form>
      </section>
    </AdminPageShell>
  );
}
