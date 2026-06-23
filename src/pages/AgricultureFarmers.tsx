import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { agricultureImagesBucket, supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { Farmer } from '../types';

// ─── FarmerStats ────────────────────────────────────────────────────────────

function FarmerStats({ farmers }: { farmers: Farmer[] }) {
  const total = farmers.length;
  const active = farmers.filter((f) => f.is_active).length;

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {[
        { label: 'Total Farmers', value: total, color: 'text-slate-950' },
        { label: 'Active', value: active, color: 'text-emerald-700' },
      ].map((stat) => (
        <div key={stat.label} className="card text-center">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">{stat.label}</p>
          <p className={`mt-2 font-serif text-3xl font-bold ${stat.color}`}>{stat.value}</p>
        </div>
      ))}
    </div>
  );
}

// ─── FarmerCard ─────────────────────────────────────────────────────────────

function FarmerCard({
  farmer,
  onEdit,
  onDelete,
}: {
  farmer: Farmer;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-start justify-between gap-3">
            <p className="text-base font-black text-slate-900 leading-tight">{farmer.first_name} {farmer.middle_name ? `${farmer.middle_name} ` : ''}{farmer.last_name}</p>
            {farmer.is_active ? (
              <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide ring-1 ring-emerald-200 text-emerald-800">Active</span>
            ) : (
              <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide ring-1 ring-slate-200 text-slate-500">Inactive</span>
            )}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide text-sky-800">{farmer.sitio}</span>
            {farmer.purok ? <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide text-slate-600">{farmer.purok}</span> : null}
          </div>
          {farmer.contact_number ? (
            <p className="mt-3 text-sm leading-6 text-slate-600">{farmer.contact_number}</p>
          ) : null}
          {farmer.valid_id_url ? (
            <a href={farmer.valid_id_url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-xs font-bold text-sky-700 underline">View valid ID</a>
          ) : null}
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

// ─── FarmerFormModal ────────────────────────────────────────────────────────

function FarmerFormModal({
  open,
  editing,
  validIdFile,
  onFileChange,
  onClose,
  onSave,
}: {
  open: boolean;
  editing: Farmer | null;
  validIdFile: File | null;
  onFileChange: (file: File | null) => void;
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
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/60 px-4 py-8 backdrop-blur-sm" onClick={onClose} onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }} role="dialog" aria-modal="true" aria-label={editing ? 'Edit farmer' : 'Add farmer'}>
      <form key={editing?.id ?? 'new'} onSubmit={onSave} className="w-full max-w-xl rounded-3xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-xl font-black text-slate-900">{editing ? 'Edit Farmer' : 'New Farmer'}</h2>
          <button type="button" onClick={onClose} className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M6 6 18 18M18 6 6 18" /></svg>
          </button>
        </div>

        <div className="grid gap-5 px-6 py-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">First Name</label>
              <input name="first_name" required defaultValue={editing?.first_name ?? ''} placeholder="First name" className="input" />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Middle Name</label>
              <input name="middle_name" defaultValue={editing?.middle_name ?? ''} placeholder="Optional" className="input" />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Last Name</label>
              <input name="last_name" required defaultValue={editing?.last_name ?? ''} placeholder="Last name" className="input" />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Contact Number</label>
              <input name="contact_number" defaultValue={editing?.contact_number ?? ''} placeholder="Optional" className="input" />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Sitio</label>
              <input name="sitio" required defaultValue={editing?.sitio ?? ''} placeholder="Sitio" className="input" />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Purok</label>
              <input name="purok" defaultValue={editing?.purok ?? ''} placeholder="Optional" className="input" />
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
              <input type="checkbox" name="is_active" defaultChecked={editing?.is_active ?? true} id="is-active" className="h-5 w-5 rounded border-slate-300 text-sky-700 focus:ring-sky-500" />
              <label htmlFor="is-active" className="text-sm font-bold text-slate-700">Active</label>
            </div>
          </div>

          <div className="grid gap-1.5">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Valid ID Image</label>
            <div className="flex flex-wrap items-start gap-4">
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-5 py-4 transition-colors duration-200 hover:border-sky-300 hover:bg-sky-50">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-sky-100 text-sky-800">
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" /></svg>
                </span>
                <div>
                  <p className="text-sm font-black text-sky-800">{validIdFile?.name || 'Choose image'}</p>
                  <p className="text-[10px] text-slate-500">JPG, PNG, WEBP</p>
                </div>
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => onFileChange(e.target.files?.[0] ?? null)} className="sr-only" />
              </label>
              {editing?.valid_id_url && !validIdFile ? (
                <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white p-2">
                  <div className="h-10 w-10 overflow-hidden rounded-md bg-slate-100">
                    <img src={editing.valid_id_url} alt="" className="h-full w-full object-cover" />
                  </div>
                  <p className="text-xs text-slate-500">Current</p>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 px-6 py-4">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" className="btn-primary">{editing ? 'Update' : 'Add'} Farmer</button>
        </div>
      </form>
    </div>
  );
}

// ─── Main Page ──────────────────────────────────────────────────────────────

export default function AgricultureFarmers() {
  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [editing, setEditing] = useState<Farmer | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Farmer | null>(null);
  const [validIdFile, setValidIdFile] = useState<File | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => { void load(); }, []);
  useRealtime('farmers', useCallback(() => { void load(); }, []));

  async function load() {
    if (!supabase) return;
    setLoading(true);
    const { data, error: fetchError } = await supabase.from('farmers').select('*').order('last_name', { ascending: true }).order('first_name', { ascending: true }).limit(100);
    if (fetchError) setError(fetchError.message);
    setFarmers((data ?? []) as Farmer[]);
    setLoading(false);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setError(''); setNotice('');
    const formElement = event.currentTarget;
    const fd = new FormData(formElement);
    let valid_id_url = editing?.valid_id_url ?? null;

    if (validIdFile) {
      const safeName = validIdFile.name.replace(/[^a-zA-Z0-9._-]/g, '-');
      const filePath = `${Date.now()}-${safeName}`;
      const { error: uploadError } = await supabase.storage.from(agricultureImagesBucket).upload(filePath, validIdFile, { contentType: validIdFile.type, upsert: false });
      if (uploadError) { setError(`File upload failed: ${uploadError.message}`); return; }
      const { data: pub } = supabase.storage.from(agricultureImagesBucket).getPublicUrl(filePath);
      valid_id_url = pub.publicUrl;
    }

    const payload = {
      first_name: String(fd.get('first_name')),
      last_name: String(fd.get('last_name')),
      middle_name: String(fd.get('middle_name') || '') || null,
      contact_number: String(fd.get('contact_number') || '') || null,
      sitio: String(fd.get('sitio')),
      purok: String(fd.get('purok') || '') || null,
      valid_id_url,
      is_active: fd.get('is_active') === 'on',
    };

    const result = editing
      ? await supabase.from('farmers').update(payload).eq('id', editing.id)
      : await supabase.from('farmers').insert(payload);
    if (result.error) { setError(result.error.message); return; }
    setNotice(editing ? 'Farmer updated.' : 'Farmer added.');
    setEditing(null);
    setModalOpen(false);
    setValidIdFile(null);
    formElement.reset();
    await load();
  }

  async function remove() {
    if (!supabase || !deleteTarget) return;
    const { error: deleteError } = await supabase.from('farmers').delete().eq('id', deleteTarget.id);
    if (deleteError) { setError(deleteError.message); return; }
    setDeleteTarget(null);
    setNotice('Farmer deleted.');
    await load();
  }

  function openAddModal() {
    setEditing(null);
    setValidIdFile(null);
    setModalOpen(true);
  }

  function openEditModal(farmer: Farmer) {
    setEditing(farmer);
    setValidIdFile(null);
    setModalOpen(true);
  }

  function closeModal() {
    setEditing(null);
    setModalOpen(false);
    setValidIdFile(null);
  }

  const filtered = farmers.filter((f) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const fullName = `${f.first_name} ${f.middle_name ?? ''} ${f.last_name}`.toLowerCase();
    return fullName.includes(q) || f.sitio.toLowerCase().includes(q) || (f.purok ?? '').toLowerCase().includes(q);
  });

  return (
    <AdminPageShell title="Farmers">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}

      {/* Stats */}
      <FarmerStats farmers={farmers} />

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            placeholder="Search farmers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input min-h-11 w-full min-w-[200px] py-2 text-sm sm:w-auto"
          />
        </div>
        <button type="button" onClick={openAddModal} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-sky-800 px-5 py-3 text-sm font-black text-white transition-colors duration-200 hover:bg-sky-900">
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M12 5v14m7-7H5" /></svg>
          Add Farmer
        </button>
      </div>

      {/* Grid */}
      {loading ? <LoadingSpinner label="Loading farmers" /> : filtered.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 px-6 py-16 text-center">
          <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.4"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2m14-10a4 4 0 1 0 0-8" /></svg>
          </span>
          <p className="mt-4 text-lg font-black text-slate-950">{search ? 'No matches found' : 'No farmers yet'}</p>
          <p className="mt-1 text-sm text-slate-500">
            {search ? 'Try different search terms.' : 'Click "Add Farmer" to create the first one.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item) => (
            <FarmerCard
              key={item.id}
              farmer={item}
              onEdit={() => openEditModal(item)}
              onDelete={() => setDeleteTarget(item)}
            />
          ))}
        </div>
      )}

      {/* Modal */}
      <FarmerFormModal
        open={modalOpen}
        editing={editing}
        validIdFile={validIdFile}
        onFileChange={(file) => setValidIdFile(file)}
        onClose={closeModal}
        onSave={save}
      />

      {/* Delete confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Farmer?"
        message={`Remove ${deleteTarget?.first_name ?? ''} ${deleteTarget?.last_name ?? 'this farmer'}? This cannot be undone.`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={remove}
      />
    </AdminPageShell>
  );
}
