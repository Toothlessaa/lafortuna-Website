import { useState } from 'react';
import ResidentContact from '../components/ResidentContact';
import { categories, dateKey, jobTypes, type BoardPost } from '../data/jobs';

export type Resident = { name: string; email: string; location: string };

type Props = {
  post?: BoardPost; offering: boolean; profile: Resident;
  save: (post: BoardPost) => void; cancel: () => void;
};

export default function BoardPostForm({ post, offering, profile, save, cancel }: Props) {
  const job = post?.kind === 'job' ? post : undefined;
  const worker = post?.kind === 'worker' ? post : undefined;
  const [photos, setPhotos] = useState(worker?.photos ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const accepted = job?.applicants.filter(person => person.status === 'Accepted').length ?? 0;

  async function addPhotos(files: File[]) {
    if (files.length + photos.length > 4 || files.some(file => file.size > 5242880 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type))) {
      setError('Use up to four JPG, PNG or WebP photos, 5 MB or less each.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const previews = await Promise.all(files.map(file => new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      })));
      setPhotos(current => [...current, ...previews]);
    } catch { setError('Could not load photos. Please choose another file.'); }
    finally { setBusy(false); }
  }

  return <form className="card grid max-w-3xl gap-4 sm:grid-cols-2" onSubmit={event => {
    event.preventDefault();
    if (busy) return;
    const data = new FormData(event.currentTarget);
    const field = (key: string) => String(data.get(key) ?? '').trim();
    if (['title', 'description', 'skills', 'location', 'contact'].some(key => !field(key))) {
      setError('Fill in all required fields.');
      return;
    }
    const common = {
      id: post?.id ?? Date.now(), mine: true, name: profile.name, posted: post?.posted ?? dateKey(),
      title: field('title'), category: field('category'), description: field('description'), skills: field('skills'),
      location: field('location'), contact: field('contact'), rate: Number(field('rate')), unit: field('unit'),
    };
    if (offering) {
      save({ ...common, kind: 'worker', photos, years: Number(field('years')), available: data.has('available') });
      return;
    }
    const maximum = Number(field('maximum') || common.rate);
    if (maximum < common.rate) { setError('Maximum pay must be at least the starting pay.'); return; }
    save({ ...common, kind: 'job', employment: field('employment'), maximum, workers: Number(field('workers')),
      deadline: field('deadline'), filled: job?.filled ?? false, applicants: job?.applicants ?? [] });
  }}>
    <h1 className="font-serif text-4xl font-bold sm:col-span-2">{post ? 'Edit post' : offering ? 'Offer My Skills' : 'Post a Job'}</h1>
    <label>{offering ? 'Service title' : 'Job title'}<input className="input" name="title" required maxLength={80} defaultValue={post?.title} /></label>
    <label>Category<select name="category" className="input" defaultValue={post?.category}>{categories.map(c => <option key={c}>{c}</option>)}</select></label>
    <label className="sm:col-span-2">{offering ? 'Services offered' : 'Job description'}<textarea className="input" name="description" required maxLength={1500} rows={4} defaultValue={post?.description} /></label>
    <label className="sm:col-span-2">{offering ? 'Skills and specializations' : 'Skills and qualifications required'}<input name="skills" className="input" required maxLength={200} defaultValue={post?.skills} /></label>
    <label>{offering ? 'Service rate' : 'Starting pay'} (₱)<input name="rate" type="number" min="1" step="0.01" className="input" required defaultValue={post?.rate} /></label>
    <label>Payment frequency<select name="unit" className="input" defaultValue={post?.unit ?? 'day'}>{['hour', 'day', 'week', 'month', 'project', 'visit', 'person'].map(unit => <option key={unit} value={unit}>Per {unit}</option>)}</select></label>
    {offering ? <>
      <label>Years of experience<input name="years" type="number" min="0" max="100" required className="input" defaultValue={worker?.years ?? 0} /></label>
      <label className="flex items-center gap-2"><input type="checkbox" name="available" defaultChecked={worker?.available ?? true} /> Available for work</label>
      <div className="min-w-0 sm:col-span-2">
        <label>Sample work (optional, up to 4 photos)<input className="input" type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={busy || photos.length >= 4} onChange={e => {
          void addPhotos(Array.from(e.target.files ?? [])); e.target.value = '';
        }} /></label>
        <div className="mt-2 flex flex-wrap gap-3">{photos.map((src, i) => <button className="text-sm text-red-700" type="button" key={i} onClick={() => setPhotos(photos.filter((_, index) => index !== i))}>
          <img className="h-24 w-24 rounded-lg object-cover" src={src} alt={`Work sample ${i + 1}`} />Remove
        </button>)}</div>
      </div>
    </> : <>
      <label>Maximum pay (₱, optional)<input className="input" type="number" min="1" step="0.01" name="maximum" defaultValue={job?.maximum} /></label>
      <label>Employment type<select className="input" name="employment" defaultValue={job?.employment}>{jobTypes.map(t => <option key={t}>{t}</option>)}</select></label>
      <label>Workers needed<input className="input" name="workers" type="number" min={Math.max(1, accepted)} defaultValue={job?.workers ?? 1} required /></label>
      <label>Application deadline<input className="input" type="date" name="deadline" required min={dateKey()} defaultValue={job?.deadline ?? dateKey(14)} /></label>
    </>}
    <label>Work location<input name="location" className="input" required maxLength={100} defaultValue={post?.location ?? profile.location} /></label>
    <ResidentContact allowEmail label="Phone or email" defaultValue={post?.contact ?? profile.email} />
    {error && <p role="alert" className="text-red-700 sm:col-span-2">{error}</p>}
    <button className="btn-primary" disabled={busy}>{busy ? 'Loading photos…' : post ? 'Save changes' : offering ? 'Publish service' : 'Post job'}</button>
    <button className="btn-secondary" type="button" onClick={cancel}>Cancel</button>
  </form>;
}
