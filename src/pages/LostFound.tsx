import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { displayDate } from '../data/appointments';
import { useResidentDemo } from '../components/ResidentDemo';
import { approved, categories, lostFoundLinks, pending, possibleMatches, root, type Report, type Resident } from '../data/lostFound';
import ReportForm, { ItemPhoto } from './LostFoundForm';
import ItemDetails, { Claims } from './LostFoundDetails';

type Props = { reports: Report[]; setReports: (reports: Report[]) => void; profile: Resident };

function ReportLinks() {
  return <div className="flex flex-wrap gap-2">
    <Link className="btn-primary" to={`${root}/lost`}>Report Lost Item</Link>
    <Link className="btn-secondary" to={`${root}/found`}>Report Found Item</Link>
  </div>;
}

export function LostFoundSummary({ reports }: Pick<Props, 'reports'>) {
  const active = reports.filter(r => !r.resolution);
  const review = active.find(r => r.mine && r.claims.some(pending));
  const stats = [
    ['Lost items', '?kind=Lost', active.filter(r => r.kind === 'Lost').length],
    ['Found items', '?kind=Found', active.filter(r => r.kind === 'Found').length],
    ['My reports', '/reports', reports.filter(r => r.mine).length],
    ['Possible matches', '/matches', possibleMatches(reports).length],
    ['Returned', '/resolved', reports.filter(r => r.resolution === 'Returned' || r.resolution === 'Recovered').length],
  ] as const;
  return <section className="mt-8 space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3"><Link className="font-serif text-3xl font-bold" to="/lost-found">Lost &amp; Found →</Link><ReportLinks /></div>
    <div className="card space-y-4">
      <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-5">{stats.map(([label, path, count]) =>
        <Link key={label} to={(path.startsWith('?') ? '/lost-found' : root) + path} className="hover:underline">{label}<strong className="block text-2xl text-emerald-800">{count}</strong></Link>)}</div>
      {review && <Link className="block break-words rounded-xl bg-emerald-50 p-3 font-bold text-emerald-800" to={`${root}/${review.id}`}>Review a claim for {review.title} →</Link>}
      {active.slice(0, 2).map(r => <Link key={r.id} className="flex items-center gap-3 border-t border-slate-200 pt-3" to={`${root}/${r.id}`}>
        <ItemPhoto src={r.photos[0]} label={r.category} className="h-12 w-12 shrink-0 rounded-lg" />
        <span className="min-w-0 break-words"><strong>{r.kind}: {r.title}</strong><small className="block">{r.area} · {displayDate(r.date)}</small></span>
      </Link>)}
    </div>
  </section>;
}

function stateOf(r: Report) {
  if (r.resolution) return r.resolution;
  if (r.claims.some(approved)) return 'Matched';
  if (r.claims.some(pending)) return 'Claim pending';
  return r.kind;
}

function Matches({ reports }: Pick<Props, 'reports'>) {
  const pairs = possibleMatches(reports);
  return <section className="space-y-4">
    <h1 className="font-serif text-4xl font-bold">Possible Matches</h1>
    <p>Compare your open reports with nearby lost or found items. A suggestion does not confirm ownership.</p>
    {!pairs.length && <p className="card">No similar reports yet. <Link className="text-sky-700" to="/lost-found">Browse active items →</Link></p>}
    {pairs.map(({ own, other, reasons }) => <article key={`${own.id}-${other.id}`} className="card space-y-4">
      <div className="grid grid-cols-2 gap-4">{[own, other].map(r => <Link key={r.id} className="min-w-0 break-words" to={`${root}/${r.id}`}>
        <ItemPhoto src={r.photos[0]} label={r.title} className="mb-3 aspect-[4/3] w-full rounded-xl" />
        <span className="text-sm text-slate-600">{r.mine ? 'Your report · ' : ''}{r.kind}</span>
        <h2 className="font-black">{r.title}</h2><p className="text-sm">{r.area} · {displayDate(r.date)}</p>
      </Link>)}</div>
      <p className="font-bold text-emerald-800">{reasons.join(' · ')}</p>
      <details><summary className="cursor-pointer font-bold">Compare descriptions</summary>
        <div className="mt-2 grid grid-cols-2 gap-4 break-words">{[own, other].map(r => <p key={r.id}>{[r.brand, r.color, r.description].filter(Boolean).join(' · ')}</p>)}</div>
      </details>
      <Link className="btn-primary" to={`${root}/${other.id}`}>{other.kind === 'Lost' ? 'Contact owner' : 'View found item'}</Link>
    </article>)}
  </section>;
}

