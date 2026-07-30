import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import type { AdminRole } from './AdminPageShell';

type AdminSidebarProps = {
  role: AdminRole;
  purokId?: number | null;
  onLogout: () => void;
  isOpen?: boolean;
  onClose?: () => void;
};

const agriLinks = [
  { to: '/admin/agriculture/guides', label: 'Guides' },
  { to: '/admin/agriculture/dashboard', label: 'Dashboard' },
  { to: '/admin/agriculture/farmers', label: 'Farmers' },
  { to: '/admin/agriculture/farms', label: 'Farms' },
  { to: '/admin/agriculture/planting', label: 'Crop Monitoring' },
  { to: '/admin/agriculture/pest-reports', label: 'Pest Reports' },
  { to: '/admin/agriculture/products', label: 'Products' },
  { to: '/admin/agriculture/crop-info', label: 'Crop Info' },
  { to: '/admin/agriculture/diseases', label: 'Disease DB' },
  { to: '/admin/agriculture/calendar', label: 'Calendar' },
  { to: '/admin/agriculture/programs', label: 'Programs' },
  { to: '/admin/agriculture/alerts', label: 'Alerts' },
  { to: '/admin/agriculture/stories', label: 'Stories' },
  { to: '/admin/agriculture/downloads', label: 'Downloads' },
];

const I = {
  Dashboard: <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M3 9h8V3H3v6Zm10 0h8V3h-8v6ZM3 21h8v-6H3v6Zm10 0h8v-6h-8v6Z" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  Population: <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M12 4.354a4 4 0 1 0 0 5.292M15 21H3v-1a6 6 0 0 1 12 0v1Zm0 0h6v-1a6 6 0 0 0-9-5.197m3-10.449a4 4 0 1 0 0 5.292" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  Announcements: <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7Z" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  Officials: <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm12 10v6m-3-3h6" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  Ordinances: <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M9 12h6m-6 4h6M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  Projects: <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M3 7v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-6l-2-2H5a2 2 0 0 0-2 2Z" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  Achievements: <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M6 9V3h12v6m-8 0h4M4 21h16M8 21V9m8 12V9" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  'Doc Requests': <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2M9 5h6" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  'Doc Types': <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Z" strokeLinecap="round" strokeLinejoin="round"/><path d="M14 2v6h6m-4 5H8m8 4H8m2-8H8" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  Fees: <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  'Released Docs': <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="m9 12 2 2 4-4m6 2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  Messages: <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10Z" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  Revenue: <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  'Barangay Info': <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4m0-4h.01" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  'Purok Members': <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M12 4.354a4 4 0 1 0 0 5.292M15 21H3v-1a6 6 0 0 1 12 0v1Zm0 0h6v-1a6 6 0 0 0-9-5.197m3-10.449a4 4 0 1 0 0 5.292" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  Medicines: <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M19 14V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-2M12 4v10m-3-3h6" strokeLinecap="round" strokeLinejoin="round"/></svg>,
  Certificates: <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" strokeLinecap="round" strokeLinejoin="round"/></svg>,
};

function SectionLabel({ label }: { label: string }) {
  return <p className="mt-4 mb-0.5 px-3 text-[10px] font-black uppercase tracking-[0.16em] text-slate-600">{label}</p>;
}

function NavLinkItem({ to, icon, label, end }: { to: string; icon: React.ReactNode; label: string; end?: boolean }) {
  return (
    <NavLink to={to} end={end} className={({ isActive }) =>
      `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-bold transition-colors duration-200 ${
        isActive ? 'bg-emerald-600/20 text-emerald-300' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
      }`
    }>
      {icon}{label}
    </NavLink>
  );
}

function SubNavLink({ to, label }: { to: string; label: string }) {
  return (
    <NavLink to={to} end className={({ isActive }) =>
      `rounded-lg px-3 py-1.5 text-xs font-bold transition-colors duration-200 ${
        isActive ? 'bg-emerald-600/20 text-emerald-300' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
      }`
    }>
      {label}
    </NavLink>
  );
}

