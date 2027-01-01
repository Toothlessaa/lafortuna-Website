import { useEffect, useState } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import ResidentNavigation, { ResidentMenu, ResidentShortcuts } from '../components/ResidentNavigation';
import Marketplace from './Marketplace';
import JobsBoard, { BoardSummary } from './JobsBoard';
import { useResidentDemo } from '../components/ResidentDemo';
import Appointments, { AppointmentSummary } from './Appointments';
import DocumentWallet, { useWallet, WalletSummary } from './DocumentWallet';
import GarbageCollection, { GarbageSummary } from './GarbageCollection';
import { createGarbage } from '../data/garbage';
import LostFound, { LostFoundSummary } from './LostFound';
import type { Resident } from '../data/lostFound';

const moved: Record<string, string> = {
  '/user/marketplace': '/marketplace', '/user/jobs': '/jobs',
  '/user/appointments/book': '/book-appointment', '/user/lost-found': '/lost-found',
};

function AccountForm({ page, profile, update }: {
  page: 'login' | 'register' | 'profile'; profile: Resident; update: (value: Resident) => void;
}) {
  const navigate = useNavigate();
  const { state } = useLocation();
  const { setSignedIn } = useResidentDemo();
  const returnTo = typeof state?.returnTo === 'string' && /^\/(user\/|marketplace\b|jobs\b|book-appointment\b|lost-found\b)/.test(state.returnTo) ? state.returnTo : '';
  const [saved, setSaved] = useState(false);
  const editing = page === 'profile';
  const login = page === 'login';
  return (
    <form className="card grid w-full max-w-md gap-4 sm:p-8" onChange={() => setSaved(false)} onSubmit={event => {
      event.preventDefault();
      const fields = new FormData(event.currentTarget);
      update({ name: String(fields.get('name') || profile.name).trim(), email: String(fields.get('email')), location: String(fields.get('location') || profile.location) });
      if (editing) setSaved(true);
      else {
        setSignedIn(true);
        navigate(returnTo || '/user/dashboard', { replace: true, state: state?.resume });
      }
    }}>
      <h1 className="font-serif text-4xl font-bold">{editing ? 'My Profile' : login ? 'Resident Login' : 'Resident Registration'}</h1>
      {!editing && returnTo && <p className="rounded-xl bg-emerald-50 p-3 font-bold text-emerald-800">Resident login required. Enter the demo to continue where you left off.</p>}
      {!editing && <p className="text-sm text-slate-600">Demo only. Use sample details and a made-up password. No account will be created.</p>}
      {!login && <label>Full name<input className="input mt-1" name="name" required pattern=".*\S.*" maxLength={60} defaultValue={editing ? profile.name : ''} /></label>}
      <label>Email<input className="input mt-1" name="email" required type="email" defaultValue={page === 'register' ? '' : profile.email} /></label>
      {!login && <label>Purok or sitio<input className="input mt-1" name="location" required defaultValue={editing ? profile.location : ''} /></label>}
      {!editing && <label>Demo password<input className="input mt-1" required type="password" autoComplete="new-password" defaultValue={login ? 'demo1234' : ''} /></label>}
      <button className="btn-primary">{editing ? 'Save changes' : login ? 'Enter demo' : 'Register in demo'}</button>
      {saved && <p role="status">Profile updated for this demo.</p>}
      {!editing && <Link className="text-center font-bold text-sky-700" state={state} to={login ? '/user/register' : '/user/login'}>{login ? 'Register as a resident' : 'Back to login'}</Link>}
    </form>
  );
}

