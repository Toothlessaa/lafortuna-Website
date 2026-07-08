/*
import { useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { PurokMember, PurokClearance } from '../types';

type ClearanceWithMember = PurokClearance & { purok_members: PurokMember };

export default function PurokClearances() {
  const [readyMembers, setReadyMembers] = useState<PurokMember[]>([]);
  const [clearances, setClearances] = useState<ClearanceWithMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirmTarget, setConfirmTarget] = useState<PurokMember | null>(null);
  const [issuing, setIssuing] = useState(false);
  const [activeTab, setActiveTab] = useState<'ready' | 'active'>('ready');

  useEffect(() => {
    void load();
  }, []);

  useRealtime('purok_members', useCallback(() => { void load(); }, []));
  useRealtime('purok_clearances', useCallback(() => { void load(); }, []));

  async function load() {
    if (!supabase) return;
    setLoading(true);
    setError('');

    const [membersRes, clearancesRes, unpaidRes] = await Promise.all([
      supabase.from('purok_members').select('*, puroks(name)').eq('is_active', true).limit(200),
      supabase.from('purok_clearances').select('*, purok_members(*)').eq('status', 'active').limit(200),
      supabase.from('purok_attendance').select('member_id').eq('attended', false).eq('penalty_paid', false),
    ]);

    if (membersRes.error) setError(membersRes.error.message);
    if (clearancesRes.error) setError(clearancesRes.error.message);
    if (unpaidRes.error) setError(unpaidRes.error.message);

    const allMembers = (membersRes.data ?? []) as PurokMember[];
    const activeClearances = (clearancesRes.data ?? []) as ClearanceWithMember[];
    const unpaidIds = new Set((unpaidRes.data ?? []).map((a: { member_id: string }) => a.member_id));
    const clearanceMemberIds = new Set(activeClearances.map((c) => c.member_id));

    setClearances(activeClearances);
    setReadyMembers(allMembers.filter((m) => !clearanceMemberIds.has(m.id) && !unpaidIds.has(m.id)));
    setLoading(false);
  }

  async function issueClearance() {
    if (!supabase || !confirmTarget) return;
    setIssuing(true);
    setError('');

    const clearanceNumber = `PC-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const validUntil = new Date();
    validUntil.setFullYear(validUntil.getFullYear() + 1);

    const { error: insertError } = await supabase.from('purok_clearances').insert({
      member_id: confirmTarget.id,
      clearance_number: clearanceNumber,
      issued_date: new Date().toISOString().slice(0, 10),
      valid_until: validUntil.toISOString().slice(0, 10),
      status: 'active',
    });

    setIssuing(false);
    if (insertError) {
      setError(insertError.message);
      return;
    }

    setNotice(`Clearance issued to ${confirmTarget.full_name}: ${clearanceNumber}`);
    setConfirmTarget(null);
    await load();
  }

  function daysRemaining(validUntil: string): number {
    const diff = new Date(validUntil).getTime() - Date.now();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  }

  const tabs = [
    { key: 'ready' as const, label: 'Ready for Clearance', count: readyMembers.length },
    { key: 'active' as const, label: 'Active Clearances', count: clearances.length },
  ];

  return (
    <AdminPageShell title="Purok Clearances">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}

      <div className="-mx-1 flex flex-wrap gap-1.5 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Clearance sections">
        {tabs.map((t) => {
          const active = activeTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(t.key)}
              className={`inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-xs font-black transition-colors duration-200 ${
                active
                  ? 'border-[var(--civic-blue)] bg-sky-50 text-[var(--civic-blue)] ring-2 ring-[var(--civic-blue)]/20'
                  : 'border-[var(--border-line)] bg-white text-slate-700 hover:border-[var(--civic-blue)] hover:text-[var(--civic-blue)]'
              }`}
            >
              <span>{t.label}</span>
              <span className={`inline-flex min-w-[1.5rem] justify-center rounded-full px-1.5 text-[10px] font-black ${active ? 'bg-[var(--civic-blue)] text-white' : 'bg-slate-100 text-slate-600'}`}>{t.count}</span>
            </button>
          );
        })}
      </div>

      {loading ? <LoadingSpinner label="Loading clearances" /> : null}

      {!loading && activeTab === 'ready' ? (
        <section className="card grid gap-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-black">Ready for Clearance</h2>
            <button type="button" onClick={load} className="btn-secondary text-xs">Refresh</button>
          </div>
          {readyMembers.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-600">No members are ready for clearance at this time.</p>
          ) : (
            <div className="grid gap-3">
              {readyMembers.map((m) => (
                <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-line)] bg-[var(--surface-subtle)] p-4">
                  <div>
                    <p className="font-bold text-slate-950">{m.full_name}</p>
                    <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.14em] text-sky-800 ring-1 ring-sky-200">{m.puroks?.name ?? '—'}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setConfirmTarget(m)}
                    className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[var(--civic-blue)] px-4 py-2 text-sm font-black text-white transition-colors duration-200 hover:bg-[var(--civic-teal)]"
                  >
                    Issue Clearance
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : null}

      {!loading && activeTab === 'active' ? (
        <section className="card grid gap-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-black">Active Clearances</h2>
            <button type="button" onClick={load} className="btn-secondary text-xs">Refresh</button>
          </div>
          {clearances.length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-600">No active clearances yet.</p>
          ) : (
            <div className="grid gap-3">
              {clearances.map((c) => {
                const member = c.purok_members;
                return (
                  <div key={c.id} className="rounded-xl border border-[var(--border-line)] bg-[var(--surface-subtle)] p-4">
                    <div className="grid gap-2 sm:grid-cols-2 sm:gap-4">
                      <div>
                        <p className="font-bold text-slate-950">{member?.full_name ?? 'Unknown'}</p>
                        <p className="text-xs text-slate-500">{member?.puroks?.name ?? '—'}</p>
                      </div>
                      <div className="grid gap-1 text-sm sm:text-right">
                        <p><span className="font-black text-slate-700">No.</span> <span className="font-mono text-xs">{c.clearance_number}</span></p>
                        <p><span className="font-black text-slate-700">Issued</span> {c.issued_date}</p>
                        <p><span className="font-black text-slate-700">Valid until</span> {c.valid_until}</p>
                        <p className={`font-black ${daysRemaining(c.valid_until) <= 30 ? 'text-red-700' : 'text-emerald-700'}`}>
                          {daysRemaining(c.valid_until)} days remaining
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ) : null}

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title="Issue Clearance?"
        message={`This will issue a purok clearance for ${confirmTarget?.full_name ?? 'this member'}.`}
        confirmLabel={issuing ? 'Issuing...' : 'Issue Clearance'}
        onCancel={() => setConfirmTarget(null)}
        onConfirm={issueClearance}
      />
    </AdminPageShell>
  );
}
*/
