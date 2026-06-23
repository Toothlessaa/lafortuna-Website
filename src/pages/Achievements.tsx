import { useEffect, useMemo, useState } from 'react';
import SectionHeader from '../components/SectionHeader';
import { ACHIEVEMENT_CATEGORIES, fallbackAchievements } from '../data';
import { fetchAchievements, isSupabaseConfigured } from '../lib/supabaseClient';
import type { AchievementCategory } from '../types';

export default function Achievements() {
  const [achievements, setAchievements] = useState<typeof fallbackAchievements>([]);
  const [activeCategory, setActiveCategory] = useState<AchievementCategory | 'all'>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    void (async () => {
      const data = await fetchAchievements();
      if (!active) return;
      if (data.length > 0) {
        setAchievements(data);
      } else if (!isSupabaseConfigured) {
        setAchievements(fallbackAchievements);
      }
      setLoading(false);
    })();
    return () => { active = false; };
  }, []);

  const filtered = useMemo(() => {
    if (activeCategory === 'all') return achievements;
    return achievements.filter((a) => a.category === activeCategory);
  }, [achievements, activeCategory]);

  return (
    <section className="container-page py-8 sm:py-12">
      <SectionHeader
        eyebrow="Community Pride"
        title="Achievements & Recognition"
        description="Celebrating the students, athletes, volunteers, and outstanding citizens who make Barangay La Fortuna a great place to live."
      />

      <div className="mb-8 flex flex-wrap gap-1.5" role="tablist" aria-label="Filter by category">
        {ACHIEVEMENT_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            role="tab"
            aria-selected={activeCategory === cat}
            onClick={() => setActiveCategory(activeCategory === cat ? 'all' : cat)}
            className={`inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full border px-4 py-2 text-xs font-black transition-colors duration-200 ${
              activeCategory === cat
                ? 'border-[var(--civic-blue)] bg-sky-50 text-[var(--civic-blue)] ring-2 ring-[var(--civic-blue)]/20'
                : 'border-[var(--border-line)] bg-white text-slate-700 hover:border-[var(--civic-blue)] hover:text-[var(--civic-blue)]'
            }`}
          >
            {cat}
          </button>
        ))}
        {activeCategory !== 'all' ? (
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-600 transition-colors duration-200 hover:border-red-300 hover:text-red-700"
          >
            Clear filter
          </button>
        ) : null}
      </div>

      {loading ? (
        <div className="card grid gap-4 py-10 text-center">
          <p className="text-sm text-slate-600">Loading achievements...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card grid gap-2 py-10 text-center">
          <p className="text-base font-black text-slate-950">No achievements yet</p>
          <p className="text-sm text-slate-600">Achievements will appear here once they are added by the barangay.</p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item) => (
            <article key={item.id} className="card group flex flex-col items-center text-center transition-all duration-200 hover:-translate-y-1 hover:border-sky-200 hover:shadow-2xl hover:shadow-sky-900/10">
              {item.photo_url ? (
                <img src={item.photo_url} alt={item.full_name} className="h-28 w-28 rounded-full object-cover ring-4 ring-white shadow-lg transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none motion-reduce:scale-100" loading="lazy" />
              ) : (
                <span className="grid h-28 w-28 place-items-center rounded-full bg-gradient-to-br from-sky-100 to-emerald-100 font-serif text-4xl font-bold text-[var(--civic-blue)] ring-4 ring-white shadow-lg">
                  {item.full_name.charAt(0)}
                </span>
              )}
              <span className="mt-4 inline-flex rounded-full bg-amber-50 px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em] text-amber-800 ring-1 ring-amber-200">
                {item.category}
              </span>
              <h3 className="mt-3 text-lg font-black text-slate-950">{item.full_name}</h3>
              <p className="mt-1 text-sm leading-6 text-slate-600">{item.achievement}</p>
              {item.year ? (
                <p className="mt-2 text-xs font-bold text-slate-500">{item.year}</p>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
