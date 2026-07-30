import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminPageShell from '../components/AdminPageShell';
import CameraCapture from '../components/CameraCapture';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import { orImagesBucket, supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import { PAYMENT_METHODS } from '../data';
import type { DocumentRequest, PaymentMethod, PaymentStatus, RequestStatus } from '../types';

const statuses: RequestStatus[] = ['Pending', 'Processing', 'Ready for Pickup', 'Released', 'Rejected'];

type RejectTarget = {
  request: DocumentRequest;
  reason: string;
};

type FilterValue = 'all' | PaymentStatus | 'pending_status';

const filters: Array<{ value: FilterValue; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'pending_verification', label: 'Payment pending' },
  { value: 'paid', label: 'Payment paid' },
  { value: 'rejected', label: 'Payment rejected' },
  { value: 'not_applicable', label: 'No payment' },
  { value: 'pending_status', label: 'Awaiting action' },
];

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [requests, setRequests] = useState<DocumentRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [requestToDelete, setRequestToDelete] = useState<DocumentRequest | null>(null);
  const [selectedRequestIds, setSelectedRequestIds] = useState<string[]>([]);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);
  const [proofTarget, setProofTarget] = useState<DocumentRequest | null>(null);
  const [proofUrl, setProofUrl] = useState<string | null>(null);
  const [proofLoading, setProofLoading] = useState(false);
  const [validIdTarget, setValidIdTarget] = useState<DocumentRequest | null>(null);
  const [validIdUrl, setValidIdUrl] = useState<string | null>(null);
  const [validIdLoading, setValidIdLoading] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<RejectTarget | null>(null);
  const [releaseTarget, setReleaseTarget] = useState<DocumentRequest | null>(null);
  const [releaseUploading, setReleaseUploading] = useState(false);
  const [orIssueTarget, setOrIssueTarget] = useState<DocumentRequest | null>(null);
  const [orIssueUploading, setOrIssueUploading] = useState(false);
  const [orFile, setOrFile] = useState<File | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [filter, setFilter] = useState<FilterValue>('all');

  useEffect(() => {
    void loadRequests();
  }, []);

  useRealtime('document_requests', useCallback(() => { void loadRequests(); }, []));

  async function loadRequests() {
    if (!supabase) return;
    setLoading(true);
    const { data, error: fetchError } = await supabase.from('document_requests').select('*').neq('status', 'Released').order('created_at', { ascending: false }).limit(50);
    if (fetchError) setError(fetchError.message);
    setRequests((data ?? []) as DocumentRequest[]);
    setSelectedRequestIds((ids) => ids.filter((id) => (data ?? []).some((request) => request.id === id)));
    setLoading(false);
  }

  async function openValidId(request: DocumentRequest) {
    if (!request.valid_id_url) return;
    setValidIdTarget(request);
    if (request.valid_id_url.startsWith('http')) {
      setValidIdUrl(request.valid_id_url);
      return;
    }
    setValidIdLoading(true);
    const { data, error: signedUrlError } = await supabase!.storage.from('valid-ids').createSignedUrl(request.valid_id_url, 600);
    setValidIdLoading(false);
    if (signedUrlError) {
      setError(signedUrlError.message);
      return;
    }
    if (!data) return;
    setValidIdUrl(data.signedUrl);
  }

  async function openProof(request: DocumentRequest) {
    if (!request.proof_of_payment_url) return;
    setProofTarget(request);
    if (request.proof_of_payment_url.startsWith('http')) {
      setProofUrl(request.proof_of_payment_url);
      return;
    }
    setProofLoading(true);
    const { data, error: signedUrlError } = await supabase!.storage.from('proof-of-payments').createSignedUrl(request.proof_of_payment_url, 600);
    setProofLoading(false);
    if (signedUrlError) {
      setError(signedUrlError.message);
      return;
    }
    if (!data) return;
    setProofUrl(data.signedUrl);
  }

  function closeProof() {
    setProofTarget(null);
    setProofUrl(null);
  }

  function closeValidId() {
    setValidIdTarget(null);
    setValidIdUrl(null);
  }

  function isStatusLocked(request: DocumentRequest): { locked: boolean; reason?: string } {
    if (request.payment_status === 'pending_verification') {
      return { locked: true, reason: 'Verify or reject the payment before changing the request status.' };
    }
    if (request.payment_status === 'rejected') {
      return { locked: true, reason: 'This payment was rejected. Wait for the resident to resubmit.' };
    }
    if (request.payment_status === 'not_applicable') {
      return { locked: false };
    }
    return { locked: false };
  }

  async function updateRequestStatus(id: string, status: RequestStatus) {
    if (!supabase) return;
    const target = requests.find((request) => request.id === id);
    if (!target) return;
    const lock = isStatusLocked(target);
    if (lock.locked) {
      setError(lock.reason ?? 'Status is locked.');
      return;
    }
    const { error: updateError } = await supabase.from('document_requests').update({ status }).eq('id', id);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setRequests((items) => items.map((item) => (item.id === id ? { ...item, status } : item)));
    setNotice('Request status updated successfully.');
  }

  async function confirmPayment(request: DocumentRequest) {
    if (!supabase) return;
    setActionLoadingId(request.id);
    const { data: authData } = await supabase.auth.getUser();
    const { error: updateError } = await supabase
      .from('document_requests')
      .update({
        payment_status: 'paid',
        payment_verified_at: new Date().toISOString(),
        payment_verified_by: authData.user?.id ?? null,
        payment_notes: null,
        status: request.status === 'Pending' ? 'Processing' : request.status,
      })
      .eq('id', request.id);
    setActionLoadingId(null);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setRequests((items) =>
      items.map((item) =>
        item.id === request.id
          ? { ...item, payment_status: 'paid', status: item.status === 'Pending' ? 'Processing' : item.status, payment_verified_at: new Date().toISOString() }
          : item,
      ),
    );
    setNotice('Payment confirmed. Request moved to Processing.');
  }

  async function submitRejectPayment() {
    if (!supabase || !rejectTarget) return;
    const reason = rejectTarget.reason.trim();
    if (!reason) return;
    const id = rejectTarget.request.id;
    setActionLoadingId(id);
    const { error: updateError } = await supabase
      .from('document_requests')
      .update({ payment_status: 'rejected', payment_notes: reason })
      .eq('id', id);
    setActionLoadingId(null);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setRequests((items) => items.map((item) => (item.id === id ? { ...item, payment_status: 'rejected', payment_notes: reason } : item)));
    setRejectTarget(null);
    setNotice('Payment rejected. The resident can resubmit with a new proof.');
  }

  async function confirmRelease(request: DocumentRequest) {
    if (!supabase || !releaseTarget) return;
    setReleaseUploading(true);
    setError('');

    const fileInput = document.getElementById('or-upload') as HTMLInputElement;
    const file = fileInput?.files?.[0];

    let orImageUrl: string | null = null;

    if (file) {
      const ext = file.name.split('.').pop() ?? 'jpg';
      const filePath = `or-${releaseTarget.id}-${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage.from(orImagesBucket).upload(filePath, file);
      if (uploadError) { setError(uploadError.message); setReleaseUploading(false); return; }

      const { data: publicUrlData } = supabase.storage.from(orImagesBucket).getPublicUrl(filePath);
      orImageUrl = publicUrlData.publicUrl;
    }

    const { error: updateError } = await supabase
      .from('document_requests')
      .update({ status: 'Released', ...(orImageUrl ? { or_image_url: orImageUrl } : {}) })
      .eq('id', releaseTarget.id);
    setReleaseUploading(false);
    if (updateError) { setError(updateError.message); return; }

    setRequests((items) =>
      items.map((item) =>
        item.id === releaseTarget.id ? { ...item, status: 'Released', ...(orImageUrl ? { or_image_url: orImageUrl } : {}) } : item,
      ),
    );
    setReleaseTarget(null);
    setNotice(orImageUrl ? 'Document released successfully with OR.' : 'Document released successfully.');
  }

  function handleGenerateCertificate(request: DocumentRequest) {
    const typeMap: Record<string, string> = {
      'Barangay Clearance': 'BARANGAY_CLEARANCE',
      'Certificate of Indigency': 'INDIGENCY',
      'Business Clearance': 'BUSINESS_CLEARANCE',
    };
    const typeCode = typeMap[request.document_type] || '';
    navigate(`/admin/certificates/create?type=${typeCode}`);
  }

  async function handleIssueOr() {
    if (!supabase || !orIssueTarget) return;
    setOrIssueUploading(true);
    setError('');

    let orImageUrl: string | null = null;

    if (orFile) {
      const ext = orFile.name.split('.').pop() ?? 'jpg';
      const filePath = `or-${orIssueTarget.id}-${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage.from(orImagesBucket).upload(filePath, orFile);
      if (uploadError) { setError(uploadError.message); setOrIssueUploading(false); return; }
      const { data: publicUrlData } = supabase.storage.from(orImagesBucket).getPublicUrl(filePath);
      orImageUrl = publicUrlData.publicUrl;
    }

    const { error: updateError } = await supabase
      .from('document_requests')
      .update({ or_issued: true, ...(orImageUrl ? { or_image_url: orImageUrl } : {}) })
      .eq('id', orIssueTarget.id);

    setOrIssueUploading(false);
    if (updateError) { setError(updateError.message); return; }

    setRequests((items) =>
      items.map((item) =>
        item.id === orIssueTarget.id ? { ...item, or_issued: true, ...(orImageUrl ? { or_image_url: orImageUrl } : {}) } : item,
      ),
    );
    setOrIssueTarget(null);
    setOrFile(null);
    setNotice('OR marked as issued.');
  }

  async function deleteRequest() {
    if (!supabase || !requestToDelete) return;
    const id = requestToDelete.id;
    const { error: deleteError } = await supabase.from('document_requests').delete().eq('id', id);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    setRequests((items) => items.filter((item) => item.id !== id));
    setSelectedRequestIds((ids) => ids.filter((selectedId) => selectedId !== id));
    setRequestToDelete(null);
    setNotice('Document request deleted successfully.');
  }

  async function deleteSelectedRequests() {
    if (!supabase || selectedRequestIds.length === 0) return;
    const { error: deleteError } = await supabase.from('document_requests').delete().in('id', selectedRequestIds);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    setRequests((items) => items.filter((item) => !selectedRequestIds.includes(item.id)));
    setSelectedRequestIds([]);
    setConfirmBulkDelete(false);
    setNotice('Selected document requests deleted successfully.');
  }

  function toggleRequestSelection(id: string) {
    setSelectedRequestIds((ids) => (ids.includes(id) ? ids.filter((selectedId) => selectedId !== id) : [...ids, id]));
  }

  function toggleAllRequests() {
    setSelectedRequestIds((ids) => (ids.length === filteredRequests.length ? [] : filteredRequests.map((request) => request.id)));
  }

  const filteredRequests = requests.filter((request) => {
    if (filter === 'all') return true;
    if (filter === 'pending_status') return request.payment_status === 'pending_verification' || request.status === 'Pending';
    return request.payment_status === filter;
  });

  const counts = {
    all: requests.length,
    pending_verification: requests.filter((request) => request.payment_status === 'pending_verification').length,
    paid: requests.filter((request) => request.payment_status === 'paid').length,
    rejected: requests.filter((request) => request.payment_status === 'rejected').length,
    not_applicable: requests.filter((request) => request.payment_status === 'not_applicable').length,
    pending_status: requests.filter((request) => request.payment_status === 'pending_verification' || request.status === 'Pending').length,
  };

  return (
    <AdminPageShell title="Dashboard">
      {error ? (
        <p className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-800" role="alert">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm font-bold text-emerald-800" role="status">
          {notice}
        </p>
      ) : null}

      <section className="grid gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-black text-slate-900">Resident Requests</h2>
            <p className="mt-1 text-sm text-slate-600">Verify payments, view uploaded proofs, and update request status. Auto-refreshes when residents submit new requests.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={loadRequests} className="btn-secondary">Refresh</button>
            {selectedRequestIds.length ? (
              <button type="button" onClick={() => setConfirmBulkDelete(true)} className="inline-flex min-h-11 items-center justify-center rounded-xl bg-red-700 px-4 py-3 text-sm font-bold text-white transition-colors duration-200 hover:bg-red-800">
                Delete Selected ({selectedRequestIds.length})
              </button>
            ) : null}
          </div>
        </div>

        <div className="-mx-1 flex flex-nowrap gap-1.5 overflow-x-auto px-1 pb-1 sm:flex-wrap" role="tablist" aria-label="Filter requests by status">
          {filters.map((item) => {
            const active = filter === item.value;
            const count = counts[item.value];
            return (
              <button
                key={item.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(item.value)}
                className={`inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-xs font-black transition-colors duration-200 ${
                  active
                    ? 'border-[var(--civic-blue)] bg-sky-50 text-[var(--civic-blue)] ring-2 ring-[var(--civic-blue)]/20'
                    : 'border-[var(--border-line)] bg-white text-slate-700 hover:border-[var(--civic-blue)] hover:text-[var(--civic-blue)]'
                }`}
              >
                <span>{item.label}</span>
                <span className={`inline-flex min-w-[1.5rem] justify-center rounded-full px-1.5 text-[10px] font-black ${active ? 'bg-[var(--civic-blue)] text-white' : 'bg-slate-100 text-slate-600'}`}>{count}</span>
              </button>
            );
          })}
        </div>
      </section>

      {loading ? (
        <LoadingSpinner label="Loading requests" variant="card" />
      ) : filteredRequests.length === 0 ? (
        <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
          <p className="text-base font-black text-slate-950">No requests match this filter</p>
          <p className="mt-1 text-sm text-slate-600">Try a different filter or wait for new submissions.</p>
        </section>
      ) : (
        <>
          <div className="mt-4 flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={selectedRequestIds.length === filteredRequests.length && filteredRequests.length > 0}
              onChange={toggleAllRequests}
              aria-label="Select all visible requests"
              className="h-4 w-4 accent-[var(--civic-blue)]"
            />
            <span>Select all visible ({filteredRequests.length})</span>
          </div>

          <ul className="mt-3 grid gap-3" role="list">
            {filteredRequests.map((request) => (
              <RequestCard
                key={request.id}
                request={request}
                selected={selectedRequestIds.includes(request.id)}
                onToggleSelect={() => toggleRequestSelection(request.id)}
                lockState={isStatusLocked(request)}
                onUpdateStatus={(status) => updateRequestStatus(request.id, status)}
                onRelease={() => setReleaseTarget(request)}
                onIssueOr={() => setOrIssueTarget(request)}
                onConfirmPayment={() => confirmPayment(request)}
                onRejectPayment={() => setRejectTarget({ request, reason: '' })}
                onViewProof={() => openProof(request)}
                onViewValidId={() => openValidId(request)}
                onDelete={() => setRequestToDelete(request)}
                onGenerateCertificate={() => handleGenerateCertificate(request)}
                actionLoading={actionLoadingId === request.id}
              />
            ))}
          </ul>
        </>
      )}

      <ConfirmDialog
        open={Boolean(requestToDelete)}
        title="Delete Request?"
        message={`This will permanently delete the request from ${requestToDelete?.full_name ?? 'this resident'}. This action cannot be undone.`}
        confirmLabel="Delete Request"
        onCancel={() => setRequestToDelete(null)}
        onConfirm={deleteRequest}
      />
      <ConfirmDialog
        open={confirmBulkDelete}
        title="Delete Selected Requests?"
        message={`This will permanently delete ${selectedRequestIds.length} selected request(s). This action cannot be undone.`}
        confirmLabel="Delete Selected"
        onCancel={() => setConfirmBulkDelete(false)}
        onConfirm={deleteSelectedRequests}
      />

      {rejectTarget ? (
        <div
          className="fixed inset-0 z-[80] grid place-items-center bg-slate-950/60 px-4 backdrop-blur-sm motion-reduce:backdrop-blur-0"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reject-title"
        >
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h2 id="reject-title" className="font-serif text-2xl font-bold text-slate-950">Reject payment</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">Tell the resident why this payment proof is not accepted. The reason will be visible to them on the Track page.</p>
            <label className="mt-5 grid gap-2 text-sm font-bold text-slate-800">
              <span>Reason</span>
              <textarea
                rows={4}
                value={rejectTarget.reason}
                onChange={(e) => setRejectTarget({ ...rejectTarget, reason: e.target.value })}
                className="input min-h-24"
                placeholder="e.g. Screenshot is unclear. Please upload a clearer photo of the receipt."
              />
            </label>
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setRejectTarget(null)} className="btn-secondary">Cancel</button>
              <button
                type="button"
                disabled={!rejectTarget.reason.trim() || actionLoadingId === rejectTarget.request.id}
                onClick={submitRejectPayment}
                className="inline-flex min-h-11 items-center justify-center rounded-lg bg-red-700 px-5 py-3 text-sm font-bold text-white transition-colors duration-200 hover:bg-red-800 disabled:cursor-not-allowed disabled:bg-slate-400"
              >
                {actionLoadingId === rejectTarget.request.id ? 'Rejecting...' : 'Reject payment'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {releaseTarget ? (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-slate-950/60 px-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="release-title">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h2 id="release-title" className="font-serif text-2xl font-bold text-slate-950">Release Document</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Optionally upload the Official Receipt (OR) image for <span className="font-bold">{releaseTarget.full_name}</span>.
              This will be visible to them on the tracking page. You can release without an OR for now.
            </p>
            <label className="mt-5 grid gap-2 text-sm font-bold text-slate-800">
              <span>OR Image (JPEG, PNG, or WebP) — optional</span>
              <input id="or-upload" type="file" accept="image/jpeg,image/png,image/webp" className="input py-2 text-sm" />
            </label>
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setReleaseTarget(null)} className="btn-secondary">Cancel</button>
              <button
                type="button"
                disabled={releaseUploading}
                onClick={() => confirmRelease(releaseTarget)}
                className="inline-flex min-h-11 items-center justify-center rounded-lg bg-emerald-700 px-5 py-3 text-sm font-bold text-white transition-colors duration-200 hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-400"
              >
                {releaseUploading ? 'Uploading...' : 'Release Document'}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {orIssueTarget ? (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-slate-950/60 px-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="dashboard-or-issue-title">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h2 id="dashboard-or-issue-title" className="font-serif text-2xl font-bold text-slate-950">Issue Official Receipt</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Mark that an OR has been issued for <span className="font-bold">{orIssueTarget.full_name}</span>.
              Optionally upload or take a photo of the OR.
            </p>
            <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/60 p-3 text-sm">
              <p><span className="font-bold">Document:</span> {orIssueTarget.document_type}</p>
              <p><span className="font-bold">Fee:</span> PHP {orIssueTarget.fee_amount?.toFixed(2)}</p>
            </div>

            <div className="mt-5 grid gap-3">
              <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Attach OR Image — optional</p>

              <input type="file" accept="image/*" onChange={(e) => setOrFile(e.target.files?.[0] ?? null)} className="hidden" id="dashboard-or-upload" />

              <div className="flex flex-wrap gap-2">
                <label htmlFor="dashboard-or-upload" className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 transition-colors duration-200 hover:bg-slate-50">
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
              <button type="button" onClick={() => { setOrIssueTarget(null); setOrFile(null); }} className="btn-secondary">Cancel</button>
              <button type="button" disabled={orIssueUploading} onClick={handleIssueOr} className="inline-flex min-h-11 items-center justify-center rounded-xl bg-emerald-700 px-5 py-3 text-sm font-bold text-white transition-colors duration-200 hover:bg-emerald-800 disabled:bg-slate-400">
                {orIssueUploading ? 'Uploading...' : 'Issue OR'}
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

      {proofTarget ? (
        <ProofViewer
          request={proofTarget}
          proofUrl={proofUrl}
          loading={proofLoading}
          onClose={closeProof}
        />
      ) : null}

      {validIdTarget ? (
        <ValidIdViewer
          request={validIdTarget}
          validIdUrl={validIdUrl}
          loading={validIdLoading}
          onClose={closeValidId}
        />
      ) : null}
    </AdminPageShell>
  );
}

/* ─── Request Card ─── */

type RequestCardProps = {
  request: DocumentRequest;
  selected: boolean;
  lockState: { locked: boolean; reason?: string };
  actionLoading: boolean;
  onToggleSelect: () => void;
  onUpdateStatus: (status: RequestStatus) => void;
  onRelease: () => void;
  onIssueOr: () => void;
  onConfirmPayment: () => void;
  onRejectPayment: () => void;
  onViewProof: () => void;
  onViewValidId: () => void;
  onDelete: () => void;
  onGenerateCertificate: () => void;
};

function RequestCard({
  request,
  selected,
  lockState,
  actionLoading,
  onToggleSelect,
  onUpdateStatus,
  onRelease,
  onIssueOr,
  onConfirmPayment,
  onRejectPayment,
  onViewProof,
  onViewValidId,
  onDelete,
  onGenerateCertificate,
}: RequestCardProps) {
  const hasPayment = request.payment_status !== 'not_applicable';
  const isPaymentPending = request.payment_status === 'pending_verification';
  const isPaymentRejected = request.payment_status === 'rejected';

  return (
    <li
      className={`relative rounded-3xl border bg-white p-4 shadow-sm shadow-slate-900/[0.04] transition-shadow duration-200 hover:shadow-md sm:p-5 ${
        isPaymentPending ? 'border-amber-300/70 ring-1 ring-amber-200/60' : isPaymentRejected ? 'border-red-300/70 ring-1 ring-red-200/60' : 'border-slate-200'
      }`}
    >
      <div className="grid gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <input
              type="checkbox"
              checked={selected}
              onChange={onToggleSelect}
              aria-label={`Select request from ${request.full_name}`}
              className="mt-1 h-4 w-4 accent-[var(--civic-blue)]"
            />
            <div>
              <p className="text-base font-black text-slate-950 sm:text-lg">{request.full_name}</p>
              <p className="text-sm text-slate-600">{request.contact_number}{request.email ? ` · ${request.email}` : ''}</p>
              <p className="mt-0.5 text-[11px] font-mono text-slate-400" title={request.id}>ID: {request.id.slice(0, 8)}…</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">Submitted</p>
            <p className="text-sm font-bold text-slate-700">{new Date(request.created_at).toLocaleString()}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3">
            <p className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">Document</p>
            <p className="mt-1 text-sm font-black text-slate-950">{request.document_type}</p>
            <p className="mt-1 text-xs text-slate-600">Purpose: {request.purpose}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3">
            <p className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">Valid ID</p>
            <div className="mt-1 flex items-center gap-2">
              {request.valid_id_url ? (
                <button
                  type="button"
                  onClick={onViewValidId}
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 py-1 text-sm font-black text-[var(--civic-blue)] transition-colors duration-200 hover:bg-sky-50"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                  View ID
                </button>
              ) : (
                <span className="text-sm text-slate-500">None uploaded</span>
              )}
            </div>
          </div>
        </div>

        {hasPayment ? (
          <div
            className={`rounded-2xl border p-3 ${
              isPaymentPending
                ? 'border-amber-300 bg-amber-50/60'
                : isPaymentRejected
                ? 'border-red-300 bg-red-50/60'
                : 'border-emerald-300 bg-emerald-50/60'
            }`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">Payment</p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <StatusBadge kind="payment" status={request.payment_status} />
                  {request.payment_method ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-slate-700 ring-1 ring-slate-200">
                      {PAYMENT_METHODS[request.payment_method as PaymentMethod]?.label ?? request.payment_method}
                    </span>
                  ) : null}
                  {request.fee_amount ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-slate-700 ring-1 ring-slate-200">
                      PHP {request.fee_amount.toFixed(2)}
                    </span>
                  ) : null}
                  {request.payment_status === 'paid' ? (
                    request.or_issued ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">OR Issued</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">OR Pending</span>
                    )
                  ) : null}
                </div>
                {request.payment_notes && isPaymentRejected ? (
                  <p className="mt-2 text-xs text-red-800">
                    <span className="font-black">Reason sent:</span> {request.payment_notes}
                  </p>
                ) : null}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {request.proof_of_payment_url ? (
                  <button
                    type="button"
                    onClick={onViewProof}
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--civic-blue)] px-4 py-2 text-xs font-black text-white shadow-sm transition-colors duration-200 hover:bg-[var(--civic-teal)]"
                  >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                    View proof
                  </button>
                ) : (
                  <span className="text-xs text-slate-600">No proof uploaded</span>
                )}
                {request.payment_status === 'paid' && !request.or_issued ? (
                  <button
                    type="button"
                    onClick={onIssueOr}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs font-black text-amber-800 transition-colors duration-200 hover:bg-amber-50"
                  >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M9 12h6m-6 4h6m2 5H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5.586a1 1 0 0 1 .707.293l5.414 5.414a1 1 0 0 1 .293.707V19a2 2 0 0 1-2 2Z" strokeLinecap="round" strokeLinejoin="round"/></svg>
                    Issue OR
                  </button>
                ) : null}
              </div>
            </div>

            {isPaymentPending ? (
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={onConfirmPayment}
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-black text-white transition-colors duration-200 hover:bg-emerald-800 disabled:opacity-60"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                    <path d="m5 13 4 4L19 7" />
                  </svg>
                  {actionLoading ? 'Working...' : 'Confirm payment'}
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={onRejectPayment}
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-white px-4 py-2 text-xs font-black text-red-700 transition-colors duration-200 hover:bg-red-50 disabled:opacity-60"
                >
                  Reject payment
                </button>
              </div>
            ) : null}
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3">
            <p className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">Payment</p>
            <p className="mt-1 text-sm font-bold text-slate-700">No payment required for this document type.</p>
          </div>
        )}

        <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">Request status</p>
              <div className="mt-1 flex items-center gap-2">
                <StatusBadge status={request.status} />
              </div>
            </div>
            <label className="grid gap-1 text-xs font-black uppercase tracking-[0.16em] text-slate-500">
              <span>Update</span>
              <select
                value={request.status}
                disabled={lockState.locked}
                onChange={(e) => {
                  const val = e.target.value as RequestStatus;
                  if (val === 'Released') { onRelease(); return; }
                  onUpdateStatus(val);
                }}
                title={lockState.reason}
                aria-describedby={lockState.locked ? `lock-${request.id}` : undefined}
                className="input min-h-11 w-full min-w-[200px] py-2 text-sm normal-case tracking-normal disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
              >
                {statuses.map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
            </label>
          </div>
          {lockState.locked ? (
            <p id={`lock-${request.id}`} className="mt-2 flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 ring-1 ring-amber-200">
              <svg className="mt-0.5 h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M12 9v4m0 4h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>{lockState.reason}</span>
            </p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-slate-500">ID: <span className="font-mono">{request.id.slice(0, 8)}</span></p>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={onGenerateCertificate}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition-colors duration-200 hover:bg-emerald-700"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              Generate Certificate
            </button>
            <button
              type="button"
              onClick={onDelete}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-red-700 transition-colors duration-200 hover:bg-red-50"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6h14Z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Delete
            </button>
          </div>
        </div>
      </div>
    </li>
  );
}

/* ─── Proof Viewer ─── */

type ProofViewerProps = {
  request: DocumentRequest;
  proofUrl: string | null;
  loading: boolean;
  onClose: () => void;
};

function ProofViewer({ request, proofUrl, loading, onClose }: ProofViewerProps) {
  const method = request.payment_method ? PAYMENT_METHODS[request.payment_method as PaymentMethod] : null;

  return (
    <>
      <div
        className="fixed inset-0 z-[80] bg-slate-950/60 backdrop-blur-sm motion-reduce:backdrop-blur-0 lg:hidden"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className="fixed inset-y-0 right-0 z-[90] flex w-full max-w-full flex-col overflow-hidden border-l border-slate-200 bg-white shadow-2xl transition-transform duration-300 motion-reduce:transition-none sm:max-w-md lg:max-w-lg"
        role="dialog"
        aria-modal="true"
        aria-labelledby="proof-viewer-title"
      >
        <header className="flex items-center justify-between border-b border-slate-200 bg-white p-4">
          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">Proof of Payment</p>
            <h2 id="proof-viewer-title" className="mt-1 font-serif text-xl font-bold text-slate-950">{request.full_name}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close proof viewer"
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-700 transition-colors duration-200 hover:bg-slate-50"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Close
          </button>
        </header>

        <div className="grid gap-3 border-b border-slate-200 bg-slate-50/60 p-4 text-sm">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <p className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">Method</p>
              <p className="mt-1 font-black text-slate-950">{method ? method.label : 'Not specified'}</p>
            </div>
            <div>
              <p className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">Amount</p>
              <p className="mt-1 font-black text-slate-950">{request.fee_amount ? `PHP ${request.fee_amount.toFixed(2)}` : 'Free'}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge kind="payment" status={request.payment_status} />
            <StatusBadge status={request.status} />
          </div>
          {method?.accountName ? (
            <p className="text-xs text-slate-600">Account name: <span className="font-bold text-slate-800">{method.accountName}</span></p>
          ) : null}
        </div>

        <div className="flex-1 overflow-auto bg-slate-100 p-4">
          {loading ? (
            <div className="grid h-full place-items-center text-sm text-slate-600">Loading proof...</div>
          ) : proofUrl ? (
            <img
              src={proofUrl}
              alt={`Proof of payment from ${request.full_name}`}
              className="mx-auto max-h-full w-auto rounded-2xl bg-white object-contain shadow-md ring-1 ring-slate-200"
            />
          ) : (
            <div className="grid h-full place-items-center text-sm text-slate-600">No proof to display.</div>
          )}
        </div>
      </aside>
    </>
  );
}

/* ─── Valid ID Viewer ─── */

type ValidIdViewerProps = {
  request: DocumentRequest;
  validIdUrl: string | null;
  loading: boolean;
  onClose: () => void;
};

function ValidIdViewer({ request, validIdUrl, loading, onClose }: ValidIdViewerProps) {
  return (
    <>
      <div
        className="fixed inset-0 z-[80] bg-slate-950/60 backdrop-blur-sm motion-reduce:backdrop-blur-0 lg:hidden"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside
        className="fixed inset-y-0 right-0 z-[90] flex w-full max-w-full flex-col overflow-hidden border-l border-slate-200 bg-white shadow-2xl transition-transform duration-300 motion-reduce:transition-none sm:max-w-md lg:max-w-lg"
        role="dialog"
        aria-modal="true"
        aria-labelledby="valid-id-viewer-title"
      >
        <header className="flex items-center justify-between border-b border-slate-200 bg-white p-4">
          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">Valid ID</p>
            <h2 id="valid-id-viewer-title" className="mt-1 font-serif text-xl font-bold text-slate-950">{request.full_name}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-700 transition-colors duration-200 hover:bg-slate-50"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Close
          </button>
        </header>

        <div className="flex-1 overflow-auto bg-slate-100 p-4">
          {loading ? (
            <div className="grid h-full place-items-center text-sm text-slate-600">Loading valid ID...</div>
          ) : validIdUrl ? (
            <img
              src={validIdUrl}
              alt={`Valid ID from ${request.full_name}`}
              className="mx-auto max-h-full w-auto rounded-2xl bg-white object-contain shadow-md ring-1 ring-slate-200"
            />
          ) : (
            <div className="grid h-full place-items-center text-sm text-slate-600">No valid ID to display.</div>
          )}
        </div>
      </aside>
    </>
  );
}
