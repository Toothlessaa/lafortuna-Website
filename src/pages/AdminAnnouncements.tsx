import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { announcementImagesBucket, supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import { useImageOrientation } from '../lib/useImageOrientation';
import type { Announcement } from '../types';

// ─── AnnouncementStats ───────────────────────────────────────────────────────

function AnnouncementStats({ announcements }: { announcements: Announcement[] }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      <div className="card text-center">
        <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Total Announcements</p>
        <p className="mt-2 font-serif text-3xl font-bold text-slate-950">{announcements.length}</p>
      </div>
    </div>
  );
}

// ─── AnnouncementCard ────────────────────────────────────────────────────────

function AnnouncementCard({
  announcement,
  onEdit,
  onDelete,
}: {
  announcement: Announcement;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { orientation } = useImageOrientation(announcement.image_url);
  const imageHeight = orientation === 'portrait' ? 'h-72' : 'h-44';
  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
      {announcement.image_url ? (
        <div className={`${imageHeight} overflow-hidden`}>
          <img src={announcement.image_url} alt="" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" loading="lazy" />
        </div>
      ) : (
        <div className="flex h-44 items-center justify-center bg-gradient-to-br from-sky-100 via-indigo-50 to-white">
          <svg className="h-16 w-16 text-sky-800/25" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.3"><path d="M11 5.882V19.24a1.76 1.76 0 0 1-3.417.592l-2.147-6.15M18 13a3 3 0 1 0 0-6M5.436 13.683A4.001 4.001 0 0 1 7 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 0 1-1.564-.317Z" /></svg>
        </div>
      )}

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <p className="text-base font-black text-slate-900 leading-tight">{announcement.title}</p>
          <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">{announcement.content}</p>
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

// ─── AnnouncementFormModal ───────────────────────────────────────────────────

function AnnouncementFormModal({
  open,
  editing,
  imageFile,
  imageFileName,
  onFileChange,
  onClose,
  onSave,
}: {
  open: boolean;
  editing: Announcement | null;
  imageFile: File | null;
  imageFileName: string;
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
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/60 px-4 py-8 backdrop-blur-sm" onClick={onClose} onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }} role="dialog" aria-modal="true" aria-label={editing ? 'Edit announcement' : 'Add announcement'}>
      <form key={editing?.id ?? 'new'} onSubmit={onSave} className="w-full max-w-xl rounded-3xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-xl font-black text-slate-900">{editing ? 'Edit Announcement' : 'New Announcement'}</h2>
          <button type="button" onClick={onClose} className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M6 6 18 18M18 6 6 18" /></svg>
          </button>
        </div>

        <div className="grid gap-5 px-6 py-6">
          <div className="grid gap-1.5">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Title</label>
            <input name="title" required defaultValue={editing?.title ?? ''} placeholder="Announcement title" className="input" />
          </div>

          <div className="grid gap-1.5">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Content</label>
            <textarea name="content" required defaultValue={editing?.content ?? ''} placeholder="Write the announcement content..." rows={5} className="input" />
          </div>

          <div className="grid gap-1.5">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Image</label>
            <div className="flex flex-wrap items-start gap-4">
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-5 py-4 transition-colors duration-200 hover:border-sky-300 hover:bg-sky-50">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sky-100 text-sky-800">
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" /></svg>
                </span>
                <div>
                  <p className="text-sm font-black text-sky-800">{imageFileName || 'Choose image'}</p>
                  <p className="text-[10px] text-slate-500">JPG, PNG, WEBP</p>
                </div>
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { const f = e.target.files?.[0] ?? null; onFileChange(f, f?.name ?? ''); }} className="sr-only" />
              </label>
              {editing?.image_url && !imageFile ? (
                <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white p-2">
                  <div className="h-10 w-10 overflow-hidden rounded-md bg-slate-100">
                    <img src={editing.image_url} alt="" className="h-full w-full object-cover" />
                  </div>
                  <p className="text-xs text-slate-500">Current</p>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 px-6 py-4">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" className="btn-primary">{editing ? 'Update' : 'Add'} Announcement</button>
        </div>
      </form>
    </div>
  );
}

// ─── Main Page ──────────────────────────────────────────────────────────────

export default function AdminAnnouncements() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [editingAnnouncement, setEditingAnnouncement] = useState<Announcement | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [announcementToDelete, setAnnouncementToDelete] = useState<Announcement | null>(null);
  const [selectedAnnouncementIds, setSelectedAnnouncementIds] = useState<string[]>([]);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageFileName, setImageFileName] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => { void loadAnnouncements(); }, []);
  useRealtime('announcements', useCallback(() => { void loadAnnouncements(); }, []));

  async function loadAnnouncements() {
    if (!supabase) return;
    setLoading(true);
    const { data, error: fetchError } = await supabase.from('announcements').select('*').order('created_at', { ascending: false }).limit(50);
    if (fetchError) setError(fetchError.message);
    setAnnouncements((data ?? []) as Announcement[]);
    setSelectedAnnouncementIds((ids) => ids.filter((id) => (data ?? []).some((announcement) => announcement.id === id)));
    setLoading(false);
  }

  async function saveAnnouncement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    if (!supabase) return;
    setError('');
    setNotice('');

    const formData = new FormData(formElement);
    let imageUrl = editingAnnouncement?.image_url || null;

    if (imageFile) {
      const safeName = imageFile.name.replace(/[^a-zA-Z0-9._-]/g, '-');
      const filePath = `${Date.now()}-${safeName}`;
      const { error: uploadError } = await supabase.storage.from(announcementImagesBucket).upload(filePath, imageFile, { upsert: false });
      if (uploadError) {
        setError(`Image upload failed: ${uploadError.message}`);
        return;
      }
      const { data } = supabase.storage.from(announcementImagesBucket).getPublicUrl(filePath);
      imageUrl = data.publicUrl;
    }

    const payload = {
      title: String(formData.get('title')),
      content: String(formData.get('content')),
      image_url: imageUrl,
      updated_at: new Date().toISOString(),
    };
    const result = editingAnnouncement
      ? await supabase.from('announcements').update(payload).eq('id', editingAnnouncement.id)
      : await supabase.from('announcements').insert(payload);
    if (result.error) {
      setError(result.error.message);
      return;
    }
    setNotice(editingAnnouncement ? 'Announcement updated successfully.' : 'Announcement added successfully.');
    setEditingAnnouncement(null);
    setModalOpen(false);
    setImageFile(null);
    setImageFileName('');
    formElement.reset();
    await loadAnnouncements();
  }

  async function deleteAnnouncement() {
    if (!supabase || !announcementToDelete) return;
    const id = announcementToDelete.id;
    const { error: deleteError } = await supabase.from('announcements').delete().eq('id', id);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    setAnnouncementToDelete(null);
    setSelectedAnnouncementIds((ids) => ids.filter((selectedId) => selectedId !== id));
    setNotice('Announcement deleted successfully.');
    await loadAnnouncements();
  }

  async function deleteSelectedAnnouncements() {
    if (!supabase || selectedAnnouncementIds.length === 0) return;
    const { error: deleteError } = await supabase.from('announcements').delete().in('id', selectedAnnouncementIds);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    setAnnouncements((items) => items.filter((item) => !selectedAnnouncementIds.includes(item.id)));
    setSelectedAnnouncementIds([]);
    setConfirmBulkDelete(false);
    setNotice('Selected announcements deleted successfully.');
  }

  function toggleAnnouncementSelection(id: string) {
    setSelectedAnnouncementIds((ids) => (ids.includes(id) ? ids.filter((selectedId) => selectedId !== id) : [...ids, id]));
  }

  function toggleAllAnnouncements() {
    setSelectedAnnouncementIds((ids) => (ids.length === announcements.length ? [] : announcements.map((announcement) => announcement.id)));
  }

  function openAddModal() {
    setEditingAnnouncement(null);
    setImageFile(null);
    setImageFileName('');
    setModalOpen(true);
  }

  function openEditModal(announcement: Announcement) {
    setEditingAnnouncement(announcement);
    setImageFile(null);
    setImageFileName('');
    setModalOpen(true);
  }

  function closeModal() {
    setEditingAnnouncement(null);
    setModalOpen(false);
    setImageFile(null);
    setImageFileName('');
  }

  const filtered = announcements.filter((a) => {
    if (search && !a.title.toLowerCase().includes(search.toLowerCase()) && !a.content.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <AdminPageShell title="Announcements">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}

      {/* Stats */}
      <AnnouncementStats announcements={announcements} />

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            placeholder="Search announcements..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input min-h-11 w-full min-w-[200px] py-2 text-sm sm:w-auto"
          />
          {selectedAnnouncementIds.length > 0 ? (
            <label className="flex items-center gap-2 text-sm font-bold text-slate-700">
              <input type="checkbox" checked={announcements.length > 0 && selectedAnnouncementIds.length === announcements.length} onChange={toggleAllAnnouncements} />
              Select all
            </label>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {selectedAnnouncementIds.length > 0 ? (
            <button type="button" onClick={() => setConfirmBulkDelete(true)} className="rounded-lg bg-red-700 px-4 py-3 text-sm font-bold text-white hover:bg-red-800">
              Delete Selected ({selectedAnnouncementIds.length})
            </button>
          ) : null}
          <button type="button" onClick={openAddModal} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-sky-800 px-5 py-3 text-sm font-black text-white transition-colors duration-200 hover:bg-sky-900">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M12 5v14m7-7H5" /></svg>
            Add Announcement
          </button>
        </div>
      </div>

      {/* Grid */}
      {loading ? <LoadingSpinner label="Loading announcements" /> : filtered.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 px-6 py-16 text-center">
          <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.4"><path d="M11 5.882V19.24a1.76 1.76 0 0 1-3.417.592l-2.147-6.15M18 13a3 3 0 1 0 0-6M5.436 13.683A4.001 4.001 0 0 1 7 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 0 1-1.564-.317Z" /></svg>
          </span>
          <p className="mt-4 text-lg font-black text-slate-950">{search ? 'No matches found' : 'No announcements yet'}</p>
          <p className="mt-1 text-sm text-slate-500">
            {search ? 'Try different search terms.' : 'Click "Add Announcement" to create the first one.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item) => (
            <AnnouncementCard
              key={item.id}
              announcement={item}
              onEdit={() => openEditModal(item)}
              onDelete={() => setAnnouncementToDelete(item)}
            />
          ))}
        </div>
      )}

      {/* Modal */}
      <AnnouncementFormModal
        open={modalOpen}
        editing={editingAnnouncement}
        imageFile={imageFile}
        imageFileName={imageFileName}
        onFileChange={(file, name) => { setImageFile(file); setImageFileName(name); }}
        onClose={closeModal}
        onSave={saveAnnouncement}
      />

      {/* Delete confirmation */}
      <ConfirmDialog
        open={Boolean(announcementToDelete)}
        title="Delete Announcement?"
        message={`This will permanently delete "${announcementToDelete?.title ?? 'this announcement'}". This action cannot be undone.`}
        confirmLabel="Delete Announcement"
        onCancel={() => setAnnouncementToDelete(null)}
        onConfirm={deleteAnnouncement}
      />

      {/* Bulk delete confirmation */}
      <ConfirmDialog
        open={confirmBulkDelete}
        title="Delete Selected Announcements?"
        message={`This will permanently delete ${selectedAnnouncementIds.length} selected announcement(s). This action cannot be undone.`}
        confirmLabel="Delete Selected"
        onCancel={() => setConfirmBulkDelete(false)}
        onConfirm={deleteSelectedAnnouncements}
      />
    </AdminPageShell>
  );
}
