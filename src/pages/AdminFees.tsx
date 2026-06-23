import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { DocumentFee, DocumentTypeRecord } from '../types';

export default function AdminFees() {
  const [docTypes, setDocTypes] = useState<DocumentTypeRecord[]>([]);
  const [fees, setFees] = useState<DocumentFee[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingType, setSavingType] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [drafts, setDrafts] = useState<Record<string, { fee: string; active: boolean }>>({});

  useEffect(() => {
    void loadAll();
  }, []);

  useRealtime('document_fees', useCallback(() => { void loadAll(); }, []));

  async function loadAll() {
    if (!supabase) return;
    setLoading(true);
    const [typeRes, feeRes] = await Promise.all([
      supabase.from('document_types').select('*').order('sort_order', { ascending: true }),
      supabase.from('document_fees').select('*').order('document_type'),
    ]);
    if (typeRes.error) setError(typeRes.error.message);
    if (feeRes.error) setError(feeRes.error.message);
    const types = (typeRes.data ?? []) as DocumentTypeRecord[];
    const feeList = (feeRes.data ?? []) as DocumentFee[];
    setDocTypes(types);
    setFees(feeList);
    const next: Record<string, { fee: string; active: boolean }> = {};
    for (const dt of types) {
      const existing = feeList.find((item) => item.document_type === dt.name);
      next[dt.name] = {
        fee: existing?.fee_amount != null ? String(existing.fee_amount) : String(dt.default_fee ?? 0),
        active: existing?.is_active ?? dt.is_paid,
      };
    }
    setDrafts(next);
    setLoading(false);
  }

  async function saveFee(type: string, event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    const draft = drafts[type];
    if (!draft) return;
    const parsed = Number(draft.fee);
    if (Number.isNaN(parsed) || parsed < 0) {
      setError(`Fee for ${type} must be a non-negative number.`);
      return;
    }
    setSavingType(type);
    const { error: upsertError } = await supabase
      .from('document_fees')
      .upsert({ document_type: type, fee_amount: parsed, is_active: draft.active, updated_at: new Date().toISOString() });
    setSavingType(null);
    if (upsertError) {
      setError(upsertError.message);
      return;
    }
    setNotice(`${type} fee updated.`);
    await loadAll();
  }

  return (
    <AdminPageShell title="Document Fees">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}
      <section className="card grid gap-4">
        <div>
          <h2 className="text-xl font-black">Fee management</h2>
          <p className="mt-1 text-sm text-slate-600">Set the fee for each document type. Inactive fees skip the payment step during request submission. Add new document types in the Document Types admin page.</p>
        </div>
        {loading ? <LoadingSpinner label="Loading fees" /> : docTypes.length === 0 ? (
          <p className="rounded-lg bg-amber-50 p-4 text-sm font-bold text-amber-800">No document types found. Add document types first in the Document Types admin page.</p>
        ) : (
          <div className="grid gap-4">
            {docTypes.map((dt) => {
              const type = dt.name;
              const draft = drafts[type];
              if (!draft) return null;
              const existing = fees.find((fee) => fee.document_type === type);
              return (
                <form key={dt.id} onSubmit={(e) => saveFee(type, e)} className="grid gap-3 rounded-2xl border border-[var(--border-line)] bg-[var(--surface-subtle)] p-4 sm:grid-cols-[1fr_auto_auto_auto] sm:items-end">
                  <div className="grid gap-1">
                    <p className="text-sm font-black text-slate-800">{type}</p>
                    <p className="text-xs text-slate-600">
                      {existing?.updated_at ? `Last updated ${new Date(existing.updated_at).toLocaleString()}` : `Default fee: ₱${dt.default_fee}`}
                    </p>
                  </div>
                  <label className="grid gap-1 text-xs font-black uppercase tracking-[0.16em] text-slate-500">
                    <span>Fee (PHP)</span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={draft.fee}
                      onChange={(e) => setDrafts({ ...drafts, [type]: { ...draft, fee: e.target.value } })}
                      className="input w-32 py-2 text-sm normal-case tracking-normal"
                      aria-label={`Fee for ${type}`}
                    />
                  </label>
                  <label className="inline-flex min-h-11 items-center gap-2 self-end rounded-lg bg-white px-3 py-2 text-sm font-bold text-slate-800 ring-1 ring-[var(--border-line)]">
                    <input
                      type="checkbox"
                      checked={draft.active}
                      onChange={(e) => setDrafts({ ...drafts, [type]: { ...draft, active: e.target.checked } })}
                      className="h-4 w-4 accent-[var(--civic-blue)]"
                    />
                    <span>Active</span>
                  </label>
                  <button
                    type="submit"
                    disabled={savingType === type}
                    className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[var(--civic-blue)] px-4 py-2 text-sm font-black text-white transition-colors duration-200 hover:bg-[var(--civic-teal)] disabled:bg-slate-400"
                  >
                    {savingType === type ? 'Saving...' : 'Save'}
                  </button>
                </form>
              );
            })}
          </div>
        )}
      </section>
    </AdminPageShell>
  );
}
