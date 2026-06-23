import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { pestReportPhotosBucket, supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { Farmer } from '../types';

export default function AgricultureFarmers() {
  const [farmers, setFarmers] = useState<Farmer[]>([]);
  const [editing, setEditing] = useState<Farmer | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Farmer | null>(null);
  const [search, setSearch] = useState('');
  const [validIdFile, setValidIdFile] = useState<File | null>(null);

  useEffect(() => {
    void load();
  }, []);

  useRealtime('farmers', useCallback(() => { void load(); }, []));

  async function load() {
    if (!supabase) return;
    setLoading(true);
    const { data, error: fetchError } = await supabase.from('farmers').select('*').order('last_name', { ascending: true }).order('first_name', { ascending: true }).limit(100);
    if (fetchError) setError(fetchError.message);
    setFarmers((data ?? []) as Farmer[]);
    setLoading(false);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setError('');
    setNotice('');

    const fd = new FormData(event.currentTarget);
    let valid_id_url = editing?.valid_id_url ?? null;

    if (validIdFile) {
      const safeName = validIdFile.name.replace(/[^a-zA-Z0-9._-]/g, '-');
      const path = `${Date.now()}-${safeName}`;
      const { error: upErr } = await supabase.storage.from(pestReportPhotosBucket).upload(path, validIdFile, { contentType: validIdFile.type, upsert: false });
      if (upErr) { setError(`File upload failed: ${upErr.message}`); return; }
      const { data: pub } = supabase.storage.from(pestReportPhotosBucket).getPublicUrl(path);
      valid_id_url = pub.publicUrl;
    }

    const payload = {
      first_name: String(fd.get('first_name')),
      last_name: String(fd.get('last_name')),
      middle_name: String(fd.get('middle_name') || '') || null,
      contact_number: String(fd.get('contact_number') || '') || null,
      sitio: String(fd.get('sitio')),
      purok: String(fd.get('purok') || '') || null,
      valid_id_url,
      is_active: fd.get('is_active') === 'on',
    };

    const result = editing
      ? await supabase.from('farmers').update(payload).eq('id', editing.id)
      : await supabase.from('farmers').insert(payload);
    if (result.error) { setError(result.error.message); return; }
    setNotice(editing ? 'Farmer updated.' : 'Farmer added.');
    setEditing(null);
    setValidIdFile(null);
    event.currentTarget.reset();
    await load();
  }

  async function remove() {
    if (!supabase || !deleteTarget) return;
    const { error: delErr } = await supabase.from('farmers').delete().eq('id', deleteTarget.id);
    if (delErr) { setError(delErr.message); return; }
    setDeleteTarget(null);
    setFarmers((items) => items.filter((f) => f.id !== deleteTarget.id));
    setNotice('Farmer deleted.');
  }

  const filtered = farmers.filter((f) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const fullName = `${f.first_name} ${f.middle_name ?? ''} ${f.last_name}`.toLowerCase();
    return fullName.includes(q) || f.sitio.toLowerCase().includes(q) || (f.purok ?? '').toLowerCase().includes(q);
  });

  return (
    <AdminPageShell title="Farmers">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}

      <form key={editing?.id ?? 'new'} onSubmit={save} className="card grid gap-3">
        <h2 className="text-xl font-black">{editing ? 'Edit Farmer' : 'Add Farmer'}</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <input name="first_name" required defaultValue={editing?.first_name ?? ''} placeholder="First name" className="input" />
          <input name="middle_name" defaultValue={editing?.middle_name ?? ''} placeholder="Middle name (optional)" className="input" />
          <input name="last_name" required defaultValue={editing?.last_name ?? ''} placeholder="Last name" className="input" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <input name="contact_number" defaultValue={editing?.contact_number ?? ''} placeholder="Contact number (optional)" className="input" />
          <input name="sitio" required defaultValue={editing?.sitio ?? ''} placeholder="Sitio" className="input" />
          <input name="purok" defaultValue={editing?.purok ?? ''} placeholder="Purok (optional)" className="input" />
          <div className="flex items-center gap-2 rounded-lg border border-[var(--border-line)] bg-[var(--surface-subtle)] px-3 py-2">
            <input type="checkbox" name="is_active" defaultChecked={editing?.is_active ?? true} id="is-active" className="h-5 w-5 rounded border-[var(--border-line)] text-sky-700 focus:ring-sky-500" />
            <label htmlFor="is-active" className="text-sm font-bold text-slate-700">Active</label>
          </div>
        </div>
        <div className="grid gap-1">
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setValidIdFile(e.target.files?.[0] ?? null)}
            className="block w-full rounded-lg border border-[var(--border-line)] bg-white px-3 py-2 text-sm text-slate-700 file:mr-4 file:rounded-lg file:border-0 file:bg-sky-50 file:px-4 file:py-2 file:text-sm file:font-bold file:text-sky-800"
          />
          {editing?.valid_id_url && !validIdFile ? <p className="text-xs text-slate-500">Existing valid ID will be kept.</p> : null}
          {validIdFile ? <p className="text-xs text-slate-500">New file: {validIdFile.name}</p> : null}
        </div>
        <div className="flex gap-3">
          <button className="btn-primary" type="submit">{editing ? 'Update' : 'Add Farmer'}</button>
          {editing ? <button type="button" onClick={() => { setEditing(null); setValidIdFile(null); }} className="btn-secondary">Cancel</button> : null}
        </div>
      </form>

      <section className="card overflow-x-auto">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <h2 className="text-xl font-black">Farmer List ({farmers.length})</h2>
          <label className="grid gap-1 text-xs font-black uppercase tracking-[0.16em] text-slate-500">
            <span>Search</span>
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, sitio, purok..." className="input min-h-11 w-full min-w-[240px] py-2 text-sm normal-case tracking-normal" />
          </label>
        </div>
        {loading ? <LoadingSpinner label="Loading farmers" /> : filtered.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-600">{search ? 'No farmers match your search.' : 'No farmers added yet.'}</p>
        ) : (
          <div className="mt-4 grid gap-3">
            {filtered.map((item) => (
              <div key={item.id} className="rounded-xl border border-[var(--border-line)] bg-[var(--surface-subtle)] p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-slate-950">{item.first_name} {item.middle_name ? `${item.middle_name} ` : ''}{item.last_name}</p>
                      {item.is_active ? (
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.14em] text-emerald-800 ring-1 ring-emerald-200">Active</span>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.14em] text-slate-500 ring-1 ring-slate-200">Inactive</span>
                      )}
                    </div>
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
                      <span>Sitio: <span className="font-medium text-slate-800">{item.sitio}</span></span>
                      {item.purok ? <span>Purok: <span className="font-medium text-slate-800">{item.purok}</span></span> : null}
                      {item.contact_number ? <span>Contact: <span className="font-medium text-slate-800">{item.contact_number}</span></span> : null}
                    </div>
                    {item.valid_id_url ? (
                      <a href={item.valid_id_url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-xs font-bold text-sky-700 underline">View valid ID</a>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button type="button" onClick={() => { setEditing(item); setValidIdFile(null); }} className="rounded-lg bg-sky-100 px-3 py-2 text-xs font-black text-sky-800 transition-colors duration-200 hover:bg-sky-200">Edit</button>
                    <button type="button" onClick={() => setDeleteTarget(item)} className="rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-700 transition-colors duration-200 hover:bg-red-100">Delete</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete Farmer?" message={`Remove ${deleteTarget?.first_name ?? ''} ${deleteTarget?.last_name ?? 'this farmer'}? This cannot be undone.`} confirmLabel="Delete" onCancel={() => setDeleteTarget(null)} onConfirm={remove} />
    </AdminPageShell>
  );
}
