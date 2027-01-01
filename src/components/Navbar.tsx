import { NavLink, Link, useLocation } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import ThemeToggle from './ThemeToggle';
import { useResidentDemo } from './ResidentDemo';
import { siteSettings } from '../data';

const navGroups = [
  {
    label: 'Barangay',
    links: [
      { to: '/about', label: 'About' },
      { to: '/officials', label: 'Officials' },
    ],
  },
  {
    label: 'Services',
    links: [
      { to: '/services', label: 'All Services' },
      { to: '/book-appointment', label: 'Book Appointment' },
      { to: '/request-document', label: 'Request Document' },
      { to: '/track-request', label: 'Track Request' },
      { to: '/medicines', label: 'Medicine Availability' },
      { to: '/ordinances', label: 'Ordinances' },
      { to: '/assistant', label: 'Ordinance Assistant' },
    ],
  },
  {
    label: 'Community',
    links: [
      { to: '/announcements', label: 'Announcements' },
      { to: '/marketplace', label: 'Browse Products' },
      { to: '/jobs', label: 'Browse Jobs' },
      { to: '/lost-found', label: 'Browse Items (Lost & Found)' },
      { to: '/achievements', label: 'Achievement Wall' },
      { to: '/tourism', label: 'Tourism' },
      { to: '/projects', label: 'Projects' },
    ],
  },
];

