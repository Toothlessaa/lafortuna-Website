import { useEffect, useState } from 'react';
import ResidentContact from '../components/ResidentContact';
import { Link, useNavigate } from 'react-router-dom';
import { displayDate, today } from '../data/appointments';
import { collection, concerns, garbageRoot as root, pickupSteps, pickupTypes, reportSteps, shift, specialGuidance, type Entry } from '../data/garbage';
import type { GarbageProps } from './GarbageCollection';

function Photo({ file }: { file: File }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const src = URL.createObjectURL(file);
    setUrl(src);
    return () => URL.revokeObjectURL(src);
  }, [file]);
  return url ? <a href={url} target="_blank" rel="noreferrer"><img src={url} alt={file.name} className="h-24 w-24 rounded-xl object-cover" /></a> : null;
}

function EntryForm({ report, editing, profile, garbage, save, cancel }: GarbageProps & {
  report: boolean; editing?: Entry; save: (entry: Entry) => void; cancel: () => void;
}) {
  const [category, setCategory] = useState(editing?.category ?? (report ? concerns[0] : pickupTypes[0]));
  const [photos, setPhotos] = useState<File[]>(editing?.photos ?? []);
  const [error, setError] = useState('');
  return <form className="card grid max-w-3xl gap-4 sm:grid-cols-2" onSubmit={event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const field = (name: string) => String(data.get(name) ?? '').trim();
    const date = field('date');
    const time = field('time');
    const timestamp = Date.parse(`${date}T${time}:00+08:00`);
    if (report ? timestamp > Date.now() : timestamp <= Date.now()) {
      setError(report ? 'The incident cannot be in the future.' : 'Choose a future pickup time.');
      return;
    }
    if (['area', 'address', 'name', 'phone', ...(report ? ['notes'] : [])].some(key => !field(key))) {
      setError('Complete all required fields.');
      return;
    }
    save({ id: editing?.id ?? `${report ? 'SR' : 'GC'}-${String(garbage.entries.length + 1).padStart(4, '0')}`,
      kind: report ? 'report' : 'pickup', category, photos, date, time, name: field('name'), phone: field('phone'), area: field('area'),
      address: field('address'), landmark: field('landmark'), bags: Number(field('bags')), notes: field('notes'), status: report ? 'Submitted' : 'Pending' });
  }}>
    <div className="sm:col-span-2">
      <h1 className="font-serif text-4xl font-bold">{report ? 'Report a Collection Concern' : editing ? 'Edit Pickup' : 'Request Pickup'}</h1>
      <p className="mt-2 text-sm text-slate-600">Use sample information and photos. Requests and reports stay in this demo.</p>
    </div>
    <label>Full name<input className="input" required name="name" defaultValue={editing?.name ?? profile.name} /></label>
    <ResidentContact defaultValue={editing?.phone} />
    <label>Purok or sitio<input className="input" required name="area" maxLength={60} defaultValue={editing?.area ?? (garbage.area || profile.location)} /></label>
    <label>{report ? 'Incident location' : 'Pickup address'}<input className="input" required name="address" defaultValue={editing?.address} /></label>
    <label>Nearby landmark (optional)<input className="input" name="landmark" defaultValue={editing?.landmark} /></label>
    <label>{report ? 'Report type' : 'Waste category'}<select className="input" value={category} onChange={e => setCategory(e.target.value)}>{(report ? concerns : pickupTypes).map(c => <option key={c}>{c}</option>)}</select></label>
    {category === 'Special waste' && <p className="rounded-xl bg-amber-100 p-4 text-amber-950 sm:col-span-2">{specialGuidance}</p>}
    <label>{report ? 'Incident date' : 'Preferred date'}<input className="input" required type="date" name="date" min={report ? undefined : today()} max={report ? today() : undefined} defaultValue={editing?.date ?? (report ? today() : shift(today(), 1))} /></label>
    <label>{report ? 'Incident time' : 'Preferred time'} (PHT)<input className="input" required type="time" name="time" defaultValue={editing?.time ?? (report ? '' : '09:00')} /></label>
    {!report && <label>Estimated bags or items<input className="input" type="number" min="1" max="999" required name="bags" defaultValue={editing?.bags ?? 1} /></label>}
    <label className="sm:col-span-2">{report ? 'Description' : 'Instructions (optional)'}<textarea className="input" required={report} rows={3} name="notes" maxLength={1200} defaultValue={editing?.notes} /></label>
    <label className="min-w-0 sm:col-span-2">Photos (optional, up to 4 files)
      <input className="input" type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={e => {
        const files = Array.from(e.target.files ?? []);
        e.target.value = '';
        if (files.length + photos.length > 4 || files.some(f => f.size > 5242880 || !['image/jpeg','image/png','image/webp'].includes(f.type))) {
          setError('Select up to four JPG, PNG or WebP photos, 5 MB each or smaller.');
          return;
        }
        setError('');
        setPhotos([...photos, ...files]);
      }} />
    </label>
    {!!photos.length && <div className="flex flex-wrap gap-3 sm:col-span-2">{photos.map((file, i) => <div key={i}><Photo file={file} /><button type="button" className="py-2 text-sm text-red-700" onClick={() => setPhotos(photos.filter((_, n) => n !== i))}>Remove</button></div>)}</div>}
    {error && <p role="alert" className="text-red-700 sm:col-span-2">{error}</p>}
    <button className="btn-primary">{editing ? 'Save changes' : report ? 'Submit demo report' : 'Submit demo request'}</button>
    <button type="button" className="btn-secondary" onClick={cancel}>Cancel</button>
  </form>;
}

