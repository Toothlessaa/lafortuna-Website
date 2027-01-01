import { useEffect, useRef } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { garbageLinks } from '../data/garbage';
import { lostFoundLinks } from '../data/lostFound';
import Icon from './Icon';
import ThemeToggle from './ThemeToggle';

const groups = [
  { title: 'Barangay Marketplace', links: [['marketplace/sell', 'Sell a Product'], ['marketplace/listings', 'My Listings'], ['marketplace/saved', 'Saved Products']] },
  { title: 'Jobs & Skills Board', links: [['jobs/skills', 'Find Skilled Workers'], ['jobs/post', 'Post a Job'], ['jobs/offer', 'Offer My Skills'], ['jobs/applications', 'My Applications'], ['jobs/my-posts', 'My Posts'], ['jobs/saved', 'Saved Jobs']] },
  { title: 'Office Appointment', links: [['appointments', 'My Appointments'], ['appointments/history', 'Appointment History']] },
  { title: 'Document Wallet', links: [['wallet', 'My Documents'], ['wallet/request', 'Request Document'], ['wallet/requests', 'Track Requests'], ['wallet/history', 'Download History']] },
  { title: 'Garbage Collection', links: garbageLinks },
  { title: 'Lost & Found', links: lostFoundLinks.filter(([path]) => path !== 'lost-found') },
];

