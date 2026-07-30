import { useCallback, useEffect, useState } from 'react';
import CameraCapture from '../components/CameraCapture';
import AdminPageShell from '../components/AdminPageShell';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import { supabase, orImagesBucket } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import { PAYMENT_METHODS } from '../data';
import type { DocumentRequest, DocumentTypeRecord } from '../types';

type Filters = {
  dateFrom: string;
  dateTo: string;
  documentType: string;
  paymentMethod: string;
};

export default function AdminRevenue() {
  const [requests, setRequests] = useState<DocumentRequest[]>([]);
  const [docTypes, setDocTypes] = useState<DocumentTypeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [filters, setFilters] = useState<Filters>({ dateFrom: '', dateTo: '', documentType: '', paymentMethod: '' });
  const [orTarget, setOrTarget] = useState<DocumentRequest | null>(null);
  const [orUploading, setOrUploading] = useState(false);
  const [orFile, setOrFile] = useState<File | null>(null);
  const [showCamera, setShowCamera] = useState(false);

  useEffect(() => {
    void loadAll();
  }, []);

  useRealtime('document_requests', useCallback(() => { void loadAll(); }, []));

  async function loadAll() {
    if (!supabase) return;
    setLoading(true);
    const [reqRes, typeRes] = await Promise.all([
      supabase.from('document_requests').select('*').order('created_at', { ascending: false }).limit(500),
      supabase.from('document_types').select('*').order('sort_order', { ascending: true }),
    ]);
    if (reqRes.error) setError(reqRes.error.message);
    if (typeRes.error) setError(typeRes.error.message);
    setRequests((reqRes.data ?? []) as DocumentRequest[]);
    setDocTypes((typeRes.data ?? []) as DocumentTypeRecord[]);
    setLoading(false);
  }

  const paidRequests = requests.filter((r) => r.payment_status === 'paid' && r.fee_amount != null);

  const filtered = paidRequests.filter((r) => {
    if (filters.dateFrom && new Date(r.created_at) < new Date(filters.dateFrom)) return false;
    if (filters.dateTo) {
      const end = new Date(filters.dateTo);
      end.setHours(23, 59, 59, 999);
      if (new Date(r.created_at) > end) return false;
    }
    if (filters.documentType && r.document_type !== filters.documentType) return false;
    if (filters.paymentMethod && r.payment_method !== filters.paymentMethod) return false;
    return true;
  });

  const totalRevenue = filtered.reduce((sum, r) => sum + (r.fee_amount ?? 0), 0);
  const paidCount = filtered.length;
  const avgFee = paidCount ? totalRevenue / paidCount : 0;
  const pendingVerification = requests.filter((r) => r.payment_status === 'pending_verification').length;

  function downloadCsv() {
    const header = 'Date,Resident,Contact,Document Type,Fee (PHP),Payment Method,Payment Status,OR Issued,ID\n';
    const rows = filtered.map((r) =>
      [
        new Date(r.created_at).toLocaleDateString(),
        `"${r.full_name}"`,
        r.contact_number,
        `"${r.document_type}"`,
        (r.fee_amount ?? 0).toFixed(2),
        r.payment_method ? PAYMENT_METHODS[r.payment_method]?.label ?? r.payment_method : '',
        r.payment_status,
        r.or_issued ? 'Yes' : 'No',
        r.id,
      ].join(','),
    );
    const blob = new Blob([header + rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `revenue-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleIssueOr() {
    if (!supabase || !orTarget) return;
    setOrUploading(true);
    setError('');

    let orImageUrl: string | null = null;

    if (orFile) {
      const ext = orFile.name.split('.').pop() ?? 'jpg';
      const filePath = `or-${orTarget.id}-${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage.from(orImagesBucket).upload(filePath, orFile);
      if (uploadError) { setError(uploadError.message); setOrUploading(false); return; }
      const { data: publicUrlData } = supabase.storage.from(orImagesBucket).getPublicUrl(filePath);
      orImageUrl = publicUrlData.publicUrl;
    }

    const { error: updateError } = await supabase
      .from('document_requests')
      .update({ or_issued: true, ...(orImageUrl ? { or_image_url: orImageUrl } : {}) })
      .eq('id', orTarget.id);

    setOrUploading(false);
    if (updateError) { setError(updateError.message); return; }

    setRequests((items) =>
      items.map((item) =>
        item.id === orTarget.id ? { ...item, or_issued: true, ...(orImageUrl ? { or_image_url: orImageUrl } : {}) } : item,
      ),
    );
    setOrTarget(null);
    setOrFile(null);
    setNotice('OR marked as issued.');
  }

  return (
    <AdminPageShell title="Revenue Report">
      {error ? <p className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard label="Total Revenue" value={`PHP ${totalRevenue.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`} color="emerald" />
        <SummaryCard label="Paid Requests" value={paidCount.toString()} color="blue" />
        <SummaryCard label="Average Fee" value={`PHP ${avgFee.toLocaleString('en-PH', { minimumFractionDigits: 2 })}`} color="sky" />
        <SummaryCard label="Pending Verification" value={pendingVerification.toString()} color="amber" />
      </section>

      <section className="card mt-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-black">Filter Paid Requests</h2>
            <p className="mt-1 text-sm text-slate-600">{filtered.length} of {paidRequests.length} paid request{paidRequests.length === 1 ? '' : 's'} shown</p>
          </div>
          <button type="button" onClick={downloadCsv} disabled={filtered.length === 0} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--civic-blue)] px-4 py-2 text-sm font-black text-white transition-colors duration-200 hover:bg-[var(--civic-teal)] disabled:bg-slate-400">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M12 10v6m0 0-3-3m3 3 3-3m2 8H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5.586a1 1 0 0 1 .707.293l5.414 5.414a1 1 0 0 1 .293.707V19a2 2 0 0 1-2 2Z" strokeLinecap="round" strokeLinejoin="round"/></svg>
            Export CSV
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
          <label className="grid gap-1 text-xs font-black uppercase tracking-[0.16em] text-slate-500">
            <span>From</span>
            <input type="date" value={filters.dateFrom} onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })} className="input min-h-11 py-2 text-sm normal-case tracking-normal" />
          </label>
          <label className="grid gap-1 text-xs font-black uppercase tracking-[0.16em] text-slate-500">
            <span>To</span>
            <input type="date" value={filters.dateTo} onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })} className="input min-h-11 py-2 text-sm normal-case tracking-normal" />
          </label>
          <label className="grid gap-1 text-xs font-black uppercase tracking-[0.16em] text-slate-500">
            <span>Document type</span>
            <select value={filters.documentType} onChange={(e) => setFilters({ ...filters, documentType: e.target.value })} className="input min-h-11 py-2 text-sm normal-case tracking-normal">
              <option value="">All</option>
              {docTypes.map((dt) => <option key={dt.name} value={dt.name}>{dt.name}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-xs font-black uppercase tracking-[0.16em] text-slate-500">
            <span>Payment method</span>
            <select value={filters.paymentMethod} onChange={(e) => setFilters({ ...filters, paymentMethod: e.target.value })} className="input min-h-11 py-2 text-sm normal-case tracking-normal">
              <option value="">All</option>
              {Object.entries(PAYMENT_METHODS).map(([key, pm]) => <option key={key} value={key}>{pm.label}</option>)}
            </select>
          </label>
        </div>
      </section>

      <section className="card mt-4 overflow-x-auto">
        {loading ? (
          <LoadingSpinner label="Loading revenue data" />
        ) : filtered.length === 0 ? (
          <div className="grid gap-2 py-10 text-center">
            <p className="text-base font-black text-slate-950">No paid requests match the selected filters</p>
            <p className="text-sm text-slate-600">Try adjusting the date range or clearing filters.</p>
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-700">
              <tr>
                <th className="p-2 sm:p-3">Date</th>
                <th className="p-2 sm:p-3">Resident</th>
                <th className="hidden sm:table-cell p-2 sm:p-3">Contact</th>
                <th className="hidden md:table-cell p-2 sm:p-3">Document</th>
                <th className="p-2 sm:p-3">Fee</th>
                <th className="hidden sm:table-cell p-2 sm:p-3">Method</th>
                <th className="p-2 sm:p-3">OR</th>
                <th className="p-2 sm:p-3">Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id} className="border-t align-top">
                  <td className="p-2 sm:p-3 whitespace-nowrap text-slate-600">{new Date(r.created_at).toLocaleDateString()}</td>
                  <td className="p-2 sm:p-3 font-bold">{r.full_name}</td>
                  <td className="hidden sm:table-cell p-2 sm:p-3 text-slate-600">{r.contact_number}</td>
                  <td className="hidden md:table-cell p-2 sm:p-3">{r.document_type}</td>
                  <td className="p-2 sm:p-3 font-black whitespace-nowrap">PHP {r.fee_amount?.toFixed(2)}</td>
                  <td className="hidden sm:table-cell p-2 sm:p-3">{r.payment_method ? PAYMENT_METHODS[r.payment_method]?.shortLabel ?? r.payment_method : '—'}</td>
                  <td className="p-2 sm:p-3">
                    {r.or_issued ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                        <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.4"><path d="m5 13 4 4L19 7" strokeLinecap="round" strokeLinejoin="round"/></svg>
                        Issued
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">Pending</span>
                    )}
                  </td>
                  <td className="p-2 sm:p-3">
                    {r.or_issued ? (
                      <span className="text-xs text-slate-400">Done</span>
                    ) : (
                      <button type="button" onClick={() => setOrTarget(r)} className="text-xs font-bold text-[var(--civic-blue)] underline transition-colors duration-200 hover:text-[var(--civic-teal)]">
                        Issue OR
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {orTarget ? (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-slate-950/60 px-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="or-issue-title">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h2 id="or-issue-title" className="font-serif text-2xl font-bold text-slate-950">Issue Official Receipt</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Mark that an OR has been issued for <span className="font-bold">{orTarget.full_name}</span>.
              Optionally upload or take a photo of the OR.
            </p>
            <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/60 p-3 text-sm">
              <p><span className="font-bold">Document:</span> {orTarget.document_type}</p>
              <p><span className="font-bold">Fee:</span> PHP {orTarget.fee_amount?.toFixed(2)}</p>
              <p><span className="font-bold">Method:</span> {orTarget.payment_method ? PAYMENT_METHODS[orTarget.payment_method]?.label ?? orTarget.payment_method : '—'}</p>
            </div>

            <div className="mt-5 grid gap-3">
              <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Attach OR Image — optional</p>

              <input type="file" accept="image/*" onChange={(e) => setOrFile(e.target.files?.[0] ?? null)} className="hidden" id="revenue-or-upload" />

              <div className="flex flex-wrap gap-2">
                <label htmlFor="revenue-or-upload" className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 transition-colors duration-200 hover:bg-slate-50">
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2M7 10l5 5 5-5M12 15V3" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  Upload
                </label>
                <button type="button" onClick={() => setShowCamera(true)} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 transition-colors duration-200 hover:bg-slate-50">
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M3 9a2 2 0 0 1 2-2h.93a2 2 0 0 0 1.664-.89l.812-1.22A2 2 0 0 1 10.07 4h3.86a2 2 0 0 1 1.664.89l.812 1.22A2 2 0 0 0 18.07 7H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9Z" strokeLinecap="round" strokeLinejoin="round"/><circle cx="12" cy="13" r="3" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  Take Photo
                </button>
                {orFile ? (
                  <button type="button" onClick={() => setOrFile(null)} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-bold text-red-700 transition-colors duration-200 hover:bg-red-50">
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round"/></svg>
                    Remove
                  </button>
                ) : null}
              </div>

              {orFile ? (
                <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                  <img src={URL.createObjectURL(orFile)} alt="Preview" className="h-12 w-12 rounded-lg object-cover ring-1 ring-slate-200" />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-800 truncate">{orFile.name}</p>
                    <p className="text-xs text-slate-500">{(orFile.size / 1024).toFixed(1)} KB</p>
                  </div>
                </div>
              ) : null}
            </div>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => { setOrTarget(null); setOrFile(null); }} className="btn-secondary">Cancel</button>
              <button type="button" disabled={orUploading} onClick={handleIssueOr} className="inline-flex min-h-11 items-center justify-center rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white transition-colors duration-200 hover:bg-emerald-800 disabled:bg-slate-400">
                {orUploading ? 'Uploading...' : 'Issue OR'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {showCamera ? (
        <CameraCapture
          onCapture={(file) => { setOrFile(file); setShowCamera(false); }}
          onClose={() => setShowCamera(false)}
        />
      ) : null}
    </AdminPageShell>
  );
}

function SummaryCard({ label, value, color }: { label: string; value: string; color: 'emerald' | 'blue' | 'sky' | 'amber' }) {
  const colors: Record<string, { border: string; bg: string; text: string; dot: string }> = {
    emerald: { border: 'border-emerald-200', bg: 'bg-emerald-50', text: 'text-emerald-800', dot: 'bg-emerald-500' },
    blue: { border: 'border-blue-200', bg: 'bg-blue-50', text: 'text-blue-800', dot: 'bg-blue-500' },
    sky: { border: 'border-sky-200', bg: 'bg-sky-50', text: 'text-sky-800', dot: 'bg-sky-500' },
    amber: { border: 'border-amber-200', bg: 'bg-amber-50', text: 'text-amber-800', dot: 'bg-amber-500' },
  };
  const c = colors[color];
  return (
    <div className={`rounded-2xl border ${c.border} ${c.bg} p-4 shadow-sm`}>
      <div className="flex items-center gap-2">
        <span className={`h-2 w-2 rounded-full ${c.dot}`} />
        <p className={`text-[11px] font-black uppercase tracking-[0.16em] ${c.text}`}>{label}</p>
      </div>
      <p className={`mt-2 text-2xl font-black ${c.text}`}>{value}</p>
    </div>
  );
}
