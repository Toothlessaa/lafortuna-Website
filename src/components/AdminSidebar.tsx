import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import type { AdminRole } from './AdminPageShell';

type AdminSidebarProps = {
  role: AdminRole;
  purokId?: number | null;
  onLogout: () => void;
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

export default function AdminSidebar({ role, purokId, onLogout }: AdminSidebarProps) {
  const [purokName, setPurokName] = useState('');

  useEffect(() => {
    if (!purokId || !supabase) return;
    void supabase.from('puroks').select('name').eq('id', purokId).maybeSingle().then(({ data }) => {
      if (data) setPurokName((data as { name: string }).name);
    });
  }, [purokId]);

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-bold transition-colors duration-200 ${isActive ? 'bg-sky-50 text-sky-800' : 'text-slate-700 hover:bg-slate-100 hover:text-sky-800'}`;

  const subLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-1.5 text-xs font-bold transition-colors duration-200 ${isActive ? 'bg-emerald-50 text-emerald-800' : 'text-slate-600 hover:bg-slate-50 hover:text-emerald-700'}`;

  return (
    <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:sticky lg:top-24">
      <p className="font-serif text-2xl font-bold text-slate-950">La Fortuna Admin</p>
      <p className="mt-0.5 text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">
        {role === 'medicines_admin' ? 'Medicine Manager' : role === 'agriculture_admin' ? 'Agriculture Admin' : role === 'purok_leader' ? `Purok Leader — ${purokName}` : role === 'treasurer' ? 'Treasurer' : 'Super Admin'}
      </p>
      <div className="mt-6 grid gap-2">
        {role === 'super_admin' ? (
          <>
            <NavLink to="/admin/achievements" className={linkClass}>Achievement Wall</NavLink>
            <NavLink to="/admin/announcements" className={linkClass}>Announcements</NavLink>
            <NavLink to="/admin/officials" className={linkClass}>Barangay Officials</NavLink>
            <NavLink to="/admin/ordinances" className={linkClass}>Barangay Ordinances</NavLink>
            <NavLink to="/admin/projects" className={linkClass}>Barangay Projects</NavLink>
            <NavLink to="/admin/messages" className={linkClass}>Contact Messages</NavLink>
            <NavLink to="/admin/fees" className={linkClass}>Document Fees</NavLink>
            <NavLink to="/admin/dashboard" className={linkClass}>Document Requests</NavLink>
            <NavLink to="/admin/document-types" className={linkClass}>Document Types</NavLink>
            <NavLink to="/admin/released" className={linkClass}>Released Documents</NavLink>
          </>
        ) : null}
        {role === 'medicines_admin' ? <NavLink to="/admin/medicines" className={linkClass}>Medicine Inventory</NavLink> : null}
        {role === 'agriculture_admin' ? (
          <div className="grid gap-0.5">
            {agriLinks.map((link) => (
              <NavLink key={link.to} to={link.to} className={subLinkClass} end>{link.label}</NavLink>
            ))}
          </div>
        ) : null}
        {role === 'purok_leader' || role === 'super_admin' || role === 'treasurer' ? (
          <NavLink to="/admin/purok/members" className={linkClass}>Purok Members</NavLink>
        ) : null}
        {/* {role === 'purok_leader' ? (
          <>
            <NavLink to="/admin/purok/activities" className={linkClass}>Purok Activities</NavLink>
            <NavLink to="/admin/purok/attendance" className={linkClass}>Mark Attendance</NavLink>
          </>
        ) : null}
        {role === 'treasurer' ? (
          <>
            <NavLink to="/admin/purok/payments" className={linkClass}>Penalty Payments</NavLink>
            <NavLink to="/admin/purok/clearances" className={linkClass}>Purok Clearances</NavLink>
          </>
        ) : null} */}
        <button type="button" onClick={onLogout} className="rounded-lg px-3 py-2 text-left text-sm font-bold text-red-700 hover:bg-red-50">Logout</button>
      </div>
    </aside>
  );
}
