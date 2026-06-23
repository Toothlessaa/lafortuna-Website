import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { DistributionProgram } from '../types';

const PROGRAM_STATUSES = ['Upcoming', 'Ongoing', 'Completed', 'Cancelled'] as const;

const statusColors: Record<string, string> = {
  Completed: 'bg-emerald-100 text-emerald-800 ring-emerald-200',
  Ongoing: 'bg-amber-100 text-amber-800 ring-amber-200',
  Upcoming: 'bg-sky-100 text-sky-800 ring-sky-200',
  Cancelled: 'bg-red-100 text-red-800 ring-red-200',
};

function ProgramStats({ programs }: { programs: DistributionProgram[] }) {
  const total = programs.length;
  const upcoming = programs.filter((p) => p.status === 'Upcoming').length;
  const ongoing = programs.filter((p) => p.status === 'Ongoing').length;
  const completed = programs.filter((p) => p.status === 'Completed').length;
  const cancelled = programs.filter((p) => p.status === 'Cancelled').length;

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {[
        { label: 'Total Programs', value: total, color: 'text-slate-950' },
        { label: 'Upcoming', value: upcoming, color: 'text-sky-700' },
        { label: 'Ongoing', value: ongoing, color: 'text-amber-700' },
        { label: 'Completed', value: completed, color: 'text-emerald-700' },
      ].map((stat) => (
        <div key={stat.label} className="card text-center">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">{stat.label}</p>
          <p className={`mt-2 font-serif text-3xl font-bold ${stat.color}`}>{stat.value}</p>
        </div>
      ))}
      {cancelled > 0 ? (
        <div className="card text-center">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Cancelled</p>
          <p className="mt-2 font-serif text-3xl font-bold text-red-700">{cancelled}</p>
        </div>
      ) : null}
    </div>
  );
}