export default function AdminSidebar({ role, purokId, onLogout, isOpen, onClose }: AdminSidebarProps) {
  const [purokName, setPurokName] = useState('');

  useEffect(() => {
    if (!purokId || !supabase) return;
    void supabase.from('puroks').select('name').eq('id', purokId).maybeSingle().then(({ data }) => {
      if (data) setPurokName((data as { name: string }).name);
    });
  }, [purokId]);

  const roleLabel = role === 'medicines_admin' ? 'Medicine Manager'
    : role === 'agriculture_admin' ? 'Agriculture Admin'
    : role === 'purok_leader' ? `Purok — ${purokName}`
    : role === 'treasurer' ? 'Treasurer'
    : 'Super Admin';

  function handleClose() { onClose?.(); }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2.5 px-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-xs font-black text-white">LF</div>
        <div>
          <p className="text-sm font-bold text-white">La Fortuna</p>
          <p className="text-[10px] font-black uppercase tracking-[0.16em] text-slate-500">{roleLabel}</p>
        </div>
      </div>

      <div className="admin-sidebar-nav mt-5 flex-1 overflow-y-auto">
        <div className="grid gap-0.5">
          <div onClick={handleClose}><NavLinkItem to="/admin" icon={I.Dashboard} label="Dashboard" end /></div>
          <div onClick={handleClose}><NavLinkItem to="/admin/population" icon={I.Population} label="Population" /></div>

          {role === 'super_admin' ? (
            <>
              <SectionLabel label="Content" />
              <div onClick={handleClose}><NavLinkItem to="/admin/announcements" icon={I.Announcements} label="Announcements" /></div>
              <div onClick={handleClose}><NavLinkItem to="/admin/officials" icon={I.Officials} label="Officials" /></div>
              <div onClick={handleClose}><NavLinkItem to="/admin/ordinances" icon={I.Ordinances} label="Ordinances" /></div>
              <div onClick={handleClose}><NavLinkItem to="/admin/projects" icon={I.Projects} label="Projects" /></div>
              <div onClick={handleClose}><NavLinkItem to="/admin/achievements" icon={I.Achievements} label="Achievements" /></div>

              <SectionLabel label="Requests" />
              <div onClick={handleClose}><NavLinkItem to="/admin/dashboard" icon={I['Doc Requests']} label="Document Requests" /></div>
              <div onClick={handleClose}><NavLinkItem to="/admin/document-types" icon={I['Doc Types']} label="Document Types" /></div>
              <div onClick={handleClose}><NavLinkItem to="/admin/fees" icon={I.Fees} label="Fees" /></div>
              <div onClick={handleClose}><NavLinkItem to="/admin/revenue" icon={I.Revenue} label="Revenue" /></div>
              <div onClick={handleClose}><NavLinkItem to="/admin/released" icon={I['Released Docs']} label="Released Docs" /></div>
              <div onClick={handleClose}><NavLinkItem to="/admin/messages" icon={I.Messages} label="Messages" /></div>

              <SectionLabel label="Certificates" />
              <div onClick={handleClose}><NavLinkItem to="/admin/certificates/create" icon={I.Certificates} label="Create Certificate" /></div>
              <div onClick={handleClose}><NavLinkItem to="/admin/certificates/templates" icon={I.Certificates} label="Certificate Templates" /></div>
              <div onClick={handleClose}><NavLinkItem to="/admin/certificates/generated" icon={I.Certificates} label="Generated Certificates" /></div>
              <div onClick={handleClose}><NavLinkItem to="/admin/certificates/signatories" icon={I.Certificates} label="Signatories" /></div>
              <div onClick={handleClose}><NavLinkItem to="/admin/certificates/settings" icon={I.Certificates} label="Certificate Settings" /></div>

              <SectionLabel label="Admin" />
              <div onClick={handleClose}><NavLinkItem to="/admin/barangay-stats" icon={I['Barangay Info']} label="Barangay Info" /></div>
              <div onClick={handleClose}><NavLinkItem to="/admin/purok/members" icon={I['Purok Members']} label="Purok Members" /></div>

              <SectionLabel label="Agriculture" />
              {agriLinks.map((link) => (
                <div key={link.to} onClick={handleClose}><SubNavLink to={link.to} label={link.label} /></div>
              ))}
            </>
          ) : null}

          {role === 'medicines_admin' ? (
            <>
              <SectionLabel label="Inventory" />
              <div onClick={handleClose}><NavLinkItem to="/admin/medicines" icon={I.Medicines} label="Medicines" /></div>
            </>
          ) : null}

          {role === 'agriculture_admin' ? (
            <>
              <SectionLabel label="Agriculture" />
              {agriLinks.map((link) => (
                <div key={link.to} onClick={handleClose}><SubNavLink to={link.to} label={link.label} /></div>
              ))}
            </>
          ) : null}

          {role === 'purok_leader' ? (
            <>
              <SectionLabel label="Management" />
              <div onClick={handleClose}><NavLinkItem to="/admin/purok/members" icon={I['Purok Members']} label="Purok Members" /></div>
            </>
          ) : null}

          {role === 'treasurer' ? (
            <>
              <SectionLabel label="Financial" />
              <div onClick={handleClose}><NavLinkItem to="/admin/dashboard" icon={I['Doc Requests']} label="Requests" /></div>
              <div onClick={handleClose}><NavLinkItem to="/admin/revenue" icon={I.Revenue} label="Revenue" /></div>
              <div onClick={handleClose}><NavLinkItem to="/admin/purok/members" icon={I['Purok Members']} label="Purok Members" /></div>
            </>
          ) : null}
        </div>
      </div>

      <div className="mt-4 flex-shrink-0 border-t border-slate-700 pt-3">
        <button type="button" onClick={onLogout} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-bold text-red-400 transition-colors duration-200 hover:bg-slate-800">
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14 5-5-5-5m5 5H9" strokeLinecap="round" strokeLinejoin="round"/></svg>
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile drawer */}
      <div className={`fixed inset-0 z-50 lg:hidden ${isOpen ? '' : 'pointer-events-none'}`}>
        <div
          className={`fixed inset-0 bg-slate-900/60 transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0'}`}
          onClick={handleClose}
        />
        <aside
          className={`fixed left-0 top-0 flex h-full w-[260px] flex-col border-r border-slate-700 bg-slate-900 px-3 py-4 shadow-xl transition-transform duration-300 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}
        >
          {sidebarContent}
        </aside>
      </div>

      {/* Desktop sidebar */}
      <aside className="hidden fixed top-0 left-0 z-30 h-screen w-[260px] flex-col border-r border-slate-700 bg-slate-900 px-3 py-4 lg:flex">
        {sidebarContent}
      </aside>
    </>
  );
}
