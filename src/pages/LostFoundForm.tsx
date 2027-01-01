import { useEffect, useState } from 'react';
import ResidentContact from '../components/ResidentContact';
import { today } from '../data/appointments';
import { categories, custodyOptions, type Report, type Resident } from '../data/lostFound';

export function ItemPhoto({ src, label, className }: { src?: File | string; label: string; className: string }) {
  const [url, setUrl] = useState('');
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
    if (!src || typeof src === 'string') return;
    const objectUrl = URL.createObjectURL(src);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [src]);
  const source = typeof src === 'string' ? src : src && url;
  if (!source || failed) return <div className={`grid place-items-center overflow-hidden bg-emerald-50 text-center text-xs font-bold text-emerald-800 ${className}`}>No photo</div>;
  return <img className={`object-cover ${className}`} loading="lazy" src={source} alt={label} onError={() => setFailed(true)} />;
}

type Props = { kind: Report['kind']; profile: Resident; item?: Report; save: (report: Report) => void; cancel: () => void };

export default function ReportForm({ kind, profile, item, save, cancel }: Props) {
  const [photos, setPhotos] = useState(item?.photos ?? []);
  const [error, setError] = useState('');
  const lost = kind === 'Lost';
  return <form className="card grid max-w-3xl gap-4 sm:grid-cols-2" onSubmit={event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const field = (key: string) => String(data.get(key) ?? '').trim();
    const date = field('date');
    const time = field('time');
    if (Date.parse(`${date}T${time}:00+08:00`) > Date.now()) return setError('Choose a date and time in the past.');
    if (['title', 'description', 'area', 'contact', ...(lost ? [] : ['meeting'])].some(name => !field(name))) return setError('Complete the required fields.');
    save({
      id: item?.id ?? `LF-${Date.now()}`, mine: true, saved: item?.saved ?? false, claims: item?.claims ?? [],
      kind, date, time, photos, title: field('title'), category: field('category'), brand: field('brand'), color: field('color'),
      description: field('description'), area: field('area'), landmark: field('landmark'), contact: field('contact'),
      privateDetails: field('privateDetails'), custody: field('custody'), condition: field('condition'), meeting: field('meeting'), reward: Number(field('reward')),
    });
  }}>
    <div className="sm:col-span-2">
      <h1 className="font-serif text-4xl font-bold">{item ? 'Edit report' : `Report ${kind} Item`}</h1>
      <p className="mt-2 text-sm text-slate-600">Use sample details. Keep ID numbers, contact details and identifying marks out of public descriptions and photos.</p>
    </div>
    <label>Item name<input className="input" required name="title" maxLength={80} defaultValue={item?.title} /></label>
    <label>Category<select className="input" required name="category" defaultValue={item?.category ?? ''}><option value="">Choose category</option>{categories.map(c => <option key={c}>{c}</option>)}</select></label>
    <label>Brand or model (optional)<input className="input" name="brand" maxLength={80} defaultValue={item?.brand} /></label>
    <label>Color (optional)<input className="input" name="color" maxLength={40} defaultValue={item?.color} /></label>
    <label className="sm:col-span-2">Public description<textarea name="description" required rows={3} maxLength={800} className="input" defaultValue={item?.description} /></label>
    <label>Date {kind.toLowerCase()}<input type="date" name="date" className="input" required max={today()} defaultValue={item?.date ?? today()} /></label>
    <label>Time (Philippine time)<input type="time" name="time" className="input" required defaultValue={item?.time} /></label>
    <label>Purok or sitio<input required className="input" name="area" maxLength={80} defaultValue={item?.area ?? profile.location} /></label>
    <label>{lost ? 'Last seen near' : 'Found near'} (optional)<input className="input" name="landmark" maxLength={100} defaultValue={item?.landmark} /></label>
    {lost ? <label>Reward in ₱ (optional)<input className="input" type="number" min="0" step="0.01" name="reward" defaultValue={item?.reward || ''} /></label> : <>
      <label>Condition<select className="input" name="condition" defaultValue={item?.condition}>{['Good', 'Worn', 'Damaged', 'Unknown'].map(c => <option key={c}>{c}</option>)}</select></label>
      <label>Current custody<select className="input" name="custody" defaultValue={item?.custody}>{custodyOptions.map(c => <option key={c}>{c}</option>)}</select></label>
      <label>Preferred return location<input required className="input" name="meeting" maxLength={100} defaultValue={item?.meeting ?? 'Barangay Hall'} /></label>
    </>}
    <ResidentContact allowEmail label="Phone or email (private)" defaultValue={item?.contact ?? profile.email} />
    <label className="sm:col-span-2">Private identification notes (optional)<textarea className="input" name="privateDetails" maxLength={500} defaultValue={item?.privateDetails} /></label>
    <label className="min-w-0 sm:col-span-2">Public photos (optional, up to 4)
      <input type="file" multiple className="input" accept="image/jpeg,image/png,image/webp" onChange={event => {
        const files = Array.from(event.target.files ?? []);
        event.target.value = '';
        if (files.length + photos.length > 4 || files.some(file => file.size > 5242880 || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type))) {
          setError('Choose up to four JPG, PNG or WebP photos, 5 MB each or smaller.');
          return;
        }
        setPhotos([...photos, ...files]);
        setError('');
      }} />
    </label>
    {!!photos.length && <div className="flex flex-wrap gap-3 sm:col-span-2">{photos.map((src, index) => <div key={index}>
      <ItemPhoto src={src} label={`Photo ${index + 1}`} className="h-24 w-24 rounded-xl" />
      <button type="button" className="py-2 text-sm text-red-700" onClick={() => setPhotos(photos.filter((_, i) => i !== index))}>Remove</button>
    </div>)}</div>}
    {error && <p role="alert" className="text-red-700 sm:col-span-2">{error}</p>}
    <button className="btn-primary">{item ? 'Save changes' : 'Submit demo report'}</button>
    <button type="button" className="btn-secondary" onClick={cancel}>Cancel</button>
  </form>;
}
