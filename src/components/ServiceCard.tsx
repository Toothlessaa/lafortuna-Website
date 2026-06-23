import { Link } from 'react-router-dom';
import type { Service } from '../types';
import Icon from './Icon';

export default function ServiceCard({ service }: { service: Service }) {
  const hasFee = typeof service.fee === 'number' && service.fee > 0;
  const linkTo = service.href ?? '/request-document';
  const linkLabel = linkTo === '/request-document' ? 'Request Now' : 'Check availability';
  return (
    <article className="card group flex h-full flex-col transition-all duration-200 hover:-translate-y-1 hover:border-sky-200 hover:bg-white hover:shadow-2xl hover:shadow-sky-900/10">
      <div className="grid h-14 w-14 place-items-center rounded-2xl bg-[var(--civic-mint)] text-[var(--civic-teal)] ring-1 ring-emerald-100 transition-colors duration-200 group-hover:bg-[var(--civic-teal)] group-hover:text-white">
        <Icon path={service.icon} />
      </div>
      <h3 className="mt-5 text-xl font-black text-[var(--text-heading)]">{service.name}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-600">{service.description}</p>
      {hasFee ? (
        <p className="mt-3 inline-flex w-fit items-center gap-2 rounded-full bg-amber-50 px-3 py-1 text-xs font-black text-amber-800 ring-1 ring-amber-200">
          Fee: PHP {service.fee?.toFixed(2)}
        </p>
      ) : null}
      <div className="mt-5 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
        <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Requirements</p>
        <ul className="mt-3 grid gap-2 text-sm text-slate-600">
          {service.requirements.map((item) => (
            <li key={item} className="flex gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--civic-gold)]" />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>
      <Link to={linkTo} className="btn-secondary mt-5 w-full">{linkLabel}</Link>
    </article>
  );
}