function Browse({ reports, page, update }: { reports: Report[]; page: string; update: (r: Report) => void }) {
  const { signedIn, requireResident } = useResidentDemo();
  const [params, setParams] = useSearchParams();
  const kind = params.get('kind') || '';
  const [query, setQuery] = useState('');
  const [area, setArea] = useState('');
  const [category, setCategory] = useState('');
  const [date, setDate] = useState('');
  const [status, setStatus] = useState('');
  const [list, setList] = useState(false);
  const [saved, setSaved] = useState(false);
  const resolved = page === 'resolved';
  const mine = page === 'reports';
  const source = reports.filter(r => mine ? r.mine : resolved ? ['Returned', 'Recovered'].includes(r.resolution ?? '') : !r.resolution);
  const visible = source.filter(r => (!kind || r.kind === kind) && (!saved || r.saved) && (!category || r.category === category) &&
    (!area || r.area === area) && (!date || (resolved ? r.resolvedOn : r.date) === date) && (!status || stateOf(r) === status) &&
    [r.title, r.id, r.description, r.brand, r.color, r.landmark].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  if (resolved) visible.sort((a, b) => (b.resolvedOn ?? '').localeCompare(a.resolvedOn ?? ''));
  return <section className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="font-serif text-4xl font-bold">{resolved ? 'Resolved Items' : mine ? 'My Reports' : 'Lost & Found'}</h1><ReportLinks />
    </div>
    <input className="input" aria-label="Search items" type="search" placeholder="Search by item, description or reference" value={query} onChange={e => setQuery(e.target.value)} />
    <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
      <select aria-label="Category" className="input" value={category} onChange={e => setCategory(e.target.value)}><option value="">All categories</option>{categories.map(c => <option key={c}>{c}</option>)}</select>
      <select aria-label="Area" className="input" value={area} onChange={e => setArea(e.target.value)}><option value="">All areas</option>{[...new Set(source.map(r => r.area))].map(a => <option key={a}>{a}</option>)}</select>
      <select aria-label="Status" className="input" value={status} onChange={e => setStatus(e.target.value)}><option value="">All statuses</option>{[...new Set(source.map(stateOf))].map(s => <option key={s}>{s}</option>)}</select>
      <input className="input min-w-0" type="date" aria-label={resolved ? 'Resolution date' : 'Date lost or found'} value={date} onChange={e => setDate(e.target.value)} />
    </div>
    <div className="flex flex-wrap items-center gap-3 text-sm font-bold">
      {['', 'Lost', 'Found'].map(value => <button key={value} aria-pressed={kind === value} onClick={() => setParams(value ? { kind: value } : {})} className={`rounded-lg px-3 py-2 ${kind === value ? 'bg-teal-800 text-white' : 'text-slate-600'}`}>{value || 'All'}</button>)}
      <label className="mr-auto"><input type="checkbox" checked={saved} onChange={e => requireResident() && setSaved(e.target.checked)} /> Saved only</label>
      <button className="text-sky-700" onClick={() => setList(!list)}>{list ? 'Grid view' : 'List view'}</button>
    </div>
    {!visible.length && <p className="card">No items to show. <button className="font-bold text-sky-700" onClick={() => { setParams({}); setQuery(''); setCategory(''); setStatus(''); setArea(''); setDate(''); setSaved(false); }}>Clear filters</button></p>}
    <div className={`grid gap-4 ${list ? '' : 'sm:grid-cols-2 xl:grid-cols-3'}`}>
      {visible.map(r => <article key={r.id} className={`flex min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white ${list ? 'items-center' : 'flex-col'}`}>
        <Link to={`${page ? root : '/lost-found'}/${r.id}`} className={list ? 'w-1/3 max-w-48 shrink-0' : ''}><ItemPhoto src={r.photos[0]} label={r.title} className="aspect-[4/3] w-full" /></Link>
        <div className="flex min-w-0 flex-1 flex-col gap-2 break-words p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold">
            <span className={r.kind === 'Lost' ? 'text-red-700' : 'text-emerald-800'}>{r.kind}{stateOf(r) !== r.kind && ` · ${stateOf(r)}`}</span>
            <button className="py-1 text-sky-700" aria-pressed={signedIn && r.saved} onClick={() => requireResident() && update({ ...r, saved: !r.saved })}>{signedIn && r.saved ? 'Saved' : 'Save'}</button>
          </div>
          <Link to={`${page ? root : '/lost-found'}/${r.id}`} className="text-lg font-black hover:underline">{r.title}</Link>
          <p className="text-sm">{r.area} · {displayDate(r.date)}</p>
          <p className="text-sm text-slate-600">{r.category} · {r.id}</p>
          {r.resolvedOn && <p className="text-sm">{r.resolution} on {displayDate(r.resolvedOn)}</p>}
          <Link className="mt-auto pt-2 text-sm font-bold text-sky-700" to={`${page ? root : '/lost-found'}/${r.id}`}>{signedIn && r.mine ? 'Manage report' : 'View details'} →</Link>
        </div>
      </article>)}
    </div>
  </section>;
}

export default function LostFound({ reports, setReports, profile }: Props) {
  const { signedIn } = useResidentDemo();
  const params = useParams();
  const page = (params['*'] ?? '').replace(/\/$/, '');
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const item = reports.find(r => r.id === (params.reportId ?? page));
  function update(next: Report) {
    setReports(reports.map(r => r.id === next.id ? next : r));
  }
  function content() {
    if (params.reportId && (!item || (!signedIn && item.resolution))) return <Navigate to="/lost-found" replace />;
    if (page === 'lost' || page === 'found' || (editing && item?.mine)) return <ReportForm profile={profile} item={item} kind={item?.kind ?? (page === 'lost' ? 'Lost' : 'Found')}
      cancel={() => editing ? setEditing(false) : navigate('/lost-found')} save={next => {
        if (editing) update(next);
        else setReports([next, ...reports]);
        setEditing(false);
        navigate(`${root}/${next.id}`);
        window.scrollTo(0, 0);
      }} />;
    if (page === 'matches') return <Matches reports={reports} />;
    if (page === 'claims') return <Claims reports={reports} update={update} />;
    if (!params.reportId && ['', 'resolved', 'reports'].includes(page)) return <Browse reports={reports} page={page} update={update} />;
    if (!item) return <Navigate to="/lost-found" replace />;
    const visibleItem = signedIn ? item : { ...item, mine: false, saved: false, contact: '', privateDetails: '', claims: [] };
    return <ItemDetails item={visibleItem} profile={profile} update={update} edit={() => { setEditing(true); window.scrollTo(0, 0); }} remove={() => {
      setReports(reports.filter(r => r.id !== item.id));
      navigate(`${root}/reports`, { replace: true });
    }} />;
  }
  return <>
    <nav aria-label="Lost and found" className="mb-5 flex flex-wrap gap-x-4 gap-y-2 text-sm font-bold text-sky-700">
      <Link to="/lost-found">Browse Items</Link>
      {signedIn && lostFoundLinks.slice(3).map(([path, label]) => <Link key={path} to={`/user/${path}`}>{label}</Link>)}
    </nav>
    {content()}
  </>;
}
