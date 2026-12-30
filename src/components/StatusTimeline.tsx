import type { RequestStatus } from '../types';

const steps = [
  { label: 'Pending', description: 'Your request has been received and is awaiting review.' },
  { label: 'Processing', description: 'Barangay staff are processing your request.' },
  { label: 'Ready for Pickup', description: 'Your document is ready at the barangay hall.' },
  { label: 'Released', description: 'The document has been handed over to the recipient.' },
];

export default function StatusTimeline({ status }: { status: Exclude<RequestStatus, 'Rejected'> }) {
  const completed = status === 'Released' ? steps.length : steps.findIndex(s => s.label === status);
  const progress = Math.round(completed / steps.length * 100);
  return <div className="rounded-3xl border border-[var(--border-line)] bg-[var(--surface-card)] p-5 shadow-xl shadow-slate-900/[0.04]">
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-xs font-black uppercase tracking-[0.16em] text-[var(--civic-blue)]">Request Timeline</p>
        <h3 className="mt-1 font-serif text-2xl font-bold text-slate-950">Status progress</h3>
      </div>
      <p className="text-sm font-bold text-slate-700">{completed} of {steps.length} steps complete</p>
    </header>
    <div className="mt-5" role="progressbar" aria-label="Request progress" aria-valuenow={progress}>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-[var(--civic-blue)] transition-[width] duration-700 motion-reduce:transition-none" style={{ width: `${progress}%` }} />
      </div>
      <p className="mt-2 text-xs text-slate-600">{progress}% complete</p>
    </div>
    <ol className="mt-6 grid gap-0">
      {steps.map(({label, description}, index) => {
        const done = index < completed;
        const current = index === completed;
        const node = done ? 'bg-[var(--civic-teal)] text-white ring-4 ring-emerald-100' : current ? 'bg-[var(--civic-blue)] text-white ring-4 ring-sky-100' : 'bg-white text-slate-400 ring-1 ring-slate-200';
        return <li key={label} className="relative grid grid-cols-[40px_1fr] gap-x-3 pb-6 last:pb-0 sm:grid-cols-[48px_1fr] sm:gap-x-4">
          <div className="relative flex flex-col items-center">
            <span aria-hidden="true" className={`relative z-10 grid h-10 w-10 place-items-center rounded-full sm:h-12 sm:w-12 ${node}`}>
              {done ? <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.4"><path d="m5 13 4 4L19 7" /></svg> : <span className={`h-2.5 w-2.5 rounded-full ${current ? 'bg-white' : 'bg-slate-300'}`} />}
            </span>
            {index < steps.length - 1 && <span className={`absolute top-10 bottom-0 w-0.5 sm:top-12 ${done ? 'bg-[var(--civic-teal)]' : 'bg-slate-200'}`} />}
          </div>
          <div className={`pt-1.5 sm:pt-2 ${!done && !current ? 'opacity-70' : ''}`}>
            <div className="flex flex-wrap items-center gap-2">
              <p className={`text-sm font-black sm:text-base ${current ? 'text-[var(--civic-blue)]' : done ? 'text-slate-950' : 'text-slate-500'}`}>{label}</p>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.14em] ring-1 ${done ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : current ? 'bg-sky-50 text-sky-800 ring-sky-200' : 'bg-slate-100 text-slate-500 ring-slate-200'}`}>{done ? 'Completed' : current ? 'Current step' : 'Upcoming'}</span>
            </div>
            <p className="mt-1 text-sm leading-6 text-slate-600">{description}</p>
          </div>
        </li>;
      })}
    </ol>
  </div>;
}
