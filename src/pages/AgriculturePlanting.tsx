import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { Farm, PlantingSeason } from '../types';

const STATUSES = ['Planted', 'Growing', 'Harvested', 'Failed'] as const;

export default function AgriculturePlanting() {
  const [seasons, setSeasons] = useState<PlantingSeason[]>([]);
  const [farms, setFarms] = useState<Farm[]>([]);
  const [editing, setEditing] = useState<PlantingSeason | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<PlantingSeason | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    void load();
  }, []);

  useRealtime('planting_seasons', useCallback(() => { void load(); }, []));

  async function load() {
    if (!supabase) return;
    setLoading(true);
    const [seasonsRes, farmsRes] = await Promise.all([
      supabase.from('planting_seasons').select('*').order('planting_date', { ascending: false }).limit(100),
      supabase.from('farms').select('*').order('name'),
    ]);
    if (seasonsRes.error) setError(seasonsRes.error.message);
    if (farmsRes.error) setError(farmsRes.error.message);
    setSeasons((seasonsRes.data ?? []) as PlantingSeason[]);
    setFarms((farmsRes.data ?? []) as Farm[]);
    setLoading(false);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setError('');
    setNotice('');

    const fd = new FormData(event.currentTarget);
    const payload = {
      farm_id: String(fd.get('farm_id')),
      crop: String(fd.get('crop')),
      planting_date: String(fd.get('planting_date')),
      expected_harvest_date: String(fd.get('expected_harvest_date') || '') || null,
      actual_harvest_date: String(fd.get('actual_harvest_date') || '') || null,
      area_planted_hectares: fd.get('area_planted_hectares') ? Number(fd.get('area_planted_hectares')) : null,
      status: String(fd.get('status')) as PlantingSeason['status'],
      notes: String(fd.get('notes') || '') || null,
      updated_at: new Date().toISOString(),
    };

    const result = editing
      ? await supabase.from('planting_seasons').update(payload).eq('id', editing.id)
      : await supabase.from('planting_seasons').insert(payload);
    if (result.error) { setError(result.error.message); return; }
    setNotice(editing ? 'Planting season updated.' : 'Planting season added.');
    setEditing(null);
    event.currentTarget.reset();
    await load();
  }

  async function remove() {
    if (!supabase || !deleteTarget) return;
    const { error: delErr } = await supabase.from('planting_seasons').delete().eq('id', deleteTarget.id);
    if (delErr) { setError(delErr.message); return; }
    setDeleteTarget(null);
    setSeasons((items) => items.filter((s) => s.id !== deleteTarget.id));
    setNotice('Planting season deleted.');
  }

  const filtered = seasons.filter((s) => {
    const matchSearch = !search || s.crop.toLowerCase().includes(search.toLowerCase());
    const matchStatus = !statusFilter || s.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const farmMap = new Map(farms.map((f) => [f.id, f]));

  return (
    <AdminPageShell title="Planting Seasons">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}

      <form key={editing?.id ?? 'new'} onSubmit={save} className="card grid gap-3">
        <h2 className="text-xl font-black">{editing ? 'Edit Planting Season' : 'Add Planting Season'}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-1">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Farm</label>
            <select name="farm_id" required defaultValue={editing?.farm_id ?? ''} className="input">
              <option value="">Select a farm...</option>
              {farms.map((f) => <option key={f.id} value={f.id}>{f.name || `Farm #${f.id.slice(0, 8)}`} — {f.location}</option>)}
            </select>
          </div>
          <div className="grid gap-1">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Crop</label>
            <input name="crop" required defaultValue={editing?.crop ?? ''} placeholder="e.g. Rice, Corn" className="input" />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="grid gap-1">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Planting Date</label>
            <input name="planting_date" type="date" required defaultValue={editing?.planting_date ?? ''} className="input" />
          </div>
          <div className="grid gap-1">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Expected Harvest (optional)</label>
            <input name="expected_harvest_date" type="date" defaultValue={editing?.expected_harvest_date ?? ''} className="input" />
          </div>
          <div className="grid gap-1">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Actual Harvest (optional)</label>
            <input name="actual_harvest_date" type="date" defaultValue={editing?.actual_harvest_date ?? ''} className="input" />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-1">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Area Planted (hectares, optional)</label>
            <input name="area_planted_hectares" type="number" min="0" step="0.01" defaultValue={editing?.area_planted_hectares ?? ''} placeholder="0.00" className="input" />
          </div>
          <div className="grid gap-1">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Status</label>
            <select name="status" required defaultValue={editing?.status ?? 'Planted'} className="input">
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
        </div>
        <div className="grid gap-1">
          <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Notes (optional)</label>
          <textarea name="notes" rows={3} defaultValue={editing?.notes ?? ''} placeholder="Any notes about this planting season..." className="input" />
        </div>
        <div className="flex gap-3">
          <button className="btn-primary" type="submit">{editing ? 'Update' : 'Add Planting Season'}</button>
          {editing ? <button type="button" onClick={() => setEditing(null)} className="btn-secondary">Cancel</button> : null}
        </div>
      </form>

      <section className="card grid gap-4">
        <h2 className="text-xl font-black">Planting Seasons ({seasons.length})</h2>
        <div className="flex flex-wrap gap-3">
          <input type="search" placeholder="Search by crop..." value={search} onChange={(e) => setSearch(e.target.value)} className="input flex-1" />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input w-auto">
            <option value="">All Statuses</option>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        {loading ? <LoadingSpinner label="Loading planting seasons" /> : filtered.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-600">{search || statusFilter ? 'No planting seasons match your filters.' : 'No planting seasons added yet.'}</p>
        ) : (
          <div className="grid gap-3">
            {filtered.map((item) => {
              const farm = farmMap.get(item.farm_id);
              return (
                <div key={item.id} className="flex flex-wrap items-start gap-3 rounded-xl border border-[var(--border-line)] bg-[var(--surface-subtle)] p-3 sm:flex-nowrap">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-slate-950">{item.crop}</p>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.14em] ring-1 ${
                        item.status === 'Harvested' ? 'bg-emerald-50 text-emerald-800 ring-emerald-200' :
                        item.status === 'Planted' ? 'bg-sky-50 text-sky-800 ring-sky-200' :
                        item.status === 'Growing' ? 'bg-amber-50 text-amber-800 ring-amber-200' :
                        'bg-red-50 text-red-800 ring-red-200'
                      }`}>{item.status}</span>
                    </div>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                      <span>{farm ? (farm.name || `Farm #${farm.id.slice(0, 8)}`) : 'Unknown farm'}</span>
                      <span>{new Date(item.planting_date).toLocaleDateString()}</span>
                      {item.expected_harvest_date ? <span>Expected: {new Date(item.expected_harvest_date).toLocaleDateString()}</span> : null}
                      {item.area_planted_hectares ? <span>{item.area_planted_hectares} ha</span> : null}
                    </div>
                    {item.notes ? <p className="mt-1 text-sm text-slate-600">{item.notes}</p> : null}
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button type="button" onClick={() => setEditing(item)} className="rounded-lg bg-sky-100 px-3 py-2 text-xs font-black text-sky-800 transition-colors duration-200 hover:bg-sky-200">Edit</button>
                    <button type="button" onClick={() => setDeleteTarget(item)} className="rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-700 transition-colors duration-200 hover:bg-red-100">Delete</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete Planting Season?" message={`Remove ${deleteTarget?.crop ?? 'this planting season'}? This cannot be undone.`} confirmLabel="Delete" onCancel={() => setDeleteTarget(null)} onConfirm={remove} />
    </AdminPageShell>
  );
}
