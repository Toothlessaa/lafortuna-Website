import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { projectImagesBucket, supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { BarangayProject } from '../types';

const PROJECT_STATUSES = ['Completed', 'Ongoing', 'Upcoming'] as const;

export default function AdminProjects() {
  const [projects, setProjects] = useState<BarangayProject[]>([]);
  const [editing, setEditing] = useState<BarangayProject | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<BarangayProject | null>(null);
  const [search, setSearch] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageFileName, setImageFileName] = useState('');

  useEffect(() => {
    void load();
  }, []);

  useRealtime('projects', useCallback(() => { void load(); }, []));

  async function load() {
    if (!supabase) return;
    setLoading(true);
    const { data, error: fetchError } = await supabase.from('projects').select('*').order('created_at', { ascending: false }).limit(100);
    if (fetchError) setError(fetchError.message);
    setProjects((data ?? []) as BarangayProject[]);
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
      const { error: uploadError } = await supabase.storage.from(projectImagesBucket).upload(filePath, imageFile, { upsert: false });
      if (uploadError) { setError(`Image upload failed: ${uploadError.message}`); return; }
      const { data: pub } = supabase.storage.from(projectImagesBucket).getPublicUrl(filePath);
      imageUrl = pub.publicUrl;
    }

    const payload = {
      title: String(fd.get('title')),
      category: String(fd.get('category')),
      description: String(fd.get('description')),
      year: String(fd.get('year')),
      status: String(fd.get('status')),
      image_url: imageUrl,
      updated_at: new Date().toISOString(),
    };
    const result = editing
      ? await supabase.from('projects').update(payload).eq('id', editing.id)
      : await supabase.from('projects').insert(payload);
    if (result.error) { setError(result.error.message); return; }
    setNotice(editing ? 'Project updated successfully.' : 'Project added successfully.');
    setEditing(null);
    setImageFile(null);
    setImageFileName('');
    formElement.reset();
    await load();
  }

  async function remove() {
    if (!supabase || !deleteTarget) return;
    const { error: deleteError } = await supabase.from('projects').delete().eq('id', deleteTarget.id);
    if (deleteError) { setError(deleteError.message); return; }
    setDeleteTarget(null);
    setNotice('Project deleted successfully.');
    await load();
  }

  const filtered = search
    ? projects.filter((p) => p.title.toLowerCase().includes(search.toLowerCase()) || p.category.toLowerCase().includes(search.toLowerCase()))
    : projects;

  return (
    <AdminPageShell title="Barangay Projects">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}
      <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <form key={editing?.id ?? 'new-project'} onSubmit={save} className="card grid gap-3">
          <h2 className="text-xl font-black">{editing ? 'Edit Project' : 'Add Project'}</h2>
          <div className="grid gap-1">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Title</label>
            <input name="title" required defaultValue={editing?.title ?? ''} placeholder="Project title" className="input" />
          </div>
          <div className="grid gap-1">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Category</label>
            <input name="category" required defaultValue={editing?.category ?? ''} placeholder="e.g. Infrastructure, Safety" className="input" />
          </div>
          <div className="grid gap-1">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Year</label>
            <input name="year" required defaultValue={editing?.year ?? ''} placeholder="e.g. 2025" className="input" />
          </div>
          <div className="grid gap-1">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Status</label>
            <select name="status" required defaultValue={editing?.status ?? 'Ongoing'} className="input">
              {PROJECT_STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="grid gap-2">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Image (optional)</label>
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center transition-colors duration-200 hover:border-sky-300 hover:bg-sky-50">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-sky-100 text-sky-800">
                <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" /></svg>
              </span>
              <span className="text-sm font-black text-sky-800">{imageFileName || 'Choose a file from your device'}</span>
              <span className="text-xs text-slate-500">JPG, PNG, or WEBP</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  setImageFile(file);
                  setImageFileName(file?.name ?? '');
                }}
                className="sr-only"
              />
            </label>
            {editing?.image_url && !imageFile ? <p className="text-xs text-slate-500">Current: {editing.image_url.split('/').pop()}</p> : null}
          </div>
          <div className="grid gap-1">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Description</label>
            <textarea name="description" required defaultValue={editing?.description ?? ''} placeholder="Project description" rows={4} className="input" />
          </div>
          <button className="btn-primary" type="submit">{editing ? 'Update Project' : 'Add Project'}</button>
          {editing ? <button type="button" onClick={() => setEditing(null)} className="btn-secondary">Cancel Edit</button> : null}
        </form>
        <div className="card">
          <h2 className="text-xl font-black">Projects ({projects.length})</h2>
          <input
            type="search"
            placeholder="Search by title or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input mt-3"
          />
          {loading ? <LoadingSpinner label="Loading projects" /> : filtered.length === 0 ? (
            <p className="mt-5 text-sm text-slate-500">{search ? 'No projects match your search.' : 'No projects yet. Add one using the form.'}</p>
          ) : (
            <div className="mt-5 grid gap-3">
              {filtered.map((item) => (
                <div key={item.id} className="rounded-lg border border-slate-200 bg-white p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900">{item.title}</p>
                      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span>{item.category}</span>
                        <span>{item.year}</span>
                        <span className={item.status === 'Completed' ? 'text-emerald-700' : item.status === 'Ongoing' ? 'text-amber-700' : 'text-sky-700'}>
                          {item.status}
                        </span>
                      </div>
                      <p className="mt-2 line-clamp-2 text-sm text-slate-600">{item.description}</p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button className="btn-secondary py-2 text-xs" onClick={() => setEditing(item)}>Edit</button>
                      <button className="rounded-lg bg-red-50 px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-100" onClick={() => setDeleteTarget(item)}>Delete</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Project?"
        message={`This will permanently delete "${deleteTarget?.title ?? 'this project'}". This action cannot be undone.`}
        confirmLabel="Delete Project"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={remove}
      />
    </AdminPageShell>
  );
}
