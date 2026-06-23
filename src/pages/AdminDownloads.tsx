import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { agricultureDocumentsBucket, supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { AgDocument } from '../types';

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function DocStats({ documents }: { documents: AgDocument[] }) {
  const total = documents.length;
  const uniqueCategories = new Set(documents.map((d) => d.category)).size;

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-2">
      {[
        { label: 'Total Documents', value: total, color: 'text-slate-950' },
        { label: 'Categories', value: uniqueCategories, color: 'text-emerald-700' },
      ].map((stat) => (
        <div key={stat.label} className="card text-center">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">{stat.label}</p>
          <p className={`mt-2 font-serif text-3xl font-bold ${stat.color}`}>{stat.value}</p>
        </div>
      ))}
    </div>
  );
}

function DocCard({
  doc,
  onEdit,
  onDelete,
}: {
  doc: AgDocument;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
      <div className="flex h-44 items-center justify-center bg-gradient-to-br from-emerald-100 via-sky-50 to-white">
        <svg className="h-16 w-16 text-emerald-800/25" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.3"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Z" /><path d="M14 2v6h6" /></svg>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-start justify-between gap-3">
            <p className="text-base font-black text-slate-900 leading-tight">{doc.title}</p>
            <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide ring-1 ring-emerald-200 text-emerald-800">
              {doc.category}
            </span>
          </div>
          <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">{doc.description}</p>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
            {doc.file_size ? <span>Size: {formatFileSize(doc.file_size)}</span> : null}
            <span>Downloads: {doc.download_count}</span>
          </div>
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

function DocFormModal({
  open,
  editing,
  file,
  fileName,
  onFileChange,
  onClose,
  onSave,
}: {
  open: boolean;
  editing: AgDocument | null;
  file: File | null;
  fileName: string;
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
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/60 px-4 py-8 backdrop-blur-sm" onClick={onClose} onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }} role="dialog" aria-modal="true" aria-label={editing ? 'Edit document' : 'Add document'}>
      <form key={editing?.id ?? 'new'} onSubmit={onSave} className="w-full max-w-xl rounded-3xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-xl font-black text-slate-900">{editing ? 'Edit Document' : 'New Document'}</h2>
          <button type="button" onClick={onClose} className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M6 6 18 18M18 6 6 18" /></svg>
          </button>
        </div>

        <div className="grid gap-5 px-6 py-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Title</label>
              <input name="title" required defaultValue={editing?.title ?? ''} placeholder="Document title" className="input" />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Category</label>
              <input name="category" required defaultValue={editing?.category ?? ''} placeholder="e.g. Manual, Form, Guide" className="input" />
            </div>
          </div>

          <div className="grid gap-1.5">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Description</label>
            <textarea name="description" required rows={3} defaultValue={editing?.description ?? ''} placeholder="Brief description of the document..." className="input" />
          </div>

          <div className="grid gap-1.5">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">File</label>
            <div className="flex flex-wrap items-start gap-4">
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-5 py-4 transition-colors duration-200 hover:border-emerald-300 hover:bg-emerald-50">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-800">
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" /></svg>
                </span>
                <div>
                  <p className="text-sm font-black text-emerald-800">{fileName || 'Choose file'}</p>
                  <p className="text-[10px] text-slate-500">PDF, DOC, XLS, etc.</p>
                </div>
                <input type="file" onChange={(e) => { const f = e.target.files?.[0] ?? null; onFileChange(f, f?.name ?? ''); }} className="sr-only" />
              </label>
              {editing?.file_url && !file ? (
                <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white p-2">
                  <p className="text-xs text-slate-500">Current file kept</p>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 px-6 py-4">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" className="btn-primary">{editing ? 'Update' : 'Add'} Document</button>
        </div>
      </form>
    </div>
  );
}

export default function AdminDownloads() {
  const [documents, setDocuments] = useState<AgDocument[]>([]);
  const [editing, setEditing] = useState<AgDocument | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<AgDocument | null>(null);
  const [search, setSearch] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState('');

  useEffect(() => { void load(); }, []);
  useRealtime('agricultural_documents', useCallback(() => { void load(); }, []));

  async function load() {
    if (!supabase) return;
    setLoading(true);
    const { data, error: fetchError } = await supabase.from('agricultural_documents').select('*').order('created_at', { ascending: false }).limit(100);
    if (fetchError) setError(fetchError.message);
    setDocuments((data ?? []) as AgDocument[]);
    setLoading(false);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setError(''); setNotice('');

    const fd = new FormData(event.currentTarget);
    let file_url = editing?.file_url ?? '';
    let file_size = editing?.file_size ?? null;

    if (file) {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-');
      const filePath = `${Date.now()}-${safeName}`;
      const { error: uploadError } = await supabase.storage.from(agricultureDocumentsBucket).upload(filePath, file, { upsert: false });
      if (uploadError) { setError(`File upload failed: ${uploadError.message}`); return; }
      const { data: pub } = supabase.storage.from(agricultureDocumentsBucket).getPublicUrl(filePath);
      file_url = pub.publicUrl;
      file_size = file.size;
    } else if (!editing) {
      setError('Please select a file to upload.');
      return;
    }

    const payload: Record<string, unknown> = {
      title: String(fd.get('title')),
      description: String(fd.get('description')),
      category: String(fd.get('category')),
      file_url,
      file_size,
      updated_at: new Date().toISOString(),
    };

    if (!editing) {
      payload.download_count = 0;
    }

    const result = editing
      ? await supabase.from('agricultural_documents').update(payload).eq('id', editing.id)
      : await supabase.from('agricultural_documents').insert(payload);
    if (result.error) { setError(result.error.message); return; }
    setNotice(editing ? 'Document updated.' : 'Document added.');
    setEditing(null);
    setModalOpen(false);
    setFile(null);
    setFileName('');
    event.currentTarget.reset();
    await load();
  }

  async function remove() {
    if (!supabase || !deleteTarget) return;
    const { error: deleteError } = await supabase.from('agricultural_documents').delete().eq('id', deleteTarget.id);
    if (deleteError) { setError(deleteError.message); return; }
    setDeleteTarget(null);
    setNotice('Document deleted.');
    await load();
  }

  function openAddModal() {
    setEditing(null);
    setFile(null);
    setFileName('');
    setModalOpen(true);
  }

  function openEditModal(doc: AgDocument) {
    setEditing(doc);
    setFile(null);
    setFileName('');
    setModalOpen(true);
  }

  function closeModal() {
    setEditing(null);
    setModalOpen(false);
    setFile(null);
    setFileName('');
  }

  const filtered = search
    ? documents.filter((d) => d.title.toLowerCase().includes(search.toLowerCase()) || d.category.toLowerCase().includes(search.toLowerCase()))
    : documents;

  return (
    <AdminPageShell title="Agricultural Documents">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}

      <DocStats documents={documents} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <input
          type="search"
          placeholder="Search documents..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="input min-h-11 w-full min-w-[200px] py-2 text-sm sm:w-64"
        />
        <button type="button" onClick={openAddModal} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-sky-800 px-5 py-3 text-sm font-black text-white transition-colors duration-200 hover:bg-sky-900">
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M12 5v14m7-7H5" /></svg>
          Add Document
        </button>
      </div>

      {loading ? <LoadingSpinner label="Loading documents" /> : filtered.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 px-6 py-16 text-center">
          <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.4"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Z" /></svg>
          </span>
          <p className="mt-4 text-lg font-black text-slate-950">{search ? 'No matches found' : 'No documents yet'}</p>
          <p className="mt-1 text-sm text-slate-500">
            {search ? 'Try a different search.' : 'Click "Add Document" to create the first one.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item) => (
            <DocCard
              key={item.id}
              doc={item}
              onEdit={() => openEditModal(item)}
              onDelete={() => setDeleteTarget(item)}
            />
          ))}
        </div>
      )}

      <DocFormModal
        open={modalOpen}
        editing={editing}
        file={file}
        fileName={fileName}
        onFileChange={(f, name) => { setFile(f); setFileName(name); }}
        onClose={closeModal}
        onSave={save}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Document?"
        message={`Permanently delete "${deleteTarget?.title ?? 'this document'}"?`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={remove}
      />
    </AdminPageShell>
  );
}
