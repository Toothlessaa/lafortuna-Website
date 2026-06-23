import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { agricultureImagesBucket, supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { DiseaseEntry } from '../types';

// ─── Constants ────────────────────────────────────────────────────────────

const SEVERITIES = ['Mild', 'Moderate', 'Severe', 'Critical'] as const;

const severityColors: Record<string, string> = {
  Mild: 'bg-emerald-100 text-emerald-800 ring-emerald-200',
  Moderate: 'bg-yellow-100 text-yellow-800 ring-yellow-200',
  Severe: 'bg-orange-100 text-orange-800 ring-orange-200',
  Critical: 'bg-red-100 text-red-800 ring-red-200',
};

// ─── DiseaseStats ─────────────────────────────────────────────────────────

function DiseaseStats({ items }: { items: DiseaseEntry[] }) {
  const total = items.length;
  const counts = SEVERITIES.map((sev) => ({
    label: sev,
    value: items.filter((i) => i.severity === sev).length,
  }));

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
      <div className="card text-center">
        <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Total</p>
        <p className="mt-2 font-serif text-3xl font-bold text-slate-950">{total}</p>
      </div>
      {counts.map((stat) => (
        <div key={stat.label} className="card text-center">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">{stat.label}</p>
          <p className={`mt-2 font-serif text-3xl font-bold ${stat.label === 'Critical' ? 'text-red-700' : stat.label === 'Severe' ? 'text-orange-700' : stat.label === 'Moderate' ? 'text-yellow-700' : 'text-emerald-700'}`}>{stat.value}</p>
        </div>
      ))}
    </div>
  );
}

// ─── DiseaseCard ──────────────────────────────────────────────────────────