export default function CollectionRecords(props: GarbageProps & { page: string }) {
  const { page, garbage, setGarbage, profile } = props;
  const navigate = useNavigate();
  const [editing, setEditing] = useState<Entry>();
  const [query, setQuery] = useState('');
  const [date, setDate] = useState('');
  const [status, setStatus] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const history = page === 'history';

  function update(entry: Entry) {
    setGarbage(previous => ({ ...previous, entries: previous.entries.map(e => e.id === entry.id ? entry : e) }));
    setConfirmation('');
  }

  if (editing || page === 'request' || page === 'report') return <EntryForm {...props} report={page === 'report'} editing={editing}
    cancel={() => editing ? setEditing(undefined) : navigate(root)} save={entry => {
      if (editing) {
        update(entry);
        setEditing(undefined);
      } else {
        setGarbage(previous => ({ ...previous, entries: [entry, ...previous.entries] }));
        navigate(`${root}/${entry.kind === 'report' ? 'history' : 'requests'}`, { replace: true });
      }
    }} />;

  const matches = (day: string, state: string, text: string) => (!date || date === day) && (!status || status === state) && text.toLowerCase().includes(query.trim().toLowerCase());
  const entries = garbage.entries.filter(entry => history ? matches(entry.date, entry.status, `${entry.id} ${entry.area} ${entry.category} ${entry.kind}`) : entry.kind === 'pickup');
  const regular = history ? Array.from({ length: 14 }, (_, i) => shift(today(), -i - 1)).filter(day => collection(day) && matches(day, 'Completed', `Regular collection ${collection(day)} ${profile.location}`)) : [];
  return <section className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="font-serif text-4xl font-bold">{history ? 'Collection History' : 'My Pickup Requests'}</h1>
      <Link to={`${root}/${history ? 'report' : 'request'}`} className="btn-primary">{history ? 'Report a concern' : 'Request pickup'}</Link>
    </div>
    {history && <div className="grid gap-2 sm:grid-cols-3">
      <input className="input" aria-label="Search history" type="search" placeholder="Reference, area or category" value={query} onChange={e => setQuery(e.target.value)} />
      <input className="input" aria-label="Collection or incident date" type="date" value={date} onChange={e => setDate(e.target.value)} />
      <select aria-label="Status" className="input" value={status} onChange={e => setStatus(e.target.value)}><option value="">All statuses</option>{[...pickupSteps, 'Cancelled', ...reportSteps].map(s => <option key={s}>{s}</option>)}</select>
    </div>}
    {!entries.length && !regular.length && <p className="card">No matching records.</p>}
    {entries.map(entry => {
      const report = entry.kind === 'report';
      const steps = report ? reportSteps : pickupSteps;
      const index = steps.indexOf(entry.status);
      const next = steps[index + 1];
      return <article key={entry.id} className="card space-y-3 break-words">
        <div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-lg">{entry.category} · {entry.id}</strong><span role="status" className="rounded-lg bg-emerald-50 px-3 py-1 font-bold text-emerald-800">{entry.status}</span></div>
        <p>{displayDate(entry.date)} · {entry.time} PHT · {entry.area}</p>
        <details><summary className="cursor-pointer font-bold text-sky-700">Details and photos ({entry.photos.length})</summary>
          <div className="mt-2 space-y-2"><p>{entry.name} · {entry.phone}</p><p>{entry.address} {entry.landmark}</p>
            {!report && <p>Estimated bags or items: {entry.bags}</p>}<p>{entry.notes}</p>
            <div className="flex flex-wrap gap-2">{entry.photos.map((file, i) => <Photo file={file} key={i} />)}</div>
          </div>
        </details>
        {index >= 0 && <ol className="flex flex-wrap gap-3 text-sm">{steps.map((step, i) => <li key={step} className={i <= index ? 'font-bold text-emerald-800' : 'text-slate-600'}>{i <= index ? '✓' : '○'} {step}</li>)}</ol>}
        {index >= 0 && next && <div className="flex flex-wrap items-center gap-4 border-t border-slate-200 pt-3 font-bold">
          {confirmation === entry.id ? <><span>Cancel {entry.id}?</span><button onClick={() => setConfirmation('')}>Keep request</button><button className="text-red-700" onClick={() => update({ ...entry, status: 'Cancelled' })}>Confirm cancellation</button></> : <>
            <button className="btn-secondary" onClick={() => update({ ...entry, status: next })}>{next === 'Completed' ? 'Confirm collection' : 'Advance demo'}</button>
            {entry.status === 'Pending' && <button className="text-sky-700" onClick={() => { setEditing(entry); window.scrollTo(0, 0); }}>Edit</button>}
            {!report && <button className="text-red-700" onClick={() => setConfirmation(entry.id)}>Cancel pickup</button>}
          </>}
        </div>}
      </article>;
    })}
    {!!regular.length && <div className="card"><h2 className="mb-3 text-lg font-bold">Sample regular collections · {profile.location}</h2>
      {regular.map(day => <p className="border-t border-slate-200 py-3" key={day}>{displayDate(day)} · {collection(day)} · Completed</p>)}
    </div>}
  </section>;
}
