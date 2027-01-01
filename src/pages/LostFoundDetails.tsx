import { useState } from 'react';
import ResidentContact from '../components/ResidentContact';
import { Link, useNavigate } from 'react-router-dom';
import { displayDate, today } from '../data/appointments';
import { approved, openClaim, pending, resolveReport, root, type Claim, type ClaimStatus, type Report, type Resident } from '../data/lostFound';
import { ItemPhoto } from './LostFoundForm';
import { useResidentDemo } from '../components/ResidentDemo';

type Update = (item: Report) => void;

function ClaimForm({ profile, submit, cancel }: { profile: Resident; submit: (claim: Claim) => void; cancel: () => void }) {
  const [error, setError] = useState('');
  return <form className="card grid gap-4 sm:grid-cols-2" onSubmit={event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const field = (key: string) => String(data.get(key) ?? '').trim();
    if (['name', 'contact', 'description', 'marks'].some(key => !field(key))) return setError('Complete all required fields.');
    const file = data.get('proof');
    const proof = file instanceof File && file.name ? file : undefined;
    if (proof && (!['image/jpeg', 'image/png', 'application/pdf'].includes(proof.type) || proof.size > 5242880)) {
      setError('Choose a JPG, PNG or PDF no larger than 5 MB.');
      return;
    }
    submit({ id: `C-${Date.now()}`, mine: true, name: field('name'), contact: field('contact'), description: field('description'),
      marks: field('marks'), proof, pickup: field('pickup'), notes: field('notes'), status: 'Pending' });
  }}>
    <div className="sm:col-span-2"><h2 className="text-xl font-black">Claim this item</h2>
      <p className="text-sm text-slate-600">Use sample details and proof. Claim information stays off the public item card.</p></div>
    <label>Full name<input name="name" className="input" required defaultValue={profile.name} /></label>
    <ResidentContact allowEmail label="Phone or email" defaultValue={profile.email} />
    <label className="sm:col-span-2">Describe your missing item<textarea name="description" className="input" required maxLength={600} /></label>
    <label className="sm:col-span-2">Distinguishing marks<textarea name="marks" className="input" required maxLength={500} /></label>
    <label className="min-w-0">Ownership proof (optional)<input name="proof" className="input" type="file" accept="image/jpeg,image/png,application/pdf" /></label>
    <label>Preferred pickup date<input name="pickup" className="input" type="date" min={today()} required /></label>
    <label className="sm:col-span-2">Other identifying details (optional)<textarea name="notes" className="input" maxLength={500} /></label>
    {error && <p role="alert" className="text-red-700 sm:col-span-2">{error}</p>}
    <button className="btn-primary">Submit demo claim</button><button type="button" onClick={cancel} className="btn-secondary">Cancel</button>
  </form>;
}

