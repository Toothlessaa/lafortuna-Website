import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { Purok, PurokMember } from '../types';

function MemberStats({ members, isLeader, purokName }: { members: PurokMember[]; isLeader: boolean; purokName: string }) {
  const total = members.length;
  const purokNames = [...new Set(members.map((m) => m.puroks?.name ?? '').filter(Boolean))].sort();

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      <div className="card text-center">
        <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">
          {isLeader ? `${purokName} Members` : 'Total Members'}
        </p>
        <p className="mt-2 font-serif text-3xl font-bold text-slate-950">{total}</p>
      </div>
      {isLeader ? null : purokNames.map((name) => {
        const count = members.filter((m) => m.puroks?.name === name).length;
        return (
          <div key={name} className="card text-center">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">{name}</p>
            <p className="mt-2 font-serif text-3xl font-bold text-sky-700">{count}</p>
          </div>
        );
      })}
    </div>
  );
}

function MemberRow({
  member,
  index,
  onEdit,
  onDelete,
}: {
  member: PurokMember;
  index: number;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <tr className="border-b border-slate-100 transition-colors hover:bg-sky-50/50">
      <td className="px-4 py-3 text-center font-mono text-xs text-slate-400">{index + 1}</td>
      <td className="px-4 py-3">
        <p className="font-bold text-slate-900">{member.full_name}</p>
      </td>
      <td className="hidden px-4 py-3 sm:table-cell">
        <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide ring-1 ring-sky-200 text-sky-800">{member.puroks?.name ?? '—'}</span>
      </td>
      <td className="hidden px-4 py-3 sm:table-cell">
        {member.contact_number || <span className="text-slate-300">—</span>}
      </td>
      <td className="px-4 py-3 text-center">
        {member.is_active ? (
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide ring-1 ring-emerald-200 text-emerald-800">Active</span>
        ) : (
          <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-[10px] font-bold text-red-700 ring-1 ring-red-200">Inactive</span>
        )}
      </td>
      <td className="px-4 py-3 text-center">
        <div className="flex items-center justify-center gap-2">
          <button type="button" onClick={onEdit} className="rounded-lg bg-sky-100 px-3 py-1.5 text-xs font-black text-sky-800 transition-colors duration-200 hover:bg-sky-200">
            Edit
          </button>
          <button type="button" onClick={onDelete} className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 transition-colors duration-200 hover:bg-red-100">
            Delete
          </button>
        </div>
      </td>
    </tr>
  );
}

