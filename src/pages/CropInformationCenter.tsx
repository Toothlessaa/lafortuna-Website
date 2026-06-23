import { useEffect, useState } from 'react';
import SectionHeader from '../components/SectionHeader';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';
import type { CropInfo } from '../types';

const fallbackCropInfo: CropInfo[] = [
  { id: 'crop-1', crop: 'Rice', category: 'Rice', best_planting_season: 'June-July (Wet), December-January (Dry)', recommended_fertilizers: 'Complete fertilizer (14-14-14), Urea (46-0-0)', common_diseases: 'Rice blast, Bacterial leaf blight', pest_management: 'Use resistant varieties, proper water management', expected_harvest: '100-120 days after planting', image_url: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'crop-2', crop: 'Corn', category: 'Corn', best_planting_season: 'May-June, October-November', recommended_fertilizers: 'Complete fertilizer (14-14-14)', common_diseases: 'Corn borer, Downy mildew', pest_management: 'Use certified seeds, crop rotation', expected_harvest: '90-110 days after planting', image_url: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'crop-3', crop: 'Eggplant', category: 'Vegetables', best_planting_season: 'September-October', recommended_fertilizers: 'Organic fertilizer, Complete fertilizer', common_diseases: 'Fruit borer, Bacterial wilt', pest_management: 'Pruning, insecticide spraying', expected_harvest: '70-80 days after transplanting', image_url: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'crop-4', crop: 'Coconut', category: 'Fruits', best_planting_season: 'Year-round (rainy season preferred)', recommended_fertilizers: 'Organic fertilizer', common_diseases: 'Scale insect, Leaf blight', pest_management: 'Remove infected leaves', expected_harvest: '12 months after flowering', image_url: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'crop-5', crop: 'Native Chicken', category: 'Livestock', best_planting_season: 'Any time (avoid extreme heat)', recommended_fertilizers: 'Commercial starter feeds', common_diseases: 'Newcastle disease', pest_management: 'Vaccination at 2 weeks', expected_harvest: '4-5 months for slaughter', image_url: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
];

const categories = ['All', 'Rice', 'Corn', 'Vegetables', 'Fruits', 'Livestock'];

export default function CropInformationCenter() {
  const [crops, setCrops] = useState<CropInfo[]>(fallbackCropInfo);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [error, setError] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [selected, setSelected] = useState<CropInfo | null>(null);

  useEffect(() => {
    if (!supabase) return;
    async function load() {
      const { data, error: fetchError } = await supabase!.from('crop_information').select('*').order('crop', { ascending: true });
      if (fetchError) setError(fetchError.message);
      if (data?.length) setCrops(data as CropInfo[]);
      setLoading(false);
    }
    void load();
  }, []);

  useEffect(() => {
    if (selected) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => { document.body.style.overflow = ''; };
  }, [selected]);

  const visible = activeCategory === 'All' ? crops : crops.filter((c) => c.category === activeCategory);

  return (
    <section>
      <div className="bg-gradient-to-br from-emerald-800 via-emerald-700 to-green-600 py-16 text-white sm:py-24">
        <div className="container-page">
          <SectionHeader eyebrow="Agriculture" title="Crop Information Center" />
        </div>
      </div>

      <div className="container-page py-8 sm:py-12">
        {error ? <p className="mb-5 rounded-lg bg-amber-50 p-4 text-sm font-bold text-amber-800">Showing sample data. Supabase error: {error}</p> : null}

        <div className="mb-6 flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`rounded-full px-4 py-2 text-sm font-black transition-colors duration-200 ${activeCategory === cat ? 'bg-emerald-700 text-white' : 'border border-emerald-200 bg-white text-emerald-800 hover:bg-emerald-50'}`}
            >
              {cat}
            </button>
          ))}
        </div>

        {loading ? <LoadingSpinner label="Loading crop information" /> : visible.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-slate-200 p-16 text-center">
            <p className="text-lg font-black text-slate-950">No crops found</p>
            <p className="mt-2 text-sm text-slate-600">Check back soon for updated crop information.</p>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {visible.map((crop) => (
              <article
                key={crop.id}
                className="card cursor-pointer overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:shadow-xl"
                onClick={() => setSelected(crop)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setSelected(crop); }}
                tabIndex={0}
                role="button"
                aria-label={`View details for ${crop.crop}`}
              >
                {crop.image_url ? (
                  <img src={crop.image_url} alt="" className="h-44 w-full rounded-t-3xl object-cover" loading="lazy" />
                ) : (
                  <div className="-mx-5 -mt-5 mb-4 flex h-44 items-center justify-center bg-gradient-to-br from-emerald-100 via-green-50 to-emerald-50">
                    <svg className="h-14 w-14 text-emerald-600/40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.4"><path d="M12 2v4m0 0a4 4 0 0 1 4 4v2m-4-6a4 4 0 0 0-4 4v2m0 0a4 4 0 0 0 4 4h2m-6-6h12M12 22v-4m0 0a4 4 0 0 1-4-4v-2m4 6a4 4 0 0 0 4-4v-2" /></svg>
                  </div>
                )}
                <div className="p-5 pt-0">
                  <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-black uppercase tracking-wide text-emerald-700 ring-1 ring-emerald-200">{crop.category}</span>
                  <h3 className="mt-3 text-lg font-black text-slate-950">{crop.crop}</h3>
                  <div className="mt-3 grid gap-2 text-sm text-slate-600">
                    <p><span className="font-bold text-slate-800">Planting:</span> {crop.best_planting_season}</p>
                    <p><span className="font-bold text-slate-800">Harvest:</span> {crop.expected_harvest}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {selected ? (
        <div
          className="fixed inset-0 z-40 grid place-items-center overflow-y-auto bg-slate-950/60 px-4 py-8 backdrop-blur-sm"
          onClick={() => setSelected(null)}
          onKeyDown={(e) => { if (e.key === 'Escape') setSelected(null); }}
          role="dialog"
          aria-modal="true"
          aria-label={selected.crop}
        >
          <article className="w-full max-w-2xl rounded-3xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            {selected.image_url ? (
              <img src={selected.image_url} alt="" className="h-56 w-full rounded-t-3xl object-cover" />
            ) : (
              <div className="h-24 rounded-t-3xl bg-gradient-to-br from-emerald-800 via-emerald-700 to-green-600" />
            )}
            <div className="grid gap-4 p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-black uppercase tracking-wide text-emerald-700 ring-1 ring-emerald-200">{selected.category}</span>
                  <h2 className="mt-4 font-serif text-3xl font-bold leading-tight text-slate-950">{selected.crop}</h2>
                </div>
                <button type="button" onClick={() => setSelected(null)} className="shrink-0 rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Close">
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M6 6 18 18M18 6 6 18" /></svg>
                </button>
              </div>
              <div className="grid gap-4">
                <div>
                  <p className="text-xs font-black uppercase tracking-wider text-slate-500">Best Planting Season</p>
                  <p className="mt-1 text-sm text-slate-700">{selected.best_planting_season}</p>
                </div>
                <div>
                  <p className="text-xs font-black uppercase tracking-wider text-slate-500">Recommended Fertilizers</p>
                  <p className="mt-1 text-sm text-slate-700">{selected.recommended_fertilizers}</p>
                </div>
                <div>
                  <p className="text-xs font-black uppercase tracking-wider text-slate-500">Common Diseases</p>
                  <p className="mt-1 text-sm text-slate-700">{selected.common_diseases}</p>
                </div>
                <div>
                  <p className="text-xs font-black uppercase tracking-wider text-slate-500">Pest Management</p>
                  <p className="mt-1 text-sm text-slate-700">{selected.pest_management}</p>
                </div>
                <div>
                  <p className="text-xs font-black uppercase tracking-wider text-slate-500">Expected Harvest</p>
                  <p className="mt-1 text-sm text-slate-700">{selected.expected_harvest}</p>
                </div>
              </div>
            </div>
          </article>
        </div>
      ) : null}
    </section>
  );
}
