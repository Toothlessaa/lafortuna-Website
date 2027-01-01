import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';
import { paymentImageAccept, readPaymentImage } from '../lib/paymentImage';
import { useRealtime } from '../lib/useRealtime';
import type { DocumentTypeRecord, PaymentSettings } from '../types';

// ─── DocumentTypeStats ─────────────────────────────────────────────────────

function DocumentTypeStats({ items }: { items: DocumentTypeRecord[] }) {
  const total = items.length;
  const paid = items.filter((i) => i.is_paid).length;
  const free = items.filter((i) => !i.is_paid).length;

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
      {[
        { label: 'Total Types', value: total, color: 'text-slate-950' },
        { label: 'Paid', value: paid, color: 'text-amber-700' },
        { label: 'Free', value: free, color: 'text-emerald-700' },
      ].map((stat) => (
        <div key={stat.label} className="card text-center">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">{stat.label}</p>
          <p className={`mt-2 font-serif text-3xl font-bold ${stat.color}`}>{stat.value}</p>
        </div>
      ))}
    </div>
  );
}

// ─── DocumentTypeCard ─────────────────────────────────────────────────────

function DocumentTypeCard({
  item,
  onEdit,
  onDelete,
}: {
  item: DocumentTypeRecord;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <p className="text-base font-black text-slate-900 leading-tight">{item.name}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide text-slate-600">₱{item.default_fee}</span>
            <span className="text-xs text-slate-400">Order: {item.sort_order}</span>
            <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide ring-1 ${item.is_paid ? 'bg-amber-50 text-amber-700 ring-amber-200' : 'bg-emerald-50 text-emerald-700 ring-emerald-200'}`}>
              {item.is_paid ? 'Paid' : 'Free'}
            </span>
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

// ─── DocumentTypeFormModal ────────────────────────────────────────────────

function DocumentTypeFormModal({
  open,
  editing,
  onClose,
  onSave,
}: {
  open: boolean;
  editing: DocumentTypeRecord | null;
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
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/60 px-4 py-8 backdrop-blur-sm" onClick={onClose} onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }} role="dialog" aria-modal="true" aria-label={editing ? 'Edit document type' : 'Add document type'}>
      <form key={editing?.id ?? 'new'} onSubmit={onSave} className="w-full max-w-xl rounded-3xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-xl font-black text-slate-900">{editing ? 'Edit Document Type' : 'New Document Type'}</h2>
          <button type="button" onClick={onClose} className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M6 6 18 18M18 6 6 18" /></svg>
          </button>
        </div>

        <div className="grid gap-5 px-6 py-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Name</label>
              <input name="name" required defaultValue={editing?.name ?? ''} placeholder="e.g. Barangay Clearance" className="input" />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Default Fee (PHP)</label>
              <input name="default_fee" type="number" min="0" step="0.01" defaultValue={editing?.default_fee ?? 0} className="input" />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Sort Order</label>
              <input name="sort_order" type="number" min="0" step="1" defaultValue={editing?.sort_order ?? 0} className="input" />
            </div>
          </div>

          <label className="inline-flex items-center gap-3 rounded-lg bg-slate-50 px-4 py-3 text-sm font-bold text-slate-800 ring-1 ring-slate-200">
            <input name="is_paid" type="checkbox" defaultChecked={editing?.is_paid ?? false} className="h-4 w-4 accent-[var(--civic-blue)]" />
            <span>Paid document (requires payment)</span>
          </label>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 px-6 py-4">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" className="btn-primary">{editing ? 'Update' : 'Add'} Document Type</button>
        </div>
      </form>
    </div>
  );
}

// ─── PaymentSettingsPanel ─────────────────────────────────────────────────

function QrField({ name, label, initial }: { name: string; label: string; initial?: string | null }) {
  const [image, setImage] = useState(initial ?? '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function preview(file: File) {
    setLoading(true);
    setError('');
    setImage('');
    try {
      const { image } = await readPaymentImage(file, 5);
      const canvas = document.createElement('canvas');
      // Photos can grow when converted to PNG. Fit the database's 512 KiB limit.
      for (const size of [1200, 900, 675, 500, 340]) {
        const scale = Math.min(1, size / Math.max(image.naturalWidth, image.naturalHeight));
        canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
        const ctx = canvas.getContext('2d')!;
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        const png = canvas.toDataURL('image/png');
        if (png.length <= 699074) { setImage(png); return; }
      }
      throw Error('Crop the image to the QR code with its white border and try again.');
    } catch (err) {
      setError(err instanceof Error && !(err instanceof DOMException) ? err.message : 'Cannot read this image. Choose another file.');
    } finally { setLoading(false); }
  }

  return <div className="grid content-start gap-2 text-sm">
    <input type="hidden" name={name} value={image} disabled={loading || !!error} />
    <label className="grid gap-2 font-bold">{label} QR (optional)
        <input className="input font-normal" type="file" accept={paymentImageAccept} disabled={loading}
        onChange={e => { const file = e.target.files?.[0]; e.target.value = ''; if (file) void preview(file); }} />
    </label>
    {loading && <p role="status">Preparing preview…</p>}
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {image && <img className="mx-auto max-h-64" src={image} alt={`${label} QR preview`} />}
    {(image || error) && <button type="button" className="btn-secondary" onClick={() => { setImage(''); setError(''); }}>Remove {label} QR</button>}
  </div>;
}

function PaymentSettingsPanel() {
  const [settings, setSettings] = useState<PaymentSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => { void load(); }, []);

  async function load() {
    if (!supabase) return;
    const { data, error: fetchError } = await supabase.from('payment_settings').select('*').eq('id', 1).maybeSingle();
    if (fetchError) setError(fetchError.message);
    setSettings((data ?? null) as PaymentSettings | null);
    setLoading(false);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || saving) return;
    setError(''); setNotice('');
    const fd = new FormData(event.currentTarget);
    if (!fd.has('gcash_qr') || !fd.has('landbank_qr')) {
      setError('Wait for both previews or remove the invalid image before saving.');
      return;
    }
    const payload = {
      gcash_name: String(fd.get('gcash_name') ?? '').trim(),
      gcash_number: String(fd.get('gcash_number') ?? '').trim(),
      landbank_name: String(fd.get('landbank_name') ?? '').trim(),
      landbank_account: String(fd.get('landbank_account') ?? '').trim(),
      gcash_qr: fd.get('gcash_qr') || null,
      landbank_qr: fd.get('landbank_qr') || null,
      notes: String(fd.get('notes') ?? '').trim(),
    };
    if (settings && ((payload.gcash_qr && payload.gcash_qr === settings.gcash_qr && payload.gcash_number !== settings.gcash_number) ||
      (payload.landbank_qr && payload.landbank_qr === settings.landbank_qr && payload.landbank_account !== settings.landbank_account))) {
      setError('Replace or remove the QR code for the changed account number.');
      return;
    }
    if (!payload.gcash_name || !payload.gcash_number || !payload.landbank_name || !payload.landbank_account) {
      setError('Complete the GCash and LANDBANK account details.');
      return;
    }
    setSaving(true);
    const user = (await supabase.auth.getUser()).data.user;
    const { error: saveError } = await supabase.from('payment_settings').upsert({
      id: 1, ...payload, updated_at: new Date().toISOString(), updated_by: user?.id ?? null,
    });
    setSaving(false);
    if (saveError) { setError(saveError.message); return; }
    setNotice('Payment details updated.');
    await load();
  }

  if (loading) return <div className="card"><LoadingSpinner label="Loading payment details" /></div>;

  return (
    <section className="card">
      <div className="mb-4">
        <h2 className="text-xl font-black text-slate-900">Online Payment Details</h2>
        <p className="mt-1 text-sm text-slate-600">GCash and LANDBANK account details shown to residents before they upload their payment screenshot.</p>
      </div>
      {error ? <p className="mb-3 rounded-lg bg-red-50 p-3 text-sm font-bold text-red-800" role="alert">{error}</p> : null}
      {notice ? <p className="mb-3 rounded-lg bg-emerald-50 p-3 text-sm font-bold text-emerald-800" role="status">{notice}</p> : null}
      <form key={settings?.updated_at ?? 'payment-settings'} onSubmit={save} className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500" htmlFor="gcash_name">GCash Account Name</label>
            <input id="gcash_name" name="gcash_name" required defaultValue={settings?.gcash_name ?? ''} className="input" placeholder="Barangay La Fortuna" />
          </div>
          <div className="grid gap-1.5">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500" htmlFor="gcash_number">GCash Number</label>
            <input id="gcash_number" name="gcash_number" required inputMode="tel" defaultValue={settings?.gcash_number ?? ''} className="input" placeholder="09XX XXX XXXX" />
          </div>
          <div className="grid gap-1.5">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500" htmlFor="landbank_name">LANDBANK Account Name</label>
            <input id="landbank_name" name="landbank_name" required defaultValue={settings?.landbank_name ?? ''} className="input" placeholder="Barangay La Fortuna" />
          </div>
          <div className="grid gap-1.5">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500" htmlFor="landbank_account">LANDBANK Account Number</label>
            <input id="landbank_account" name="landbank_account" required defaultValue={settings?.landbank_account ?? ''} className="input" placeholder="Account number" />
          </div>
        </div>
        <p className="text-sm text-slate-600">Upload the official reusable receiving QR from each app, without a fixed amount (PNG, JPEG, or JPG only, up to 5 MB). Scan the preview to verify the recipient before saving. These images will be public.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <QrField name="gcash_qr" label="GCash" initial={settings?.gcash_qr} />
          <QrField name="landbank_qr" label="LANDBANK" initial={settings?.landbank_qr} />
        </div>
        <div className="grid gap-1.5">
          <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500" htmlFor="payment_notes">Notes (optional)</label>
          <textarea id="payment_notes" name="notes" rows={2} defaultValue={settings?.notes ?? ''} className="input" placeholder="e.g. Use your Tracking ID as the payment note." />
        </div>
        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Save Payment Details'}</button>
        </div>
      </form>
    </section>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────

export default function AdminDocumentTypes() {
  const [items, setItems] = useState<DocumentTypeRecord[]>([]);
  const [editing, setEditing] = useState<DocumentTypeRecord | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<DocumentTypeRecord | null>(null);
  const [search, setSearch] = useState('');

  useEffect(() => { void load(); }, []);
  useRealtime('document_types', useCallback(() => { void load(); }, []));

  async function load() {
    if (!supabase) return;
    setLoading(true);
    const { data, error: fetchError } = await supabase.from('document_types').select('*').order('sort_order', { ascending: true });
    if (fetchError) setError(fetchError.message);
    setItems((data ?? []) as DocumentTypeRecord[]);
    setLoading(false);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setError(''); setNotice('');
    const formElement = event.currentTarget;
    const fd = new FormData(formElement);
    const name = String(fd.get('name')).trim();
    if (!name) { setError('Name is required.'); return; }
    const isPaid = fd.get('is_paid') === 'on';
    const defaultFee = isPaid ? Number(fd.get('default_fee')) : 0;
    if (isPaid && defaultFee <= 0) { setError('Enter a positive cash fee for paid documents.'); return; }
    const sortOrder = Number(fd.get('sort_order'));
    const payload = { name, is_paid: isPaid, default_fee: defaultFee, sort_order: sortOrder, updated_at: new Date().toISOString() };
    const result = editing
      ? await supabase.from('document_types').update(payload).eq('id', editing.id)
      : await supabase.from('document_types').insert(payload);
    if (result.error) { setError(result.error.message); return; }
    setNotice(editing ? 'Document type updated.' : 'Document type added.');
    setEditing(null);
    setModalOpen(false);
    formElement.reset();
    await load();
  }

  async function remove() {
    if (!supabase || !deleteTarget) return;
    const { error: deleteError } = await supabase.from('document_types').delete().eq('id', deleteTarget.id);
    if (deleteError) { setError(deleteError.message); return; }
    setDeleteTarget(null);
    setNotice('Document type deleted.');
    await load();
  }

  function openAddModal() {
    setEditing(null);
    setModalOpen(true);
  }

  function openEditModal(item: DocumentTypeRecord) {
    setEditing(item);
    setModalOpen(true);
  }

  function closeModal() {
    setEditing(null);
    setModalOpen(false);
  }

  const filtered = items.filter((item) => {
    if (search && !item.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <AdminPageShell title="Document Types">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}

      <PaymentSettingsPanel />

      {/* Stats */}
      <DocumentTypeStats items={items} />

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            placeholder="Search document types..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input min-h-11 w-full min-w-[200px] py-2 text-sm sm:w-auto"
          />
        </div>
        <button type="button" onClick={openAddModal} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-sky-800 px-5 py-3 text-sm font-black text-white transition-colors duration-200 hover:bg-sky-900">
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M12 5v14m7-7H5" /></svg>
          Add Document Type
        </button>
      </div>

      {/* Grid */}
      {loading ? <LoadingSpinner label="Loading document types" /> : filtered.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 px-6 py-16 text-center">
          <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.4"><path d="M9 12h6m-6 4h6m2 5H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5.586a1 1 0 0 1 .707.293l5.414 5.414a1 1 0 0 1 .293.707V19a2 2 0 0 1-2 2Z" /></svg>
          </span>
          <p className="mt-4 text-lg font-black text-slate-950">{search ? 'No matches found' : 'No document types yet'}</p>
          <p className="mt-1 text-sm text-slate-500">
            {search ? 'Try different search terms.' : 'Click "Add Document Type" to create the first one.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item) => (
            <DocumentTypeCard
              key={item.id}
              item={item}
              onEdit={() => openEditModal(item)}
              onDelete={() => setDeleteTarget(item)}
            />
          ))}
        </div>
      )}

      {/* Modal */}
      <DocumentTypeFormModal
        open={modalOpen}
        editing={editing}
        onClose={closeModal}
        onSave={save}
      />

      {/* Delete confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Document Type?"
        message={`This will permanently delete "${deleteTarget?.name ?? 'this document type'}".`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={remove}
      />
    </AdminPageShell>
  );
}
