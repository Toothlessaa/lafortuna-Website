import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { agricultureImagesBucket, supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { SuccessStory } from '../types';

function StoryStats({ stories }: { stories: SuccessStory[] }) {
  const total = stories.length;
  const featured = stories.filter((s) => s.is_featured).length;

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-2">
      {[
        { label: 'Total Stories', value: total, color: 'text-slate-950' },
        { label: 'Featured', value: featured, color: 'text-amber-700' },
      ].map((stat) => (
        <div key={stat.label} className="card text-center">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">{stat.label}</p>
          <p className={`mt-2 font-serif text-3xl font-bold ${stat.color}`}>{stat.value}</p>
        </div>
      ))}
    </div>
  );
}

function StoryCard({
  story,
  onEdit,
  onDelete,
}: {
  story: SuccessStory;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
      {story.photo_url ? (
        <div className="h-44 overflow-hidden">
          <img src={story.photo_url} alt="" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" loading="lazy" />
        </div>
      ) : (
        <div className="flex h-44 items-center justify-center bg-gradient-to-br from-emerald-100 via-amber-50 to-white">
          <svg className="h-16 w-16 text-emerald-800/25" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.3"><path d="M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM12 14c-4.42 0-8 1.79-8 4v2h16v-2c0-2.21-3.58-4-8-4Z" /></svg>
        </div>
      )}

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-start justify-between gap-3">
            <p className="text-base font-black text-slate-900 leading-tight">{story.farmer_name}</p>
            {story.is_featured ? (
              <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide text-amber-800 ring-1 ring-amber-200">Featured</span>
            ) : null}
          </div>
          <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">{story.story}</p>
          {story.achievements ? <p className="mt-2 text-xs font-semibold text-slate-500 line-clamp-2">Achievements: {story.achievements}</p> : null}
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

function StoryFormModal({
  open,
  editing,
  photoFile,
  photoFileName,
  onFileChange,
  onClose,
  onSave,
}: {
  open: boolean;
  editing: SuccessStory | null;
  photoFile: File | null;
  photoFileName: string;
  onFileChange: (file: File | null, name: string) => void;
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
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/60 px-4 py-8 backdrop-blur-sm" onClick={onClose} onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }} role="dialog" aria-modal="true" aria-label={editing ? 'Edit story' : 'Add story'}>
      <form key={editing?.id ?? 'new'} onSubmit={onSave} className="w-full max-w-xl rounded-3xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-xl font-black text-slate-900">{editing ? 'Edit Story' : 'New Story'}</h2>
          <button type="button" onClick={onClose} className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M6 6 18 18M18 6 6 18" /></svg>
          </button>
        </div>

        <div className="grid gap-5 px-6 py-6">
          <div className="grid gap-1.5">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Farmer Name</label>
            <input name="farmer_name" required defaultValue={editing?.farmer_name ?? ''} placeholder="Farmer's full name" className="input" />
          </div>

          <div className="grid gap-1.5">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Story</label>
            <textarea name="story" required rows={4} defaultValue={editing?.story ?? ''} placeholder="Share the farmer's story..." className="input" />
          </div>

          <div className="grid gap-1.5">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Achievements</label>
            <textarea name="achievements" required rows={3} defaultValue={editing?.achievements ?? ''} placeholder="List key achievements..." className="input" />
          </div>

          <div className="grid gap-1.5">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Photo (optional)</label>
            <div className="flex flex-wrap items-start gap-4">
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-5 py-4 transition-colors duration-200 hover:border-emerald-300 hover:bg-emerald-50">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-800">
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" /></svg>
                </span>
                <div>
                  <p className="text-sm font-black text-emerald-800">{photoFileName || 'Choose image'}</p>
                  <p className="text-[10px] text-slate-500">JPG, PNG, WEBP</p>
                </div>
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { const f = e.target.files?.[0] ?? null; onFileChange(f, f?.name ?? ''); }} className="sr-only" />
              </label>
              {editing?.photo_url && !photoFile ? (
                <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white p-2">
                  <div className="h-10 w-10 overflow-hidden rounded-md bg-slate-100">
                    <img src={editing.photo_url} alt="" className="h-full w-full object-cover" />
                  </div>
                  <p className="text-xs text-slate-500">Current</p>
                </div>
              ) : null}
            </div>
          </div>

          <label className="flex items-center gap-3 text-sm font-bold text-slate-800">
            <input name="is_featured" type="checkbox" defaultChecked={editing?.is_featured ?? false} className="h-5 w-5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500" />
            <span>Featured story</span>
          </label>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 px-6 py-4">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" className="btn-primary">{editing ? 'Update' : 'Add'} Story</button>
        </div>
      </form>
    </div>
  );
}

export default function AdminStories() {
  const [stories, setStories] = useState<SuccessStory[]>([]);
  const [editing, setEditing] = useState<SuccessStory | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<SuccessStory | null>(null);
  const [search, setSearch] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoFileName, setPhotoFileName] = useState('');

  useEffect(() => { void load(); }, []);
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
    setError(''); setNotice('');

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
    setNotice(editing ? 'Story updated.' : 'Story added.');
    setEditing(null);
    setModalOpen(false);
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
    setNotice('Story deleted.');
    await load();
  }

  function openAddModal() {
    setEditing(null);
    setPhotoFile(null);
    setPhotoFileName('');
    setModalOpen(true);
  }

  function openEditModal(story: SuccessStory) {
    setEditing(story);
    setPhotoFile(null);
    setPhotoFileName('');
    setModalOpen(true);
  }

  function closeModal() {
    setEditing(null);
    setModalOpen(false);
    setPhotoFile(null);
    setPhotoFileName('');
  }

  const filtered = search
    ? stories.filter((s) => s.farmer_name.toLowerCase().includes(search.toLowerCase()))
    : stories;

  return (
    <AdminPageShell title="Success Stories">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}

      <StoryStats stories={stories} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <input
          type="search"
          placeholder="Search by farmer name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input min-h-11 w-full min-w-[200px] py-2 text-sm sm:w-64"
        />
        <button type="button" onClick={openAddModal} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-sky-800 px-5 py-3 text-sm font-black text-white transition-colors duration-200 hover:bg-sky-900">
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M12 5v14m7-7H5" /></svg>
          Add Story
        </button>
      </div>

      {loading ? <LoadingSpinner label="Loading stories" /> : filtered.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 px-6 py-16 text-center">
          <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.4"><path d="M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM12 14c-4.42 0-8 1.79-8 4v2h16v-2c0-2.21-3.58-4-8-4Z" /></svg>
          </span>
          <p className="mt-4 text-lg font-black text-slate-950">{search ? 'No matches found' : 'No stories yet'}</p>
          <p className="mt-1 text-sm text-slate-500">
            {search ? 'Try a different name.' : 'Click "Add Story" to create the first one.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item) => (
            <StoryCard
              key={item.id}
              story={item}
              onEdit={() => openEditModal(item)}
              onDelete={() => setDeleteTarget(item)}
            />
          ))}
        </div>
      )}

      <StoryFormModal
        open={modalOpen}
        editing={editing}
        photoFile={photoFile}
        photoFileName={photoFileName}
        onFileChange={(file, name) => { setPhotoFile(file); setPhotoFileName(name); }}
        onClose={closeModal}
        onSave={save}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Story?"
        message={`Permanently delete the story for "${deleteTarget?.farmer_name ?? 'this farmer'}"?`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={remove}
      />
    </AdminPageShell>
  );
}
