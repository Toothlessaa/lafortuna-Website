import { useState, type Dispatch, type SetStateAction } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { fee, relativeDay, stages, types, walletRoot as root, type Holder, type Wallet, type WalletDocument, type WalletRequest } from '../data/wallet';

type Props = {
  data: Wallet; setData: Dispatch<SetStateAction<Wallet>>; profile: Holder; tracking: boolean;
};

function advance(wallet: Wallet, id: string): Wallet {
  const request = wallet.requests.find(r => r.id === id);
  if (!request || request.stage < 0 || request.documentId) return wallet;
  const stage = request.stage === 2 && !fee(request.title) ? 4 : request.stage + 1;
  const release = stage === stages.length - 1;
  const document: WalletDocument = {
    id: `DEMO-${String(wallet.documents.length + 1).padStart(4, '0')}`,
    title: request.title, holder: request.resident.name, location: request.resident.location,
    purpose: request.purpose, issued: relativeDay(0), expires: relativeDay(180), released: true,
  };
  return {
    ...wallet,
    requests: wallet.requests.map(r => r.id === id ? { ...r, stage, documentId: release ? document.id : undefined } : r),
    documents: release ? [document, ...wallet.documents.map(doc => doc.id === request.renewal ? { ...doc, archived: true } : doc)] : wallet.documents,
  };
}

