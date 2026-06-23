import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import AnnouncementCard from '../components/AnnouncementCard';
import EmergencyContactCard from '../components/EmergencyContactCard';
import HeroSection from '../components/HeroSection';
import OfficialsHierarchy from '../components/OfficialsHierarchy';
import SectionHeader from '../components/SectionHeader';
import ServiceCard from '../components/ServiceCard';
import { communityValues, emergencyContacts, fallbackAnnouncements, fallbackOfficials, homeTrustCards, services, siteSettings } from '../data';
import { supabase } from '../lib/supabaseClient';
import type { Announcement, Official } from '../types';

export default function Home() {
  const [announcements, setAnnouncements] = useState<Announcement[]>(fallbackAnnouncements);
  const [officials, setOfficials] = useState<Official[]>(fallbackOfficials);

  useEffect(() => {
    if (!supabase) return;

    async function loadHomeData() {
      const [announcementResult, officialResult] = await Promise.all([
        supabase!.from('announcements').select('*').order('created_at', { ascending: false }).limit(2),
        supabase!.from('officials').select('*').order('sort_order', { ascending: true }).limit(8),
      ]);

      if (announcementResult.data?.length) setAnnouncements(announcementResult.data as Announcement[]);
      if (officialResult.data?.length) setOfficials(officialResult.data as Official[]);
    }

    void loadHomeData();
  }, []);

  return (
    <>
      <HeroSection />
      <section className="container-page py-14 sm:py-20">
        <Link to={siteSettings.announcement_href} className="mb-8 flex flex-col gap-2 rounded-3xl border border-[var(--border-line)] bg-[var(--surface-card)] p-5 shadow-xl shadow-slate-900/[0.04] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--civic-blue)] sm:flex-row sm:items-center sm:justify-between">
          <span className="rounded-full bg-[var(--surface-accent)] px-3 py-1 text-xs font-black uppercase tracking-[0.16em] text-[var(--civic-teal)]">{siteSettings.announcement_label}</span>
          <span className="text-sm font-bold leading-6 text-slate-600 sm:flex-1">{siteSettings.announcement_text}</span>
        </Link>
        <div className="animate-rise -mt-4 mb-12 grid gap-4 rounded-[2rem] border border-white/80 bg-white/75 p-4 shadow-2xl shadow-slate-900/[0.06] backdrop-blur md:grid-cols-3 md:p-5">
          {homeTrustCards.map((card, index) => <ProcessStep key={card.title} number={String(index + 1).padStart(2, '0')} title={card.title} description={card.description} />)}
        </div>
        <SectionHeader eyebrow="Services" title="Quick Services" description="Start common barangay transactions online and prepare requirements before visiting the barangay hall." />
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{services.slice(0, 3).map((service) => <ServiceCard key={service.name} service={service} />)}</div>
        <div className="mt-8 flex flex-wrap gap-2">
          {communityValues.map((value) => <span key={value} className="rounded-full border border-[var(--border-line)] bg-[var(--surface-card)] px-4 py-2 text-sm font-black text-[var(--civic-teal)]">{value}</span>)}
        </div>
      </section>
      <section className="border-y border-white/80 bg-white/60 py-14 backdrop-blur sm:py-20">
        <div className="container-page">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <SectionHeader eyebrow="Updates" title="Latest Announcements" />
            <Link to="/announcements" className="btn-secondary">View All</Link>
          </div>
          <div className="grid gap-5 md:grid-cols-2">{announcements.map((announcement) => <AnnouncementCard key={announcement.id} announcement={announcement} />)}</div>
        </div>
      </section>
      <section className="container-page py-14 sm:py-20">
        <SectionHeader eyebrow="Leadership" title="Barangay Officials" description="Meet the public servants working for the welfare of Barangay La Fortuna residents." />
        <OfficialsHierarchy officials={officials} preview />
      </section>
      <section className="container-page py-14 sm:py-20">
        <SectionHeader eyebrow="Emergency" title="Emergency Contacts" description="Save these La Fortuna hotline numbers and contact the correct office for urgent concerns." />
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">{emergencyContacts.map((contact) => <EmergencyContactCard key={contact.name} {...contact} />)}</div>
      </section>
    </>
  );
}

function ProcessStep({ number, title, description }: { number: string; title: string; description: string }) {
  return (
    <div className="rounded-3xl border border-slate-100 bg-slate-50/80 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:bg-white hover:shadow-lg hover:shadow-slate-900/[0.04]">
      <p className="text-xs font-black uppercase tracking-[0.2em] text-[var(--civic-blue)]">{number}</p>
      <h3 className="mt-2 text-lg font-black text-[var(--text-heading)]">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
    </div>
  );
}
