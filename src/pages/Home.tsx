import { Link } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import { motion, type Variants } from 'framer-motion';
import CaptainWelcome from '../components/CaptainWelcome';
import EmergencyContactCard from '../components/EmergencyContactCard';
import HeroSection from '../components/HeroSection';
import SectionHeader from '../components/SectionHeader';
import { useBarangayStats } from '../lib/useBarangayStats';
import { communityValues, emergencyContacts, fallbackAnnouncements, fallbackCaptainMessage, fallbackOfficials, featuredOrdinance, homeTrustCards, services, siteSettings } from '../data';
import { fetchDocumentTypes, supabase } from '../lib/supabaseClient';
import { useImageOrientation } from '../lib/useImageOrientation';
import type { Announcement, Official } from '../types';

const civicEase = [0.25, 0.46, 0.45, 0.94] as const;

const containerStagger: Variants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.12, delayChildren: 0.1 },
  },
};

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 28 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: civicEase },
  },
};

const fadeUpFast: Variants = {
  hidden: { opacity: 0, y: 18 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: civicEase },
  },
};

const captainKeywords = ['punong barangay', 'barangay captain', 'captain'];

const featuredOrdinanceHighlights = [
  {
    section: 'Section 1',
    title: 'Waste segregation',
    detail: 'Separate biodegradable, non-biodegradable, and recyclable materials at home and establishments.',
  },
  {
    section: 'Section 2',
    title: 'Collection schedule',
    detail: 'Biodegradable waste is collected M-W-F; non-biodegradable and recyclables are collected T-Th.',
  },
  {
    section: 'Section 3',
    title: 'Penalty steps',
    detail: 'Warning first, PHP 300.00 fine second, mandatory seminar for a third offense.',
  },
  {
    section: 'Section 4',
    title: 'No burning',
    detail: 'Burning any type of waste within the barangay is strictly prohibited.',
  },
];

function matchesPosition(position: string, keywords: string[]) {
  const normalized = position.toLowerCase();
  return keywords.some((keyword) => normalized.includes(keyword));
}

