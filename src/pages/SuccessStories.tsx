import { useEffect, useState } from 'react';
import SectionHeader from '../components/SectionHeader';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';
import type { SuccessStory } from '../types';

const fallbackStories: SuccessStory[] = [
  { id: 'story-1', farmer_name: 'Juan Dela Cruz', story: 'Started with 0.5 hectare of rice. Through the DA training program, learned modern farming techniques and increased yield by 200%. Now supplies rice to the entire barangay.', achievements: 'Best Farmer 2025, 200% yield increase', photo_url: null, is_featured: true, farmer_id: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'story-2', farmer_name: 'Maria Santos', story: 'Transformed her backyard into a thriving vegetable garden using organic methods. Now sells fresh vegetables to the local market and trains other women in organic farming.', achievements: 'Organic Farming Advocate 2024', photo_url: null, is_featured: true, farmer_id: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'story-3', farmer_name: 'Pedro Reyes', story: 'With assistance from the MAO, established a native chicken farm with 100 heads. Now has over 500 chickens and supplies eggs to the community.', achievements: 'Livestock Program Graduate', photo_url: null, is_featured: false, farmer_id: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
];

function getInitials(name: string) {
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
}

export default function SuccessStories() {
  const [stories, setStories] = useState<SuccessStory[]>(fallbackStories);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<SuccessStory | null>(null);

  useEffect(() => {
    if (!supabase) return;
    async function load() {
      const { data, error: fetchError } = await supabase!.from('success_stories').select('*').order('created_at', { ascending: false });
      if (fetchError) setError(fetchError.message);
      if (data?.length) setStories(data as SuccessStory[]);
      setLoading(false);
    }
    void load();
  }, []);

  useEffect(() => {
    if (selected) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => { document.body.style.overflow = ''; };
  }, [selected]);

  const featured = stories.filter((s) => s.is_featured);
  const regular = stories.filter((s) => !s.is_featured);

  return (
    <section>
      <div className="bg-gradient-to-br from-emerald-800 via-emerald-700 to-green-600 py-16 text-white sm:py-24">
        <div className="container-page">
          <SectionHeader eyebrow="Agriculture" title="Farmer Success Stories" />
        </div>
      </div>

      <div className="container-page py-8 sm:py-12">
        {error ? <p className="mb-5 rounded-lg bg-amber-50 p-4 text-sm font-bold text-amber-800">Showing sample data. Supabase error: {error}</p> : null}

        {loading ? <LoadingSpinner label="Loading success stories" /> : stories.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-slate-200 p-16 text-center">
            <p className="text-lg font-black text-slate-950">No stories yet</p>
            <p className="mt-2 text-sm text-slate-600">Check back soon for inspiring farmer success stories.</p>
          </div>
        ) : (
          <>
            {featured.length > 0 ? (
              <div className="mb-10">
                <h3 className="mb-6 text-xl font-black text-slate-950">Featured Stories</h3>
                <div className="grid gap-6 md:grid-cols-2">
                  {featured.map((story) => (
                    <article
                      key={story.id}
                      className="card cursor-pointer overflow-hidden transition-all duration-200 hover:-translate-y-1 hover:shadow-xl"
                      onClick={() => setSelected(story)}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setSelected(story); }}
                      tabIndex={0}
                      role="button"
                      aria-label={`Read ${story.farmer_name}'s story`}
                    >
                      <div className="flex items-center gap-4">
                        {story.photo_url ? (
                          <img src={story.photo_url} alt="" className="h-16 w-16 rounded-full object-cover" loading="lazy" />
                        ) : (
                          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-lg font-black text-emerald-700">
                            {getInitials(story.farmer_name)}
                          </div>
                        )}
                        <div>
                          <h4 className="text-lg font-black text-slate-950">{story.farmer_name}</h4>
                          <span className="inline-block mt-1 rounded-full bg-emerald-50 px-3 py-0.5 text-[10px] font-black uppercase tracking-wide text-emerald-700 ring-1 ring-emerald-200">Featured</span>
                        </div>
                      </div>
                      <p className="mt-4 line-clamp-4 text-sm leading-6 text-slate-600">{story.story}</p>
                      {story.achievements ? <p className="mt-3 text-xs font-bold text-emerald-700">{story.achievements}</p> : null}
                    </article>
                  ))}
                </div>
              </div>
            ) : null}

            {regular.length > 0 ? (
              <div>
                <h3 className="mb-6 text-xl font-black text-slate-950">More Stories</h3>
                <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {regular.map((story) => (
                    <article
                      key={story.id}
                      className="card cursor-pointer transition-all duration-200 hover:-translate-y-1 hover:shadow-xl"
                      onClick={() => setSelected(story)}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setSelected(story); }}
                      tabIndex={0}
                      role="button"
                      aria-label={`Read ${story.farmer_name}'s story`}
                    >
                      <div className="flex items-center gap-3">
                        {story.photo_url ? (
                          <img src={story.photo_url} alt="" className="h-12 w-12 rounded-full object-cover" loading="lazy" />
                        ) : (
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-black text-emerald-700">
                            {getInitials(story.farmer_name)}
                          </div>
                        )}
                        <h4 className="font-black text-slate-950">{story.farmer_name}</h4>
                      </div>
                      <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">{story.story}</p>
                      {story.achievements ? <p className="mt-2 text-xs font-bold text-emerald-700">{story.achievements}</p> : null}
                    </article>
                  ))}
                </div>
              </div>
            ) : null}
          </>
        )}
      </div>

      {selected ? (
        <div
          className="fixed inset-0 z-40 grid place-items-center overflow-y-auto bg-slate-950/60 px-4 py-8 backdrop-blur-sm"
          onClick={() => setSelected(null)}
          onKeyDown={(e) => { if (e.key === 'Escape') setSelected(null); }}
          role="dialog"
          aria-modal="true"
          aria-label={`${selected.farmer_name}'s story`}
        >
          <article className="w-full max-w-2xl rounded-3xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="h-24 rounded-t-3xl bg-gradient-to-br from-emerald-800 via-emerald-700 to-green-600" />
            <div className="grid gap-4 p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  {selected.photo_url ? (
                    <img src={selected.photo_url} alt="" className="h-16 w-16 rounded-full object-cover" />
                  ) : (
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-lg font-black text-emerald-700">
                      {getInitials(selected.farmer_name)}
                    </div>
                  )}
                  <div>
                    <h2 className="font-serif text-3xl font-bold leading-tight text-slate-950">{selected.farmer_name}</h2>
                    {selected.is_featured ? <span className="mt-1 inline-block rounded-full bg-emerald-50 px-3 py-0.5 text-[10px] font-black uppercase tracking-wide text-emerald-700 ring-1 ring-emerald-200">Featured</span> : null}
                  </div>
                </div>
                <button type="button" onClick={() => setSelected(null)} className="shrink-0 rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Close">
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M6 6 18 18M18 6 6 18" /></svg>
                </button>
              </div>
              <div className="whitespace-pre-wrap text-sm leading-7 text-slate-700">{selected.story}</div>
              {selected.achievements ? (
                <div>
                  <p className="text-xs font-black uppercase tracking-wider text-slate-500">Achievements</p>
                  <p className="mt-1 text-sm font-bold text-emerald-700">{selected.achievements}</p>
                </div>
              ) : null}
            </div>
          </article>
        </div>
      ) : null}
    </section>
  );
}
