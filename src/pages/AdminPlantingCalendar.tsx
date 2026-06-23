import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { PlantingCalendarEntry } from '../types';

const MONTHS = [
  { value: 1, label: 'January' },
  { value: 2, label: 'February' },
  { value: 3, label: 'March' },
  { value: 4, label: 'April' },
  { value: 5, label: 'May' },
  { value: 6, label: 'June' },
  { value: 7, label: 'July' },
  { value: 8, label: 'August' },
  { value: 9, label: 'September' },
  { value: 10, label: 'October' },
  { value: 11, label: 'November' },
  { value: 12, label: 'December' },
];

const monthLabel = (m: number) => MONTHS.find((x) => x.value === m)?.label ?? m;

function CalendarStats({ entries }: { entries: PlantingCalendarEntry[] }) {
  const total = entries.length;
  const uniqueCrops = new Set(entries.map((e) => e.crop)).size;

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-2">
      {[
        { label: 'Total Entries', value: total, color: 'text-slate-950' },
        { label: 'Unique Crops', value: uniqueCrops, color: 'text-emerald-700' },
      ].map((stat) => (
        <div key={stat.label} className="card text-center">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">{stat.label}</p>
          <p className={`mt-2 font-serif text-3xl font-bold ${stat.color}`}>{stat.value}</p>
        </div>
      ))}
    </div>
  );
}

function CalendarCard({
  entry,
  onEdit,
  onDelete,
}: {
  entry: PlantingCalendarEntry;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
      <div className="flex h-44 items-center justify-center bg-gradient-to-br from-blue-100 via-indigo-50 to-white">
        <span className="grid h-20 w-20 place-items-center rounded-2xl bg-gradient-to-br from-blue-100 to-indigo-100 text-3xl font-black text-indigo-800 ring-2 ring-white shadow-sm">
          {entry.crop.charAt(0).toUpperCase()}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-start justify-between gap-3">
            <p className="text-base font-black text-slate-900 leading-tight">{entry.crop}</p>
            <span className="shrink-0 rounded-full bg-sky-50 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide ring-1 ring-sky-200 text-sky-800">
              {entry.activity}
            </span>
          </div>
          <p className="mt-2 text-xs text-slate-500">{monthLabel(entry.month_start)} – {monthLabel(entry.month_end)}</p>
          {entry.notes ? <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-600">{entry.notes}</p> : null}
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

function CalendarFormModal({
  open,
  editing,
  onClose,
  onSave,
}: {
  open: boolean;
  editing: PlantingCalendarEntry | null;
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
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/60 px-4 py-8 backdrop-blur-sm" onClick={onClose} onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }} role="dialog" aria-modal="true" aria-label={editing ? 'Edit calendar entry' : 'Add calendar entry'}>
      <form key={editing?.id ?? 'new'} onSubmit={onSave} className="w-full max-w-xl rounded-3xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-xl font-black text-slate-900">{editing ? 'Edit Calendar Entry' : 'New Calendar Entry'}</h2>
          <button type="button" onClick={onClose} className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M6 6 18 18M18 6 6 18" /></svg>
          </button>
        </div>

        <div className="grid gap-5 px-6 py-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Crop</label>
              <input name="crop" required defaultValue={editing?.crop ?? ''} placeholder="Crop name" className="input" />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Activity</label>
              <input name="activity" required defaultValue={editing?.activity ?? ''} placeholder="e.g. Land Preparation, Planting" className="input" />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Start Month</label>
              <select name="month_start" required defaultValue={editing?.month_start ?? 1} className="input">
                {MONTHS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">End Month</label>
              <select name="month_end" required defaultValue={editing?.month_end ?? 12} className="input">
                {MONTHS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Sort Order</label>
              <input name="sort_order" type="number" defaultValue={editing?.sort_order ?? 0} placeholder="Sort" className="input" />
            </div>
          </div>

          <div className="grid gap-1.5">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Notes (optional)</label>
            <textarea name="notes" defaultValue={editing?.notes ?? ''} placeholder="Additional notes..." rows={3} className="input" />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 px-6 py-4">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" className="btn-primary">{editing ? 'Update' : 'Add'} Entry</button>
        </div>
      </form>
    </div>
  );
}

export default function AdminPlantingCalendar() {
  const [items, setItems] = useState<PlantingCalendarEntry[]>([]);
  const [editing, setEditing] = useState<PlantingCalendarEntry | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<PlantingCalendarEntry | null>(null);

  useEffect(() => { void load(); }, []);
  useRealtime('planting_calendar', useCallback(() => { void load(); }, []));

  async function load() {
    if (!supabase) return;
    setLoading(true);
    const { data, error: fetchError } = await supabase.from('planting_calendar').select('*').order('sort_order', { ascending: true }).limit(100);
    if (fetchError) setError(fetchError.message);
    setItems((data ?? []) as PlantingCalendarEntry[]);
    setLoading(false);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setError(''); setNotice('');

    const fd = new FormData(event.currentTarget);

    const payload = {
      crop: String(fd.get('crop')),
      month_start: Number(fd.get('month_start')),
      month_end: Number(fd.get('month_end')),
      activity: String(fd.get('activity')),
      notes: String(fd.get('notes') || '') || null,
      sort_order: Number(fd.get('sort_order') || 0),
    };

    const result = editing
      ? await supabase.from('planting_calendar').update(payload).eq('id', editing.id)
      : await supabase.from('planting_calendar').insert(payload);
    if (result.error) { setError(result.error.message); return; }
    setNotice(editing ? 'Calendar entry updated.' : 'Calendar entry added.');
    setEditing(null);
    setModalOpen(false);
    event.currentTarget.reset();
    await load();
  }

  async function remove() {
    if (!supabase || !deleteTarget) return;
    const { error: delErr } = await supabase.from('planting_calendar').delete().eq('id', deleteTarget.id);
    if (delErr) { setError(delErr.message); return; }
    setDeleteTarget(null);
    setItems((prev) => prev.filter((i) => i.id !== deleteTarget.id));
    setNotice('Calendar entry deleted.');
    await load();
  }

  function openAddModal() {
    setEditing(null);
    setModalOpen(true);
  }

  function openEditModal(entry: PlantingCalendarEntry) {
    setEditing(entry);
    setModalOpen(true);
  }

  function closeModal() {
    setEditing(null);
    setModalOpen(false);
  }

  return (
    <AdminPageShell title="Planting Calendar">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}

      <CalendarStats entries={items} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div />
        <button type="button" onClick={openAddModal} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-sky-800 px-5 py-3 text-sm font-black text-white transition-colors duration-200 hover:bg-sky-900">
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M12 5v14m7-7H5" /></svg>
          Add Entry
        </button>
      </div>

      {loading ? <LoadingSpinner label="Loading calendar entries" /> : items.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 px-6 py-16 text-center">
          <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.4"><path d="M6 6h12v12H6z" /></svg>
          </span>
          <p className="mt-4 text-lg font-black text-slate-950">No calendar entries yet</p>
          <p className="mt-1 text-sm text-slate-500">Click "Add Entry" to create the first one.</p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((item) => (
            <CalendarCard
              key={item.id}
              entry={item}
              onEdit={() => openEditModal(item)}
              onDelete={() => setDeleteTarget(item)}
            />
          ))}
        </div>
      )}

      <CalendarFormModal
        open={modalOpen}
        editing={editing}
        onClose={closeModal}
        onSave={save}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Calendar Entry?"
        message={`Remove "${deleteTarget?.crop ?? 'this entry'}"? This cannot be undone.`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={remove}
      />
    </AdminPageShell>
  );
}
