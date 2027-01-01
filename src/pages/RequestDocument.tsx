import { useState } from 'react';
import DocumentRequestForm from '../components/DocumentRequestForm';
import RequestGuide from '../components/RequestGuide';
import SectionHeader from '../components/SectionHeader';

export default function RequestDocument() {
  const [tourKey, setTourKey] = useState(0);
  return (
    <section className="container-page py-8 sm:py-12">
      <div id="request-page-header" className="flex items-start justify-between gap-4">
        <SectionHeader eyebrow="Request" title="Request Barangay Documents" description="Fill out the form completely, choose your purpose, and upload your GCash or LANDBANK payment screenshot for paid documents. Bring your valid ID and requirements to the barangay hall for verification and pickup." />
        <button type="button" onClick={() => setTourKey(k => k + 1)} className="mt-1 shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-black text-slate-500 shadow-sm transition-all duration-200 hover:border-emerald-300 hover:text-emerald-700 hover:shadow" title="Show guide">
          <svg className="mr-1.5 inline-block h-4 w-4 -mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" /><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" /><path d="M12 17h.01" />
          </svg>
          Guide
        </button>
      </div>
      <div className="mb-6 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm leading-6 text-sky-900">
        <p className="font-black">Tracking reminder</p>
        <p className="mt-1">Save your private Tracking ID after submitting. Use it on the Track page to check your request for up to 90 days.</p>
      </div>
      <DocumentRequestForm />
      <RequestGuide key={tourKey} opened={tourKey > 0} />
    </section>
  );
}