export default function Home() {
  const { population } = useBarangayStats();
  const [fees, setFees] = useState<Map<string, number>>(new Map());
  const [announcements, setAnnouncements] = useState<Announcement[]>(fallbackAnnouncements);
  const [officials, setOfficials] = useState<Official[]>(fallbackOfficials);

  const captain = useMemo(() => {
    return officials.find((o) => matchesPosition(o.position, captainKeywords)) ?? officials[0];
  }, [officials]);

  useEffect(() => {
    if (!supabase) return;

    async function loadHomeData() {
      const [announcementResult, officialResult] = await Promise.all([
        supabase!.from('announcements').select('*').order('created_at', { ascending: false }).limit(3),
        supabase!.from('officials').select('*').order('sort_order', { ascending: true }).limit(8),
      ]);

      if (announcementResult.data?.length) setAnnouncements(announcementResult.data as Announcement[]);
      if (officialResult.data?.length) setOfficials(officialResult.data as Official[]);
    }

    void loadHomeData();
    void fetchDocumentTypes().then(rows => setFees(new Map(rows.map(row => [row.name, row.default_fee]))));
  }, []);

  return (
    <>
      <HeroSection />

      {captain ? (
        <CaptainWelcome
          captain={captain}
          message={captain.message ?? fallbackCaptainMessage}
        />
      ) : null}

      <section className="py-16 sm:py-20">
        <div className="container-page">
          <motion.div
            variants={containerStagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-60px' }}
          >
            <motion.p variants={fadeUp} className="text-center text-xs font-black uppercase tracking-[0.22em] text-[var(--civic-teal)]">
              E-Services
            </motion.p>
            <motion.h2 variants={fadeUp} className="mt-2 text-center font-serif text-3xl font-bold tracking-tight text-[var(--text-heading)] sm:text-5xl">
              What do you need?
            </motion.h2>
            <motion.p variants={fadeUp} className="mx-auto mt-4 max-w-2xl text-center text-base leading-8 text-slate-600">
              Start common barangay transactions online and prepare requirements before visiting the barangay hall.
            </motion.p>
          </motion.div>

          <motion.div
            variants={containerStagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-40px' }}
            className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
          >
            {services.slice(0, 4).map((service) => (
              <motion.div key={service.name} variants={fadeUpFast}>
                <Link
                  to={service.href ?? '/request-document'}
                  className="group flex items-center gap-4 rounded-2xl bg-[var(--brand-navy)] p-5 text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[var(--civic-blue)]"
                >
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white/15 text-[var(--civic-gold)] transition-colors duration-200 group-hover:bg-white/20">
                    <svg aria-hidden="true" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d={service.icon} />
                    </svg>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-black leading-tight">{service.name}</p>
                    {fees.get(service.name) ? (
                      <p className="mt-0.5 text-xs font-bold text-amber-300">PHP {fees.get(service.name)?.toFixed(2)}</p>
                    ) : null}
                  </div>
                  <svg aria-hidden="true" className="h-5 w-5 shrink-0 text-white/40 transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-white/80" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m9 5 7 7-7 7" />
                  </svg>
                </Link>
              </motion.div>
            ))}
          </motion.div>

          <motion.div
            variants={containerStagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-20px' }}
            className="mt-4 grid gap-3 sm:grid-cols-2"
          >
            <motion.div variants={fadeUpFast}>
              <Link to="/track-request" className="group flex items-center gap-4 rounded-2xl border-2 border-dashed border-[var(--border-line)] p-5 text-[var(--text-heading)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--civic-blue)]">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[var(--civic-mint)] text-[var(--civic-teal)]">
                  <svg aria-hidden="true" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 12.75 11.25 15 15 9.75" />
                    <path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
                  </svg>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-black leading-tight">Track My Request</p>
                  <p className="mt-0.5 text-xs font-bold text-slate-500">Check your document request status</p>
                </div>
                <svg aria-hidden="true" className="h-5 w-5 shrink-0 text-slate-300 transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-[var(--civic-blue)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m9 5 7 7-7 7" />
                </svg>
              </Link>
            </motion.div>
            <motion.div variants={fadeUpFast}>
              <Link to="/medicines" className="group flex items-center gap-4 rounded-2xl border-2 border-dashed border-[var(--border-line)] p-5 text-[var(--text-heading)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--civic-teal)]">
                <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-[var(--civic-mint)] text-[var(--civic-teal)]">
                  <svg aria-hidden="true" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 12h6m-6 4h6M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5Z" />
                  </svg>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-black leading-tight">Medicine Availability</p>
                  <p className="mt-0.5 text-xs font-bold text-slate-500">Check health center medicine stock</p>
                </div>
                <svg aria-hidden="true" className="h-5 w-5 shrink-0 text-slate-300 transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-[var(--civic-teal)]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m9 5 7 7-7 7" />
                </svg>
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </section>

      <section className="border-y border-[var(--border-line)] bg-[var(--surface-subtle)] py-16 sm:py-20">
        <div className="container-page">
          <motion.div
            variants={containerStagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-60px' }}
          >
            <motion.p variants={fadeUp} className="text-center text-xs font-black uppercase tracking-[0.22em] text-[var(--civic-teal)]">
              Why La Fortuna
            </motion.p>
            <motion.h2 variants={fadeUp} className="mt-2 text-center font-serif text-3xl font-bold tracking-tight text-[var(--text-heading)] sm:text-5xl">
              Built for the community
            </motion.h2>
          </motion.div>

          <div className="mt-12 grid gap-10 md:grid-cols-3">
            {homeTrustCards.map((card, i) => (
              <motion.div
                key={card.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.5, delay: i * 0.12, ease: [0.25, 0.46, 0.45, 0.94] }}
                className="relative"
              >
                <div className="mb-4 h-1 w-12 rounded-full bg-[var(--civic-gold)]" />
                <h3 className="font-serif text-2xl font-bold tracking-tight text-[var(--text-heading)]">
                  {card.title}
                </h3>
                <p className="mt-3 text-base leading-8 text-slate-600">
                  {card.description}
                </p>
              </motion.div>
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-20px' }}
            transition={{ duration: 0.5, delay: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="mt-12 flex flex-wrap justify-center gap-2"
          >
            {communityValues.map((value) => (
              <span
                key={value}
                className="rounded-full border border-[var(--border-line)] bg-[var(--surface-card)] px-4 py-2 text-sm font-black text-[var(--civic-teal)]"
              >
                {value}
              </span>
            ))}
          </motion.div>
        </div>
      </section>

      {announcements.length > 0 ? (
        <section className="py-16 sm:py-20">
          <div className="container-page">
            <motion.div
              variants={containerStagger}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: '-60px' }}
              className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"
            >
              <motion.div variants={fadeUp}>
                <p className="text-xs font-black uppercase tracking-[0.22em] text-[var(--civic-teal)]">Updates</p>
                <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight text-[var(--text-heading)] sm:text-5xl">What's happening</h2>
              </motion.div>
              <motion.div variants={fadeUp}>
                <Link to="/announcements" className="inline-flex items-center gap-2 text-sm font-black text-[var(--civic-blue)] transition-colors duration-200 hover:text-[var(--civic-teal)]">
                  View All
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m9 5 7 7-7 7" /></svg>
                </Link>
              </motion.div>
            </motion.div>

            <div className="mt-10">
              <FeaturedAnnouncement announcement={announcements[0]} />

              {announcements.slice(1).map((item, i) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-30px' }}
                  transition={{ duration: 0.4, delay: 0.1 + i * 0.08, ease: [0.25, 0.46, 0.45, 0.94] }}
                >
                  <Link
                    to="/announcements"
                    className="group flex items-center gap-4 border-t border-[var(--border-line)] py-5 transition-all duration-200 hover:opacity-80"
                  >
                    <div className="h-2 w-2 shrink-0 rounded-full bg-[var(--civic-gold)]" />
                    <p className="min-w-0 flex-1 truncate text-base font-bold text-[var(--text-heading)]">
                      {item.title}
                    </p>
                    <time className="shrink-0 text-sm font-bold text-slate-400">
                      {new Date(item.created_at).toLocaleDateString()}
                    </time>
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="bg-[var(--brand-navy)] py-16 sm:py-20">
        <div className="container-page">
          <motion.div
            variants={containerStagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-60px' }}
          >
            <motion.p variants={fadeUp} className="text-center text-xs font-black uppercase tracking-[0.22em] text-[var(--civic-gold)]">
              Legislation
            </motion.p>
            <motion.h2 variants={fadeUp} className="mt-2 text-center font-serif text-3xl font-bold tracking-tight text-white sm:text-5xl">
              Featured Ordinance
            </motion.h2>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ duration: 0.6, delay: 0.2, ease: [0.25, 0.46, 0.45, 0.94] }}
            className="mt-12 grid gap-10 lg:grid-cols-[1fr_560px]"
          >
            <div>
              {featuredOrdinance.category ? (
                <span className="inline-block rounded-full border border-[var(--civic-gold)]/30 bg-[var(--civic-gold)]/10 px-3 py-1 text-xs font-black uppercase tracking-[0.14em] text-[var(--civic-gold)]">
                  {featuredOrdinance.category}
                </span>
              ) : null}
              <h3 className="mt-4 font-serif text-2xl font-bold text-white sm:text-3xl">
                {featuredOrdinance.title}
              </h3>
              <p className="mt-4 whitespace-pre-line text-base leading-8 text-slate-300">
                {featuredOrdinance.content}
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/ordinances"
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--civic-gold)] px-5 py-3 text-sm font-black text-[var(--brand-navy)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-amber-400"
                >
                  Browse All Ordinances
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m9 5 7 7-7 7" /></svg>
                </Link>
              </div>
            </div>

            <div className="relative lg:w-[560px] lg:self-start">
              <div className="absolute -inset-5 rounded-[2rem] bg-[var(--civic-gold)]/10 blur-2xl" />
              <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.06] p-4 shadow-[0_28px_80px_rgba(0,0,0,0.28)] backdrop-blur">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_0%,rgba(212,160,48,0.22),transparent_35%),linear-gradient(135deg,rgba(255,255,255,0.12),transparent_42%)]" />
                <div className="relative rounded-[1.5rem] border border-[var(--civic-gold)]/25 bg-[linear-gradient(135deg,#081426_0%,#0d2038_52%,#07111f_100%)] p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-5">
                    <div>
                      <p className="text-[11px] font-black uppercase tracking-[0.2em] text-[var(--civic-gold)]">Ordinance Brief</p>
                      <h4 className="mt-2 font-serif text-2xl font-bold leading-tight text-white">Waste Management</h4>
                    </div>
                    <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-[var(--civic-gold)] text-[var(--brand-navy)] shadow-[0_14px_30px_rgba(212,160,48,0.22)]">
                      <svg aria-hidden="true" className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M4 7h16" />
                        <path d="M10 11v6" />
                        <path d="M14 11v6" />
                        <path d="M5 7l1 13h12l1-13" />
                        <path d="M9 7V4h6v3" />
                      </svg>
                    </div>
                  </div>

                  <div className="mt-5 grid gap-3 sm:grid-cols-2">
                    {featuredOrdinanceHighlights.map((item) => (
                      <div key={item.section} className="rounded-2xl border border-white/10 bg-white/[0.07] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                        <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[var(--civic-gold)]">{item.section}</p>
                        <h5 className="mt-2 text-sm font-black text-white">{item.title}</h5>
                        <p className="mt-2 text-xs leading-5 text-slate-300">{item.detail}</p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-5 rounded-2xl border border-[var(--civic-gold)]/25 bg-[var(--civic-gold)]/10 p-4">
                    <p className="text-xs font-black uppercase tracking-[0.18em] text-[var(--civic-gold)]">Community Action</p>
                    <p className="mt-2 text-sm leading-6 text-slate-200">
                      Keep La Fortuna clean by sorting waste properly, following collection days, and avoiding open burning.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="container-page py-14 sm:py-20">
        <SectionHeader eyebrow="Emergency" title="Emergency Contacts" description="Save these La Fortuna hotline numbers and contact the correct office for urgent concerns." />
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">{emergencyContacts.map((contact) => <EmergencyContactCard key={contact.name} {...contact} />)}</div>
      </section>
    </>
  );
}

function FeaturedAnnouncement({ announcement }: { announcement: Announcement }) {
  const { orientation } = useImageOrientation(announcement.image_url);
  const isPortrait = orientation === 'portrait';
  return (
    <motion.article
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.55, ease: [0.25, 0.46, 0.45, 0.94] }}
      className="group mb-6 overflow-hidden rounded-3xl transition-all duration-200 hover:-translate-y-0.5"
    >
      <Link to="/announcements" className={isPortrait ? 'grid' : 'grid md:grid-cols-[1fr_1.2fr]'}>
        <div className={`relative flex items-end overflow-hidden ${isPortrait ? 'h-auto max-h-[70vh] min-h-[320px] justify-center bg-slate-100' : 'h-56 md:h-full md:min-h-[320px]'}`}>
          {announcement.image_url ? (
            <img
              src={announcement.image_url}
              alt=""
              className={isPortrait ? 'h-full w-full object-contain' : 'absolute inset-0 h-full w-full object-cover'}
              loading="lazy"
            />
          ) : null}
          {!isPortrait ? (
            <div className={`absolute inset-0 ${announcement.image_url ? 'bg-gradient-to-t from-black/60 to-transparent' : 'bg-[linear-gradient(135deg,#07111f,#006b6b,#006aa6)]'}`} />
          ) : null}
          <div className={`relative z-10 p-6 ${isPortrait ? 'absolute bottom-0 left-0' : ''}`}>
            <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-[11px] font-black uppercase tracking-[0.14em] text-white backdrop-blur">
              {new Date(announcement.created_at).toLocaleDateString()}
            </span>
          </div>
        </div>
        <div className="flex flex-col justify-center bg-[var(--surface-subtle)] p-6 md:p-10">
          <h3 className="font-serif text-2xl font-bold tracking-tight text-[var(--text-heading)] transition-colors duration-200 group-hover:text-[var(--civic-blue)] md:text-3xl">
            {announcement.title}
          </h3>
          <p className="mt-4 line-clamp-3 text-base leading-8 text-slate-600">
            {announcement.content}
          </p>
          <span className="mt-6 inline-flex items-center gap-2 text-sm font-black text-[var(--civic-blue)] transition-colors duration-200 group-hover:text-[var(--civic-teal)]">
            Read More
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m9 5 7 7-7 7" /></svg>
          </span>
        </div>
      </Link>
    </motion.article>
  );
}
