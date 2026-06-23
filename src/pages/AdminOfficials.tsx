import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { officialPhotosBucket, supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { Official } from '../types';

const supportedPhotoTypes = ['image/jpeg', 'image/png', 'image/webp'];

export default function AdminOfficials() {
  const [officials, setOfficials] = useState<Official[]>([]);
  const [editingOfficial, setEditingOfficial] = useState<Official | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [officialToDelete, setOfficialToDelete] = useState<Official | null>(null);
  const [selectedOfficialIds, setSelectedOfficialIds] = useState<string[]>([]);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>('');

  useEffect(() => {
    void loadOfficials();
  }, []);

  useRealtime('officials', useCallback(() => { void loadOfficials(); }, []));

  useEffect(() => {
    if (!photoFile) {
      setPhotoPreview(editingOfficial?.photo_url ?? '');
      return;
    }
    const url = URL.createObjectURL(photoFile);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photoFile, editingOfficial]);

  async function loadOfficials() {
    if (!supabase) return;
    setLoading(true);
    const { data, error: fetchError } = await supabase.from('officials').select('*').order('sort_order', { ascending: true }).limit(50);
    if (fetchError) setError(fetchError.message);
    setOfficials((data ?? []) as Official[]);
    setSelectedOfficialIds((ids) => ids.filter((id) => (data ?? []).some((official) => official.id === id)));
    setLoading(false);
  }

  async function saveOfficial(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    if (!supabase) return;
    setError('');
    setNotice('');

    const formData = new FormData(event.currentTarget);
    const full_name = String(formData.get('full_name'));
    const position = String(formData.get('position'));
    const contact_number = String(formData.get('contact_number') || '') || null;
    const sort_order = Number(formData.get('sort_order') || 0);

    let photo_url = editingOfficial?.photo_url ?? null;

    if (photoFile) {
      if (!supportedPhotoTypes.includes(photoFile.type)) {
        setError('Please upload a JPG, PNG, or WEBP image.');
        return;
      }
      const safeName = photoFile.name.replace(/[^a-zA-Z0-9._-]/g, '-');
      const filePath = `${Date.now()}-${safeName}`;
      const { error: uploadError } = await supabase.storage
        .from(officialPhotosBucket)
        .upload(filePath, photoFile, { contentType: photoFile.type, upsert: false });
      if (uploadError) {
        setError(`Photo upload failed: ${uploadError.message}`);
        return;
      }
      const { data: publicUrlData } = supabase.storage.from(officialPhotosBucket).getPublicUrl(filePath);
      photo_url = publicUrlData.publicUrl;
    }

    const payload = {
      full_name,
      position,
      photo_url,
      contact_number,
      sort_order,
    };

    const result = editingOfficial
      ? await supabase.from('officials').update(payload).eq('id', editingOfficial.id)
      : await supabase.from('officials').insert(payload);
    if (result.error) {
      setError(result.error.message);
      return;
    }
    setNotice(editingOfficial ? 'Official updated successfully.' : 'Official added successfully.');
    setEditingOfficial(null);
    setPhotoFile(null);
    setPhotoPreview('');
    formElement.reset();
    await loadOfficials();
  }

  async function deleteOfficial() {
    if (!supabase || !officialToDelete) return;
    const id = officialToDelete.id;
    const { error: deleteError } = await supabase.from('officials').delete().eq('id', id);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    setOfficialToDelete(null);
    setSelectedOfficialIds((ids) => ids.filter((selectedId) => selectedId !== id));
    setNotice('Official deleted successfully.');
    await loadOfficials();
  }

  async function deleteSelectedOfficials() {
    if (!supabase || selectedOfficialIds.length === 0) return;
    const { error: deleteError } = await supabase.from('officials').delete().in('id', selectedOfficialIds);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    setOfficials((items) => items.filter((item) => !selectedOfficialIds.includes(item.id)));
    setSelectedOfficialIds([]);
    setConfirmBulkDelete(false);
    setNotice('Selected officials deleted successfully.');
  }

  function toggleOfficialSelection(id: string) {
    setSelectedOfficialIds((ids) => (ids.includes(id) ? ids.filter((selectedId) => selectedId !== id) : [...ids, id]));
  }

  function toggleAllOfficials() {
    setSelectedOfficialIds((ids) => (ids.length === officials.length ? [] : officials.map((official) => official.id)));
  }

  function startEdit(official: Official) {
    setEditingOfficial(official);
    setPhotoFile(null);
    setPhotoPreview(official.photo_url ?? '');
    setNotice('Editing official. Update the form, then save changes.');
  }

  function cancelEdit() {
    setEditingOfficial(null);
    setPhotoFile(null);
    setPhotoPreview('');
  }

  function clearPhoto() {
    setPhotoFile(null);
    setPhotoPreview('');
  }

  return (
    <AdminPageShell title="Barangay Officials">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}
      <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <form key={editingOfficial?.id ?? 'new-official'} onSubmit={saveOfficial} className="card grid gap-3">
          <h2 className="text-xl font-black">{editingOfficial ? 'Edit Official' : 'Add Official'}</h2>
          <input name="full_name" required defaultValue={editingOfficial?.full_name ?? ''} placeholder="Full Name" className="input" />
          <input name="position" required defaultValue={editingOfficial?.position ?? ''} placeholder="Position" className="input" />
          <div className="grid gap-2">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Photo</label>
            <input
              id="photo_url"
              name="photo_url"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                setPhotoFile(file);
              }}
              className="block w-full rounded-lg border border-[var(--border-line)] bg-white px-3 py-2 text-sm text-slate-700 file:mr-4 file:rounded-lg file:border-0 file:bg-sky-50 file:px-4 file:py-2 file:text-sm file:font-bold file:text-sky-800"
            />
            {photoPreview ? (
              <div className="relative mt-2 inline-flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-2">
                <img src={photoPreview} alt="Photo preview" className="h-20 w-20 rounded-lg object-cover ring-1 ring-slate-200" />
                <div className="grid gap-0.5">
                  <p className="text-sm font-bold text-slate-800">Preview</p>
                  <p className="text-xs text-slate-600">
                    {photoFile ? photoFile.name : editingOfficial?.photo_url?.split('/').pop() ?? 'Existing photo'}
                  </p>
                </div>
                <button type="button" onClick={clearPhoto} className="ml-auto inline-flex min-h-11 items-center rounded-lg px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50">
                  Remove
                </button>
              </div>
            ) : null}
          </div>
          <input name="contact_number" defaultValue={editingOfficial?.contact_number ?? ''} placeholder="Contact Number" className="input" />
          <input name="sort_order" type="number" defaultValue={editingOfficial?.sort_order ?? 0} placeholder="Sort Order" className="input" />
          <button className="btn-primary" type="submit">{editingOfficial ? 'Update Official' : 'Add Official'}</button>
          {editingOfficial ? <button type="button" onClick={cancelEdit} className="btn-secondary">Cancel Edit</button> : null}
        </form>
        <div className="card">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <label className="flex items-center gap-3 text-xl font-black">
              <input type="checkbox" checked={officials.length > 0 && selectedOfficialIds.length === officials.length} onChange={toggleAllOfficials} />
              Official List
            </label>
            {selectedOfficialIds.length ? <button type="button" onClick={() => setConfirmBulkDelete(true)} className="rounded-lg bg-red-700 px-4 py-3 text-sm font-bold text-white hover:bg-red-800">Delete Selected ({selectedOfficialIds.length})</button> : null}
          </div>
          {loading ? <LoadingSpinner label="Loading officials" /> : (
            <div className="mt-5 grid gap-3">
              {officials.map((item) => (
                <div key={item.id} className="rounded-xl border border-[var(--border-line)] bg-[var(--surface-subtle)] p-3">
                  <div className="flex items-start gap-3">
                    <input className="mt-1" type="checkbox" checked={selectedOfficialIds.includes(item.id)} onChange={() => toggleOfficialSelection(item.id)} aria-label={`Select ${item.full_name}`} />
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        {item.photo_url ? (
                          <img src={item.photo_url} alt={item.full_name} className="h-12 w-12 rounded-full object-cover ring-2 ring-white shadow-sm" loading="lazy" />
                        ) : (
                          <span className="grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br from-sky-100 to-emerald-100 font-serif font-bold text-[var(--civic-blue)] ring-2 ring-white shadow-sm">
                            {item.full_name.slice(0, 1)}
                          </span>
                        )}
                        <div>
                          <p className="font-bold text-slate-950">{item.full_name}</p>
                          <p className="text-sm text-slate-600">{item.position}</p>
                        </div>
                      </div>
                      <div className="mt-3 flex gap-2">
                        <button className="btn-secondary py-2 text-xs" onClick={() => startEdit(item)}>Edit</button>
                        <button className="rounded-lg bg-red-50 px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-100" onClick={() => setOfficialToDelete(item)}>Delete</button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
      <ConfirmDialog
        open={Boolean(officialToDelete)}
        title="Delete Official?"
        message={`This will permanently delete ${officialToDelete?.full_name ?? 'this official'} from the officials list. This action cannot be undone.`}
        confirmLabel="Delete Official"
        onCancel={() => setOfficialToDelete(null)}
        onConfirm={deleteOfficial}
      />
      <ConfirmDialog
        open={confirmBulkDelete}
        title="Delete Selected Officials?"
        message={`This will permanently delete ${selectedOfficialIds.length} selected official(s). This action cannot be undone.`}
        confirmLabel="Delete Selected"
        onCancel={() => setConfirmBulkDelete(false)}
        onConfirm={deleteSelectedOfficials}
      />
    </AdminPageShell>
  );
}