const menuIcon = 'M4 6h16M4 12h16M4 18h16';
const tabs = [
  ['dashboard', 'Home', 'M3 10l9-7 9 7M5 9v12h5v-7h4v7h5V9'],
  ['wallet', 'Wallet', 'M20 8H6a2 2 0 0 1 0-4h12v4M4 6v12a2 2 0 0 0 2 2h14V8m0 4h-5v4h5'],
  ['appointments', 'Visits', 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM8 3v4m8-4v4M3 10h18M8 15h3'],
  ['profile', 'Profile', 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21a8 7 0 0 1 16 0'],
];

type Props = { name: string; logout: () => void; account?: boolean };

const shortcuts = [
  ['/user/wallet', 'Documents', tabs[1][2]],
  ['/user/appointments', 'Appointments', tabs[2][2]],
  ['/marketplace', 'Marketplace', 'M4 8h16l1 13H3L4 8ZM8 10V6a4 4 0 0 1 8 0v4'],
  ['/jobs', 'Jobs & Skills', 'M3 7h18v13H3zM8 7V4h8v3M3 12h18m-11 0v2h4v-2'],
  ['/user/garbage', 'Garbage', 'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7'],
  ['/lost-found', 'Lost & Found', 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6'],
];

export function ResidentShortcuts() {
  return <nav aria-label="Quick actions" className="mt-4 grid grid-cols-2 gap-2 max-[374px]:grid-cols-1 sm:grid-cols-3 lg:hidden">
    {shortcuts.map(([to, label, icon]) => <Link key={to} to={to} className="flex min-h-14 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-bold active:bg-emerald-50">
      <Icon path={icon} className="h-5 w-5 shrink-0 text-emerald-800" />{label}
    </Link>)}
  </nav>;
}

export function ResidentMenu({ name, logout, mobile, close }: Props & { mobile?: boolean; close?: () => void }) {
  const { pathname } = useLocation();
  const section = pathname.split('/')[2];
  const link = ([path, label]: string[]) => <NavLink key={path} end to={`/user/${path}`} onClick={close}
    className={({ isActive }) => `block rounded-xl px-3 py-3 font-bold hover:bg-emerald-50 ${isActive ? 'bg-emerald-50 text-emerald-800' : ''}`}>{label}</NavLink>;
  return <nav aria-label="Resident" className={mobile ? 'p-4' : 'sticky top-6 hidden max-h-[calc(100dvh-3rem)] self-start overflow-y-auto lg:block print:!hidden'}>
    <div className="mb-3 flex items-center gap-3 border-b border-slate-200 pb-4">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-emerald-50 text-xl font-black text-emerald-800">{name[0]}</span>
      <div className="min-w-0"><strong className="block truncate">{name}</strong><small>User · Resident</small></div>
    </div>
    {link(['dashboard', 'Dashboard'])}
    {groups.map(({ title, links }) => mobile ? <details key={title} open={links[0][0].split('/')[0] === section} className="group">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-3 font-bold group-open:text-emerald-800">
        {title}<Icon path="M9 6l6 6-6 6" className="h-5 w-5 shrink-0 group-open:rotate-90" />
      </summary>
      <div className="ml-3 border-l border-slate-200 pl-2 text-sm">{links.map(link)}</div>
    </details> : <div key={title}>
      <p className="px-3 pb-2 pt-4 text-xs font-black uppercase tracking-wide text-slate-500">{title}</p>{links.map(link)}
    </div>)}
    <div className="mt-3 border-t border-slate-200 pt-2">{link(['profile', 'My Profile'])}{link(['settings', 'Settings'])}</div>
    <Link className="block p-3 font-bold text-red-700" to="/user/login" onClick={() => { close?.(); logout(); }}>Log out</Link>
  </nav>;
}

export default function ResidentNavigation({ name, account, logout }: Props) {
  const drawer = useRef<HTMLDialogElement>(null);
  const { pathname } = useLocation();
  const close = () => { drawer.current?.close(); };
  const show = () => drawer.current?.showModal();
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)');
    const dismiss = () => drawer.current?.close();
    desktop.addEventListener('change', dismiss);
    return () => desktop.removeEventListener('change', dismiss);
  }, []);
  useEffect(() => { drawer.current?.close(); }, [pathname]);
  const tabClass = 'flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-xs font-bold';
  return <>
    <header className="sticky top-0 z-30 bg-[var(--brand-navy)] text-white lg:static print:hidden">
      <div className="container-page flex min-h-16 items-center gap-1 sm:gap-3 lg:min-h-20">
        {!account && <button onClick={show} aria-label="Open resident menu" aria-haspopup="dialog" className="-ml-2 grid h-11 w-11 shrink-0 place-items-center lg:hidden"><Icon path={menuIcon} /></button>}
        <Link to="/" className="mr-auto flex min-w-0 items-center gap-2 sm:gap-3">
          <img className="h-8 w-8 shrink-0 rounded-full max-[374px]:hidden sm:h-11 sm:w-11" src="/assets/logo.jpg" alt="" />
          <span className="min-w-0"><strong className="block font-serif text-base leading-tight sm:text-xl">Barangay La Fortuna</strong><span className="block text-[10px] font-bold uppercase tracking-wider text-emerald-300 sm:text-xs">Resident portal</span></span>
        </Link>
        <ThemeToggle compact />
        {!account && <Link to="/user/profile" aria-label="My profile" className="grid h-11 w-11 shrink-0 place-items-center lg:hidden"><span className="grid h-9 w-9 place-items-center rounded-full bg-emerald-200 font-black text-[#07111f]">{name[0]}</span></Link>}
      </div>
    </header>
    {!account && <>
      <dialog ref={drawer} aria-label="Resident menu" className="resident-drawer m-0 h-dvh max-h-none w-[min(88vw,22rem)] max-w-none bg-[var(--civic-bg)] p-0 text-[var(--text-main)] backdrop:bg-black/50" onClick={e => { if (e.currentTarget === e.target) close(); }}>
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between bg-[var(--brand-navy)] px-5 py-2 text-white"><strong>Resident portal</strong><button onClick={close} aria-label="Close menu" className="grid h-11 w-11 place-items-center"><Icon path="M6 6l12 12M18 6 6 18" /></button></div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]"><ResidentMenu key={pathname} mobile {...{ name, logout, close }} /></div>
        </div>
      </dialog>
      <nav aria-label="Resident shortcuts" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-slate-200 bg-[var(--civic-bg)] px-2 pt-1 pb-[calc(0.25rem+env(safe-area-inset-bottom))] lg:hidden print:hidden">
        {tabs.map(([path, label, icon]) => <NavLink key={path} to={`/user/${path}`} className={({ isActive }) => `${tabClass} ${isActive ? 'bg-emerald-50 text-emerald-800' : 'text-slate-600'}`}>
          <Icon path={icon} className="h-5 w-5" />{label}
        </NavLink>)}
        <button onClick={show} className={tabClass} aria-haspopup="dialog"><Icon path={menuIcon} className="h-5 w-5" />More</button>
      </nav>
    </>}
  </>;
}
