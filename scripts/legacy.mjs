import pg from 'pg';

// Identifiers come exclusively from this allowlist. All record values are bound separately.
const direct = [
  'households','residents','announcements','officials','ordinances','projects','achievements','medicines',
  'contact_messages','agricultural_posts','farmers','farms','planting_seasons','pest_reports','planting_calendar',
  'crop_information','disease_knowledge_base','distribution_programs','distribution_beneficiaries','success_stories',
  'agricultural_documents','agricultural_alerts','agricultural_products',
];
// Don't guess old Auth/Storage IDs, payment methods, request links or certificate type mappings.
const archive = ['document_requests','generated_certificates','certificate_signatories','certificate_types',
  'certificate_templates','certificate_template_versions','document_fees','barangay_stats'];

export async function importLegacy(source,target) {
  const done = await target.query(`select to_regclass('lf_private.v1_archive') as prior`);
  if (done.rows[0].prior) throw Error('Legacy import already completed');
  await target.query(`create table lf_private.v1_archive(source_table text not null, row_data jsonb not null)`);
  const {rows} = await source.query(`select tablename from pg_tables where schemaname='public'`);
  const available = new Set(rows.map(r=>r.tablename));
  if (!available.has('document_requests') || !available.has('document_types')) throw Error('Expected a La Fortuna V1 database');
  for (const table of [...direct,'document_types',...archive]) {
    if (!available.has(table)) { console.log(`${table}: absent in source`); continue; }
    const relation = `public.${pg.escapeIdentifier(table)}`;
    const archived = archive.includes(table);
    let copied = 0;
    const omit = ['valid_id_url','proof_of_payment_url','or_image_url','verification_token'];
    await source.query(`declare transfer no scroll cursor for select (to_jsonb(v) - $1::text[])::text as payload from ${relation} v`,[omit]);
    while (true) {
      const batch = await source.query('fetch forward 250 from transfer');
      if (!batch.rows.length) break;
      const data = `[${batch.rows.map(row=>row.payload).join(',')}]`;
      let result;
      if (archived) {
        result = await target.query(`insert into lf_private.v1_archive select $2,value from jsonb_array_elements($1::jsonb)`,[data,table]);
      } else if (table==='document_types') {
        result = await target.query(`insert into public.document_types(name,is_paid,default_fee,sort_order)
          select name,is_paid,default_fee,sort_order from jsonb_populate_recordset(null::public.document_types,$1::jsonb)
          on conflict(name) do update set is_paid=excluded.is_paid,default_fee=excluded.default_fee,sort_order=excluded.sort_order`,[data]);
      } else {
        result = await target.query(`insert into ${relation} select * from jsonb_populate_recordset(null::${relation},$1::jsonb)`,[data]);
      }
      if (result.rowCount!==batch.rows.length) throw Error(`Count mismatch for ${table}`);
      copied+=result.rowCount;
    }
    await source.query('close transfer');
    if (table==='households' || table==='residents') {
      const {rows:[{next}]}=await target.query(`select coalesce(max(id),0)+1 as next from ${relation}`);
      if (!/^\d+$/.test(String(next))) throw Error('Invalid identity value');
      await target.query(`alter table ${relation} alter column id restart with ${next}`);
    }
    console.log(`${table}: ${copied} ${archived?'archived':'mapped'}`);
  }
}
