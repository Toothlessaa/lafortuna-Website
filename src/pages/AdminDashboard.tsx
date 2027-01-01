import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import DocumentRequestForm from '../components/DocumentRequestForm';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import { paymentProofsBucket, supabase } from '../lib/supabaseClient';
import type { DocumentRequest, RequestStatus } from '../types';

const transitions: Record<RequestStatus, RequestStatus[]> = {
  Pending: ['Processing', 'Rejected'], Processing: ['Ready for Pickup', 'Rejected'],
  'Ready for Pickup': ['Released'], Released: [], Rejected: [],
};
const statuses = Object.keys(transitions) as RequestStatus[];
const heading = 'text-[11px] font-black uppercase tracking-[0.16em] text-slate-500';
const panel = 'rounded-2xl border border-slate-200 bg-slate-50/60 p-3';
type Change = { request: DocumentRequest; status: RequestStatus };

function paymentMethodLabel(method: string | null) {
  return method === 'gcash' ? 'GCash' : method === 'landbank' ? 'LANDBANK' : method === 'cash' ? 'Cash' : '—';
}

export default function AdminDashboard() {
  const [rows, setRows] = useState<DocumentRequest[]>([]);
  const [certificateTypes, setCertificateTypes] = useState<string[]>([]);
  const [walkIn, setWalkIn] = useState(false);
  const [page, setPage] = useState(0);
  const [filter, setFilter] = useState('All');
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [change, setChange] = useState<Change | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [proofQueue, setProofQueue] = useState<DocumentRequest[]>([]);
  const [proofUrls, setProofUrls] = useState<Record<string, string>>({});
  const [proofLoading, setProofLoading] = useState(true);
  const [proofViewer, setProofViewer] = useState<{ name: string; url: string } | null>(null);
  const [decision, setDecision] = useState<{ request: DocumentRequest; accept: boolean } | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const reload = () => setRevision(n => n + 1);

  useEffect(() => {
    void supabase?.from('certificate_types').select('id').eq('is_active', true).then(({data}) => {
      setCertificateTypes(data?.map(row => row.id) ?? []);
    });
    const timer = window.setInterval(() => { if (!document.hidden) reload(); }, 60000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    let current = true;
    void Promise.all(statuses.map(status => client.from('document_requests').select('id', {head: true, count: 'exact'}).eq('status', status)))
      .then(results => {
        if (!current || results.some(r => r.error)) return;
        const byStatus = Object.fromEntries(statuses.map((status, i) => [status, results[i].count ?? 0]));
        setCounts({ ...byStatus, All: Object.values(byStatus).reduce((sum, n) => sum + n, 0) });
      });
    return () => { current = false; };
  }, [revision]);

  useEffect(() => {
    if (!supabase) return;
    let current = true;
    const query = supabase.from('document_requests').select('*').order('created_at', { ascending: false }).order('id');
    if (filter !== 'All') query.eq('status', filter);
    void query.range(page * 25, page * 25 + 25).then(({ data, error }) => {
      if (!current) return;
      setRows(data ?? []);
      setLoading(false);
      if (error) setError(error.message);
      else if (!data.length && page) setPage(page - 1);
    });
    return () => { current = false; };
  }, [revision, page, filter]);

  useEffect(() => {
    const client = supabase;
    if (!client) return;
    let current = true;
    setProofLoading(true);
    void client.from('document_requests')
      .select('*')
      .eq('request_source', 'online')
      .eq('payment_proof_status', 'pending')
      .order('created_at')
      .order('id')
      .limit(50)
      .then(async ({ data, error }) => {
        if (!current) return;
        if (error) { setError(error.message); setProofLoading(false); return; }
        const items = (data ?? []) as DocumentRequest[];
        setProofQueue(items);
        const urls = await Promise.all(items.filter(r => r.payment_proof_path).map(async r => {
          const { data: signed } = await client.storage.from(paymentProofsBucket)
            .createSignedUrl(r.payment_proof_path as string, 300);
          return [r.id, signed?.signedUrl ?? ''] as const;
        }));
        if (!current) return;
        setProofUrls(Object.fromEntries(urls));
        setProofLoading(false);
      });
    return () => { current = false; };
  }, [revision]);

  async function move() {
    if (!supabase || !change) return;
    const { request, status } = change;
    setChange(null);
    setError(''); setNotice('');
    const { error } = await supabase.rpc('transition_request', { p_request: request.id, p_status: status });
    if (error) setError(error.message);
    else { setNotice(`${request.full_name} — ${status}`); reload(); }
  }

  async function reviewPayment() {
    if (!supabase || !decision || busy) return;
    setBusy(true); setError(''); setNotice('');
    const { error } = await supabase.rpc('review_online_payment', {
      p_request: decision.request.id,
      p_accept: decision.accept,
      p_reason: decision.accept ? null : reason.trim(),
    });
    setBusy(false);
    if (error) { setError(error.message); return; }
    setNotice(decision.accept
      ? `Payment verified for ${decision.request.full_name}.`
      : `Payment marked not received — request rejected for ${decision.request.full_name}.`);
    setDecision(null); setReason('');
    reload();
  }

  return <AdminPageShell title="Dashboard">
    {error && <p className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-800" role="alert">{error}</p>}
    {notice && <p className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm font-bold text-emerald-800" role="status">{notice}</p>}
    <section className="grid gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-slate-900">Resident Requests</h2>
          <p className="mt-1 text-sm text-slate-600">Verify requirements, generate certificates, and update request status. Auto-refreshes every minute.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-secondary" onClick={() => { setError(''); reload(); }}>Refresh</button>
          <button type="button" className="btn-primary" onClick={() => setWalkIn(!walkIn)}>{walkIn ? 'Close form' : 'New walk-in'}</button>
        </div>
      </div>
      {walkIn && <DocumentRequestForm onWalkIn={() => { setFilter('All'); setPage(0); reload(); }} />}
      <div className="-mx-1 flex flex-nowrap gap-1.5 overflow-x-auto px-1 pb-1 sm:flex-wrap" role="group" aria-label="Filter requests by status">
        {['All', ...statuses].map(item => {
          const active = item === filter;
          return <button key={item} type="button" aria-pressed={active}
            onClick={() => { if (!active) { setLoading(true); setFilter(item); setPage(0); } }}
            className={`inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-xs font-black transition-colors duration-200 ${active
              ? 'border-[var(--civic-blue)] bg-sky-50 text-[var(--civic-blue)] ring-2 ring-[var(--civic-blue)]/20'
              : 'border-[var(--border-line)] bg-white text-slate-700 hover:border-[var(--civic-blue)] hover:text-[var(--civic-blue)]'}`}>
            {item}<span className={`inline-flex min-w-[1.5rem] justify-center rounded-full px-1.5 text-[10px] font-black ${active ? 'bg-[var(--civic-blue)] text-white' : 'bg-slate-100 text-slate-600'}`}>{counts[item] ?? '–'}</span>
          </button>;
        })}
      </div>
    </section>

    <section className="mt-4 rounded-2xl border border-sky-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-black text-slate-900">Online payments for verification</h2>
          <p className="mt-1 text-sm text-slate-600">Check the screenshot and confirm whether the GCash or LANDBANK payment was received.</p>
        </div>
        <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-black text-sky-800">{proofQueue.length} pending</span>
      </div>
      {proofLoading ? <LoadingSpinner label="Loading payment proofs" /> : proofQueue.length === 0 ? (
        <p className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">No online payment screenshots waiting for verification.</p>
      ) : (
        <ul className="mt-4 grid gap-3">
          {proofQueue.map(r => {
            const url = proofUrls[r.id];
            return <li key={r.id} className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 lg:grid-cols-[190px_1fr]">
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                {url ? (
                  <button type="button" onClick={() => setProofViewer({ name: r.full_name, url })} className="block w-full" aria-label={`View payment screenshot from ${r.full_name}`}>
                    <img src={url} alt={`Payment screenshot from ${r.full_name}`} className="h-40 w-full object-cover" />
                  </button>
                ) : <div className="grid h-40 place-items-center px-3 text-center text-xs font-bold text-slate-400">Screenshot unavailable</div>}
              </div>
              <div className="grid gap-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-base font-black text-slate-950">{r.full_name}</p>
                    <p className="text-sm text-slate-600">{r.document_type} · PHP {r.fee_amount.toFixed(2)}</p>
                    <p className="text-xs text-slate-500">Purpose: {r.purpose} · ID: {r.id.slice(0, 8)}</p>
                  </div>
                  <StatusBadge kind="payment" status="pending" />
                </div>
                <p className="text-sm font-bold text-slate-700">Method: {paymentMethodLabel(r.payment_method)}</p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" disabled={busy} onClick={() => { setReason(''); setDecision({ request: r, accept: true }); }} className="btn-primary text-xs">Payment Received</button>
                  <button type="button" disabled={busy} onClick={() => { setReason(''); setDecision({ request: r, accept: false }); }} className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-xs font-black text-red-700 hover:bg-red-100 disabled:opacity-50">Payment Not Received</button>
                  {url && <button type="button" onClick={() => setProofViewer({ name: r.full_name, url })} className="btn-secondary text-xs">View Screenshot</button>}
                </div>
              </div>
            </li>;
          })}
        </ul>
      )}
    </section>

    {loading ? <LoadingSpinner label="Loading requests" variant="card" /> : !rows.length ? (
      <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <p className="text-base font-black text-slate-950">No requests match this filter</p>
        <p className="mt-1 text-sm text-slate-600">Try a different filter or wait for new submissions.</p>
      </section>
    ) : <ul className="mt-3 grid gap-3" role="list">
      {rows.slice(0,25).map(r => <RequestCard key={r.id} request={r} canGenerate={certificateTypes.includes(r.type_id)} onChange={setChange} />)}
    </ul>}
    {(page > 0 || rows.length > 25) && <div className="mt-4 flex gap-3"><button className="btn-secondary" disabled={!page} onClick={() => setPage(page-1)}>Previous</button><button className="btn-secondary" disabled={rows.length <= 25} onClick={() => setPage(page+1)}>Next</button></div>}
    {change && <ConfirmDialog open title="Update Request Status" message={`${change.request.full_name} · ${change.request.document_type} — change status to ${change.status}?`} confirmLabel={change.status} onCancel={() => setChange(null)} onConfirm={move} />}

    {proofViewer && <div className="fixed inset-0 z-[85] grid place-items-center bg-slate-950/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Payment screenshot" onClick={() => setProofViewer(null)}>
      <div className="w-full max-w-3xl rounded-2xl bg-white p-4 shadow-2xl sm:p-5" onClick={e => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h3 className="font-serif text-xl font-bold text-slate-950">Payment screenshot — {proofViewer.name}</h3>
          <button type="button" className="btn-secondary text-xs" onClick={() => setProofViewer(null)}>Close</button>
        </div>
        <img src={proofViewer.url} alt={`Payment screenshot from ${proofViewer.name}`} className="mx-auto max-h-[75vh] max-w-full rounded-xl object-contain" />
      </div>
    </div>}

    {decision && <div className="fixed inset-0 z-[85] grid place-items-center bg-slate-950/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="decision-title">
      <form className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl" onSubmit={e => { e.preventDefault(); void reviewPayment(); }}>
        <h2 id="decision-title" className="font-serif text-2xl font-bold text-slate-950">{decision.accept ? 'Confirm Payment Received' : 'Mark Payment Not Received'}</h2>
        <p className="mt-3 text-sm leading-6 text-slate-600">{decision.accept
          ? `Confirm that PHP ${decision.request.fee_amount.toFixed(2)} via ${paymentMethodLabel(decision.request.payment_method)} was received from ${decision.request.full_name}?`
          : `Reject the request of ${decision.request.full_name}? The resident will need to contact the barangay office.`}</p>
        {!decision.accept && <label className="mt-4 grid gap-2 text-sm font-bold text-slate-800">
          <span>Reason<span className="text-red-600"> *</span></span>
          <textarea className="input" rows={3} required minLength={3} maxLength={300} value={reason} onChange={e => setReason(e.target.value)} placeholder="e.g. No matching payment received" />
        </label>}
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button type="button" className="btn-secondary" disabled={busy} onClick={() => { setDecision(null); setReason(''); }}>Cancel</button>
          <button type="submit" disabled={busy} className={decision.accept ? 'btn-primary' : 'inline-flex min-h-11 items-center justify-center rounded-lg bg-red-700 px-5 py-3 text-sm font-bold text-white transition-colors duration-200 hover:bg-red-800 disabled:opacity-50'}>{busy ? 'Saving...' : decision.accept ? 'Confirm Received' : 'Reject Request'}</button>
        </div>
      </form>
    </div>}
  </AdminPageShell>;
}

function RequestCard({ request: r, canGenerate, onChange }: {request: DocumentRequest; canGenerate: boolean; onChange: (value: Change) => void}) {
  return <li className="relative grid gap-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm shadow-slate-900/[0.04] transition-shadow duration-200 hover:shadow-md sm:p-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <p className="text-base font-black text-slate-950 sm:text-lg">{r.full_name}</p>
        <p className="text-sm text-slate-600">{r.contact_number}</p>
        <p className="mt-0.5 font-mono text-[11px] text-slate-400" title={r.id}>ID: {r.id.slice(0,8)}…</p>
      </div>
      <div className="text-right"><p className={heading}>Submitted</p><p className="text-sm font-bold text-slate-700">{new Date(r.created_at).toLocaleString()}</p></div>
    </div>
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div className={panel}><p className={heading}>Document</p><p className="mt-1 text-sm font-black text-slate-950">{r.document_type}</p><p className="mt-1 break-words text-xs text-slate-600">Purpose: {r.purpose}</p></div>
      <div className={panel}><p className={heading}>Address</p><p className="mt-1 text-sm font-bold text-slate-700">{[r.purok, r.address].filter(Boolean).join(' · ')}</p></div>
    </div>
    <div className={panel}>
      <p className={heading}>Payment</p>
      <p className="mt-1 text-sm font-bold text-slate-700">{r.fee_amount
        ? `${r.request_source === 'online' ? 'Online' : 'Cash at the office'} · ${paymentMethodLabel(r.payment_method)} · PHP ${r.fee_amount.toFixed(2)}`
        : 'No payment required for this document type.'}</p>
      {r.fee_amount > 0 && r.request_source === 'online' && <div className="mt-2">
        <StatusBadge kind="payment" status={r.payment_proof_status === 'verified' ? 'paid' : r.payment_proof_status === 'rejected' ? 'rejected' : r.payment_proof_status === 'pending' ? 'pending' : 'unpaid'} />
      </div>}
      {r.payment_review_reason && <p className="mt-2 text-xs font-bold text-red-700">Reason: {r.payment_review_reason}</p>}
    </div>
    <div className={`${panel} flex flex-wrap items-center justify-between gap-2`}>
      <div><p className={`${heading} mb-1`}>Request status</p><StatusBadge status={r.status} /></div>
      {transitions[r.status].length > 0 && <label className="grid gap-1 text-xs font-black uppercase tracking-[0.16em] text-slate-500">Update
        <select value={r.status} onChange={e => onChange({request:r, status:e.target.value as RequestStatus})} className="input min-h-11 w-full min-w-[200px] py-2 text-sm normal-case tracking-normal">
          <option>{r.status}</option>
          {transitions[r.status].map(status => <option key={status}>{status}</option>)}
        </select>
      </label>}
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <p className="text-xs text-slate-500">{r.request_source === 'online' ? 'Online' : 'Walk-in'} · ID: <span className="font-mono">{r.id.slice(0,8)}</span></p>
      {r.status === 'Processing' && canGenerate && <Link className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition-colors duration-200 hover:bg-emerald-700" to={`/admin/certificates/create?request=${r.id}&kind=${r.type_id}`}>Generate Certificate</Link>}
    </div>
  </li>;
}
