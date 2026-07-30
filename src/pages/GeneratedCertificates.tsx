import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import { useRealtime } from '../lib/useRealtime';
import { supabase } from '../lib/supabaseClient';
import { getGeneratedFileUrl } from '../lib/certificateGenerator';
import type { GeneratedCertificate, CertificateType } from '../types';

export default function GeneratedCertificates() {
  const navigate = useNavigate();
  const [certs, setCerts] = useState<GeneratedCertificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [search, setSearch] = useState('');
  const [certTypes, setCertTypes] = useState<CertificateType[]>([]);
  const [confirmRevoke, setConfirmRevoke] = useState<GeneratedCertificate | null>(null);
  const [revokeReason, setRevokeReason] = useState('');
  const [revoking, setRevoking] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [comfirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [statsLoading, setStatsLoading] = useState(true);
  const [typeStats, setTypeStats] = useState<{ id: string; name: string; count: number; revenue: number }[]>([]);
  const [totalIssued, setTotalIssued] = useState(0);
  const [totalRevenue, setTotalRevenue] = useState(0);

  useEffect(() => { loadData(); }, []);

  useRealtime('generated_certificates', useCallback(() => { void loadData(); }, []));

  async function loadData() {
    if (!supabase) return;
    setLoading(true);
    const [certsRes, typesRes] = await Promise.all([
      supabase.from('generated_certificates').select('*, certificate_types(id, name)').order('created_at', { ascending: false }).limit(200),
      supabase.from('certificate_types').select('*').order('sort_order', { ascending: true }),
    ]);
    if (certsRes.error) setError(certsRes.error.message);
    if (typesRes.error) setError(typesRes.error.message);
    setCerts((certsRes.data as GeneratedCertificate[]) || []);
    setCertTypes((typesRes.data as CertificateType[]) || []);
    setLoading(false);
    void loadStats();
  }

  async function loadStats() {
    if (!supabase) return;
    setStatsLoading(true);
    try {
      const { count } = await supabase
        .from('generated_certificates')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'issued');

      const PAGE_SIZE = 1000;
      const pages = Math.ceil((count || 0) / PAGE_SIZE);
      const promises = [];
      for (let i = 0; i < pages; i++) {
        promises.push(
          supabase
            .from('generated_certificates')
            .select('certificate_type_id, document_fee')
            .eq('status', 'issued')
            .range(i * PAGE_SIZE, (i + 1) * PAGE_SIZE - 1),
        );
      }

      const results = await Promise.all(promises);
      const typeMap = new Map<string, { count: number; revenue: number }>();

      for (const { data, error } of results) {
        if (error) console.warn('loadStats query error:', error);
        if (!data) continue;
        for (const row of data) {
          const tid = row.certificate_type_id;
          if (!tid) continue;
          const entry = typeMap.get(tid) || { count: 0, revenue: 0 };
          entry.count++;
          entry.revenue += row.document_fee || 0;
          typeMap.set(tid, entry);
        }
      }

      const typeList = certTypes
        .filter((ct) => typeMap.has(ct.id))
        .map((ct) => {
          const s = typeMap.get(ct.id)!;
          return { id: ct.id, name: ct.name, count: s.count, revenue: s.revenue };
        })
        .sort((a, b) => b.count - a.count);

      const totalC = typeList.reduce((s, t) => s + t.count, 0);
      const totalR = typeList.reduce((s, t) => s + t.revenue, 0);

      setTypeStats(typeList);
      setTotalIssued(totalC);
      setTotalRevenue(totalR);
    } catch (err) {
      console.warn('loadStats exception:', err);
    }
    setStatsLoading(false);
  }

  async function openFile(cert: GeneratedCertificate, fileType: 'pdf' | 'docx') {
    if (!supabase) return;
    try {
      const path = fileType === 'pdf' ? cert.pdf_storage_path : cert.docx_storage_path;
      if (!path) { setError('File not available.'); return; }
      const url = await getGeneratedFileUrl('certificates-generated', path);
      window.open(url, '_blank');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to open file.');
    }
  }

  async function handleRevoke() {
    if (!supabase || !confirmRevoke) return;
    setRevoking(true);
    const { error: revokeErr } = await supabase
      .from('generated_certificates')
      .update({
        status: 'revoked',
        revoked_at: new Date().toISOString(),
        revoked_by: (await supabase.auth.getSession()).data.session?.user.id,
        revocation_reason: revokeReason,
      })
      .eq('id', confirmRevoke.id);

    if (revokeErr) { setError(revokeErr.message); setRevoking(false); return; }

    await supabase.from('certificate_audit_logs').insert({
      action: 'certificate_revoked',
      entity_type: 'certificate',
      entity_id: confirmRevoke.id,
      new_values: { reason: revokeReason },
    });

    setRevokeReason('');
    setConfirmRevoke(null);
    setRevoking(false);
    await loadData();
  }

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  function toggleSelectAll() {
    if (selectedIds.size === filtered.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map((c) => c.id)));
    }
  }

  async function handleBulkDelete() {
    if (!supabase || selectedIds.size === 0) return;
    setDeleting(true);
    const ids = Array.from(selectedIds);
    const { error: delErr } = await supabase
      .from('generated_certificates')
      .delete()
      .in('id', ids);
    if (delErr) { setError(delErr.message); setDeleting(false); return; }
    setSelectedIds(new Set());
    setConfirmDelete(false);
    setDeleting(false);
    await loadData();
  }

  const filtered = certs.filter((c) => {
    if (filterType && c.certificate_type_id !== filterType) return false;
    if (filterStatus && c.status !== filterStatus) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        c.certificate_number.toLowerCase().includes(q) ||
        c.requestor_name.toLowerCase().includes(q) ||
        (c.purpose && c.purpose.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <AdminPageShell title="Generated Certificates">
      {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-800">{error}</div>}

      <div className="mb-6 flex flex-wrap gap-3">
        <input
          type="text"
          placeholder="Search by number, name, or purpose..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="min-w-[240px] rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
        />
        <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium">
          <option value="">All Types</option>
          {certTypes.map((ct) => (
            <option key={ct.id} value={ct.id}>{ct.name}</option>
          ))}
        </select>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium">
          <option value="">All Statuses</option>
          <option value="issued">Issued</option>
          <option value="revoked">Revoked</option>
          <option value="cancelled">Cancelled</option>
          <option value="replaced">Replaced</option>
          <option value="expired">Expired</option>
        </select>
      </div>

      {!statsLoading && (
        <div className="mb-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="mb-3 text-sm font-black uppercase tracking-wider text-slate-500">Certificate Summary</h3>
          <div className="mb-4 flex flex-wrap gap-6">
            <div>
              <span className="text-xs font-bold text-slate-400">Total Issued</span>
              <p className="text-2xl font-black text-slate-900">{totalIssued.toLocaleString()}</p>
            </div>
            <div>
              <span className="text-xs font-bold text-slate-400">Total Revenue</span>
              <p className="text-2xl font-black text-emerald-700">₱{totalRevenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
            </div>
          </div>
          {typeStats.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="pb-2 font-bold text-slate-500">Type</th>
                    <th className="pb-2 font-bold text-slate-500">Count</th>
                    <th className="pb-2 font-bold text-slate-500">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {typeStats.map((t) => (
                    <tr key={t.id} className="border-b border-slate-50">
                      <td className="py-2 font-semibold text-slate-800">{t.name}</td>
                      <td className="py-2 font-bold text-slate-900">{t.count.toLocaleString()}</td>
                      <td className="py-2 font-bold text-emerald-700">₱{t.revenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {loading ? (
        <LoadingSpinner variant="page" label="Loading certificates" />
      ) : filtered.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-10 text-center">
          <p className="text-sm font-bold text-slate-500">
            {certs.length === 0 ? 'No certificates have been generated yet.' : 'No certificates match your filters.'}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          {selectedIds.size > 0 && (
            <div className="flex items-center gap-3 border-b border-slate-200 bg-emerald-50 px-4 py-3">
              <span className="text-sm font-bold text-emerald-800">{selectedIds.size} selected</span>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="rounded-lg bg-red-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-800"
              >
                Delete Selected
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds(new Set())}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                Clear Selection
              </button>
            </div>
          )}
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50">
              <tr>
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={filtered.length > 0 && selectedIds.size === filtered.length}
                    onChange={toggleSelectAll}
                    className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                </th>
                <th className="px-4 py-3 text-xs font-black uppercase tracking-wider text-slate-500">Certificate No.</th>
                <th className="px-4 py-3 text-xs font-black uppercase tracking-wider text-slate-500">Requestor</th>
                <th className="px-4 py-3 text-xs font-black uppercase tracking-wider text-slate-500">Type</th>
                <th className="px-4 py-3 text-xs font-black uppercase tracking-wider text-slate-500">Issue Date</th>
                <th className="px-4 py-3 text-xs font-black uppercase tracking-wider text-slate-500">Signatory</th>
                <th className="px-4 py-3 text-xs font-black uppercase tracking-wider text-slate-500">Status</th>
                <th className="px-4 py-3 text-xs font-black uppercase tracking-wider text-slate-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((cert) => (
                <tr key={cert.id} className={`hover:bg-slate-50 ${selectedIds.has(cert.id) ? 'bg-emerald-50/50' : ''}`}>
                  <td className="px-4 py-3">
                    <input
                      type="checkbox"
                      checked={selectedIds.has(cert.id)}
                      onChange={() => toggleSelect(cert.id)}
                      className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                  </td>
                  <td className="px-4 py-3 font-mono text-xs font-bold text-slate-900">{cert.certificate_number}</td>
                  <td className="px-4 py-3 font-bold text-slate-900">{cert.requestor_name}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{cert.certificate_types?.name || 'Unknown'}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{new Date(cert.issue_date).toLocaleDateString()}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{cert.signatory_name}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      cert.status === 'issued' ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200' :
                      cert.status === 'revoked' ? 'bg-red-50 text-red-800 ring-1 ring-red-200' :
                      'bg-slate-100 text-slate-700 ring-1 ring-slate-200'
                    }`}>
                      {cert.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1.5">
                      <button type="button" onClick={() => navigate(`/admin/certificates/${cert.id}`)} className="rounded-lg border border-slate-200 px-2.5 py-1 text-[10px] font-bold text-slate-600 hover:bg-slate-100">View</button>
                      <button type="button" onClick={() => openFile(cert, 'pdf')} className="rounded-lg border border-slate-200 px-2.5 py-1 text-[10px] font-bold text-slate-600 hover:bg-slate-100">PDF</button>
                      {cert.status === 'issued' && (
                        <button type="button" onClick={() => setConfirmRevoke(cert)} className="rounded-lg border border-red-200 px-2.5 py-1 text-[10px] font-bold text-red-600 hover:bg-red-50">Revoke</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmRevoke)}
        title={`Revoke ${confirmRevoke?.certificate_number || ''}`}
        message="This action cannot be undone. The certificate will be marked as revoked."
        confirmLabel="Revoke Certificate"
        onCancel={() => { setConfirmRevoke(null); setRevokeReason(''); }}
        onConfirm={handleRevoke}
      />

      {confirmRevoke && (
        <div className="fixed inset-0 z-[81] grid place-items-center bg-slate-950/50 px-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h3 className="font-serif text-lg font-bold text-slate-950">Revocation Reason</h3>
            <textarea
              className="mt-3 w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm"
              rows={3}
              placeholder="Enter reason for revocation..."
              value={revokeReason}
              onChange={(e) => setRevokeReason(e.target.value)}
            />
            <div className="mt-4 flex justify-end gap-3">
              <button type="button" onClick={() => { setConfirmRevoke(null); setRevokeReason(''); }} className="btn-secondary">Cancel</button>
              <button type="button" onClick={handleRevoke} disabled={revoking} className="inline-flex min-h-11 items-center justify-center rounded-lg bg-red-700 px-5 py-3 text-sm font-bold text-white hover:bg-red-800 disabled:opacity-50">
                {revoking ? 'Revoking...' : 'Revoke'}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={comfirmDelete}
        title="Delete Certificates"
        message={`Are you sure you want to delete ${selectedIds.size} certificate(s)? This action cannot be undone.`}
        confirmLabel={deleting ? 'Deleting...' : 'Delete'}
        onCancel={() => { setConfirmDelete(false); }}
        onConfirm={handleBulkDelete}
      />
    </AdminPageShell>
  );
}
