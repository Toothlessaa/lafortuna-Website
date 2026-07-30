import { Link } from 'react-router-dom';
import type { Ordinance } from '../types';

type Props = {
  ordinance: Ordinance;
};

export default function OrdinanceCard({ ordinance }: Props) {
  const initial = (ordinance.category ?? 'O').charAt(0).toUpperCase();

  return (
    <Link to={`/ordinances/${ordinance.id}`} className="card flex h-full flex-col overflow-hidden p-0 transition-all duration-200 hover:-translate-y-1 hover:shadow-2xl hover:shadow-slate-900/10 sm:flex-row">
      <div className="flex shrink-0 items-center justify-center bg-gradient-to-br from-[var(--civic-navy)] to-slate-800 px-6 py-8 sm:w-36 sm:flex-col sm:py-0">
        <svg className="mb-2 h-8 w-8 text-white/60 sm:h-10 sm:w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.2">
          <path d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
        </svg>
        <span className="hidden text-2xl font-black text-white/20 sm:block">{initial}</span>
      </div>
      <div className="flex flex-1 flex-col justify-center p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-black uppercase tracking-[0.12em] text-slate-400">Barangay Ordinance</p>
            <h3 className="mt-0.5 truncate font-serif text-lg font-bold leading-tight text-[var(--text-heading)]">
              {ordinance.title}
            </h3>
          </div>
          {ordinance.category ? (
            <span className="shrink-0 rounded-md bg-[var(--civic-teal)] bg-opacity-10 px-2 py-1 text-[11px] font-black uppercase tracking-wide text-[var(--civic-teal)]">
              {ordinance.category}
            </span>
          ) : null}
        </div>
        <p className="mt-2 line-clamp-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">
          {ordinance.content}
        </p>
        <p className="mt-2 text-xs font-medium text-slate-400">
          Enacted {new Date(ordinance.updated_at ?? ordinance.created_at).toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </div>
    </Link>
  );
}
