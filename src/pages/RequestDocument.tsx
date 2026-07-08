import DocumentRequestForm from '../components/DocumentRequestForm';
import RequestGuide from '../components/RequestGuide';
import SectionHeader from '../components/SectionHeader';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

export default function RequestDocument() {
  const [lastRequestId, setLastRequestId] = useState('');
  const [tourKey, setTourKey] = useState(0);
  const [searchParams] = useSearchParams();
  const initialName = searchParams.get('full_name') || undefined;
  const initialPurok = searchParams.get('purok') || undefined;

  useEffect(() => {
    setLastRequestId(localStorage.getItem('laf-last-request-id') ?? '');
  }, []);

  function openTour() {
    localStorage.removeItem('laf-request-guide-done');
    setTourKey((k) => k + 1);
  }

  return (
    <section id="request-page-header" className="container-page py-8 sm:py-12">
      <div className="flex items-start justify-between gap-4">
        <SectionHeader eyebrow="Request" title="Request Barangay Documents" description="Fill out the form completely, choose your purpose, and upload a valid ID. Barangay staff will review your request and update the status to Pending, Processing, Ready for Pickup, Released, or Rejected." />
        <button type="button" onClick={openTour} className="mt-1 shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-black text-slate-500 shadow-sm transition-all duration-200 hover:border-emerald-300 hover:text-emerald-700 hover:shadow" title="Show guide">
          <svg className="mr-1.5 inline-block h-4 w-4 -mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" /><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" /><path d="M12 17h.01" />
          </svg>
          Guide
        </button>
      </div>
      {initialName && initialPurok ? (
        <div className="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm leading-6 text-emerald-900">
          <p className="font-black">Welcome back!</p>
          <p className="mt-1">Your name and purok have been pre-filled from your compliance check. Review the details and complete your request.</p>
        </div>
      ) : null}
      <div className="mb-6 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm leading-6 text-sky-900">
        <p className="font-black">Tracking reminder</p>
        <p className="mt-1">After submitting, save or screenshot your Tracking ID. If the page refreshes or you forget to screenshot it, this same phone/browser can remember your last request.</p>
        {lastRequestId ? (
          <div className="mt-3 rounded-lg bg-white p-3">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Last saved Tracking ID</p>
            <p className="mt-1 break-all font-mono text-xs text-slate-800">{lastRequestId}</p>
            <Link to="/track-request" className="mt-2 inline-flex font-black text-sky-800">Go to Track page and check status</Link>
          </div>
        ) : null}
      </div>
      <DocumentRequestForm initialName={initialName} initialPurok={initialPurok} />
      <RequestGuide key={tourKey} />
    </section>
  );
}
