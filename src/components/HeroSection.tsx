import { FormEvent } from 'react';
import { Link } from 'react-router-dom';

const quickActions = [
  {
    label: 'Barangay Clearance',
    to: '/request-document',
    description: 'Employment, school, and general transactions',
  },
  {
    label: 'Certificate of Residency',
    to: '/request-document',
    description: 'Proof of residency and address verification',
  },
  {
    label: 'Certificate of Indigency',
    to: '/request-document',
    description: 'Medical, school, and assistance requirements',
  },
  {
    label: 'Emergency Hotlines',
    to: '/emergency',
    description: 'Urgent contacts and response numbers',
  },
  {
    label: 'Track Request',
    to: '/track-request',
    description: 'Check the latest application status',
  },
];

const helpDeskActions = [
  { label: 'Request Document', to: '/request-document' },
  { label: 'Track Request', to: '/track-request' },
  { label: 'Emergency Hotline', to: '/emergency' },
  { label: 'Requirements', to: '/services' },
];

export default function HeroSection() {
  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
  }

  return (
    <section className="relative isolate min-h-[calc(100vh-117px)] overflow-hidden bg-[var(--brand-navy)] text-white">
      <div className="absolute inset-0 -z-30 bg-[url('/assets/mt%20ktianglad.jpg')] bg-cover bg-center" />
      <div className="absolute inset-0 -z-20 bg-[linear-gradient(90deg,rgba(7,17,31,0.94)_0%,rgba(7,17,31,0.78)_48%,rgba(7,17,31,0.44)_100%)]" />
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_18%_22%,rgba(0,107,107,0.34),transparent_28%),radial-gradient(circle_at_78%_24%,rgba(200,155,60,0.18),transparent_24%),linear-gradient(to_bottom,rgba(7,17,31,0)_62%,#07111f_100%)]" />

      <div className="container-page grid gap-10 py-12 sm:py-16 lg:grid-cols-[1fr_420px] lg:items-center lg:py-20 xl:grid-cols-[1fr_460px]">
        <div className="animate-rise max-w-4xl">
          <p className="text-sm font-black uppercase tracking-[0.24em] text-[var(--civic-gold)]">Your barangay services start here.</p>
          <h1 className="mt-5 max-w-4xl font-serif text-4xl font-bold leading-[0.96] tracking-tight text-white sm:text-6xl lg:text-7xl">Welcome to Barangay La Fortuna Citizen Portal</h1>
          <p className="mt-6 max-w-2xl text-base leading-8 text-slate-200 sm:text-lg sm:leading-9">Request documents, track applications, view announcements, and access emergency information through one official online portal.</p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link to="/request-document" className="btn-primary bg-[#ffffff] px-6 py-3.5 text-[var(--brand-navy)] hover:bg-[var(--civic-gold)]">Request a Document</Link>
            <Link to="/track-request" className="inline-flex min-h-11 items-center justify-center rounded-xl border border-white/30 bg-white/10 px-6 py-3.5 text-sm font-black text-white shadow-sm backdrop-blur transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/15 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/30">Track Request</Link>
          </div>

          <form onSubmit={handleSearch} role="search" className="mt-9 max-w-3xl rounded-2xl border border-white/20 bg-white/95 p-2 shadow-2xl shadow-black/25 backdrop-blur">
            <label htmlFor="hero-search" className="sr-only">Search services, announcements, requirements</label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="flex min-h-12 flex-1 items-center gap-3 px-3 text-slate-500">
                <svg aria-hidden="true" className="h-5 w-5 shrink-0 text-[var(--civic-blue)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m21 21-4.3-4.3" />
                  <path d="M10.8 18a7.2 7.2 0 1 0 0-14.4 7.2 7.2 0 0 0 0 14.4Z" />
                </svg>
                <input id="hero-search" name="search" type="search" placeholder="Search services, announcements, requirements..." className="min-h-12 w-full bg-transparent text-base font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none" />
              </div>
              <button type="submit" className="rounded-xl bg-[var(--civic-blue)] px-5 py-3 text-sm font-black text-white transition-colors duration-200 hover:bg-[var(--civic-teal)]">Search</button>
            </div>
          </form>

          <div className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            {quickActions.map((action) => (
              <Link key={action.label} to={action.to} className="group rounded-2xl border border-white/15 bg-white/12 p-4 shadow-xl shadow-black/10 backdrop-blur transition-all duration-200 hover:-translate-y-1 hover:border-white/30 hover:bg-white/18">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/15 text-[var(--civic-gold)] ring-1 ring-white/15 transition-colors duration-200 group-hover:bg-[#ffffff] group-hover:text-[var(--brand-navy)]">
                  <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 12.75 11.25 15 15 9.75" />
                    <path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                  </svg>
                </span>
                <p className="mt-4 text-sm font-black leading-5 text-white">{action.label}</p>
                <p className="mt-2 text-xs leading-5 text-slate-300">{action.description}</p>
              </Link>
            ))}
          </div>
        </div>

        <aside className="animate-rise-delayed rounded-[2rem] border border-white/15 bg-white/12 p-4 shadow-2xl shadow-black/25 backdrop-blur-xl sm:p-5" aria-label="La Fortuna Help Desk">
          <div className="rounded-[1.5rem] bg-white p-5 text-[var(--text-heading)] shadow-inner">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <p className="text-lg font-black">La Fortuna Help Desk</p>
                <p className="mt-1 text-sm font-bold text-slate-500">Official portal assistance</p>
              </div>
              <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-700 ring-1 ring-emerald-100">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Online
              </span>
            </div>

            <div className="mt-5 rounded-2xl bg-slate-50 p-4">
              <p className="text-sm leading-6 text-slate-700">Welcome to the official Barangay La Fortuna portal. How can we help you today?</p>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2">
              {helpDeskActions.map((action) => (
                <Link key={action.label} to={action.to} className="rounded-xl border border-slate-200 bg-white px-3 py-3 text-center text-xs font-black text-[var(--civic-blue)] transition-colors duration-200 hover:border-[var(--civic-blue)] hover:bg-sky-50">
                  {action.label}
                </Link>
              ))}
            </div>

            <label htmlFor="help-message" className="sr-only">Type your message here</label>
            <div className="mt-5 flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
              <input id="help-message" name="help-message" type="text" placeholder="Type your message here" className="min-h-11 flex-1 bg-transparent px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none" />
              <button type="button" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[var(--civic-teal)] text-white transition-colors duration-200 hover:bg-[var(--civic-blue)]" aria-label="Send message">
                <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m5 12 14-7-7 14-2-5-5-2Z" />
                </svg>
              </button>
            </div>
          </div>
        </aside>
      </div>
    </section>
  );
}
