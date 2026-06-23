import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { MEDICINE_CATEGORIES, getStockLevel, stockLevelConfig } from '../data';
import { supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { Medicine, MedicineCategory } from '../types';

export default function AdminMedicines() {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [editing, setEditing] = useState<Medicine | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Medicine | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [lowFilter, setLowFilter] = useState(false);

  useEffect(() => {
    void loadMedicines();
  }, []);

  useRealtime('medicines', useCallback(() => { void loadMedicines(); }, []));

  async function loadMedicines() {
    if (!supabase) return;
    setLoading(true);
    const { data, error: fetchError } = await supabase.from('medicines').select('*').order('category', { ascending: true }).order('name', { ascending: true }).limit(100);
    if (fetchError) setError(fetchError.message);
    setMedicines((data ?? []) as Medicine[]);
    setLoading(false);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setError('');
    setNotice('');

    const fd = new FormData(event.currentTarget);
    const payload = {
      name: String(fd.get('name')),
      category: String(fd.get('category')) as MedicineCategory,
      stock: Number(fd.get('stock')),
      threshold: Number(fd.get('threshold')),
      unit: String(fd.get('unit')),
      notes: String(fd.get('notes') || '') || null,
      updated_at: new Date().toISOString(),
    };

    const result = editing
      ? await supabase.from('medicines').update(payload).eq('id', editing.id)
      : await supabase.from('medicines').insert(payload);
    if (result.error) {
      setError(result.error.message);
      return;
    }
    setNotice(editing ? 'Medicine updated successfully.' : 'Medicine added successfully.');
    setEditing(null);
    event.currentTarget.reset();
    await loadMedicines();
  }

  async function adjustStock(id: string, delta: number) {
    if (!supabase) return;
    setActionLoading(id);
    const med = medicines.find((m) => m.id === id);
    if (!med) return;
    const newStock = Math.max(0, med.stock + delta);
    const { error: updateError } = await supabase.from('medicines').update({ stock: newStock, updated_at: new Date().toISOString() }).eq('id', id);
    setActionLoading(null);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setMedicines((items) => items.map((m) => (m.id === id ? { ...m, stock: newStock } : m)));
    setNotice(`${med.name} stock updated to ${newStock}.`);
  }

  async function remove() {
    if (!supabase || !deleteTarget) return;
    const id = deleteTarget.id;
    const { error: deleteError } = await supabase.from('medicines').delete().eq('id', id);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    setDeleteTarget(null);
    setMedicines((items) => items.filter((m) => m.id !== id));
    setNotice('Medicine deleted successfully.');
  }

  const filtered = lowFilter
    ? medicines.filter((m) => getStockLevel(m.stock, m.threshold) === 'out' || getStockLevel(m.stock, m.threshold) === 'low')
    : medicines;

  return (
    <AdminPageShell title="Medicine Inventory">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}

      <form key={editing?.id ?? 'new-med'} onSubmit={save} className="card grid gap-3">
        <h2 className="text-xl font-black">{editing ? 'Edit Medicine' : 'Add Medicine'}</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <input name="name" required defaultValue={editing?.name ?? ''} placeholder="Medicine name" className="input" />
          <select name="category" required defaultValue={editing?.category ?? 'Pain Relief'} className="input">
            {MEDICINE_CATEGORIES.map((cat) => <option key={cat}>{cat}</option>)}
          </select>
          <input name="unit" required defaultValue={editing?.unit ?? 'boxes'} placeholder="Unit (e.g. boxes)" className="input" />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="grid gap-1 text-xs font-black uppercase tracking-[0.16em] text-slate-500">
            <span>Current stock</span>
            <input name="stock" type="number" min="0" required defaultValue={editing?.stock ?? 0} className="input" />
          </label>
          <label className="grid gap-1 text-xs font-black uppercase tracking-[0.16em] text-slate-500">
            <span>Refill threshold</span>
            <input name="threshold" type="number" min="1" required defaultValue={editing?.threshold ?? 2} className="input" />
            <span className="text-[10px] font-normal text-slate-500 normal-case tracking-normal">When stock drops to or below this number, a "Low stock" alert appears and the medicine needs reordering.</span>
          </label>
          <label className="grid gap-1 text-xs font-black uppercase tracking-[0.16em] text-slate-500">
            <span>Notes (optional)</span>
            <input name="notes" defaultValue={editing?.notes ?? ''} placeholder="e.g. Prescription required" className="input" />
          </label>
        </div>
        <div className="flex gap-3">
          <button className="btn-primary" type="submit">{editing ? 'Update' : 'Add Medicine'}</button>
          {editing ? <button type="button" onClick={() => setEditing(null)} className="btn-secondary">Cancel</button> : null}
        </div>
      </form>

      <section className="card grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-black">Medicine List</h2>
            <p className="mt-1 text-sm text-slate-600">{medicines.length} medicines total{lowFilter ? ` · ${filtered.length} need refill` : ''}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {medicines.some((m) => getStockLevel(m.stock, m.threshold) === 'out' || getStockLevel(m.stock, m.threshold) === 'low') ? (
              <button
                type="button"
                onClick={() => setLowFilter(!lowFilter)}
                className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 py-2 text-xs font-black transition-colors duration-200 ${
                  lowFilter
                    ? 'border-amber-400 bg-amber-50 text-amber-800 ring-2 ring-amber-200'
                    : 'border-[var(--border-line)] bg-white text-slate-700 hover:border-amber-400 hover:text-amber-800'
                }`}
              >
                {lowFilter ? 'Show all' : 'Show low stock'}
              </button>
            ) : null}
          </div>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading medicines" />
        ) : filtered.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-base font-black text-slate-950">{lowFilter ? 'No low-stock medicines' : 'No medicines added yet'}</p>
            <p className="mt-1 text-sm text-slate-600">{lowFilter ? 'All medicines are adequately stocked.' : 'Use the form above to add medicines.'}</p>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((med) => {
              const level = getStockLevel(med.stock, med.threshold);
              const cfg = stockLevelConfig[level];
              return (
                <div key={med.id} className={`rounded-2xl border p-4 transition-shadow duration-200 hover:shadow-md ${level === 'out' ? 'border-red-200 bg-red-50/40' : level === 'low' ? 'border-amber-200 bg-amber-50/40' : 'border-[var(--border-line)] bg-[var(--surface-card)]'}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-black text-slate-950">{med.name}</p>
                      <p className="text-xs text-slate-600">{med.category}</p>
                    </div>
                    <span className={`inline-flex shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black ring-1 ${cfg.bg} ${cfg.color} ${cfg.ring}`}>{cfg.label}</span>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs font-bold text-slate-700">
                    <div className="rounded-lg bg-white p-2 ring-1 ring-slate-200">
                      <p className="text-[10px] font-black uppercase tracking-[0.14em] text-slate-500">Stock</p>
                      <p className="text-lg font-black text-slate-950">{med.stock}</p>
                    </div>
                    <div className="rounded-lg bg-white p-2 ring-1 ring-slate-200">
                      <p className="text-[10px] font-black uppercase tracking-[0.14em] text-slate-500">Threshold</p>
                      <p className="text-lg font-black text-slate-950">{med.threshold}</p>
                    </div>
                    <div className="rounded-lg bg-white p-2 ring-1 ring-slate-200">
                      <p className="text-[10px] font-black uppercase tracking-[0.14em] text-slate-500">Unit</p>
                      <p className="text-sm font-black text-slate-950">{med.unit}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" disabled={actionLoading === med.id} onClick={() => adjustStock(med.id, 1)} className="inline-flex min-h-10 items-center justify-center rounded-lg bg-emerald-100 px-3 py-2 text-xs font-black text-emerald-800 transition-colors duration-200 hover:bg-emerald-200 disabled:opacity-60">+1</button>
                    <button type="button" disabled={actionLoading === med.id || med.stock <= 0} onClick={() => adjustStock(med.id, -1)} className="inline-flex min-h-10 items-center justify-center rounded-lg bg-red-100 px-3 py-2 text-xs font-black text-red-800 transition-colors duration-200 hover:bg-red-200 disabled:opacity-60">-1</button>
                    <button type="button" onClick={() => setEditing(med)} className="inline-flex min-h-10 items-center justify-center rounded-lg bg-sky-100 px-3 py-2 text-xs font-black text-sky-800 transition-colors duration-200 hover:bg-sky-200">Edit</button>
                    <button type="button" onClick={() => setDeleteTarget(med)} className="ml-auto inline-flex min-h-10 items-center justify-center rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-700 transition-colors duration-200 hover:bg-red-50">Delete</button>
                  </div>
                  {med.notes ? <p className="mt-2 text-xs text-slate-500 italic">{med.notes}</p> : null}
                  <p className="mt-2 text-[10px] text-slate-400">Updated {new Date(med.updated_at).toLocaleString()}</p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Medicine?"
        message={`This will permanently delete ${deleteTarget?.name ?? 'this medicine'} from the inventory.`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={remove}
      />
    </AdminPageShell>
  );
}
