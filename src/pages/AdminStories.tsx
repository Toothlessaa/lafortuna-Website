import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { agricultureImagesBucket, supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { SuccessStory } from '../types';

export default function AdminStories() {
  const [stories, setStories] = useState<SuccessStory[]>([]);
  const [editing, setEditing] = useState<SuccessStory | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<SuccessStory | null>(null);
  const [search, setSearch] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoFileName, setPhotoFileName] = useState('');

  useEffect(() => {
    void load();
  }, []);

  useRealtime('success_stories', useCallback(() => { void load(); }, []));

  async function load() {
    if (!supabase) return;
    setLoading(true);
    const { data, error: fetchError } = await supabase.from('success_stories').select('*').order('created_at', { ascending: false }).limit(100);
    if (fetchError) setError(fetchError.message);
    setStories((data ?? []) as SuccessStory[]);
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
      const filePath = `${Date.now()}-${safeName}`;
      const { error: uploadError } = await supabase.storage.from(agricultureImagesBucket).upload(filePath, photoFile, { upsert: false });
      if (uploadError) { setError(`Photo upload failed: ${uploadError.message}`); return; }
      const { data: pub } = supabase.storage.from(agricultureImagesBucket).getPublicUrl(filePath);
      photo_url = pub.publicUrl;
    }

    const payload = {
      farmer_name: String(fd.get('farmer_name')),
      story: String(fd.get('story')),
      achievements: String(fd.get('achievements')),
      photo_url,
      is_featured: fd.get('is_featured') === 'on',
      updated_at: new Date().toISOString(),
    };

    const result = editing
      ? await supabase.from('success_stories').update(payload).eq('id', editing.id)
      : await supabase.from('success_stories').insert(payload);
    if (result.error) { setError(result.error.message); return; }
    setNotice(editing ? 'Story updated successfully.' : 'Story added successfully.');
    setEditing(null);
    setPhotoFile(null);
    setPhotoFileName('');
    event.currentTarget.reset();
    await load();
  }

  async function remove() {
    if (!supabase || !deleteTarget) return;
    const { error: deleteError } = await supabase.from('success_stories').delete().eq('id', deleteTarget.id);
    if (deleteError) { setError(deleteError.message); return; }
    setDeleteTarget(null);
    setNotice('Story deleted successfully.');
    await load();
  }

  const filtered = search
    ? stories.filter((s) => s.farmer_name.toLowerCase().includes(search.toLowerCase()))
    : stories;

  return (
    <AdminPageShell title="Success Stories">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}

      <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <form key={editing?.id ?? 'new-story'} onSubmit={save} className="card grid gap-3">
          <h2 className="text-xl font-black">{editing ? 'Edit Story' : 'Add Story'}</h2>
          <div className="grid gap-1">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Farmer Name</label>
            <input name="farmer_name" required defaultValue={editing?.farmer_name ?? ''} placeholder="Farmer's full name" className="input" />
          </div>
          <div className="grid gap-1">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Story</label>
            <textarea name="story" required rows={4} defaultValue={editing?.story ?? ''} placeholder="Share the farmer's story..." className="input" />
          </div>
          <div className="grid gap-1">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Achievements</label>
            <textarea name="achievements" required rows={3} defaultValue={editing?.achievements ?? ''} placeholder="List key achievements..." className="input" />
          </div>
          <div className="grid gap-2">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Photo (optional)</label>
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center transition-colors duration-200 hover:border-emerald-300 hover:bg-emerald-50">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-emerald-100 text-emerald-800">
                <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" /></svg>
              </span>
              <span className="text-sm font-black text-emerald-800">{photoFileName || 'Choose a file from your device'}</span>
              <span className="text-xs text-slate-500">JPG, PNG, or WEBP</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { const f = e.target.files?.[0] ?? null; setPhotoFile(f); setPhotoFileName(f?.name ?? ''); }} className="sr-only" />
            </label>
            {editing?.photo_url && !photoFile ? <p className="text-xs text-slate-500">Current photo will be kept.</p> : null}
          </div>
          <label className="flex items-center gap-2 text-sm font-bold text-slate-700">
            <input type="checkbox" name="is_featured" defaultChecked={editing?.is_featured ?? false} className="h-4 w-4 accent-emerald-700" />
            Featured story
          </label>
          <button className="btn-primary" type="submit">{editing ? 'Update Story' : 'Add Story'}</button>
          {editing ? <button type="button" onClick={() => { setEditing(null); setPhotoFile(null); setPhotoFileName(''); }} className="btn-secondary">Cancel Edit</button> : null}
        </form>

        <div className="card">
          <h2 className="text-xl font-black">Stories ({stories.length})</h2>
          <input type="search" placeholder="Search by farmer name..." value={search} onChange={(e) => setSearch(e.target.value)} className="input mt-3" />
          {loading ? <LoadingSpinner label="Loading stories" /> : filtered.length === 0 ? (
            <p className="mt-5 text-sm text-slate-500">{search ? 'No stories match your search.' : 'No stories yet. Add one using the form.'}</p>
          ) : (
            <div className="mt-5 grid gap-3">
              {filtered.map((item) => (
                <div key={item.id} className="rounded-lg border border-slate-200 bg-white p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-slate-900">{item.farmer_name}</p>
                        {item.is_featured ? <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.14em] text-amber-800 ring-1 ring-amber-200">Featured</span> : null}
                      </div>
                      <p className="mt-1 line-clamp-2 text-sm text-slate-600">{item.story}</p>
                      {item.achievements ? <p className="mt-1 text-xs text-slate-500">Achievements: {item.achievements}</p> : null}
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button className="btn-secondary py-2 text-xs" onClick={() => { setEditing(item); setPhotoFile(null); setPhotoFileName(''); }}>Edit</button>
                      <button className="rounded-lg bg-red-50 px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-100" onClick={() => setDeleteTarget(item)}>Delete</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete Story?" message={`Permanently delete the story for "${deleteTarget?.farmer_name ?? 'this farmer'}"?`} confirmLabel="Delete" onCancel={() => setDeleteTarget(null)} onConfirm={remove} />
    </AdminPageShell>
  );
}
