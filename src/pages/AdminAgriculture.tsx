import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { agricultureImagesBucket, supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { AgriculturalPost } from '../types';

export default function AdminAgriculture() {
  const [posts, setPosts] = useState<AgriculturalPost[]>([]);
  const [editing, setEditing] = useState<AgriculturalPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<AgriculturalPost | null>(null);
  const [search, setSearch] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageFileName, setImageFileName] = useState('');

  useEffect(() => {
    void load();
  }, []);

  useRealtime('agricultural_posts', useCallback(() => { void load(); }, []));

  async function load() {
    if (!supabase) return;
    setLoading(true);
    const { data, error: fetchError } = await supabase.from('agricultural_posts').select('*').order('created_at', { ascending: false }).limit(100);
    if (fetchError) setError(fetchError.message);
    setPosts((data ?? []) as AgriculturalPost[]);
    setLoading(false);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setError('');
    setNotice('');
    const formElement = event.currentTarget;
    const fd = new FormData(formElement);
    let imageUrl = editing?.image_url || null;

    if (imageFile) {
      const safeName = imageFile.name.replace(/[^a-zA-Z0-9._-]/g, '-');
      const filePath = `${Date.now()}-${safeName}`;
      const { error: uploadError } = await supabase.storage.from(agricultureImagesBucket).upload(filePath, imageFile, { upsert: false });
      if (uploadError) { setError(`Image upload failed: ${uploadError.message}`); return; }
      const { data: pub } = supabase.storage.from(agricultureImagesBucket).getPublicUrl(filePath);
      imageUrl = pub.publicUrl;
    }

    const payload = {
      title: String(fd.get('title')),
      category: String(fd.get('category')),
      content: String(fd.get('content')),
      author: String(fd.get('author') || '') || null,
      image_url: imageUrl,
      updated_at: new Date().toISOString(),
    };

    const result = editing
      ? await supabase.from('agricultural_posts').update(payload).eq('id', editing.id)
      : await supabase.from('agricultural_posts').insert(payload);
    if (result.error) { setError(result.error.message); return; }
    setNotice(editing ? 'Guide updated successfully.' : 'Guide added successfully.');
    setEditing(null);
    setImageFile(null);
    setImageFileName('');
    formElement.reset();
    await load();
  }

  async function remove() {
    if (!supabase || !deleteTarget) return;
    const { error: deleteError } = await supabase.from('agricultural_posts').delete().eq('id', deleteTarget.id);
    if (deleteError) { setError(deleteError.message); return; }
    setDeleteTarget(null);
    setNotice('Guide deleted successfully.');
    await load();
  }

  const filtered = search
    ? posts.filter((p) => p.title.toLowerCase().includes(search.toLowerCase()) || p.category.toLowerCase().includes(search.toLowerCase()))
    : posts;

  return (
    <AdminPageShell title="Agriculture">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}
      <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <form key={editing?.id ?? 'new-agri'} onSubmit={save} className="card grid gap-3">
          <h2 className="text-xl font-black">{editing ? 'Edit Guide' : 'Add Guide'}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Title</label>
              <input name="title" required defaultValue={editing?.title ?? ''} placeholder="Guide title" className="input" />
            </div>
            <div className="grid gap-1">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Category</label>
              <input name="category" required defaultValue={editing?.category ?? ''} placeholder="e.g. Farming Tips" className="input" />
            </div>
          </div>
          <div className="grid gap-1">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Author (optional)</label>
            <input name="author" defaultValue={editing?.author ?? ''} placeholder="e.g. MAO Office" className="input" />
          </div>
          <div className="grid gap-1">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Content</label>
            <textarea name="content" required defaultValue={editing?.content ?? ''} placeholder="Write the guide content here..." rows={8} className="input" />
          </div>
          <div className="grid gap-2">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Image (optional)</label>
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center transition-colors duration-200 hover:border-emerald-300 hover:bg-emerald-50">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-emerald-100 text-emerald-800">
                <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" /></svg>
              </span>
              <span className="text-sm font-black text-emerald-800">{imageFileName || 'Choose a file from your device'}</span>
              <span className="text-xs text-slate-500">JPG, PNG, or WEBP</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { const f = e.target.files?.[0] ?? null; setImageFile(f); setImageFileName(f?.name ?? ''); }} className="sr-only" />
            </label>
            {editing?.image_url && !imageFile ? <p className="text-xs text-slate-500">Current image will be kept.</p> : null}
          </div>
          <button className="btn-primary" type="submit">{editing ? 'Update Guide' : 'Add Guide'}</button>
          {editing ? <button type="button" onClick={() => { setEditing(null); setImageFile(null); setImageFileName(''); }} className="btn-secondary">Cancel Edit</button> : null}
        </form>
        <div className="card">
          <h2 className="text-xl font-black">Guides ({posts.length})</h2>
          <input type="search" placeholder="Search by title or category..." value={search} onChange={(e) => setSearch(e.target.value)} className="input mt-3" />
          {loading ? <LoadingSpinner label="Loading guides" /> : filtered.length === 0 ? (
            <p className="mt-5 text-sm text-slate-500">{search ? 'No guides match your search.' : 'No guides yet. Add one using the form.'}</p>
          ) : (
            <div className="mt-5 grid gap-3">
              {filtered.map((item) => (
                <div key={item.id} className="rounded-lg border border-slate-200 bg-white p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900">{item.title}</p>
                      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-black text-emerald-700">{item.category}</span>
                        {item.author ? <span>{item.author}</span> : null}
                      </div>
                      <p className="mt-2 line-clamp-2 text-sm text-slate-600">{item.content}</p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button className="btn-secondary py-2 text-xs" onClick={() => { setEditing(item); setImageFile(null); setImageFileName(''); }}>Edit</button>
                      <button className="rounded-lg bg-red-50 px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-100" onClick={() => setDeleteTarget(item)}>Delete</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete Guide?" message={`This will permanently delete "${deleteTarget?.title ?? 'this guide'}".`} confirmLabel="Delete" onCancel={() => setDeleteTarget(null)} onConfirm={remove} />
    </AdminPageShell>
  );
}
