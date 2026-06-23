import type { Official } from '../types';

type OfficialCardProps = {
  official: Official;
  featured?: boolean;
};

export default function OfficialCard({ official, featured = false }: OfficialCardProps) {
  return (
    <article className={`card text-center transition-all duration-200 hover:-translate-y-1 hover:bg-white hover:shadow-2xl hover:shadow-slate-900/10 ${featured ? 'border-sky-100 bg-gradient-to-br from-white to-sky-50/80 p-7' : ''}`}>
      {official.photo_url ? <img src={official.photo_url} alt={official.full_name} className={`mx-auto rounded-full object-cover ring-4 ring-white shadow-lg ${featured ? 'h-36 w-36' : 'h-28 w-28'}`} loading="lazy" /> : <div className={`mx-auto grid place-items-center rounded-full bg-gradient-to-br from-sky-100 to-emerald-100 font-serif font-bold text-[var(--civic-blue)] ring-4 ring-white shadow-lg ${featured ? 'h-36 w-36 text-5xl' : 'h-28 w-28 text-3xl'}`}>{official.full_name.slice(0, 1)}</div>}
      <h3 className={`${featured ? 'mt-5 text-2xl' : 'mt-4 text-lg'} font-black text-[var(--text-heading)]`}>{official.full_name}</h3>
      <p className="mt-1 text-sm font-black uppercase tracking-wide text-[var(--civic-teal)]">{official.position}</p>
      {official.contact_number ? <p className="mt-2 text-sm text-slate-600">{official.contact_number}</p> : null}
    </article>
  );
}
