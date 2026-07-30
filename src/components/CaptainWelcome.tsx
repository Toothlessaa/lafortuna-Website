import { motion, type Variants } from 'framer-motion';
import type { Official } from '../types';

const containerVariants: Variants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.15, delayChildren: 0.08 },
  },
};

const photoVariants: Variants = {
  hidden: { opacity: 0, x: -60, scale: 0.95 },
  visible: {
    opacity: 1,
    x: 0,
    scale: 1,
    transition: { duration: 0.7, ease: [0.25, 0.46, 0.45, 0.94] },
  },
};

const contentVariants: Variants = {
  hidden: { opacity: 0, y: 28 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.25, 0.46, 0.45, 0.94] },
  },
};

type Props = {
  captain: Official;
  message: string;
};

export default function CaptainWelcome({ captain, message }: Props) {
  return (
    <motion.section
      variants={containerVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-80px' }}
      className="relative isolate overflow-hidden bg-[length:auto_100%] py-16 sm:py-24"
    >
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(135deg,#fef8e7_0%,#fff8ee_40%,#f5efe6_100%)]" />
      <div className="absolute -top-24 -right-24 -z-10 h-96 w-96 rounded-full bg-[var(--civic-gold)] opacity-[0.04] blur-3xl" />
      <div className="absolute -bottom-24 -left-24 -z-10 h-96 w-96 rounded-full bg-[var(--civic-teal)] opacity-[0.03] blur-3xl" />

      <div className="container-page">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-10 lg:flex-row lg:gap-16">
          <motion.div variants={photoVariants} className="shrink-0">
            <div className="relative">
              <div className="absolute -inset-4 bg-[var(--civic-gold)]/10 shadow-[0_28px_70px_rgba(120,87,29,0.18)]" />
              <div className="absolute -top-3 -left-3 h-16 w-16 border-t-4 border-l-4 border-[var(--civic-gold)]" />
              <div className="absolute -right-3 -bottom-3 h-20 w-20 border-r-4 border-b-4 border-[var(--civic-gold)]" />
              <div className="relative bg-white p-2 shadow-2xl ring-1 ring-[var(--civic-gold)]/25">
                {captain.photo_url ? (
                  <img
                    src={captain.photo_url}
                    alt={captain.full_name}
                    className="block h-56 w-56 object-cover object-top sm:h-64 sm:w-64 lg:h-72 lg:w-72"
                    loading="lazy"
                  />
                ) : (
                  <div className="grid h-56 w-56 place-items-center bg-gradient-to-br from-amber-100 to-amber-50 text-7xl font-bold text-[var(--civic-gold)] sm:h-64 sm:w-64 lg:h-72 lg:w-72">
                    {captain.full_name.charAt(0)}
                  </div>
                )}
              </div>
              <div className="absolute -right-4 -bottom-4 border border-white/60 bg-[var(--civic-gold)] px-4 py-2 text-[11px] font-black uppercase tracking-[0.14em] text-white shadow-[0_12px_30px_rgba(120,87,29,0.24)]">
                Barangay Captain
              </div>
            </div>
          </motion.div>

          <div className="flex-1 text-center lg:text-left">
            <motion.p
              variants={contentVariants}
              className="text-xs font-black uppercase tracking-[0.22em] text-[var(--civic-gold)]"
            >
              Punong Barangay
            </motion.p>

            <motion.h2
              variants={contentVariants}
              className="mt-2 font-serif text-3xl font-bold tracking-tight text-[var(--text-heading)] sm:text-4xl lg:text-5xl"
            >
              {captain.full_name}
            </motion.h2>

            <motion.div variants={contentVariants} className="relative mt-8">
              <span
                aria-hidden="true"
                className="absolute -top-3 -left-2 select-none text-6xl leading-none text-[var(--civic-gold)]/20 lg:-left-6"
              >
                &ldquo;
              </span>
              <blockquote className="text-base leading-8 text-slate-600 italic sm:text-lg sm:leading-9">
                {message}
              </blockquote>
              <span
                aria-hidden="true"
                className="inline-block translate-y-4 select-none text-6xl leading-none text-[var(--civic-gold)]/20"
              >
                &rdquo;
              </span>
            </motion.div>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
