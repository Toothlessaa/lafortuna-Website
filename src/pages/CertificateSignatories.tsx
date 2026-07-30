import { useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';
import type { CertificateSignatory, CertificateType } from '../types';

export default function CertificateSignatories() {
  const [signatories, setSignatories] = useState<CertificateSignatory[]>([]);
  const [certTypes, setCertTypes] = useState<CertificateType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  const [editing, setEditing] = useState<CertificateSignatory | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [fullName, setFullName] = useState('');
  const [honorific, setHonorific] = useState('');
  const [position, setPosition] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [canSignPb, setCanSignPb] = useState(false);
  const [canSignKagawad, setCanSignKagawad] = useState(false);
  const [canSignOd, setCanSignOd] = useState(false);
  const [allowedTypes, setAllowedTypes] = useState<string[]>([]);
  const [termStart, setTermStart] = useState('');
  const [termEnd, setTermEnd] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<CertificateSignatory | null>(null);

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    if (!supabase) return;
    setLoading(true);
    const [sigRes, typesRes] = await Promise.all([
      supabase.from('certificate_signatories').select('*').order('full_name', { ascending: true }),
      supabase.from('certificate_types').select('*').order('sort_order', { ascending: true }),
    ]);
    if (sigRes.error) setError(sigRes.error.message);
    if (typesRes.error) setError(typesRes.error.message);
    setSignatories((sigRes.data as CertificateSignatory[]) || []);
    setCertTypes((typesRes.data as CertificateType[]) || []);
    setLoading(false);
  }

  function openNew() {
    setEditing(null);
    setFullName('');
    setHonorific('');
    setPosition('');
    setIsActive(true);
    setCanSignPb(false);
    setCanSignKagawad(false);
    setCanSignOd(false);
    setAllowedTypes([]);
    setTermStart('');
    setTermEnd('');
    setShowForm(true);
  }

  function openEdit(sig: CertificateSignatory) {
    setEditing(sig);
    setFullName(sig.full_name);
    setHonorific(sig.honorific || '');
    setPosition(sig.position);
    setIsActive(sig.is_active);
    setCanSignPb(sig.can_sign_as_pb);
    setCanSignKagawad(sig.can_sign_as_kagawad);
    setCanSignOd(sig.can_sign_as_od);
    setAllowedTypes(sig.allowed_certificate_types || []);
    setTermStart(sig.term_start || '');
    setTermEnd(sig.term_end || '');
    setShowForm(true);
  }

  async function handleSave() {
    if (!supabase) return;
    if (!fullName.trim() || !position.trim()) {
      setError('Full name and position are required.');
      return;
    }
    setSaving(true);
    setError('');

    const payload = {
      full_name: fullName.trim(),
      honorific: honorific.trim() || null,
      position: position.trim(),
      is_active: isActive,
      can_sign_as_pb: canSignPb,
      can_sign_as_kagawad: canSignKagawad,
      can_sign_as_od: canSignOd,
      allowed_certificate_types: allowedTypes,
      term_start: termStart || null,
      term_end: termEnd || null,
    };

    if (editing) {
      const { error: updateErr } = await supabase
        .from('certificate_signatories')
        .update(payload)
        .eq('id', editing.id);
      if (updateErr) { setError(updateErr.message); setSaving(false); return; }
      await supabase.from('certificate_audit_logs').insert({
        action: 'signatory_updated',
        entity_type: 'signatory',
        entity_id: editing.id,
        new_values: payload,
      });
      setNotice('Signatory updated successfully.');
    } else {
      const { error: insertErr } = await supabase
        .from('certificate_signatories')
        .insert(payload);
      if (insertErr) { setError(insertErr.message); setSaving(false); return; }
      await supabase.from('certificate_audit_logs').insert({
        action: 'signatory_added',
        entity_type: 'signatory',
        new_values: payload,
      });
      setNotice('Signatory added successfully.');
    }

    setShowForm(false);
    setSaving(false);
    await loadData();
  }

  async function handleDelete() {
    if (!supabase || !deleteTarget) return;
    const { error: deleteErr } = await supabase
      .from('certificate_signatories')
      .delete()
      .eq('id', deleteTarget.id);
    if (deleteErr) { setError(deleteErr.message); return; }
    setDeleteTarget(null);
    await loadData();
  }

  function toggleType(typeId: string) {
    setAllowedTypes((prev) =>
      prev.includes(typeId) ? prev.filter((t) => t !== typeId) : [...prev, typeId]
    );
  }

  return (
    <AdminPageShell title="Signatories">
      {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-800">{error}</div>}
      {notice && <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</div>}

      <div className="mb-6">
        <button type="button" onClick={openNew} className="btn-primary flex items-center gap-2">
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M12 4v16m8-8H4" strokeLinecap="round" strokeLinejoin="round"/></svg>
          Add Signatory
        </button>
      </div>

      {showForm && (
        <div className="card mb-6">
          <h2 className="font-serif text-xl font-bold text-slate-950 mb-4">{editing ? 'Edit Signatory' : 'Add Signatory'}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-bold text-slate-700">Full Name *</label>
              <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="input" placeholder="e.g. Juan Dela Cruz" />
            </div>
            <div>
              <label className="mb-1 block text-sm font-bold text-slate-700">Honorific</label>
              <input type="text" value={honorific} onChange={(e) => setHonorific(e.target.value)} className="input" placeholder="e.g. Hon., Mr., Ms." />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-sm font-bold text-slate-700">Position *</label>
              <select value={position} onChange={(e) => setPosition(e.target.value)} className="input">
                <option value="">Select position...</option>
                <option value="Punong Barangay">Punong Barangay</option>
                <option value="Barangay Kagawad">Barangay Kagawad</option>
                <option value="Barangay Secretary">Barangay Secretary</option>
                <option value="Barangay Treasurer">Barangay Treasurer</option>
                <option value="Officer of the Day">Officer of the Day</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-bold text-slate-700">Term Start</label>
              <input type="date" value={termStart} onChange={(e) => setTermStart(e.target.value)} className="input" />
            </div>
            <div>
              <label className="mb-1 block text-sm font-bold text-slate-700">Term End</label>
              <input type="date" value={termEnd} onChange={(e) => setTermEnd(e.target.value)} className="input" />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-2 block text-sm font-bold text-slate-700">Allowed Certificate Types</label>
              <div className="flex flex-wrap gap-2">
                {certTypes.map((ct) => (
                  <button
                    key={ct.id}
                    type="button"
                    onClick={() => toggleType(ct.id)}
                    className={`rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
                      allowedTypes.includes(ct.id)
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {ct.name}
                  </button>
                ))}
              </div>
            </div>
            <div className="sm:col-span-2 flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-sm font-bold text-slate-700">
                <input type="checkbox" checked={canSignPb} onChange={(e) => setCanSignPb(e.target.checked)} className="rounded" />
                Can sign as Punong Barangay
              </label>
              <label className="flex items-center gap-2 text-sm font-bold text-slate-700">
                <input type="checkbox" checked={canSignKagawad} onChange={(e) => setCanSignKagawad(e.target.checked)} className="rounded" />
                Can sign as Kagawad
              </label>
              <label className="flex items-center gap-2 text-sm font-bold text-slate-700">
                <input type="checkbox" checked={canSignOd} onChange={(e) => setCanSignOd(e.target.checked)} className="rounded" />
                Can sign as Officer of the Day
              </label>
            </div>
            <div>
              <label className="flex items-center gap-2 text-sm font-bold text-slate-700">
                <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="rounded" />
                Active
              </label>
            </div>
          </div>
          <div className="mt-6 flex gap-3">
            <button type="button" onClick={handleSave} disabled={saving} className="btn-primary">{saving ? 'Saving...' : 'Save'}</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
          </div>
        </div>
      )}

      {loading ? (
        <LoadingSpinner variant="page" label="Loading signatories" />
      ) : signatories.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-10 text-center">
          <p className="text-sm font-bold text-slate-500">No signatories configured yet.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {signatories.map((sig) => (
            <div key={sig.id} className="card">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {sig.honorific ? `${sig.honorific} ` : ''}{sig.full_name}
                  </p>
                  <p className="text-xs text-slate-500">{sig.position}</p>
                  {sig.term_start && <p className="text-[10px] text-slate-400">Term: {sig.term_start} {sig.term_end ? `— ${sig.term_end}` : ''}</p>}
                </div>
                <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  sig.is_active ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200' : 'bg-slate-100 text-slate-500 ring-1 ring-slate-200'
                }`}>
                  {sig.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
              <div className="mt-3 flex gap-2">
                <button type="button" onClick={() => openEdit(sig)} className="rounded-lg border border-slate-200 px-3 py-1 text-[10px] font-bold text-slate-600 hover:bg-slate-100">Edit</button>
                <button type="button" onClick={() => setDeleteTarget(sig)} className="rounded-lg border border-red-200 px-3 py-1 text-[10px] font-bold text-red-600 hover:bg-red-50">Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.full_name || ''}`}
        message="Are you sure you want to delete this signatory? This cannot be undone."
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </AdminPageShell>
  );
}
