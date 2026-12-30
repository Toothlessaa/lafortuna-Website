import { readFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import pg from 'pg';
import { importLegacy } from './legacy.mjs';

const dir = new URL('../supabase/migrations/', import.meta.url);
export async function migrations() {
  const names = (await readdir(dir)).filter(f => /^\d{14}_\w+\.sql$/.test(f)).sort();
  if (!names.length) throw Error('Missing migrations');
  return Promise.all(names.map(async name => {
    const sql = await readFile(new URL(name, dir), 'utf8');
    return {name, sql, digest: createHash('sha256').update(sql).digest('hex')};
  }));
}

export function connection(url, site) {
  if (!url || !site) throw Error('Set VITE_SUPABASE_URL and SUPABASE_DB_URL in .env');
  const ref = /^https:\/\/([a-z0-9]{20})\.supabase\.co\/?$/.exec(site)?.[1];
  const uri = new URL(url);
  const {hostname: host, username: user} = uri;
  const direct = host === `db.${ref}.supabase.co` && user === 'postgres';
  const session = host.endsWith('.pooler.supabase.com') && user === `postgres.${ref}`;
  if (!ref || (!direct && !session) || !['postgres:', 'postgresql:'].includes(uri.protocol) ||
      !['', '5432'].includes(uri.port) || uri.pathname !== '/postgres' || !uri.password || uri.hash) {
    throw Error('Expected matching Supabase direct or session pooler URL for the new project');
  }
  return {host, user, database: 'postgres', port: 5432, password: decodeURIComponent(uri.password),
    connectionTimeoutMillis: 15000, ssl: {rejectUnauthorized: true}};
}

export async function migrate(db, apply) {
  const files = await migrations();
  const {rows:[state]} = await db.query(`select to_regclass('lf_meta.migrations') as history,
    exists(select from pg_tables where schemaname='public') as occupied`);
  if (!state.history && state.occupied) throw Error('Refusing to initialize a nonempty public schema');
  const prior = state.history ? (await db.query('select * from lf_meta.migrations order by name')).rows : [];
  if (prior.some((row,i) => files[i]?.name !== row.name || files[i].digest !== row.digest)) {
    throw Error('Migration history differs. Restore applied files and append a new migration.');
  }
  if (apply && !state.history) await db.query(`create schema lf_meta;
    create table lf_meta.migrations(name text primary key, digest text not null, applied_at timestamptz default now())`);
  for (const file of files.slice(prior.length)) {
    console.log(apply ? 'Applying' : 'Pending', file.name);
    if (!apply) continue;
    await db.query(file.sql);
    await db.query('insert into lf_meta.migrations(name,digest) values ($1,$2)', [file.name, file.digest]);
  }
  return files.length - prior.length;
}

async function main() {
  const [command, argument, roles] = process.argv.slice(2);
  const config = connection(process.env.SUPABASE_DB_URL, process.env.VITE_SUPABASE_URL);
  if (process.env.SUPABASE_DB_CA_FILE) config.ssl.ca = await readFile(process.env.SUPABASE_DB_CA_FILE);
  const db = new pg.Client(config);
  console.log('Target:', process.env.VITE_SUPABASE_URL);
  await db.connect();
  try {
    await db.query('begin');
    await db.query('select pg_advisory_xact_lock(257001)');
    const count = await migrate(db, command === 'push');
    if (command === 'import') {
      if (count) throw Error('Apply pending migrations before importing');
      const legacy = connection(process.env.LEGACY_DB_URL, process.env.LEGACY_SUPABASE_URL);
      if (new URL(process.env.LEGACY_SUPABASE_URL).host === new URL(process.env.VITE_SUPABASE_URL).host) {
        throw Error('Source and destination must be different projects');
      }
      if (process.env.LEGACY_DB_CA_FILE) legacy.ssl.ca = await readFile(process.env.LEGACY_DB_CA_FILE);
      const source = new pg.Client(legacy);
      await source.connect();
      try {
        await source.query('begin isolation level repeatable read read only');
        await importLegacy(source,db);
      } finally { await source.end(); }
      if (argument !== '--apply') {
        await db.query('rollback');
        console.log('Preview rolled back. Run npm run db:import -- --apply to commit.');
        return;
      }
    }
    if (command === 'staff') {
      const email = argument;
      if (count || !email || !roles) throw Error('Run db:push first, then npm run db:staff -- email role1,role2');
      const result = await db.query(`insert into public.admin_users(user_id,role)
        select id, unnest($2::text[]) from auth.users where lower(email)=lower($1) and email_confirmed_at is not null
        on conflict do nothing`, [email,roles.split(',')]);
      if (!result.rowCount) throw Error('No new roles. Check the confirmed Auth user and existing assignments.');
    }
    await db.query(command === 'plan' ? 'rollback' : 'commit');
    console.log(command === 'plan' ? `${count} pending, no changes made` : 'Committed successfully');
  } catch (error) {
    await db.query('rollback');
    throw error;
  } finally { await db.end(); }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch(error => {
  console.error(error.code || 'Setup error', error.input ? 'Check database URI formatting' : error.message);
  process.exitCode = 1;
});
