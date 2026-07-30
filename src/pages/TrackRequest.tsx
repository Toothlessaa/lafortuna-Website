import { FormEvent, useEffect, useState } from 'react';
import SectionHeader from '../components/SectionHeader';
import StatusBadge from '../components/StatusBadge';
import StatusTimeline from '../components/StatusTimeline';
import { supabase } from '../lib/supabaseClient';
import { PAYMENT_METHODS } from '../data';
import type { PaymentMethod, PaymentStatus, RequestStatus } from '../types';

type TrackedRequest = {
  id: string;
  full_name: string;
  document_type: string;
  purpose: string;
  status: RequestStatus;
  created_at: string;
  payment_status: PaymentStatus;
  payment_method: PaymentMethod | null;
  fee_amount: number | null;
  or_issued: boolean;
  or_image_url: string | null;
};

export default function TrackRequest() {
  const [request, setRequest] = useState<TrackedRequest | null>(null);
  const [lastRequestId] = useState(() => localStorage.getItem('laf-last-request-id') ?? '');
  const [lastContactNumber] = useState(() => localStorage.getItem('laf-last-contact-number') ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [live, setLive] = useState(false);

  async function handleTrack(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRequest(null);
    setError('');

    if (!supabase) {
      setError('Supabase is not configured yet.');
      return;
    }

    const formData = new FormData(event.currentTarget);
    const requestId = String(formData.get('request_id')).trim();
    const contactNumber = String(formData.get('contact_number')).trim();

    if (!requestId && !contactNumber) {
      setError('Enter your Tracking ID or contact number to check your request.');
      return;
    }

    setLoading(true);
    const { data, error: trackError } = await supabase.rpc('find_my_request', {
      p_tracking_id: requestId,
      p_phone: contactNumber,
    });
    setLoading(false);

    if (trackError) {
      setError(trackError.message.includes('function') ? 'Tracking is not set up yet. Run the updated supabase-schema.sql and supabase-rls-policies.sql in Supabase.' : trackError.message);
      return;
    }

    const result = Array.isArray(data) ? data[0] : null;
    if (!result) {
      setError('No request found. Please check your Tracking ID or contact number.');
      return;
    }

    localStorage.setItem('laf-last-request-id', requestId);
    localStorage.setItem('laf-last-contact-number', contactNumber);
    setRequest(result as TrackedRequest);
    setLive(true);
  }

  useEffect(() => {
    const client = supabase;
    if (!client || !request) return;

    const channel = client
      .channel(`track-${request.id}`)
      .on('postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'document_requests', filter: `id=eq.${request.id}` },
        async () => {
          const { data } = await client.rpc('find_my_request', {
            p_tracking_id: request.id,
            p_phone: lastContactNumber || '',
          });
          const result = Array.isArray(data) ? data[0] : null;
          if (result) setRequest(result as TrackedRequest);
        }
      )
      .subscribe();

    return () => { client.removeChannel(channel); };
  }, [request?.id]);

  return (
    <section className="container-page py-8 sm:py-12">
      <SectionHeader eyebrow="Tracker" title="Track Document Request" description="Enter your Tracking ID or the contact number used in your request to check the latest status." />
      <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
        <form onSubmit={handleTrack} className="card grid gap-4">
          {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
          {lastRequestId ? (
            <div className="rounded-lg border border-sky-200 bg-sky-50 p-4 text-sm leading-6 text-sky-900">
              <p className="font-black">Last request saved on this device</p>
              <p className="mt-2 break-all font-mono text-xs">{lastRequestId}</p>
              <p className="mt-3 font-bold">Your last saved request is already filled in below. Tap Check Status to see the latest update.</p>
            </div>
          ) : null}
          <label className="grid gap-2 text-sm font-bold text-slate-800">
            <span>Tracking ID</span>
            <input name="request_id" defaultValue={lastRequestId} placeholder="Paste your tracking ID" className="input" />
          </label>
          <label className="grid gap-2 text-sm font-bold text-slate-800">
            <span>Contact Number</span>
            <input name="contact_number" type="tel" defaultValue={lastContactNumber} placeholder="Contact number used in request" className="input" />
          </label>
          <p className="text-sm leading-6 text-slate-600">You only need one field, but using both is okay.</p>
          <button type="submit" disabled={loading} className="btn-primary disabled:bg-slate-400">{loading ? 'Checking...' : 'Check Status'}</button>
        </form>

        <div className="grid gap-4">
          {request ? (
            <>
              <div className="card">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={request.status} />
                    <StatusBadge kind="payment" status={request.payment_status} />
                  </div>
                  {live ? (
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-[10px] font-black uppercase tracking-wide text-emerald-800">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                      Live
                    </span>
                  ) : null}
                </div>
                <div className="mt-5 grid gap-4">
                  <div>
                    <p className="text-sm font-bold text-slate-500">Resident</p>
                    <p className="font-black text-slate-950">{request.full_name}</p>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-500">Document</p>
                    <p className="font-black text-slate-950">{request.document_type}</p>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-500">Purpose</p>
                    <p className="text-slate-700">{request.purpose}</p>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-500">Submitted</p>
                    <p className="text-slate-700">{new Date(request.created_at).toLocaleString()}</p>
                  </div>
                  {request.payment_status !== 'not_applicable' ? (
                    <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4">
                      <p className="text-sm font-black text-slate-800">Payment</p>
                      <p className="mt-2 text-sm text-slate-700">
                        Method: {request.payment_method ? PAYMENT_METHODS[request.payment_method as PaymentMethod]?.label ?? request.payment_method : 'Not specified'}
                      </p>
                      {request.fee_amount ? (
                        <p className="text-sm text-slate-700">Amount: PHP {request.fee_amount.toFixed(2)}</p>
                      ) : null}
                      {request.payment_status === 'pending_verification' ? (
                        <p className="mt-2 text-sm text-amber-800">Awaiting payment verification. This usually takes up to 24 hours.</p>
                      ) : null}
                      {request.payment_status === 'rejected' ? (
                        <p className="mt-2 text-sm text-red-800">Your payment proof was not accepted. Please contact the barangay hall for details and resubmit a new request if needed.</p>
                      ) : null}
                      {request.or_issued && request.or_image_url ? (
                        <div className="mt-3">
                          <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Official Receipt</p>
                          <div className="mt-2 flex items-start gap-3">
                            <a href={request.or_image_url} target="_blank" rel="noopener noreferrer" className="shrink-0">
                              <img src={request.or_image_url} alt="Official Receipt" className="max-h-48 w-auto rounded-xl border border-slate-200 object-contain shadow-sm" />
                            </a>
                            <button
                              type="button"
                              onClick={() => downloadOr(request.or_image_url!, request.full_name)}
                              className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-[var(--civic-blue)] px-4 py-2 text-xs font-black text-white shadow-sm transition-colors duration-200 hover:bg-[var(--civic-teal)]"
                            >
                              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M12 10v6m0 0-3-3m3 3 3-3m2 8H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5.586a1 1 0 0 1 .707.293l5.414 5.414a1 1 0 0 1 .293.707V19a2 2 0 0 1-2 2Z" strokeLinecap="round" strokeLinejoin="round"/></svg>
                              Download OR
                            </button>
                          </div>
                          <p className="mt-1 text-xs text-slate-500">Tap the image to view full size.</p>
                        </div>
                      ) : request.payment_status === 'paid' && request.or_issued && !request.or_image_url ? (
                        <div className="mt-3">
                          <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Official Receipt</p>
                          <p className="mt-1 text-sm text-emerald-800">OR has been issued for this request.</p>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                  
                </div>
              </div>
              <StatusTimeline request={request as never} />
            </>
          ) : (
            <div className="card">
              <h2 className="text-xl font-black text-slate-950">Request Status</h2>
              <p className="mt-4 text-sm leading-6 text-slate-600">Your request details will appear here after you search.</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

async function downloadOr(url: string, name: string) {
  try {
    const response = await fetch(url);
    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = `OR-${name.replace(/\s+/g, '-')}.${blob.type === 'image/png' ? 'png' : 'jpg'}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(blobUrl);
  } catch {
    window.open(url, '_blank');
  }
}
