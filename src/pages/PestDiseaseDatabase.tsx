import { useEffect, useState } from 'react';
import SectionHeader from '../components/SectionHeader';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';
import type { DiseaseEntry } from '../types';

const fallbackDiseases: DiseaseEntry[] = [
  { id: 'dis-1', name: 'Rice Blast', affected_crops: 'Rice', symptoms: 'Diamond-shaped lesions on leaves, white-gray center with brown border', prevention: 'Plant resistant varieties, avoid excessive nitrogen', treatment: 'Apply fungicide at early signs', severity: 'Severe', image_url: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'dis-2', name: 'Corn Borer', affected_crops: 'Corn', symptoms: 'Small holes in leaves, tunneled stalks', prevention: 'Plant early, use resistant hybrids', treatment: 'Apply carbaryl or Bacillus thuringiensis', severity: 'Moderate', image_url: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'dis-3', name: 'Newcastle Disease', affected_crops: 'Chicken', symptoms: 'Respiratory distress, greenish diarrhea', prevention: 'Vaccinate at 2 weeks and 6 weeks', treatment: 'No cure — focus on prevention', severity: 'Critical', image_url: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'dis-4', name: 'Bacterial Wilt', affected_crops: 'Eggplant, Tomato, Pepper', symptoms: 'Sudden wilting of leaves, vascular tissue turns brown', prevention: 'Crop rotation, use disease-free seedlings', treatment: 'Remove infected plants, apply Trichoderma', severity: 'Severe', image_url: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
];

const severityFilter = ['All', 'Mild', 'Moderate', 'Severe', 'Critical'];

const severityBorder: Record<string, string> = {
  Mild: 'border-l-green-400',
  Moderate: 'border-l-amber-400',
  Severe: 'border-l-orange-500',
  Critical: 'border-l-red-600',
};

const severityBadge: Record<string, string> = {
  Mild: 'bg-green-50 text-green-700',
  Moderate: 'bg-amber-50 text-amber-700',
  Severe: 'bg-orange-50 text-orange-700',
  Critical: 'bg-red-50 text-red-700',
};

export default function PestDiseaseDatabase() {
  const [diseases, setDiseases] = useState<DiseaseEntry[]>(fallbackDiseases);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [severityFilterActive, setSeverityFilterActive] = useState('All');
  const [selected, setSelected] = useState<DiseaseEntry | null>(null);

  useEffect(() => {
    if (!supabase) return;
    async function load() {
      const { data, error: fetchError } = await supabase!.from('disease_knowledge_base').select('*').order('name', { ascending: true });
      if (fetchError) setError(fetchError.message);
      if (data?.length) setDiseases(data as DiseaseEntry[]);
      setLoading(false);
    }
    void load();
  }, []);

  useEffect(() => {
    if (selected) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => { document.body.style.overflow = ''; };
  }, [selected]);

  const visible = diseases.filter((d) => {
    if (severityFilterActive !== 'All' && d.severity !== severityFilterActive) return false;
    if (search) {
      const q = search.toLowerCase();
      return d.name.toLowerCase().includes(q) || d.affected_crops.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <section>
      <div className="bg-gradient-to-br from-emerald-800 via-emerald-700 to-green-600 py-16 text-white sm:py-24">
        <div className="container-page">
          <SectionHeader eyebrow="Agriculture" title="Pest & Disease Database" />
        </div>
      </div>

      <div className="container-page py-8 sm:py-12">
        {error ? <p className="mb-5 rounded-lg bg-amber-50 p-4 text-sm font-bold text-amber-800">Showing sample data. Supabase error: {error}</p> : null}

        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative max-w-sm">
            <svg className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M21 21l-4.35-4.35M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z" /></svg>
            <input
              type="text"
              placeholder="Search disease or crop..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-11"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {severityFilter.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSeverityFilterActive(s)}
                className={`rounded-full px-4 py-2 text-sm font-black transition-colors duration-200 ${severityFilterActive === s ? 'bg-emerald-700 text-white' : 'border border-emerald-200 bg-white text-emerald-800 hover:bg-emerald-50'}`}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {loading ? <LoadingSpinner label="Loading disease database" /> : visible.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-slate-200 p-16 text-center">
            <p className="text-lg font-black text-slate-950">No entries found</p>
            <p className="mt-2 text-sm text-slate-600">Try adjusting your search or filter.</p>
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {visible.map((disease) => (
              <article
                key={disease.id}
                className={`card cursor-pointer overflow-hidden border-l-4 transition-all duration-200 hover:-translate-y-1 hover:shadow-xl ${severityBorder[disease.severity] ?? 'border-l-slate-300'}`}
                onClick={() => setSelected(disease)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setSelected(disease); }}
                tabIndex={0}
                role="button"
                aria-label={`View details for ${disease.name}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-lg font-black text-slate-950">{disease.name}</h3>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${severityBadge[disease.severity] ?? ''}`}>{disease.severity}</span>
                </div>
                <p className="mt-3 text-sm text-slate-600">
                  <span className="font-bold text-slate-800">Affected Crops:</span> {disease.affected_crops}
                </p>
                <p className="mt-2 line-clamp-2 text-sm text-slate-600">
                  <span className="font-bold text-slate-800">Symptoms:</span> {disease.symptoms}
                </p>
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
          aria-label={selected.name}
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
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${severityBadge[selected.severity] ?? ''}`}>{selected.severity}</span>
                  <h2 className="mt-4 font-serif text-3xl font-bold leading-tight text-slate-950">{selected.name}</h2>
                  <p className="mt-1 text-sm text-slate-600"><span className="font-bold">Affected Crops:</span> {selected.affected_crops}</p>
                </div>
                <button type="button" onClick={() => setSelected(null)} className="shrink-0 rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Close">
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M6 6 18 18M18 6 6 18" /></svg>
                </button>
              </div>
              <div className="grid gap-4">
                <div>
                  <p className="text-xs font-black uppercase tracking-wider text-slate-500">Symptoms</p>
                  <p className="mt-1 text-sm text-slate-700">{selected.symptoms}</p>
                </div>
                <div>
                  <p className="text-xs font-black uppercase tracking-wider text-slate-500">Prevention</p>
                  <p className="mt-1 text-sm text-slate-700">{selected.prevention}</p>
                </div>
                <div>
                  <p className="text-xs font-black uppercase tracking-wider text-slate-500">Treatment</p>
                  <p className="mt-1 text-sm text-slate-700">{selected.treatment}</p>
                </div>
              </div>
            </div>
          </article>
        </div>
      ) : null}
    </section>
  );
}
