import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { Farm, PlantingSeason } from '../types';

// ─── Constants ──────────────────────────────────────────────────────────────

const STATUSES = ['Planted', 'Growing', 'Harvested', 'Failed'] as const;

const statusColors: Record<string, string> = {
  Planted: 'bg-sky-100 text-sky-800 ring-sky-200',
  Growing: 'bg-amber-100 text-amber-800 ring-amber-200',
  Harvested: 'bg-emerald-100 text-emerald-800 ring-emerald-200',
  Failed: 'bg-red-100 text-red-800 ring-red-200',
};

// ─── PlantingStats ──────────────────────────────────────────────────────────

function PlantingStats({ seasons }: { seasons: PlantingSeason[] }) {
  const total = seasons.length;
  const planted = seasons.filter((s) => s.status === 'Planted').length;
  const growing = seasons.filter((s) => s.status === 'Growing').length;
  const harvested = seasons.filter((s) => s.status === 'Harvested').length;
  const failed = seasons.filter((s) => s.status === 'Failed').length;

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {[
        { label: 'Total Seasons', value: total, color: 'text-slate-950' },
        { label: 'Planted', value: planted, color: 'text-sky-700' },
        { label: 'Growing', value: growing, color: 'text-amber-700' },
        { label: 'Harvested', value: harvested, color: 'text-emerald-700' },
        { label: 'Failed', value: failed, color: 'text-red-700' },
      ].map((stat) => (
        <div key={stat.label} className="card text-center">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">{stat.label}</p>
          <p className={`mt-2 font-serif text-3xl font-bold ${stat.color}`}>{stat.value}</p>
        </div>
      ))}
    </div>
  );
}

// ─── PlantingCard ───────────────────────────────────────────────────────────

function PlantingCard({
  season,
  farmName,
  onEdit,
  onDelete,
}: {
  season: PlantingSeason;
  farmName: string;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-start justify-between gap-3">
            <p className="text-base font-black text-slate-900 leading-tight">{season.crop}</p>
            <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide ring-1 ${statusColors[season.status] ?? 'bg-slate-100 text-slate-600'}`}>
              {season.status}
            </span>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide text-slate-600">{farmName}</span>
            {season.area_planted_hectares ? <span className="text-xs text-slate-400">{season.area_planted_hectares} ha</span> : null}
          </div>
          <div className="mt-3 text-sm leading-6 text-slate-600">
            <p>Planted: {new Date(season.planting_date).toLocaleDateString()}</p>
            {season.expected_harvest_date ? <p>Expected: {new Date(season.expected_harvest_date).toLocaleDateString()}</p> : null}
            {season.actual_harvest_date ? <p>Harvested: {new Date(season.actual_harvest_date).toLocaleDateString()}</p> : null}
          </div>
          {season.notes ? <p className="mt-2 text-sm italic text-slate-500">{season.notes}</p> : null}
        </div>

        <div className="mt-5 flex gap-2 border-t border-slate-100 pt-4">
          <button type="button" onClick={onEdit} className="inline-flex min-h-9 flex-1 items-center justify-center rounded-lg bg-sky-100 px-3 py-2 text-xs font-black text-sky-800 transition-colors duration-200 hover:bg-sky-200">
            Edit
          </button>
          <button type="button" onClick={onDelete} className="inline-flex min-h-9 flex-1 items-center justify-center rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-700 transition-colors duration-200 hover:bg-red-100">
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── PlantingFormModal ──────────────────────────────────────────────────────

function PlantingFormModal({
  open,
  editing,
  farms,
  onClose,
  onSave,
}: {
  open: boolean;
  editing: PlantingSeason | null;
  farms: Farm[];
  onClose: () => void;
  onSave: (event: FormEvent<HTMLFormElement>) => Promise<void>;
}) {
  useEffect(() => {
    if (open) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/60 px-4 py-8 backdrop-blur-sm" onClick={onClose} onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }} role="dialog" aria-modal="true" aria-label={editing ? 'Edit planting season' : 'Add planting season'}>
      <form key={editing?.id ?? 'new'} onSubmit={onSave} className="w-full max-w-xl rounded-3xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-xl font-black text-slate-900">{editing ? 'Edit Planting Season' : 'New Planting Season'}</h2>
          <button type="button" onClick={onClose} className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M6 6 18 18M18 6 6 18" /></svg>
          </button>
        </div>

        <div className="grid gap-5 px-6 py-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Farm</label>
              <select name="farm_id" required defaultValue={editing?.farm_id ?? ''} className="input">
                <option value="">Select a farm...</option>
                {farms.map((f) => <option key={f.id} value={f.id}>{f.name || `Farm #${f.id.slice(0, 8)}`} — {f.location}</option>)}
              </select>
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Crop</label>
              <input name="crop" required defaultValue={editing?.crop ?? ''} placeholder="e.g. Rice, Corn" className="input" />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Planting Date</label>
              <input name="planting_date" type="date" required defaultValue={editing?.planting_date ?? ''} className="input" />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Expected Harvest</label>
              <input name="expected_harvest_date" type="date" defaultValue={editing?.expected_harvest_date ?? ''} className="input" />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Actual Harvest</label>
              <input name="actual_harvest_date" type="date" defaultValue={editing?.actual_harvest_date ?? ''} className="input" />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Area Planted (hectares)</label>
              <input name="area_planted_hectares" type="number" min="0" step="0.01" defaultValue={editing?.area_planted_hectares ?? ''} placeholder="0.00" className="input" />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Status</label>
              <select name="status" required defaultValue={editing?.status ?? 'Planted'} className="input">
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>

          <div className="grid gap-1.5">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Notes</label>
            <textarea name="notes" rows={3} defaultValue={editing?.notes ?? ''} placeholder="Any notes about this planting season..." className="input" />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 px-6 py-4">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" className="btn-primary">{editing ? 'Update' : 'Add'} Planting Season</button>
        </div>
      </form>
    </div>
  );
}

