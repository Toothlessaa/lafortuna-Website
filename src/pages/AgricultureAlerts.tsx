import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { AgriculturalAlert } from '../types';

const ALERT_TYPES = ['Pest_Outbreak', 'Weather', 'Program', 'General'] as const;
const SEVERITIES = ['Info', 'Warning', 'Critical'] as const;

const severityColors: Record<string, string> = {
  Info: 'bg-blue-100 text-blue-800 ring-blue-200',
  Warning: 'bg-orange-100 text-orange-800 ring-orange-200',
  Critical: 'bg-red-100 text-red-800 ring-red-200',
};

const typeColors: Record<string, string> = {
  Pest_Outbreak: 'bg-amber-100 text-amber-800 ring-amber-200',
  Weather: 'bg-sky-100 text-sky-800 ring-sky-200',
  Program: 'bg-purple-100 text-purple-800 ring-purple-200',
  General: 'bg-slate-100 text-slate-600 ring-slate-200',
};

function AlertStats({ alerts }: { alerts: AgriculturalAlert[] }) {
  const total = alerts.length;
  const info = alerts.filter((a) => a.severity === 'Info').length;
  const warning = alerts.filter((a) => a.severity === 'Warning').length;
  const critical = alerts.filter((a) => a.severity === 'Critical').length;

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      {[
        { label: 'Total Alerts', value: total, color: 'text-slate-950' },
        { label: 'Info', value: info, color: 'text-blue-700' },
        { label: 'Warning', value: warning, color: 'text-orange-700' },
        { label: 'Critical', value: critical, color: 'text-red-700' },
      ].map((stat) => (
        <div key={stat.label} className="card text-center">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">{stat.label}</p>
          <p className={`mt-2 font-serif text-3xl font-bold ${stat.color}`}>{stat.value}</p>
        </div>
      ))}
    </div>
  );
}

