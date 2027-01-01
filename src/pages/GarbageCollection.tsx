import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { dayKey, displayDate, start, today } from '../data/appointments';
import { collection, garbageLinks, garbageRoot as root, nextRun, shift, type GarbageState } from '../data/garbage';
import CollectionRecords from './CollectionRecords';
import { RouteTracker, WasteGuide } from './WasteGuide';

export type GarbageProps = {
  profile: { name: string; location: string };
  garbage: GarbageState;
  setGarbage: Dispatch<SetStateAction<GarbageState>>;
};
type SummaryProps = Omit<GarbageProps, 'setGarbage'>;

function NextCollection({ garbage, profile }: SummaryProps) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 10000);
    return () => window.clearInterval(timer);
  }, []);
  const date = nextRun(now);
  const minutes = Math.ceil((start(date, 420) - now) / 60000);
  return <div className="space-y-2 break-words">
    <p className="text-sm font-bold text-slate-600">Next regular collection · {garbage.area || profile.location}</p>
    <p className="text-xl font-black">{displayDate(date)} · 7:00 AM PHT</p>
    <p className="font-bold text-emerald-800">{collection(date)} · in {Math.floor(minutes / 60)}h {minutes % 60}m</p>
    {garbage.reminder && <p className="rounded-xl bg-emerald-50 p-3 text-sm">Reminder: {collection(date) === 'Biodegradable' ? 'Separate food scraps and leaves.' : 'Keep clean recyclables separate from residual waste.'} Have bags ready before 7 AM.</p>}
    {garbage.condition !== 'Normal' && <p role="status" className="rounded-lg bg-amber-100 p-3 text-amber-950">Demo route update: {garbage.condition === 'Delayed' ? 'Truck running 15 minutes late.' : 'Collection cancelled. Check the schedule for the next regular visit.'}</p>}
  </div>;
}

export function GarbageSummary(props: SummaryProps) {
  const pickups = props.garbage.entries.filter(entry => entry.kind === 'pickup');
  return <section className="mt-8">
    <h2 className="mb-4 font-serif text-3xl font-bold">Garbage Collection</h2>
    <div className="card space-y-4">
      <NextCollection {...props} />
      <div className="flex flex-wrap gap-3"><Link className="btn-primary" to={root}>View schedule</Link><Link className="btn-secondary" to={`${root}/request`}>Request pickup</Link></div>
      <div className="grid grid-cols-2 gap-3 border-t border-slate-200 pt-4">
        {['Pending', 'Completed'].map(status => <Link key={status} to={`${root}/${status === 'Pending' ? 'requests' : 'history'}`}>{status} pickups<strong className="block text-2xl text-emerald-800">{pickups.filter(p => p.status === status).length}</strong></Link>)}
      </div>
    </div>
  </section>;
}

