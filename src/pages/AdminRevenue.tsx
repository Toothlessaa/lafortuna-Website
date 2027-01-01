import { useEffect, useState, type FormEvent } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import { fetchDocumentTypes, supabase } from '../lib/supabaseClient';
import LoadingSpinner from '../components/LoadingSpinner';

type Due = { id: string; full_name: string; document_type: string; fee_amount: number; receipt_no: string | null };
type Receipt = { id: string; receipt_no: string | null; method?: string; amount: number; collected_at: string; document_type: string; request_id: string };
function methodLabel(method?: string) {
  return method === 'gcash' ? 'GCash' : method === 'landbank' ? 'LANDBANK' : 'Cash';
}
type Report = { count: number; total: number; rows: Receipt[] };
const money = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });
const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Manila' }).format(new Date());
const filterLabel = 'grid gap-1 text-xs font-black uppercase tracking-[0.16em] text-slate-500';
const filterInput = 'input min-h-11 py-2 text-sm normal-case tracking-normal';

function SummaryCard({ label, value, color }: { label: string; value: string; color: 'emerald' | 'blue' | 'sky' | 'amber' }) {
  const colors = {
    emerald: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    blue: 'border-blue-200 bg-blue-50 text-blue-800',
    sky: 'border-sky-200 bg-sky-50 text-sky-800',
    amber: 'border-amber-200 bg-amber-50 text-amber-800',
  };
  return <div className={`rounded-2xl border p-4 shadow-sm ${colors[color]}`}>
    <div className="flex items-center gap-2">
      <span className="h-2 w-2 rounded-full bg-current" />
      <p className="text-[11px] font-black uppercase tracking-[0.16em]">{label}</p>
    </div>
    <p className="mt-2 text-2xl font-black">{value}</p>
  </div>;
}

