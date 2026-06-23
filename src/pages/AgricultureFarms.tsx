import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { Farm, Farmer } from '../types';

export default function AgricultureFarms() {
  const [farms, setFarms] = useState<Farm[]>([]);
  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [editing, setEditing] = useState<Farm | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Farm | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    void load();
    void loadFarmers();
  }, []);

  useRealtime('farms', useCallback(() => { void load(); }, []));

  async function load() {
    if (!supabase) return;
    setLoading(true);
    const { data, error: fetchError } = await supabase.from('farms').select('*').order('location', { ascending: true }).limit(100);
    if (fetchError) setError(fetchError.message);
    setFarms((data ?? []) as Farm[]);
    setLoading(false);
  }

  async function loadFarmers() {
    if (!supabase) return;
    const { data, error: fetchError } = await supabase.from('farmers').select('*').order('last_name', { ascending: true }).limit(200);
    if (fetchError) setError(fetchError.message);
    setFarmers((data ?? []) as Farmer[]);
  }

  function getFarmerName(id: string) {
    const farmer = farmers.find((f) => f.id === id);
    if (!farmer) return 'Unknown';
    return `${farmer.first_name} ${farmer.last_name}`;
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setError('');
    setNotice('');

    const fd = new FormData(event.currentTarget);
    const payload = {
      farmer_id: String(fd.get('farmer_id')),
      name: String(fd.get('name') || '') || null,
      location: String(fd.get('location')),
      area_hectares: Number(fd.get('area_hectares') || 0),
      farm_type: String(fd.get('farm_type')),
      is_active: fd.get('is_active') === 'on',
    };

    const result = editing
      ? await supabase.from('farms').update(payload).eq('id', editing.id)
      : await supabase.from('farms').insert(payload);
    if (result.error) { setError(result.error.message); return; }
    setNotice(editing ? 'Farm updated.' : 'Farm added.');
    setEditing(null);
    event.currentTarget.reset();
    await load();
  }

  async function remove() {
    if (!supabase || !deleteTarget) return;
    const { error: delErr } = await supabase.from('farms').delete().eq('id', deleteTarget.id);
    if (delErr) { setError(delErr.message); return; }
    setDeleteTarget(null);
    setFarms((items) => items.filter((f) => f.id !== deleteTarget.id));
    setNotice('Farm deleted.');
  }

  const filtered = farms.filter((f) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return f.location.toLowerCase().includes(q) || (f.name ?? '').toLowerCase().includes(q) || f.farm_type.toLowerCase().includes(q) || getFarmerName(f.farmer_id).toLowerCase().includes(q);
  });

  return (
    <AdminPageShell title="Farms">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}

      <form key={editing?.id ?? 'new'} onSubmit={save} className="card grid gap-3">
        <h2 className="text-xl font-black">{editing ? 'Edit Farm' : 'Add Farm'}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <select name="farmer_id" required defaultValue={editing?.farmer_id ?? ''} className="input">
            <option value="" disabled>Select farmer</option>
            {farmers.map((f) => (
              <option key={f.id} value={f.id}>
                {f.first_name} {f.middle_name ? `${f.middle_name} ` : ''}{f.last_name} — {f.sitio}
              </option>
            ))}
          </select>
          <input name="name" defaultValue={editing?.name ?? ''} placeholder="Farm name (optional)" className="input" />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <input name="location" required defaultValue={editing?.location ?? ''} placeholder="Location" className="input" />
          <input name="area_hectares" type="number" step="any" required defaultValue={editing?.area_hectares ?? ''} placeholder="Area (hectares)" className="input" />
          <input name="farm_type" required defaultValue={editing?.farm_type ?? ''} placeholder="Farm type (e.g. Rice, Vegetable)" className="input" />
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-[var(--border-line)] bg-[var(--surface-subtle)] px-3 py-2">
          <input type="checkbox" name="is_active" defaultChecked={editing?.is_active ?? true} id="is-active" className="h-5 w-5 rounded border-[var(--border-line)] text-sky-700 focus:ring-sky-500" />
          <label htmlFor="is-active" className="text-sm font-bold text-slate-700">Active</label>
        </div>
        <div className="flex gap-3">
          <button className="btn-primary" type="submit">{editing ? 'Update' : 'Add Farm'}</button>
          {editing ? <button type="button" onClick={() => setEditing(null)} className="btn-secondary">Cancel</button> : null}
        </div>
      </form>

      <section className="card overflow-x-auto">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h2 className="text-xl font-black">Farm List ({farms.length})</h2>
          <label className="grid gap-1 text-xs font-black uppercase tracking-[0.16em] text-slate-500">
            <span>Search</span>
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search location, name, type..." className="input min-h-11 w-full min-w-[240px] py-2 text-sm normal-case tracking-normal" />
          </label>
        </div>
        {loading ? <LoadingSpinner label="Loading farms" /> : filtered.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-600">{search ? 'No farms match your search.' : 'No farms added yet.'}</p>
        ) : (
          <div className="mt-4 grid gap-3">
            {filtered.map((item) => (
              <div key={item.id} className="rounded-xl border border-[var(--border-line)] bg-[var(--surface-subtle)] p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-slate-950">{item.name ?? getFarmerName(item.farmer_id)}</p>
                      {item.is_active ? (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.14em] text-emerald-800 ring-1 ring-emerald-200">Active</span>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.14em] text-slate-500 ring-1 ring-slate-200">Inactive</span>
                      )}
                      <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.14em] text-amber-800 ring-1 ring-amber-200">{item.farm_type}</span>
                    </div>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
                      <span>Location: <span className="font-medium text-slate-800">{item.location}</span></span>
                      <span>Area: <span className="font-medium text-slate-800">{item.area_hectares} ha</span></span>
                      <span>Farmer: <span className="font-medium text-slate-800">{getFarmerName(item.farmer_id)}</span></span>
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button type="button" onClick={() => setEditing(item)} className="rounded-lg bg-sky-100 px-3 py-2 text-xs font-black text-sky-800 transition-colors duration-200 hover:bg-sky-200">Edit</button>
                    <button type="button" onClick={() => setDeleteTarget(item)} className="rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-700 transition-colors duration-200 hover:bg-red-100">Delete</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete Farm?" message={`Remove ${deleteTarget?.name ?? 'this farm'}? This cannot be undone.`} confirmLabel="Delete" onCancel={() => setDeleteTarget(null)} onConfirm={remove} />
    </AdminPageShell>
  );
}
