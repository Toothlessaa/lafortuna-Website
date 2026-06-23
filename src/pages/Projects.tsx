import { useEffect, useState } from 'react';
import SectionHeader from '../components/SectionHeader';
import LoadingSpinner from '../components/LoadingSpinner';
import { barangayProjects, innovationPrograms, pageHeroes } from '../data';
import { supabase } from '../lib/supabaseClient';
import type { BarangayProject } from '../types';

export default function Projects() {
  const [projects, setProjects] = useState<BarangayProject[]>(barangayProjects);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [error, setError] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');

  useEffect(() => {
    if (!supabase) return;
    async function load() {
      const { data, error: fetchError } = await supabase!.from('projects').select('*').order('created_at', { ascending: false }).limit(50);
      if (fetchError) setError(fetchError.message);
      if (data?.length) setProjects(data as BarangayProject[]);
      setLoading(false);
    }
    void load();
  }, []);

  const categories = ['All', ...Array.from(new Set(projects.map((project) => project.category)))];
  const visibleProjects = activeCategory === 'All' ? projects : projects.filter((project) => project.category === activeCategory);
  const completedCount = projects.filter((project) => project.status === 'Completed').length;

  return (
    <section className="container-page py-8 sm:py-12">
      <SectionHeader eyebrow={pageHeroes.projects.eyebrow} title={pageHeroes.projects.title} description={pageHeroes.projects.description} />

      {error ? <p className="mb-5 rounded-lg bg-amber-50 p-4 text-sm font-bold text-amber-800">Showing local sample data. Supabase error: {error}</p> : null}
      {loading ? <LoadingSpinner label="Loading projects" /> : <>
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Completed" value={completedCount} />
        <StatCard label="Categories" value={categories.length - 1} />
        <StatCard label="Latest Year" value={projects[0]?.year ?? 'N/A'} />
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        {categories.map((category) => (
          <button
            key={category}
            type="button"
            onClick={() => setActiveCategory(category)}
            className={`rounded-full px-4 py-2 text-sm font-black transition-colors duration-200 ${activeCategory === category ? 'bg-sky-700 text-white' : 'border border-sky-200 bg-white text-sky-800 hover:bg-sky-50'}`}
          >
            {category}
          </button>
        ))}
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {visibleProjects.map((project) => (
          <article key={project.id} className="card overflow-hidden p-0">
            <div className="grid h-36 place-items-center bg-gradient-to-br from-sky-100 via-emerald-50 to-white text-sky-800">
              <svg aria-hidden="true" className="h-14 w-14" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 21V7l8-4 8 4v14" />
                <path d="M9 21v-8h6v8" />
                <path d="M9 9h.01M15 9h.01" />
              </svg>
            </div>
            <div className="p-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-black uppercase tracking-wide text-emerald-700">{project.status}</span>
                <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-black uppercase tracking-wide text-sky-800">{project.year}</span>
              </div>
              <p className="mt-4 text-xs font-black uppercase tracking-[0.18em] text-slate-500">{project.category}</p>
              <h3 className="mt-2 text-lg font-black text-slate-950">{project.title}</h3>
              <p className="mt-3 text-sm leading-6 text-slate-600">{project.description}</p>
            </div>
          </article>
        ))}
      </div>
      <div className="mt-10 grid gap-5 md:grid-cols-3">
        {innovationPrograms.map((program) => <article key={program.title} className="card"><h3 className="text-lg font-black text-slate-950">{program.title}</h3><p className="mt-3 text-sm leading-6 text-slate-600">{program.detail}</p></article>)}
      </div>
      </>}
    </section>
  );
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-2xl border border-sky-100 bg-white p-5 shadow-sm">
      <p className="text-sm font-black uppercase tracking-[0.16em] text-sky-800">{label}</p>
      <p className="mt-2 font-serif text-3xl font-bold text-slate-950">{value}</p>
    </div>
  );
}
