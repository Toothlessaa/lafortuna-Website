import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { ACHIEVEMENT_CATEGORIES } from '../data';
import { achievementPhotosBucket, supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { Achievement, AchievementCategory } from '../types';

export default function AdminAchievements() {
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [editing, setEditing] = useState<Achievement | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Achievement | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);

  useEffect(() => {
    void load();
  }, []);

  useRealtime('achievements', useCallback(() => { void load(); }, []));

  async function load() {
    if (!supabase) return;
    setLoading(true);
    const { data, error: fetchError } = await supabase.from('achievements').select('*').order('sort_order', { ascending: true }).limit(100);
    if (fetchError) setError(fetchError.message);
    setAchievements((data ?? []) as Achievement[]);
    setLoading(false);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setError('');
    setNotice('');

    const fd = new FormData(event.currentTarget);
    let photo_url = editing?.photo_url ?? null;

    if (photoFile) {
      const safeName = photoFile.name.replace(/[^a-zA-Z0-9._-]/g, '-');
      const path = `${Date.now()}-${safeName}`;
      const { error: upErr } = await supabase.storage.from(achievementPhotosBucket).upload(path, photoFile, { contentType: photoFile.type, upsert: false });
      if (upErr) { setError(`Photo upload failed: ${upErr.message}`); return; }
      const { data: pub } = supabase.storage.from(achievementPhotosBucket).getPublicUrl(path);
      photo_url = pub.publicUrl;
    }

    const payload = {
      full_name: String(fd.get('full_name')),
      category: String(fd.get('category')) as AchievementCategory,
      achievement: String(fd.get('achievement')),
      year: String(fd.get('year') || '') || null,
      photo_url,
      sort_order: Number(fd.get('sort_order') || 0),
    };

    const result = editing
      ? await supabase.from('achievements').update(payload).eq('id', editing.id)
      : await supabase.from('achievements').insert(payload);
    if (result.error) { setError(result.error.message); return; }
    setNotice(editing ? 'Achievement updated.' : 'Achievement added.');
    setEditing(null);
    setPhotoFile(null);
    event.currentTarget.reset();
    await load();
  }

  async function remove() {
    if (!supabase || !deleteTarget) return;
    const { error: delErr } = await supabase.from('achievements').delete().eq('id', deleteTarget.id);
    if (delErr) { setError(delErr.message); return; }
    setDeleteTarget(null);
    setAchievements((items) => items.filter((a) => a.id !== deleteTarget.id));
    setNotice('Achievement deleted.');
  }

  return (
    <AdminPageShell title="Achievement Wall">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}

      <form key={editing?.id ?? 'new'} onSubmit={save} className="card grid gap-3">
        <h2 className="text-xl font-black">{editing ? 'Edit Achievement' : 'Add Achievement'}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <input name="full_name" required defaultValue={editing?.full_name ?? ''} placeholder="Full name" className="input" />
          <select name="category" required defaultValue={editing?.category ?? 'Student'} className="input">
            {ACHIEVEMENT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <textarea name="achievement" required rows={3} defaultValue={editing?.achievement ?? ''} placeholder="Achievement description" className="input" />
        <div className="grid gap-3 sm:grid-cols-3">
          <input name="year" defaultValue={editing?.year ?? new Date().getFullYear()} placeholder="Year" className="input" />
          <input name="sort_order" type="number" defaultValue={editing?.sort_order ?? 0} placeholder="Sort order" className="input" />
          <div className="grid gap-1">
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
              className="block w-full rounded-lg border border-[var(--border-line)] bg-white px-3 py-2 text-sm text-slate-700 file:mr-4 file:rounded-lg file:border-0 file:bg-sky-50 file:px-4 file:py-2 file:text-sm file:font-bold file:text-sky-800"
            />
            {editing?.photo_url && !photoFile ? <p className="text-xs text-slate-500">Existing photo will be kept.</p> : null}
            {photoFile ? <p className="text-xs text-slate-500">New photo: {photoFile.name}</p> : null}
          </div>
        </div>
        <div className="flex gap-3">
          <button className="btn-primary" type="submit">{editing ? 'Update' : 'Add Achievement'}</button>
          {editing ? <button type="button" onClick={() => { setEditing(null); setPhotoFile(null); }} className="btn-secondary">Cancel</button> : null}
        </div>
      </form>

      <section className="card grid gap-4">
        <h2 className="text-xl font-black">Achievement List ({achievements.length})</h2>
        {loading ? <LoadingSpinner label="Loading achievements" /> : achievements.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-600">No achievements added yet.</p>
        ) : (
          <div className="grid gap-3">
            {achievements.map((item) => (
              <div key={item.id} className="flex flex-wrap items-start gap-3 rounded-xl border border-[var(--border-line)] bg-[var(--surface-subtle)] p-3 sm:flex-nowrap">
                {item.photo_url ? (
                  <img src={item.photo_url} alt={item.full_name} className="h-14 w-14 shrink-0 rounded-full object-cover ring-2 ring-white shadow-sm" />
                ) : (
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-gradient-to-br from-sky-100 to-emerald-100 font-serif font-bold text-[var(--civic-blue)] ring-2 ring-white shadow-sm">{item.full_name.charAt(0)}</span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold text-slate-950">{item.full_name}</p>
                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.14em] text-amber-800 ring-1 ring-amber-200">{item.category}</span>
                    {item.year ? <span className="text-xs text-slate-500">{item.year}</span> : null}
                  </div>
                  <p className="mt-1 text-sm text-slate-600">{item.achievement}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button type="button" onClick={() => { setEditing(item); setPhotoFile(null); }} className="rounded-lg bg-sky-100 px-3 py-2 text-xs font-black text-sky-800 transition-colors duration-200 hover:bg-sky-200">Edit</button>
                  <button type="button" onClick={() => setDeleteTarget(item)} className="rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-700 transition-colors duration-200 hover:bg-red-100">Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete Achievement?" message={`Remove ${deleteTarget?.full_name ?? 'this achievement'}? This cannot be undone.`} confirmLabel="Delete" onCancel={() => setDeleteTarget(null)} onConfirm={remove} />
    </AdminPageShell>
  );
}
