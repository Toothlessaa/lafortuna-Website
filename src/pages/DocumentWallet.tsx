import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import WalletPaper, { exportWalletPdf } from '../components/WalletPaper';
import type { Appointment } from '../data/appointments';
import { appointmentSlips, createWallet, dateText, localDate, status, types, walletRoot as root, type Holder, type WalletDocument } from '../data/wallet';
import WalletRequests from './WalletRequests';

export function useWallet(appointments: Appointment[]) {
  const [data, setData] = useState(createWallet);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const session = useRef(0);
  const documents = [...data.documents, ...appointmentSlips(appointments)];

  async function download(docs: WalletDocument[]) {
    if (busy || !docs.length) return;
    const current = session.current;
    setBusy(true);
    setError('');
    try {
      await exportWalletPdf(docs);
      if (current !== session.current) return;
      const timestamp = Date.now();
      const entries = docs.map(document => ({ document, timestamp }));
      setData(previous => ({ ...previous, history: [...entries, ...previous.history] }));
    } catch {
      if (current === session.current) setError('Could not create the PDF. Try again with one document.');
    } finally { setBusy(false); }
  }
  function reset() {
    session.current++;
    setData(createWallet());
    setError('');
  }
  return { data, setData, documents, download, reset, busy, error };
}

type WalletState = ReturnType<typeof useWallet>;
type Props = { wallet: WalletState };

function Feedback({ wallet }: Props) {
  return <p role="status" className="text-sm print:hidden">{wallet.busy ? 'Preparing PDF…' : wallet.error}</p>;
}

function Download({ wallet, doc, label = 'Download PDF' }: Props & { doc: WalletDocument; label?: string }) {
  return <button disabled={wallet.busy} className="py-2 font-bold text-sky-700 disabled:opacity-50" onClick={() => void wallet.download([doc])}>{label}</button>;
}

export function WalletSummary({ wallet }: Props) {
  const { documents, data } = wallet;
  const expiring = documents.filter(doc => status(doc) === 'Expiring soon');
  const stats = [
    { label: 'Total documents', count: documents.length, path: '' },
    ...['Valid', 'Expiring soon', 'Expired'].map(label => ({ label, count: documents.filter(d => status(d) === label).length, path: `?status=${encodeURIComponent(label)}` })),
    { label: 'Pending requests', count: data.requests.filter(r => !r.documentId && r.stage >= 0).length, path: '/requests' },
  ];
  return <section className="mt-6">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <Link className="font-serif text-3xl font-bold" to={root}>Document Wallet →</Link>
      <Link className="btn-primary" to={`${root}/request`}>Request Document</Link>
    </div>
    <div className="card">
      <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-5">{stats.map(stat => <Link key={stat.label} to={root + stat.path} className="hover:underline">
        {stat.label}<strong className="block text-2xl text-emerald-800">{stat.count}</strong>
      </Link>)}</div>
      {!!expiring.length && <Link className="my-4 block rounded-xl bg-amber-100 p-3 text-sm font-bold text-amber-950" to={`${root}?status=Expiring%20soon`}>{expiring.length} expiring within 30 days. Review renewals →</Link>}
      <h3 className="mt-4 font-black">Recently issued</h3>
      {[...data.documents].sort((a, b) => b.issued.localeCompare(a.issued)).slice(0, 2).map(doc => <div key={doc.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 py-2 text-sm">
        <Link to={`${root}/${doc.id}`}>{doc.title} · {dateText(doc.issued)}</Link><Download wallet={wallet} doc={doc} />
      </div>)}
      <Feedback wallet={wallet} />
    </div>
  </section>;
}

