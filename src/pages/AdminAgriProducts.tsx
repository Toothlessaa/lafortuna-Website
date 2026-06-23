import { FormEvent, useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { agricultureImagesBucket, supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { AgriculturalProduct } from '../types';

const PRODUCT_CATEGORIES = ['Pesticide', 'Fertilizer', 'Seed', 'Supplement', 'Tool'] as const;

const categoryColors: Record<string, string> = {
  Pesticide: 'bg-red-100 text-red-800 ring-red-200',
  Fertilizer: 'bg-emerald-100 text-emerald-800 ring-emerald-200',
  Seed: 'bg-amber-100 text-amber-800 ring-amber-200',
  Supplement: 'bg-purple-100 text-purple-800 ring-purple-200',
  Tool: 'bg-sky-100 text-sky-800 ring-sky-200',
};

function ProductStats({ products }: { products: AgriculturalProduct[] }) {
  const total = products.length;
  const pesticide = products.filter((p) => p.category === 'Pesticide').length;
  const fertilizer = products.filter((p) => p.category === 'Fertilizer').length;
  const seed = products.filter((p) => p.category === 'Seed').length;
  const supplement = products.filter((p) => p.category === 'Supplement').length;
  const tool = products.filter((p) => p.category === 'Tool').length;

  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
      {[
        { label: 'Total Products', value: total, color: 'text-slate-950' },
        { label: 'Pesticide', value: pesticide, color: 'text-red-700' },
        { label: 'Fertilizer', value: fertilizer, color: 'text-emerald-700' },
        { label: 'Seed', value: seed, color: 'text-amber-700' },
        { label: 'Supplement', value: supplement, color: 'text-purple-700' },
        { label: 'Tool', value: tool, color: 'text-sky-700' },
      ].map((stat) => (
        <div key={stat.label} className="card text-center">
          <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">{stat.label}</p>
          <p className={`mt-2 font-serif text-3xl font-bold ${stat.color}`}>{stat.value}</p>
        </div>
      ))}
    </div>
  );
}

function ProductCard({
  product,
  onEdit,
  onDelete,
}: {
  product: AgriculturalProduct;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
      {product.image_url ? (
        <div className="h-44 overflow-hidden">
          <img src={product.image_url} alt="" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" loading="lazy" />
        </div>
      ) : (
        <div className="flex h-44 items-center justify-center bg-gradient-to-br from-emerald-100 via-sky-50 to-white">
          <svg className="h-16 w-16 text-emerald-800/25" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.3"><path d="M20 7l-8-4-8 4m16 0v10l-8 4m8-14-8 4m0 10L4 11m8 4 8-4" /></svg>
        </div>
      )}

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-start justify-between gap-3">
            <p className="text-base font-black text-slate-900 leading-tight">{product.name}</p>
            {product.is_featured ? (
              <span className="shrink-0 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide text-amber-800 ring-1 ring-amber-200">Featured</span>
            ) : null}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">{product.brand}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide ring-1 ${categoryColors[product.category] ?? 'bg-slate-100 text-slate-600 ring-slate-200'}`}>
              {product.category}
            </span>
            <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wide text-sky-800 ring-1 ring-sky-200">{product.product_type}</span>
          </div>
          <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">{product.description}</p>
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

function ProductFormModal({
  open,
  editing,
  imageFile,
  imageFileName,
  onFileChange,
  onClose,
  onSave,
}: {
  open: boolean;
  editing: AgriculturalProduct | null;
  imageFile: File | null;
  imageFileName: string;
  onFileChange: (file: File | null, name: string) => void;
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
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/60 px-4 py-8 backdrop-blur-sm" onClick={onClose} onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }} role="dialog" aria-modal="true" aria-label={editing ? 'Edit product' : 'Add product'}>
      <form key={editing?.id ?? 'new'} onSubmit={onSave} className="w-full max-w-xl rounded-3xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-xl font-black text-slate-900">{editing ? 'Edit Product' : 'New Product'}</h2>
          <button type="button" onClick={onClose} className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M6 6 18 18M18 6 6 18" /></svg>
          </button>
        </div>

        <div className="grid gap-5 px-6 py-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Product Name</label>
              <input name="name" required defaultValue={editing?.name ?? ''} placeholder="e.g. Decis 2.5 EC" className="input" />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Brand</label>
              <input name="brand" required defaultValue={editing?.brand ?? ''} placeholder="e.g. Bayer" className="input" />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Category</label>
              <select name="category" required defaultValue={editing?.category ?? 'Pesticide'} className="input">
                {PRODUCT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Type</label>
              <input name="product_type" required defaultValue={editing?.product_type ?? ''} placeholder="e.g. Insecticide, Hybrid Seed" className="input" />
            </div>
          </div>

          <div className="grid gap-1.5">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Description</label>
            <textarea name="description" required rows={3} defaultValue={editing?.description ?? ''} placeholder="Product description" className="input" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Target Pests / Diseases</label>
              <input name="target_pests" required defaultValue={editing?.target_pests ?? ''} placeholder="e.g. Rice blast, Corn borer" className="input" />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Target Crops</label>
              <input name="target_crops" required defaultValue={editing?.target_crops ?? ''} placeholder="e.g. Rice, Corn, Vegetables" className="input" />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Application Method</label>
              <textarea name="application_method" required rows={2} defaultValue={editing?.application_method ?? ''} placeholder="How to apply" className="input" />
            </div>
            <div className="grid gap-1.5">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Dosage</label>
              <input name="dosage" required defaultValue={editing?.dosage ?? ''} placeholder="e.g. 2-3 mL per 16L water" className="input" />
            </div>
          </div>

          <div className="grid gap-1.5">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Safety Precautions</label>
            <textarea name="safety_precautions" required rows={2} defaultValue={editing?.safety_precautions ?? ''} placeholder="Safety warnings" className="input" />
          </div>

          <div className="grid gap-1.5">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Product Image</label>
            <div className="flex flex-wrap items-start gap-4">
              <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-5 py-4 transition-colors duration-200 hover:border-emerald-300 hover:bg-emerald-50">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-800">
                  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" /></svg>
                </span>
                <div>
                  <p className="text-sm font-black text-emerald-800">{imageFileName || 'Choose image'}</p>
                  <p className="text-[10px] text-slate-500">JPG, PNG, WEBP</p>
                </div>
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { const f = e.target.files?.[0] ?? null; onFileChange(f, f?.name ?? ''); }} className="sr-only" />
              </label>
              {editing?.image_url && !imageFile ? (
                <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white p-2">
                  <div className="h-10 w-10 overflow-hidden rounded-md bg-slate-100">
                    <img src={editing.image_url} alt="" className="h-full w-full object-cover" />
                  </div>
                  <p className="text-xs text-slate-500">Current</p>
                </div>
              ) : null}
            </div>
          </div>

          <label className="flex items-center gap-3 rounded-lg bg-slate-50 px-4 py-3 text-sm font-bold text-slate-800 ring-1 ring-slate-200">
            <input name="is_featured" type="checkbox" defaultChecked={editing?.is_featured ?? false} className="h-4 w-4 accent-emerald-700" />
            <span>Featured product (shows on portal)</span>
          </label>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-slate-100 px-6 py-4">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" className="btn-primary">{editing ? 'Update' : 'Add'} Product</button>
        </div>
      </form>
    </div>
  );
}

export default function AdminAgriProducts() {
  const [products, setProducts] = useState<AgriculturalProduct[]>([]);
  const [editing, setEditing] = useState<AgriculturalProduct | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<AgriculturalProduct | null>(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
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
    setEditing(null);
    setModalOpen(false);
    setImageFile(null);
    setImageFileName('');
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

  function openAddModal() {
    setEditing(null);
    setImageFile(null);
    setImageFileName('');
    setModalOpen(true);
  }

  function openEditModal(product: AgriculturalProduct) {
    setEditing(product);
    setImageFile(null);
    setImageFileName('');
    setModalOpen(true);
  }

  function closeModal() {
    setEditing(null);
    setModalOpen(false);
    setImageFile(null);
    setImageFileName('');
  }

  const filtered = products.filter((p) => {
    if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
    if (search && !p.name.toLowerCase().includes(search.toLowerCase()) && !p.brand.toLowerCase().includes(search.toLowerCase()) && !p.category.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const allCategories = ['All', ...PRODUCT_CATEGORIES];

  return (
    <AdminPageShell title="Agri Products & Pesticides">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}

      <ProductStats products={products} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="search"
            placeholder="Search name, brand, or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input min-h-11 w-full min-w-[200px] py-2 text-sm sm:w-auto"
          />
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="input min-h-11 py-2 text-sm">
            {allCategories.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <button type="button" onClick={openAddModal} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-sky-800 px-5 py-3 text-sm font-black text-white transition-colors duration-200 hover:bg-sky-900">
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M12 5v14m7-7H5" /></svg>
          Add Product
        </button>
      </div>

      {loading ? <LoadingSpinner label="Loading products" /> : filtered.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 px-6 py-16 text-center">
          <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.4"><path d="M20 7l-8-4-8 4m16 0v10l-8 4m8-14-8 4m0 10L4 11m8 4 8-4" /></svg>
          </span>
          <p className="mt-4 text-lg font-black text-slate-950">{search || categoryFilter !== 'All' ? 'No matches found' : 'No products yet'}</p>
          <p className="mt-1 text-sm text-slate-500">
            {search || categoryFilter !== 'All' ? 'Try different filters.' : 'Click "Add Product" to create the first one.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item) => (
            <ProductCard
              key={item.id}
              product={item}
              onEdit={() => openEditModal(item)}
              onDelete={() => setDeleteTarget(item)}
            />
          ))}
        </div>
      )}

      <ProductFormModal
        open={modalOpen}
        editing={editing}
        imageFile={imageFile}
        imageFileName={imageFileName}
        onFileChange={(file, name) => { setImageFile(file); setImageFileName(name); }}
        onClose={closeModal}
        onSave={save}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Product?"
        message={`Remove "${deleteTarget?.name ?? 'this product'}"?`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={remove}
      />
    </AdminPageShell>
  );
}
