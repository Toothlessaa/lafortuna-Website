import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { officialPhotosBucket, supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { Official } from '../types';

const supportedPhotoTypes = ['image/jpeg', 'image/png', 'image/webp'];

// ─── OfficialStats ───────────────────────────────────────────────────────────

function OfficialStats({ officials }: { officials: Official[] }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      <div className="card text-center">
        <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Total Officials</p>
        <p className="mt-2 font-serif text-3xl font-bold text-slate-950">{officials.length}</p>
      </div>
    </div>
  );
}

// ─── OfficialCard ────────────────────────────────────────────────────────────

function OfficialCard({
  official,
  onEdit,
  onDelete,
}: {
  official: Official;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
      <div className="flex h-44 items-center justify-center bg-gradient-to-br from-sky-100 via-blue-50 to-white p-6">
        {official.photo_url ? (
          <img src={official.photo_url} alt={official.full_name} className="h-28 w-28 rounded-full object-cover ring-4 ring-white shadow-md" loading="lazy" />
        ) : (
          <span className="grid h-28 w-28 place-items-center rounded-full bg-gradient-to-br from-sky-100 to-emerald-100 font-serif text-4xl font-bold text-sky-800 ring-4 ring-white shadow-md">
            {official.full_name.charAt(0)}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <p className="text-base font-black text-slate-900 leading-tight">{official.full_name}</p>
          <p className="mt-1 text-sm font-bold text-slate-600">{official.position}</p>
          {official.contact_number ? <p className="mt-1 text-xs text-slate-400">{official.contact_number}</p> : null}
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

// ─── OfficialFormModal ───────────────────────────────────────────────────────

function OfficialFormModal({
  open,
  editing,
  photoFile,
  photoPreview,
  onFileChange,
  onClearPhoto,
  onClose,
  onSave,
}: {
  open: boolean;
  editing: Official | null;
  photoFile: File | null;
  photoPreview: string;
  onFileChange: (file: File | null) => void;
  onClearPhoto: () => void;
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
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/60 px-4 py-8 backdrop-blur-sm" onClick={onClose} onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }} role="dialog" aria-modal="true" aria-label={editing ? 'Edit official' : 'Add official'}>
      <form key={editing?.id ?? 'new'} onSubmit={onSave} className="w-full max-w-xl rounded-3xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-xl font-black text-slate-900">{editing ? 'Edit Official' : 'New Official'}</h2>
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
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Position</label>
              <input name="position" required defaultValue={editing?.position ?? ''} placeholder="Position" className="input" />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Contact Number</label>
              <input name="contact_number" defaultValue={editing?.contact_number ?? ''} placeholder="Contact number" className="input" />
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
                  <p className="text-sm font-black text-sky-800">{photoFile?.name || editing?.photo_url ? 'Change photo' : 'Choose photo'}</p>
                  <p className="text-[10px] text-slate-500">JPG, PNG, WEBP</p>
                </div>
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { const f = e.target.files?.[0] ?? null; onFileChange(f); }} className="sr-only" />
              </label>
              {photoPreview ? (
                <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white p-2">
                  <div className="h-10 w-10 overflow-hidden rounded-full bg-slate-100">
                    <img src={photoPreview} alt="" className="h-full w-full object-cover" />
                  </div>
                  <p className="text-xs text-slate-500">Preview</p>
                  <button type="button" onClick={onClearPhoto} className="ml-1 rounded-md px-2 py-1 text-xs font-bold text-red-700 hover:bg-red-50">
                    Remove
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 px-6 py-4">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" className="btn-primary">{editing ? 'Update' : 'Add'} Official</button>
        </div>
      </form>
    </div>
  );
}

// ─── Main Page ──────────────────────────────────────────────────────────────

export default function AdminOfficials() {
  const [officials, setOfficials] = useState<Official[]>([]);
  const [editingOfficial, setEditingOfficial] = useState<Official | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [officialToDelete, setOfficialToDelete] = useState<Official | null>(null);
  const [selectedOfficialIds, setSelectedOfficialIds] = useState<string[]>([]);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => { void loadOfficials(); }, []);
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
    setModalOpen(false);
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

  function clearPhoto() {
    setPhotoFile(null);
    setPhotoPreview('');
  }

  function openAddModal() {
    setEditingOfficial(null);
    setPhotoFile(null);
    setPhotoPreview('');
    setModalOpen(true);
  }

  function openEditModal(official: Official) {
    setEditingOfficial(official);
    setPhotoFile(null);
    setPhotoPreview(official.photo_url ?? '');
    setModalOpen(true);
  }

  function closeModal() {
    setEditingOfficial(null);
    setModalOpen(false);
    setPhotoFile(null);
    setPhotoPreview('');
  }

  const filtered = officials.filter((o) => {
    if (search && !o.full_name.toLowerCase().includes(search.toLowerCase()) && !o.position.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <AdminPageShell title="Barangay Officials">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}

      {/* Stats */}
      <OfficialStats officials={officials} />

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            placeholder="Search officials..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input min-h-11 w-full min-w-[200px] py-2 text-sm sm:w-auto"
          />
        </div>
        <button type="button" onClick={openAddModal} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-sky-800 px-5 py-3 text-sm font-black text-white transition-colors duration-200 hover:bg-sky-900">
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M12 5v14m7-7H5" /></svg>
          Add Official
        </button>
      </div>

      {/* Grid */}
      {loading ? <LoadingSpinner label="Loading officials" /> : filtered.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 px-6 py-16 text-center">
          <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.4"><path d="M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2m14-10a4 4 0 1 0 0-8" /></svg>
          </span>
          <p className="mt-4 text-lg font-black text-slate-950">{search ? 'No matches found' : 'No officials yet'}</p>
          <p className="mt-1 text-sm text-slate-500">
            {search ? 'Try different search terms.' : 'Click "Add Official" to create the first one.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item) => (
            <OfficialCard
              key={item.id}
              official={item}
              onEdit={() => openEditModal(item)}
              onDelete={() => setOfficialToDelete(item)}
            />
          ))}
        </div>
      )}

      {/* Modal */}
      <OfficialFormModal
        open={modalOpen}
        editing={editingOfficial}
        photoFile={photoFile}
        photoPreview={photoPreview}
        onFileChange={(file) => setPhotoFile(file)}
        onClearPhoto={clearPhoto}
        onClose={closeModal}
        onSave={saveOfficial}
      />

      {/* Delete confirmation */}
      <ConfirmDialog
        open={Boolean(officialToDelete)}
        title="Delete Official?"
        message={`This will permanently delete ${officialToDelete?.full_name ?? 'this official'} from the officials list. This action cannot be undone.`}
        confirmLabel="Delete Official"
        onCancel={() => setOfficialToDelete(null)}
        onConfirm={deleteOfficial}
      />

      {/* Bulk delete confirmation */}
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
