import { useEffect, useState, type FormEvent } from 'react';
import { FunctionsHttpError } from '@supabase/supabase-js';
import AdminPageShell from '../components/AdminPageShell';
import { supabase } from '../lib/supabaseClient';

const labels = {
  secretary: 'Secretary', treasurer: 'Treasurer', content_manager: 'Content Manager',
  medicines_admin: 'Health Officer', agriculture_admin: 'Agriculture Officer', super_admin: 'Super Admin',
};
type Role = keyof typeof labels;
type Assignment = { id: string; role: Role };
type Account = { id: string; email: string; self: boolean; roles: Assignment[] };
const roles = Object.keys(labels) as Role[];

async function staffRequest<T>(body: Record<string, unknown>): Promise<T> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.functions.invoke('staff-accounts', { body });
  if (error) {
    const details = error instanceof FunctionsHttpError ? await error.context.json().catch(() => null) : null;
    throw new Error(details?.error || 'Could not reach staff management. Refresh and try again.');
  }
  return data;
}

function StaffAccounts() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [next, setNext] = useState(false);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [loadError, setLoadError] = useState('');
  const [revision, setRevision] = useState(0);
  const refresh = () => setRevision(n => n + 1);

  useEffect(() => {
    let current = true;
    setLoading(true);
    setLoadError('');
    staffRequest<{users: Account[]; next: boolean}>({action: 'list', page})
      .then(result => {
        if (!current) return;
        setAccounts(result.users);
        setNext(result.next);
      })
      .catch(err => { if (current) setLoadError(err.message); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [page, revision]);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const email = String(fields.get('email')).trim();
    const selected = fields.getAll('roles').map(String);
    setNotice('');
    setError('');
    if (!selected.length) return setError('Choose at least one role.');
    if (fields.get('password') !== fields.get('confirm')) return setError('Passwords do not match.');
    if (selected.includes('super_admin') && !confirm(`Allow ${email} to create accounts and manage other staff?`)) return;
    setBusy(true);
    try {
      await staffRequest({action: 'create', email, password: fields.get('password'), roles: selected});
      form.reset();
      setNotice(`Account created for ${email}. They can sign in now.`);
      setPage(1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the account.');
    } finally {
      setBusy(false);
      refresh();
    }
  }

  async function changeRole(account: Account, role: Role, assignment?: Assignment) {
    if (!supabase || account.self || busy) return;
    const question = assignment ? `Remove ${labels[role]} from ${account.email}?` : `Grant ${labels[role]} to ${account.email}?`;
    if (!confirm(question)) return;
    setBusy(true);
    setNotice('');
    setError('');
    const table = supabase.from('admin_users');
    const result = assignment
      ? await table.delete().eq('id', assignment.id).select('id').single()
      : await table.insert({ user_id: account.id, role });
    if (result.error) setError('Could not update access. Check your permissions and refresh the list.');
    else setNotice(`Access updated for ${account.email}.`);
    setBusy(false);
    refresh();
  }

  return <div className="grid gap-6">
    <form className="card grid gap-5" onSubmit={create}>
      <h2 className="font-serif text-xl font-bold text-slate-950">Create staff account</h2>
      <fieldset disabled={busy || loading || !!loadError} className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-2 text-sm font-bold text-slate-800 sm:col-span-2">Staff email
          <input className="input" type="email" name="email" autoComplete="off" required />
        </label>
        <label className="grid gap-2 text-sm font-bold text-slate-800">Password
          <input className="input" type="password" name="password" autoComplete="new-password" required minLength={12} maxLength={72} placeholder="At least 12 characters" />
        </label>
        <label className="grid gap-2 text-sm font-bold text-slate-800">Confirm password
          <input className="input" type="password" name="confirm" autoComplete="new-password" required />
        </label>
        <fieldset className="grid gap-3 sm:col-span-2 sm:grid-cols-2 lg:grid-cols-3">
          <legend className="mb-3 font-bold">Roles · choose one or more</legend>
          {roles.map(role => <label key={role} className="flex cursor-pointer items-center gap-3 rounded-lg border p-3 has-[:checked]:border-emerald-600 has-[:checked]:bg-emerald-50">
            <input className="h-4 w-4 accent-emerald-700" type="checkbox" name="roles" value={role} />{labels[role]}
          </label>)}
        </fieldset>
        <p className="text-sm text-slate-600 sm:col-span-2">Check the email carefully. The account will be active immediately. Share the password privately with the staff member.</p>
        <button className="btn-primary justify-self-start disabled:opacity-50">Create staff account</button>
      </fieldset>
    </form>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">{error}</p>}
    {notice && <p role="status" className="rounded-lg bg-emerald-50 p-3 text-emerald-800">{notice}</p>}
    <section className="card grid gap-4">
      <div className="flex items-center justify-between"><h2 className="font-serif text-xl font-bold text-slate-950">Accounts and roles</h2><button onClick={refresh} disabled={busy || loading} className="btn-secondary">Refresh</button></div>
      {loading ? <p>Loading accounts…</p> : loadError ? <p role="alert" className="text-red-700">{loadError}</p> : <>
        {accounts.map(account => <article key={account.id} className="grid gap-3 border-t pt-4">
          <h3 className="break-all font-bold">{account.email || account.id}{account.self && ' (you)'}</h3>
          <div className="flex flex-wrap items-center gap-2">
            {!account.roles.length && <span className="text-sm text-slate-500">No staff access</span>}
            {account.roles.map(a => <span className="rounded-lg bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-900" key={a.id}>
              {labels[a.role]}
              {!account.self && <button className="ml-3 text-red-700" aria-label={`Remove ${labels[a.role]} from ${account.email}`} disabled={busy} onClick={() => changeRole(account, a.role, a)}>×</button>}
            </span>)}
            {!account.self && account.roles.length < roles.length && <select className="input max-w-48" aria-label={`Add role to ${account.email}`} disabled={busy} value="" onChange={e => void changeRole(account, e.target.value as Role)}>
              <option value="" disabled>Add role…</option>
              {roles.filter(role => !account.roles.some(a => a.role === role)).map(role => <option key={role} value={role}>{labels[role]}</option>)}
            </select>}
          </div>
        </article>)}
        {(page > 1 || next) && <div className="flex gap-4"><button disabled={busy || page === 1} onClick={() => setPage(page-1)}>Previous</button>Page {page}<button disabled={busy || !next} onClick={() => setPage(page+1)}>Next</button></div>}
      </>}
    </section>
    <section className="card"><h2 className="mb-2 font-serif text-xl font-bold text-slate-950">Certificate Numbering</h2>
      <p className="mb-4 text-sm text-slate-600">Certificate numbers are generated server-side. Format: <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">LAF-YYYY-V2-N</code></p>
      <div className="rounded-lg border border-emerald-100 bg-emerald-50 p-4 text-sm">
        <p className="font-bold text-emerald-800">One number is reserved per request.</p>
        <p className="mt-1 text-xs text-emerald-700">Numbers use the Manila year and a continuous sequence.</p>
      </div>
    </section>
  </div>;
}

export default function CertificateSettings() {
  return <AdminPageShell title="Staff & Settings"><StaffAccounts /></AdminPageShell>;
}
