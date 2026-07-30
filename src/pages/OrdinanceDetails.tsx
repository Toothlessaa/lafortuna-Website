import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import OrdinanceCard from '../components/OrdinanceCard';
import { fallbackOrdinances } from '../data';
import { supabase } from '../lib/supabaseClient';
import type { Ordinance } from '../types';

function statusBadge(status: string | null | undefined) {
  const s = status ?? 'Active';
  const styles: Record<string, string> = {
    Active: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    'In Effect': 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    Pending: 'bg-amber-50 text-amber-700 ring-amber-200',
    Repealed: 'bg-red-50 text-red-700 ring-red-200',
    Amended: 'bg-sky-50 text-sky-700 ring-sky-200',
  };
  return (
    <span className={`rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-wide ring-1 ${styles[s] ?? 'bg-slate-50 text-slate-600 ring-slate-200'}`}>
      {s}
    </span>
  );
}

export default function OrdinanceDetails() {
  const { id } = useParams<{ id: string }>();
  const [ordinance, setOrdinance] = useState<Ordinance | null>(null);
  const [allOrdinances, setAllOrdinances] = useState<Ordinance[]>(fallbackOrdinances);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    async function load() {
      if (!supabase || !id) { setLoading(false); return; }
      const [detailResult, listResult] = await Promise.all([
        supabase.from('ordinances').select('*').eq('id', id).single(),
        supabase.from('ordinances').select('*').order('updated_at', { ascending: false }).limit(100),
      ]);
      if (detailResult.data) setOrdinance(detailResult.data as Ordinance);
      if (listResult.data?.length) setAllOrdinances(listResult.data as Ordinance[]);
      setLoading(false);
    }
    if (id) {
      const fallback = fallbackOrdinances.find((o) => o.id === id);
      if (fallback) setOrdinance(fallback);
    }
    void load();
  }, [id]);

  const relatedOrdinances = useMemo(() => {
    if (!ordinance) return [];
    return allOrdinances
      .filter((o) => o.id !== ordinance.id && o.category === ordinance.category)
      .slice(0, 3);
  }, [ordinance, allOrdinances]);

  function handlePrint() {
    window.print();
  }

  async function handleShare() {
    if (navigator.share) {
      await navigator.share({ title: ordinance?.title ?? 'Barangay Ordinance', url: window.location.href });
    }
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (searchQuery.trim()) window.location.href = `/ordinances?search=${encodeURIComponent(searchQuery.trim())}`;
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-sky-200 border-t-[var(--civic-navy)]" />
      </div>
    );
  }

  if (!ordinance) {
    return (
      <div className="container-page flex flex-col items-center justify-center py-32 text-center">
        <p className="text-lg font-black text-slate-800">Ordinance not found</p>
        <p className="mt-1 text-sm text-slate-500">The ordinance you are looking for does not exist or has been removed.</p>
        <Link to="/ordinances" className="btn-primary mt-6">Back to Ordinances</Link>
      </div>
    );
  }

  return (
    <>
      {/* Breadcrumb + Search */}
      <section className="border-b border-slate-200 bg-white/60 py-6 backdrop-blur sm:py-8">
        <div className="container-page">
          <nav className="mb-3 text-xs font-medium text-slate-400">
            <Link to="/" className="hover:text-sky-700">Home</Link>
            <span className="mx-2">›</span>
            <Link to="/ordinances" className="hover:text-sky-700">Ordinances</Link>
            <span className="mx-2">›</span>
            <span className="text-slate-700">{ordinance.title}</span>
          </nav>
          <form onSubmit={handleSearch} className="relative max-w-md">
            <svg className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path d="m21 21-4.35-4.35M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z" strokeLinecap="round" />
            </svg>
            <input
              type="search"
              placeholder="Search ordinances..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="input w-full rounded-xl border-slate-200 py-3 pl-11 pr-4 text-sm"
            />
          </form>
        </div>
      </section>

      {/* Main Content */}
      <section className="container-page py-10">
        <div className="grid gap-8 lg:grid-cols-5">
          {/* Left Column — Document Preview (sticky) */}
          <aside className="lg:col-span-2 lg:sticky lg:top-28 lg:self-start">
            <div className="card overflow-hidden rounded-2xl p-0">
              <div className="flex aspect-[3/4] items-center justify-center bg-gradient-to-br from-slate-50 to-white">
                {ordinance.file_url ? (
                  <iframe src={ordinance.file_url} title="Ordinance preview" className="h-full w-full" />
                ) : (
                  <div className="flex flex-col items-center gap-3 p-8 text-center">
                    <svg className="h-20 w-20 text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1">
                      <path d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
                    </svg>
                    <p className="text-sm font-medium text-slate-400">No preview available</p>
                  </div>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2 border-t border-slate-100 p-4 sm:grid-cols-4 lg:grid-cols-2">
                <button
                  type="button"
                  disabled={!ordinance.file_url}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--civic-navy)] px-3 py-2.5 text-xs font-black text-white transition-colors duration-200 hover:bg-[var(--civic-navy)]/90 disabled:cursor-not-allowed disabled:opacity-40"
                  onClick={() => ordinance.file_url && window.open(ordinance.file_url, '_blank')}
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /><path d="M2.46 12.29a1.5 1.5 0 0 1 0-.58 10.58 10.58 0 0 1 19.08 0 1.5 1.5 0 0 1 0 .58 10.58 10.58 0 0 1-19.08 0Z" /></svg>
                  View PDF
                </button>
                <button
                  type="button"
                  disabled={!ordinance.file_url}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-black text-slate-600 transition-colors duration-200 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                  onClick={() => ordinance.file_url && window.open(ordinance.file_url, '_blank')}
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M12 10v6m0 0-3-3m3 3 3-3m2 8H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5.59a1 1 0 0 1 .7.29l5.42 5.42a1 1 0 0 1 .29.7V19a2 2 0 0 1-2 2Z" /></svg>
                  Download
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-black text-slate-600 transition-colors duration-200 hover:bg-slate-50"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M17 17h2a2 2 0 0 0 2-2v-4a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h2m2-8V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v4m-6 10a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2v-2a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v2Z" /></svg>
                  Print
                </button>
                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-black text-slate-600 transition-colors duration-200 hover:bg-slate-50"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M8.68 14.32a3 3 0 1 0 0-4.64m0 4.64A3 3 0 0 1 6 19.5 3 3 0 0 1 3 16.5a3 3 0 0 1 3-3c.6 0 1.16.18 1.63.49m0-4.64A3 3 0 0 0 6 7.5a3 3 0 0 0-3 3 3 3 0 0 0 3 3c.6 0 1.16-.18 1.63-.49M18 8.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /></svg>
                  Share
                </button>
              </div>
            </div>
          </aside>

          {/* Right Column — Ordinance Information */}
          <div className="lg:col-span-3">
            {/* Title + Badges */}
            <div className="card rounded-2xl p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2">
                {statusBadge(ordinance.status)}
                {ordinance.category ? (
                  <span className="rounded-full bg-[var(--civic-teal)] bg-opacity-10 px-3 py-1 text-[11px] font-black uppercase tracking-wide text-[var(--civic-teal)]">
                    {ordinance.category}
                  </span>
                ) : null}
                <span className="rounded-full bg-slate-100 px-3 py-1 text-[11px] font-black uppercase tracking-wide text-slate-600">
                  {new Date(ordinance.updated_at ?? ordinance.created_at).getFullYear()}
                </span>
              </div>

              <h1 className="mt-4 font-serif text-3xl font-bold leading-tight text-[var(--text-heading)] sm:text-4xl">
                {ordinance.title}
              </h1>

              {/* Metadata Grid */}
              <div className="mt-8 grid gap-x-8 gap-y-5 sm:grid-cols-2">
                <MetaField icon={<NumberIcon />} label="Ordinance Number" value={ordinance.ordinance_number ?? '—'} />
                <MetaField icon={<CalendarIcon />} label="Series Year" value={ordinance.date_approved ? new Date(ordinance.date_approved).getFullYear().toString() : new Date(ordinance.created_at).getFullYear().toString()} />
                <MetaField icon={<TagIcon />} label="Category" value={ordinance.category ?? '—'} />
                <MetaField icon={<FlagIcon />} label="Status" value={ordinance.status ?? 'Active'} />
                <MetaField icon={<CheckIcon />} label="Date Approved" value={ordinance.date_approved ? new Date(ordinance.date_approved).toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' }) : '—'} />
                <MetaField icon={<ClockIcon />} label="Effective Date" value={ordinance.effective_date ? new Date(ordinance.effective_date).toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' }) : '—'} />
                <MetaField icon={<UserIcon />} label="Author/Sponsor" value={ordinance.author ?? '—'} />
                <MetaField icon={<OfficeIcon />} label="Office Responsible" value={ordinance.office_responsible ?? 'Barangay La Fortuna'} />
                <MetaField icon={<LocationIcon />} label="Municipality" value="Barangay La Fortuna" />
                <MetaField icon={<RefreshIcon />} label="Last Updated" value={new Date(ordinance.updated_at ?? ordinance.created_at).toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' })} />
              </div>
            </div>

            {/* Summary */}
            <div className="card mt-6 rounded-2xl p-6 sm:p-8">
              <h2 className="flex items-center gap-2 text-lg font-black text-[var(--text-heading)]">
                <svg className="h-5 w-5 text-[var(--civic-teal)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5.59a1 1 0 0 1 .7.29l5.42 5.42a1 1 0 0 1 .29.7V19a2 2 0 0 1-2 2Z" />
                </svg>
                Summary
              </h2>
              <div className="mt-4 whitespace-pre-wrap text-base leading-8 text-slate-600">
                {ordinance.content.split('\n\n')[0]}
              </div>
            </div>

            {/* Full Ordinance */}
            <div className="card mt-6 rounded-2xl p-6 sm:p-8">
              <h2 className="flex items-center gap-2 text-lg font-black text-[var(--text-heading)]">
                <svg className="h-5 w-5 text-[var(--civic-teal)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5.59a1 1 0 0 1 .7.29l5.42 5.42a1 1 0 0 1 .29.7V19a2 2 0 0 1-2 2Z" />
                </svg>
                Full Ordinance
              </h2>
              <div className="mt-4 whitespace-pre-wrap text-base leading-8 text-slate-600">
                {ordinance.content}
              </div>
            </div>

            {/* Attachments */}
            <div className="card mt-6 rounded-2xl p-6 sm:p-8">
              <h2 className="flex items-center gap-2 text-lg font-black text-[var(--text-heading)]">
                <svg className="h-5 w-5 text-[var(--civic-teal)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path d="M15.172 7.586a2 2 0 0 1 0 2.828l-5.656 5.656a4 4 0 1 1-5.657-5.657L13.5 1.5a6 6 0 0 1 8.485 8.485L12.5 19.5a7.5 7.5 0 1 1-10.606-10.606L11.5 3" />
                </svg>
                Attachments
              </h2>
              {ordinance.file_url ? (
                <div className="mt-4 flex items-center gap-4 rounded-xl border border-slate-200 p-4 transition-colors duration-200 hover:bg-slate-50">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-red-50">
                    <svg className="h-6 w-6 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
                      <path d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
                    </svg>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-slate-800">{ordinance.title}.pdf</p>
                    <p className="text-xs text-slate-400">Uploaded {new Date(ordinance.updated_at ?? ordinance.created_at).toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
                  </div>
                  <a href={ordinance.file_url} target="_blank" rel="noopener noreferrer" className="shrink-0 rounded-lg bg-[var(--civic-navy)] px-4 py-2 text-xs font-black text-white transition-colors duration-200 hover:bg-[var(--civic-navy)]/90">
                    Download
                  </a>
                </div>
              ) : (
                <p className="mt-4 text-sm text-slate-400">No attachments available.</p>
              )}
            </div>

            {/* Related Ordinances */}
            {relatedOrdinances.length > 0 && (
              <div className="card mt-6 rounded-2xl p-6 sm:p-8">
                <h2 className="flex items-center gap-2 text-lg font-black text-[var(--text-heading)]">
                  <svg className="h-5 w-5 text-[var(--civic-teal)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
                  </svg>
                  Related Ordinances
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {relatedOrdinances.map((rel) => (
                    <OrdinanceCard key={rel.id} ordinance={rel} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

/* ─── Meta Field Component ──────────────────────────────────────────── */

function MetaField({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-xs font-black uppercase tracking-[0.1em] text-slate-400">{label}</p>
        <p className="mt-0.5 text-sm font-bold text-slate-800">{value}</p>
      </div>
    </div>
  );
}

/* ─── Metadata Icons ────────────────────────────────────────────────── */

function NumberIcon() {
  return <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M7 20 5 4m12 16 2-16M5 8h14M5 16h14" strokeLinecap="round" /></svg>;
}
function CalendarIcon() {
  return <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M8 7V3m8 4V3m-9 4h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z" /><path d="M12 13h.01M16 13h.01M8 17h.01" strokeLinecap="round" /></svg>;
}
function TagIcon() {
  return <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M9.57 3H3v6.57l10.17 10.17a1.5 1.5 0 0 0 2.12 0l6.31-6.31a1.5 1.5 0 0 0 0-2.12L9.57 3Z" /><path d="M7.86 7.86h.01" strokeLinecap="round" /></svg>;
}
function FlagIcon() {
  return <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M4 21V3h12l1.76 7.88L20 13.2H8.2l-2.1-2.1" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
function CheckIcon() {
  return <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="m9 12 2 2 4-4m6 2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" /></svg>;
}
function ClockIcon() {
  return <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M12 8v4l3 3m6-3a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" /></svg>;
}
function UserIcon() {
  return <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m8-10a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm8 10v-2a4 4 0 0 0-3-3.87" strokeLinecap="round" /></svg>;
}
function OfficeIcon() {
  return <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M3 21V8l9-5 9 5v13M9 21v-7h6v7M3 8h18" /></svg>;
}
function LocationIcon() {
  return <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M12 21s-7-4.35-7-10a4 4 0 0 1 7-2.65A4 4 0 0 1 19 10c0 5.65-7 11-7 11Z" /><path d="M12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" /></svg>;
}
function RefreshIcon() {
  return <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M16.02 19.53A9 9 0 1 1 21 12" strokeLinecap="round" /><path d="M21 4v4h-4" strokeLinecap="round" /></svg>;
}
