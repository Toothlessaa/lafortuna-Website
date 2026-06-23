import DocumentRequestForm from '../components/DocumentRequestForm';
import SectionHeader from '../components/SectionHeader';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';

export default function RequestDocument() {
  const [lastRequestId, setLastRequestId] = useState('');
  const [searchParams] = useSearchParams();
  const initialName = searchParams.get('full_name') || undefined;
  const initialPurok = searchParams.get('purok') || undefined;

  useEffect(() => {
    setLastRequestId(localStorage.getItem('laf-last-request-id') ?? '');
  }, []);

  return (
    <section className="container-page py-8 sm:py-12">
      <SectionHeader eyebrow="Request" title="Request Barangay Documents" description="Fill out the form completely, choose your purpose, and upload a valid ID. Barangay staff will review your request and update the status to Pending, Processing, Ready for Pickup, Released, or Rejected." />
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
    </section>
  );
}
