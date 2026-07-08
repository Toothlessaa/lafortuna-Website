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

      // Route guard: role-specific access
      if (adminRole === 'medicines_admin' && !location.pathname.startsWith('/admin/medicines')) {
        navigate('/admin/medicines');
        return;
      }
      if (adminRole === 'agriculture_admin' && !location.pathname.startsWith('/admin/agriculture')) {
        navigate('/admin/agriculture/dashboard');
        return;
      }
      // if (adminRole === 'purok_leader' && !location.pathname.startsWith('/admin/purok')) {
      //   navigate('/admin/purok/attendance');
      //   return;
      // }
      // if (adminRole === 'treasurer' && !location.pathname.startsWith('/admin/purok')) {
      //   navigate('/admin/purok/payments');
      //   return;
      // }

      setLoading(false);
    }

    void checkAdmin();

    // Listen for auth changes — sign out if session is revoked
    const { data: { subscription } } = supabase!.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        navigate('/admin/login');
      }
    });
    return () => subscription?.unsubscribe();
  }, [navigate, location.pathname]);

  async function logout() {
    await supabase?.auth.signOut();
    navigate('/admin/login');
  }

  if (loading) return <LoadingSpinner label="Loading admin page" />;

  return (
    <section className="container-page min-h-screen py-8">
      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <AdminSidebar role={role} purokId={purokId} onLogout={logout} />
        <main className="grid content-start gap-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm font-black uppercase tracking-[0.2em] text-emerald-700">Admin</p>
              <h1 className="font-serif text-4xl font-bold text-slate-950">{title}</h1>
            </div>
            <NotificationBell />
          </div>
          {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : children}
        </main>
      </div>
    </section>
  );
}
