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
    create table auth.users(id uuid primary key); create table storage.buckets(id text,name text,public boolean,file_size_limit int,allowed_mime_types text[]);
    create table storage.objects(id uuid default gen_random_uuid() primary key,bucket_id text,name text,metadata jsonb not null default '{}'::jsonb);
    alter table storage.objects enable row level security;
    grant usage on schema auth, storage to authenticated, anon; grant select,insert on storage.objects to authenticated, anon;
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
  const submit=(walk,method=null,proof=null,contact='09123456789',code=secret)=>one(
    `select submit_request($1,'Test Applicant','Test address','A',$4,'Testing',$2,$3,$5,$6)`,
    [kind,code,walk,contact,method,proof]
  );
  const addProof=(path,metadata={size:120,mimetype:'image/png'})=>run(
    `insert into storage.objects(bucket_id,name,metadata) values('payment-proofs',$1,$2)`, [path,JSON.stringify(metadata)]);
  await t.test('Guest proof uploads allow preflight, PNG and both JPEG extensions only', async () => {
    const path=ext=>`pending/${crypto.randomUUID()}.${ext}`;
    await addProof(path('png'),{});
    for (const ext of ['jpeg','jpg']) await addProof(path(ext),{size:120,mimetype:'image/jpeg'});
    await assert.rejects(addProof(path('webp'),{}),/row-level security/);
    await assert.rejects(addProof(path('jpg'),{size:120,mimetype:'image/webp'}),/row-level security/);
    assert.equal(await one('select count(*)::int from storage.objects'),0);
  });
  const proof=crypto.randomUUID(),proofPath=`pending/${proof}.png`;
  await assert.rejects(submit(true),/Secretary/);
  await assert.rejects(submit(false),/GCash or LANDBANK/);
  await assert.rejects(submit(false,'gcash'),/Upload a payment screenshot/);
  await assert.rejects(submit(false,'gcash','pending/not-a-proof.png'),/Invalid payment screenshot path/);
  await addProof(proofPath);
  await assert.rejects(submit(false,'gcash',`pending/${crypto.randomUUID()}.png`),/upload not found/);
  const id=await submit(false,'gcash',proofPath);
  assert.equal(await submit(false,'gcash',proofPath),id);
  const rejectProofPath=`pending/${crypto.randomUUID()}.png`;
  await addProof(rejectProofPath);
  const rejectId=await submit(false,'landbank',rejectProofPath,'09888888888',crypto.randomUUID());
  await assert.rejects(run('select * from document_requests'),/permission denied/);
  assert.equal(await one('select track_request($1,gen_random_uuid())',[id]),null);
  assert.equal(await one('select track_request($1,$2)',[id,secret]),'Pending');
  await db.exec(`reset role;set test.uid='${crypto.randomUUID()}';set role authenticated;set test.aal='aal1'`);
  const transition=status=>run('select transition_request($1,$2)',[id,status]);
  await assert.rejects(transition('Processing'),/Secretary/);
  assert.equal(await one('select count(*)::int from admin_users'),0);
  await db.exec(`set test.uid='${uid}'`);
  assert.equal(await one('select role from admin_users'),'secretary');
  await t.test('Only super admins publish receiving QR images; guests can read them', async () => {
    await db.exec('begin');
    try {
      const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
      const publish=()=>run('update payment_settings set gcash_qr=$1,landbank_qr=$1 returning id',[png]);
      assert.equal((await publish()).rows.length,0);
      await db.exec(`reset role; insert into admin_users(user_id,role) values('${uid}','super_admin'); set role authenticated`);
      assert.equal((await publish()).rows.length,1);
      await db.exec('set role anon');
      assert.equal(await one('select gcash_qr from payment_settings'),png);
      await assert.rejects(publish(),/permission denied/);
    } finally { await db.exec('rollback'); }
  });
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
  await assert.rejects(transition('Processing'),/Invalid transition/);
  const review=(request,accept,reason=null)=>run('select review_online_payment($1,$2,$3)',[request,accept,reason]);
  await assert.rejects(review(rejectId,false,'No'),/between 3 and 300/);
  await review(rejectId,false,'No matching payment received');
  await assert.rejects(run('select transition_request($1,$2)',[rejectId,'Processing']),/Invalid transition/);
  await review(id,true);
  await transition('Processing');
  await assert.rejects(transition('Ready for Pickup'),/missing/);
  const cashId=await one(`select submit_request($1,'Cash Applicant','Test address','A','09999999999','Testing',$2,true)`,[kind,crypto.randomUUID()]);
  await run('select transition_request($1,$2)',[cashId,'Processing']);
  const cash=(amount,receipt)=>run('select collect_cash($1,$2,$3)',[cashId,amount,receipt]);
  await db.exec(`reset role;update document_types set default_fee=125 where sort_order=1;set role authenticated`);
  assert.equal(await one('select count(*)::int from document_requests'),3);
  await assert.rejects(cash(125,'OR1'),/exact fee/);
  await cash(100,'OR1');
  await assert.rejects(cash(100,'OR2'),/unique/);
  await run(`select void_cash($1,'OR1','misprinted')`,[cashId]);
  await cash(100,'OR2');
  await db.exec(`reset role;insert into certificate_signatories(full_name,position) values('Test','Captain');set role authenticated`);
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
    with items as (insert into document_requests(request_source,full_name,address,contact_number,purpose,type_id,document_type,fee_amount,payment_method)
      select 'walk_in','Test','Office','09123456789','Demo','${kind}','Clearance',100,'cash' from generate_series(1,502) returning id)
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
