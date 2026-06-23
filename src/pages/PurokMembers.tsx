import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { PurokMember } from '../types';

export default function PurokMembers() {
  const [members, setMembers] = useState<PurokMember[]>([]);
  const [editing, setEditing] = useState<PurokMember | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<PurokMember | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    void load();
  }, []);

  useRealtime('purok_members', useCallback(() => { void load(); }, []));

  async function load() {
    if (!supabase) return;
    setLoading(true);
    const { data, error: fetchError } = await supabase.from('purok_members').select('*').order('full_name', { ascending: true }).limit(200);
    if (fetchError) setError(fetchError.message);
    setMembers((data ?? []) as PurokMember[]);
    setLoading(false);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setError('');
    setNotice('');

    const fd = new FormData(event.currentTarget);
    const payload = {
      full_name: String(fd.get('full_name')),
      purok: String(fd.get('purok')),
      contact_number: String(fd.get('contact_number') || '') || null,
      is_active: fd.get('is_active') === 'on',
    };

    const result = editing
      ? await supabase.from('purok_members').update(payload).eq('id', editing.id)
      : await supabase.from('purok_members').insert(payload);
    if (result.error) { setError(result.error.message); return; }
    setNotice(editing ? 'Member updated.' : 'Member added.');
    setEditing(null);
    event.currentTarget.reset();
    await load();
  }

  async function remove() {
    if (!supabase || !deleteTarget) return;
    const { error: delErr } = await supabase.from('purok_members').delete().eq('id', deleteTarget.id);
    if (delErr) { setError(delErr.message); return; }
    setDeleteTarget(null);
    setMembers((items) => items.filter((m) => m.id !== deleteTarget.id));
    setNotice('Member deleted.');
  }

  const filtered = members.filter(
    (m) =>
      m.full_name.toLowerCase().includes(search.toLowerCase()) ||
      m.purok.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <AdminPageShell title="Purok Members">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}

      <form key={editing?.id ?? 'new'} onSubmit={save} className="card grid gap-3">
        <h2 className="text-xl font-black">{editing ? 'Edit Member' : 'Add Member'}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <input name="full_name" required defaultValue={editing?.full_name ?? ''} placeholder="Full name" className="input" />
          <input name="purok" required defaultValue={editing?.purok ?? ''} placeholder="Purok" className="input" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <input name="contact_number" defaultValue={editing?.contact_number ?? ''} placeholder="Contact number (optional)" className="input" />
          <label className="flex items-center gap-3 text-sm font-bold text-slate-800">
            <input name="is_active" type="checkbox" defaultChecked={editing?.is_active ?? true} className="h-4 w-4" />
            Active member
          </label>
        </div>
        <div className="flex gap-3">
          <button className="btn-primary" type="submit">{editing ? 'Update' : 'Add Member'}</button>
          {editing ? <button type="button" onClick={() => setEditing(null)} className="btn-secondary">Cancel</button> : null}
        </div>
      </form>

      <section className="card grid gap-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h2 className="text-xl font-black">Member List ({filtered.length})</h2>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or purok..."
            className="input max-w-xs"
          />
        </div>
        {loading ? <LoadingSpinner label="Loading members" /> : filtered.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-600">{search ? 'No members match your search.' : 'No members added yet.'}</p>
        ) : (
          <div className="grid gap-3">
            {filtered.map((item) => (
              <div key={item.id} className="flex flex-wrap items-start gap-3 rounded-xl border border-[var(--border-line)] bg-[var(--surface-subtle)] p-3 sm:flex-nowrap">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold text-slate-950">{item.full_name}</p>
                    <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.14em] text-sky-800 ring-1 ring-sky-200">{item.purok}</span>
                    {item.is_active ? (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">Active</span>
                    ) : (
                      <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-700 ring-1 ring-red-200">Inactive</span>
                    )}
                  </div>
                  {item.contact_number ? <p className="mt-1 text-sm text-slate-500">{item.contact_number}</p> : null}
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

      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete Member?" message={`Remove ${deleteTarget?.full_name ?? 'this member'}? This cannot be undone.`} confirmLabel="Delete" onCancel={() => setDeleteTarget(null)} onConfirm={remove} />
    </AdminPageShell>
  );
}
