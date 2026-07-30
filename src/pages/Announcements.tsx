import { useEffect, useState } from 'react';
import AnnouncementCard from '../components/AnnouncementCard';
import LoadingSpinner from '../components/LoadingSpinner';
import SectionHeader from '../components/SectionHeader';
import { fallbackAnnouncements } from '../data';
import { supabase } from '../lib/supabaseClient';
import { useImageOrientation } from '../lib/useImageOrientation';
import type { Announcement } from '../types';

export default function Announcements() {
  const [announcements, setAnnouncements] = useState<Announcement[]>(fallbackAnnouncements);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<Announcement | null>(null);

  useEffect(() => {
    if (!supabase) return;

    async function loadAnnouncements() {
      const { data, error: fetchError } = await supabase!.from('announcements').select('*').order('created_at', { ascending: false }).limit(12);
      if (fetchError) setError(fetchError.message);
      if (data?.length) setAnnouncements(data as Announcement[]);
      setLoading(false);
    }

    void loadAnnouncements();
  }, []);

  useEffect(() => {
    if (selected) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [selected]);

  return (
    <section className="container-page py-8 sm:py-12">
      <SectionHeader eyebrow="Announcements" title="Public Announcements" description="Official barangay updates, notices, schedules, and community advisories." />
      {error ? <p className="mb-5 rounded-lg bg-amber-50 p-4 text-sm font-bold text-amber-800">Showing local sample data. Supabase error: {error}</p> : null}
      {loading ? <LoadingSpinner label="Loading announcements" /> : <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{announcements.map((announcement) => <AnnouncementCard key={announcement.id} announcement={announcement} onSelect={setSelected} />)}</div>}

      {selected ? (
        <ModalContent announcement={selected} onClose={() => setSelected(null)} />
      ) : null}
    </section>
  );
}

function ModalContent({ announcement, onClose }: { announcement: Announcement; onClose: () => void }) {
  const { orientation } = useImageOrientation(announcement.image_url);
  const isPortrait = orientation === 'portrait';
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-950/60 px-4 py-8 backdrop-blur-sm"
      onClick={onClose}
      onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }}
      role="dialog"
      aria-modal="true"
      aria-label="Full announcement"
    >
      <article
        className={`w-full rounded-3xl bg-white shadow-2xl ${isPortrait ? 'max-w-3xl' : 'max-w-2xl'}`}
        onClick={(e) => e.stopPropagation()}
      >
        {announcement.image_url ? (
          <img
            src={announcement.image_url}
            alt=""
            className={`w-full rounded-t-3xl ${isPortrait ? 'max-h-[80vh] object-contain bg-slate-100' : 'h-64 object-cover'}`}
          />
        ) : (
          <div className="h-24 rounded-t-3xl bg-[linear-gradient(135deg,#07111f,#006b6b,#006aa6)]" />
        )}
        <div className="grid gap-4 p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="inline-flex rounded-full bg-[var(--civic-mint)] px-3 py-1 text-xs font-black uppercase tracking-wide text-[var(--civic-teal)]">
                {new Date(announcement.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
              </p>
              <h2 className="mt-4 font-serif text-3xl font-bold leading-tight text-slate-950">{announcement.title}</h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="shrink-0 rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              aria-label="Close"
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 6 18 18M18 6 6 18" />
              </svg>
            </button>
          </div>
          <div className="prose prose-sm max-w-none text-slate-700 leading-7 whitespace-pre-wrap">
            {announcement.content}
          </div>
        </div>
      </article>
    </div>
  );
}
