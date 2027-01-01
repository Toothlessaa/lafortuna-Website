import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { signOutStaff, supabase } from '../lib/supabaseClient';
import LoadingSpinner from './LoadingSpinner';
import SuperAdminIdle, { isIdle } from './SuperAdminIdle';
import { usePendingRequests } from './NotificationBell';

const homes = {
  super_admin: '/admin',
  secretary: '/admin/dashboard',
  treasurer: '/admin/revenue',
  agriculture_admin: '/admin/agriculture/dashboard',
  medicines_admin: '/admin/medicines',
  content_manager: '/admin/announcements',
};
export type AdminRole = keyof typeof homes;
type Staff = { userId: string; roles: AdminRole[]; home: string; path: string };
const StaffContext = createContext<(Staff & { pending: number }) | null>(null);

export function useStaff() {
  const staff = useContext(StaffContext);
  if (!staff) throw new Error('Staff page must be inside StaffAccess');
  return staff;
}

export function RequireRole({ role }: { role: AdminRole | AdminRole[] }) {
  const { roles, home } = useStaff();
  const allowed = Array.isArray(role) ? role : [role];
  return allowed.some(item => roles.includes(item)) ? <Outlet /> : <Navigate to={home} replace />;
}

export default function StaffAccess() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const [staff, setStaff] = useState<Staff | null>(null);
  const pending = usePendingRequests(staff?.roles.includes('secretary') ? staff.userId : undefined);
  const [error, setError] = useState('');
  const signingOut = useRef(false);
  const endSession = useCallback(async (message: string) => {
    if (signingOut.current) return;
    signingOut.current = true;
    setStaff(null);
    try { await signOutStaff(); } finally {
      navigate('/admin/login', { replace: true, state: { message } });
    }
  }, [navigate]);
  const expire = useCallback(() => void endSession('Signed out after 15 minutes of inactivity.'), [endSession]);

  useEffect(() => {
    const client = supabase;
    if (!client) { navigate('/admin/login', { replace: true }); return; }
    let current = true;
    let checking = false;
    async function verify() {
      if (!client || checking || signingOut.current || !current) return;
      checking = true;
      try {
        const { data: { session } } = await client.auth.getSession();
        if (!current) return;
        if (!session) { navigate('/admin/login', { replace: true }); return; }
        const userId = session.user.id;
        const { data, error } = await client.from('admin_users').select('role').eq('user_id', userId);
        if (!current || signingOut.current) return;
        if (error) throw error;
        const roles = (Object.keys(homes) as AdminRole[]).filter(role => data.some(row => row.role === role));
        if (!roles.length) return void endSession('No active staff assignment. Contact your administrator.');
        if (roles.includes('super_admin') && isIdle(userId)) return expire();
        setError('');
        setStaff({ userId, roles, home: homes[roles[0]], path: pathname });
      } catch {
        if (current) {
          setStaff(null);
          setError('Unable to verify staff access. Check your connection and retry.');
        }
      } finally { checking = false; }
    }
    void verify();
    const { data: { subscription } } = client.auth.onAuthStateChange(event => {
      if (event === 'SIGNED_OUT' && !signingOut.current) navigate('/admin/login', { replace: true });
    });
    const recheck = () => { if (!document.hidden) void verify(); };
    window.addEventListener('focus', recheck);
    document.addEventListener('visibilitychange', recheck);
    return () => {
      current = false;
      subscription.unsubscribe();
      window.removeEventListener('focus', recheck);
      document.removeEventListener('visibilitychange', recheck);
    };
  }, [pathname, navigate, endSession, expire]);

  if (error) return <div className="card mx-auto mt-10 max-w-md" role="alert">{error} <button className="underline" onClick={() => window.location.reload()}>Retry</button></div>;
  if (!staff || staff.path !== pathname) return <LoadingSpinner label="Loading admin page" variant="page" />;
  return <StaffContext.Provider value={{...staff, pending}}>
    {staff.roles.includes('super_admin') && <SuperAdminIdle userId={staff.userId} logout={expire} />}
    <Outlet />
  </StaffContext.Provider>;
}
