import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { DocumentTypeRecord } from '../types';

export default function AdminDocumentTypes() {
  const [types, setTypes] = useState<DocumentTypeRecord[]>([]);
  const [editing, setEditing] = useState<DocumentTypeRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<DocumentTypeRecord | null>(null);

  useEffect(() => {
    void loadTypes();
  }, []);

  useRealtime('document_types', useCallback(() => { void loadTypes(); }, []));

  async function loadTypes() {
    if (!supabase) return;
    setLoading(true);
    const { data, error: fetchError } = await supabase.from('document_types').select('*').order('sort_order', { ascending: true });
    if (fetchError) setError(fetchError.message);
    setTypes((data ?? []) as DocumentTypeRecord[]);
    setLoading(false);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setError('');
    setNotice('');
    const fd = new FormData(event.currentTarget);
    const name = String(fd.get('name')).trim();
    if (!name) { setError('Name is required.'); return; }
    const isPaid = fd.get('is_paid') === 'on';
    const defaultFee = Number(fd.get('default_fee'));
    const sortOrder = Number(fd.get('sort_order'));
    const payload = { name, is_paid: isPaid, default_fee: defaultFee, sort_order: sortOrder, updated_at: new Date().toISOString() };
    const result = editing
      ? await supabase.from('document_types').update(payload).eq('id', editing.id)
      : await supabase.from('document_types').insert(payload);
    if (result.error) { setError(result.error.message); return; }
    setNotice(editing ? 'Document type updated successfully.' : 'Document type added successfully.');
    setEditing(null);
    event.currentTarget.reset();
    await loadTypes();
  }

  async function remove() {
    if (!supabase || !deleteTarget) return;
    const { error: deleteError } = await supabase.from('document_types').delete().eq('id', deleteTarget.id);
    if (deleteError) { setError(deleteError.message); return; }
    setDeleteTarget(null);
    setNotice('Document type deleted successfully.');
    await loadTypes();
  }

  function startEdit(item: DocumentTypeRecord) {
    setEditing(item);
    setNotice('');
  }

  return (
    <AdminPageShell title="Document Types">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}
      <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <form key={editing?.id ?? 'new'} onSubmit={save} className="card grid gap-3">
          <h2 className="text-xl font-black">{editing ? 'Edit Document Type' : 'Add Document Type'}</h2>
          <div className="grid gap-1">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Name</label>
            <input name="name" required defaultValue={editing?.name ?? ''} placeholder="e.g. Barangay Clearance" className="input" />
          </div>
          <div className="grid gap-1">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Default Fee (PHP)</label>
            <input name="default_fee" type="number" min="0" step="0.01" defaultValue={editing?.default_fee ?? 0} className="input" />
          </div>
          <div className="grid gap-1">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Sort Order</label>
            <input name="sort_order" type="number" min="0" step="1" defaultValue={editing?.sort_order ?? 0} className="input" />
          </div>
          <label className="inline-flex items-center gap-3 rounded-lg bg-slate-50 px-4 py-3 text-sm font-bold text-slate-800 ring-1 ring-slate-200">
            <input name="is_paid" type="checkbox" defaultChecked={editing?.is_paid ?? false} className="h-4 w-4 accent-[var(--civic-blue)]" />
            <span>Paid document (requires payment)</span>
          </label>
          <button className="btn-primary" type="submit">{editing ? 'Update' : 'Add'} Document Type</button>
          {editing ? <button type="button" onClick={() => setEditing(null)} className="btn-secondary">Cancel Edit</button> : null}
        </form>
        <div className="card">
          <h2 className="text-xl font-black">Document Type List ({types.length})</h2>
          {loading ? <LoadingSpinner label="Loading document types" /> : types.length === 0 ? (
            <p className="mt-5 text-sm text-slate-500">No document types yet. Add one using the form.</p>
          ) : (
            <div className="mt-5 grid gap-3">
              {types.map((item) => (
                <div key={item.id} className="rounded-lg border border-slate-200 bg-white p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-bold text-slate-900">{item.name}</p>
                      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span>Fee: ₱{item.default_fee}</span>
                        <span>Order: {item.sort_order}</span>
                        <span className={item.is_paid ? 'text-amber-700' : 'text-emerald-700'}>
                          {item.is_paid ? 'Paid' : 'Free'}
                        </span>
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button className="btn-secondary py-2 text-xs" onClick={() => startEdit(item)}>Edit</button>
                      <button className="rounded-lg bg-red-50 px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-100" onClick={() => setDeleteTarget(item)}>Delete</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Document Type?"
        message={`This will permanently delete "${deleteTarget?.name ?? 'this document type'}". This action cannot be undone.`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={remove}
      />
    </AdminPageShell>
  );
}
