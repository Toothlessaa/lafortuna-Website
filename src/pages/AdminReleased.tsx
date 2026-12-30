import { useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import { supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { DocumentRequest } from '../types';

export default function AdminReleased() {
  const [released, setReleased] = useState<DocumentRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);

  useEffect(() => {
    void loadReleased();
  }, [page]);

  useRealtime('document_requests', useCallback(() => { void loadReleased(); }, [page]));

  async function loadReleased() {
    if (!supabase) return;
    setLoading(true);
    const { data, count, error: fetchError } = await supabase
      .from('document_requests')
      .select('*', {count:'exact'})
      .eq('status', 'Released')
      .order('created_at', { ascending: false })
      .order('id')
      .range(page*50,page*50+49);
    setTotal(count ?? 0);
    if (fetchError) setError(fetchError.message);
    setReleased((data ?? []) as DocumentRequest[]);
    setLoading(false);
  }

  const filtered = released.filter((item) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      item.full_name.toLowerCase().includes(q) ||
      item.document_type.toLowerCase().includes(q) ||
      item.contact_number.includes(q) ||
      item.purpose.toLowerCase().includes(q)
    );
  });

  return (
    <AdminPageShell title="Released Documents">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      <section className="card overflow-x-auto">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-black">Released Records</h2>
            <p className="mt-1 text-sm text-slate-600">
              {total} released document{total === 1 ? '' : 's'} total · Page {page+1}
              {filtered.length < released.length ? ` · ${filtered.length} match${filtered.length === 1 ? '' : 'es'} your search` : ''}
            </p>
          </div>
          <label className="grid gap-1 text-xs font-black uppercase tracking-[0.16em] text-slate-500">
            <span>Filter this page by name, document, or purpose</span>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Type to filter..."
              className="input min-h-11 w-full min-w-[240px] py-2 text-sm normal-case tracking-normal"
            />
          </label>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading released documents" />
        ) : filtered.length === 0 ? (
          <div className="mt-8 grid gap-2 py-10 text-center">
            <p className="text-base font-black text-slate-950">
              {search ? 'No records match your search' : 'No released documents yet'}
            </p>
            <p className="text-sm text-slate-600">
              {search ? 'Try a different name or keyword.' : 'Documents marked as Released will appear here.'}
            </p>
          </div>
        ) : (
          <table className="mt-4 w-full min-w-[800px] text-left text-sm">
            <thead className="bg-slate-50 text-slate-700">
              <tr>
                <th className="p-3">Resident</th>
                <th className="p-3">Document</th>
                <th className="p-3">Purpose</th>
                <th className="p-3">Payment</th>
                <th className="p-3">Status</th>
                <th className="p-3">Requested</th>
                <th className="p-3">ID</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.id} className="border-t align-top">
                  <td className="p-3 font-bold">
                    {item.full_name}
                    <span className="block font-normal text-slate-500">{item.contact_number}</span>
                  </td>
                  <td className="p-3">{item.document_type}</td>
                  <td className="p-3 max-w-[200px] truncate" title={item.purpose}>{item.purpose}</td>
                  <td className="p-3 whitespace-nowrap">
                    {item.fee_amount ? (
                      <span className="text-xs">PHP {item.fee_amount.toFixed(2)}</span>
                    ) : (
                      <span className="text-xs text-slate-500">Free</span>
                    )}
                    <br />
                    {item.fee_amount > 0 && <StatusBadge kind="payment" status="paid" />}
                  </td>
                  <td className="p-3">
                    <StatusBadge status={item.status} />
                  </td>
                  <td className="p-3 whitespace-nowrap text-slate-600">
                    {new Date(item.created_at).toLocaleDateString()}
                  </td>
                  <td className="p-3 text-xs text-slate-500">
                    {item.id.slice(0, 8)}...
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <div className="mt-4 flex gap-3">
          <button className="btn-secondary" disabled={!page} onClick={()=>setPage(page-1)}>Previous</button>
          <button className="btn-secondary" disabled={(page+1)*50>=total} onClick={()=>setPage(page+1)}>Next</button>
        </div>
      </section>
    </AdminPageShell>
  );
}
