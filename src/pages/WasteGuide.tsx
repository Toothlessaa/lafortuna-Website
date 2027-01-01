import { useEffect, useState } from 'react';
import { featuredOrdinance } from '../data';
import { displayDate, today } from '../data/appointments';
import { collection, nextRun, specialGuidance } from '../data/garbage';
import type { GarbageProps } from './GarbageCollection';

const bins = [
  { title: 'Biodegradable', color: 'border-l-emerald-600', items: 'Food scraps, vegetable peels, fruit skins, leaves, grass, coffee grounds', tip: 'Compost fruit and vegetable scraps with dry leaves. Keep plastic out of the compost.' },
  { title: 'Recyclable', color: 'border-l-sky-600', items: 'Plastic bottles, glass jars, newspapers, cardboard, metal cans, aluminum cans', tip: 'Empty, rinse and dry containers. Keep paper clean and dry.' },
  { title: 'Residual', color: 'border-l-gray-500', items: 'Sachets, used tissues, wrappers, diapers, contaminated packaging', tip: 'Bag residual waste securely. Keep it separate from clean recyclables, even on shared collection days.' },
  { title: 'Special waste', color: 'border-l-red-600', items: 'Batteries, battery packs, fluorescent bulbs, light bulbs, electronics, phones', tip: specialGuidance },
  { title: 'Bulky waste', color: 'border-l-orange-500', items: 'Furniture, mattresses, appliances, chairs, tables', tip: 'Arrange a special pickup before moving large items outside.' },
  { title: 'Garden waste', color: 'border-l-yellow-700', items: 'Tree branches, twigs, cuttings, large piles of leaves', tip: 'Bundle branches separately. Request a pickup for large amounts of garden waste.' },
];

export function WasteGuide() {
  const [query, setQuery] = useState('');
  const visible = bins.filter(bin => `${bin.title} ${bin.items}`.toLowerCase().includes(query.trim().toLowerCase()));
  return <section className="space-y-5">
    <h1 className="font-serif text-4xl font-bold">Waste Segregation Guide</h1>
    <label className="block font-bold">Where does this go?
      <input type="search" className="input mt-2" value={query} onChange={e => setQuery(e.target.value)} placeholder="Try bottles, batteries or leaves" />
    </label>
    {!visible.length && <p role="status">No match. Try a simpler item name or ask the barangay office before disposal.</p>}
    <div className="grid gap-4 sm:grid-cols-2">{visible.map(bin => <article key={bin.title} className={`rounded-xl border-l-4 bg-white p-5 shadow-sm ${bin.color}`}>
      <h2 className="text-lg font-black">{bin.title}</h2><p className="my-3">{bin.items}</p><p className="text-sm text-slate-600">{bin.tip}</p>
    </article>)}</div>
    <details className="card"><summary className="cursor-pointer font-bold">Waste Management Ordinance</summary>
      {featuredOrdinance.content.split(/ (?=Section \d+\.)/).map(section => <p key={section} className="mt-3">{section}</p>)}
    </details>
  </section>;
}

export function RouteTracker({ garbage, setGarbage, profile }: GarbageProps) {
  const [playing, setPlaying] = useState(false);
  const { progress, condition } = garbage;
  const area = garbage.area || profile.location;
  const stops = ['Purok 1', 'Purok 2', 'Purok 3', 'Purok 4'];
  if (!stops.includes(area)) stops.push(area);
  // Each stop has an approach step and a collection step.
  const end = 2 + 2 * stops.length;
  const step = Math.min(progress, end);
  const current = Math.floor((step - 2) / 2);
  const target = stops.indexOf(area);
  const cancelled = condition === 'Cancelled';
  const finished = step === end;
  const run = collection(today()) ? today() : nextRun(Date.now());
  const state = cancelled ? 'Cancelled' : finished ? 'Completed' : condition === 'Delayed' ? 'Delayed'
    : step === 0 ? 'Scheduled' : step === 1 ? 'Preparing' : step % 2 ? 'Collecting' : 'On the way';
  const eta = cancelled ? 'Unavailable' : current > target ? 'Collection complete' : current === target && step % 2 ? 'Collecting now'
    : `${(3 + target * 2 - step) * 5 + (condition === 'Delayed' ? 15 : 0)} minutes`;

  useEffect(() => {
    if (!playing) return;
    if (cancelled || finished) { setPlaying(false); return; }
    const timer = window.setTimeout(() => setGarbage(previous => ({ ...previous, progress: previous.progress + 1 })), 3000);
    return () => window.clearTimeout(timer);
  }, [playing, step, cancelled, finished, setGarbage]);

  return <section className="space-y-5">
    <h1 className="font-serif text-4xl font-bold">Track Garbage Collector</h1>
    <p>Simulated route and arrival times for {displayDate(run)}. No live GPS data.</p>
    <div className="card grid gap-6 md:grid-cols-2">
      <div className="rounded-2xl bg-slate-50 p-5">
        <h2 className="mb-4 font-bold">Collection route · GC-001</h2>
        <ol className="ml-3 border-l-2 border-dashed border-teal-600">
          {stops.map((stop, i) => <li className="relative py-3 pl-5" key={stop}>
            <span className={`absolute -left-2 top-5 h-3.5 w-3.5 rounded-full ${i <= current ? 'bg-teal-600' : 'bg-gray-400'}`} />
            <button type="button" aria-pressed={stop === area} onClick={() => setGarbage({ ...garbage, area: stop })}
              className={`w-full break-words rounded-xl p-3 text-left ${stop === area ? 'bg-emerald-50 ring-1 ring-teal-600' : 'bg-white'}`}>
              <strong>{stop}</strong>{stop === area && ' · Your area'}
              <span className="block text-sm text-slate-600">{i < current ? 'Completed' : cancelled ? 'Cancelled' : i === current ? `GC-001 · ${state}` : 'Scheduled'}</span>
            </button>
          </li>)}
        </ol>
        <p className="mt-3 text-sm text-slate-600">Select a stop to change your area.</p>
      </div>
      <div className="space-y-4">
        <p className="text-lg font-bold">{collection(run)}</p>
        <div aria-live="polite">
          <strong className="text-2xl text-emerald-800">{state}</strong>
          <p className="mt-2 break-words">{area} · {eta}</p>
        </div>
        <progress className="w-full accent-teal-700" aria-label="Route progress" value={step} max={end} />
        <p>{Math.round(step / end * 100)}% of route completed</p>
        <label className="block">Demo route update<select className="input" value={condition} onChange={e => setGarbage({ ...garbage, condition: e.target.value })}>
          <option>Normal</option><option>Delayed</option><option>Cancelled</option>
        </select></label>
        <div className="flex flex-wrap items-center gap-3">
          <button className="btn-primary disabled:opacity-50" disabled={cancelled || finished} onClick={() => setPlaying(!playing)}>{playing ? 'Pause' : 'Play route'}</button>
          <button className="btn-secondary disabled:opacity-50" disabled={cancelled || finished} onClick={() => setGarbage({ ...garbage, progress: step + 1 })}>Next step</button>
          <button className="p-2 font-bold text-sky-700" onClick={() => { setPlaying(false); setGarbage({ ...garbage, progress: 0, condition: 'Normal' }); }}>Reset</button>
        </div>
      </div>
    </div>
  </section>;
}
