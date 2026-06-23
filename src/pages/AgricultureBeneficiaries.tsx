import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { DistributionBeneficiary, DistributionProgram, Farmer } from '../types';

export default function AgricultureBeneficiaries() {
  const { programId } = useParams<{ programId: string }>();
  const [program, setProgram] = useState<DistributionProgram | null>(null);
  const [beneficiaries, setBeneficiaries] = useState<DistributionBeneficiary[]>([]);
  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selectedFarmerId, setSelectedFarmerId] = useState('');
  const [quantity, setQuantity] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<DistributionBeneficiary | null>(null);

  useEffect(() => {
    void loadAll();
  }, [programId]);

  useRealtime('distribution_beneficiaries', useCallback(() => { if (programId) void loadAll(); }, [programId]));

  async function loadAll() {
    if (!supabase || !programId) return;
    setLoading(true);

    const [progRes, benRes, farmerRes] = await Promise.all([
      supabase.from('distribution_programs').select('*').eq('id', programId).single(),
      supabase.from('distribution_beneficiaries').select('*, farmers!inner(*)').eq('program_id', programId),
      supabase.from('farmers').select('*').eq('is_active', true).order('last_name', { ascending: true }),
    ]);

    if (progRes.error) setError(progRes.error.message);
    else setProgram(progRes.data as DistributionProgram);

    if (benRes.error) setError(benRes.error.message);
    else setBeneficiaries(benRes.data as unknown as DistributionBeneficiary[]);

    if (farmerRes.error) setError(farmerRes.error.message);
    else setFarmers(farmerRes.data as Farmer[]);

    setLoading(false);
  }

  async function addBeneficiary(event: FormEvent) {
    event.preventDefault();
    if (!supabase || !programId || !selectedFarmerId) return;
    setError(''); setNotice('');

    const { error: insertError } = await supabase.from('distribution_beneficiaries').insert({
      program_id: programId,
      farmer_id: selectedFarmerId,
      quantity_received: quantity || null,
      date_received: new Date().toISOString().slice(0, 10),
    });

    if (insertError) { setError(insertError.message); return; }
    setNotice('Farmer added as beneficiary.');
    setSelectedFarmerId('');
    setQuantity('');
    await loadAll();
  }

  async function removeBeneficiary() {
    if (!supabase || !deleteTarget) return;
    const { error: delErr } = await supabase.from('distribution_beneficiaries').delete().eq('id', deleteTarget.id);
    if (delErr) { setError(delErr.message); return; }
    setDeleteTarget(null);
    setNotice('Beneficiary removed.');
    await loadAll();
  }

  if (!programId) return <AdminPageShell title="Beneficiaries"><p>No program selected.</p></AdminPageShell>;

  return (
    <AdminPageShell title={program ? `Beneficiaries: ${program.title}` : 'Beneficiaries'}>
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}

      <div className="mb-4">
        <Link to="/admin/agriculture/programs" className="text-sm font-bold text-sky-700 hover:text-sky-900">&larr; Back to Programs</Link>
      </div>

      <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <form onSubmit={addBeneficiary} className="card grid gap-3">
          <h2 className="text-xl font-black">Add Beneficiary</h2>
          <div className="grid gap-1">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Farmer</label>
            <select required value={selectedFarmerId} onChange={(e) => setSelectedFarmerId(e.target.value)} className="input">
              <option value="">Select a farmer...</option>
              {farmers.map((f) => <option key={f.id} value={f.id}>{f.last_name}, {f.first_name} — {f.sitio}</option>)}
            </select>
          </div>
          <div className="grid gap-1">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Quantity Received (optional)</label>
            <input value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="e.g. 2 bags" className="input" />
          </div>
          <button type="submit" disabled={!selectedFarmerId} className="btn-primary">Add Beneficiary</button>
        </form>

        <div className="card">
          <h2 className="text-xl font-black">Beneficiaries ({beneficiaries.length})</h2>
          {loading ? <LoadingSpinner label="Loading beneficiaries" /> : beneficiaries.length === 0 ? (
            <p className="mt-5 text-sm text-slate-500">No beneficiaries yet. Add farmers using the form.</p>
          ) : (
            <div className="mt-5 grid gap-3">
              {beneficiaries.map((b) => {
                const farmerData = (b as unknown as { farmers: Farmer }).farmers;
                return (
                  <div key={b.id} className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 bg-white p-4">
                    <div>
                      <p className="font-bold text-slate-900">{farmerData ? `${farmerData.last_name}, ${farmerData.first_name}` : 'Unknown Farmer'}</p>
                      <p className="text-xs text-slate-500">{farmerData?.sitio}{farmerData?.purok ? `, Purok ${farmerData.purok}` : ''}</p>
                      {b.quantity_received ? <p className="mt-1 text-xs text-slate-500">Received: {b.quantity_received}</p> : null}
                      {b.date_received ? <p className="text-xs text-slate-400">Date: {b.date_received}</p> : null}
                    </div>
                    <button type="button" onClick={() => setDeleteTarget(b)} className="shrink-0 rounded-lg bg-red-50 px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-100">Remove</button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <ConfirmDialog open={Boolean(deleteTarget)} title="Remove Beneficiary?" message="Remove this farmer from the program?" confirmLabel="Remove" onCancel={() => setDeleteTarget(null)} onConfirm={removeBeneficiary} />
    </AdminPageShell>
  );
}
