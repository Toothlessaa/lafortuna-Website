import { ReactNode, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { signOutStaff } from '../lib/supabaseClient';
import { useStaff } from './StaffAccess';
import AdminSidebar from './AdminSidebar';
import NotificationBell from './NotificationBell';

type AdminPageShellProps = {
  title: string;
  children: ReactNode;
};

export default function AdminPageShell({ title, children }: AdminPageShellProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { roles, pending } = useStaff();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => { setSidebarOpen(false); }, [location.pathname]);

  async function logout() {
    await signOutStaff();
    navigate('/admin/login', { replace: true });
  }

  return (
    <section className="min-h-screen bg-slate-100">
      <AdminSidebar roles={roles} onLogout={logout} isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex min-h-screen min-w-0 flex-col lg:ml-[260px]">
          <header className="flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 py-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100 lg:hidden"
                onClick={() => setSidebarOpen((prev) => !prev)}
                aria-label={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}
              >
                {sidebarOpen ? (
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M6 18 18 6M6 6l12 12" strokeLinecap="round" strokeLinejoin="round"/></svg>
                ) : (
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M3 12h18M3 18h18" strokeLinecap="round" strokeLinejoin="round"/></svg>
                )}
              </button>
              <h1 className="text-xl font-bold text-slate-900">{title}</h1>
            </div>
            {roles.includes('secretary') && <NotificationBell count={pending} />}
          </header>
          <div className="w-full min-w-0 flex-1 px-4 py-5 sm:px-6 sm:py-6">
            {children}
          </div>
      </div>
    </section>
  );
}
