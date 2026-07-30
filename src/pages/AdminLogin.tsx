import { FormEvent, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';

export default function AdminLogin() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) void redirectAfterLogin(data.session.user.id, data.session.user.email ?? '');
    });
  }, [navigate]);

  async function redirectAfterLogin(userId: string, email: string) {
    if (!supabase) {
      navigate('/admin/dashboard');
      return;
    }
    const { data: adminUser, error: adminError } = await supabase
      .from('admin_users')
      .select('role')
      .or(`user_id.eq.${userId},email.eq.${email}`)
      .maybeSingle();

    if (adminError || !adminUser) {
      await supabase.auth.signOut();
      setError('Your account is not authorized as a barangay admin.');
      return;
    }

    if (adminUser?.role === 'medicines_admin') {
      navigate('/admin/medicines');
    } else if (adminUser?.role === 'agriculture_admin') {
      navigate('/admin/agriculture/dashboard');
    } else if (adminUser?.role === 'purok_leader') {
      navigate('/admin/purok/attendance');
    } else if (adminUser?.role === 'treasurer') {
      navigate('/admin/purok/payments');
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

    await redirectAfterLogin(loginData.user?.id ?? '', loginData.user?.email ?? '');
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-8 sm:px-6">
      {/* Background Image */}
      <div className="absolute inset-0 -z-20">
        <img
          src="/assets/mt%20ktianglad.jpg"
          alt=""
          className="h-full w-full object-cover"
        />
      </div>

      {/* Dark Overlay */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-slate-950/60 via-slate-950/70 to-slate-950/85" />

      {/* Glass Card */}
      <div className="relative w-full max-w-[440px] animate-rise overflow-hidden rounded-3xl border border-white/20 bg-white/5 p-8 shadow-2xl shadow-black/50 backdrop-blur-3xl sm:p-10">
        <div className="pointer-events-none absolute -inset-[1px] rounded-3xl bg-gradient-to-b from-white/5 to-transparent" />
        {/* Branding */}
        <div className="text-center">
          <img
            src="/assets/logo.jpg"
            alt="Barangay La Fortuna"
            className="mx-auto h-16 w-16 rounded-2xl object-cover shadow-lg shadow-black/20 ring-2 ring-white/10"
          />
          <h1 className="mt-4 font-serif text-xl font-bold tracking-tight text-white">
            Barangay La Fortuna
          </h1>
          <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-300">
            Admin Portal
          </p>
        </div>

        {/* Card Header */}
        <h2 className="mt-8 text-center text-2xl font-bold tracking-tight text-white">
          Welcome Back
        </h2>
        <p className="mt-1 text-center text-sm text-white/50">
          Sign in to your admin account to continue
        </p>

        {/* Form */}
        <form onSubmit={handleLogin} className="mt-8 space-y-5">
          {error && (
            <div className="rounded-xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-sm font-medium text-red-200 backdrop-blur-sm">
              <span className="mr-1.5">&#9888;</span>
              {error}
            </div>
          )}

          <div>
            <label htmlFor="email" className="text-sm font-medium text-white/70">
              Email Address
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              placeholder="Enter your email address"
              className="mt-1.5 h-[52px] w-full rounded-xl border border-white/20 bg-white/10 px-4 text-sm text-white placeholder:text-white/40 transition duration-200 focus:border-emerald-400/60 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="password" className="text-sm font-medium text-white/70">
                Password
              </label>
              <button
                type="button"
                onClick={(e) => e.preventDefault()}
                className="text-xs font-medium text-emerald-300/80 transition-colors hover:text-emerald-200"
              >
                Forgot Password?
              </button>
            </div>
            <input
              id="password"
              name="password"
              type="password"
              required
              placeholder="Enter your password"
              className="mt-1.5 h-[52px] w-full rounded-xl border border-white/20 bg-white/10 px-4 text-sm text-white placeholder:text-white/40 transition duration-200 focus:border-emerald-400/60 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-white/60">
            <input
              type="checkbox"
              defaultChecked
              className="h-4 w-4 rounded border-white/30 bg-white/10 text-emerald-500 focus:ring-2 focus:ring-emerald-500/30 focus:ring-offset-0"
            />
            Remember me
          </label>

          <button
            type="submit"
            disabled={loading}
            className="flex h-[52px] w-full items-center justify-center rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 text-sm font-bold text-white shadow-lg shadow-emerald-900/30 transition-all duration-200 hover:-translate-y-0.5 hover:from-emerald-400 hover:to-emerald-500 hover:shadow-emerald-900/40 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-none"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Signing in...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1" />
                </svg>
                Sign In
              </span>
            )}
          </button>
        </form>

        <p className="mt-8 text-center text-xs text-white/30">
          &copy; {new Date().getFullYear()} Barangay La Fortuna. All rights reserved.
        </p>
      </div>
    </div>
  );
}