function Calendar({ garbage, profile, setGarbage }: GarbageProps) {
  const [weekly, setWeekly] = useState(false);
  const [selected, setSelected] = useState(today);
  const current = new Date(selected);
  const month = (offset: number) => dayKey(new Date(Date.UTC(current.getUTCFullYear(), current.getUTCMonth() + offset, 1)));
  const first = weekly ? shift(selected, -current.getUTCDay()) : month(0);
  const count = weekly ? 7 : new Date(shift(month(1), -1)).getUTCDate();
  const area = garbage.area || profile.location;
  const areas = [...new Set([profile.location, area, 'Purok 1', 'Purok 2', 'Purok 3', 'Purok 4', ...garbage.entries.map(e => e.area)])];
  const pickups = garbage.entries.filter(e => e.kind === 'pickup' && e.area === area && e.status !== 'Cancelled');
  return <section className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="font-serif text-4xl font-bold">Collection Schedule</h1>
      <Link className="btn-primary" to={`${root}/request`}>Request pickup</Link>
    </div>
    <div className="card grid items-start gap-4 sm:grid-cols-[1fr_14rem]">
      <NextCollection garbage={garbage} profile={profile} />
      <div className="grid gap-3">
        <label>Purok or sitio<select className="input" value={area} onChange={e => setGarbage({ ...garbage, area: e.target.value })}>{areas.map(a => <option key={a}>{a}</option>)}</select></label>
        <label className="text-sm"><input type="checkbox" checked={garbage.reminder} onChange={e => setGarbage({ ...garbage, reminder: e.target.checked })} /> Show dashboard reminder</label>
      </div>
    </div>
    <div className="card space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button className="p-2" aria-label="Previous period" onClick={() => setSelected(weekly ? shift(selected, -7) : month(-1))}>←</button>
          <h2 className="font-black">{weekly ? `Week of ${displayDate(first)}` : current.toLocaleDateString('en-PH', { month: 'long', year: 'numeric', timeZone: 'UTC' })}</h2>
          <button className="p-2" aria-label="Next period" onClick={() => setSelected(weekly ? shift(selected, 7) : month(1))}>→</button>
        </div>
        <div className="flex gap-4 font-bold text-sky-700"><button onClick={() => setSelected(today())}>Today</button><button onClick={() => setWeekly(!weekly)}>{weekly ? 'Month view' : 'Week view'}</button></div>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-sm">
        {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(label => <strong key={label}>{label}</strong>)}
        {Array.from({ length: count }, (_, i) => {
          const date = shift(first, i);
          const type = collection(date);
          const hasPickup = pickups.some(e => e.date === date);
          return <button key={date} style={i ? undefined : { gridColumnStart: new Date(first).getUTCDay() + 1 }}
            aria-label={`${displayDate(date)}: ${type || 'No regular collection'}${hasPickup ? ', pickup request' : ''}`} aria-pressed={selected === date}
            onClick={() => setSelected(date)} className={`min-h-14 rounded-lg border py-2 ${selected === date ? 'border-teal-600 ring-1 ring-teal-600' : 'border-slate-200'} ${date === today() ? 'font-black underline' : ''}`}>
            {Number(date.slice(-2))}<span className="mt-1 flex h-2 justify-center gap-1">
              {type && <span className={`h-2 w-2 rounded-full ${type === 'Biodegradable' ? 'bg-emerald-600' : 'bg-sky-600'}`} />}
              {hasPickup && <span className="h-2 w-2 rounded-full bg-amber-500" />}
            </span>
          </button>;
        })}
      </div>
      <div className="flex flex-wrap gap-3 text-sm"><span><b className="text-emerald-700">●</b> Biodegradable</span><span><b className="text-sky-700">●</b> Non-biodegradable &amp; recyclable</span><span><b className="text-amber-500">●</b> Pickup request</span></div>
      <div aria-live="polite" className="rounded-xl bg-slate-50 p-4">
        <strong>{selected === today() && 'Today · '}{displayDate(selected)}</strong>
        <p>{collection(selected) ? `7:00 AM · ${collection(selected)}` : 'No regular collection'}</p>
        {pickups.filter(e => e.date === selected).map(e => <Link key={e.id} className="block text-sky-700" to={`${root}/requests`}>{e.time} · {e.category} · {e.status}</Link>)}
      </div>
      <p className="text-sm text-slate-600">Regular collection follows the same schedule in all areas. The area filter shows your local pickup requests.</p>
    </div>
  </section>;
}

export default function GarbageCollection(props: GarbageProps) {
  const page = (useParams()['*'] ?? '').replace(/\/$/, '');
  if (!garbageLinks.some(([path]) => path === (page ? `garbage/${page}` : 'garbage'))) return <Navigate to={root} replace />;
  return <>
    <nav aria-label="Garbage collection" className="mb-5 flex flex-wrap gap-x-4 gap-y-2 text-sm font-bold text-sky-700">
      {garbageLinks.map(([path, title]) => <Link key={path} to={`/user/${path}`} className={path === (page ? `garbage/${page}` : 'garbage') ? 'underline underline-offset-4' : ''}>{title}</Link>)}
    </nav>
    {!page ? <Calendar {...props} /> : page === 'guide' ? <WasteGuide /> : page === 'tracker' ? <RouteTracker {...props} /> : <CollectionRecords {...props} page={page} />}
  </>;
}