function Preview({ doc, wallet }: Props & { doc: WalletDocument }) {
  const [zoom, setZoom] = useState(100);
  const [params] = useSearchParams();
  useEffect(() => {
    if (params.has('print')) window.print();
  }, [params]);
  return <>
    <div className="mb-4 flex flex-wrap items-center gap-2 sm:gap-4 print:hidden">
      <Link className="mr-auto w-full font-bold text-sky-700 sm:w-auto" to={root}>← My Documents</Link>
      <button aria-label="Zoom out" className="btn-secondary" disabled={zoom <= 75} onClick={() => setZoom(zoom - 25)}>−</button>
      <span>{zoom}%</span>
      <button aria-label="Zoom in" className="btn-secondary" disabled={zoom >= 200} onClick={() => setZoom(zoom + 25)}>+</button>
      <Download doc={doc} wallet={wallet} />
      <button className="btn-primary" onClick={() => window.print()}>Print</button>
    </div>
    <div className="overflow-auto rounded-xl border border-slate-200 bg-slate-100 p-1 text-sm sm:p-2 sm:text-base print:overflow-visible print:border-0 print:p-0">
      <div className="mx-auto print:!w-full print:!text-base" style={{ width: `${zoom}%`, fontSize: `${zoom}%` }}>
        <WalletPaper doc={doc} />
      </div>
    </div>
  </>;
}

function History({ wallet }: Props) {
  const [query, setQuery] = useState('');
  const [day, setDay] = useState('');
  const entries = wallet.data.history.filter(({ document, timestamp }) => (!day || day === localDate(timestamp)) && matches(document, query));
  return <section className="space-y-4">
    <h1 className="font-serif text-4xl font-bold">Download History</h1>
    <div className="grid gap-3 sm:grid-cols-2">
      <input className="input" type="search" aria-label="Search downloads" placeholder="Document name or reference" value={query} onChange={e => setQuery(e.target.value)} />
      <input className="input" type="date" aria-label="Download date" value={day} onChange={e => setDay(e.target.value)} />
    </div>
    {!entries.length && <p className="card">{query || day ? 'No matching downloads.' : 'PDFs downloaded in this demo session will appear here.'}</p>}
    {entries.map(({ document: doc, timestamp }, i) => <article className="card flex flex-wrap items-center justify-between gap-3" key={`${doc.id}-${timestamp}-${i}`}>
      <div><strong>{doc.title}</strong><p className="text-sm text-slate-600">{doc.id} · {new Date(timestamp).toLocaleString('en-PH', { timeZone: 'Asia/Manila' })} PHT</p></div>
      <Download wallet={wallet} doc={doc} label="Download again" />
    </article>)}
  </section>;
}

function matches(doc: WalletDocument, query: string) {
  return `${doc.title} ${doc.id}`.toLowerCase().includes(query.trim().toLowerCase());
}

