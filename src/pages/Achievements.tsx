import { useCallback, useEffect, useMemo, useState } from 'react';
import SectionHeader from '../components/SectionHeader';
import { ACHIEVEMENT_CATEGORIES, fallbackAchievements } from '../data';
import { fetchAchievements, isSupabaseConfigured } from '../lib/supabaseClient';
import type { Achievement, AchievementCategory } from '../types';

export default function Achievements() {
  const [achievements, setAchievements] = useState<typeof fallbackAchievements>([]);
  const [activeCategory, setActiveCategory] = useState<AchievementCategory | 'all'>('all');
  const [loading, setLoading] = useState(true);
  const [selectedAchievement, setSelectedAchievement] = useState<Achievement | null>(null);

  const closeModal = useCallback(() => setSelectedAchievement(null), []);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') closeModal();
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [closeModal]);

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
            <article key={item.id} className="card group flex cursor-pointer flex-col items-center text-center transition-all duration-200 hover:-translate-y-1 hover:border-sky-200 hover:shadow-2xl hover:shadow-sky-900/10" onClick={() => setSelectedAchievement(item)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedAchievement(item); } }} role="button" tabIndex={0} aria-label={`View details for ${item.full_name}`}>
              {item.photo_url ? (
                <img src={item.photo_url} alt={item.full_name} className="h-44 w-full rounded-2xl object-cover ring-4 ring-white shadow-lg transition-transform duration-200 group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:scale-100" loading="lazy" />
              ) : (
                <span className="grid h-44 w-full rounded-2xl bg-gradient-to-br from-sky-100 to-emerald-100 font-serif text-5xl font-bold text-[var(--civic-blue)] ring-4 ring-white shadow-lg">
                  <span className="place-self-center">{item.full_name.charAt(0)}</span>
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

      {selectedAchievement ? (
        <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/60 px-4 py-8 backdrop-blur-sm" onClick={closeModal} onKeyDown={(e) => { if (e.key === 'Escape') closeModal(); }} role="dialog" aria-modal="true" aria-label={`Details for ${selectedAchievement.full_name}`}>
          <div className="w-full max-w-lg rounded-3xl border border-sky-100 bg-white p-6 shadow-2xl sm:p-8" onClick={(e) => e.stopPropagation()}>
            <div className="flex flex-col items-center text-center">
              {selectedAchievement.photo_url ? (
                <img src={selectedAchievement.photo_url} alt={selectedAchievement.full_name} className="h-56 w-full rounded-2xl object-cover ring-4 ring-white shadow-xl" />
              ) : (
                <span className="grid h-56 w-full rounded-2xl bg-gradient-to-br from-sky-100 to-emerald-100 font-serif text-6xl font-bold text-[var(--civic-blue)] ring-4 ring-white shadow-xl">
                  <span className="place-self-center">{selectedAchievement.full_name.charAt(0)}</span>
                </span>
              )}
              <span className="mt-5 inline-flex rounded-full bg-amber-50 px-4 py-1.5 text-xs font-black uppercase tracking-[0.14em] text-amber-800 ring-1 ring-amber-200">
                {selectedAchievement.category}
              </span>
              <h2 className="mt-4 font-serif text-3xl font-bold text-slate-950">{selectedAchievement.full_name}</h2>
              <p className="mt-3 text-base leading-7 text-slate-700">{selectedAchievement.achievement}</p>
              {selectedAchievement.year ? (
                <p className="mt-4 text-sm font-bold text-slate-500">{selectedAchievement.year}</p>
              ) : null}
              <button type="button" onClick={closeModal} className="btn-primary mt-8 w-full sm:w-auto">
                Close
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
