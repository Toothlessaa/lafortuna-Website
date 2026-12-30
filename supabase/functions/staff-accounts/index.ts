import { createClient } from 'npm:@supabase/supabase-js@2.107.0';

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store',
};
const reply = (body: object, status = 200) => Response.json(body, { headers, status });
const allowed = ['super_admin','secretary','treasurer','content_manager','medicines_admin','agriculture_admin'];
const auth = { persistSession: false, autoRefreshToken: false };

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { headers });
  if (req.method !== 'POST') return reply({ error: 'POST required.' }, 405);
  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    const authorization = req.headers.get('Authorization') || '';
    const token = authorization.match(/^Bearer (\S+)$/i)?.[1];
    if (!token) return reply({ error: 'Please sign in.' }, 401);
    const client = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
      auth, global: { headers: { Authorization: authorization } },
    });
    const { data: { user } } = await client.auth.getUser(token);
    if (!user) return reply({ error: 'Please sign in again.' }, 401);
    const check = await client.from('admin_users').select('id').eq('user_id', user.id).eq('role', 'super_admin').maybeSingle();
    if (!check.data) return reply({ error: 'Super admin access required.' }, 403);

    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth }).auth.admin;
    const body = await req.json().catch(() => null);
    if (body?.action === 'list') {
      const page = Number.isSafeInteger(body.page) && body.page > 0 ? body.page : 1;
      const { data, error } = await admin.listUsers({ page, perPage: 25 });
      if (error) return reply({ error: 'Could not load accounts.' }, 502);
      const ids = data.users.map(u => u.id);
      const assignments = ids.length ? await client.from('admin_users').select('id,user_id,role').in('user_id', ids) : { data: [] };
      if (!assignments.data) return reply({ error: 'Could not load roles.' }, 502);
      return reply({ next: !!data.nextPage, users: data.users.map(u => ({
        id: u.id, email: u.email, self: u.id === user.id,
        roles: assignments.data.filter(a => a.user_id === u.id),
      })) });
    }
    const { email, password, roles } = body || {};
    if (body?.action !== 'create' || typeof email !== 'string' || !email.trim() ||
        typeof password !== 'string' || password.trim().length < 12 || new TextEncoder().encode(password).length > 72 ||
        !Array.isArray(roles) || !roles.length || roles.length > allowed.length ||
        roles.some(role => !allowed.includes(role)) || new Set(roles).size !== roles.length) {
      return reply({ error: 'Enter a valid email, a password of 12–72 bytes and at least one role.' }, 400);
    }
    const created = await admin.createUser({ email: email.trim(), password, email_confirm: true });
    if (created.error) return reply({ error: created.error.message }, 400);
    const id = created.data.user.id;
    // Use the caller's session so the assignment policies and audit actor still apply.
    const result = await client.from('admin_users').insert(roles.map(role => ({ user_id: id, role })));
    if (result.error) {
      return reply({ error: 'Account created. Check its roles in the account list before granting access.' }, 409);
    }
    return reply({ id }, 201);
  } catch {
    return reply({ error: 'Could not confirm the operation. Refresh the account list before retrying.' }, 500);
  }
});
