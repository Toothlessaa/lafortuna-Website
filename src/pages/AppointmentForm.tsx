import { useEffect, useState } from 'react';
import ResidentContact from '../components/ResidentContact';
import { useLocation } from 'react-router-dom';
import { useResidentDemo } from '../components/ResidentDemo';
import { siteSettings } from '../data';
import { active, availability, canBook, clock, dayKey, displayDate, offices, schedule, times, today, type Appointment } from '../data/appointments';

function Attachment({ file }: { file: File }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    const src = URL.createObjectURL(file);
    setUrl(src);
    return () => URL.revokeObjectURL(src);
  }, [file]);
  return <div className="break-all">
    {url && file.type.startsWith('image/') && <img className="my-2 max-h-36 rounded-lg" src={url} alt="Supporting document" />}
    <a className="text-sky-700 underline" href={url} target="_blank" rel="noreferrer">Preview {file.name}</a>
  </div>;
}

export function AppointmentDetails({ item }: { item: Appointment }) {
  return <dl className="grid gap-1 break-words [&>dt]:font-bold [&>dd]:mb-2 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-3 sm:[&>dd]:mb-0">
    <dt>Office</dt><dd className="font-bold">{item.office}</dd>
    <dt>When (PHT)</dt><dd className="font-bold">{schedule(item)}</dd>
    <dt>Location</dt><dd>{item.office === 'Barangay Health Center' ? item.office : 'Barangay Hall, La Fortuna'}</dd>
    <dt>Resident</dt><dd>{item.name} · {item.location}</dd>
    <dt>Contact</dt><dd>{item.phone} · {item.email}</dd>
    <dt>Purpose</dt><dd>{item.purpose}</dd>
    {item.notes && <><dt>Notes</dt><dd className="whitespace-pre-wrap">{item.notes}</dd></>}
    {item.attachment && <><dt>Attachment</dt><dd><Attachment file={item.attachment} /></dd></>}
  </dl>;
}

function Calendar({ draft, appointments, change }: {
  draft: Appointment; appointments: Appointment[]; change: (date: string, time: number) => void;
}) {
  const [month, setMonth] = useState(() => new Date(`${(draft.date || today()).slice(0, 7)}-01`));
  const shift = (offset: number, day = 1) => new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + offset, day));
  return <div className="grid items-start gap-6 xl:grid-cols-2">
    <section>
      <div className="mb-3 flex items-center justify-between">
        <button type="button" aria-label="Previous month" className="p-3 disabled:opacity-30" disabled={dayKey(month).slice(0, 7) <= today().slice(0, 7)} onClick={() => setMonth(shift(-1))}>←</button>
        <h2 className="text-lg font-black">{month.toLocaleDateString('en-PH', { month: 'long', year: 'numeric', timeZone: 'UTC' })}</h2>
        <button type="button" aria-label="Next month" className="p-3" onClick={() => setMonth(shift(1))}>→</button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-sm">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => <strong className="py-2" key={day}>{day}</strong>)}
        {Array.from({ length: shift(1, 0).getUTCDate() }, (_, i) => {
          const date = dayKey(shift(0, i + 1));
          const enabled = date >= today() && times.some(time => canBook(availability(draft.office, date, time, appointments)));
          return <button key={date} type="button" aria-label={displayDate(date)} aria-pressed={draft.date === date} disabled={!enabled}
            style={i === 0 ? { gridColumnStart: month.getUTCDay() + 1 } : undefined} onClick={() => change(date, -1)}
            className={`min-h-11 rounded-lg font-bold disabled:opacity-30 ${draft.date === date ? 'bg-teal-800 text-white' : 'enabled:bg-emerald-50 enabled:hover:underline'}`}>{i + 1}</button>;
        })}
      </div>
      <p className="mt-4 text-sm text-slate-600">{siteSettings.office_hours} (Philippine time). Visits last 30 minutes.</p>
    </section>
    <section>
      {!draft.date ? <p className="rounded-xl bg-slate-50 p-5">Choose a date to see available times.</p> : <>
        <h2 className="font-black">{displayDate(draft.date)}</h2>
        {['Morning', 'Afternoon'].map((label, i) => <div key={label}>
          <h3 className="my-2 text-sm font-bold text-slate-600">{label}</h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-3">
            {times.filter(t => i ? t >= 780 : t < 720).map(time => {
              const availabilityLabel = availability(draft.office, draft.date, time, appointments);
              return <button key={time} type="button" disabled={!canBook(availabilityLabel)} aria-pressed={draft.time === time} onClick={() => change(draft.date, time)}
                className={`rounded-lg border border-slate-200 py-2 text-sm font-bold disabled:opacity-50 ${draft.time === time ? 'bg-teal-800 text-white' : 'enabled:hover:bg-emerald-50'}`}>
                {clock(time)}<small className="block font-normal">{availabilityLabel}</small>
              </button>;
            })}
          </div>
        </div>)}
      </>}
    </section>
  </div>;
}

type Props = {
  appointments: Appointment[]; profile: { name: string; email: string; location: string };
  original?: Appointment; repeat?: Appointment; save: (item: Appointment) => void; cancel: () => void;
};

