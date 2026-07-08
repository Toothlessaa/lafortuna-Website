import { FormEvent, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import AgricultureBot from '../components/AgricultureBot';
import LoadingSpinner from '../components/LoadingSpinner';
import { pestReportPhotosBucket, supabase } from '../lib/supabaseClient';
import type { AgDocument, AgriculturalAlert, AgriculturalPost, AgriculturalProduct, DiseaseEntry, DistributionProgram, SuccessStory } from '../types';

const severityOptions = ['Mild', 'Moderate', 'Severe', 'Critical'] as const;

type HeroIconName = 'programs' | 'farmers' | 'requests' | 'stories' | 'pest' | 'news' | 'resources' | 'equipment' | 'weather' | 'health' | 'fertilizer' | 'livestock';

const iconPaths: Record<HeroIconName, string> = {
  programs: 'M4 7h16M4 12h16M4 17h10M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z',
  farmers: 'M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2m12-10a4 4 0 1 0-8 0m12 10v-2a3 3 0 0 0-2-2.83M18 7a3 3 0 1 0-2.83-4',
  requests: 'M12 3v18m7-14H8.5a3.5 3.5 0 1 0 0 7H15.5a3.5 3.5 0 1 1 0 7H5',
  stories: 'M4 19.5V5a2 2 0 0 1 2-2h11a3 3 0 0 1 3 3v13.5M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 19.5A2.5 2.5 0 0 0 6.5 22H20',
  pest: 'M12 9v3m0 4h.01M4.93 19.07a10 10 0 1 1 14.14 0 10 10 0 0 1-14.14 0Z',
  news: 'M5 5h14v14H5V5Zm3 4h8M8 13h8M8 17h5',
  resources: 'M12 6.5A3.5 3.5 0 0 0 8.5 3H4v15h4.5A3.5 3.5 0 0 1 12 21m0-14.5A3.5 3.5 0 0 1 15.5 3H20v15h-4.5A3.5 3.5 0 0 0 12 21',
  equipment: 'M3 17h3m13 0h2M7 17a3 3 0 1 0 6 0M4 17V9h4l3 4h4l2 4M13 17h4M8 9V6h5v7',
  weather: 'M12 3v2m6.36.64-1.41 1.41M21 12h-2M17.66 17.66l-1.41-1.41M12 19v2M6.34 17.66l1.41-1.41M3 12h2M6.34 6.34l1.41 1.41M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  health: 'M12 21s-7-4.35-7-10a4 4 0 0 1 7-2.65A4 4 0 0 1 19 10c0 5.65-7 11-7 11Zm0-10v4m-2-2h4',
  fertilizer: 'M9 3h6v4l4 7a5 5 0 0 1-4.32 7.5H9.32A5 5 0 0 1 5 14l4-7V3Zm0 4h6',
  livestock: 'M5 10V7a4 4 0 0 1 8 0v3m-8 0h12l2 4v5H3v-5l2-4Zm5 9v-4m4 4v-4',
};

function AgricultureIcon({ name, className = 'h-5 w-5' }: { name: HeroIconName; className?: string }) {
  return (
    <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={iconPaths[name]} />
    </svg>
  );
}

function formatFileSize(bytes: number | null): string {
  if (!bytes) return 'File';
  if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${bytes} B`;
}

export default function Agriculture() {
  const [posts, setPosts] = useState<AgriculturalPost[]>([]);
  const [stories, setStories] = useState<SuccessStory[]>([]);
  const [programs, setPrograms] = useState<DistributionProgram[]>([]);
  const [alerts, setAlerts] = useState<AgriculturalAlert[]>([]);
  const [products, setProducts] = useState<AgriculturalProduct[]>([]);
  const [diseases, setDiseases] = useState<DiseaseEntry[]>([]);
  const [documents, setDocuments] = useState<AgDocument[]>([]);
  const [farmersCount, setFarmersCount] = useState(0);
  const [pestReportsCount, setPestReportsCount] = useState(0);
  const [selectedProduct, setSelectedProduct] = useState<AgriculturalProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedPost, setSelectedPost] = useState<AgriculturalPost | null>(null);
  const [selectedStory, setSelectedStory] = useState<SuccessStory | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState('');
  const [reportSuccess, setReportSuccess] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoFileName, setPhotoFileName] = useState('');
  const [downloading, setDownloading] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    async function loadAll() {
      const [postsRes, storiesRes, progsRes, alertsRes, prodsRes, diseasesRes, docsRes, farmersRes, pestReportsRes] = await Promise.all([
        supabase!.from('agricultural_posts').select('*').order('created_at', { ascending: false }).limit(6),
        supabase!.from('success_stories').select('*').eq('is_featured', true).order('created_at', { ascending: false }).limit(3),
        supabase!.from('distribution_programs').select('*').in('status', ['Upcoming', 'Ongoing']).order('start_date').limit(5),
        supabase!.from('agricultural_alerts').select('*').gt('expires_at', new Date().toISOString()).or(`expires_at.is.null`).order('created_at', { ascending: false }).limit(5),
        supabase!.from('agricultural_products').select('*').eq('is_featured', true).limit(6),
        supabase!.from('disease_knowledge_base').select('*').order('name', { ascending: true }).limit(6),
        supabase!.from('agricultural_documents').select('*').order('created_at', { ascending: false }).limit(5),
        supabase!.from('farmers').select('*', { count: 'exact', head: true }),
        supabase!.from('pest_reports').select('*', { count: 'exact', head: true }),
      ]);
      if (postsRes.data) setPosts(postsRes.data as AgriculturalPost[]);
      if (storiesRes.data) setStories(storiesRes.data as SuccessStory[]);
      if (progsRes.data) setPrograms(progsRes.data as DistributionProgram[]);
      if (alertsRes.data) setAlerts(alertsRes.data as AgriculturalAlert[]);
      if (prodsRes.data) setProducts(prodsRes.data as AgriculturalProduct[]);
      if (diseasesRes.data) setDiseases(diseasesRes.data as DiseaseEntry[]);
      if (docsRes.data) setDocuments(docsRes.data as AgDocument[]);
      setFarmersCount(farmersRes.count ?? 0);
      setPestReportsCount(pestReportsRes.count ?? 0);
      setLoading(false);
    }
    void loadAll();
  }, []);

  useEffect(() => {
    if (selectedPost || selectedStory || selectedProduct) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => { document.body.style.overflow = ''; };
  }, [selectedPost, selectedStory, selectedProduct]);

  async function handleDownload(doc: AgDocument) {
    if (doc.file_url === '#') return;
    setDownloading(doc.id);
    if (supabase) {
      await supabase.from('agricultural_documents').update({ download_count: (doc.download_count ?? 0) + 1 }).eq('id', doc.id);
    }
    setDocuments((prev) => prev.map((d) => (d.id === doc.id ? { ...d, download_count: (d.download_count ?? 0) + 1 } : d)));
    window.open(doc.file_url, '_blank', 'noopener');
    setDownloading(null);
  }

  async function handleReportSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) { setReportError('System is not configured yet.'); return; }
    setReportLoading(true);
    setReportError('');
    setReportSuccess(false);

    const form = event.currentTarget;
    const fd = new FormData(form);
    let photo_url: string | null = null;

    if (photoFile) {
      const safeName = photoFile.name.replace(/[^a-zA-Z0-9._-]/g, '-');
      const filePath = `${Date.now()}-${safeName}`;
      const { error: uploadError } = await supabase.storage.from(pestReportPhotosBucket).upload(filePath, photoFile, { upsert: false });
      if (uploadError) { setReportError(`Photo upload failed: ${uploadError.message}`); setReportLoading(false); return; }
      const { data: publicUrl } = supabase.storage.from(pestReportPhotosBucket).getPublicUrl(filePath);
      photo_url = publicUrl.publicUrl;
    }

    const payload = {
      reporter_name: String(fd.get('reporter_name')),
      contact_number: String(fd.get('contact_number') || '') || null,
      farm_location: String(fd.get('farm_location')),
      crop_affected: String(fd.get('crop_affected')),
      pest_name: String(fd.get('pest_name')),
      severity: String(fd.get('severity')),
      area_affected_hectares: fd.get('area_affected_hectares') ? Number(fd.get('area_affected_hectares')) : null,
      description: String(fd.get('description')),
      photo_url,
      status: 'Reported',
    };

    const { error: insertError } = await supabase.from('pest_reports').insert(payload);
    if (insertError) { setReportError(insertError.message); setReportLoading(false); return; }

    setReportSuccess(true);
    setReportLoading(false);
    setPhotoFile(null);
    setPhotoFileName('');
    form.reset();
  }

  const heroStats = [
    { label: 'Active Programs', value: programs.length, icon: 'programs' as const },
    { label: 'Registered Farmers', value: farmersCount, icon: 'farmers' as const },
    { label: 'Crop Assistance Requests', value: pestReportsCount, icon: 'requests' as const },
    { label: 'Success Stories', value: stories.length, icon: 'stories' as const },
  ];

  const quickServices = [
    { label: 'Agricultural Programs', description: 'View ongoing assistance and support programs.', href: '#programs', icon: 'programs' as const },
    { label: 'Pest & Disease Reporting', description: 'Report crop, livestock, or field health concerns.', href: '#report-incident', icon: 'pest' as const },
    { label: 'Subsidies & Assistance', description: 'Check program availability and farmer support.', href: '#programs', icon: 'requests' as const },
    { label: 'Agriculture News', description: 'Read advisories and official updates.', href: '#news', icon: 'news' as const },
    { label: 'Farming Resources', description: 'Open available forms and agriculture documents.', href: '#downloads', icon: 'resources' as const },
    { label: 'Equipment Support', description: 'Coordinate equipment and field support inquiries.', href: '#contact-mao', icon: 'equipment' as const },
  ];

  const containerVariants = {
    hidden: {},
    visible: {
      transition: { staggerChildren: 0.12, delayChildren: 0.2 },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 28 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] as const },
    },
  };

  return (
    <section>
      {/* Hero */}
      <div className="relative min-h-[calc(100vh-5rem)] overflow-hidden">
        {/* Full bg.png background */}
        <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: 'url(/bg.png)' }} />
        <div className="absolute inset-0 bg-gradient-to-r from-[#06140D] via-[#06140D]/75 to-[#06140D]/20" />
        <div className="absolute left-[-8rem] top-24 h-72 w-72 rounded-full bg-[#D4AF37]/10 blur-3xl" />
        <div className="absolute bottom-[-10rem] right-[-6rem] h-96 w-96 rounded-full bg-emerald-500/10 blur-3xl" />

        <div className="relative z-10 grid min-h-[calc(100vh-5rem)] lg:grid-cols-[1.1fr_0.9fr]">
          {/* Left: content */}
          <div className="flex items-center px-6 py-16 sm:px-10 lg:px-16 xl:px-24">
            <motion.div variants={containerVariants} initial="hidden" animate="visible" className="w-full max-w-3xl">
              <motion.div variants={itemVariants} className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/30 bg-[#D4AF37]/10 px-4 py-1.5 text-xs font-black uppercase tracking-[0.2em] text-[#D4AF37] backdrop-blur-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-[#D4AF37]" />
                Barangay La Fortuna Agriculture Portal
              </motion.div>

              <motion.h1 variants={itemVariants} className="mt-8 font-serif text-5xl font-bold leading-[0.95] tracking-tight text-white sm:text-6xl lg:text-7xl">
                Empowering Farmers.<br />
                Growing Communities.<br />
                Building Sustainable Agriculture.
              </motion.h1>

              <motion.p variants={itemVariants} className="mt-6 max-w-2xl text-lg leading-8 text-emerald-50/80 sm:text-xl">
                Access government programs, farming assistance, crop protection guides, subsidies, agricultural news, and farmer services — all in one platform.
              </motion.p>

              <motion.div variants={itemVariants} className="mt-8 flex flex-col gap-3 sm:flex-row">
                <a href="#programs" className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-[#D4AF37] px-7 py-3 text-sm font-black text-[#06140D] shadow-xl shadow-[#D4AF37]/20 transition-all duration-200 hover:-translate-y-0.5 hover:bg-yellow-300">
                  Explore Programs
                </a>
                <a href="#report-incident" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-7 py-3 text-sm font-black text-white backdrop-blur transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/20">
                  <AgricultureIcon name="pest" />
                  Report Crop Disease
                </a>
              </motion.div>

              <motion.div variants={itemVariants} className="mt-10 grid gap-3 sm:grid-cols-3">
                {heroStats.slice(0, 3).map((stat) => (
                  <div key={stat.label} className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm transition-all duration-200 hover:bg-white/10">
                    <p className="font-serif text-3xl font-bold text-[#D4AF37]">{stat.value}</p>
                    <p className="mt-1 text-xs font-black uppercase tracking-wide text-emerald-200/70">{stat.label}</p>
                  </div>
                ))}
              </motion.div>
            </motion.div>
          </div>

          {/* Right: decorative overlay */}
          <div className="relative hidden lg:block">
            <div className="absolute left-0 top-1/3 h-px w-24 bg-gradient-to-r from-[#D4AF37] to-transparent" />

            <motion.div
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.7, delay: 0.9, ease: [0.25, 0.46, 0.45, 0.94] }}
              className="absolute bottom-16 left-8 right-8 rounded-2xl border border-white/20 bg-white/10 p-4 backdrop-blur-xl shadow-2xl"
            >
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/10 text-yellow-200">
                  <AgricultureIcon name="weather" />
                </span>
                <div>
                  <p className="text-xs font-black uppercase tracking-wide text-emerald-200/80">Live Weather</p>
                  <p className="font-serif text-2xl font-bold text-white">29°C</p>
                </div>
              </div>
              <p className="mt-2 text-xs font-bold text-[#D4AF37]/80">Good field inspection window</p>
            </motion.div>
          </div>
        </div>
      </div>

      <div className="container-page py-8 sm:py-12">
        {/* Quick Access */}
        <section className="mb-10 -mt-20 relative z-10">
          <div className="rounded-[2rem] border border-white/80 bg-white/90 p-4 shadow-2xl shadow-emerald-950/[0.08] backdrop-blur sm:p-5">
            <div className="flex flex-col gap-2 px-2 pb-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.18em] text-emerald-700">Quick Access</p>
                <h2 className="mt-1 font-serif text-3xl font-bold text-slate-950">Farmer services in one place</h2>
              </div>
              <p className="max-w-xl text-sm leading-6 text-slate-600">Fast paths for assistance, reporting, resources, and field coordination.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {quickServices.map((service) => (
                <a key={service.label} href={service.href} className="group rounded-3xl border border-emerald-100 bg-gradient-to-br from-white to-emerald-50/50 p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-emerald-300 hover:shadow-xl hover:shadow-emerald-950/[0.08]">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-900 text-white transition-colors duration-200 group-hover:bg-[#198754]">
                    <AgricultureIcon name={service.icon} />
                  </span>
                  <h3 className="mt-4 font-black text-slate-950">{service.label}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{service.description}</p>
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* RSBSA Registration */}
        <section id="rsbsa" className="mb-10 overflow-hidden rounded-[2rem] border border-emerald-900/10 bg-[#f8f5e8] shadow-2xl shadow-emerald-950/10">
          <div className="relative overflow-hidden bg-gradient-to-br from-[#064e2d] via-[#0b6b3f] to-[#88a83a] px-6 py-8 text-white sm:px-8 lg:px-10">
            <div className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-yellow-300/20 blur-3xl" />
            <div className="absolute bottom-0 right-0 hidden h-32 w-56 rounded-tl-full bg-white/10 lg:block" />
            <div className="relative grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
              <div>
                <p className="inline-flex rounded-full bg-yellow-300 px-4 py-1.5 text-xs font-black uppercase tracking-[0.18em] text-emerald-950">Lamang ang may alam</p>
                <h2 className="mt-5 font-serif text-4xl font-bold leading-none sm:text-5xl">Ano ang RSBSA?</h2>
                <p className="mt-4 max-w-3xl text-base leading-8 text-emerald-50">
                  Ang Registry System for Basic Sectors in Agriculture ay opisyal na database ng Department of Agriculture na nagtatala at nagpa-profile ng mga magsasaka at mangingisda sa bansa.
                </p>
              </div>
              <div className="rounded-3xl border border-white/20 bg-white/95 p-5 text-emerald-950 shadow-xl shadow-emerald-950/20">
                <p className="text-sm font-black uppercase tracking-[0.16em] text-red-700">Hindi automatic ayuda</p>
                <p className="mt-3 text-sm leading-7 text-slate-700">Ang RSBSA registration ay hakbang upang makilala ka bilang magsasaka o mangingisda. Ang pagtanggap ng ayuda ay depende sa uri ng programa, prayoridad, pondo, at kwalipikasyon.</p>
              </div>
            </div>
          </div>

          <div className="grid gap-5 p-5 sm:p-8 lg:grid-cols-2">
            {[
              { number: '1', title: 'Purpose ng RSBSA', items: ['Magkaroon ng opisyal at tamang talaan ng tunay na magsasaka at mangingisda.', 'Magamit sa pagbuo ng mga programa at proyekto para sa agrikultura at pangingisda.', 'Makatulong sa tamang pag-target ng benepisyo sa mga kwalipikado.', 'Maiwasan ang duplication at maling pamamahagi ng ayuda.'] },
              { number: '2', title: 'Kwalipikasyon', items: ['Ikaw ay isang magsasaka o mangingisda.', 'Ikaw ay Pilipino at residente sa Pilipinas.', 'Nagtatanim, nag-aalaga, o nangingisda bilang pangunahing kabuhayan.', '18 taong gulang pataas.', 'May lupang sakahan o walang lupa, kabilang ang share tenant, kasama sa samahan, at iba pa.'] },
            ].map((section) => (
              <div key={section.title} className="rounded-3xl border border-emerald-900/10 bg-white p-5 shadow-lg shadow-emerald-950/[0.04]">
                <div className="flex items-center gap-3">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-emerald-900 text-lg font-black text-white ring-4 ring-emerald-100">{section.number}</span>
                  <h3 className="text-lg font-black text-slate-950">{section.title}</h3>
                </div>
                <ul className="mt-5 grid gap-3 text-sm leading-6 text-slate-700">
                  {section.items.map((item) => (
                    <li key={item} className="flex gap-3">
                      <span className="mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-emerald-100 text-emerald-800">
                        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3"><path d="m5 13 4 4L19 7" strokeLinecap="round" strokeLinejoin="round" /></svg>
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}

            <div className="rounded-3xl border border-emerald-900/10 bg-white p-5 shadow-lg shadow-emerald-950/[0.04]">
              <div className="flex items-center gap-3">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-emerald-900 text-lg font-black text-white ring-4 ring-emerald-100">3</span>
                <h3 className="text-lg font-black text-slate-950">Requirements</h3>
              </div>
              <div className="mt-5 grid gap-3">
                {['Valid ID tulad ng UMID, Driver\'s License, Voter\'s ID, Passport, PhilID, o iba pa.', 'Proof of Residency tulad ng Barangay Certificate o Utility Bill.', 'Para sa farmers: katibayan ng pagsasaka tulad ng TCT, CLOA, farm land contract, o certificate mula sa barangay.', 'Para sa fisherfolk: katibayan ng pangingisda mula sa BFAR, Municipal Fisheries Office, o barangay.', '2x2 ID picture kung hinihingi ng nagparehistrong opisina.'].map((item) => (
                  <div key={item} className="rounded-2xl bg-emerald-50/80 p-3 text-sm leading-6 text-slate-700 ring-1 ring-emerald-100">{item}</div>
                ))}
              </div>
              <p className="mt-4 rounded-2xl bg-amber-50 p-4 text-xs font-bold leading-5 text-amber-900 ring-1 ring-amber-200">Maaaring may iba pang dokumento depende sa patakaran ng DA o lokal na opisina.</p>
            </div>

            <div className="rounded-3xl bg-emerald-950 p-5 text-white shadow-lg shadow-emerald-950/20">
              <div className="flex items-center gap-3">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-yellow-300 text-lg font-black text-emerald-950 ring-4 ring-white/10">4</span>
                <h3 className="text-lg font-black">Saan magparehistro?</h3>
              </div>
              <div className="mt-5 grid gap-4 text-sm leading-7 text-emerald-50">
                <p><span className="font-black text-white">Municipal Agriculture Office (MAO)</span> ng inyong bayan ang pangunahing tanggapan para sa mga magsasaka at mangingisda.</p>
                <p><span className="font-black text-white">Barangay Agriculture Desk o Barangay Captain</span> ay maaaring mag-endorso at tumulong sa pagpaparehistro.</p>
                <p><span className="font-black text-white">Agricultural Technician</span> assigned sa barangay ay maaaring tumulong sa pagproseso at dokumento.</p>
                <p><span className="font-black text-white">DA Regional o Provincial Offices</span> para sa iba pang katanungan sa RSBSA.</p>
              </div>
              <a href="#contact-mao" className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-white px-5 py-3 text-sm font-black text-emerald-950 transition-colors duration-200 hover:bg-yellow-100">Contact MAO</a>
            </div>
          </div>

          <div className="grid gap-5 border-t border-emerald-900/10 bg-white/60 p-5 sm:p-8 lg:grid-cols-2">
            <div className="rounded-3xl border border-emerald-900/10 bg-white p-5">
              <p className="text-xs font-black uppercase tracking-[0.16em] text-emerald-700">Saan kukunin ang RSBSA ID?</p>
              <p className="mt-3 text-sm leading-7 text-slate-700">Ang RSBSA ID ay ibinibigay ng Department of Agriculture o awtorisadong tanggapan matapos makumpleto ang pagpaparehistro at ma-verify ang impormasyon. Makukuha ito sa MAO o sa lugar na itatakda ng DA, gaya ng distribution activity o special release.</p>
            </div>
            <div className="rounded-3xl border border-red-200 bg-red-50 p-5">
              <p className="text-xs font-black uppercase tracking-[0.16em] text-red-700">Bakit may RSBSA pero walang natanggap na ayuda?</p>
              <ul className="mt-4 grid gap-2 text-sm leading-6 text-slate-700">
                {['Walang available na programa para sa inyong sektor o lugar.', 'Hindi pasok sa target beneficiaries ng programa.', 'Kulang ang pondo o budget ng programa.', 'May mas prayoridad na benepisyaryo batay sa pamantayan ng programa.', 'Ang RSBSA ay hindi garantiya ng ayuda; ito ay hakbang upang maisama sa mga prayoridad sa susunod na programa.'].map((item) => (
                  <li key={item} className="flex gap-2"><span className="font-black text-red-700">•</span><span>{item}</span></li>
                ))}
              </ul>
            </div>
          </div>
        </section>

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

        {/* Active Programs */}
        {programs.length > 0 ? (
          <section id="programs" className="mb-10 scroll-mt-28">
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
          <section id="success-stories" className="mb-10 scroll-mt-28">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-serif text-2xl font-bold text-slate-950">Success Stories</h2>
              <span className="text-xs font-bold text-emerald-700">Featured farmers</span>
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
          <section id="products" className="mb-10 scroll-mt-28">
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
                    <span className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700">
                      <AgricultureIcon name={p.category === 'Pesticide' ? 'pest' : p.category === 'Fertilizer' ? 'fertilizer' : p.category === 'Seed' ? 'health' : 'equipment'} className="h-7 w-7" />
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
        {loading || posts.length > 0 ? (
          <section id="news" className="mb-10 scroll-mt-28">
            <h2 className="mb-4 font-serif text-2xl font-bold text-slate-950">News & Advisories</h2>
            {loading ? <LoadingSpinner label="Loading" /> : (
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
        ) : null}

        {/* Pest & Disease Reference */}
        {diseases.length > 0 ? (
          <section id="pest-disease" className="mb-10 scroll-mt-28">
            <h2 className="mb-4 font-serif text-2xl font-bold text-slate-950">Pest & Disease Reference</h2>
            <div className="grid gap-4 md:grid-cols-3">
              {diseases.slice(0, 6).map((disease) => (
                <article key={disease.id} className="card border-l-4 border-l-amber-500">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-black text-slate-950">{disease.name}</h3>
                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-black text-amber-700">{disease.severity}</span>
                  </div>
                  <p className="mt-2 text-sm text-slate-600"><span className="font-bold text-slate-800">Affected:</span> {disease.affected_crops}</p>
                  <p className="mt-2 line-clamp-2 text-sm text-slate-600">{disease.symptoms}</p>
                  <p className="mt-3 text-xs font-bold text-emerald-700">Treatment: {disease.treatment}</p>
                </article>
              ))}
            </div>
          </section>
        ) : null}

        {/* Downloads */}
        {documents.length > 0 ? (
          <section id="downloads" className="mb-10 scroll-mt-28">
            <h2 className="mb-4 font-serif text-2xl font-bold text-slate-950">Agriculture Forms & Downloads</h2>
            <div className="grid gap-4">
              {documents.map((doc) => (
                <div key={doc.id} className="card flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-black text-slate-950">{doc.title}</h3>
                      <span className="rounded-full bg-emerald-50 px-3 py-0.5 text-[10px] font-black uppercase tracking-wide text-emerald-700 ring-1 ring-emerald-200">{doc.category}</span>
                    </div>
                    <p className="mt-2 text-sm text-slate-600">{doc.description}</p>
                    <p className="mt-1 text-xs text-slate-400">{formatFileSize(doc.file_size)} &middot; {doc.download_count ?? 0} downloads</p>
                  </div>
                  <button type="button" onClick={() => handleDownload(doc)} disabled={downloading === doc.id || doc.file_url === '#'} className="btn-primary shrink-0 disabled:cursor-not-allowed disabled:opacity-60">
                    {doc.file_url === '#' ? 'Not Available' : downloading === doc.id ? 'Opening...' : 'Download'}
                  </button>
                </div>
              ))}
            </div>
          </section>
        ) : null}

        {/* Report Incident */}
        <section id="report-incident" className="mb-10 scroll-mt-28 rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/[0.04] sm:p-8">
          <div className="mb-6 max-w-2xl">
            <p className="text-xs font-black uppercase tracking-[0.2em] text-red-700">Field reporting</p>
            <h2 className="mt-3 font-serif text-2xl font-bold text-slate-950">Report Pest or Disease Incident</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">Send pest outbreaks, plant diseases, livestock disease, or crop damage details directly to the agriculture office for assessment.</p>
          </div>
          {reportError ? <p className="mb-5 rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{reportError}</p> : null}
          {reportSuccess ? <p className="mb-5 rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">Report received. The Municipal Agriculture Office will assess and respond accordingly.</p> : null}
          <form onSubmit={handleReportSubmit} className="grid gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-1">
                <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Your Name</label>
                <input name="reporter_name" required placeholder="Full name" className="input" />
              </div>
              <div className="grid gap-1">
                <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Contact Number</label>
                <input name="contact_number" placeholder="e.g. 0917xxxxxxx" className="input" />
              </div>
            </div>
            <div className="grid gap-1">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Farm Location</label>
              <input name="farm_location" required placeholder="Sitio, Purok, or landmark" className="input" />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="grid gap-1">
                <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Crop Affected</label>
                <input name="crop_affected" required placeholder="Rice, corn, vegetables" className="input" />
              </div>
              <div className="grid gap-1">
                <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Pest / Disease</label>
                <input name="pest_name" required placeholder="e.g. Leafhopper" className="input" />
              </div>
              <div className="grid gap-1">
                <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Severity</label>
                <select name="severity" required className="input">{severityOptions.map((s) => <option key={s}>{s}</option>)}</select>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-[1fr_1.2fr]">
              <div className="grid gap-1">
                <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Area Affected (hectares)</label>
                <input name="area_affected_hectares" type="number" step="0.01" min="0" placeholder="Optional" className="input" />
              </div>
              <div className="grid gap-1">
                <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Photo</label>
                <label className="flex min-h-12 cursor-pointer items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 text-sm font-black text-emerald-800 hover:bg-emerald-50">
                  {photoFileName || 'Choose optional photo'}
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { const f = e.target.files?.[0] ?? null; setPhotoFile(f); setPhotoFileName(f?.name ?? ''); }} className="sr-only" />
                </label>
              </div>
            </div>
            <div className="grid gap-1">
              <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Description</label>
              <textarea name="description" required rows={4} placeholder="Describe the symptoms, damage, and any action already taken." className="input" />
            </div>
            <button type="submit" disabled={reportLoading} className="btn-primary inline-flex min-h-11 items-center justify-center disabled:cursor-not-allowed disabled:opacity-60">{reportLoading ? 'Submitting...' : 'Submit Report'}</button>
          </form>
        </section>

        {/* Contact Agriculture Office */}
        <section id="contact-mao" className="mt-10 scroll-mt-28 rounded-3xl bg-gradient-to-br from-emerald-800 to-green-700 px-8 py-10 text-white sm:px-12">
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