export default function Navbar() {
  const { signedIn } = useResidentDemo();
  const [open, setOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const location = useLocation();

  useEffect(() => {
    function closeDropdowns(event: PointerEvent) {
      if (!headerRef.current?.contains(event.target as Node)) {
        setOpenGroup(null);
      }
    }

    document.addEventListener('pointerdown', closeDropdowns);
    return () => document.removeEventListener('pointerdown', closeDropdowns);
  }, []);

  function closeMenus() {
    setOpen(false);
    setOpenGroup(null);
  }

  return (
    <header ref={headerRef} className="sticky top-0 z-50 border-b border-white/10 bg-[var(--brand-navy)] text-white shadow-xl shadow-slate-950/20">
      <a className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-sky-800" href="#main-content">
        Skip to content
      </a>
      <div className="border-b border-white/10 bg-white/[0.03]">
        <div className="container-page flex min-h-9 items-center justify-between gap-3 text-[11px] font-bold uppercase tracking-[0.14em] text-slate-300">
          <div className="flex items-center gap-4">
            <a href="#main-content" className="transition-colors duration-200 hover:text-white">Accessibility</a>
            <span className="h-3 w-px bg-white/20" />
            <button type="button" className="text-left uppercase tracking-[0.14em] transition-colors duration-200 hover:text-white">English</button>
          </div>
          <div className="flex items-center gap-4">
            <Link to={signedIn ? '/user/dashboard' : '/user/login'} onClick={closeMenus} className="transition-colors duration-200 hover:text-white">{signedIn ? 'Dashboard' : 'Resident Login'}</Link>
            <Link to="/admin/login" className="transition-colors duration-200 hover:text-white">Admin Login</Link>
          </div>
        </div>
      </div>

      <nav className="container-page flex min-h-16 items-center justify-between gap-4 sm:min-h-20" aria-label="Main navigation">
        <Link to="/" className="flex min-w-0 items-center gap-3 rounded-2xl py-2 pr-2 transition-colors duration-200 hover:bg-white/5" onClick={closeMenus}>
          <img src="/assets/logo.jpg" alt="Barangay La Fortuna logo" className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-white/20 sm:h-12 sm:w-12" />
          <span>
            <span className="block font-serif text-lg font-bold leading-5 text-white sm:text-xl">{siteSettings.site_name}</span>
            <span className="text-[11px] font-bold uppercase tracking-wide text-emerald-300 sm:text-xs">Official Website</span>
          </span>
        </Link>

        <button className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-sm font-black text-white shadow-sm transition-colors duration-200 hover:bg-white/15 lg:hidden" type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-controls="site-menu">
          <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            {open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
          <span>Menu</span>
        </button>

        <div id="site-menu" className={`${open ? 'block' : 'hidden'} absolute left-0 right-0 top-full max-h-[calc(100dvh-8rem)] overflow-y-auto border-b border-white/10 bg-[var(--brand-navy)] px-4 py-4 shadow-xl shadow-slate-950/30 lg:static lg:block lg:max-h-none lg:overflow-visible lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none`}>
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:gap-1">
            <DesktopNavLink to="/" label="Home" onClick={closeMenus} />

            {navGroups.map((group) => (
              <NavDropdown
                key={group.label}
                label={group.label}
                links={group.links}
                currentPath={location.pathname}
                open={openGroup === group.label}
                onToggle={() => setOpenGroup((value) => (value === group.label ? null : group.label))}
                onNavigate={closeMenus}
              />
            ))}

            <DesktopNavLink to="/agriculture" label="Agriculture" onClick={closeMenus} />
            <DesktopNavLink to="/emergency" label="Emergency" onClick={closeMenus} />
            <DesktopNavLink to="/contact" label="Contact" onClick={closeMenus} />

            <div className="mt-2 border-t border-white/10 pt-3 lg:ml-2 lg:mt-0 lg:border-0 lg:pt-0">
              <NavLink to="/request-document" onClick={closeMenus} className={({ isActive }) => `inline-flex min-h-11 w-full items-center justify-center rounded-xl px-4 py-3 text-sm font-black shadow-lg shadow-black/10 transition-colors duration-200 lg:w-auto lg:py-2.5 ${isActive ? 'bg-[var(--civic-gold)] text-[var(--brand-navy)]' : 'bg-[#ffffff] text-[var(--brand-navy)] hover:bg-[var(--civic-gold)]'}`}>
                Request Document
              </NavLink>
            </div>

            <div className="hidden lg:ml-1 lg:block">
              <ThemeToggle />
            </div>

            <div className="border-t border-white/10 pt-3 lg:hidden">
              <ThemeToggle fullWidth />
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
}

function DesktopNavLink({ to, label, onClick }: { to: string; label: string; onClick: () => void }) {
  return (
    <NavLink to={to} onClick={onClick} className={({ isActive }) => `rounded-xl px-3 py-3 text-base font-bold transition-colors duration-200 lg:py-2 lg:text-sm ${isActive ? 'bg-white/12 text-white ring-1 ring-white/15' : 'text-slate-200 hover:bg-white/10 hover:text-white'}`}>
      {label}
    </NavLink>
  );
}

function NavDropdown({ label, links, currentPath, open, onToggle, onNavigate }: { label: string; links: { to: string; label: string }[]; currentPath: string; open: boolean; onToggle: () => void; onNavigate: () => void }) {
  const isActive = links.some((link) => currentPath === link.to);

  return (
    <div className="relative rounded-xl lg:rounded-none">
      <button
        type="button"
        onClick={onToggle}
        className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-xl px-3 py-3 text-base font-bold transition-colors duration-200 lg:py-2 lg:text-sm ${isActive || open ? 'bg-white/12 text-white ring-1 ring-white/15' : 'text-slate-200 hover:bg-white/10 hover:text-white'}`}
        aria-expanded={open}
        aria-controls={`nav-menu-${label.toLowerCase()}`}
      >
        <span>{label}</span>
        <svg aria-hidden="true" className={`h-4 w-4 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </button>

      {open ? (
        <div id={`nav-menu-${label.toLowerCase()}`} className="mt-1 grid gap-1 rounded-2xl border border-white/10 bg-white/5 p-2 lg:absolute lg:left-0 lg:top-full lg:z-[70] lg:mt-3 lg:min-w-56 lg:border-slate-100 lg:bg-white lg:shadow-2xl lg:shadow-slate-900/12">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} onClick={onNavigate} className={({ isActive }) => `rounded-xl px-3 py-3 text-sm font-bold transition-colors duration-200 ${isActive ? 'bg-[var(--civic-blue)] text-white' : 'text-slate-100 hover:bg-white/10 hover:text-white lg:text-slate-700 lg:hover:bg-sky-50 lg:hover:text-sky-800'}`}>
              {link.label}
            </NavLink>
          ))}
        </div>
      ) : null}
    </div>
  );
}
