import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useResidentDemo } from '../components/ResidentDemo';
import { categories, statuses, type Listing } from '../data/marketplace';
import ListingForm from './ListingForm';

const market = '/user/marketplace';
const price = (value: number) => `₱${value.toLocaleString('en-PH')}`;

type Props = {
  items: Listing[];
  setItems: (items: Listing[]) => void;
  saved: number[];
  setSaved: (ids: number[]) => void;
  profile: { name: string; location: string };
  hideSold: boolean;
};

function ProductPhoto({ item, index = 0 }: { item: Listing; index?: number }) {
  const [failed, setFailed] = useState(false);
  return <div className="grid aspect-[4/3] place-items-center overflow-hidden bg-emerald-50 text-sm font-bold text-emerald-800">
    {item.photos[index] && !failed ? <img src={item.photos[index]} alt={item.title} loading="lazy" onError={() => setFailed(true)} className="h-full min-h-0 w-full object-cover" /> : item.category}
  </div>;
}

function ProductDialog({ item, close, remove, edit }: { item: Listing; close: () => void; remove: () => void; edit: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [photo, setPhoto] = useState(0);
  const { requireResident } = useResidentDemo();
  const [action, setAction] = useState('');
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);

  return <dialog ref={dialog} onCancel={close} aria-labelledby="product-title" className="m-auto max-h-[90dvh] w-[92%] max-w-md rounded-2xl bg-[var(--civic-bg)] text-[var(--text-main)] backdrop:bg-black/60">
    <button className="absolute right-3 top-3 rounded-xl bg-[var(--brand-navy)] px-3 py-2 text-sm text-white" onClick={close}>Close</button>
    <ProductPhoto key={photo} item={item} index={photo} />
    <div className="space-y-3 break-words p-5">
      {item.photos.length > 1 && <div className="flex gap-2">{item.photos.map((src, index) =>
        <button key={index} aria-pressed={photo === index} onClick={() => setPhoto(index)} className={`rounded-lg ${index === photo ? 'ring-2 ring-emerald-500' : ''}`}><img className="h-12 w-12 rounded-lg object-cover" src={src} alt={`View photo ${index + 1}`} /></button>)}</div>}
      <h2 className="text-xl font-black" id="product-title">{item.title}</h2>
      <p className="text-2xl font-black text-emerald-800">{price(item.price)}</p>
      <p className="text-sm text-slate-600">{item.category} · {item.condition} · {item.status}</p>
      <p className="whitespace-pre-wrap">{item.description}</p>
      <div className="border-t border-slate-200 pt-3"><strong>{item.seller}{item.mine && ' (you)'}</strong><p>Pickup: {item.location}</p></div>
      {item.mine ? action === 'delete' ? <div>
        <p className="mb-2">Delete this listing?</p>
        <button className="btn-secondary mr-3" onClick={() => setAction('')}>Cancel</button>
        <button className="rounded-xl bg-red-700 px-4 py-3 font-bold text-white" onClick={remove}>Delete listing</button>
      </div> : <div className="flex items-center justify-between">
        <button className="btn-primary" onClick={edit}>Edit listing</button>
        <button className="font-bold text-red-700" onClick={() => setAction('delete')}>Delete</button>
      </div> : <>
        <div className="flex flex-wrap items-center justify-between gap-3">
          {item.status !== 'Sold' && <button className="btn-primary" onClick={() => requireResident({ product: item.id }) && setAction('contact')}>Contact seller</button>}
          <button className="text-sm font-bold text-slate-600" onClick={() => requireResident({ product: item.id }) && setAction('report')}>Report listing</button>
        </div>
        {action === 'contact' && <form className="grid gap-2" onSubmit={e => { e.preventDefault(); setAction('Message preview complete. No message was sent.'); }}>
          <label>Message to {item.seller}<textarea required className="input" defaultValue={`Hi! Is ${item.title} still available?`} /></label>
          <button className="btn-secondary">Send demo message</button>
        </form>}
        {action === 'report' && <form className="grid gap-2" onSubmit={e => { e.preventDefault(); setAction('Report preview complete. No report was sent.'); }}>
          <label>Reason<select className="input"><option>Misleading listing</option><option>Inappropriate content</option><option>Spam</option></select></label>
          <button className="btn-secondary">Submit demo report</button>
        </form>}
        {action && !['contact', 'report'].includes(action) && <p role="status">{action}</p>}
      </>}
    </div>
  </dialog>;
}