function ClaimPanel({ item, claim, update }: { item: Report; claim: Claim; update: Update }) {
  function change(status: ClaimStatus) {
    const claims = item.claims.map((c): Claim => {
      if (c.id === claim.id) return { ...c, status };
      if (status === 'Approved' && openClaim(c)) return { ...c, status: 'Rejected' };
      return c;
    });
    const next = { ...item, claims };
    update(status === 'Returned' ? resolveReport(next, 'Returned') : next);
  }
  const next: Partial<Record<ClaimStatus, ClaimStatus>> = { Pending: 'Under review', 'Under review': 'Approved', Approved: 'Ready for pickup', 'Ready for pickup': 'Returned' };
  const step = next[claim.status];
  return <article className="card space-y-3 break-words">
    <div className="flex flex-wrap items-center justify-between gap-2">
      {claim.mine ? <Link className="text-lg font-bold text-sky-700" to={`${root}/${item.id}`}>{item.title} →</Link> : <strong>{claim.name}</strong>}
      <span role="status" className="rounded-lg bg-emerald-50 px-3 py-1 text-sm font-bold text-emerald-800">{claim.status}</span>
    </div>
    <p className="text-sm text-slate-600">{claim.id} · {item.id} · Preferred pickup: {displayDate(claim.pickup)}</p>
    <details open={!claim.mine}>
      <summary className="cursor-pointer font-bold">Claim details</summary>
      <div className="mt-3 space-y-2">
        <p>{claim.name} · {claim.contact}</p><p>{claim.description}</p><p>Identifying marks: {claim.marks}</p>
        {claim.notes && <p>{claim.notes}</p>}
        {claim.proof && <p>Proof: {claim.proof.name}</p>}
        {claim.proof?.type.startsWith('image/') && <ItemPhoto src={claim.proof} label="Proof of ownership" className="h-36 w-36 rounded-xl" />}
      </div>
    </details>
    {approved(claim) && <p>Return location: {item.meeting}</p>}
    {step && !item.resolution && <div className="flex flex-wrap items-center gap-4 text-sm font-bold">
      <button className="btn-secondary" onClick={() => change(step)}>{step === 'Returned' ? 'Confirm return' : claim.mine ? `Simulate: ${step}` : step === 'Approved' ? 'Approve claim' : `Mark ${step.toLowerCase()}`}</button>
      {pending(claim) && <button className="py-2 text-red-700" onClick={() => change('Rejected')}>{claim.mine ? 'Simulate rejection' : 'Reject claim'}</button>}
      {claim.mine && <button className="py-2 text-red-700" onClick={() => change('Withdrawn')}>Withdraw claim</button>}
    </div>}
  </article>;
}

export function Claims({ reports, update }: { reports: Report[]; update: Update }) {
  const claims = reports.flatMap(item => item.claims.filter(c => c.mine).map(claim => ({ item, claim })));
  return <section className="space-y-4">
    <h1 className="font-serif text-4xl font-bold">My Claims</h1>
    <p>Simulate the finder’s response to follow your claim through pickup and return.</p>
    {!claims.length && <Link className="btn-secondary" to="/lost-found?kind=Found">Browse found items</Link>}
    {claims.map(({ item, claim }) => <ClaimPanel key={claim.id} item={item} claim={claim} update={update} />)}
  </section>;
}

type Props = { item: Report; profile: Resident; update: Update; edit: () => void; remove: () => void };

