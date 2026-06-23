import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { AgriculturalAlert } from '../types';

export default function AgricultureAlerts() {
  const [alerts, setAlerts] = useState<AgriculturalAlert[]>([]);
  const [editingAlert, setEditingAlert] = useState<AgriculturalAlert | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [alertToDelete, setAlertToDelete] = useState<AgriculturalAlert | null>(null);
  const [selectedAlertIds, setSelectedAlertIds] = useState<string[]>([]);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  useEffect(() => {
    void loadAlerts();
  }, []);

  useRealtime('agricultural_alerts', useCallback(() => { void loadAlerts(); }, []));

  async function loadAlerts() {
    if (!supabase) return;
    setLoading(true);
    const { data, error: fetchError } = await supabase.from('agricultural_alerts').select('*').order('created_at', { ascending: false }).limit(50);
    if (fetchError) setError(fetchError.message);
    setAlerts((data ?? []) as AgriculturalAlert[]);
    setSelectedAlertIds((ids) => ids.filter((id) => (data ?? []).some((alert) => alert.id === id)));
    setLoading(false);
  }

  async function saveAlert(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    if (!supabase) return;
    setError('');
    setNotice('');
    const formData = new FormData(event.currentTarget);

    const payload = {
      title: String(formData.get('title')),
      message: String(formData.get('message')),
      alert_type: String(formData.get('alert_type')),
      severity: String(formData.get('severity')),
      expires_at: String(formData.get('expires_at') || '') || null,
      is_read: formData.get('is_read') === 'on',
    };

    const result = editingAlert
      ? await supabase.from('agricultural_alerts').update(payload).eq('id', editingAlert.id)
      : await supabase.from('agricultural_alerts').insert(payload);
    if (result.error) {
      setError(result.error.message);
      return;
    }
    setNotice(editingAlert ? 'Alert updated successfully.' : 'Alert added successfully.');
    setEditingAlert(null);
    formElement.reset();
    await loadAlerts();
  }

  async function deleteAlert() {
    if (!supabase || !alertToDelete) return;
    const id = alertToDelete.id;
    const { error: deleteError } = await supabase.from('agricultural_alerts').delete().eq('id', id);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    setAlertToDelete(null);
    setSelectedAlertIds((ids) => ids.filter((selectedId) => selectedId !== id));
    setNotice('Alert deleted successfully.');
    await loadAlerts();
  }

  async function deleteSelectedAlerts() {
    if (!supabase || selectedAlertIds.length === 0) return;
    const { error: deleteError } = await supabase.from('agricultural_alerts').delete().in('id', selectedAlertIds);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    setAlerts((items) => items.filter((item) => !selectedAlertIds.includes(item.id)));
    setSelectedAlertIds([]);
    setConfirmBulkDelete(false);
    setNotice('Selected alerts deleted successfully.');
  }

  function toggleAlertSelection(id: string) {
    setSelectedAlertIds((ids) => (ids.includes(id) ? ids.filter((selectedId) => selectedId !== id) : [...ids, id]));
  }

  function toggleAllAlerts() {
    setSelectedAlertIds((ids) => (ids.length === alerts.length ? [] : alerts.map((alert) => alert.id)));
  }

  return (
    <AdminPageShell title="Agricultural Alerts">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}
      <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <form key={editingAlert?.id ?? 'new-alert'} onSubmit={saveAlert} className="card grid gap-3">
          <h2 className="text-xl font-black">{editingAlert ? 'Edit Alert' : 'Add Alert'}</h2>
          <input name="title" required defaultValue={editingAlert?.title ?? ''} placeholder="Alert Title" className="input" />
          <textarea name="message" required defaultValue={editingAlert?.message ?? ''} placeholder="Alert Message" rows={4} className="input" />
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1 text-sm font-bold text-slate-800">
              <span>Alert Type</span>
              <select name="alert_type" required defaultValue={editingAlert?.alert_type ?? 'General'} className="input">
                <option value="Pest_Outbreak">Pest Outbreak</option>
                <option value="Weather">Weather</option>
                <option value="Program">Program</option>
                <option value="General">General</option>
              </select>
            </label>
            <label className="grid gap-1 text-sm font-bold text-slate-800">
              <span>Severity</span>
              <select name="severity" required defaultValue={editingAlert?.severity ?? 'Info'} className="input">
                <option value="Info">Info</option>
                <option value="Warning">Warning</option>
                <option value="Critical">Critical</option>
              </select>
            </label>
          </div>
          <label className="grid gap-1 text-sm font-bold text-slate-800">
            <span>Expires At (optional)</span>
            <input name="expires_at" type="date" defaultValue={editingAlert?.expires_at?.slice(0, 10) ?? ''} className="input" />
          </label>
          <label className="flex items-center gap-3 text-sm font-bold text-slate-800">
            <input name="is_read" type="checkbox" defaultChecked={editingAlert?.is_read ?? false} className="h-5 w-5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500" />
            <span>Mark as Read</span>
          </label>
          <button className="btn-primary" type="submit">{editingAlert ? 'Update Alert' : 'Add Alert'}</button>
          {editingAlert ? <button type="button" onClick={() => setEditingAlert(null)} className="btn-secondary">Cancel Edit</button> : null}
        </form>
        <div className="card">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <label className="flex items-center gap-3 text-xl font-black"><input type="checkbox" checked={alerts.length > 0 && selectedAlertIds.length === alerts.length} onChange={toggleAllAlerts} /> Alerts List</label>
            {selectedAlertIds.length ? <button type="button" onClick={() => setConfirmBulkDelete(true)} className="rounded-lg bg-red-700 px-4 py-3 text-sm font-bold text-white hover:bg-red-800">Delete Selected ({selectedAlertIds.length})</button> : null}
          </div>
          {loading ? <LoadingSpinner label="Loading alerts" /> : <div className="mt-5 grid gap-3">{alerts.map((item) => <div key={item.id} className="rounded-lg border p-3"><div className="flex items-start gap-3"><input className="mt-1" type="checkbox" checked={selectedAlertIds.includes(item.id)} onChange={() => toggleAlertSelection(item.id)} aria-label={`Select ${item.title}`} /><div className="flex-1"><p className="font-bold">{item.title}</p><p className="mt-1 line-clamp-2 text-sm text-slate-600">{item.message}</p><div className="mt-2 flex flex-wrap items-center gap-2"><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${item.alert_type === 'Pest_Outbreak' ? 'bg-amber-50 text-amber-700' : item.alert_type === 'Weather' ? 'bg-sky-50 text-sky-700' : item.alert_type === 'Program' ? 'bg-purple-50 text-purple-700' : 'bg-slate-100 text-slate-600'}`}>{item.alert_type.replace('_', ' ')}</span><span className={`rounded-full px-2 py-0.5 text-xs font-bold ${item.severity === 'Critical' ? 'bg-red-50 text-red-700' : item.severity === 'Warning' ? 'bg-orange-50 text-orange-700' : 'bg-blue-50 text-blue-700'}`}>{item.severity}</span><span className="text-xs text-slate-500">{item.is_read ? 'Read' : 'Unread'}</span></div></div><div className="mt-2 flex gap-2"><button className="btn-secondary py-2" onClick={() => { setEditingAlert(item); setNotice('Editing alert. Update the form, then save changes.'); }}>Edit</button><button className="rounded-lg bg-red-50 px-4 py-2 text-sm font-bold text-red-700" onClick={() => setAlertToDelete(item)}>Delete</button></div></div></div>)}</div>}
        </div>
      </section>
      <ConfirmDialog
        open={Boolean(alertToDelete)}
        title="Delete Alert?"
        message={`This will permanently delete "${alertToDelete?.title ?? 'this alert'}". This action cannot be undone.`}
        confirmLabel="Delete Alert"
        onCancel={() => setAlertToDelete(null)}
        onConfirm={deleteAlert}
      />
      <ConfirmDialog
        open={confirmBulkDelete}
        title="Delete Selected Alerts?"
        message={`This will permanently delete ${selectedAlertIds.length} selected alert(s). This action cannot be undone.`}
        confirmLabel="Delete Selected"
        onCancel={() => setConfirmBulkDelete(false)}
        onConfirm={deleteSelectedAlerts}
      />
    </AdminPageShell>
  );
}