function MemberFormModal({
  open,
  editing,
  purokList,
  isLeader,
  leaderPurokId,
  onClose,
  onSave,
}: {
  open: boolean;
  editing: PurokMember | null;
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

  const selectedId = leaderPurokId ?? editing?.purok_id ?? '';

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/60 px-4 py-8 backdrop-blur-sm" onClick={onClose} onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }} role="dialog" aria-modal="true" aria-label={editing ? 'Edit member' : 'Add member'}>
      <form key={editing?.id ?? 'new'} onSubmit={onSave} className="w-full max-w-xl rounded-3xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-xl font-black text-slate-900">{editing ? 'Edit Member' : 'New Member'}</h2>
          <button type="button" onClick={onClose} className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M6 6 18 18M18 6 6 18" /></svg>
          </button>
        </div>

        <div className="grid gap-5 px-6 py-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">First Name</label>
              <input name="first_name" required defaultValue={editing?.first_name ?? ''} placeholder="First name" className="input" />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Middle Name</label>
              <input name="middle_name" defaultValue={editing?.middle_name ?? ''} placeholder="Optional" className="input" />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Last Name</label>
              <input name="last_name" required defaultValue={editing?.last_name ?? ''} placeholder="Last name" className="input" />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Purok</label>
              <select name="purok_id" required value={String(selectedId)} disabled={isLeader} className="input normal-case tracking-normal">
                <option value="">Select purok...</option>
                {purokList.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Contact Number</label>
              <input name="contact_number" defaultValue={editing?.contact_number ?? ''} placeholder="Optional" className="input" />
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
            <input type="checkbox" name="is_active" defaultChecked={editing?.is_active ?? true} id="is-active" className="h-5 w-5 rounded border-slate-300 text-sky-700 focus:ring-sky-500" />
            <label htmlFor="is-active" className="text-sm font-bold text-slate-700">Active</label>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 px-6 py-4">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" className="btn-primary">{editing ? 'Update' : 'Add'} Member</button>
        </div>
      </form>
    </div>
  );
}

export default function PurokMembers() {
  const [members, setMembers] = useState<PurokMember[]>([]);
  const [editing, setEditing] = useState<PurokMember | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<PurokMember | null>(null);
  const [search, setSearch] = useState('');
  const [purokList, setPurokList] = useState<Purok[]>([]);
  const [leaderPurokId, setLeaderPurokId] = useState<number | null>(null);
  const [isLeader, setIsLeader] = useState(false);

  useEffect(() => {
    if (!supabase) { void loadPuroks().then(() => load()); return; }
    async function init() {
      try {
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
            await load(admin.purok_id);
            return;
          }
        }
        await load();
      } catch (e) {
        setError('Failed to load members: ' + String(e));
      }
    }
    void init();
  }, []);

  useRealtime('purok_members', useCallback(() => { void load(leaderPurokId || undefined); }, [leaderPurokId]));

  async function loadPuroks() {
    if (!supabase) return;
    try {
      const { data, error } = await supabase.from('puroks').select('*').order('id', { ascending: true });
      if (error) console.error('loadPuroks error:', error);
      setPurokList((data ?? []) as Purok[]);
    } catch (e) {
      console.error('loadPuroks catch:', e);
    }
  }

  async function load(purokFilterId?: number) {
    if (!supabase) return;
    setLoading(true);
    try {
      let query = supabase.from('purok_members').select('*, puroks(name)');
      if (purokFilterId) query = query.eq('purok_id', purokFilterId);
      const { data, error: fetchError } = await query.order('full_name', { ascending: true });
      if (fetchError) setError(fetchError.message);
      setMembers((data ?? []) as PurokMember[]);
    } catch (e) {
      setError(String(e));
    }
    setLoading(false);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setError(''); setNotice('');
    const formElement = event.currentTarget;
    const fd = new FormData(formElement);

    const first_name = String(fd.get('first_name'));
    const middle_name = String(fd.get('middle_name') || '') || null;
    const last_name = String(fd.get('last_name'));
    const full_name = middle_name ? `${first_name} ${middle_name} ${last_name}` : `${first_name} ${last_name}`;
    const purok_id = leaderPurokId || Number(fd.get('purok_id')) || null;

    const payload = {
      first_name,
      middle_name,
      last_name,
      full_name,
      purok_id,
      contact_number: String(fd.get('contact_number') || '') || null,
      is_active: fd.get('is_active') === 'on',
    };

    const result = editing
      ? await supabase.from('purok_members').update(payload).eq('id', editing.id)
      : await supabase.from('purok_members').insert(payload);
    if (result.error) { setError(result.error.message); return; }
    setNotice(editing ? 'Member updated.' : 'Member added.');
    setEditing(null);
    setModalOpen(false);
    formElement.reset();
    await load(leaderPurokId || undefined);
  }

  async function remove() {
    if (!supabase || !deleteTarget) return;
    const { error: deleteError } = await supabase.from('purok_members').delete().eq('id', deleteTarget.id);
    if (deleteError) { setError(deleteError.message); return; }
    setDeleteTarget(null);
    setNotice('Member deleted.');
    await load(leaderPurokId || undefined);
  }

  function openAddModal() {
    setEditing(null);
    setModalOpen(true);
  }

  function openEditModal(member: PurokMember) {
    setEditing(member);
    setModalOpen(true);
  }

  function closeModal() {
    setEditing(null);
    setModalOpen(false);
  }

  const filtered = members.filter(
    (m) =>
      m.full_name.toLowerCase().includes(search.toLowerCase()) ||
      (m.puroks?.name ?? '').toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <AdminPageShell title="Purok Members">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}

      <MemberStats members={members} isLeader={isLeader} purokName={purokList.find((p) => p.id === leaderPurokId)?.name ?? ''} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          {isLeader ? (
            <span className="rounded-full bg-sky-50 px-3 py-1.5 text-sm font-black uppercase tracking-[0.1em] text-sky-800 ring-1 ring-sky-200">{purokList.find((p) => p.id === leaderPurokId)?.name}</span>
          ) : null}
          <input
            type="search"
            placeholder="Search by name or purok..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input min-h-11 w-full min-w-[200px] py-2 text-sm sm:w-auto"
          />
        </div>
        <button type="button" onClick={openAddModal} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-sky-800 px-5 py-3 text-sm font-black text-white transition-colors duration-200 hover:bg-sky-900">
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M12 5v14m7-7H5" /></svg>
          Add Member
        </button>
      </div>

      {loading ? <LoadingSpinner label="Loading members" /> : filtered.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 px-6 py-16 text-center">
          <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.4"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2m14-10a4 4 0 1 0 0-8" /></svg>
          </span>
          <p className="mt-4 text-lg font-black text-slate-950">{search ? 'No matches found' : 'No members yet'}</p>
          <p className="mt-1 text-sm text-slate-500">
            {search ? 'Try different search terms.' : 'Click "Add Member" to create the first one.'}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-100 text-xs font-black uppercase tracking-[0.1em] text-slate-600">
                <th className="w-12 px-4 py-3 text-center">#</th>
                <th className="px-4 py-3">Full Name</th>
                <th className="hidden px-4 py-3 sm:table-cell">Purok</th>
                <th className="hidden px-4 py-3 sm:table-cell">Contact</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="w-32 px-4 py-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((item, index) => (
                <MemberRow
                  key={item.id}
                  member={item}
                  index={index}
                  onEdit={() => openEditModal(item)}
                  onDelete={() => setDeleteTarget(item)}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      <MemberFormModal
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
        title="Delete Member?"
        message={`Remove ${deleteTarget?.full_name ?? 'this member'}? This cannot be undone.`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={remove}
      />
    </AdminPageShell>
  );
}