function Documents({ wallet }: Props) {
  const { documents, data, setData } = wallet;
  const [params, setParams] = useSearchParams();
  const filter = params.get('status') ?? '';
  const [query, setQuery] = useState('');
  const [type, setType] = useState('');
  const [sort, setSort] = useState('recent');
  const [list, setList] = useState(false);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const visible = documents.filter(doc => matches(doc, query) && (!type || doc.title === type) && (!filter || status(doc) === filter) &&
    (!favoritesOnly || data.favorites.includes(doc.id))).sort((a, b) => sort === 'recent'
      ? b.issued.localeCompare(a.issued) : (a.expires ?? '9999').localeCompare(b.expires ?? '9999'));
  const chosen = documents.filter(doc => selected.includes(doc.id));
  return <section className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="font-serif text-4xl font-bold">My Documents</h1>
      <Link to={`${root}/request`} className="btn-primary">Request Document</Link>
    </div>
    <div className="grid grid-cols-2 gap-2 xl:grid-cols-5">
      <input type="search" className="input col-span-2" value={query} aria-label="Search documents" placeholder="Document name or reference" onChange={e => setQuery(e.target.value)} />
      <select className="input" value={type} aria-label="Document type" onChange={e => setType(e.target.value)}>
        <option value="">All types</option>{[...new Set(documents.map(doc => doc.title))].map(name => <option key={name}>{name}</option>)}
      </select>
      <select className="input" value={filter} aria-label="Document status" onChange={e => setParams(e.target.value ? { status: e.target.value } : {})}>
        <option value="">All statuses</option>{['Valid', 'Expiring soon', 'Expired', 'Archived', 'Ready for download', 'Pending', 'Approved', 'Rescheduled'].map(label => <option key={label}>{label}</option>)}
      </select>
      <select className="input" value={sort} aria-label="Sort documents" onChange={e => setSort(e.target.value)}><option value="recent">Newest first</option><option value="expiry">Expiry date</option></select>
    </div>
    <div className="flex flex-wrap items-center gap-4 text-sm font-bold">
      <label><input type="checkbox" checked={favoritesOnly} onChange={e => setFavoritesOnly(e.target.checked)} /> Favorites only</label>
      <button className="mr-auto py-2 text-sky-700" onClick={() => setList(!list)}>{list ? 'Grid view' : 'List view'}</button>
      {!!chosen.length && <><button onClick={() => setSelected([])}>Clear selection</button>
        <button className="btn-primary" disabled={wallet.busy} onClick={() => void wallet.download(chosen)}>Download selected ({chosen.length})</button></>}
    </div>
    {!visible.length && <p className="card">No documents match these filters.</p>}
    <div className={`grid gap-4 ${list ? '' : 'md:grid-cols-2'}`}>
      {visible.map(doc => {
        const favorite = data.favorites.includes(doc.id);
        const state = status(doc);
        const renew = types.includes(doc.title) && ['Expiring soon', 'Expired'].includes(state);
        return <article className={`card flex flex-wrap gap-3 ${list ? 'items-center justify-between' : 'flex-col'}`} key={doc.id}>
          <div className="flex items-center gap-3 text-sm">
            <input type="checkbox" className="h-4 w-4" aria-label={`Select ${doc.id}`} checked={selected.includes(doc.id)} onChange={e => setSelected(e.target.checked ? [...selected, doc.id] : selected.filter(id => id !== doc.id))} />
            <span className={`mr-auto rounded-lg px-2 py-1 font-bold ${renew ? 'bg-amber-100 text-amber-950' : 'bg-emerald-50 text-emerald-800'}`}>{state}</span>
            <button aria-pressed={favorite} aria-label={`Favorite ${doc.id}`} className="p-1 text-xl text-emerald-800" onClick={() => setData(previous => ({ ...previous, favorites: favorite ? previous.favorites.filter(id => id !== doc.id) : [...previous.favorites, doc.id] }))}>{favorite ? '★' : '☆'}</button>
          </div>
          <div><h2 className="text-lg font-black">{doc.title}</h2><p className="text-sm text-slate-600">{doc.id} · PDF</p>
            <p className="mt-2 text-sm">{doc.title === 'Appointment Slip' ? 'Visit' : 'Issued'}: {dateText(doc.issued)}{doc.expires && ` · Expires: ${dateText(doc.expires)}`}</p>
          </div>
          <div className="mt-auto flex flex-wrap items-center gap-3 text-sm font-bold text-sky-700">
            <Link to={`${root}/${doc.id}`} className="btn-secondary">Preview</Link>
            <Download wallet={wallet} doc={doc} /><Link to={`${root}/${doc.id}?print=1`}>Print</Link>
            {renew && <Link to={`${root}/request?renew=${doc.id}`}>Renew</Link>}
          </div>
        </article>;
      })}
    </div>
  </section>;
}

export default function DocumentWallet({ wallet, profile }: Props & { profile: Holder }) {
  const page = (useParams()['*'] ?? '').replace(/\/$/, '');
  const doc = wallet.documents.find(item => item.id === page);
  return <>
    <nav aria-label="Document wallet" className="mb-4 flex flex-wrap gap-4 text-sm font-bold text-sky-700 print:hidden">
      <Link to={root}>My Documents</Link><Link to={`${root}/requests`}>Track Requests</Link><Link to={`${root}/history`}>Download History</Link>
    </nav>
    <Feedback wallet={wallet} />
    {!page ? <Documents wallet={wallet} /> : page === 'history' ? <History wallet={wallet} /> :
      page === 'request' || page === 'requests' ? <WalletRequests profile={profile} tracking={page === 'requests'} data={wallet.data} setData={wallet.setData} /> :
      doc ? <Preview wallet={wallet} doc={doc} /> : <Navigate to={root} replace />}
  </>;
}
