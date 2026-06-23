import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { Farm, Farmer } from '../types';

// ─── FarmStats ──────────────────────────────────────────────────────────────

function FarmStats({ farms }: { farms: Farm[] }) {
  const total = farms.length;
  const active = farms.filter((f) => f.is_active).length;

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {[
        { label: 'Total Farms', value: total, color: 'text-slate-950' },
        { label: 'Active', value: active, color: 'text-emerald-700' },
      ].map((stat) => (
        <div key={stat.label} className="card text-center">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">{stat.label}</p>
          <p className={`mt-2 font-serif text-3xl font-bold ${stat.color}`}>{stat.value}</p>
        </div>
      ))}
    </div>
  );
}

// ─── FarmCard ───────────────────────────────────────────────────────────────

function FarmCard({
  farm,
  farmerName,
  onEdit,
  onDelete,
}: {
  farm: Farm;
  farmerName: string;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-start justify-between gap-3">
            <p className="text-base font-black text-slate-900 leading-tight">{farm.name ?? farmerName}</p>
            {farm.is_active ? (
              <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide ring-1 ring-emerald-200 text-emerald-800">Active</span>
            ) : (
              <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide ring-1 ring-slate-200 text-slate-500">Inactive</span>
            )}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide text-amber-800">{farm.farm_type}</span>
            <span className="text-xs text-slate-400">{farm.area_hectares} ha</span>
          </div>
          <div className="mt-3 text-sm leading-6 text-slate-600">
            <p>{farm.location}</p>
            <p className="mt-1 font-medium text-slate-800">Farmer: {farmerName}</p>
          </div>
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

// ─── FarmFormModal ──────────────────────────────────────────────────────────

function FarmFormModal({
  open,
  editing,
  farmers,
  onClose,
  onSave,
}: {
  open: boolean;
  editing: Farm | null;
  farmers: Farmer[];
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
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/60 px-4 py-8 backdrop-blur-sm" onClick={onClose} onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }} role="dialog" aria-modal="true" aria-label={editing ? 'Edit farm' : 'Add farm'}>
      <form key={editing?.id ?? 'new'} onSubmit={onSave} className="w-full max-w-xl rounded-3xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-xl font-black text-slate-900">{editing ? 'Edit Farm' : 'New Farm'}</h2>
          <button type="button" onClick={onClose} className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M6 6 18 18M18 6 6 18" /></svg>
          </button>
        </div>

        <div className="grid gap-5 px-6 py-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Farmer</label>
              <select name="farmer_id" required defaultValue={editing?.farmer_id ?? ''} className="input">
                <option value="" disabled>Select farmer</option>
                {farmers.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.first_name} {f.middle_name ? `${f.middle_name} ` : ''}{f.last_name} — {f.sitio}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Farm Name</label>
              <input name="name" defaultValue={editing?.name ?? ''} placeholder="Optional" className="input" />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Location</label>
              <input name="location" required defaultValue={editing?.location ?? ''} placeholder="Location" className="input" />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Area (hectares)</label>
              <input name="area_hectares" type="number" step="any" required defaultValue={editing?.area_hectares ?? ''} placeholder="0.00" className="input" />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Farm Type</label>
              <input name="farm_type" required defaultValue={editing?.farm_type ?? ''} placeholder="e.g. Rice, Vegetable" className="input" />
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
            <input type="checkbox" name="is_active" defaultChecked={editing?.is_active ?? true} id="is-active" className="h-5 w-5 rounded border-slate-300 text-sky-700 focus:ring-sky-500" />
            <label htmlFor="is-active" className="text-sm font-bold text-slate-700">Active</label>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 px-6 py-4">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" className="btn-primary">{editing ? 'Update' : 'Add'} Farm</button>
        </div>
      </form>
    </div>
  );
}

// ─── Main Page ──────────────────────────────────────────────────────────────

export default function AgricultureFarms() {
  const [farms, setFarms] = useState<Farm[]>([]);
  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [editing, setEditing] = useState<Farm | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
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
    setError(''); setNotice('');
    const formElement = event.currentTarget;
    const fd = new FormData(formElement);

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
    setModalOpen(false);
    formElement.reset();
    await load();
  }

  async function remove() {
    if (!supabase || !deleteTarget) return;
    const { error: deleteError } = await supabase.from('farms').delete().eq('id', deleteTarget.id);
    if (deleteError) { setError(deleteError.message); return; }
    setDeleteTarget(null);
    setNotice('Farm deleted.');
    await load();
  }

  function openAddModal() {
    setEditing(null);
    setModalOpen(true);
  }

  function openEditModal(farm: Farm) {
    setEditing(farm);
    setModalOpen(true);
  }

  function closeModal() {
    setEditing(null);
    setModalOpen(false);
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

      {/* Stats */}
      <FarmStats farms={farms} />

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            placeholder="Search farms..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input min-h-11 w-full min-w-[200px] py-2 text-sm sm:w-auto"
          />
        </div>
        <button type="button" onClick={openAddModal} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-sky-800 px-5 py-3 text-sm font-black text-white transition-colors duration-200 hover:bg-sky-900">
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M12 5v14m7-7H5" /></svg>
          Add Farm
        </button>
      </div>

      {/* Grid */}
      {loading ? <LoadingSpinner label="Loading farms" /> : filtered.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 px-6 py-16 text-center">
          <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.4"><path d="M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V10.5Z" /></svg>
          </span>
          <p className="mt-4 text-lg font-black text-slate-950">{search ? 'No matches found' : 'No farms yet'}</p>
          <p className="mt-1 text-sm text-slate-500">
            {search ? 'Try different search terms.' : 'Click "Add Farm" to create the first one.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item) => (
            <FarmCard
              key={item.id}
              farm={item}
              farmerName={getFarmerName(item.farmer_id)}
              onEdit={() => openEditModal(item)}
              onDelete={() => setDeleteTarget(item)}
            />
          ))}
        </div>
      )}

      {/* Modal */}
      <FarmFormModal
        open={modalOpen}
        editing={editing}
        farmers={farmers}
        onClose={closeModal}
        onSave={save}
      />

      {/* Delete confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Farm?"
        message={`Remove ${deleteTarget?.name ?? 'this farm'}? This cannot be undone.`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={remove}
      />
    </AdminPageShell>
  );
}
