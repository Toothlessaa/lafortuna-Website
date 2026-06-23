import { FormEvent, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import SectionHeader from '../components/SectionHeader';
import { supabase } from '../lib/supabaseClient';

export default function AdminLogin() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) redirectAfterLogin(data.session.user.email ?? '');
    });
  }, [navigate]);

  async function redirectAfterLogin(email: string) {
    if (!supabase) {
      navigate('/admin/dashboard');
      return;
    }
    const { data: adminUser } = await supabase
      .from('admin_users')
      .select('role')
      .or(`email.eq.${email}`)
      .maybeSingle();
    if (adminUser?.role === 'medicines_admin') {
      navigate('/admin/medicines');
    } else {
      navigate('/admin/dashboard');
    }
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');

    if (!supabase) {
      setError('Supabase is not configured yet.');
      return;
    }

    const formData = new FormData(event.currentTarget);
    setLoading(true);
    const { error: loginError, data: loginData } = await supabase.auth.signInWithPassword({
      email: String(formData.get('email')),
      password: String(formData.get('password')),
    });
    setLoading(false);

    if (loginError) {
      setError(loginError.message);
      return;
    }

    await redirectAfterLogin(loginData.user?.email ?? '');
  }

  return (
    <section className="container-page grid min-h-screen place-items-center py-12">
      <div className="w-full max-w-md">
        <SectionHeader eyebrow="Admin" title="Admin Login" description="Login with a Supabase Auth admin account to manage requests, announcements, officials, and messages." />
        <form onSubmit={handleLogin} className="card grid gap-5">
          {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
          <input name="email" type="email" required placeholder="Email Address" className="input" />
          <input name="password" type="password" required placeholder="Password" className="input" />
          <button type="submit" disabled={loading} className="btn-primary disabled:bg-slate-400">{loading ? 'Logging in...' : 'Login'}</button>
        </form>
      </div>
    </section>
  );
}
