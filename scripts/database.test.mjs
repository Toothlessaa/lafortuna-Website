import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { migrate, connection } from './database.mjs';
import { importLegacy } from './legacy.mjs';
import { readFile } from 'node:fs/promises';

test('deployment requires matching projects and a session connection', () => {
  const ref='abcdefghijklmnopqrst';
  const uri=`postgres://postgres.${ref}:test@aws-0-region.pooler.supabase.com:5432/postgres`;
  const url=`https://${ref}.supabase.co`;
  assert.ok(connection(uri,url).ssl.rejectUnauthorized);
  assert.throws(()=>connection(uri.replace('5432','6543'),url));
  assert.throws(()=>connection(uri,url.replace('abc','xyz')));
});

test('empty project, live roles, guest privacy, cash, issuance and Manila reporting',async t=>{
  const db=new PGlite();
  t.after(()=>db.close());
  const run=(sql,params)=>db.query(sql,params);
  const one=async(sql,params)=>Object.values((await run(sql,params)).rows[0])[0];
  await db.exec(`create role anon; create role authenticated; create schema auth; create schema storage;
    create table auth.users(id uuid primary key); create table storage.buckets(id text,name text,public boolean,file_size_limit int);
    create table storage.objects(bucket_id text); grant usage on schema auth to authenticated, anon;
    create function auth.uid() returns uuid language sql as $$select nullif(current_setting('test.uid',true),'')::uuid$$;
    create function auth.jwt() returns jsonb language sql as $$select jsonb_build_object('aal',current_setting('test.aal',true))$$;`);
  const adapter={query:(sql,args)=>sql.includes(';')?db.exec(sql):run(sql,args)};
  const installer = await readFile(new URL('../supabase/schema.sql', import.meta.url), 'utf8');
  await db.exec(installer);
  assert.equal(await migrate(adapter,false),0);
  await assert.rejects(db.exec(installer), /Setup stopped/);
  await db.exec('rollback');
  assert.equal(await migrate(adapter,true),0);
  const uid=crypto.randomUUID(),secret=crypto.randomUUID();
  await db.exec(`insert into auth.users values('${uid}');insert into admin_users(user_id,role) values('${uid}','secretary');set role anon`);
  const kind=await one('select id from document_types where sort_order=1');
  const submit=walk=>one(`select submit_request($1,'Test Applicant','Test address','A','09123456789','Testing',$2,$3)`,[kind,secret,walk]);
  await assert.rejects(submit(true),/Secretary/);
  const id=await submit(false);
  assert.equal(await submit(false),id);
  await assert.rejects(run('select * from document_requests'),/permission denied/);
  assert.equal(await one('select track_request($1,gen_random_uuid())',[id]),null);
  assert.equal(await one('select track_request($1,$2)',[id,secret]),'Pending');
  await db.exec(`reset role;set test.uid='${crypto.randomUUID()}';set role authenticated;set test.aal='aal1'`);
  const transition=status=>run('select transition_request($1,$2)',[id,status]);
  await assert.rejects(transition('Processing'),/Secretary/);
  assert.equal(await one('select count(*)::int from admin_users'),0);
  await db.exec(`set test.uid='${uid}'`);
  assert.equal(await one('select role from admin_users'),'secretary');
  await t.test('Secretary can open population summaries and both directory views', async () => {
    await db.exec('begin');
    try {
      await db.exec(`insert into households(household_code,sitio,purok,household_no) values('T01','Proper','1',1);
        insert into residents(household_id,first_name,last_name,age,sex) select id,'Test','Resident',32,'F' from households;`);
      assert.equal(Number(await one('select total from get_population_stats()')),1);
      assert.equal(await one('select sitio from get_distinct_sitios()'),'Proper');
      assert.equal(Number(await one('select population from get_population_by_purok()')),1);
      assert.equal((await one('select search_residents()')).data[0].first_name,'Test');
      assert.equal((await one('select search_households_with_residents()')).data[0].residents.length,1);
      const family = "O'Connor";
      await run('update residents set last_name=$1, occupation=$2',[family,'50% office']);
      assert.equal((await one('select search_residents($1)', [family])).data[0].last_name, family);
      assert.equal((await one('select search_households_with_residents($1)', [family])).total,1);
      await db.exec(`insert into residents(household_id,first_name,last_name) select h.id,'Test','Resident' from households h cross join generate_series(1,110)`);
      assert.equal((await one('select search_residents($1)', ['%'])).total,1);
      assert.equal((await one('select search_residents($1,0,200)', [''])).data.length,100);
      assert.equal((await one('select search_residents($1,1,100)', [''])).data.length,11);
      const suggestions = q => run('select * from resident_name_suggestions($1)', [q]);
      assert.equal((await suggestions('T')).rows.length,0);
      assert.equal((await suggestions('Test')).rows.length,20);
      assert.equal((await suggestions(`Test ${family}`)).rows[0].last_name,family);
      await db.exec(`set test.uid='${crypto.randomUUID()}'`);
      assert.equal((await suggestions('Test')).rows.length,0);
      assert.equal((await one('select search_residents()')).total,0);
      assert.equal((await one('select search_households_with_residents()')).total,0);
    } finally { await db.exec('rollback'); }
  });
  await transition('Processing');
  await assert.rejects(transition('Ready for Pickup'),/missing/);
  const cash=(amount,receipt)=>run('select collect_cash($1,$2,$3)',[id,amount,receipt]);
  await assert.rejects(cash(100,'OR1'),/Treasurer/);
  await db.exec(`reset role;update admin_users set role='treasurer';update document_types set default_fee=125 where sort_order=1;set role authenticated`);
  assert.equal(await one('select count(*)::int from document_requests'),0);
  await assert.rejects(cash(125,'OR1'),/exact fee/);
  await cash(100,'OR1');
  await assert.rejects(cash(100,'OR2'),/unique/);
  await run(`select void_cash($1,'OR1','misprinted')`,[id]);
  await cash(100,'OR2');
  await db.exec(`reset role;insert into admin_users(user_id,role) values('${uid}','secretary');
    insert into certificate_signatories(full_name,position) values('Test','Captain');set role authenticated`);
  await assert.rejects(transition('Ready for Pickup'),/missing/);
  const {number}=await one('select reserve_certificate($1,$2)',[id,kind]);
  await run(`insert into generated_certificates(request_id,certificate_type_id,certificate_number,template_version,requestor_name,issue_date,signatory_id,signatory_name,signatory_position)
    select $1,$2,$3,1,'Test',current_date,id,full_name,position from certificate_signatories`,[id,kind,number]);
  await transition('Ready for Pickup');await transition('Released');
  await t.test('Secretary alone can read generated certificates and their type', async () => {
    await db.exec('begin');
    try {
      await db.exec(`reset role; delete from admin_users where role='treasurer'; set role authenticated`);
      assert.equal(await one(`select c.certificate_number from generated_certificates c join certificate_types t
        on c.certificate_type_id=t.id where t.code='BARANGAY_CLEARANCE'`), number);
    } finally { await db.exec('rollback'); }
  });
  await assert.rejects(transition('Processing'),/Invalid/);
  await db.exec(`reset role;
    with items as (insert into document_requests(request_source,full_name,address,contact_number,purpose,type_id,document_type,fee_amount)
      select 'walk_in','Test','Office','09123456789','Demo','${kind}','Clearance',100 from generate_series(1,502) returning id)
    insert into cash_payments(request_id,amount,receipt_no,collected_at,collected_by)
    select id,100,upper(id::text),'2020-01-01 00:00+08'::timestamptz + case when row_number() over()=502 then interval '1 day' else interval '0' end,'${uid}' from items;
    set role authenticated`);
  const report=await one(`select cash_report('2020-01-01','2020-01-01')`);
  assert.deepEqual([report.count,report.total,report.rows.length],[501,50100,50]);
  await db.exec('reset role');
  await db.exec('begin');
  await t.test('V1 import preview, rollback, mapping and duplicate protection', async t => {
    const source=new PGlite();
    t.after(()=>source.close());
    await source.exec(`create table public.households(id bigint, household_code text, sitio text, purok text, household_no int);
      insert into households values(33,'A01','Proper','1',1);
      create table public.residents(id bigint, household_id bigint, first_name text);
      insert into residents select n,33,'Test' from generate_series(1,251) n;
      create table public.document_types(name text, is_paid boolean, default_fee numeric, sort_order int);
      insert into document_types values('Barangay Clearance',true,200,1);
      create table public.document_requests(id int, valid_id_url text);
      insert into document_requests values(1,'legacy');`);
    await source.exec('begin isolation level repeatable read read only');
    const target={query:async(sql,params)=>{
      const result=await db.query(sql,params);
      return {...result,rowCount:result.affectedRows};
    }};
    await importLegacy(source,target);
    await db.exec('rollback');
    assert.equal(await one('select count(*)::int from residents'),0);
    await importLegacy(source,target);
    assert.equal(await one('select count(*)::int from residents'),251);
    assert.equal(await one('select default_fee::int from document_types where sort_order=1'),200);
    assert.deepEqual(await one('select row_data from lf_private.v1_archive'),{id:1});
    await assert.rejects(importLegacy(source,target),/already completed/);
  });
});