export default function AdminRevenue() {
  const [queue, setQueue] = useState<Due[]>([]);
  const [report, setReport] = useState<Report>();
  const [from, setFrom] = useState(today.slice(0,8) + '01');
  const [to, setTo] = useState(today);
  const [offset, setOffset] = useState(0);
  const [queuePage, setQueuePage] = useState(0);
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [types, setTypes] = useState<string[]>([]);
  const [type, setType] = useState('');
  const [pending, setPending] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => { void fetchDocumentTypes().then(items => setTypes(items.map(t => t.name))); }, []);
  useEffect(() => {
    if (!supabase) return;
    let current = true;
    void Promise.all([
      supabase.rpc('cash_queue').range(queuePage*20,queuePage*20+20),
      supabase.rpc('cash_queue', {}, {count:'exact',head:true}).is('receipt_no', null),
    ]).then(([q, count]) => {
      if (!current) return;
      if (q.error) setError(q.error.message);
      setQueue(q.data ?? []);
      setPending(count.count);
    });
    return () => { current = false; };
  }, [queuePage,revision]);
  useEffect(() => {
    if (!supabase) return;
    let current = true;
    setReport(undefined);
    setLoading(true);
    void supabase.rpc('cash_report',{p_from:from || '0001-01-01',p_to:to || today,p_offset:offset,p_type:type || null}).then(result => {
      if (!current) return;
      setLoading(false);
      if (result.error) setError(result.error.message);
      else setReport(result.data);
    });
    return () => { current = false; };
  }, [from,to,offset,type,revision]);

  async function record(e: FormEvent<HTMLFormElement>, item: Due) {
    e.preventDefault();
    if (!supabase || busy) return;
    const form = new FormData(e.currentTarget);
    if (!window.confirm(item.receipt_no ? `Void receipt ${item.receipt_no}?` : `Confirm ${money.format(item.fee_amount)} received in cash from ${item.full_name}?`)) return;
    setBusy(true);
    const { error } = item.receipt_no
      ? await supabase.rpc('void_cash',{p_request:item.id,p_receipt:item.receipt_no,p_reason:form.get('reason')})
      : await supabase.rpc('collect_cash',{p_request:item.id,p_amount:item.fee_amount,p_receipt:form.get('receipt')});
    setBusy(false);
    if (error) setError(error.message); else setRevision(n => n+1);
  }

  async function download() {
    if (!supabase || !report) return;
    const lines = ['Collected,Method,Receipt,Document,Amount (PHP),Request'];
    for (let i=0; i<report.count; i+=50) {
      const {data,error} = await supabase.rpc('cash_report',{p_from:from || '0001-01-01',p_to:to || today,p_offset:i,p_type:type || null});
      if (error || data.count!==report.count || data.total!==report.total) return setError('Report changed or unavailable. Refresh and retry.');
      for (const row of data.rows as Receipt[]) {
        const name = row.document_type.replace(/^[\s=+@-]+/,'').replaceAll('"','""');
        lines.push(`${row.collected_at},${methodLabel(row.method)},${row.receipt_no ?? ''},"${name}",${row.amount.toFixed(2)},${row.request_id}`);
      }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([lines.join('\r\n')], {type:'text/csv'}));
    a.download = `cash-${from}-${to}.csv`; a.click(); URL.revokeObjectURL(a.href);
  }

  return <AdminPageShell title="Revenue Report">
      {error && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p>}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard label="Total Revenue" value={report ? money.format(report.total) : '—'} color="emerald" />
        <SummaryCard label="Paid Requests" value={report ? String(report.count) : '—'} color="blue" />
        <SummaryCard label="Average Fee" value={report ? money.format(report.count ? report.total / report.count : 0) : '—'} color="sky" />
        <SummaryCard label="Awaiting Cash Payment" value={pending === null ? '—' : String(pending)} color="amber" />
      </section>
      <section className="card mt-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-black">Filter Paid Requests</h2>
            <p className="mt-1 text-sm text-slate-600">{report ? `${report.rows.length} of ${report.count} paid requests shown` : 'Cash collections'} · Manila time</p>
          </div>
          <button type="button" onClick={download} disabled={!report?.count} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--civic-blue)] px-4 py-2 text-sm font-black text-white hover:bg-[var(--civic-teal)] disabled:bg-slate-400">Export CSV</button>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4" onChange={() => {setError('');setOffset(0);}}>
          <label className={filterLabel}>From<input className={filterInput} type="date" value={from} onChange={e=>setFrom(e.target.value)} /></label>
          <label className={filterLabel}>To<input className={filterInput} type="date" value={to} onChange={e=>setTo(e.target.value)} /></label>
          <label className={filterLabel}>Document type<select className={filterInput} value={type} onChange={e=>setType(e.target.value)}>
            <option value="">All</option>{types.map(t => <option key={t}>{t}</option>)}
          </select></label>
          <label className={filterLabel}>Payment methods<select className={filterInput} disabled><option>Cash · GCash · LANDBANK</option></select></label>
        </div>
      </section>
      <section className="card mt-4 grid gap-4 overflow-x-auto">
        {loading ? <LoadingSpinner label="Loading revenue data" /> : !report?.count ? <div className="grid gap-2 py-10 text-center">
          <p className="text-base font-black text-slate-950">No paid requests match the selected filters</p>
          <p className="text-sm text-slate-600">Try adjusting the date range or clearing filters.</p>
        </div> : <>
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-slate-700"><tr>{['Date','Request','Document','Fee','Method','OR'].map(h => <th key={h} className="p-2 sm:p-3">{h}</th>)}</tr></thead>
            <tbody>{report.rows.map(r=><tr className="border-t align-top" key={r.id}>
              <td className="whitespace-nowrap p-2 text-slate-600 sm:p-3">{new Date(r.collected_at).toLocaleString('en-PH',{timeZone:'Asia/Manila'})}</td>
              <td className="p-2 font-mono sm:p-3" title={r.request_id}>{r.request_id.slice(0,8)}</td>
              <td className="p-2 sm:p-3">{r.document_type}</td><td className="whitespace-nowrap p-2 font-black sm:p-3">{money.format(r.amount)}</td>
              <td className="p-2 sm:p-3">{methodLabel(r.method)}</td><td className="p-2 sm:p-3">{r.receipt_no ? <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">{r.receipt_no}</span> : <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-bold text-sky-800">Online</span>}</td>
            </tr>)}</tbody>
          </table>
          {report.count > 50 && <div className="flex gap-4"><button className="btn-secondary" disabled={!offset} onClick={()=>setOffset(offset-50)}>Previous</button><button className="btn-secondary" disabled={offset+50>=report.count} onClick={()=>setOffset(offset+50)}>Next</button></div>}
        </>}
      </section>
      <section className="card mt-4 grid gap-4">
        <div className="flex items-center justify-between"><h2 className="text-xl font-bold">Processing at the office</h2><button className="btn-secondary" onClick={() => setRevision(n=>n+1)}>Refresh</button></div>
        {!queue.length && <p>No fee-bearing requests in processing.</p>}
        {queue.slice(0,20).map(r => <form key={r.id+(r.receipt_no ?? '')} className="flex flex-wrap items-center gap-3 border-t pt-3" onSubmit={e=>record(e,r)}>
          <div className="mr-auto"><strong>{r.full_name} · {money.format(r.fee_amount)}</strong><p>{r.document_type} · {r.id.slice(0,8)}</p></div>
          {r.receipt_no ? <><span>OR {r.receipt_no}</span><input className="input max-w-xs" required minLength={3} name="reason" placeholder="Reason for void" /></> : <input className="input max-w-xs" name="receipt" required maxLength={40} placeholder="Official receipt number" />}
          <button disabled={busy} className={r.receipt_no ? 'text-red-700' : 'btn-primary'}>{r.receipt_no ? 'Void receipt' : 'Record cash'}</button>
        </form>)}
        {(queuePage > 0 || queue.length > 20) && <div className="flex gap-3"><button className="btn-secondary" disabled={!queuePage} onClick={()=>setQueuePage(queuePage-1)}>Previous</button><button className="btn-secondary" disabled={queue.length<=20} onClick={()=>setQueuePage(queuePage+1)}>Next</button></div>}
      </section>
  </AdminPageShell>;
}
