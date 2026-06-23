import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { agricultureImagesBucket, supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { CropInfo } from '../types';

export default function AdminCropInfo() {
  const [items, setItems] = useState<CropInfo[]>([]);
  const [editing, setEditing] = useState<CropInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<CropInfo | null>(null);

  useEffect(() => {
    void load();
  }, []);

  useRealtime('crop_information', useCallback(() => { void load(); }, []));

  async function load() {
    if (!supabase) return;
    setLoading(true);
    const { data, error: fetchError } = await supabase.from('crop_information').select('*').order('crop', { ascending: true }).limit(100);
    if (fetchError) setError(fetchError.message);
    setItems((data ?? []) as CropInfo[]);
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
      crop: String(fd.get('crop')),
      category: String(fd.get('category')),
      best_planting_season: String(fd.get('best_planting_season')),
      recommended_fertilizers: String(fd.get('recommended_fertilizers')),
      common_diseases: String(fd.get('common_diseases')),
      pest_management: String(fd.get('pest_management')),
      expected_harvest: String(fd.get('expected_harvest')),
      image_url,
      updated_at: new Date().toISOString(),
    };

    const result = editing
      ? await supabase.from('crop_information').update(payload).eq('id', editing.id)
      : await supabase.from('crop_information').insert(payload);
    if (result.error) { setError(result.error.message); return; }
    setNotice(editing ? 'Crop information updated.' : 'Crop information added.');
    setEditing(null);
    event.currentTarget.reset();
    await load();
  }

  async function remove() {
    if (!supabase || !deleteTarget) return;
    const { error: delErr } = await supabase.from('crop_information').delete().eq('id', deleteTarget.id);
    if (delErr) { setError(delErr.message); return; }
    setDeleteTarget(null);
    setItems((prev) => prev.filter((i) => i.id !== deleteTarget.id));
    setNotice('Crop information deleted.');
  }

  return (
    <AdminPageShell title="Crop Information">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}

      <form key={editing?.id ?? 'new'} onSubmit={save} className="card grid gap-3">
        <h2 className="text-xl font-black">{editing ? 'Edit Crop Information' : 'Add Crop Information'}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <input name="crop" required defaultValue={editing?.crop ?? ''} placeholder="Crop name" className="input" />
          <select name="category" required defaultValue={editing?.category ?? 'Rice'} className="input">
            <option>Rice</option>
            <option>Corn</option>
            <option>Vegetables</option>
            <option>Fruits</option>
            <option>Livestock</option>
          </select>
        </div>
        <textarea name="best_planting_season" required rows={3} defaultValue={editing?.best_planting_season ?? ''} placeholder="Best planting season" className="input" />
        <textarea name="recommended_fertilizers" required rows={3} defaultValue={editing?.recommended_fertilizers ?? ''} placeholder="Recommended fertilizers" className="input" />
        <textarea name="common_diseases" required rows={3} defaultValue={editing?.common_diseases ?? ''} placeholder="Common diseases" className="input" />
        <textarea name="pest_management" required rows={3} defaultValue={editing?.pest_management ?? ''} placeholder="Pest management" className="input" />
        <textarea name="expected_harvest" required rows={3} defaultValue={editing?.expected_harvest ?? ''} placeholder="Expected harvest" className="input" />
        <div className="grid gap-3 sm:grid-cols-1">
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
          <button className="btn-primary" type="submit">{editing ? 'Update' : 'Add Crop Information'}</button>
          {editing ? <button type="button" onClick={() => setEditing(null)} className="btn-secondary">Cancel</button> : null}
        </div>
      </form>

      <section className="card grid gap-4">
        <h2 className="text-xl font-black">Crop List ({items.length})</h2>
        {loading ? <LoadingSpinner label="Loading crop information" /> : items.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-600">No crop information added yet.</p>
        ) : (
          <div className="grid gap-3">
            {items.map((item) => (
              <div key={item.id} className="flex flex-wrap items-start gap-3 rounded-xl border border-[var(--border-line)] bg-[var(--surface-subtle)] p-3 sm:flex-nowrap">
                {item.image_url ? (
                  <img src={item.image_url} alt={item.crop} className="h-14 w-14 shrink-0 rounded-lg object-cover ring-2 ring-white shadow-sm" />
                ) : (
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-emerald-100 to-green-100 font-bold text-green-800 ring-2 ring-white shadow-sm">{item.crop.charAt(0).toUpperCase()}</span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold text-slate-950">{item.crop}</p>
                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.14em] text-amber-800 ring-1 ring-amber-200">{item.category}</span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-sm text-slate-600">{item.best_planting_season}</p>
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

      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete Crop Information?" message={`Remove ${deleteTarget?.crop ?? 'this crop'}? This cannot be undone.`} confirmLabel="Delete" onCancel={() => setDeleteTarget(null)} onConfirm={remove} />
    </AdminPageShell>
  );
}
