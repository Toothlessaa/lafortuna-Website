import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { PurokActivity } from '../types';

export default function PurokActivities() {
  const [activities, setActivities] = useState<PurokActivity[]>([]);
  const [editing, setEditing] = useState<PurokActivity | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<PurokActivity | null>(null);
  const [leaderPurok, setLeaderPurok] = useState('');
  const [isLeader, setIsLeader] = useState(false);

  useEffect(() => {
    if (!supabase) { void load(); return; }
    async function init() {
      const { data: session } = await supabase!.auth.getSession();
      if (session.session) {
        const { data: admin } = await supabase!
          .from('admin_users')
          .select('role, purok')
          .or(`user_id.eq.${session.session.user.id},email.eq.${session.session.user.email}`)
          .maybeSingle();
        if (admin?.role === 'purok_leader' && admin.purok) {
          setLeaderPurok(admin.purok);
          setIsLeader(true);
        }
      }
      await load();
    }
    void init();
  }, []);

  useRealtime('purok_activities', useCallback(() => { void load(); }, []));

  async function load() {
    if (!supabase) return;
    setLoading(true);
    let query: any = supabase.from('purok_activities').select('*').order('activity_date', { ascending: false }).limit(100);
    if (leaderPurok) query = query.eq('purok', leaderPurok);
    const { data, error: fetchError } = await query;
    if (fetchError) setError(fetchError.message);
    setActivities((data ?? []) as PurokActivity[]);
    setLoading(false);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setError('');
    setNotice('');

    const fd = new FormData(event.currentTarget);
    const purok = leaderPurok || String(fd.get('purok'));
    const payload = {
      title: String(fd.get('title')),
      activity_type: String(fd.get('activity_type')) as 'meeting' | 'pahina',
      purok,
      activity_date: String(fd.get('activity_date')),
      time_start: String(fd.get('time_start') || '08:00'),
      time_end: String(fd.get('time_end') || '11:00'),
      penalty_amount: Number(fd.get('penalty_amount') || 50),
    };

    const result = editing
      ? await supabase.from('purok_activities').update(payload).eq('id', editing.id)
      : await supabase.from('purok_activities').insert(payload);
    if (result.error) { setError(result.error.message); return; }
    setNotice(editing ? 'Activity updated.' : 'Activity added.');
    setEditing(null);
    event.currentTarget.reset();
    await load();
  }

  async function remove() {
    if (!supabase || !deleteTarget) return;
    const { error: delErr } = await supabase.from('purok_activities').delete().eq('id', deleteTarget.id);
    if (delErr) { setError(delErr.message); return; }
    setDeleteTarget(null);
    setActivities((items) => items.filter((a) => a.id !== deleteTarget.id));
    setNotice('Activity deleted.');
  }

  return (
    <AdminPageShell title="Purok Activities">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}

      <form key={editing?.id ?? 'new'} onSubmit={save} className="card grid gap-3">
        <h2 className="text-xl font-black">{editing ? 'Edit Activity' : 'Add Activity'}</h2>
        <input name="title" required defaultValue={editing?.title ?? ''} placeholder="Title (e.g. Monthly Meeting June 2026)" className="input" />
        <div className="grid gap-3 sm:grid-cols-2">
          <select name="activity_type" required defaultValue={editing?.activity_type ?? 'meeting'} className="input">
            <option value="meeting">Meeting</option>
            <option value="pahina">Pahina</option>
          </select>
          <input name="purok" required value={leaderPurok || editing?.purok || ''} onChange={(e) => { if (!isLeader) e.currentTarget.value = e.target.value; }} placeholder="Purok" className="input" disabled={isLeader} readOnly={isLeader} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm font-bold text-slate-800">
            <span>Activity Date</span>
            <input name="activity_date" type="date" required defaultValue={editing?.activity_date?.split('T')[0] ?? ''} className="input" />
          </label>
          <label className="grid gap-1 text-sm font-bold text-slate-800">
            <span>Penalty Amount (₱)</span>
            <input name="penalty_amount" type="number" min="0" step="0.01" required defaultValue={editing?.penalty_amount ?? 50} className="input" />
          </label>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm font-bold text-slate-800">
            <span>Attendance Start Time</span>
            <input name="time_start" type="time" required defaultValue={editing?.time_start?.slice(0, 5) ?? '08:00'} className="input" />
          </label>
          <label className="grid gap-1 text-sm font-bold text-slate-800">
            <span>Attendance End Time</span>
            <input name="time_end" type="time" required defaultValue={editing?.time_end?.slice(0, 5) ?? '11:00'} className="input" />
          </label>
        </div>
        <div className="flex gap-3">
          <button className="btn-primary" type="submit">{editing ? 'Update' : 'Add Activity'}</button>
          {editing ? <button type="button" onClick={() => setEditing(null)} className="btn-secondary">Cancel</button> : null}
        </div>
      </form>

      <section className="card grid gap-4">
        <h2 className="text-xl font-black">Activity List ({activities.length})</h2>
        {loading ? <LoadingSpinner label="Loading activities" /> : activities.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-600">No activities added yet.</p>
        ) : (
          <div className="grid gap-3">
            {activities.map((item) => (
              <div key={item.id} className="flex flex-wrap items-start gap-3 rounded-xl border border-[var(--border-line)] bg-[var(--surface-subtle)] p-3 sm:flex-nowrap">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold text-slate-950">{item.title}</p>
                    <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.14em] text-violet-800 ring-1 ring-violet-200">{item.activity_type}</span>
                    <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.14em] text-sky-800 ring-1 ring-sky-200">{item.purok}</span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-3 text-sm text-slate-600">
                    <span>{new Date(item.activity_date).toLocaleDateString()}</span>
                    <span>{item.time_start?.slice(0, 5)} — {item.time_end?.slice(0, 5)}</span>
                    <span className="font-bold text-red-700">₱{item.penalty_amount}</span>
                  </div>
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

      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete Activity?" message={`Remove "${deleteTarget?.title ?? 'this activity'}"? This cannot be undone.`} confirmLabel="Delete" onCancel={() => setDeleteTarget(null)} onConfirm={remove} />
    </AdminPageShell>
  );
}
