import { useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { active, offices, schedule, start, statuses, upcoming, type Appointment } from '../data/appointments';
import AppointmentForm, { AppointmentDetails } from './AppointmentForm';
import { useResidentDemo } from '../components/ResidentDemo';

const root = '/user/appointments';
const book = '/book-appointment';
const historyPath = `${root}/history`;

function Status({ item }: { item: Appointment }) {
  const colors = {
    Approved: 'bg-emerald-50 text-emerald-800', Completed: 'bg-emerald-50 text-emerald-800',
    Pending: 'bg-amber-100 text-amber-950', Rescheduled: 'bg-sky-50 text-sky-800',
    Cancelled: 'bg-slate-50 text-slate-600', Missed: 'bg-orange-100 text-orange-950', Rejected: 'bg-red-50 text-red-700',
  };
  return <span className={`rounded-lg px-3 py-1 text-sm font-bold ${colors[item.status]}`}>{item.status}</span>;
}

export function AppointmentSummary({ appointments }: { appointments: Appointment[] }) {
  const visits = upcoming(appointments);
  const next = visits[0];
  return <section className="mt-8">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <h2 className="font-serif text-3xl font-bold">Office Appointment</h2>
      <Link className="btn-primary" to={book}>Book Appointment</Link>
    </div>
    <div className="card">
      {next ? <Link className="block space-y-2" to={`${root}/${next.id}`}>
        <div className="flex flex-wrap items-center gap-3"><strong>Next visit · {next.office}</strong><Status item={next} /></div>
        <p className="font-bold text-sky-700">{schedule(next)} →</p>
        <p className="text-sm text-slate-600">{next.status === 'Approved' ? 'Please arrive 15 minutes early.' : 'Check your approval status before visiting.'}</p>
      </Link> : <p>No upcoming appointments.</p>}
      <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-200 pt-4 text-sm">
        {['Pending', 'Approved', 'Completed'].map(label => {
          const past = label === 'Completed';
          return <Link key={label} to={past ? historyPath : root}>{label}<strong className="block text-2xl text-emerald-800">{(past ? appointments : visits).filter(a => a.status === label).length}</strong></Link>;
        })}
      </div>
    </div>
  </section>;
}

function AppointmentList({ appointments, history }: { appointments: Appointment[]; history: boolean }) {
  const [query, setQuery] = useState('');
  const [office, setOffice] = useState('');
  const [date, setDate] = useState('');
  const [status, setStatus] = useState('');
  const filtered = history ? appointments.filter(a => !active(a) && a.id.includes(query.trim().toUpperCase()) &&
    (!office || office === a.office) && (!date || date === a.date) && (!status || status === a.status))
    .sort((a, b) => start(b.date, b.time) - start(a.date, a.time)) : upcoming(appointments);
  return <>
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <h1 className="font-serif text-4xl font-bold">{history ? 'Appointment History' : 'My Appointments'}</h1>
      <Link to={book} className="btn-primary">Book Appointment</Link>
    </div>
    <Link className="font-bold text-sky-700" to={history ? root : historyPath}>{history ? 'View upcoming appointments' : 'View appointment history'} →</Link>
    {history && <div className="mt-5 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
      <input type="search" className="input" aria-label="Reference number" placeholder="Reference number" value={query} onChange={e => setQuery(e.target.value)} />
      <select className="input" aria-label="Office" value={office} onChange={e => setOffice(e.target.value)}><option value="">All offices</option>{offices.map(([name]) => <option key={name}>{name}</option>)}</select>
      <input className="input" type="date" aria-label="Appointment date" value={date} onChange={e => setDate(e.target.value)} />
      <select className="input" aria-label="Status" value={status} onChange={e => setStatus(e.target.value)}><option value="">All statuses</option>{statuses.map(label => <option key={label}>{label}</option>)}</select>
      {(query || office || date || status) && <button className="py-2 text-left font-bold text-sky-700" onClick={() => { setQuery(''); setOffice(''); setDate(''); setStatus(''); }}>Clear filters</button>}
    </div>}
    <div className="mt-5 grid gap-4">
      {!filtered.length && <p className="card">{history ? 'No appointments match your filters.' : 'No upcoming visits. Choose Book Appointment to schedule one.'}</p>}
      {filtered.map(item => <article key={item.id} className="card space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-xl font-black">{item.office}</h2><Status item={item} /></div>
        <p className="font-bold">{schedule(item)}</p>
        <p className="break-words text-sm text-slate-600">{item.id} · {item.purpose}</p>
        <div className="flex flex-wrap items-center gap-4">
          <Link className="btn-secondary" to={`${root}/${item.id}`}>View slip</Link>
          <Link className="font-bold text-sky-700" to={history ? `${book}?repeat=${item.id}` : `${root}/${item.id}/reschedule`}>{history ? 'Book again' : 'Reschedule'}</Link>
        </div>
      </article>)}
    </div>
  </>;
}

function Slip({ item, cancel }: { item: Appointment; cancel: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const upcomingVisit = active(item);
  return <div className="max-w-2xl space-y-5">
    <article className="card space-y-5 print:bg-transparent print:text-black print:shadow-none">
      <div className="flex items-center gap-3">
        <img src="/assets/logo.jpg" alt="" className="h-14 w-14 rounded-full" />
        <div><strong>Barangay La Fortuna</strong><h1 className="font-serif text-3xl font-bold">Appointment Slip</h1></div>
      </div>
      <p className="font-bold">Demo only · Not valid for an office visit</p>
      <div className="flex flex-wrap items-center justify-between gap-2 border-y border-slate-200 py-4"><strong>Reference: {item.id}</strong><Status item={item} /></div>
      <AppointmentDetails item={item} />
      {upcomingVisit && <p>{item.status === 'Approved' ? 'Please arrive 15 minutes early.' : 'Wait for approval before visiting the office.'}</p>}
    </article>
    <div className="flex flex-wrap items-center gap-4 print:hidden">
      <button className="btn-primary" onClick={() => window.print()}>Print slip</button>
      <Link className="btn-secondary" to={upcomingVisit ? root : historyPath}>{upcomingVisit ? 'My Appointments' : 'Appointment History'}</Link>
      {upcomingVisit ? <>
        <Link className="font-bold text-sky-700" to={`${root}/${item.id}/reschedule`}>Reschedule</Link>
        <button className="font-bold text-red-700" onClick={() => dialog.current?.showModal()}>Cancel appointment</button>
      </> : <Link className="font-bold text-sky-700" to={`${book}?repeat=${item.id}`}>Book again</Link>}
    </div>
    <dialog ref={dialog} aria-labelledby="cancel-title" className="m-auto w-[92%] max-w-md space-y-4 rounded-2xl bg-[var(--civic-bg)] p-6 text-[var(--text-main)] backdrop:bg-black/60">
      <h2 id="cancel-title" className="text-xl font-black">Cancel this appointment?</h2>
      <p>{item.office} · {schedule(item)}</p>
      <p>The time slot will be released and the appointment moved to history.</p>
      <div className="flex flex-wrap gap-3">
        <button className="btn-secondary" onClick={() => dialog.current?.close()}>Keep appointment</button>
        <button className="rounded-xl bg-red-700 px-4 py-3 font-bold text-white" onClick={() => { dialog.current?.close(); cancel(); }}>Confirm cancellation</button>
      </div>
    </dialog>
  </div>;
}

type Props = {
  appointments: Appointment[]; setAppointments: (items: Appointment[]) => void;
  profile: { name: string; email: string; location: string };
};

export default function Appointments({ appointments, setAppointments, profile, booking }: Props & { booking?: boolean }) {
  const { signedIn } = useResidentDemo();
  const paramsPage = useParams()['*'];
  const page = booking ? 'book' : (paramsPage ?? '').replace(/\/$/, '');
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [id] = page.split('/');
  const item = appointments.find(a => a.id === id);
  const repeat = appointments.find(a => a.id === params.get('repeat'));
  function save(next: Appointment) {
    setAppointments(item ? appointments.map(a => a.id === item.id ? next : a) : [...appointments, next]);
    navigate(`${root}/${next.id}`, { replace: true });
  }
  return <>
    <p className="mb-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800 print:hidden">Sample schedules only. Use fictional details and files. Nothing is sent to the office.</p>
    {!page || page === 'history' ? <AppointmentList appointments={appointments} history={page === 'history'} /> :
      page === 'book' || (item && active(item) && page === `${id}/reschedule`) ?
        <AppointmentForm appointments={appointments} profile={profile} original={item} repeat={signedIn ? repeat : undefined} save={save} cancel={() => navigate(item ? `${root}/${id}` : signedIn ? root : '/services')} /> :
      item && page === id ? <Slip item={item} cancel={() => save({ ...item, status: 'Cancelled' })} /> :
      <Navigate to={root} replace />}
  </>;
}