function Tracker({ data, setData }: Pick<Props, 'data' | 'setData'>) {
  const [query, setQuery] = useState('');
  const requests = data.requests.filter(r => `${r.id} ${r.title}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <section className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="font-serif text-4xl font-bold">Track Requests</h1>
      <Link className="btn-primary" to={`${root}/request`}>Request Document</Link>
    </div>
    <p>Use the demo controls to move a request through review and release.</p>
    <input type="search" className="input" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search by document or tracking reference" aria-label="Search requests" />
    {!requests.length && <p className="card">No matching requests.</p>}
    <div className="grid items-start gap-4 md:grid-cols-2">
      {requests.map(r => <article key={r.id} className="card space-y-3 break-words">
        <h2 className="text-xl font-black">{r.title}</h2>
        <p className="text-sm text-slate-600">{r.id} · Copies: {r.copies} · Demo fee: ₱{fee(r.title) * r.copies}</p>
        <p>{r.purpose}</p>
        {r.renewal && <p>Renewal of {r.renewal}</p>}
        {!!r.attachments.length && <p className="text-sm">Attachments: {r.attachments.join(', ')}</p>}
        {r.stage < 0 ? <p className="font-bold text-red-700">Rejected · Demo request declined</p> : <>
          <p role="status" className="font-black text-emerald-800">{r.stage === 1 ? 'Pending approval' : r.stage === 4 ? 'Processing' : stages[r.stage]}</p>
          <ol className="space-y-2 border-l border-slate-200 pl-4 text-sm">
            {stages.map((label, index) => index === 3 && !fee(r.title) ? null : <li key={label} aria-current={index === r.stage ? 'step' : undefined} className={index <= r.stage ? 'font-bold text-emerald-800' : 'text-slate-600'}>
              {index <= r.stage ? '✓' : '○'} {label}
            </li>)}
          </ol>
          {r.documentId ? <Link className="btn-primary" to={`${root}/${r.documentId}`}>View and download</Link> :
            <div className="flex flex-wrap items-center gap-4">
              <button className="btn-primary" onClick={() => setData(previous => advance(previous, r.id))}>{r.stage === 4 ? 'Release demo PDF' : 'Advance demo'}</button>
              {r.stage < 2 && <button className="text-sm font-bold text-red-700" onClick={() => setData(previous => ({ ...previous, requests: previous.requests.map(req => req.id === r.id ? { ...req, stage: -1 } : req) }))}>Simulate rejection</button>}
            </div>}
        </>}
      </article>)}
    </div>
  </section>;
}

export default function WalletRequests({ data, setData, profile, tracking }: Props) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const renewal = data.documents.find(doc => doc.id === params.get('renew') && !doc.archived && types.includes(doc.title));
  const [request, setRequest] = useState<WalletRequest>(() => ({
    id: `REQ-${String(data.requests.length + 1).padStart(4, '0')}`, title: renewal?.title ?? types[0], resident: profile,
    purpose: renewal?.purpose ?? '', copies: 1, attachments: [], stage: 0, renewal: renewal?.id,
  }));
  const [review, setReview] = useState(false);
  const [error, setError] = useState('');
  if (tracking) return <Tracker data={data} setData={setData} />;
  if (renewal && data.requests.some(r => r.renewal === renewal.id && !r.documentId && r.stage >= 0)) {
    return <div className="card">A renewal is already in progress. <Link className="font-bold text-sky-700" to={`${root}/requests`}>Track Requests →</Link></div>;
  }
  const resident = request.resident;
  function change(patch: Partial<WalletRequest>) {
    setRequest({ ...request, ...patch });
    setError('');
  }
  return <form className="card max-w-2xl space-y-4" onSubmit={event => {
    event.preventDefault();
    if (!request.purpose.trim() || !resident.name.trim() || !resident.location.trim()) {
      setError('Enter a name, address and purpose.');
      return;
    }
    if (!review) { setReview(true); return; }
    setData(previous => ({ ...previous, requests: [request, ...previous.requests] }));
    navigate(`${root}/requests`, { replace: true });
  }}>
    <h1 className="font-serif text-4xl font-bold">{review ? 'Review Request' : renewal ? 'Renew Document' : 'Request Document'}</h1>
    <p className="text-sm text-slate-600">Use sample details only. This demo keeps attachment names only and collects no payments.</p>
    {review ? <div className="space-y-2 break-words rounded-xl bg-slate-50 p-4">
      <h2 className="text-lg font-bold">{request.title}</h2>
      <p>{resident.name} · {resident.location}</p><p>{resident.email}</p>
      <p>Purpose: {request.purpose}</p><p>Copies: {request.copies}</p>
    </div> : <div className="grid gap-4 sm:grid-cols-2">
      <label className="sm:col-span-2">Document type<select className="input" disabled={!!renewal} value={request.title} onChange={e => change({ title: e.target.value })}>{types.map(title => <option key={title}>{title}</option>)}</select></label>
      <label>Full name<input className="input" maxLength={60} required value={resident.name} onChange={e => change({ resident: { ...resident, name: e.target.value } })} /></label>
      <label>Purok or sitio<input className="input" maxLength={80} required value={resident.location} onChange={e => change({ resident: { ...resident, location: e.target.value } })} /></label>
      <label>Email<input className="input" type="email" required value={resident.email} onChange={e => change({ resident: { ...resident, email: e.target.value } })} /></label>
      <label>Copies<select className="input" value={request.copies} onChange={e => change({ copies: Number(e.target.value) })}>{[1, 2, 3, 4, 5].map(n => <option key={n}>{n}</option>)}</select></label>
      <label className="sm:col-span-2">Purpose<textarea required className="input" maxLength={240} value={request.purpose} onChange={e => change({ purpose: e.target.value })} /></label>
      <label className="min-w-0 sm:col-span-2">Supporting documents (optional)<input type="file" className="input" multiple accept="image/png,image/jpeg,application/pdf" onChange={e => {
        const files = Array.from(e.target.files ?? []);
        if (files.length) change({ attachments: files.map(file => file.name) });
        e.target.value = '';
      }} /></label>
    </div>}
    {!!request.attachments.length && <p className="break-all">Attachments: {request.attachments.join(', ')} {!review && <button type="button" className="font-bold text-red-700" onClick={() => change({ attachments: [] })}>Remove</button>}</p>}
    <p className="font-bold">Estimated demo fee: ₱{fee(request.title) * request.copies}</p>
    {error && <p role="alert" className="text-red-700">{error}</p>}
    <div className="flex flex-wrap gap-3">
      <button className="btn-primary">{review ? 'Submit demo request' : 'Review request'}</button>
      {review ? <button className="btn-secondary" type="button" onClick={() => setReview(false)}>Edit details</button> : <Link className="btn-secondary" to={root}>Cancel</Link>}
    </div>
  </form>;
}
