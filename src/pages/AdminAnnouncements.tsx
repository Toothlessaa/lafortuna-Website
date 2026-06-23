import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { announcementImagesBucket, supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { Announcement } from '../types';

export default function AdminAnnouncements() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [editingAnnouncement, setEditingAnnouncement] = useState<Announcement | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [announcementToDelete, setAnnouncementToDelete] = useState<Announcement | null>(null);
  const [selectedAnnouncementIds, setSelectedAnnouncementIds] = useState<string[]>([]);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  useEffect(() => {
    void loadAnnouncements();
  }, []);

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
    const formData = new FormData(event.currentTarget);
    const imageFile = formData.get('image_file');
    let imageUrl = String(formData.get('image_url') || '') || editingAnnouncement?.image_url || null;

    if (imageFile instanceof File && imageFile.size > 0) {
      const safeName = imageFile.name.replace(/[^a-zA-Z0-9._-]/g, '-');
      const filePath = `${Date.now()}-${safeName}`;
      const { error: uploadError } = await supabase.storage.from(announcementImagesBucket).upload(filePath, imageFile, { upsert: false });
      if (uploadError) {
        setError(uploadError.message);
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

  return (
    <AdminPageShell title="Announcements">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}
      <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <form key={editingAnnouncement?.id ?? 'new-announcement'} onSubmit={saveAnnouncement} className="card grid gap-3">
          <h2 className="text-xl font-black">{editingAnnouncement ? 'Edit Announcement' : 'Add Announcement'}</h2>
          <input name="title" required defaultValue={editingAnnouncement?.title ?? ''} placeholder="Title" className="input" />
          <label className="grid gap-2 text-sm font-bold text-slate-800">
            <span>Upload Image from Computer</span>
            <input name="image_file" type="file" accept="image/*" className="block w-full text-sm text-slate-700 file:mr-4 file:rounded-lg file:border-0 file:bg-sky-50 file:px-4 file:py-3 file:font-bold file:text-sky-800" />
          </label>
          <input name="image_url" defaultValue={editingAnnouncement?.image_url ?? ''} placeholder="Or paste image URL/path (optional)" className="input" />
          <textarea name="content" required defaultValue={editingAnnouncement?.content ?? ''} placeholder="Content" rows={5} className="input" />
          <button className="btn-primary" type="submit">{editingAnnouncement ? 'Update Announcement' : 'Add Announcement'}</button>
          {editingAnnouncement ? <button type="button" onClick={() => setEditingAnnouncement(null)} className="btn-secondary">Cancel Edit</button> : null}
        </form>
        <div className="card">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <label className="flex items-center gap-3 text-xl font-black"><input type="checkbox" checked={announcements.length > 0 && selectedAnnouncementIds.length === announcements.length} onChange={toggleAllAnnouncements} /> Announcement List</label>
            {selectedAnnouncementIds.length ? <button type="button" onClick={() => setConfirmBulkDelete(true)} className="rounded-lg bg-red-700 px-4 py-3 text-sm font-bold text-white hover:bg-red-800">Delete Selected ({selectedAnnouncementIds.length})</button> : null}
          </div>
          {loading ? <LoadingSpinner label="Loading announcements" /> : <div className="mt-5 grid gap-3">{announcements.map((item) => <div key={item.id} className="rounded-lg border p-3"><div className="flex items-start gap-3"><input className="mt-1" type="checkbox" checked={selectedAnnouncementIds.includes(item.id)} onChange={() => toggleAnnouncementSelection(item.id)} aria-label={`Select ${item.title}`} /><div className="flex-1"><p className="font-bold">{item.title}</p><p className="mt-1 line-clamp-2 text-sm text-slate-600">{item.content}</p><div className="mt-2 flex gap-2"><button className="btn-secondary py-2" onClick={() => { setEditingAnnouncement(item); setNotice('Editing announcement. Update the form, then save changes.'); }}>Edit</button><button className="rounded-lg bg-red-50 px-4 py-2 text-sm font-bold text-red-700" onClick={() => setAnnouncementToDelete(item)}>Delete</button></div></div></div></div>)}</div>}
        </div>
      </section>
      <ConfirmDialog
        open={Boolean(announcementToDelete)}
        title="Delete Announcement?"
        message={`This will permanently delete "${announcementToDelete?.title ?? 'this announcement'}". This action cannot be undone.`}
        confirmLabel="Delete Announcement"
        onCancel={() => setAnnouncementToDelete(null)}
        onConfirm={deleteAnnouncement}
      />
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
