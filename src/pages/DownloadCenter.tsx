import { useEffect, useState } from 'react';
import SectionHeader from '../components/SectionHeader';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';
import type { AgDocument } from '../types';

const fallbackDocs: AgDocument[] = [
  { id: 'doc-1', title: 'Rice Production Manual', description: 'Complete guide to rice farming from land preparation to harvesting.', category: 'Manual', file_url: '#', file_size: 2048000, download_count: 0, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'doc-2', title: 'Fertilizer Application Guide', description: 'Recommended fertilizer types and application rates for common crops.', category: 'Guide', file_url: '#', file_size: 1024000, download_count: 0, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'doc-3', title: 'Farmer Registration Form', description: 'PDF form for registering as a farmer in Barangay La Fortuna.', category: 'Form', file_url: '#', file_size: 512000, download_count: 0, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'doc-4', title: 'DA Programs Brochure', description: 'Overview of available Department of Agriculture programs and assistance.', category: 'Publication', file_url: '#', file_size: 3072000, download_count: 0, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
];

const categories = ['All', 'Manual', 'Form', 'Publication', 'Guide'];

function formatFileSize(bytes: number | null): string {
  if (!bytes) return 'Unknown';
  if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${bytes} B`;
}

export default function DownloadCenter() {
  const [docs, setDocs] = useState<AgDocument[]>(fallbackDocs);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [error, setError] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [downloading, setDownloading] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    async function load() {
      const { data, error: fetchError } = await supabase!.from('agricultural_documents').select('*').order('created_at', { ascending: false });
      if (fetchError) setError(fetchError.message);
      if (data?.length) setDocs(data as AgDocument[]);
      setLoading(false);
    }
    void load();
  }, []);

  const visible = activeCategory === 'All' ? docs : docs.filter((d) => d.category === activeCategory);

  async function handleDownload(doc: AgDocument) {
    if (doc.file_url === '#') return;
    setDownloading(doc.id);
    if (supabase) {
      await supabase.from('agricultural_documents').update({ download_count: (doc.download_count ?? 0) + 1 }).eq('id', doc.id);
    }
    setDocs((prev) => prev.map((d) => (d.id === doc.id ? { ...d, download_count: (d.download_count ?? 0) + 1 } : d)));
    window.open(doc.file_url, '_blank', 'noopener');
    setDownloading(null);
  }

  return (
    <section>
      <div className="bg-gradient-to-br from-emerald-800 via-emerald-700 to-green-600 py-16 text-white sm:py-24">
        <div className="container-page">
          <SectionHeader eyebrow="Agriculture" title="Download Center" />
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

        {loading ? <LoadingSpinner label="Loading documents" /> : visible.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-slate-200 p-16 text-center">
            <p className="text-lg font-black text-slate-950">No documents available</p>
            <p className="mt-2 text-sm text-slate-600">Check back soon for new downloadable resources.</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {visible.map((doc) => (
              <div key={doc.id} className="card flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-black text-slate-950">{doc.title}</h3>
                    <span className="rounded-full bg-emerald-50 px-3 py-0.5 text-[10px] font-black uppercase tracking-wide text-emerald-700 ring-1 ring-emerald-200">{doc.category}</span>
                  </div>
                  <p className="mt-2 text-sm text-slate-600">{doc.description}</p>
                  <p className="mt-1 text-xs text-slate-400">
                    {formatFileSize(doc.file_size)} &middot; {doc.download_count ?? 0} downloads
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDownload(doc)}
                  disabled={downloading === doc.id || doc.file_url === '#'}
                  className="btn-primary shrink-0"
                >
                  {downloading === doc.id ? 'Opening...' : 'Download'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
