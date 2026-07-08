/*
import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { Purok, PurokActivity } from '../types';

const ACTIVITY_TYPES = ['meeting', 'pahina'] as const;

function ActivityStats({ activities }: { activities: PurokActivity[] }) {
  const total = activities.length;
  const meetings = activities.filter((a) => a.activity_type === 'meeting').length;
  const pahina = activities.filter((a) => a.activity_type === 'pahina').length;

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {[
        { label: 'Total Activities', value: total, color: 'text-slate-950' },
        { label: 'Meetings', value: meetings, color: 'text-violet-700' },
        { label: 'Pahina', value: pahina, color: 'text-amber-700' },
      ].map((stat) => (
        <div key={stat.label} className="card text-center">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">{stat.label}</p>
          <p className={`mt-2 font-serif text-3xl font-bold ${stat.color}`}>{stat.value}</p>
        </div>
      ))}
    </div>
  );
}

function ActivityCard({
  activity,
  onEdit,
  onDelete,
}: {
  activity: PurokActivity;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-start justify-between gap-3">
            <p className="text-base font-black text-slate-900 leading-tight">{activity.title}</p>
            <span className="shrink-0 rounded-full bg-violet-50 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide ring-1 ring-violet-200 text-violet-800">{activity.activity_type}</span>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide ring-1 ring-sky-200 text-sky-800">{activity.puroks?.name ?? '—'}</span>
          </div>
          <div className="mt-3 space-y-1 text-sm leading-6 text-slate-600">
            <p>{new Date(activity.activity_date).toLocaleDateString()}</p>
            <p>{activity.time_start?.slice(0, 5)} — {activity.time_end?.slice(0, 5)}</p>
            <p className="font-bold text-red-700">₱{activity.penalty_amount}</p>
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

function ActivityFormModal({
  open,
  editing,
  purokList,
  isLeader,
  leaderPurokId,
  onClose,
  onSave,
}: {
  open: boolean;
  editing: PurokActivity | null;
  purokList: Purok[];
  isLeader: boolean;
  leaderPurokId: number | null;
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
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/60 px-4 py-8 backdrop-blur-sm" onClick={onClose} onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }} role="dialog" aria-modal="true" aria-label={editing ? 'Edit activity' : 'Add activity'}>
      <form key={editing?.id ?? 'new'} onSubmit={onSave} className="w-full max-w-xl rounded-3xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-xl font-black text-slate-900">{editing ? 'Edit Activity' : 'New Activity'}</h2>
          <button type="button" onClick={onClose} className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M6 6 18 18M18 6 6 18" /></svg>
          </button>
        </div>

        <div className="grid gap-5 px-6 py-6">
          <div className="grid gap-1.5">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Title</label>
            <input name="title" required defaultValue={editing?.title ?? ''} placeholder="e.g. Monthly Meeting June 2026" className="input" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Activity Type</label>
              <select name="activity_type" required defaultValue={editing?.activity_type ?? 'meeting'} className="input">
                {ACTIVITY_TYPES.map((t) => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
              </select>
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Purok</label>
              <select name="purok_id" required value={String(leaderPurokId ?? editing?.purok_id ?? '')} onChange={(e) => { if (!isLeader) e.currentTarget.value = e.target.value; }} className="input normal-case tracking-normal" disabled={isLeader}>
                <option value="">Select purok...</option>
                {purokList.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Activity Date</label>
              <input name="activity_date" type="date" required defaultValue={editing?.activity_date?.split('T')[0] ?? ''} className="input" />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Penalty Amount (₱)</label>
              <input name="penalty_amount" type="number" min="0" step="0.01" required defaultValue={editing?.penalty_amount ?? 50} className="input" />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Time Start</label>
              <input name="time_start" type="time" required defaultValue={editing?.time_start?.slice(0, 5) ?? '08:00'} className="input" />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Time End</label>
              <input name="time_end" type="time" required defaultValue={editing?.time_end?.slice(0, 5) ?? '11:00'} className="input" />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 px-6 py-4">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" className="btn-primary">{editing ? 'Update' : 'Add'} Activity</button>
        </div>
      </form>
    </div>
  );
}

export default function PurokActivities() {
  const [activities, setActivities] = useState<PurokActivity[]>([]);
  const [editing, setEditing] = useState<PurokActivity | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<PurokActivity | null>(null);
  const [purokList, setPurokList] = useState<Purok[]>([]);
  const [leaderPurokId, setLeaderPurokId] = useState<number | null>(null);
  const [isLeader, setIsLeader] = useState(false);

  useEffect(() => {
    if (!supabase) { void loadPuroks().then(() => load()); return; }
    async function init() {
      await loadPuroks();
      const { data: session } = await supabase!.auth.getSession();
      if (session.session) {
        const { data: admin } = await supabase!
          .from('admin_users')
          .select('role, purok_id')
          .or(`user_id.eq.${session.session.user.id},email.eq.${session.session.user.email}`)
          .maybeSingle();
        if (admin?.role === 'purok_leader' && admin.purok_id) {
          setLeaderPurokId(admin.purok_id);
          setIsLeader(true);
        }
      }
      await load();
    }
    void init();
  }, []);

  useRealtime('purok_activities', useCallback(() => { void load(); }, []));

  async function loadPuroks() {
    if (!supabase) return;
    const { data } = await supabase.from('puroks').select('*').order('id');
    setPurokList((data ?? []) as Purok[]);
  }

  async function load() {
    if (!supabase) return;
    setLoading(true);
    let query: any = supabase.from('purok_activities').select('*, puroks(name)').order('activity_date', { ascending: false }).limit(100);
    if (leaderPurokId) query = query.eq('purok_id', leaderPurokId);
    const { data, error: fetchError } = await query;
    if (fetchError) setError(fetchError.message);
    setActivities((data ?? []) as PurokActivity[]);
    setLoading(false);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setError(''); setNotice('');
    const formElement = event.currentTarget;
    const fd = new FormData(formElement);
    const purok_id = leaderPurokId || Number(fd.get('purok_id')) || null;

    const payload = {
      title: String(fd.get('title')),
      activity_type: String(fd.get('activity_type')) as 'meeting' | 'pahina',
      purok_id,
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
    setModalOpen(false);
    formElement.reset();
    await load();
  }

  async function remove() {
    if (!supabase || !deleteTarget) return;
    const { error: deleteError } = await supabase.from('purok_activities').delete().eq('id', deleteTarget.id);
    if (deleteError) { setError(deleteError.message); return; }
    setDeleteTarget(null);
    setNotice('Activity deleted.');
    await load();
  }

  function openAddModal() {
    setEditing(null);
    setModalOpen(true);
  }

  function openEditModal(activity: PurokActivity) {
    setEditing(activity);
    setModalOpen(true);
  }

  function closeModal() {
    setEditing(null);
    setModalOpen(false);
  }

  return (
    <AdminPageShell title="Purok Activities">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}

      <ActivityStats activities={activities} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {isLeader ? (
            <span className="rounded-full bg-sky-50 px-3 py-1.5 text-sm font-black uppercase tracking-[0.1em] text-sky-800 ring-1 ring-sky-200">{purokList.find((p) => p.id === leaderPurokId)?.name}</span>
          ) : null}
        </div>
        <button type="button" onClick={openAddModal} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-sky-800 px-5 py-3 text-sm font-black text-white transition-colors duration-200 hover:bg-sky-900">
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M12 5v14m7-7H5" /></svg>
          Add Activity
        </button>
      </div>

      {loading ? <LoadingSpinner label="Loading activities" /> : activities.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 px-6 py-16 text-center">
          <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.4"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2" /></svg>
          </span>
          <p className="mt-4 text-lg font-black text-slate-950">No activities yet</p>
          <p className="mt-1 text-sm text-slate-500">Click "Add Activity" to create the first one.</p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {activities.map((item) => (
            <ActivityCard
              key={item.id}
              activity={item}
              onEdit={() => openEditModal(item)}
              onDelete={() => setDeleteTarget(item)}
            />
          ))}
        </div>
      )}

      <ActivityFormModal
        open={modalOpen}
        editing={editing}
        purokList={purokList}
        isLeader={isLeader}
        leaderPurokId={leaderPurokId}
        onClose={closeModal}
        onSave={save}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Activity?"
        message={`Remove "${deleteTarget?.title ?? 'this activity'}"? This cannot be undone.`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={remove}
      />
    </AdminPageShell>
  );
}
*/
