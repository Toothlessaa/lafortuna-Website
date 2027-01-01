import { useState } from 'react';
import { categories, statuses, type Listing } from '../data/marketplace';

function preview(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function ListingForm({ item, location, save, cancel }: {
  item?: Listing; location: string; save: (listing: Listing) => void; cancel: () => void;
}) {
  const [photos, setPhotos] = useState(item?.photos ?? []);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function addPhotos(files: File[]) {
    if (!files.length) return;
    if (files.length + photos.length > 5 || files.some(file => file.size > 5 * 1024 * 1024 || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type))) {
      setError('Choose up to five JPG, PNG or WebP photos, 5 MB each or smaller.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const added = await Promise.all(files.map(preview));
      setPhotos(current => [...current, ...added]);
    } catch {
      setError('Could not read these photos. Choose another file.');
    } finally { setBusy(false); }
  }

  return <form className="card grid max-w-2xl gap-5 sm:grid-cols-2" onSubmit={event => {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    const field = (key: string) => String(fields.get(key)).trim();
    if (!field('title') || !field('location') || !field('description')) {
      setError('Enter a product name, pickup location and description.');
      return;
    }
    save({ id: item?.id ?? Date.now(), mine: true, seller: '', photos, title: field('title'), price: Number(field('price')),
      location: field('location'), description: field('description'), condition: field('condition'), category: field('category'), status: field('status') });
  }}>
    <h1 className="font-serif text-4xl font-bold sm:col-span-2">{item ? 'Edit listing' : 'Sell a Product'}</h1>
    <div className="min-w-0 sm:col-span-2">
      <label>Product photos (optional)
        <input className="input mt-1" type="file" multiple disabled={busy || photos.length >= 5} accept="image/jpeg,image/png,image/webp" onChange={event => {
          void addPhotos(Array.from(event.target.files ?? []));
          event.target.value = '';
        }} />
      </label>
      <p className="my-2 text-sm text-slate-600">Up to 5 photos, 5 MB each. The first is your cover.</p>
      <div className="flex flex-wrap gap-3">{photos.map((src, index) => <button key={index} type="button" className="text-sm text-red-700" onClick={() => setPhotos(photos.filter((_, i) => i !== index))}>
        <img src={src} className="h-20 w-20 rounded-lg object-cover" alt={`Photo ${index + 1}`} />Remove
      </button>)}</div>
    </div>
    <label>Product name<input className="input" required maxLength={80} name="title" defaultValue={item?.title} /></label>
    <label>Price (₱)<input className="input" required type="number" min="0" step="0.01" name="price" defaultValue={item?.price} /></label>
    <label>Category<select className="input" name="category" defaultValue={item?.category}>{categories.map(value => <option key={value}>{value}</option>)}</select></label>
    <label>Condition<select className="input" name="condition" defaultValue={item?.condition}>{['New', 'Used', 'Fresh', 'Not applicable'].map(value => <option key={value}>{value}</option>)}</select></label>
    <label>Pickup location<input className="input" name="location" required maxLength={90} defaultValue={item?.location ?? location} /></label>
    <label>Status<select className="input" name="status" defaultValue={item?.status}>{statuses.map(value => <option key={value}>{value}</option>)}</select></label>
    <label className="sm:col-span-2">Description<textarea className="input" required name="description" maxLength={1000} rows={4} defaultValue={item?.description} /></label>
    {error && <p role="alert" className="text-red-700 sm:col-span-2">{error}</p>}
    <button disabled={busy} className="btn-primary">{busy ? 'Reading photos…' : item ? 'Save changes' : 'Post listing'}</button>
    <button type="button" className="btn-secondary" onClick={cancel}>Cancel</button>
  </form>;
}
