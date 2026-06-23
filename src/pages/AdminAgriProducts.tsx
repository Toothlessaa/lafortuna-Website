import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { agricultureImagesBucket, supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { AgriculturalProduct } from '../types';

const PRODUCT_CATEGORIES = ['Pesticide', 'Fertilizer', 'Seed', 'Supplement', 'Tool'];

export default function AdminAgriProducts() {
  const [products, setProducts] = useState<AgriculturalProduct[]>([]);
  const [editing, setEditing] = useState<AgriculturalProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<AgriculturalProduct | null>(null);
  const [search, setSearch] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageFileName, setImageFileName] = useState('');

  useEffect(() => { void load(); }, []);
  useRealtime('agricultural_products', useCallback(() => { void load(); }, []));

  async function load() {
    if (!supabase) return;
    setLoading(true);
    const { data, error: fetchError } = await supabase.from('agricultural_products').select('*').order('category').order('brand').limit(100);
    if (fetchError) setError(fetchError.message);
    setProducts((data ?? []) as AgriculturalProduct[]);
    setLoading(false);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setError(''); setNotice('');
    const formElement = event.currentTarget;
    const fd = new FormData(formElement);
    let imageUrl = editing?.image_url || null;

    if (imageFile) {
      const safeName = imageFile.name.replace(/[^a-zA-Z0-9._-]/g, '-');
      const filePath = `${Date.now()}-${safeName}`;
      const { error: uploadError } = await supabase.storage.from(agricultureImagesBucket).upload(filePath, imageFile, { upsert: false });
      if (uploadError) { setError(`Image upload failed: ${uploadError.message}`); return; }
      const { data: pub } = supabase.storage.from(agricultureImagesBucket).getPublicUrl(filePath);
      imageUrl = pub.publicUrl;
    }

    const payload = {
      name: String(fd.get('name')),
      brand: String(fd.get('brand')),
      category: String(fd.get('category')),
      product_type: String(fd.get('product_type')),
      description: String(fd.get('description')),
      target_pests: String(fd.get('target_pests')),
      target_crops: String(fd.get('target_crops')),
      application_method: String(fd.get('application_method')),
      dosage: String(fd.get('dosage')),
      safety_precautions: String(fd.get('safety_precautions')),
      image_url: imageUrl,
      is_featured: fd.get('is_featured') === 'on',
      updated_at: new Date().toISOString(),
    };

    const result = editing
      ? await supabase.from('agricultural_products').update(payload).eq('id', editing.id)
      : await supabase.from('agricultural_products').insert(payload);
    if (result.error) { setError(result.error.message); return; }
    setNotice(editing ? 'Product updated.' : 'Product added.');
    setEditing(null); setImageFile(null); setImageFileName('');
    formElement.reset();
    await load();
  }

  async function remove() {
    if (!supabase || !deleteTarget) return;
    const { error: delErr } = await supabase.from('agricultural_products').delete().eq('id', deleteTarget.id);
    if (delErr) { setError(delErr.message); return; }
    setDeleteTarget(null);
    setNotice('Product deleted.');
    await load();
  }

  const filtered = search
    ? products.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()) || p.brand.toLowerCase().includes(search.toLowerCase()) || p.category.toLowerCase().includes(search.toLowerCase()))
    : products;

  return (
    <AdminPageShell title="Agri Products & Pesticides">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}

      <section className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <form key={editing?.id ?? 'new-prod'} onSubmit={save} className="card grid gap-3">
          <h2 className="text-xl font-black">{editing ? 'Edit Product' : 'Add Product'}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Product Name</label>
              <input name="name" required defaultValue={editing?.name ?? ''} placeholder="e.g. Decis 2.5 EC" className="input" />
            </div>
            <div className="grid gap-1">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Brand</label>
              <input name="brand" required defaultValue={editing?.brand ?? ''} placeholder="e.g. Bayer" className="input" />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Category</label>
              <select name="category" required defaultValue={editing?.category ?? 'Pesticide'} className="input">
                {PRODUCT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="grid gap-1">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Type</label>
              <input name="product_type" required defaultValue={editing?.product_type ?? ''} placeholder="e.g. Insecticide, Fungicide, Hybrid Seed" className="input" />
            </div>
          </div>
          <div className="grid gap-1">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Description</label>
            <textarea name="description" required rows={3} defaultValue={editing?.description ?? ''} placeholder="Product description" className="input" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Target Pests / Diseases</label>
              <input name="target_pests" required defaultValue={editing?.target_pests ?? ''} placeholder="e.g. Rice blast, Corn borer" className="input" />
            </div>
            <div className="grid gap-1">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Target Crops</label>
              <input name="target_crops" required defaultValue={editing?.target_crops ?? ''} placeholder="e.g. Rice, Corn, Vegetables" className="input" />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Application Method</label>
              <textarea name="application_method" required rows={2} defaultValue={editing?.application_method ?? ''} placeholder="How to apply" className="input" />
            </div>
            <div className="grid gap-1">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Dosage</label>
              <input name="dosage" required defaultValue={editing?.dosage ?? ''} placeholder="e.g. 2-3 mL per 16L water" className="input" />
            </div>
          </div>
          <div className="grid gap-1">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Safety Precautions</label>
            <textarea name="safety_precautions" required rows={2} defaultValue={editing?.safety_precautions ?? ''} placeholder="Safety warnings" className="input" />
          </div>
          <div className="grid gap-2">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Product Image</label>
            <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-4 text-center hover:border-emerald-300 hover:bg-emerald-50">
              <span className="text-sm font-black text-emerald-800">{imageFileName || 'Choose image'}</span>
              <span className="text-xs text-slate-500">JPG, PNG, WEBP</span>
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { const f = e.target.files?.[0] ?? null; setImageFile(f); setImageFileName(f?.name ?? ''); }} className="sr-only" />
            </label>
            {editing?.image_url && !imageFile ? <p className="text-xs text-slate-500">Current image kept.</p> : null}
          </div>
          <label className="inline-flex items-center gap-3 rounded-lg bg-slate-50 px-4 py-3 text-sm font-bold text-slate-800 ring-1 ring-slate-200">
            <input name="is_featured" type="checkbox" defaultChecked={editing?.is_featured ?? false} className="h-4 w-4 accent-emerald-700" />
            <span>Featured product (shows on portal)</span>
          </label>
          <button className="btn-primary" type="submit">{editing ? 'Update Product' : 'Add Product'}</button>
          {editing ? <button type="button" onClick={() => { setEditing(null); setImageFile(null); setImageFileName(''); }} className="btn-secondary">Cancel</button> : null}
        </form>

        <div className="card">
          <h2 className="text-xl font-black">Products ({products.length})</h2>
          <input type="search" placeholder="Search name, brand, or category..." value={search} onChange={(e) => setSearch(e.target.value)} className="input mt-3" />
          {loading ? <LoadingSpinner label="Loading" /> : filtered.length === 0 ? (
            <p className="mt-5 text-sm text-slate-500">{search ? 'No matches.' : 'No products yet.'}</p>
          ) : (
            <div className="mt-5 grid gap-3">
              {filtered.map((item) => (
                <div key={item.id} className="rounded-lg border border-slate-200 bg-white p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900">{item.name}</p>
                      <p className="text-xs text-slate-500">{item.brand}</p>
                      <div className="mt-1 flex flex-wrap gap-2">
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-black text-emerald-700">{item.category}</span>
                        <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-black text-sky-700">{item.product_type}</span>
                        {item.is_featured ? <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-black text-amber-700">Featured</span> : null}
                      </div>
                      <p className="mt-2 line-clamp-2 text-sm text-slate-600">{item.description}</p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button className="btn-secondary py-2 text-xs" onClick={() => { setEditing(item); setImageFile(null); setImageFileName(''); }}>Edit</button>
                      <button className="rounded-lg bg-red-50 px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-100" onClick={() => setDeleteTarget(item)}>Delete</button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
      <ConfirmDialog open={Boolean(deleteTarget)} title="Delete Product?" message={`Remove ${deleteTarget?.name ?? 'this product'}?`} confirmLabel="Delete" onCancel={() => setDeleteTarget(null)} onConfirm={remove} />
    </AdminPageShell>
  );
}