function ProgramCard({
  program,
  onEdit,
  onDelete,
}: {
  program: DistributionProgram;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
      <div className="flex h-44 items-center justify-center bg-gradient-to-br from-emerald-100 via-sky-50 to-white">
        <svg className="h-16 w-16 text-emerald-800/25" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.3"><path d="M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2m14-10a4 4 0 1 0 0-8" /></svg>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-start justify-between gap-3">
            <p className="text-base font-black text-slate-900 leading-tight">{program.title}</p>
            <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide ring-1 ${statusColors[program.status] ?? 'bg-slate-100 text-slate-600'}`}>
              {program.status}
            </span>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide text-slate-600">{program.program_type}</span>
            <span className="text-xs text-slate-400">{program.start_date?.slice(0, 10)}{program.end_date ? ` – ${program.end_date.slice(0, 10)}` : ''}</span>
          </div>
          <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">{program.description}</p>
        </div>

        <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          <Link to={`/admin/agriculture/beneficiaries/${program.id}`} className="inline-flex min-h-9 flex-1 items-center justify-center rounded-lg bg-emerald-50 px-3 py-2 text-xs font-black text-emerald-800 transition-colors duration-200 hover:bg-emerald-100">
            Beneficiaries
          </Link>
          <button type="button" onClick={onEdit} className="inline-flex min-h-9 flex-1 items-center justify-center rounded-lg bg-sky-100 px-3 py-2 text-xs font-black text-sky-800 transition-colors duration-200 hover:bg-sky-200">
            Edit
          </button>
          <button type="button" onClick={onDelete} className="inline-flex min-h-9 flex-1 items-center justify-center rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-700 transition-colors duration-200 hover:bg-red-100">
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

function ProgramFormModal({
  open,
  editing,
  onClose,
  onSave,
}: {
  open: boolean;
  editing: DistributionProgram | null;
  onClose: () => void;
  onSave: (event: FormEvent<HTMLFormElement>) => Promise<void>;
}) {
  useEffect(() => {
    if (open) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/60 px-4 py-8 backdrop-blur-sm" onClick={onClose} onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }} role="dialog" aria-modal="true" aria-label={editing ? 'Edit program' : 'Add program'}>
      <form key={editing?.id ?? 'new'} onSubmit={onSave} className="w-full max-w-xl rounded-3xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-xl font-black text-slate-900">{editing ? 'Edit Program' : 'New Program'}</h2>
          <button type="button" onClick={onClose} className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M6 6 18 18M18 6 6 18" /></svg>
          </button>
        </div>

        <div className="grid gap-5 px-6 py-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Title</label>
              <input name="title" required defaultValue={editing?.title ?? ''} placeholder="Program title" className="input" />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Program Type</label>
              <input name="program_type" required defaultValue={editing?.program_type ?? ''} placeholder="e.g. Seed, Fertilizer, Training" className="input" />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Start Date</label>
              <input name="start_date" type="date" required defaultValue={editing?.start_date?.slice(0, 10) ?? ''} className="input" />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">End Date (optional)</label>
              <input name="end_date" type="date" defaultValue={editing?.end_date?.slice(0, 10) ?? ''} className="input" />
            </div>
          </div>

          <div className="grid gap-1.5">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Status</label>
            <select name="status" required defaultValue={editing?.status ?? 'Upcoming'} className="input">
              {PROGRAM_STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>

          <div className="grid gap-1.5">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Description</label>
            <textarea name="description" required defaultValue={editing?.description ?? ''} placeholder="Describe the program..." rows={4} className="input" />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 px-6 py-4">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" className="btn-primary">{editing ? 'Update' : 'Add'} Program</button>
        </div>
      </form>
    </div>
  );
}

export default function AgriculturePrograms() {
  const [programs, setPrograms] = useState<DistributionProgram[]>([]);
  const [editing, setEditing] = useState<DistributionProgram | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<DistributionProgram | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  useEffect(() => { void load(); }, []);
  useRealtime('distribution_programs', useCallback(() => { void load(); }, []));

  async function load() {
    if (!supabase) return;
    setLoading(true);
    const { data, error: fetchError } = await supabase.from('distribution_programs').select('*').order('created_at', { ascending: false }).limit(50);
    if (fetchError) setError(fetchError.message);
    setPrograms((data ?? []) as DistributionProgram[]);
    setLoading(false);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setError(''); setNotice('');

    const fd = new FormData(event.currentTarget);

    const payload = {
      title: String(fd.get('title')),
      program_type: String(fd.get('program_type')),
      description: String(fd.get('description')),
      start_date: String(fd.get('start_date')),
      end_date: String(fd.get('end_date') || '') || null,
      status: String(fd.get('status')),
      updated_at: new Date().toISOString(),
    };

    const result = editing
      ? await supabase.from('distribution_programs').update(payload).eq('id', editing.id)
      : await supabase.from('distribution_programs').insert(payload);
    if (result.error) { setError(result.error.message); return; }
    setNotice(editing ? 'Program updated.' : 'Program added.');
    setEditing(null);
    setModalOpen(false);
    event.currentTarget.reset();
    await load();
  }

  async function remove() {
    if (!supabase || !deleteTarget) return;
    const { error: deleteError } = await supabase.from('distribution_programs').delete().eq('id', deleteTarget.id);
    if (deleteError) { setError(deleteError.message); return; }
    setDeleteTarget(null);
    setNotice('Program deleted.');
    await load();
  }

  function openAddModal() {
    setEditing(null);
    setModalOpen(true);
  }

  function openEditModal(program: DistributionProgram) {
    setEditing(program);
    setModalOpen(true);
  }

  function closeModal() {
    setEditing(null);
    setModalOpen(false);
  }

  const filtered = programs.filter((p) => {
    if (statusFilter !== 'All' && p.status !== statusFilter) return false;
    if (search && !p.title.toLowerCase().includes(search.toLowerCase()) && !p.program_type.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <AdminPageShell title="Distribution Programs">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}

      <ProgramStats programs={programs} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            placeholder="Search programs..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input min-h-11 w-full min-w-[200px] py-2 text-sm sm:w-auto"
          />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input min-h-11 py-2 text-sm">
            <option>All</option>
            {PROGRAM_STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <button type="button" onClick={openAddModal} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-sky-800 px-5 py-3 text-sm font-black text-white transition-colors duration-200 hover:bg-sky-900">
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M12 5v14m7-7H5" /></svg>
          Add Program
        </button>
      </div>

      {loading ? <LoadingSpinner label="Loading programs" /> : filtered.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 px-6 py-16 text-center">
          <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.4"><path d="M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2m14-10a4 4 0 1 0 0-8" /></svg>
          </span>
          <p className="mt-4 text-lg font-black text-slate-950">{search || statusFilter !== 'All' ? 'No matches found' : 'No programs yet'}</p>
          <p className="mt-1 text-sm text-slate-500">
            {search || statusFilter !== 'All' ? 'Try different filters.' : 'Click "Add Program" to create the first one.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item) => (
            <ProgramCard
              key={item.id}
              program={item}
              onEdit={() => openEditModal(item)}
              onDelete={() => setDeleteTarget(item)}
            />
          ))}
        </div>
      )}

      <ProgramFormModal
        open={modalOpen}
        editing={editing}
        onClose={closeModal}
        onSave={save}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Program?"
        message={`This will permanently delete "${deleteTarget?.title ?? 'this program'}".`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={remove}
      />
    </AdminPageShell>
  );
}