function DiseaseCard({
  item,
  onEdit,
  onDelete,
}: {
  item: DiseaseEntry;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
      {item.image_url ? (
        <div className="h-44 overflow-hidden">
          <img src={item.image_url} alt={item.name} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" loading="lazy" />
        </div>
      ) : (
        <div className="flex h-44 items-center justify-center bg-gradient-to-br from-rose-100 via-red-50 to-white">
          <svg className="h-16 w-16 text-red-800/25" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.3"><path d="M12 9v4m0 4h.01M21 12c0 4.97-4.03 9-9 9s-9-4.03-9-9 4.03-9 9-9 9 4.03 9 9Z" /></svg>
        </div>
      )}

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-start justify-between gap-3">
            <p className="text-base font-black text-slate-900 leading-tight">{item.name}</p>
            <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide ring-1 ${severityColors[item.severity] ?? 'bg-slate-100 text-slate-600'}`}>
              {item.severity}
            </span>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide text-slate-600">{item.affected_crops}</span>
          </div>
          <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">{item.symptoms}</p>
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

// ─── DiseaseFormModal ─────────────────────────────────────────────────────

function DiseaseFormModal({
  open,
  editing,
  imageFile,
  imageFileName,
  onFileChange,
  onClose,
  onSave,
}: {
  open: boolean;
  editing: DiseaseEntry | null;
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
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/60 px-4 py-8 backdrop-blur-sm" onClick={onClose} onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }} role="dialog" aria-modal="true" aria-label={editing ? 'Edit disease entry' : 'Add disease entry'}>
      <form key={editing?.id ?? 'new'} onSubmit={onSave} className="w-full max-w-xl rounded-3xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-xl font-black text-slate-900">{editing ? 'Edit Disease Entry' : 'New Disease Entry'}</h2>
          <button type="button" onClick={onClose} className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M6 6 18 18M18 6 6 18" /></svg>
          </button>
        </div>

        <div className="grid gap-5 px-6 py-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Name</label>
              <input name="name" required defaultValue={editing?.name ?? ''} placeholder="Disease / pest name" className="input" />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Affected Crops</label>
              <input name="affected_crops" required defaultValue={editing?.affected_crops ?? ''} placeholder="e.g. Rice, Corn" className="input" />
            </div>
          </div>

          <div className="grid gap-1.5">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Symptoms</label>
            <textarea name="symptoms" required rows={3} defaultValue={editing?.symptoms ?? ''} placeholder="Describe symptoms..." className="input" />
          </div>

          <div className="grid gap-1.5">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Prevention</label>
            <textarea name="prevention" required rows={3} defaultValue={editing?.prevention ?? ''} placeholder="Prevention methods..." className="input" />
          </div>

          <div className="grid gap-1.5">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Treatment</label>
            <textarea name="treatment" required rows={3} defaultValue={editing?.treatment ?? ''} placeholder="Treatment options..." className="input" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Severity</label>
              <select name="severity" required defaultValue={editing?.severity ?? 'Mild'} className="input">
                {SEVERITIES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>

            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Image</label>
              <div className="flex flex-wrap items-start gap-4">
                <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-5 py-4 transition-colors duration-200 hover:border-emerald-300 hover:bg-emerald-50">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-800">
                    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" /></svg>
                  </span>
                  <div>
                    <p className="text-sm font-black text-emerald-800">{imageFileName || 'Choose image'}</p>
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
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 px-6 py-4">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" className="btn-primary">{editing ? 'Update' : 'Add'} Disease Entry</button>
        </div>
      </form>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────

export default function AdminDiseaseDB() {
  const [items, setItems] = useState<DiseaseEntry[]>([]);
  const [editing, setEditing] = useState<DiseaseEntry | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<DiseaseEntry | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageFileName, setImageFileName] = useState('');
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState('All');

  useEffect(() => { void load(); }, []);
  useRealtime('disease_knowledge_base', useCallback(() => { void load(); }, []));

  async function load() {
    if (!supabase) return;
    setLoading(true);
    const { data, error: fetchError } = await supabase.from('disease_knowledge_base').select('*').order('name', { ascending: true }).limit(100);
    if (fetchError) setError(fetchError.message);
    setItems((data ?? []) as DiseaseEntry[]);
    setLoading(false);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setError(''); setNotice('');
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
      name: String(fd.get('name')),
      affected_crops: String(fd.get('affected_crops')),
      symptoms: String(fd.get('symptoms')),
      prevention: String(fd.get('prevention')),
      treatment: String(fd.get('treatment')),
      severity: String(fd.get('severity')),
      image_url: imageUrl,
      updated_at: new Date().toISOString(),
    };
    const result = editing
      ? await supabase.from('disease_knowledge_base').update(payload).eq('id', editing.id)
      : await supabase.from('disease_knowledge_base').insert(payload);
    if (result.error) { setError(result.error.message); return; }
    setNotice(editing ? 'Disease entry updated.' : 'Disease entry added.');
    setEditing(null);
    setModalOpen(false);
    setImageFile(null);
    setImageFileName('');
    formElement.reset();
    await load();
  }

  async function remove() {
    if (!supabase || !deleteTarget) return;
    const { error: delErr } = await supabase.from('disease_knowledge_base').delete().eq('id', deleteTarget.id);
    if (delErr) { setError(delErr.message); return; }
    setDeleteTarget(null);
    setNotice('Disease entry deleted.');
    await load();
  }

  function openAddModal() {
    setEditing(null);
    setImageFile(null);
    setImageFileName('');
    setModalOpen(true);
  }

  function openEditModal(item: DiseaseEntry) {
    setEditing(item);
    setImageFile(null);
    setImageFileName('');
    setModalOpen(true);
  }

  function closeModal() {
    setEditing(null);
    setModalOpen(false);
    setImageFile(null);
    setImageFileName('');
  }

  const allSeverities = ['All', ...SEVERITIES] as const;

  const filtered = items.filter((item) => {
    if (severityFilter !== 'All' && item.severity !== severityFilter) return false;
    if (search && !item.name.toLowerCase().includes(search.toLowerCase()) && !item.affected_crops.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <AdminPageShell title="Disease Knowledge Base">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}

      {/* Stats */}
      <DiseaseStats items={items} />

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            placeholder="Search diseases..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input min-h-11 w-full min-w-[200px] py-2 text-sm sm:w-auto"
          />
          <select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)} className="input min-h-11 py-2 text-sm">
            {allSeverities.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <button type="button" onClick={openAddModal} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-sky-800 px-5 py-3 text-sm font-black text-white transition-colors duration-200 hover:bg-sky-900">
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M12 5v14m7-7H5" /></svg>
          Add Disease
        </button>
      </div>

      {/* Grid */}
      {loading ? <LoadingSpinner label="Loading disease entries" /> : filtered.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 px-6 py-16 text-center">
          <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.4"><path d="M12 9v4m0 4h.01M21 12c0 4.97-4.03 9-9 9s-9-4.03-9-9 4.03-9 9-9 9 4.03 9 9Z" /></svg>
          </span>
          <p className="mt-4 text-lg font-black text-slate-950">{search || severityFilter !== 'All' ? 'No matches found' : 'No disease entries yet'}</p>
          <p className="mt-1 text-sm text-slate-500">
            {search || severityFilter !== 'All' ? 'Try different filters.' : 'Click "Add Disease" to create the first one.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item) => (
            <DiseaseCard
              key={item.id}
              item={item}
              onEdit={() => openEditModal(item)}
              onDelete={() => setDeleteTarget(item)}
            />
          ))}
        </div>
      )}

      {/* Modal */}
      <DiseaseFormModal
        open={modalOpen}
        editing={editing}
        imageFile={imageFile}
        imageFileName={imageFileName}
        onFileChange={(file, name) => { setImageFile(file); setImageFileName(name); }}
        onClose={closeModal}
        onSave={save}
      />

      {/* Delete confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Disease Entry?"
        message={`This will permanently delete "${deleteTarget?.name ?? 'this entry'}".`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={remove}
      />
    </AdminPageShell>
  );
}
