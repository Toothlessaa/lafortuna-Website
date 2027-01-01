import { useEffect, useState, type FormEvent } from 'react';
import { useLocation } from 'react-router-dom';
import SectionHeader from '../components/SectionHeader';
import StatusBadge from '../components/StatusBadge';
import StatusTimeline from '../components/StatusTimeline';
import { supabase } from '../lib/supabaseClient';
import type { RequestStatus } from '../types';

export default function TrackRequest() {
  const { state } = useLocation();
  const [code, setCode] = useState<string>(state?.code ?? '');
  const [status, setStatus] = useState<RequestStatus | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!status || status === 'Released' || status === 'Rejected' || !supabase) return;
    const client = supabase;
    const [p_reference, p_secret] = code.trim().split('.');
    let active = true;
    const timer = window.setInterval(async () => {
      if (document.hidden) return;
      const { data, error } = await client.rpc('track_request', {p_reference, p_secret});
      if (active && !error) setStatus(data);
    }, 60000);
    return () => { active = false; window.clearInterval(timer); };
  }, [code, status]);

  async function check(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus(null);
    setError('');
    if (!supabase) return setError('Tracking is unavailable. Contact the barangay office.');
    const parts = code.trim().split('.');
    if (parts.length !== 2 || !parts.every(part => /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(part))) {
      return setError('Paste the complete Tracking ID, including the dot and the second part.');
    }
    const [p_reference, p_secret] = parts;
    setBusy(true);
    const { data } = await supabase.rpc('track_request', { p_reference, p_secret });
    setBusy(false);
    if (data) setStatus(data);
    else setError('No request found. Check the Tracking ID or visit the office with your valid ID.');
  }
  return <section className="container-page py-8 sm:py-12">
    <SectionHeader eyebrow="Tracker" title="Track Document Request" description="Enter the private Tracking ID you received when you submitted your request to check the latest status." />
    <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
      <form onSubmit={check} className="card grid gap-4">
        {error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p>}
        {state?.code && code === state.code && <div className="rounded-lg border border-sky-200 bg-sky-50 p-4 text-sm leading-6 text-sky-900">
          <p className="font-black">Your last request</p>
          <p className="mt-2">Your Tracking ID is already filled in below. Tap Check Status to see the latest update.</p>
        </div>}
        <label className="grid gap-2 text-sm font-bold text-slate-800">
          <span>Tracking ID</span>
          <input className="input" required name="request_id" value={code} readOnly={busy} autoComplete="off" placeholder="Paste your tracking ID" onChange={e => {setCode(e.target.value); setStatus(null); setError('');}} />
        </label>
        <p className="text-sm leading-6 text-slate-600">Your Tracking ID is valid for 90 days. If you lost it, visit the barangay office with your valid ID.</p>
        <button className="btn-primary disabled:bg-slate-400" disabled={busy}>{busy ? 'Checking...' : 'Check Status'}</button>
      </form>
      <div className="grid gap-4" aria-live="polite">
        <div className="card">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-black text-slate-950">Request Status</h2>
            {status && <StatusBadge status={status} />}
          </div>
          <p className="mt-4 text-sm leading-6 text-slate-600">{!status ? 'Your request status will appear here after you search.' : status === 'Rejected' ? 'Please contact the barangay office for assistance with your request.' : status === 'Released' ? 'Your document has been released.' : 'Bring your valid ID and requirements to the office. If you paid online, wait for the secretary to verify your payment screenshot before generation.'}</p>
        </div>
        {status && status !== 'Rejected' && <StatusTimeline status={status} />}
      </div>
    </div>
  </section>;
}
