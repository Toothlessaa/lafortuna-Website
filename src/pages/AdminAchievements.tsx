import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { ACHIEVEMENT_CATEGORIES } from '../data';
import { achievementPhotosBucket, supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { Achievement } from '../types';

const allCategories = ['All', ...ACHIEVEMENT_CATEGORIES] as const;

// ─── AchievementStats ────────────────────────────────────────────────────────

function AchievementStats({ achievements }: { achievements: Achievement[] }) {
  const total = achievements.length;
  const counts = ACHIEVEMENT_CATEGORIES.reduce(
    (acc, cat) => ({ ...acc, [cat]: achievements.filter((a) => a.category === cat).length }),
    {} as Record<string, number>,
  );

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
      <div className="card text-center">
        <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Total</p>
        <p className="mt-2 font-serif text-3xl font-bold text-slate-950">{total}</p>
      </div>
      {ACHIEVEMENT_CATEGORIES.map((cat) => (
        <div key={cat} className="card text-center">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">{cat}</p>
          <p className="mt-2 font-serif text-3xl font-bold text-amber-700">{counts[cat]}</p>
        </div>
      ))}
    </div>
  );
}

// ─── AchievementCard ─────────────────────────────────────────────────────────

function AchievementCard({
  achievement,
  onEdit,
  onDelete,
}: {
  achievement: Achievement;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
      <div className="flex h-44 items-center justify-center bg-gradient-to-br from-amber-100 via-yellow-50 to-white p-6">
        {achievement.photo_url ? (
          <img src={achievement.photo_url} alt={achievement.full_name} className="h-28 w-28 rounded-full object-cover ring-4 ring-white shadow-md" loading="lazy" />
        ) : (
          <span className="grid h-28 w-28 place-items-center rounded-full bg-gradient-to-br from-sky-100 to-emerald-100 font-serif text-4xl font-bold text-sky-800 ring-4 ring-white shadow-md">
            {achievement.full_name.charAt(0)}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-start justify-between gap-3">
            <p className="text-base font-black text-slate-900 leading-tight">{achievement.full_name}</p>
            <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide text-amber-800 ring-1 ring-amber-200">
              {achievement.category}
            </span>
          </div>
          {achievement.year ? <p className="mt-1 text-xs text-slate-400">{achievement.year}</p> : null}
          <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">{achievement.achievement}</p>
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

// ─── AchievementFormModal ────────────────────────────────────────────────────

function AchievementFormModal({
  open,
  editing,
  photoFile,
  photoFileName,
  onFileChange,
  onClose,
  onSave,
}: {
  open: boolean;
  editing: Achievement | null;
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
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/60 px-4 py-8 backdrop-blur-sm" onClick={onClose} onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }} role="dialog" aria-modal="true" aria-label={editing ? 'Edit achievement' : 'Add achievement'}>
      <form key={editing?.id ?? 'new'} onSubmit={onSave} className="w-full max-w-xl rounded-3xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-xl font-black text-slate-900">{editing ? 'Edit Achievement' : 'New Achievement'}</h2>
          <button type="button" onClick={onClose} className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M6 6 18 18M18 6 6 18" /></svg>
          </button>
        </div>

        <div className="grid gap-5 px-6 py-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Full Name</label>
              <input name="full_name" required defaultValue={editing?.full_name ?? ''} placeholder="Full name" className="input" />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Category</label>
              <select name="category" required defaultValue={editing?.category ?? 'Student'} className="input">
                {ACHIEVEMENT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div className="grid gap-1.5">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Achievement</label>
            <textarea name="achievement" required rows={3} defaultValue={editing?.achievement ?? ''} placeholder="Describe the achievement..." className="input" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Year</label>
              <input name="year" defaultValue={editing?.year ?? ''} placeholder="e.g. 2025" className="input" />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Sort Order</label>
              <input name="sort_order" type="number" defaultValue={editing?.sort_order ?? 0} placeholder="Sort order" className="input" />
            </div>
          </div>

          <div className="grid gap-1.5">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Photo</label>
            <div className="flex flex-wrap items-start gap-4">
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-5 py-4 transition-colors duration-200 hover:border-sky-300 hover:bg-sky-50">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sky-100 text-sky-800">
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" /></svg>
                </span>
                <div>
                  <p className="text-sm font-black text-sky-800">{photoFileName || 'Choose photo'}</p>
                  <p className="text-[10px] text-slate-500">JPG, PNG, WEBP</p>
                </div>
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { const f = e.target.files?.[0] ?? null; onFileChange(f, f?.name ?? ''); }} className="sr-only" />
              </label>
              {editing?.photo_url && !photoFile ? (
                <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white p-2">
                  <div className="h-10 w-10 overflow-hidden rounded-full bg-slate-100">
                    <img src={editing.photo_url} alt="" className="h-full w-full object-cover" />
                  </div>
                  <p className="text-xs text-slate-500">Current</p>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 px-6 py-4">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" className="btn-primary">{editing ? 'Update' : 'Add'} Achievement</button>
        </div>
      </form>
    </div>
  );
}

// ─── Main Page ──────────────────────────────────────────────────────────────

export default function AdminAchievements() {
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [editing, setEditing] = useState<Achievement | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Achievement | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoFileName, setPhotoFileName] = useState('');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  useEffect(() => { void load(); }, []);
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
      category: String(fd.get('category')),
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
    setModalOpen(false);
    setPhotoFile(null);
    setPhotoFileName('');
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

  function openAddModal() {
    setEditing(null);
    setPhotoFile(null);
    setPhotoFileName('');
    setModalOpen(true);
  }

  function openEditModal(achievement: Achievement) {
    setEditing(achievement);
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

  const filtered = achievements.filter((a) => {
    if (categoryFilter !== 'All' && a.category !== categoryFilter) return false;
    if (search && !a.full_name.toLowerCase().includes(search.toLowerCase()) && !a.achievement.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <AdminPageShell title="Achievement Wall">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}

      {/* Stats */}
      <AchievementStats achievements={achievements} />

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            placeholder="Search achievements..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input min-h-11 w-full min-w-[200px] py-2 text-sm sm:w-auto"
          />
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="input min-h-11 py-2 text-sm">
            {allCategories.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <button type="button" onClick={openAddModal} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-sky-800 px-5 py-3 text-sm font-black text-white transition-colors duration-200 hover:bg-sky-900">
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M12 5v14m7-7H5" /></svg>
          Add Achievement
        </button>
      </div>

      {/* Grid */}
      {loading ? <LoadingSpinner label="Loading achievements" /> : filtered.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 px-6 py-16 text-center">
          <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.4"><path d="M12 21s-7-4.35-7-10a4 4 0 0 1 7-2.65A4 4 0 0 1 19 10c0 5.65-7 11-7 11Z" /></svg>
          </span>
          <p className="mt-4 text-lg font-black text-slate-950">{search || categoryFilter !== 'All' ? 'No matches found' : 'No achievements yet'}</p>
          <p className="mt-1 text-sm text-slate-500">
            {search || categoryFilter !== 'All' ? 'Try different filters.' : 'Click "Add Achievement" to create the first one.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item) => (
            <AchievementCard
              key={item.id}
              achievement={item}
              onEdit={() => openEditModal(item)}
              onDelete={() => setDeleteTarget(item)}
            />
          ))}
        </div>
      )}

      {/* Modal */}
      <AchievementFormModal
        open={modalOpen}
        editing={editing}
        photoFile={photoFile}
        photoFileName={photoFileName}
        onFileChange={(file, name) => { setPhotoFile(file); setPhotoFileName(name); }}
        onClose={closeModal}
        onSave={save}
      />

      {/* Delete confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Achievement?"
        message={`Remove ${deleteTarget?.full_name ?? 'this achievement'}? This cannot be undone.`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={remove}
      />
    </AdminPageShell>
  );
}
