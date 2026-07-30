import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import OrdinanceCard from '../components/OrdinanceCard';
import SectionHeader from '../components/SectionHeader';
import { fallbackOrdinances } from '../data';
import { supabase } from '../lib/supabaseClient';
import type { Ordinance } from '../types';

const ALL_CATEGORIES = 'All Categories';

export default function Ordinances() {
  const [ordinances, setOrdinances] = useState<Ordinance[]>(fallbackOrdinances);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState(ALL_CATEGORIES);

  useEffect(() => {
    async function load() {
      if (!supabase) { setLoading(false); return; }
      const { data, error } = await supabase.from('ordinances').select('*').order('updated_at', { ascending: false }).limit(100);
      if (error) console.warn('Failed to fetch ordinances:', error.message);
      if (data?.length) setOrdinances(data as Ordinance[]);
      setLoading(false);
    }
    void load();
  }, []);

  const categories = useMemo(() => {
    const set = new Set(ordinances.map((o) => o.category).filter((c): c is string => Boolean(c)));
    return [ALL_CATEGORIES, ...Array.from(set).sort()];
  }, [ordinances]);

  const filtered = useMemo(() => {
    let result = ordinances;
    if (activeCategory !== ALL_CATEGORIES) {
      result = result.filter((o) => o.category === activeCategory);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter((o) => o.title.toLowerCase().includes(q) || o.content.toLowerCase().includes(q));
    }
    return result;
  }, [ordinances, activeCategory, search]);

  return (
    <>
      <section className="border-b border-slate-200 bg-white/60 py-10 backdrop-blur sm:py-14">
        <div className="container-page">
          <nav className="mb-4 text-xs font-medium text-slate-400">
            <Link to="/" className="hover:text-sky-700">Home</Link>
            <span className="mx-2">›</span>
            <span className="text-slate-700">Ordinances</span>
          </nav>
          <SectionHeader eyebrow="Legislation" title="Barangay Ordinances" description="Browse the official ordinances of Barangay La Fortuna." />
          <div className="relative max-w-md">
            <svg className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path d="m21 21-4.35-4.35M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z" strokeLinecap="round" />
            </svg>
            <input
              type="search"
              placeholder="Search ordinances..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input w-full rounded-xl border-slate-200 py-3 pl-11 pr-4 text-sm"
            />
          </div>
        </div>
      </section>

      <section className="container-page py-10 sm:py-14">
        <div className="mb-8 flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`rounded-full px-4 py-2 text-xs font-black uppercase tracking-wide transition-all duration-200 ${
                activeCategory === cat
                  ? 'bg-[var(--civic-navy)] text-white shadow-md'
                  : 'border border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-sky-200 border-t-[var(--civic-navy)]" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-slate-200 px-6 py-20 text-center">
            <p className="text-lg font-black text-slate-800">{search ? 'No matching ordinances' : 'No ordinances yet'}</p>
            <p className="mt-1 text-sm text-slate-500">{search ? 'Try a different search term.' : 'Check back later for new ordinances.'}</p>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((ordinance) => (
              <OrdinanceCard key={ordinance.id} ordinance={ordinance} />
            ))}
          </div>
        )}
      </section>
    </>
  );
}
