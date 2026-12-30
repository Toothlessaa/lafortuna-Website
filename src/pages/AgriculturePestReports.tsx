import { useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { PestReport } from '../types';

const SEVERITY_STYLES: Record<string, string> = {
  Mild: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  Moderate: 'bg-amber-50 text-amber-800 ring-amber-200',
  Severe: 'bg-orange-50 text-orange-800 ring-orange-200',
  Critical: 'bg-red-50 text-red-800 ring-red-200',
};

const STATUS_STYLES: Record<string, string> = {
  Reported: 'bg-red-50 text-red-800 ring-red-200',
  Assessed: 'bg-amber-50 text-amber-800 ring-amber-200',
  Treated: 'bg-sky-50 text-sky-800 ring-sky-200',
  Resolved: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
};

const STATUS_STEPS = ['Reported', 'Assessed', 'Treated', 'Resolved'] as const;

export default function AgriculturePestReports() {
  const [reports, setReports] = useState<PestReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<PestReport | null>(null);
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState<string | null>(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    void load();
  }, []);

  useRealtime('pest_reports', useCallback(() => { void load(); }, []));

  async function load() {
    if (!supabase) return;
    setLoading(true);
    const { data, error: fetchError } = await supabase
      .from('pest_reports')
      .select('*, farms(name, location)')
      .order('created_at', { ascending: false })
      .limit(100);
    if (fetchError) setError(fetchError.message);
    setReports((data ?? []) as unknown as PestReport[]);
    setLoading(false);
  }

  async function updateStatus(item: PestReport, newStatus: string) {
    if (!supabase) return;
    setUpdatingId(item.id);
    const payload: Record<string, string | null> = {
      status: newStatus,
      updated_at: new Date().toISOString(),
    };
    if (resolutionNotes) {
      payload.resolution_notes = resolutionNotes;
    }
    const { error: updErr } = await supabase.from('pest_reports').update(payload).eq('id', item.id);
    setUpdatingId(null);
    if (updErr) { setError(updErr.message); return; }
    setNotice(`Status updated to "${newStatus}".`);
    setResolutionNotes('');
    setExpanded(null);
    await load();
  }

  async function remove() {
    if (!supabase || !deleteTarget) return;
    const { error: delErr } = await supabase.from('pest_reports').delete().eq('id', deleteTarget.id);
    if (delErr) { setError(delErr.message); return; }
    setDeleteTarget(null);
    setReports((items) => items.filter((r) => r.id !== deleteTarget.id));
    setNotice('Pest report deleted.');
  }

  const filtered = search
    ? reports.filter((r) =>
        r.reporter_name.toLowerCase().includes(search.toLowerCase()) ||
        r.pest_name.toLowerCase().includes(search.toLowerCase()) ||
        r.crop_affected.toLowerCase().includes(search.toLowerCase())
      )
    : reports;

  function getNextStatus(current: string): string | null {
    const idx = STATUS_STEPS.indexOf(current as (typeof STATUS_STEPS)[number]);
    return idx >= 0 && idx < STATUS_STEPS.length - 1 ? STATUS_STEPS[idx + 1] : null;
  }

  function handleExpand(id: string | null) {
    setExpanded(id);
    setResolutionNotes('');
  }

  return (
    <AdminPageShell title="Pest Reports">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}

      <section className="card grid gap-4">
        <h2 className="text-xl font-black">Pest Reports ({reports.length})</h2>
        <input type="search" placeholder="Search by reporter, pest, or crop..." value={search} onChange={(e) => setSearch(e.target.value)} className="input" />
        {loading ? <LoadingSpinner label="Loading pest reports" /> : filtered.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-600">{search ? 'No reports match your search.' : 'No pest reports yet.'}</p>
        ) : (
          <div className="grid gap-3">
            {filtered.map((item) => {
              const farm = (item as unknown as { farms: { name: string | null; location: string } | null }).farms;
              const next = getNextStatus(item.status);
              const isExpanded = expanded === item.id;
              return (
                <div key={item.id} className="rounded-xl border border-[var(--border-line)] bg-[var(--surface-subtle)]">
                  <button
                    type="button"
                    onClick={() => handleExpand(isExpanded ? null : item.id)}
                    className="flex w-full flex-wrap items-start gap-3 p-3 text-left sm:flex-nowrap"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-slate-950">{item.reporter_name}</p>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.14em] ring-1 ${SEVERITY_STYLES[item.severity] ?? ''}`}>{item.severity}</span>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.14em] ring-1 ${STATUS_STYLES[item.status] ?? ''}`}>{item.status}</span>
                      </div>
                      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span>Pest: {item.pest_name}</span>
                        <span>Crop: {item.crop_affected}</span>
                        <span>Farm: {farm?.name || farm?.location || item.farm_location}</span>
                      </div>
                    </div>
                    <svg aria-hidden="true" className={`mt-1 h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M19 9l-7 7-7-7" /></svg>
                  </button>
                  {isExpanded ? (
                    <div className="grid gap-3 border-t border-[var(--border-line)] p-3">
                      <p className="text-sm text-slate-600">{item.description}</p>
                      {item.photo_url ? (
                        <img src={item.photo_url} alt="Pest report photo" className="max-h-48 rounded-lg object-cover" />
                      ) : null}
                      {item.resolution_notes ? (
                        <div className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
                          <p className="text-[10px] font-black uppercase tracking-[0.14em]">Resolution Notes</p>
                          <p className="mt-1">{item.resolution_notes}</p>
                        </div>
                      ) : null}
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>Contact: {item.contact_number || 'N/A'}</span>
                        {item.area_affected_hectares ? <span>{item.area_affected_hectares} ha affected</span> : null}
                      </div>
                      {next ? (
                        <div className="grid gap-2 rounded-lg bg-slate-50 p-3">
                          <textarea
                            placeholder="Resolution notes (optional)..."
                            rows={2}
                            value={resolutionNotes}
                            onChange={(e) => setResolutionNotes(e.target.value)}
                            className="input"
                          />
                          <button
                            type="button"
                            disabled={updatingId === item.id}
                            onClick={() => updateStatus(item, next)}
                            className="inline-flex min-h-9 items-center justify-center rounded-lg bg-[var(--civic-blue)] px-4 text-xs font-black text-white transition-colors duration-200 hover:bg-[var(--civic-teal)] disabled:bg-slate-400"
                          >
                            {updatingId === item.id ? 'Updating...' : `Mark as ${next}`}
                          </button>
                        </div>
                      ) : null}
                      <div className="flex justify-end">
                        <button type="button" onClick={() => setDeleteTarget(item)} className="rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-700 transition-colors duration-200 hover:bg-red-100">Delete Report</button>
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete Pest Report?" message={`Remove report from ${deleteTarget?.reporter_name ?? 'this reporter'}? This cannot be undone.`} confirmLabel="Delete" onCancel={() => setDeleteTarget(null)} onConfirm={remove} />
    </AdminPageShell>
  );
}
