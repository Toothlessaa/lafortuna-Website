import { useEffect, useRef, useState } from 'react';
import ResidentContact from '../components/ResidentContact';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useResidentDemo } from '../components/ResidentDemo';
import { categories, dateKey, decisions, isOpen, jobTypes, type Application, type Board, type BoardPost, type Job } from '../data/jobs';
import BoardPostForm, { type Resident } from './BoardPostForm';

const root = '/user/jobs';
const titles: Record<string, string> = {
  '': 'Browse Jobs', skills: 'Find Skilled Workers', applications: 'My Applications', 'my-posts': 'My Posts', saved: 'Saved Jobs',
};
const peso = (value: number) => `₱${value.toLocaleString('en-PH')}`;
const formatDate = (value: string) => new Date(`${value}T00:00:00`).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });

export function BoardSummary({ board }: { board: Board }) {
  const shortcuts = [
    { path: '', label: 'Available Jobs', count: board.posts.filter(p => p.kind === 'job' && isOpen(p)).length },
    { path: '/skills', label: 'Skilled Workers', count: board.posts.filter(p => p.kind === 'worker').length },
    { path: '/applications', label: 'My Applications', count: Object.keys(board.applications).length },
    { path: '/saved', label: 'Saved Jobs', count: board.saved.length },
  ];
  return <section className="mt-8">
    <h2 className="mb-4 font-serif text-3xl font-bold">Jobs &amp; Skills Board</h2>
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{shortcuts.map(({ path, label, count }) =>
      <Link className="card hover:bg-emerald-50" to={path ? root + path : '/jobs'} key={label}>{label}<strong className="block text-3xl text-emerald-800">{count}</strong></Link>)}</div>
  </section>;
}

function Applicants({ job, update }: { job: Job; update: (post: Job) => void }) {
  const accepted = job.applicants.filter(a => a.status === 'Accepted').length;
  return <section className="space-y-3 border-t border-slate-200 pt-4">
    <h3 className="font-black">Applicants · {accepted} of {job.workers} hired</h3>
    {!job.applicants.length && <p>No applications yet.</p>}
    {job.applicants.map((person, index) => <div key={index} className="rounded-xl bg-slate-50 p-4">
      <strong>{person.name}</strong><p className="text-sm text-slate-600">{person.contact}</p>
      <p className="my-2">{person.message}</p>
      <label>Application status<select className="input" value={person.status} onChange={event => {
        const status = event.target.value as Application['status'];
        const applicants = job.applicants.map((a, i) => i === index ? { ...a, status } : a);
        const full = applicants.filter(a => a.status === 'Accepted').length >= job.workers;
        update({ ...job, applicants, filled: full || (job.filled && accepted < job.workers) });
      }}>
        {decisions.map(status => <option key={status} disabled={status === 'Accepted' && accepted >= job.workers && person.status !== 'Accepted'}>{status}</option>)}
      </select></label>
    </div>)}
  </section>;
}

type Action = 'details' | 'apply' | 'contact' | 'delete' | 'withdraw' | 'applicants';
type DialogProps = {
  post: BoardPost; action: Action; profile: Resident; application?: Application;
  close: () => void; update: (post: BoardPost) => void; confirm: () => void;
  apply: (application: Application) => void;
};

function BoardDialog({ post, action, profile, application, close, update, confirm, apply }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const [sent, setSent] = useState(false);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const deleting = action === 'delete';
  const applying = action === 'apply';
  return <dialog ref={ref} onCancel={close} aria-labelledby="board-dialog-title" className="m-auto max-h-[90dvh] w-[92%] max-w-lg space-y-4 break-words rounded-2xl bg-[var(--civic-bg)] p-5 text-[var(--text-main)] backdrop:bg-black/60 sm:p-7">
    <div className="flex items-start justify-between gap-4">
      <h2 id="board-dialog-title" className="min-w-0 text-xl font-black">{post.title}</h2>
      <button className="p-1 font-bold text-sky-700" onClick={close}>Close</button>
    </div>
    {deleting || action === 'withdraw' ? <>
      <p>{deleting ? 'Delete this post and its associated information?' : 'Withdraw your application for this job?'}</p>
      <div className="flex gap-3"><button className="btn-secondary" onClick={close}>Cancel</button>
        <button className="rounded-xl bg-red-700 px-4 font-bold text-white" onClick={confirm}>{deleting ? 'Delete post' : 'Withdraw'}</button></div>
    </> : action === 'applicants' && post.kind === 'job' ? <Applicants job={post} update={update} /> : <>
      <p>{post.mine ? profile.name : post.name} · {post.location}</p>
      <p className="whitespace-pre-wrap">{post.description}</p>
      <p><strong>Skills:</strong> {post.skills}</p>
      {post.kind === 'job' ? <p>{post.workers} {post.workers === 1 ? 'worker' : 'workers'} needed · Deadline: {formatDate(post.deadline)}</p> :
        <div className="grid grid-cols-2 gap-2">{post.photos.map((src, i) => <img className="w-full rounded-lg" key={i} src={src} alt={`Work sample ${i + 1}`} />)}</div>}
      {post.contact && <p><strong>Contact:</strong> {post.contact}</p>}
      {application && <div className="rounded-xl bg-emerald-50 p-4"><strong>Your application · {application.status}</strong><p>{application.message}</p><p>{application.contact}</p></div>}
      {sent ? <p role="status">Message preview complete. No message was sent.</p> : (applying || action === 'contact') &&
        <form className="grid gap-3 border-t border-slate-200 pt-4" onSubmit={event => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          if (applying) apply({ name: profile.name, contact: String(data.get('contact')), message: String(data.get('message')), status: 'Pending' });
          else setSent(true);
        }}>
          <ResidentContact allowEmail label="Your phone or email" defaultValue={profile.email} />
          <label>{applying ? 'Relevant experience and availability' : 'Message'}<textarea className="input" name="message" required maxLength={1000} rows={4} onChange={e => e.target.setCustomValidity(e.target.value.trim() ? '' : 'Write a message.')} /></label>
          <button className="btn-primary">{applying ? 'Submit demo application' : 'Send demo message'}</button>
        </form>}
    </>}
  </dialog>;
}