export default function AppointmentForm({ appointments, profile, original, repeat, save, cancel }: Props) {
  const { signedIn, requireResident } = useResidentDemo();
  const { state } = useLocation();
  const slot = signedIn && !original ? state?.slot : undefined;
  const [draft, setDraft] = useState<Appointment>(() => original ? { ...original, time: -1, status: 'Rescheduled' } : {
    ...profile, id: `APT-${today().slice(0, 4)}-${String(appointments.length + 1).padStart(4, '0')}`,
    status: 'Pending', office: slot?.office ?? repeat?.office ?? '', date: slot?.date ?? '', time: slot?.time ?? -1, phone: repeat?.phone ?? '', purpose: repeat?.purpose ?? '', notes: '',
  });
  const steps = original ? ['Date and time', 'Review'] : ['Office', 'Date and time', 'Visit details', 'Review'];
  const conflict = slot && !canBook(availability(slot.office, slot.date, slot.time, appointments));
  const [step, setStep] = useState(conflict ? 1 : slot ? 2 : 0);
  const [error, setError] = useState(conflict ? 'This time is unavailable for your account. Choose another slot.' : '');
  const current = steps[step];
  function change(patch: Partial<Appointment>) {
    setDraft({ ...draft, ...patch });
    setError('');
  }
  function go(index: number) {
    setStep(index);
    setError('');
    window.scrollTo(0, 0);
  }
  return <form className="card space-y-5" onSubmit={event => {
    event.preventDefault();
    if (current === 'Office' && !draft.office) return setError('Choose an office.');
    if (current === 'Visit details' && [draft.name, draft.phone, draft.location, draft.purpose].some(value => !value.trim())) return setError('Complete all required fields.');
    if (current === 'Date and time' || current === 'Review') {
      if (!canBook(availability(draft.office, draft.date, draft.time, signedIn ? appointments : []))) return setError('Choose an available date and time before continuing.');
    }
    if (current === 'Date and time' && !requireResident({ slot: { office: draft.office, date: draft.date, time: draft.time } })) return;
    if (current !== 'Review') return go(step + 1);
    if (original && !active(original)) return setError('The original appointment has already started.');
    save(draft);
  }}>
    <div><h1 className="font-serif text-4xl font-bold">{original ? 'Reschedule Appointment' : 'Book Appointment'}</h1>
      <p className="mt-2 text-slate-600">Step {step + 1} of {steps.length} · {current}</p>
      <div className="mt-3 flex gap-2">{steps.map((label, i) => <span key={label} className={`h-1 flex-1 rounded ${i <= step ? 'bg-teal-600' : 'bg-slate-200'}`} />)}</div>
    </div>
    {original && <p>Current appointment: {schedule(original)}</p>}
    {current === 'Office' && <div className="grid gap-3 sm:grid-cols-2">{offices.map(([name, description]) =>
      <button type="button" key={name} aria-pressed={name === draft.office} onClick={() => change({ office: name, time: -1, date: '' })}
        className={`rounded-xl border p-4 text-left hover:border-teal-600 ${draft.office === name ? 'border-teal-600 bg-emerald-50' : 'border-slate-200'}`}>
        <strong>{name}</strong><span className="mt-1 block text-sm text-slate-600">{description}</span>
      </button>)}</div>}
    {current === 'Date and time' && <><p className="font-bold">{draft.office}</p><Calendar draft={draft} appointments={signedIn ? appointments : []} change={(date, time) => change({ date, time })} /></>}
    {current === 'Visit details' && <div className="grid gap-4 sm:grid-cols-2">
      <p className="sm:col-span-2">{draft.office} · {schedule(draft)}</p>
      <label>Full name<input className="input" required value={draft.name} onChange={e => change({ name: e.target.value })} /></label>
      <ResidentContact defaultValue={draft.phone} onChange={phone => change({ phone })} />
      <label>Email<input type="email" className="input" required value={draft.email} onChange={e => change({ email: e.target.value })} /></label>
      <label>Purok or sitio<input className="input" required value={draft.location} onChange={e => change({ location: e.target.value })} /></label>
      <label className="sm:col-span-2">Purpose of visit<input className="input" required maxLength={200} value={draft.purpose} onChange={e => change({ purpose: e.target.value })} /></label>
      <label className="sm:col-span-2">Additional information (optional)<textarea className="input" maxLength={1000} value={draft.notes} onChange={e => change({ notes: e.target.value })} /></label>
      <label className="min-w-0 sm:col-span-2">Supporting document (optional, JPG, PNG or PDF up to 5 MB)
        <input type="file" className="input" accept="image/jpeg,image/png,application/pdf" onChange={event => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (!file) return;
          if (file.size > 5242880 || !['image/jpeg', 'image/png', 'application/pdf'].includes(file.type)) return setError('Choose a JPG, PNG or PDF up to 5 MB.');
          change({ attachment: file });
        }} />
      </label>
      {draft.attachment && <div><Attachment file={draft.attachment} /><button type="button" className="text-red-700" onClick={() => change({ attachment: undefined })}>Remove</button></div>}
    </div>}
    {current === 'Review' && <><AppointmentDetails item={draft} /><p className="rounded-xl bg-emerald-50 p-4">{original ? 'Confirm the new schedule to release your previous slot.' : 'This demo request will appear as pending in My Appointments.'}</p></>}
    {error && <p role="alert" className="text-red-700">{error}</p>}
    <div className="flex flex-wrap justify-between gap-3 border-t border-slate-200 pt-4">
      <button type="button" className="btn-secondary" onClick={() => step ? go(step - 1) : cancel()}>{step ? 'Back' : 'Cancel'}</button>
      <button className="btn-primary">{current === 'Review' ? original ? 'Confirm reschedule' : 'Submit demo request' : current === 'Date and time' && !signedIn ? 'Log in to continue' : 'Continue'}</button>
    </div>
  </form>;
}
