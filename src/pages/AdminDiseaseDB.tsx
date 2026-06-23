import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { agricultureImagesBucket, supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { DiseaseEntry } from '../types';

const SEVERITIES = ['Mild', 'Moderate', 'Severe', 'Critical'] as const;

export default function AdminDiseaseDB() {
  const [items, setItems] = useState<DiseaseEntry[]>([]);
  const [editing, setEditing] = useState<DiseaseEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<DiseaseEntry | null>(null);

  useEffect(() => {
    void load();
  }, []);

  useRealtime('disease_knowledge_base', useCallback(() => { void load(); }, []));

  async function load() {
    if (!supabase) return;
    setLoading(true);
    const { data, error: fetchError } = await supabase.from('disease_knowledge_base').select('*').order('name', { ascending: true }).limit(100);
    if (fetchError) setError(fetchError.message);
    setItems((data ?? []) as DiseaseEntry[]);
    setLoading(false);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setError('');
    setNotice('');

    const fd = new FormData(event.currentTarget);
    let image_url = editing?.image_url ?? null;
    const imageFile = fd.get('image_file');

    if (imageFile instanceof File && imageFile.size > 0) {
      const safeName = imageFile.name.replace(/[^a-zA-Z0-9._-]/g, '-');
      const path = `${Date.now()}-${safeName}`;
      const { error: upErr } = await supabase.storage.from(agricultureImagesBucket).upload(path, imageFile, { contentType: imageFile.type, upsert: false });
      if (upErr) { setError(`Image upload failed: ${upErr.message}`); return; }
      const { data: pub } = supabase.storage.from(agricultureImagesBucket).getPublicUrl(path);
      image_url = pub.publicUrl;
    }

    const payload = {
      name: String(fd.get('name')),
      affected_crops: String(fd.get('affected_crops')),
      symptoms: String(fd.get('symptoms')),
      prevention: String(fd.get('prevention')),
      treatment: String(fd.get('treatment')),
      severity: String(fd.get('severity')),
      image_url,
      updated_at: new Date().toISOString(),
    };

    const result = editing
      ? await supabase.from('disease_knowledge_base').update(payload).eq('id', editing.id)
      : await supabase.from('disease_knowledge_base').insert(payload);
    if (result.error) { setError(result.error.message); return; }
    setNotice(editing ? 'Disease entry updated.' : 'Disease entry added.');
    setEditing(null);
    event.currentTarget.reset();
    await load();
  }

  async function remove() {
    if (!supabase || !deleteTarget) return;
    const { error: delErr } = await supabase.from('disease_knowledge_base').delete().eq('id', deleteTarget.id);
    if (delErr) { setError(delErr.message); return; }
    setDeleteTarget(null);
    setItems((prev) => prev.filter((i) => i.id !== deleteTarget.id));
    setNotice('Disease entry deleted.');
  }

  return (
    <AdminPageShell title="Disease Knowledge Base">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}

      <form key={editing?.id ?? 'new'} onSubmit={save} className="card grid gap-3">
        <h2 className="text-xl font-black">{editing ? 'Edit Disease Entry' : 'Add Disease Entry'}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <input name="name" required defaultValue={editing?.name ?? ''} placeholder="Disease / pest name" className="input" />
          <input name="affected_crops" required defaultValue={editing?.affected_crops ?? ''} placeholder="Affected crops" className="input" />
        </div>
        <textarea name="symptoms" required rows={3} defaultValue={editing?.symptoms ?? ''} placeholder="Symptoms" className="input" />
        <textarea name="prevention" required rows={3} defaultValue={editing?.prevention ?? ''} placeholder="Prevention" className="input" />
        <textarea name="treatment" required rows={3} defaultValue={editing?.treatment ?? ''} placeholder="Treatment" className="input" />
        <div className="grid gap-3 sm:grid-cols-2">
          <select name="severity" required defaultValue={editing?.severity ?? 'Mild'} className="input">
            {SEVERITIES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <label className="grid gap-1">
            <span className="text-sm font-bold text-slate-800">Upload Image</span>
            <input
              name="image_file"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="block w-full rounded-lg border border-[var(--border-line)] bg-white px-3 py-2 text-sm text-slate-700 file:mr-4 file:rounded-lg file:border-0 file:bg-sky-50 file:px-4 file:py-2 file:text-sm file:font-bold file:text-sky-800"
            />
            {editing?.image_url ? <p className="text-xs text-slate-500">Existing image will be kept if no new file selected.</p> : null}
          </label>
        </div>
        <div className="flex gap-3">
          <button className="btn-primary" type="submit">{editing ? 'Update' : 'Add Disease Entry'}</button>
          {editing ? <button type="button" onClick={() => setEditing(null)} className="btn-secondary">Cancel</button> : null}
        </div>
      </form>

      <section className="card grid gap-4">
        <h2 className="text-xl font-black">Disease List ({items.length})</h2>
        {loading ? <LoadingSpinner label="Loading disease entries" /> : items.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-600">No disease entries added yet.</p>
        ) : (
          <div className="grid gap-3">
            {items.map((item) => (
              <div key={item.id} className="flex flex-wrap items-start gap-3 rounded-xl border border-[var(--border-line)] bg-[var(--surface-subtle)] p-3 sm:flex-nowrap">
                {item.image_url ? (
                  <img src={item.image_url} alt={item.name} className="h-14 w-14 shrink-0 rounded-lg object-cover ring-2 ring-white shadow-sm" />
                ) : (
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-rose-100 to-red-100 font-bold text-red-800 ring-2 ring-white shadow-sm">{item.name.charAt(0).toUpperCase()}</span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold text-slate-950">{item.name}</p>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.14em] ring-1 ${item.severity === 'Critical' ? 'bg-red-50 text-red-800 ring-red-200' : item.severity === 'Severe' ? 'bg-orange-50 text-orange-800 ring-orange-200' : item.severity === 'Moderate' ? 'bg-yellow-50 text-yellow-800 ring-yellow-200' : 'bg-emerald-50 text-emerald-800 ring-emerald-200'}`}>{item.severity}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">Crops: {item.affected_crops}</p>
                  <p className="mt-0.5 line-clamp-2 text-sm text-slate-600">{item.symptoms}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button type="button" onClick={() => setEditing(item)} className="rounded-lg bg-sky-100 px-3 py-2 text-xs font-black text-sky-800 transition-colors duration-200 hover:bg-sky-200">Edit</button>
                  <button type="button" onClick={() => setDeleteTarget(item)} className="rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-700 transition-colors duration-200 hover:bg-red-100">Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete Disease Entry?" message={`Remove ${deleteTarget?.name ?? 'this entry'}? This cannot be undone.`} confirmLabel="Delete" onCancel={() => setDeleteTarget(null)} onConfirm={remove} />
    </AdminPageShell>
  );
}
