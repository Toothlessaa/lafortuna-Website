import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AgricultureBot from '../components/AgricultureBot';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';
import type { AgriculturalAlert, AgriculturalPost, AgriculturalProduct, CropInfo, DistributionProgram, PlantingCalendarEntry, SuccessStory } from '../types';

const months = ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const currentMonth = new Date().getMonth() + 1;

export default function Agriculture() {
  const [posts, setPosts] = useState<AgriculturalPost[]>([]);
  const [crops, setCrops] = useState<CropInfo[]>([]);
  const [calendar, setCalendar] = useState<PlantingCalendarEntry[]>([]);
  const [stories, setStories] = useState<SuccessStory[]>([]);
  const [programs, setPrograms] = useState<DistributionProgram[]>([]);
  const [alerts, setAlerts] = useState<AgriculturalAlert[]>([]);
  const [products, setProducts] = useState<AgriculturalProduct[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<AgriculturalProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPost, setSelectedPost] = useState<AgriculturalPost | null>(null);
  const [selectedStory, setSelectedStory] = useState<SuccessStory | null>(null);

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    async function loadAll() {
      const [postsRes, cropsRes, calRes, storiesRes, progsRes, alertsRes, prodsRes] = await Promise.all([
        supabase!.from('agricultural_posts').select('*').order('created_at', { ascending: false }).limit(6),
        supabase!.from('crop_information').select('*').order('crop'),
        supabase!.from('planting_calendar').select('*').order('sort_order'),
        supabase!.from('success_stories').select('*').eq('is_featured', true).order('created_at', { ascending: false }).limit(3),
        supabase!.from('distribution_programs').select('*').in('status', ['Upcoming', 'Ongoing']).order('start_date').limit(5),
        supabase!.from('agricultural_alerts').select('*').gt('expires_at', new Date().toISOString()).or(`expires_at.is.null`).order('created_at', { ascending: false }).limit(5),
        supabase!.from('agricultural_products').select('*').eq('is_featured', true).limit(6),
      ]);
      if (postsRes.data) setPosts(postsRes.data as AgriculturalPost[]);
      if (cropsRes.data) setCrops(cropsRes.data as CropInfo[]);
      if (calRes.data) setCalendar(calRes.data as PlantingCalendarEntry[]);
      if (storiesRes.data) setStories(storiesRes.data as SuccessStory[]);
      if (progsRes.data) setPrograms(progsRes.data as DistributionProgram[]);
      if (alertsRes.data) setAlerts(alertsRes.data as AgriculturalAlert[]);
      if (prodsRes.data) setProducts(prodsRes.data as AgriculturalProduct[]);
      setLoading(false);
    }
    void loadAll();
  }, []);

  useEffect(() => {
    if (selectedPost || selectedStory || selectedProduct) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => { document.body.style.overflow = ''; };
  }, [selectedPost, selectedStory]);

  const thisMonthActivities = calendar.filter((e) => e.month_start <= currentMonth && e.month_end >= currentMonth);
  const catColors: Record<string, string> = { Rice: 'amber', Corn: 'yellow', Vegetables: 'green', Fruits: 'orange', Livestock: 'sky' };

  return (
    <section>
      {/* Hero */}
      <div className="bg-gradient-to-br from-emerald-800 via-emerald-700 to-green-600 pb-16 pt-12 text-white sm:pb-20 sm:pt-20">
        <div className="container-page">
          <p className="text-xs font-black uppercase tracking-[0.2em] text-emerald-200">Barangay La Fortuna</p>
          <h1 className="mt-4 font-serif text-4xl font-bold leading-tight sm:text-5xl">Agriculture & Farmers Services</h1>
          <p className="mt-4 max-w-2xl text-lg leading-7 text-emerald-100">Your complete guide to farming, livestock, fisheries, and agricultural programs in Barangay La Fortuna.</p>

          {/* Quick Action Buttons */}
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/agriculture/crop-center" className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-5 py-3 text-sm font-black backdrop-blur-sm transition-colors duration-200 hover:bg-white/25">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M3 3h18v18H3V3Zm4 4h10v2H7V7Zm0 4h10v2H7v-2Zm0 4h7v2H7v-2Z" /></svg>
              Crop Info
            </Link>
            <Link to="/agriculture/planting-calendar" className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-5 py-3 text-sm font-black backdrop-blur-sm transition-colors duration-200 hover:bg-white/25">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2Z" /></svg>
              Planting Calendar
            </Link>
            <Link to="/agriculture/pest-database" className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-5 py-3 text-sm font-black backdrop-blur-sm transition-colors duration-200 hover:bg-white/25">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M12 9v2m0 4h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" /></svg>
              Pest Database
            </Link>
            <Link to="/agriculture/report-incident" className="inline-flex items-center gap-2 rounded-xl bg-red-500/30 px-5 py-3 text-sm font-black backdrop-blur-sm transition-colors duration-200 hover:bg-red-500/40">
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M12 8v4m0 4h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" /></svg>
              Report Pest/Disease
            </Link>
          </div>
        </div>
      </div>

      <div className="container-page py-8 sm:py-12">
        {/* Stats + Alerts Row */}
        <div className="mb-10 grid gap-4 sm:grid-cols-4">
          <div className="card text-center">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-emerald-700">Crop Guides</p>
            <p className="mt-2 font-serif text-3xl font-bold text-slate-950">{crops.length}</p>
          </div>
          <div className="card text-center">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-emerald-700">Active Programs</p>
            <p className="mt-2 font-serif text-3xl font-bold text-slate-950">{programs.length}</p>
          </div>
          <div className="card text-center">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-emerald-700">Success Stories</p>
            <p className="mt-2 font-serif text-3xl font-bold text-slate-950">{stories.length}</p>
          </div>
          <div className="card text-center">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-emerald-700">This Month</p>
            <p className="mt-2 font-serif text-3xl font-bold text-slate-950">{thisMonthActivities.length}</p>
            <p className="text-[10px] text-slate-500">calendar activities</p>
          </div>
        </div>

        {/* Alerts Banner */}
        {alerts.length > 0 ? (
          <div className="mb-10 grid gap-3">
            {alerts.slice(0, 3).map((a) => (
              <div key={a.id} className={`rounded-2xl border-l-4 px-4 py-3 text-sm ${
                a.severity === 'Critical' ? 'border-l-red-500 bg-red-50' : a.severity === 'Warning' ? 'border-l-amber-500 bg-amber-50' : 'border-l-blue-500 bg-blue-50'
              }`}>
                <p className="font-black">{a.title}</p>
                <p className="mt-1 text-slate-700">{a.message}</p>
              </div>
            ))}
          </div>
        ) : null}

        {/* Quick Navigation Cards */}
        <div className="mb-10 grid gap-5 md:grid-cols-3">
          <Link to="/agriculture/crop-center" className="card group cursor-pointer transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-emerald-100 text-emerald-700">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M3 3h18v18H3V3Zm4 4h10v2H7V7Zm0 4h10v2H7v-2Zm0 4h7v2H7v-2Z" /></svg>
            </span>
            <h3 className="mt-4 text-lg font-black text-slate-950 group-hover:text-emerald-700">Crop Information Center</h3>
            <p className="mt-1 text-sm text-slate-600">Rice, corn, vegetables, fruits, and livestock guides with planting and care tips.</p>
            <p className="mt-3 text-xs font-bold text-emerald-700">Browse crops &rarr;</p>
          </Link>

          <Link to="/agriculture/planting-calendar" className="card group cursor-pointer transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-amber-100 text-amber-700">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2Z" /></svg>
            </span>
            <h3 className="mt-4 text-lg font-black text-slate-950 group-hover:text-emerald-700">Planting Calendar</h3>
            <p className="mt-1 text-sm text-slate-600">Monthly farming activities, planting schedules, and harvest seasons.</p>
            <p className="mt-3 text-xs font-bold text-emerald-700">View calendar &rarr;</p>
          </Link>

          <Link to="/agriculture/success-stories" className="card group cursor-pointer transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-sky-100 text-sky-700">
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm7 14V7m-3 3 3-3 3 3" /></svg>
            </span>
            <h3 className="mt-4 text-lg font-black text-slate-950 group-hover:text-emerald-700">Farmer Success Stories</h3>
            <p className="mt-1 text-sm text-slate-600">Inspiring stories from La Fortuna farmers who transformed their livelihoods.</p>
            <p className="mt-3 text-xs font-bold text-emerald-700">Read stories &rarr;</p>
          </Link>
        </div>

        {/* This Month's Calendar Activities */}
        {thisMonthActivities.length > 0 ? (
          <section className="mb-10">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-serif text-2xl font-bold text-slate-950">This Month — {months[currentMonth]}</h2>
              <Link to="/agriculture/planting-calendar" className="text-xs font-bold text-emerald-700 hover:text-emerald-800">Full Calendar &rarr;</Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {thisMonthActivities.map((a) => (
                <div key={a.id} className="rounded-xl border-l-4 border-emerald-500 bg-white p-4 shadow-sm">
                  <p className="font-bold text-slate-900">{a.activity}</p>
                  <p className="mt-1 text-sm text-slate-600">{a.crop}</p>
                  {a.notes ? <p className="mt-1 text-xs text-slate-500">{a.notes}</p> : null}
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Crop Categories Quick Links */}
        {crops.length > 0 ? (
          <section className="mb-10">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-serif text-2xl font-bold text-slate-950">Crop Guides</h2>
              <Link to="/agriculture/crop-center" className="text-xs font-bold text-emerald-700 hover:text-emerald-800">View All &rarr;</Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              {crops.map((c) => (
                <Link key={c.id} to="/agriculture/crop-center" className="rounded-2xl border border-slate-200 bg-white p-4 text-center transition-all duration-200 hover:-translate-y-1 hover:shadow-md">
                  <span className={`mx-auto grid h-14 w-14 place-items-center rounded-full bg-${catColors[c.category] || 'emerald'}-100 text-${catColors[c.category] || 'emerald'}-700`}>
                    <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6"><path d="M3 3h18v18H3V3Zm4 4h10v2H7V7Zm0 4h10v2H7v-2Zm0 4h7v2H7v-2Z" /></svg>
                  </span>
                  <p className="mt-3 text-sm font-black text-slate-900">{c.crop}</p>
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{c.category}</p>
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {/* Active Programs */}
        {programs.length > 0 ? (
          <section className="mb-10">
            <h2 className="mb-4 font-serif text-2xl font-bold text-slate-950">Active Programs & Assistance</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {programs.map((p) => (
                <div key={p.id} className="card">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-bold text-slate-900">{p.title}</p>
                      <p className="mt-1 text-xs font-bold uppercase tracking-wide text-slate-500">{p.program_type}</p>
                    </div>
                    <span className={`shrink-0 rounded-full px-3 py-1 text-[10px] font-black uppercase ${
                      p.status === 'Upcoming' ? 'bg-blue-50 text-blue-700' : 'bg-emerald-50 text-emerald-700'
                    }`}>{p.status}</span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm text-slate-600">{p.description}</p>
                  <p className="mt-2 text-xs text-slate-500">
                    {p.start_date?.slice(0, 10)}{p.end_date ? ` — ${p.end_date.slice(0, 10)}` : ''}
                  </p>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Featured Stories */}
        {stories.length > 0 ? (
          <section className="mb-10">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-serif text-2xl font-bold text-slate-950">Success Stories</h2>
              <Link to="/agriculture/success-stories" className="text-xs font-bold text-emerald-700 hover:text-emerald-800">All Stories &rarr;</Link>
            </div>
            <div className="grid gap-5 md:grid-cols-3">
              {stories.map((s) => (
                <div
                  key={s.id}
                  className="card cursor-pointer transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
                  onClick={() => setSelectedStory(s)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setSelectedStory(s); }}
                  tabIndex={0}
                  role="button"
                >
                  <span className="grid h-16 w-16 place-items-center rounded-xl bg-emerald-100 text-lg font-black text-emerald-700">
                    {s.farmer_name.charAt(0)}
                  </span>
                  <h3 className="mt-4 text-lg font-black text-slate-950">{s.farmer_name}</h3>
                  <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-600">{s.story}</p>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Featured Products & Pesticides */}
        {products.length > 0 ? (
          <section className="mb-10">
            <h2 className="mb-4 font-serif text-2xl font-bold text-slate-950">Recommended Products & Pesticides</h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((p) => (
                <div
                  key={p.id}
                  className="card cursor-pointer transition-all duration-200 hover:-translate-y-1 hover:shadow-lg"
                  onClick={() => setSelectedProduct(p)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setSelectedProduct(p); }}
                  tabIndex={0}
                  role="button"
                >
                  <div className="flex items-start gap-3">
                    <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-amber-100 text-lg font-black text-amber-700">
                      {p.category === 'Pesticide' ? '🧪' : p.category === 'Fertilizer' ? '🌿' : p.category === 'Seed' ? '🌱' : '🔧'}
                    </span>
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900">{p.name}</p>
                      <p className="text-xs text-slate-500">{p.brand}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-black text-emerald-700">{p.category}</span>
                    <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-black text-sky-700">{p.product_type}</span>
                  </div>
                  <p className="mt-3 line-clamp-2 text-sm text-slate-600">{p.description}</p>
                  <p className="mt-2 text-xs font-bold text-emerald-700">Target: {p.target_pests}</p>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* News & Advisories */}
        <section className="mb-10">
          <h2 className="mb-4 font-serif text-2xl font-bold text-slate-950">News & Advisories</h2>
          {loading ? <LoadingSpinner label="Loading" /> : posts.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-slate-200 p-12 text-center">
              <p className="text-sm text-slate-500">No news yet.</p>
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {posts.map((post) => (
                <article
                  key={post.id}
                  className="card cursor-pointer overflow-hidden p-0 transition-all duration-200 hover:-translate-y-1 hover:shadow-xl"
                  onClick={() => setSelectedPost(post)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setSelectedPost(post); }}
                  tabIndex={0}
                  role="button"
                >
                  {post.image_url ? (
                    <img src={post.image_url} alt="" className="h-40 w-full object-cover" loading="lazy" />
                  ) : (
                    <div className="flex h-40 items-center justify-center bg-gradient-to-br from-emerald-100 via-green-50 to-emerald-50">
                      <svg className="h-12 w-12 text-emerald-600/30" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.4"><path d="M3 3h18v18H3V3Zm4 4h10v2H7V7Zm0 4h10v2H7v-2Zm0 4h7v2H7v-2Z" /></svg>
                    </div>
                  )}
                  <div className="p-4">
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-black uppercase tracking-wide text-emerald-700 ring-1 ring-emerald-200">{post.category}</span>
                    <h3 className="mt-2 text-base font-black text-slate-950">{post.title}</h3>
                    <p className="mt-1 line-clamp-2 text-sm text-slate-600">{post.content}</p>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Additional Links */}
        <section className="grid gap-5 sm:grid-cols-2">
          <Link to="/agriculture/pest-database" className="card flex items-center gap-4 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-red-100 text-red-700">
              <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6"><path d="M12 9v2m0 4h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" /></svg>
            </span>
            <div>
              <h3 className="font-black text-slate-950">Pest & Disease Database</h3>
              <p className="text-sm text-slate-600">Identify and learn how to treat common pests and crop diseases.</p>
            </div>
          </Link>
          <Link to="/agriculture/downloads" className="card flex items-center gap-4 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-sky-100 text-sky-700">
              <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6"><path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" /></svg>
            </span>
            <div>
              <h3 className="font-black text-slate-950">Download Center</h3>
              <p className="text-sm text-slate-600">Farming manuals, DA publications, forms, and training materials.</p>
            </div>
          </Link>
          <Link to="/agriculture/report-incident" className="card flex items-center gap-4 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700">
              <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6"><path d="M3 10h18M7 15h1m4 0h1m-7 4h12a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2Z" /></svg>
            </span>
            <div>
              <h3 className="font-black text-slate-950">Report Incident</h3>
              <p className="text-sm text-slate-600">Report pest infestation, crop damage, or livestock disease.</p>
            </div>
          </Link>
          <Link to="/agriculture/success-stories" className="card flex items-center gap-4 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-purple-100 text-purple-700">
              <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6"><path d="M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm7 14V7m-3 3 3-3 3 3" /></svg>
            </span>
            <div>
              <h3 className="font-black text-slate-950">Success Stories</h3>
              <p className="text-sm text-slate-600">Read how fellow farmers are thriving with modern techniques.</p>
            </div>
          </Link>
        </section>

        {/* Contact Agriculture Office */}
        <section className="mt-10 rounded-3xl bg-gradient-to-br from-emerald-800 to-green-700 px-8 py-10 text-white sm:px-12">
          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.2em] text-emerald-200">Need Help?</p>
              <h2 className="mt-3 font-serif text-3xl font-bold">Contact the Agriculture Office</h2>
              <p className="mt-3 leading-7 text-emerald-100">For questions about farming programs, training, or assistance, visit the Municipal Agriculture Office (MAO) or contact us below.</p>
              <div className="mt-6 grid gap-3">
                <div className="flex items-center gap-3">
                  <svg className="h-5 w-5 shrink-0 text-emerald-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M3 5a2 2 0 0 1 2-2h3.28a1 1 0 0 1 .948.684l1.498 4.493a1 1 0 0 1-.502 1.21l-2.257 1.13a11.042 11.042 0 0 0 5.516 5.516l1.13-2.257a1 1 0 0 1 1.21-.502l4.493 1.498a1 1 0 0 1 .684.949V19a2 2 0 0 1-2 2h-1C9.716 21 3 14.284 3 6V5Z" /></svg>
                  <span className="text-sm">(0912) 345 6789</span>
                </div>
                <div className="flex items-center gap-3">
                  <svg className="h-5 w-5 shrink-0 text-emerald-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M3 8l7.89 5.26a2 2 0 0 0 2.22 0L21 8M5 19h14a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2Z" /></svg>
                  <span className="text-sm">mao@lafortuna.gov.ph</span>
                </div>
                <div className="flex items-center gap-3">
                  <svg className="h-5 w-5 shrink-0 text-emerald-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M17.657 16.657L13.414 20.9a1.998 1.998 0 0 1-2.827 0l-4.244-4.243a8 8 0 1 1 11.314 0Z" /><path d="M15 11a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /></svg>
                  <span className="text-sm">Municipal Hall, La Fortuna</span>
                </div>
              </div>
            </div>
            <div className="rounded-2xl bg-white/10 p-6 backdrop-blur-sm">
              <p className="text-sm font-black">Office Schedule</p>
              <div className="mt-4 grid gap-2 text-sm text-emerald-100">
                <p>Monday — Friday: 8:00 AM — 5:00 PM</p>
                <p>Saturday: 8:00 AM — 12:00 PM</p>
                <p>Closed on Sundays and Holidays</p>
              </div>
              <p className="mt-4 text-sm font-bold text-emerald-200">Agriculture Officer: Maria Flores</p>
            </div>
          </div>
        </section>
      </div>

      {/* Post Modal */}
      {selectedPost ? (
        <div className="fixed inset-0 z-40 grid place-items-center overflow-y-auto bg-slate-950/60 px-4 py-8 backdrop-blur-sm" onClick={() => setSelectedPost(null)} onKeyDown={(e) => { if (e.key === 'Escape') setSelectedPost(null); }} role="dialog" aria-modal="true">
          <article className="w-full max-w-2xl rounded-3xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            {selectedPost.image_url ? <img src={selectedPost.image_url} alt="" className="h-56 w-full rounded-t-3xl object-cover" /> : <div className="h-24 rounded-t-3xl bg-gradient-to-br from-emerald-800 to-green-600" />}
            <div className="grid gap-4 p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-black uppercase tracking-wide text-emerald-700 ring-1 ring-emerald-200">{selectedPost.category}</span>
                  <h2 className="mt-4 font-serif text-3xl font-bold leading-tight text-slate-950">{selectedPost.title}</h2>
                  <p className="mt-2 text-xs text-slate-400">{new Date(selectedPost.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
                </div>
                <button type="button" onClick={() => setSelectedPost(null)} className="shrink-0 rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Close">
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M6 6 18 18M18 6 6 18" /></svg>
                </button>
              </div>
              <div className="prose prose-sm max-w-none whitespace-pre-wrap leading-7 text-slate-700">{selectedPost.content}</div>
            </div>
          </article>
        </div>
      ) : null}

      {/* Story Modal */}
      {selectedStory ? (
        <div className="fixed inset-0 z-40 grid place-items-center overflow-y-auto bg-slate-950/60 px-4 py-8 backdrop-blur-sm" onClick={() => setSelectedStory(null)} onKeyDown={(e) => { if (e.key === 'Escape') setSelectedStory(null); }} role="dialog" aria-modal="true">
          <article className="w-full max-w-2xl rounded-3xl bg-white p-8 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <span className="grid h-16 w-16 place-items-center rounded-full bg-emerald-100 text-2xl font-black text-emerald-700">{selectedStory.farmer_name.charAt(0)}</span>
                <div>
                  <h2 className="font-serif text-2xl font-bold text-slate-950">{selectedStory.farmer_name}</h2>
                  {selectedStory.is_featured ? <span className="mt-1 inline-flex rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-black text-amber-700 ring-1 ring-amber-200">Featured</span> : null}
                </div>
              </div>
              <button type="button" onClick={() => setSelectedStory(null)} className="shrink-0 rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M6 6 18 18M18 6 6 18" /></svg></button>
            </div>
            <div className="mt-6 grid gap-4">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Their Story</p>
                <p className="mt-2 leading-7 text-slate-700">{selectedStory.story}</p>
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Achievements</p>
                <p className="mt-2 leading-7 text-slate-700">{selectedStory.achievements}</p>
              </div>
            </div>
          </article>
        </div>
      ) : null}

      {/* Product Modal */}
      {selectedProduct ? (
        <div className="fixed inset-0 z-40 grid place-items-center overflow-y-auto bg-slate-950/60 px-4 py-8 backdrop-blur-sm" onClick={() => setSelectedProduct(null)} onKeyDown={(e) => { if (e.key === 'Escape') setSelectedProduct(null); }} role="dialog" aria-modal="true">
          <article className="w-full max-w-2xl rounded-3xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
            {selectedProduct.image_url ? <img src={selectedProduct.image_url} alt="" className="h-48 w-full rounded-t-3xl object-cover" /> : <div className="h-20 rounded-t-3xl bg-gradient-to-br from-amber-600 to-yellow-500" />}
            <div className="grid gap-4 p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-[10px] font-black uppercase text-emerald-700">{selectedProduct.category}</span>
                    <span className="rounded-full bg-sky-50 px-3 py-1 text-[10px] font-black uppercase text-sky-700">{selectedProduct.product_type}</span>
                    {selectedProduct.is_featured ? <span className="rounded-full bg-amber-50 px-3 py-1 text-[10px] font-black text-amber-700">Featured</span> : null}
                  </div>
                  <h2 className="mt-3 font-serif text-2xl font-bold text-slate-950">{selectedProduct.name}</h2>
                  <p className="text-sm text-slate-500">{selectedProduct.brand}</p>
                </div>
                <button type="button" onClick={() => setSelectedProduct(null)} className="shrink-0 rounded-full p-2 text-slate-400 hover:bg-slate-100"><svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M6 6 18 18M18 6 6 18" /></svg></button>
              </div>
              <p className="leading-7 text-slate-700">{selectedProduct.description}</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Target Pests</p>
                  <p className="mt-1 text-sm font-bold text-slate-900">{selectedProduct.target_pests}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Target Crops</p>
                  <p className="mt-1 text-sm font-bold text-slate-900">{selectedProduct.target_crops}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Application Method</p>
                  <p className="mt-1 text-sm text-slate-700">{selectedProduct.application_method}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Dosage</p>
                  <p className="mt-1 text-sm font-bold text-slate-900">{selectedProduct.dosage}</p>
                </div>
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
                <p className="text-xs font-black uppercase tracking-[0.16em] text-amber-800">Safety Precautions</p>
                <p className="mt-1 text-sm text-amber-900">{selectedProduct.safety_precautions}</p>
              </div>
            </div>
          </article>
        </div>
      ) : null}

      <AgricultureBot />
    </section>
  );
}