function AlertCard({
  alert,
  onEdit,
  onDelete,
}: {
  alert: AgriculturalAlert;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
      <div className="flex h-44 items-center justify-center bg-gradient-to-br from-amber-50 via-red-50 to-white">
        <svg className="h-16 w-16 text-amber-800/25" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.3"><path d="M12 9v4m0 4h.01M12 2l10 18H2L12 2Z" /></svg>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-start justify-between gap-3">
            <p className="text-base font-black text-slate-900 leading-tight">{alert.title}</p>
            <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide ring-1 ${severityColors[alert.severity] ?? 'bg-slate-100 text-slate-600'}`}>
              {alert.severity}
            </span>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide ring-1 ${typeColors[alert.alert_type] ?? 'bg-slate-100 text-slate-600'}`}>
              {alert.alert_type.replace('_', ' ')}
            </span>
            <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide ${alert.is_read ? 'bg-slate-100 text-slate-500' : 'bg-emerald-100 text-emerald-800'}`}>
              {alert.is_read ? 'Read' : 'Unread'}
            </span>
            {alert.expires_at ? <span className="text-xs text-slate-400">Expires: {alert.expires_at.slice(0, 10)}</span> : null}
          </div>
          <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">{alert.message}</p>
        </div>

        <div className="mt-5 flex gap-2 border-t border-slate-100 pt-4">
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

function AlertFormModal({
  open,
  editing,
  onClose,
  onSave,
}: {
  open: boolean;
  editing: AgriculturalAlert | null;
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
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/60 px-4 py-8 backdrop-blur-sm" onClick={onClose} onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }} role="dialog" aria-modal="true" aria-label={editing ? 'Edit alert' : 'Add alert'}>
      <form key={editing?.id ?? 'new'} onSubmit={onSave} className="w-full max-w-xl rounded-3xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-xl font-black text-slate-900">{editing ? 'Edit Alert' : 'New Alert'}</h2>
          <button type="button" onClick={onClose} className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M6 6 18 18M18 6 6 18" /></svg>
          </button>
        </div>

        <div className="grid gap-5 px-6 py-6">
          <div className="grid gap-1.5">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Title</label>
            <input name="title" required defaultValue={editing?.title ?? ''} placeholder="Alert title" className="input" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Alert Type</label>
              <select name="alert_type" required defaultValue={editing?.alert_type ?? 'General'} className="input">
                {ALERT_TYPES.map((t) => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Severity</label>
              <select name="severity" required defaultValue={editing?.severity ?? 'Info'} className="input">
                {SEVERITIES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
          </div>

          <div className="grid gap-1.5">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Expires At (optional)</label>
            <input name="expires_at" type="date" defaultValue={editing?.expires_at?.slice(0, 10) ?? ''} className="input" />
          </div>

          <div className="grid gap-1.5">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Message</label>
            <textarea name="message" required defaultValue={editing?.message ?? ''} placeholder="Alert message..." rows={4} className="input" />
          </div>

          <label className="flex items-center gap-3 text-sm font-bold text-slate-800">
            <input name="is_read" type="checkbox" defaultChecked={editing?.is_read ?? false} className="h-5 w-5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500" />
            <span>Mark as Read</span>
          </label>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 px-6 py-4">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" className="btn-primary">{editing ? 'Update' : 'Add'} Alert</button>
        </div>
      </form>
    </div>
  );
}

export default function AgricultureAlerts() {
  const [alerts, setAlerts] = useState<AgriculturalAlert[]>([]);
  const [editing, setEditing] = useState<AgriculturalAlert | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<AgriculturalAlert | null>(null);
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState('All');

  useEffect(() => { void load(); }, []);
  useRealtime('agricultural_alerts', useCallback(() => { void load(); }, []));

  async function load() {
    if (!supabase) return;
    setLoading(true);
    const { data, error: fetchError } = await supabase.from('agricultural_alerts').select('*').order('created_at', { ascending: false }).limit(50);
    if (fetchError) setError(fetchError.message);
    setAlerts((data ?? []) as AgriculturalAlert[]);
    setLoading(false);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setError(''); setNotice('');

    const fd = new FormData(event.currentTarget);

    const payload = {
      title: String(fd.get('title')),
      message: String(fd.get('message')),
      alert_type: String(fd.get('alert_type')),
      severity: String(fd.get('severity')),
      expires_at: String(fd.get('expires_at') || '') || null,
      is_read: fd.get('is_read') === 'on',
    };

    const result = editing
      ? await supabase.from('agricultural_alerts').update(payload).eq('id', editing.id)
      : await supabase.from('agricultural_alerts').insert(payload);
    if (result.error) { setError(result.error.message); return; }
    setNotice(editing ? 'Alert updated.' : 'Alert added.');
    setEditing(null);
    setModalOpen(false);
    event.currentTarget.reset();
    await load();
  }

  async function remove() {
    if (!supabase || !deleteTarget) return;
    const { error: deleteError } = await supabase.from('agricultural_alerts').delete().eq('id', deleteTarget.id);
    if (deleteError) { setError(deleteError.message); return; }
    setDeleteTarget(null);
    setNotice('Alert deleted.');
    await load();
  }

  function openAddModal() {
    setEditing(null);
    setModalOpen(true);
  }

  function openEditModal(alert: AgriculturalAlert) {
    setEditing(alert);
    setModalOpen(true);
  }

  function closeModal() {
    setEditing(null);
    setModalOpen(false);
  }

  const filtered = alerts.filter((a) => {
    if (severityFilter !== 'All' && a.severity !== severityFilter) return false;
    if (search && !a.title.toLowerCase().includes(search.toLowerCase()) && !a.message.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <AdminPageShell title="Agricultural Alerts">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}

      <AlertStats alerts={alerts} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            placeholder="Search alerts..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input min-h-11 w-full min-w-[200px] py-2 text-sm sm:w-auto"
          />
          <select value={severityFilter} onChange={(e) => setSeverityFilter(e.target.value)} className="input min-h-11 py-2 text-sm">
            <option>All</option>
            {SEVERITIES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>
        <button type="button" onClick={openAddModal} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-sky-800 px-5 py-3 text-sm font-black text-white transition-colors duration-200 hover:bg-sky-900">
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M12 5v14m7-7H5" /></svg>
          Add Alert
        </button>
      </div>

      {loading ? <LoadingSpinner label="Loading alerts" /> : filtered.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 px-6 py-16 text-center">
          <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.4"><path d="M12 9v4m0 4h.01M12 2l10 18H2L12 2Z" /></svg>
          </span>
          <p className="mt-4 text-lg font-black text-slate-950">{search || severityFilter !== 'All' ? 'No matches found' : 'No alerts yet'}</p>
          <p className="mt-1 text-sm text-slate-500">
            {search || severityFilter !== 'All' ? 'Try different filters.' : 'Click "Add Alert" to create the first one.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item) => (
            <AlertCard
              key={item.id}
              alert={item}
              onEdit={() => openEditModal(item)}
              onDelete={() => setDeleteTarget(item)}
            />
          ))}
        </div>
      )}

      <AlertFormModal
        open={modalOpen}
        editing={editing}
        onClose={closeModal}
        onSave={save}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Alert?"
        message={`This will permanently delete "${deleteTarget?.title ?? 'this alert'}".`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={remove}
      />
    </AdminPageShell>
  );
}