// ─── Main Page ──────────────────────────────────────────────────────────────

export default function AgriculturePlanting() {
  const [seasons, setSeasons] = useState<PlantingSeason[]>([]);
  const [farms, setFarms] = useState<Farm[]>([]);
  const [editing, setEditing] = useState<PlantingSeason | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<PlantingSeason | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => { void load(); }, []);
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
    setError(''); setNotice('');
    const formElement = event.currentTarget;
    const fd = new FormData(formElement);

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
    setModalOpen(false);
    formElement.reset();
    await load();
  }

  async function remove() {
    if (!supabase || !deleteTarget) return;
    const { error: deleteError } = await supabase.from('planting_seasons').delete().eq('id', deleteTarget.id);
    if (deleteError) { setError(deleteError.message); return; }
    setDeleteTarget(null);
    setNotice('Planting season deleted.');
    await load();
  }

  function openAddModal() {
    setEditing(null);
    setModalOpen(true);
  }

  function openEditModal(season: PlantingSeason) {
    setEditing(season);
    setModalOpen(true);
  }

  function closeModal() {
    setEditing(null);
    setModalOpen(false);
  }

  const farmMap = new Map(farms.map((f) => [f.id, f]));

  const filtered = seasons.filter((s) => {
    const matchSearch = !search || s.crop.toLowerCase().includes(search.toLowerCase());
    const matchStatus = !statusFilter || s.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <AdminPageShell title="Planting Seasons">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}

      {/* Stats */}
      <PlantingStats seasons={seasons} />

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            placeholder="Search by crop..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input min-h-11 w-full min-w-[200px] py-2 text-sm sm:w-auto"
          />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input min-h-11 py-2 text-sm">
            <option value="">All Statuses</option>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <button type="button" onClick={openAddModal} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-sky-800 px-5 py-3 text-sm font-black text-white transition-colors duration-200 hover:bg-sky-900">
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M12 5v14m7-7H5" /></svg>
          Add Planting Season
        </button>
      </div>

      {/* Grid */}
      {loading ? <LoadingSpinner label="Loading planting seasons" /> : filtered.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 px-6 py-16 text-center">
          <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.4"><path d="M12 21s-7-4.35-7-10a4 4 0 0 1 7-2.65A4 4 0 0 1 19 10c0 5.65-7 11-7 11Z" /></svg>
          </span>
          <p className="mt-4 text-lg font-black text-slate-950">{search || statusFilter ? 'No matches found' : 'No planting seasons yet'}</p>
          <p className="mt-1 text-sm text-slate-500">
            {search || statusFilter ? 'Try different filters.' : 'Click "Add Planting Season" to create the first one.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item) => {
            const farm = farmMap.get(item.farm_id);
            return (
              <PlantingCard
                key={item.id}
                season={item}
                farmName={farm ? (farm.name || `Farm #${farm.id.slice(0, 8)}`) : 'Unknown farm'}
                onEdit={() => openEditModal(item)}
                onDelete={() => setDeleteTarget(item)}
              />
            );
          })}
        </div>
      )}

      {/* Modal */}
      <PlantingFormModal
        open={modalOpen}
        editing={editing}
        farms={farms}
        onClose={closeModal}
        onSave={save}
      />

      {/* Delete confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Planting Season?"
        message={`Remove ${deleteTarget?.crop ?? 'this planting season'}? This cannot be undone.`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={remove}
      />
    </AdminPageShell>
  );
}