export default function ItemDetails({ item, profile, update, edit, remove }: Props) {
  const { requireResident } = useResidentDemo();
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);
  const [action, setAction] = useState<'contact' | 'sent' | 'claim' | 'remove' | 'close' | 'resolve' | null>(null);
  const lost = item.kind === 'Lost';
  const myClaim = item.claims.find(c => c.mine && openClaim(c));
  const resolved = lost ? 'Recovered' : 'Returned';
  const confirming = action === 'remove' || action === 'close' || action === 'resolve';
  return <section className="space-y-5">
    <article className="card grid gap-6 md:grid-cols-2">
      <div className="min-w-0">
        <ItemPhoto src={item.photos[index]} label={item.title} className="aspect-[4/3] w-full rounded-xl" />
        {item.photos.length > 1 && <div className="mt-3 flex flex-wrap gap-2">{item.photos.map((src, i) =>
          <button key={i} aria-pressed={i === index} className={`rounded-lg ${index === i ? 'ring-2 ring-teal-600' : ''}`} onClick={() => setIndex(i)}>
            <ItemPhoto src={src} label={`View photo ${i + 1}`} className="h-14 w-14 rounded-lg" />
          </button>)}</div>}
      </div>
      <div className="min-w-0 space-y-3 break-words">
        <p className="text-sm font-bold text-slate-600">{item.kind} · {item.id} · {item.category}</p>
        <h1 className="font-serif text-4xl font-bold">{item.title}</h1>
        <p>{displayDate(item.date)} · {item.time} PHT</p>
        <p>{[item.area, item.landmark].filter(Boolean).join(' · ')}</p>
        <p className="whitespace-pre-wrap">{item.description}</p>
        <p>{[item.color, item.brand, !lost && item.condition].filter(Boolean).join(' · ')}</p>
        {!lost && <p>Custody when reported: {item.custody}</p>}
        {lost && item.reward > 0 && <p>Reward: ₱{item.reward.toLocaleString('en-PH')}</p>}
        {item.resolution && item.resolvedOn && <p className="rounded-xl bg-emerald-50 p-3 font-bold text-emerald-800">{item.kind} → {item.resolution} · {displayDate(item.resolvedOn)}</p>}
        {item.mine && <details><summary className="cursor-pointer font-bold">Your private details</summary><p>{item.contact}</p><p>{item.privateDetails}</p>{!lost && <p>Return location: {item.meeting}</p>}</details>}
        <div className="flex flex-wrap items-center gap-3 border-t border-slate-200 pt-3 font-bold">
          {item.mine ? <>
            {!item.resolution && <>
              <button className="btn-secondary" onClick={edit}>Edit report</button>
              <button className="btn-primary" onClick={() => setAction('resolve')}>{lost ? 'Mark recovered' : 'Confirm return'}</button>
              <button className="py-2 text-sky-700" onClick={() => setAction('close')}>Close report</button>
            </>}
            {item.resolution === 'Closed' && <button className="btn-secondary" onClick={() => update({ ...item, resolution: undefined, resolvedOn: undefined })}>Reopen report</button>}
            <button className="py-2 text-red-700" onClick={() => setAction('remove')}>Delete</button>
          </> : !item.resolution && <>
            {myClaim ? <Link className="btn-primary" to={`${root}/claims`}>View my claim</Link> : !lost && !item.claims.some(approved) && <button className="btn-primary" onClick={() => requireResident() && setAction('claim')}>Claim item</button>}
            <button className="btn-secondary" onClick={() => requireResident() && setAction('contact')}>{lost ? 'I found it' : 'Contact finder'}</button>
          </>}
          <button className="py-2 text-sky-700" aria-pressed={item.saved} onClick={() => requireResident() && update({ ...item, saved: !item.saved })}>{item.saved ? 'Saved' : 'Save'}</button>
        </div>
      </div>
    </article>
    {confirming && <div className="card space-y-3">
      <p>{action === 'remove' ? 'Delete this report and its claims?' : action === 'close' ? 'Close this report without a return?' : `Confirm that this item was ${resolved.toLowerCase()}?`}</p>
      {action !== 'remove' && item.claims.some(openClaim) && <p className="text-sm">Unapproved claims will be rejected. Closing without a return also ends approved claims.</p>}
      <div className="flex gap-3"><button className="btn-secondary" onClick={() => setAction(null)}>Cancel</button>
        <button className="btn-primary" onClick={() => {
          if (action === 'remove') return remove();
          update(resolveReport(item, action === 'close' ? 'Closed' : resolved));
          setAction(null);
        }}>Confirm</button></div>
    </div>}
    {action === 'contact' && <form className="card grid gap-3" onSubmit={e => { e.preventDefault(); setAction('sent'); }}>
      <label>Message to the {lost ? 'owner' : 'finder'}<textarea className="input" required maxLength={600} defaultValue={lost ? 'I may have found your item. Can we compare details at Barangay Hall?' : ''} /></label>
      <div className="flex gap-3"><button className="btn-primary">Send demo message</button><button type="button" className="btn-secondary" onClick={() => setAction(null)}>Cancel</button></div>
    </form>}
    {action === 'sent' && <p role="status">Demo message complete. No message was sent.</p>}
    {action === 'claim' && <ClaimForm profile={profile} cancel={() => setAction(null)} submit={claim => {
      update({ ...item, claims: [claim, ...item.claims] });
      navigate(`${root}/claims`);
    }} />}
    {item.mine && !lost && <>
      <h2 className="text-xl font-bold">Incoming claims ({item.claims.length})</h2>
      {!item.claims.length && <p>No claims submitted.</p>}
      {item.claims.map(claim => <ClaimPanel key={claim.id} claim={claim} item={item} update={update} />)}
    </>}
  </section>;
}