export default function Marketplace({ items: listings, setItems, saved, setSaved, profile, hideSold }: Props) {
  const { signedIn, requireResident } = useResidentDemo();
  const { state } = useLocation();
  const items = signedIn ? listings : listings.map(item => item.mine ? { ...item, mine: false, seller: profile.name } : item);
  const page = (useParams()['*'] ?? '').replace(/\/$/, '');
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('');
  const [selected, setSelected] = useState<Listing | undefined>(() => items.find(item => item.id === state?.product));
  const [editing, setEditing] = useState<Listing>();

  function update(listing: Listing) {
    setItems(items.map(item => item.id === listing.id ? listing : item));
  }

  if (page === 'sell' || editing) return <ListingForm item={editing} location={profile.location}
    cancel={() => editing ? setEditing(undefined) : navigate('/marketplace')} save={listing => {
      if (editing) update(listing);
      else setItems([listing, ...items]);
      setEditing(undefined);
      navigate(`${market}/listings`);
    }} />;
  if (!['', 'saved', 'listings'].includes(page)) return <Navigate to="/marketplace" replace />;

  const visible = items.filter(item => {
    if (page === 'saved' && !saved.includes(item.id)) return false;
    if (page === 'listings' && !item.mine) return false;
    if (!page && hideSold && item.status === 'Sold') return false;
    return (!category || item.category === category) && `${item.title} ${item.location} ${item.category}`.toLowerCase().includes(query.trim().toLowerCase());
  });
  if (sort) visible.sort((a, b) => sort === 'low' ? a.price - b.price : b.price - a.price);

  return <>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="font-serif text-4xl font-bold">{page === 'listings' ? 'My Listings' : page === 'saved' ? 'Saved Products' : 'Barangay Marketplace'}</h1>
      <Link className="btn-primary" to={`${market}/sell`}>+ Sell a Product</Link>
    </div>
    <div className="my-5 grid grid-cols-2 gap-2 md:grid-cols-[1fr_180px_160px]">
      <input className="input col-span-2 md:col-span-1" aria-label="Search products or pickup locations" type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search products or pickup locations" />
      <select className="input" aria-label="Category" value={category} onChange={e => setCategory(e.target.value)}>
        <option value="">All categories</option>{categories.map(value => <option key={value}>{value}</option>)}
      </select>
      <select className="input" aria-label="Sort by" value={sort} onChange={e => setSort(e.target.value)}>
        <option value="">Newest first</option><option value="low">Lowest price</option><option value="high">Highest price</option>
      </select>
    </div>
    {!visible.length && <div className="card space-y-3 text-center">
      {category || query ? <><p>No matching products.</p><button className="btn-secondary" onClick={() => { setCategory(''); setQuery(''); }}>Clear filters</button></> :
        page === 'listings' ? <p>Use Sell a Product to create your first listing.</p> : <><p>{page ? 'Save products while browsing to see them here.' : 'No products to show.'}</p><Link className="btn-secondary" to={page ? '/marketplace' : '/user/settings'}>{page ? 'Browse products' : 'Settings'}</Link></>}
    </div>}
    <div className="grid grid-cols-2 gap-3 max-[374px]:grid-cols-1 sm:gap-5 md:grid-cols-3">
      {visible.map(item => {
        const favorite = signedIn && saved.includes(item.id);
        return <article key={item.id} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <button className="group w-full text-left" onClick={() => setSelected(item)}>
            <ProductPhoto key={item.photos[0]} item={item} />
            <div className="break-words p-3 sm:p-4">
              <p className="text-xl font-black text-emerald-800">{price(item.price)}</p>
              <h2 className="mt-1 font-bold group-hover:underline">{item.title}</h2>
              <p className="mt-1 text-sm text-slate-600">{item.location}</p>
            </div>
          </button>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-1 border-t border-slate-200 px-3 py-1 text-sm">
            {page === 'listings' ? <>
              <select aria-label={`Status for ${item.title}`} className="min-h-10 rounded-lg" value={item.status} onChange={e => update({ ...item, status: e.target.value })}>
                {statuses.map(value => <option key={value}>{value}</option>)}
              </select>
              <button className="py-2 font-bold text-sky-700" onClick={() => setSelected(item)}>Manage</button>
            </> : <>
              <span className={item.status === 'Available' ? 'text-emerald-800' : 'text-slate-600'}>{item.status}</span>
              <button className="min-h-10 font-bold text-sky-700" aria-pressed={favorite} aria-label={`Save ${item.title}`} onClick={() => requireResident() && setSaved(favorite ? saved.filter(id => id !== item.id) : [...saved, item.id])}>{favorite ? 'Saved' : 'Save'}</button>
            </>}
          </div>
        </article>;
      })}
    </div>
    {selected && <ProductDialog item={selected.mine ? { ...selected, seller: profile.name } : selected} close={() => setSelected(undefined)}
      edit={() => { setEditing(selected); setSelected(undefined); window.scrollTo(0, 0); }}
      remove={() => {
        setItems(items.filter(item => item.id !== selected.id));
        setSaved(saved.filter(id => id !== selected.id));
        setSelected(undefined);
      }} />}
  </>;
}
