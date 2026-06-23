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

export default function AdminPlantingCalendar() {
  const [items, setItems] = useState<PlantingCalendarEntry[]>([]);
  const [editing, setEditing] = useState<PlantingCalendarEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<PlantingCalendarEntry | null>(null);

  useEffect(() => {
    void load();
  }, []);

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
    setError('');
    setNotice('');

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
  }

  const monthLabel = (m: number) => MONTHS.find((x) => x.value === m)?.label ?? m;

  return (
    <AdminPageShell title="Planting Calendar">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}

      <form key={editing?.id ?? 'new'} onSubmit={save} className="card grid gap-3">
        <h2 className="text-xl font-black">{editing ? 'Edit Calendar Entry' : 'Add Calendar Entry'}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <input name="crop" required defaultValue={editing?.crop ?? ''} placeholder="Crop name" className="input" />
          <input name="activity" required defaultValue={editing?.activity ?? ''} placeholder="e.g. Land Preparation, Planting, Harvesting" className="input" />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <select name="month_start" required defaultValue={editing?.month_start ?? 1} className="input">
            {MONTHS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
          <select name="month_end" required defaultValue={editing?.month_end ?? 12} className="input">
            {MONTHS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
          </select>
          <input name="sort_order" type="number" defaultValue={editing?.sort_order ?? 0} placeholder="Sort order" className="input" />
        </div>
        <input name="notes" defaultValue={editing?.notes ?? ''} placeholder="Notes (optional)" className="input" />
        <div className="flex gap-3">
          <button className="btn-primary" type="submit">{editing ? 'Update' : 'Add Calendar Entry'}</button>
          {editing ? <button type="button" onClick={() => setEditing(null)} className="btn-secondary">Cancel</button> : null}
        </div>
      </form>

      <section className="card grid gap-4">
        <h2 className="text-xl font-black">Calendar Entries ({items.length})</h2>
        {loading ? <LoadingSpinner label="Loading calendar entries" /> : items.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-600">No calendar entries added yet.</p>
        ) : (
          <div className="grid gap-3">
            {items.map((item) => (
              <div key={item.id} className="flex flex-wrap items-start gap-3 rounded-xl border border-[var(--border-line)] bg-[var(--surface-subtle)] p-3 sm:flex-nowrap">
                <span className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-blue-100 to-indigo-100 font-bold text-indigo-800 ring-2 ring-white shadow-sm">{item.crop.charAt(0).toUpperCase()}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold text-slate-950">{item.crop}</p>
                    <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.14em] text-sky-800 ring-1 ring-sky-200">{item.activity}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{monthLabel(item.month_start)} – {monthLabel(item.month_end)}</p>
                  {item.notes ? <p className="mt-0.5 text-sm text-slate-600">{item.notes}</p> : null}
                </div>
                <div className="flex shrink-0 gap-2">
                  <button type="button" onClick={() => setEditing(item)} className="rounded-lg bg-sky-100 px-3 py-2 text-xs font-black text-sky-800 transition-colors duration-200 hover:bg-sky-200">Edit</button>
                  <button type="button" onClick={() => setDeleteTarget(item)} className="rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-700 transition-colors duration-200 hover:bg-red-100">Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete Calendar Entry?" message={`Remove ${deleteTarget?.crop ?? 'this entry'}? This cannot be undone.`} confirmLabel="Delete" onCancel={() => setDeleteTarget(null)} onConfirm={remove} />
    </AdminPageShell>
  );
}