type Props = { board: Board; setBoard: (board: Board) => void; profile: Resident };

export default function JobsBoard({ board: source, setBoard, profile }: Props) {
  const { signedIn, requireResident } = useResidentDemo();
  const { state } = useLocation();
  const board: Board = signedIn ? source : {
    posts: source.posts.map(post => ({ ...post, mine: false, name: post.mine ? profile.name : post.name, contact: '' })),
    saved: [], applications: {},
  };
  const page = (useParams()['*'] ?? '').replace(/\/$/, '');
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [filter, setFilter] = useState('');
  const [editing, setEditing] = useState<BoardPost>();
  const [dialog, setDialog] = useState<{ id: number; action: Action } | undefined>(() => {
    const job = board.posts.find(post => post.id === state?.apply);
    return signedIn && job?.kind === 'job' && !job.mine && isOpen(job) && !board.applications[job.id] ? { id: job.id, action: 'apply' } : undefined;
  });
  const selected = board.posts.find(p => p.id === dialog?.id);
  const managing = page === 'my-posts';
  const skills = page === 'skills';

  function update(post: BoardPost) {
    setBoard({ ...board, posts: board.posts.map(p => p.id === post.id ? post : p) });
  }

  if (editing || page === 'post' || page === 'offer') return <BoardPostForm profile={profile} post={editing} offering={editing ? editing.kind === 'worker' : page === 'offer'}
    cancel={() => editing ? setEditing(undefined) : navigate(page === 'offer' ? `${root}/skills` : '/jobs')} save={post => {
      if (editing) update(post);
      else setBoard({ ...board, posts: [post, ...board.posts] });
      setEditing(undefined);
      navigate(`${root}/my-posts`);
    }} />;
  if (!Object.hasOwn(titles, page)) return <Navigate to="/jobs" replace />;

  const visible = board.posts.filter(post => {
    if (managing) return post.mine;
    if (page === 'applications') return !!board.applications[post.id];
    if (page === 'saved') return board.saved.includes(post.id);
    if (skills) {
      if (post.kind !== 'worker' || (filter && post.available !== (filter === 'Available'))) return false;
    } else if (post.kind !== 'job' || !isOpen(post) || (filter && post.employment !== filter)) return false;
    const name = post.mine ? profile.name : post.name;
    return (!category || category === post.category) && [post.title, name, post.skills, post.location, post.category].join(' ').toLowerCase().includes(query.toLowerCase().trim());
  });

  return <>
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <h1 className="font-serif text-4xl font-bold">{titles[page]}</h1>
      <div className="flex flex-wrap gap-2">
        {(!skills || managing) && <Link className="btn-primary" to={`${root}/post`}>Post a Job</Link>}
        {(skills || managing) && <Link className="btn-primary" to={`${root}/offer`}>Offer My Skills</Link>}
      </div>
    </div>
    {(!page || skills) && <div className="mb-5 grid grid-cols-2 gap-2 md:grid-cols-[1fr_200px_160px]">
      <input type="search" className="input col-span-2 md:col-span-1" placeholder="Search by title, name, skill or location" aria-label="Search board" value={query} onChange={e => setQuery(e.target.value)} />
      <select className="input" aria-label="Category" value={category} onChange={e => setCategory(e.target.value)}>
        <option value="">All categories</option>{categories.map(c => <option key={c}>{c}</option>)}
      </select>
      <select className="input" aria-label={skills ? 'Availability' : 'Employment type'} value={filter} onChange={e => setFilter(e.target.value)}>
        <option value="">{skills ? 'All workers' : 'All job types'}</option>{(skills ? ['Available', 'Busy'] : jobTypes).map(t => <option key={t}>{t}</option>)}
      </select>
    </div>}
    {!visible.length && <div className="card space-y-3 text-center">
      {query || filter || category ? <><p>No matches. Try a different search or category.</p><button className="btn-secondary" onClick={() => { setQuery(''); setFilter(''); setCategory(''); }}>Clear filters</button></> : <>
        <p>{managing ? 'Post a job or offer your skills to get started.' : page === 'applications' ? 'Jobs you apply for will appear here.' : page === 'saved' ? 'Save a job to find it here later.' : 'No posts available.'}</p>
        {page && !managing && <Link className="btn-secondary" to="/jobs">Browse jobs</Link>}
      </>}
    </div>}
    <div className="grid gap-4 md:grid-cols-2">{visible.map(post => {
      const name = post.mine ? profile.name : post.name;
      const saved = board.saved.includes(post.id);
      const application = board.applications[post.id];
      const show = (action: Action) => setDialog({ id: post.id, action });
      const job = post.kind === 'job' ? post : undefined;
      const full = job && job.applicants.filter(a => a.status === 'Accepted').length >= job.workers;
      return <article key={post.id} className="card flex min-w-0 flex-col gap-3 break-words">
        <div className="flex items-center gap-3">
          {post.kind === 'worker' && <div className="relative grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-full bg-emerald-50 text-xl font-black text-emerald-800">
            {name[0]}{post.portrait && <img className="absolute inset-0 h-full w-full object-cover" alt="" src={post.portrait} onError={e => { e.currentTarget.hidden = true; }} />}
          </div>}
          <div className="min-w-0"><h2 className="text-xl font-black">{job ? post.title : name}</h2>
            <p className="text-slate-600">{job ? name : post.title}{post.mine && ' · Your post'}</p></div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <strong className="text-lg text-emerald-800">{peso(post.rate)}{job && job.maximum > job.rate && ` – ${peso(job.maximum)}`}/{post.unit}</strong>
          <span className="rounded-lg bg-emerald-50 px-2 py-1 text-sm font-bold text-emerald-800">{post.kind === 'worker' ? post.available ? 'Available' : 'Busy' : post.filled ? 'Filled' : post.deadline < dateKey() ? 'Closed' : post.employment}</span>
        </div>
        <p>{post.skills}</p>
        <p className="text-sm text-slate-600">{post.location} · {post.kind === 'worker' ? `${post.years} years of experience` : `Posted ${formatDate(post.posted)}`}</p>
        {application && <p className="font-bold text-sky-700">Application: {application.status}</p>}
        <div className="mt-auto flex flex-wrap items-center gap-3 border-t border-slate-200 pt-3 text-sm font-bold">
          {managing ? <>
            {post.kind === 'job' ? <>
              <button className="btn-secondary" onClick={() => show('applicants')}>Applicants ({post.applicants.length})</button>
              <button disabled={full} className="text-sky-700 disabled:opacity-60" onClick={() => update({ ...post, filled: !post.filled })}>{full ? 'All positions filled' : post.filled ? 'Reopen job' : 'Mark filled'}</button>
            </> : <button className="btn-secondary" onClick={() => update({ ...post, available: !post.available })}>{post.available ? 'Mark busy' : 'Mark available'}</button>}
            <button className="py-2 text-sky-700" onClick={() => { setEditing(post); window.scrollTo(0, 0); }}>Edit</button>
            <button className="py-2 text-red-700" onClick={() => show('delete')}>Delete</button>
          </> : <>
            <button className="py-2 text-sky-700" onClick={() => show('details')}>{job ? 'View details' : 'View profile'}</button>
            {post.mine ? <Link className="btn-secondary ml-auto" to={`${root}/my-posts`}>Manage</Link> : job ? <>
              {page !== 'applications' && <button aria-pressed={saved} className="py-2 text-sky-700" onClick={() => requireResident() && setBoard({ ...board, saved: saved ? board.saved.filter(id => id !== job.id) : [...board.saved, job.id] })}>{saved ? 'Saved' : 'Save'}</button>}
              {application ? page === 'applications' ? <button className="ml-auto py-2 text-red-700" onClick={() => show('withdraw')}>Withdraw</button> : <Link className="ml-auto text-sky-700" to={`${root}/applications`}>My Applications</Link> :
                isOpen(job) && <button className="btn-primary ml-auto" onClick={() => requireResident({ apply: job.id }) && show('apply')}>Apply</button>}
            </> : <button className="btn-primary ml-auto" onClick={() => show('contact')}>Contact</button>}
          </>}
        </div>
      </article>;
    })}</div>
    {dialog && selected && <BoardDialog post={selected} action={dialog.action} profile={profile} application={board.applications[selected.id]}
      close={() => setDialog(undefined)} update={update} apply={application => {
        setBoard({ ...board, applications: { ...board.applications, [selected.id]: application } });
        navigate(`${root}/applications`);
      }} confirm={() => {
        if (dialog.action === 'delete' && selected.mine) {
          setBoard({ ...board, posts: board.posts.filter(p => p.id !== selected.id) });
        } else if (dialog.action === 'withdraw') {
          const applications = { ...board.applications };
          delete applications[selected.id];
          setBoard({ ...board, applications });
        }
        setDialog(undefined);
      }} />}
  </>;
}