export default function ResidentPortal() {
  const { pathname, search } = useLocation();
  const path = pathname.replace(/\/$/, '');
  const { profile, setProfile, signedIn, signOut, items, setItems, saved, setSaved, hideSold, setHideSold,
    board, setBoard, appointments, setAppointments, reports, setReports } = useResidentDemo();
  const wallet = useWallet(appointments);
  const [garbage, setGarbage] = useState(createGarbage);
  const account = pathname.match(/^\/user\/(login|register)\/?$/)?.[1];
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  if (moved[path]) return <Navigate replace to={moved[path] + search} />;
  if (!path.startsWith('/user')) {
    return <div className="container-page py-8 sm:py-12">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
        <span>Demo mode · Sample records only.</span>
        {signedIn && <Link className="font-bold text-sky-700" to="/user/dashboard">Resident dashboard →</Link>}
      </div>
      {path === '/marketplace' && <Marketplace {...{ items, setItems, saved, setSaved, profile, hideSold }} />}
      {path === '/jobs' && <JobsBoard {...{ board, setBoard, profile }} />}
      {path === '/book-appointment' && <Appointments booking {...{ appointments, setAppointments, profile }} />}
      {path.startsWith('/lost-found') && <LostFound key={path} {...{ reports, setReports, profile }} />}
    </div>;
  }
  if (!account && !signedIn) return <Navigate replace to="/user/login" state={{ returnTo: pathname + search }} />;

  function logout() {
    setGarbage(createGarbage());
    wallet.reset();
    signOut();
  }
  return <div className="resident-portal min-h-dvh">
    <ResidentNavigation name={profile.name} account={!!account} logout={logout} />
    {account ? <div className="container-page flex justify-center py-6 sm:py-12"><AccountForm key={account} page={account === 'login' ? 'login' : 'register'} profile={profile} update={setProfile} /></div> :
      <div className="resident-layout container-page grid grid-cols-1 gap-6 py-5 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-10 lg:py-10">
        <ResidentMenu name={profile.name} logout={logout} />
        <section className="min-w-0 print:col-span-full">
          <p className="mb-4 text-sm text-slate-600 print:hidden">Demo mode · Changes reset when you reload or leave the portal.</p>
          <Routes>
            <Route path="dashboard" element={<div className="flex flex-col">
              <h1 className="break-words font-serif text-4xl font-bold">Welcome, {profile.name.split(' ')[0]}!</h1>
              <ResidentShortcuts />
              <div className="lg:order-1"><AppointmentSummary appointments={appointments} /></div>
              <WalletSummary wallet={wallet} />
              <div className="relative my-6 overflow-hidden rounded-2xl bg-[var(--brand-navy)] p-5 text-white sm:p-10">
                <img src="/assets/mt ktianglad.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-35" />
                <div className="relative"><h2 className="text-2xl font-black">Barangay Marketplace</h2><p className="mb-6 mt-2">Buy and sell with neighbors in La Fortuna.</p>
                  <Link className="inline-block rounded-xl bg-emerald-300 px-5 py-3 font-black text-[#07111f]" to="/marketplace">Browse products →</Link>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:gap-4">
                <Link className="card" to="/user/marketplace/listings">My Listings<strong className="block text-3xl">{items.filter(item => item.mine).length}</strong></Link>
                <Link className="card" to="/user/marketplace/saved">Saved Products<strong className="block text-3xl">{saved.length}</strong></Link>
              </div>
              <BoardSummary board={board} />
              <div className="lg:order-2"><GarbageSummary garbage={garbage} profile={profile} /></div>
              <div className="lg:order-3"><LostFoundSummary reports={reports} /></div>
            </div>} />
            <Route path="profile" element={<AccountForm page="profile" profile={profile} update={setProfile} />} />
            <Route path="settings" element={<div className="card"><h1 className="mb-5 font-serif text-4xl font-bold">Settings</h1>
              <label className="flex items-center gap-3"><input type="checkbox" checked={hideSold} onChange={event => setHideSold(event.target.checked)} /> Hide sold items when browsing</label>
            </div>} />
            <Route path="marketplace/*" element={<Marketplace key={pathname} {...{ items, setItems, saved, setSaved, profile, hideSold }} />} />
            <Route path="jobs/*" element={<JobsBoard key={pathname} {...{ board, setBoard, profile }} />} />
            <Route path="appointments/*" element={<Appointments key={pathname} {...{ appointments, setAppointments, profile }} />} />
            <Route path="wallet/*" element={<DocumentWallet key={pathname} wallet={wallet} profile={profile} />} />
            <Route path="garbage/*" element={<GarbageCollection key={pathname} {...{ garbage, setGarbage, profile }} />} />
            <Route path="lost-found/*" element={<LostFound key={pathname} {...{ reports, setReports, profile }} />} />
            <Route path="*" element={<Navigate to="/user/login" replace />} />
          </Routes>
        </section>
      </div>}
  </div>;
}
