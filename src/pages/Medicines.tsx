import { useEffect, useMemo, useState } from 'react';
import SectionHeader from '../components/SectionHeader';
import { MEDICINE_CATEGORIES, fallbackMedicines, getStockLevel, stockLevelConfig } from '../data';
import { fetchMedicines, isSupabaseConfigured } from '../lib/supabaseClient';
import type { Medicine, MedicineCategory, StockLevel } from '../types';

export default function Medicines() {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [activeCategory, setActiveCategory] = useState<MedicineCategory | 'all'>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void (async () => {
      const data = await fetchMedicines();
      if (!active) return;
      if (data.length > 0) {
        setMedicines(data);
      } else if (!isSupabaseConfigured) {
        setMedicines(fallbackMedicines);
      }
      setLoading(false);
    })();
    return () => { active = false; };
  }, []);

  const filtered = useMemo(() => {
    let items = medicines;
    if (activeCategory !== 'all') {
      items = items.filter((med) => med.category === activeCategory);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      items = items.filter((med) => med.name.toLowerCase().includes(q) || med.notes?.toLowerCase().includes(q));
    }
    return items;
  }, [medicines, activeCategory, search]);

  const grouped = useMemo(() => {
    const map: Record<string, Medicine[]> = {};
    for (const med of filtered) {
      if (!map[med.category]) map[med.category] = [];
      map[med.category].push(med);
    }
    return map;
  }, [filtered]);

  const lowStockCount = medicines.filter((med) => getStockLevel(med.stock, med.threshold) === 'out' || getStockLevel(med.stock, med.threshold) === 'low').length;
  const lastUpdated = medicines.length > 0
    ? medicines.reduce((latest, med) => med.updated_at > latest ? med.updated_at : latest, medicines[0].updated_at)
    : null;

  return (
    <section className="container-page py-8 sm:py-12">
      <SectionHeader
        eyebrow="Health Services"
        title="Medicine Availability"
        description="Check which medicines are currently in stock at the Barangay La Fortuna Health Center. Stock levels are updated by health center staff."
      />

      {lastUpdated ? (
        <div className="mb-6 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm leading-6 text-sky-900">
          <p className="font-black">Last updated: {new Date(lastUpdated).toLocaleString()}</p>
          {lowStockCount > 0 ? (
            <p className="mt-1 font-bold">{lowStockCount} medicine{lowStockCount > 1 ? 's are' : ' is'} low in stock or out of stock.</p>
          ) : (
            <p className="mt-1">All medicines are adequately stocked.</p>
          )}
          <p className="mt-2 text-xs">Stock is counted per box. Each box may contain multiple pieces (for example, 100 tablets per box).</p>
        </div>
      ) : null}

      <div className="mb-6 grid gap-4 sm:flex sm:items-center sm:gap-4">
        <label className="grid gap-1 text-xs font-black uppercase tracking-[0.16em] text-slate-500 sm:min-w-[280px]">
          <span>Search</span>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by medicine name..."
            className="input min-h-11 py-2 text-sm normal-case tracking-normal"
          />
        </label>
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter by category">
          <button
            type="button"
            role="tab"
            aria-selected={activeCategory === 'all'}
            onClick={() => setActiveCategory('all')}
            className={`inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-xs font-black transition-colors duration-200 ${
              activeCategory === 'all'
                ? 'border-[var(--civic-blue)] bg-sky-50 text-[var(--civic-blue)] ring-2 ring-[var(--civic-blue)]/20'
                : 'border-[var(--border-line)] bg-white text-slate-700 hover:border-[var(--civic-blue)] hover:text-[var(--civic-blue)]'
            }`}
          >
            All
          </button>
          {MEDICINE_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={activeCategory === cat}
              onClick={() => setActiveCategory(cat)}
              className={`inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-xs font-black transition-colors duration-200 ${
                activeCategory === cat
                  ? 'border-[var(--civic-blue)] bg-sky-50 text-[var(--civic-blue)] ring-2 ring-[var(--civic-blue)]/20'
                  : 'border-[var(--border-line)] bg-white text-slate-700 hover:border-[var(--civic-blue)] hover:text-[var(--civic-blue)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="card grid gap-4 py-10 text-center">
          <p className="text-sm text-slate-600">Loading medicines...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card grid gap-2 py-10 text-center">
          <p className="text-base font-black text-slate-950">
            {search ? 'No medicines match your search' : 'No medicines available'}
          </p>
          <p className="text-sm text-slate-600">
            {search ? 'Try a different name or browse a different category.' : 'Check back later for updates from the health center.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-8">
          {Object.entries(grouped).map(([category, items]) => (
            <section key={category} aria-labelledby={`cat-${category.replace(/\s+/g, '-')}`}>
              <h2 id={`cat-${category.replace(/\s+/g, '-')}`} className="font-serif text-2xl font-bold text-slate-950">{category}</h2>
              <p className="mt-1 text-sm text-slate-600">{items.length} medicine{items.length > 1 ? 's' : ''}</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((med) => {
                  const level = getStockLevel(med.stock, med.threshold);
                  const cfg = stockLevelConfig[level];
                  return (
                    <article key={med.id} className="card flex flex-col">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-base font-black text-slate-950">{med.name}</h3>
                        <span className={`inline-flex shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase tracking-[0.14em] ring-1 ${cfg.bg} ${cfg.color} ${cfg.ring}`}>
                          <span className={`mr-1.5 inline-block h-1.5 w-1.5 rounded-full ${level === 'out' ? 'bg-red-500' : level === 'low' ? 'bg-amber-500' : level === 'medium' ? 'bg-sky-500' : 'bg-emerald-500'}`} />
                          {cfg.label}
                        </span>
                      </div>
                      <div className="mt-4 grid grid-cols-2 gap-2">
                        <div className="rounded-lg bg-slate-50 p-2 text-center ring-1 ring-slate-200">
                          <p className="text-lg font-black text-slate-950">{med.stock}</p>
                          <p className="text-[10px] font-black uppercase tracking-[0.14em] text-slate-500">{med.unit}</p>
                        </div>
                      </div>
                      {med.notes ? (
                        <p className="mt-2 text-xs text-slate-500 italic">{med.notes}</p>
                      ) : null}
                      {level === 'out' || level === 'low' ? (
                        <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 ring-1 ring-amber-200">
                          {level === 'out' ? 'Currently unavailable' : 'Low stock - refill needed'}
                        </p>
                      ) : null}
                      <p className="mt-auto pt-3 text-[10px] text-slate-400">
                        Updated {new Date(med.updated_at).toLocaleDateString()}
                      </p>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </section>
  );
}
