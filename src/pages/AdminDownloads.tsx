import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { agricultureDocumentsBucket, supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { AgDocument } from '../types';

export default function AdminDownloads() {
  const [documents, setDocuments] = useState<AgDocument[]>([]);
  const [editing, setEditing] = useState<AgDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<AgDocument | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState('');

  useEffect(() => {
    void load();
  }, []);

  useRealtime('agricultural_documents', useCallback(() => { void load(); }, []));

  async function load() {
    if (!supabase) return;
    setLoading(true);
    const { data, error: fetchError } = await supabase.from('agricultural_documents').select('*').order('created_at', { ascending: false }).limit(100);
    if (fetchError) setError(fetchError.message);
    setDocuments((data ?? []) as AgDocument[]);
    setLoading(false);
  }

  function formatFileSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setError('');
    setNotice('');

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
    setNotice(editing ? 'Document updated successfully.' : 'Document added successfully.');
    setEditing(null);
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
    setNotice('Document deleted successfully.');
    await load();
  }

  return (
    <AdminPageShell title="Agricultural Documents">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}

      <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <form key={editing?.id ?? 'new-doc'} onSubmit={save} className="card grid gap-3">
          <h2 className="text-xl font-black">{editing ? 'Edit Document' : 'Add Document'}</h2>
          <div className="grid gap-1">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Title</label>
            <input name="title" required defaultValue={editing?.title ?? ''} placeholder="Document title" className="input" />
          </div>
          <div className="grid gap-1">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Description</label>
            <textarea name="description" required rows={3} defaultValue={editing?.description ?? ''} placeholder="Brief description of the document..." className="input" />
          </div>
          <div className="grid gap-1">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Category</label>
            <input name="category" required defaultValue={editing?.category ?? ''} placeholder="e.g. Manual, Form, Publication, Guide" className="input" />
          </div>
          <div className="grid gap-2">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">File (PDF, DOC, XLS, etc.)</label>
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center transition-colors duration-200 hover:border-emerald-300 hover:bg-emerald-50">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-emerald-100 text-emerald-800">
                <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" /></svg>
              </span>
              <span className="text-sm font-black text-emerald-800">{fileName || 'Choose a file from your device'}</span>
              {file ? <span className="text-xs text-slate-500">{formatFileSize(file.size)}</span> : <span className="text-xs text-slate-500">PDF, DOC, XLS, or other formats</span>}
              <input type="file" onChange={(e) => { const f = e.target.files?.[0] ?? null; setFile(f); setFileName(f?.name ?? ''); }} className="sr-only" />
            </label>
            {editing?.file_url && !file ? <p className="text-xs text-slate-500">Current file will be kept.</p> : null}
          </div>
          <button className="btn-primary" type="submit">{editing ? 'Update Document' : 'Add Document'}</button>
          {editing ? <button type="button" onClick={() => { setEditing(null); setFile(null); setFileName(''); }} className="btn-secondary">Cancel Edit</button> : null}
        </form>

        <div className="card">
          <h2 className="text-xl font-black">Documents ({documents.length})</h2>
          {loading ? <LoadingSpinner label="Loading documents" /> : documents.length === 0 ? (
            <p className="mt-5 text-sm text-slate-500">No documents yet. Add one using the form.</p>
          ) : (
            <div className="mt-5 grid gap-3">
              {documents.map((item) => (
                <div key={item.id} className="rounded-lg border border-slate-200 bg-white p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-slate-900">{item.title}</p>
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.14em] text-emerald-800 ring-1 ring-emerald-200">{item.category}</span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-sm text-slate-600">{item.description}</p>
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                        {item.file_size ? <span>Size: {formatFileSize(item.file_size)}</span> : null}
                        <span>Downloads: {item.download_count}</span>
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button className="btn-secondary py-2 text-xs" onClick={() => { setEditing(item); setFile(null); setFileName(''); }}>Edit</button>
                      <button className="rounded-lg bg-red-50 px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-100" onClick={() => setDeleteTarget(item)}>Delete</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete Document?" message={`Permanently delete "${deleteTarget?.title ?? 'this document'}"?`} confirmLabel="Delete" onCancel={() => setDeleteTarget(null)} onConfirm={remove} />
    </AdminPageShell>
  );
}
