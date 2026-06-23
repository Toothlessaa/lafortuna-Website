import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { Ordinance } from '../types';

export default function AdminOrdinances() {
  const [ordinances, setOrdinances] = useState<Ordinance[]>([]);
  const [editing, setEditing] = useState<Ordinance | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Ordinance | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    void load();
  }, []);

  useRealtime('ordinances', useCallback(() => { void load(); }, []));

  async function load() {
    if (!supabase) return;
    setLoading(true);
    const { data, error: fetchError } = await supabase.from('ordinances').select('*').order('title', { ascending: true }).limit(100);
    if (fetchError) setError(fetchError.message);
    setOrdinances((data ?? []) as Ordinance[]);
    setLoading(false);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setError('');
    setNotice('');

    const fd = new FormData(event.currentTarget);
    const payload = {
      title: String(fd.get('title')),
      content: String(fd.get('content')),
      category: String(fd.get('category') || 'General') || null,
      updated_at: new Date().toISOString(),
    };

    const result = editing
      ? await supabase.from('ordinances').update(payload).eq('id', editing.id)
      : await supabase.from('ordinances').insert(payload);
    if (result.error) { setError(result.error.message); return; }
    setNotice(editing ? 'Ordinance updated.' : 'Ordinance added.');
    setEditing(null);
    event.currentTarget.reset();
    await load();
  }

  async function remove() {
    if (!supabase || !deleteTarget) return;
    const { error: delErr } = await supabase.from('ordinances').delete().eq('id', deleteTarget.id);
    if (delErr) { setError(delErr.message); return; }
    setDeleteTarget(null);
    setOrdinances((items) => items.filter((o) => o.id !== deleteTarget.id));
    setNotice('Ordinance deleted.');
  }

  const filtered = ordinances.filter((o) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return o.title.toLowerCase().includes(q) || o.content.toLowerCase().includes(q) || (o.category ?? '').toLowerCase().includes(q);
  });

  return (
    <AdminPageShell title="Barangay Ordinances">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}

      <form key={editing?.id ?? 'new'} onSubmit={save} className="card grid gap-3">
        <h2 className="text-xl font-black">{editing ? 'Edit Ordinance' : 'Add Ordinance'}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <input name="title" required defaultValue={editing?.title ?? ''} placeholder="Ordinance title" className="input" />
          <input name="category" defaultValue={editing?.category ?? 'General'} placeholder="Category (e.g. Peace and Order)" className="input" />
        </div>
        <textarea name="content" required rows={10} defaultValue={editing?.content ?? ''} placeholder="Paste the full ordinance text here. The AI will search through this content to answer resident questions." className="input font-mono text-xs leading-6" />
        <div className="flex gap-3">
          <button className="btn-primary" type="submit">{editing ? 'Update' : 'Add Ordinance'}</button>
          {editing ? <button type="button" onClick={() => setEditing(null)} className="btn-secondary">Cancel</button> : null}
        </div>
      </form>

      <section className="card overflow-x-auto">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h2 className="text-xl font-black">Ordinance List ({ordinances.length})</h2>
          <label className="grid gap-1 text-xs font-black uppercase tracking-[0.16em] text-slate-500">
            <span>Search</span>
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search title or content..." className="input min-h-11 w-full min-w-[240px] py-2 text-sm normal-case tracking-normal" />
          </label>
        </div>
        {loading ? <LoadingSpinner label="Loading ordinances" /> : filtered.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-600">{search ? 'No ordinances match your search.' : 'No ordinances added yet.'}</p>
        ) : (
          <div className="mt-4 grid gap-3">
            {filtered.map((item) => (
              <div key={item.id} className="rounded-xl border border-[var(--border-line)] bg-[var(--surface-subtle)] p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-slate-950">{item.title}</p>
                      {item.category ? (
                        <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.14em] text-sky-800 ring-1 ring-sky-200">{item.category}</span>
                      ) : null}
                    </div>
                    <p className="mt-2 line-clamp-3 whitespace-pre-wrap text-sm leading-6 text-slate-600">{item.content}</p>
                    <p className="mt-2 text-xs text-slate-500">Updated {new Date(item.updated_at ?? item.created_at).toLocaleString()}</p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button type="button" onClick={() => setEditing(item)} className="rounded-lg bg-sky-100 px-3 py-2 text-xs font-black text-sky-800 transition-colors duration-200 hover:bg-sky-200">Edit</button>
                    <button type="button" onClick={() => setDeleteTarget(item)} className="rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-700 transition-colors duration-200 hover:bg-red-100">Delete</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete Ordinance?" message={`Remove ${deleteTarget?.title ?? 'this ordinance'}? The AI will no longer reference it.`} confirmLabel="Delete" onCancel={() => setDeleteTarget(null)} onConfirm={remove} />
    </AdminPageShell>
  );
}
