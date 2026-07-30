import { ReactNode, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';
import AdminSidebar from './AdminSidebar';
import LoadingSpinner from './LoadingSpinner';
import NotificationBell from './NotificationBell';

export type AdminRole = 'super_admin' | 'medicines_admin' | 'agriculture_admin' | 'purok_leader' | 'treasurer';

type AdminPageShellProps = {
  title: string;
  children: ReactNode;
};

export default function AdminPageShell({ title, children }: AdminPageShellProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [role, setRole] = useState<AdminRole>('super_admin');
  const [purokId, setPurokId] = useState<number | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!supabase) {
      setError('Supabase is not configured yet.');
      setLoading(false);
      return;
    }

    async function checkAdmin() {
      const { data } = await supabase!.auth.getSession();
      if (!data.session) {
        navigate('/admin/login');
        return;
      }

      const userEmail = data.session.user.email ?? '';
      const { data: adminUser, error: adminError } = await supabase!
        .from('admin_users')
        .select('id, role, purok_id')
        .or(`user_id.eq.${data.session.user.id},email.eq.${userEmail}`)
        .maybeSingle();

      if (adminError || !adminUser) {
        await supabase!.auth.signOut();
        setError('Your account is not authorized as a barangay admin.');
        setLoading(false);
        return;
      }

      const adminRole = (adminUser.role ?? 'super_admin') as AdminRole;
      setRole(adminRole);
      setPurokId(adminUser.purok_id ?? null);

      if (adminRole === 'medicines_admin' && !location.pathname.startsWith('/admin/medicines')) {
        navigate('/admin/medicines');
        return;
      }
      if (adminRole === 'agriculture_admin' && !location.pathname.startsWith('/admin/agriculture')) {
        navigate('/admin/agriculture/dashboard');
        return;
      }

      setLoading(false);
    }

    void checkAdmin();

    const { data: { subscription } } = supabase!.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        navigate('/admin/login');
      }
    });
    return () => subscription?.unsubscribe();
  }, [navigate, location.pathname]);

  useEffect(() => { setSidebarOpen(false); }, [location.pathname]);

  async function logout() {
    await supabase?.auth.signOut();
    navigate('/admin/login');
  }

  if (loading) return <LoadingSpinner label="Loading admin page" variant="page" />;

  return (
    <section className="min-h-screen bg-slate-100">
      <AdminSidebar role={role} purokId={purokId} onLogout={logout} isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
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
            <NotificationBell />
          </header>
          <div className="w-full min-w-0 flex-1 px-4 py-5 sm:px-6 sm:py-6">
            {error ? (
              <p className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p>
            ) : null}
            {children}
          </div>
      </div>
    </section>
  );
}
