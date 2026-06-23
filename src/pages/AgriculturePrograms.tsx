import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { DistributionProgram } from '../types';

export default function AgriculturePrograms() {
  const [programs, setPrograms] = useState<DistributionProgram[]>([]);
  const [editingProgram, setEditingProgram] = useState<DistributionProgram | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [programToDelete, setProgramToDelete] = useState<DistributionProgram | null>(null);
  const [selectedProgramIds, setSelectedProgramIds] = useState<string[]>([]);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  useEffect(() => {
    void loadPrograms();
  }, []);

  useRealtime('distribution_programs', useCallback(() => { void loadPrograms(); }, []));

  async function loadPrograms() {
    if (!supabase) return;
    setLoading(true);
    const { data, error: fetchError } = await supabase.from('distribution_programs').select('*').order('created_at', { ascending: false }).limit(50);
    if (fetchError) setError(fetchError.message);
    setPrograms((data ?? []) as DistributionProgram[]);
    setSelectedProgramIds((ids) => ids.filter((id) => (data ?? []).some((program) => program.id === id)));
    setLoading(false);
  }

  async function saveProgram(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    if (!supabase) return;
    setError('');
    setNotice('');
    const formData = new FormData(event.currentTarget);

    const payload = {
      title: String(formData.get('title')),
      program_type: String(formData.get('program_type')),
      description: String(formData.get('description')),
      start_date: String(formData.get('start_date')),
      end_date: String(formData.get('end_date') || '') || null,
      status: String(formData.get('status')),
      updated_at: new Date().toISOString(),
    };

    const result = editingProgram
      ? await supabase.from('distribution_programs').update(payload).eq('id', editingProgram.id)
      : await supabase.from('distribution_programs').insert(payload);
    if (result.error) {
      setError(result.error.message);
      return;
    }
    setNotice(editingProgram ? 'Program updated successfully.' : 'Program added successfully.');
    setEditingProgram(null);
    formElement.reset();
    await loadPrograms();
  }

  async function deleteProgram() {
    if (!supabase || !programToDelete) return;
    const id = programToDelete.id;
    const { error: deleteError } = await supabase.from('distribution_programs').delete().eq('id', id);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    setProgramToDelete(null);
    setSelectedProgramIds((ids) => ids.filter((selectedId) => selectedId !== id));
    setNotice('Program deleted successfully.');
    await loadPrograms();
  }

  async function deleteSelectedPrograms() {
    if (!supabase || selectedProgramIds.length === 0) return;
    const { error: deleteError } = await supabase.from('distribution_programs').delete().in('id', selectedProgramIds);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    setPrograms((items) => items.filter((item) => !selectedProgramIds.includes(item.id)));
    setSelectedProgramIds([]);
    setConfirmBulkDelete(false);
    setNotice('Selected programs deleted successfully.');
  }

  function toggleProgramSelection(id: string) {
    setSelectedProgramIds((ids) => (ids.includes(id) ? ids.filter((selectedId) => selectedId !== id) : [...ids, id]));
  }

  function toggleAllPrograms() {
    setSelectedProgramIds((ids) => (ids.length === programs.length ? [] : programs.map((program) => program.id)));
  }

  return (
    <AdminPageShell title="Distribution Programs">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}
      <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <form key={editingProgram?.id ?? 'new-program'} onSubmit={saveProgram} className="card grid gap-3">
          <h2 className="text-xl font-black">{editingProgram ? 'Edit Program' : 'Add Program'}</h2>
          <input name="title" required defaultValue={editingProgram?.title ?? ''} placeholder="Program Title" className="input" />
          <input name="program_type" required defaultValue={editingProgram?.program_type ?? ''} placeholder="Program Type (e.g. Seed, Fertilizer, Tool, Training)" className="input" />
          <textarea name="description" required defaultValue={editingProgram?.description ?? ''} placeholder="Description" rows={4} className="input" />
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-sm font-bold text-slate-800">
              <span>Start Date</span>
              <input name="start_date" type="date" required defaultValue={editingProgram?.start_date?.slice(0, 10) ?? ''} className="input" />
            </label>
            <label className="grid gap-1 text-sm font-bold text-slate-800">
              <span>End Date (optional)</span>
              <input name="end_date" type="date" defaultValue={editingProgram?.end_date?.slice(0, 10) ?? ''} className="input" />
            </label>
          </div>
          <label className="grid gap-1 text-sm font-bold text-slate-800">
            <span>Status</span>
            <select name="status" required defaultValue={editingProgram?.status ?? 'Upcoming'} className="input">
              <option value="Upcoming">Upcoming</option>
              <option value="Ongoing">Ongoing</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </label>
          <button className="btn-primary" type="submit">{editingProgram ? 'Update Program' : 'Add Program'}</button>
          {editingProgram ? <button type="button" onClick={() => setEditingProgram(null)} className="btn-secondary">Cancel Edit</button> : null}
        </form>
        <div className="card">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <label className="flex items-center gap-3 text-xl font-black"><input type="checkbox" checked={programs.length > 0 && selectedProgramIds.length === programs.length} onChange={toggleAllPrograms} /> Programs List</label>
            {selectedProgramIds.length ? <button type="button" onClick={() => setConfirmBulkDelete(true)} className="rounded-lg bg-red-700 px-4 py-3 text-sm font-bold text-white hover:bg-red-800">Delete Selected ({selectedProgramIds.length})</button> : null}
          </div>
          {loading ? <LoadingSpinner label="Loading programs" /> : <div className="mt-5 grid gap-3">{programs.map((item) => <div key={item.id} className="rounded-lg border p-3"><div className="flex items-start gap-3"><input className="mt-1" type="checkbox" checked={selectedProgramIds.includes(item.id)} onChange={() => toggleProgramSelection(item.id)} aria-label={`Select ${item.title}`} /><div className="flex-1"><p className="font-bold">{item.title}</p><p className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-500">{item.program_type}</p><p className="mt-1 line-clamp-2 text-sm text-slate-600">{item.description}</p><div className="mt-2 flex flex-wrap items-center gap-2"><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${item.status === 'Upcoming' ? 'bg-blue-50 text-blue-700' : item.status === 'Ongoing' ? 'bg-emerald-50 text-emerald-700' : item.status === 'Completed' ? 'bg-slate-100 text-slate-600' : 'bg-red-50 text-red-700'}`}>{item.status}</span><span className="text-xs text-slate-500">{item.start_date?.slice(0, 10)}{item.end_date ? ` - ${item.end_date.slice(0, 10)}` : ''}</span></div><div className="mt-2 flex gap-2"><button className="btn-secondary py-2" onClick={() => { setEditingProgram(item); setNotice('Editing program. Update the form, then save changes.'); }}>Edit</button><button className="rounded-lg bg-red-50 px-4 py-2 text-sm font-bold text-red-700" onClick={() => setProgramToDelete(item)}>Delete</button><Link to={`/admin/agriculture/beneficiaries/${item.id}`} className="rounded-lg bg-emerald-50 px-4 py-2 text-sm font-bold text-emerald-700 hover:bg-emerald-100">Manage Beneficiaries</Link></div></div></div></div>)}</div>}
        </div>
      </section>
      <ConfirmDialog
        open={Boolean(programToDelete)}
        title="Delete Program?"
        message={`This will permanently delete "${programToDelete?.title ?? 'this program'}". This action cannot be undone.`}
        confirmLabel="Delete Program"
        onCancel={() => setProgramToDelete(null)}
        onConfirm={deleteProgram}
      />
      <ConfirmDialog
        open={confirmBulkDelete}
        title="Delete Selected Programs?"
        message={`This will permanently delete ${selectedProgramIds.length} selected program(s). This action cannot be undone.`}
        confirmLabel="Delete Selected"
        onCancel={() => setConfirmBulkDelete(false)}
        onConfirm={deleteSelectedPrograms}
      />
    </AdminPageShell>
  );
}
