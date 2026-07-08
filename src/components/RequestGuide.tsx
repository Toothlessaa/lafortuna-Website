import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const STEPS = [
  { targetId: 'request-page-header', title: 'Request Barangay Documents Online', description: 'No need to visit the hall. Fill out the form, upload your valid ID, and submit your request from anywhere.', prefer: 'bottom' as const },
  { targetId: 'full_name', title: 'Fill in Your Details', description: 'Enter your name, address, purok, and contact number so the barangay can process your request.', prefer: 'bottom' as const },
  { targetId: 'document_type', title: 'Choose a Document', description: 'Select the type of document you need. Some documents have a fee, which will be shown before you submit.', prefer: 'bottom' as const },
  { targetId: 'payment-section', title: 'Payment & Proof', description: 'For paid documents, send the fee via GCash, Palawan Express, or Landbank, then upload a screenshot or photo as proof.', prefer: 'top' as const },
  { targetId: 'submit-request-btn', title: 'Submit & Track', description: 'After submitting, save your Tracking ID. Use it on the Track page to check your request and payment status anytime.', prefer: 'top' as const },
];

const TW = 360;
const TH = 220;
const GAP = 12;

export default function RequestGuide() {
  const [mounted, setMounted] = useState(false);
  const [ready, setReady] = useState(false);
  const [step, setStep] = useState(0);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const [arrowDir, setArrowDir] = useState<'top' | 'bottom'>('top');
  const prevId = useRef<string | null>(null);
  const steps = useRef<typeof STEPS>([]);

  useEffect(() => {
    if (!localStorage.getItem('laf-request-guide-done')) {
      setMounted(true);
    }
  }, []);

  useEffect(() => {
    if (!mounted) return;
    steps.current = STEPS.filter((s) => document.getElementById(s.targetId));
    if (steps.current.length === 0) { setMounted(false); return; }
    setReady(true);
  }, [mounted]);

  function highlight(id: string | null) {
    if (prevId.current) {
      document.getElementById(prevId.current)?.classList.remove('tour-highlight');
    }
    if (id) {
      const el = document.getElementById(id);
      if (el) { el.classList.add('tour-highlight'); prevId.current = id; }
    } else {
      prevId.current = null;
    }
  }

  function position() {
    const s = steps.current[step];
    if (!s) return;
    const el = document.getElementById(s.targetId);
    if (!el) return;

    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;

    // Decide direction: prefer the given side, flip if overflow
    let dir: 'top' | 'bottom';
    if (s.prefer === 'bottom') {
      dir = rect.bottom + GAP + TH > vh ? 'top' : 'bottom';
    } else {
      dir = rect.top - GAP - TH < 0 ? 'bottom' : 'top';
    }

    let top: number;
    if (dir === 'bottom') {
      top = rect.bottom + GAP;
      if (top + TH > vh) top = vh - TH - GAP;
    } else {
      top = rect.top - GAP - TH;
      if (top < GAP) top = GAP;
    }

    let left = rect.left + rect.width / 2 - TW / 2;
    left = Math.max(GAP, Math.min(left, vw - TW - GAP));

    setArrowDir(dir);
    setPos({ top, left });
  }

  useLayoutEffect(() => {
    if (!mounted || !ready) return;
    const s = steps.current[step];
    if (!s) return;

    highlight(s.targetId);
    const el = document.getElementById(s.targetId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    // Position after scroll settles
    const raf = requestAnimationFrame(() => requestAnimationFrame(position));
    return () => cancelAnimationFrame(raf);
  }, [step, mounted, ready]);

  useEffect(() => {
    if (!mounted || !ready) return;
    const handler = () => position();
    window.addEventListener('scroll', handler, { passive: true });
    window.addEventListener('resize', handler, { passive: true });
    window.addEventListener('orientationchange', handler);
    return () => {
      window.removeEventListener('scroll', handler);
      window.removeEventListener('resize', handler);
      window.removeEventListener('orientationchange', handler);
    };
  }, [mounted, ready]);

  useEffect(() => {
    return () => {
      if (prevId.current) {
        document.getElementById(prevId.current)?.classList.remove('tour-highlight');
      }
    };
  }, []);

  function next() {
    if (step < steps.current.length - 1) setStep(step + 1);
    else done();
  }

  function done() {
    highlight(null);
    localStorage.setItem('laf-request-guide-done', 'true');
    setMounted(false);
  }

  if (!mounted || !ready) return null;

  const s = steps.current[step];
  if (!s) return null;

  return (
    <>
      <style>{`
        .tour-highlight {
          outline: 3px solid #DC2626 !important;
          outline-offset: 3px !important;
          border-radius: inherit;
        }
      `}</style>

      {/* Tooltip */}
      <div
        className="fixed z-50 w-[360px] max-w-[calc(100vw-24px)] rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl shadow-slate-950/20"
        style={{ top: pos.top, left: pos.left }}
      >
        <div className={`absolute left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-slate-200 bg-white ${arrowDir === 'top' ? '-top-1.5 border-t border-l' : '-bottom-1.5 border-b border-r'}`} />

        <div className="flex items-center gap-2">
          {steps.current.map((_, i) => (
            <span key={i} className={`h-1.5 rounded-full transition-all duration-300 ${i === step ? 'w-6 bg-emerald-700' : 'w-1.5 bg-slate-300'}`} />
          ))}
        </div>

        <h3 className="mt-3 font-serif text-lg font-bold text-slate-950">{s.title}</h3>
        <p className="mt-2 text-sm leading-6 text-slate-600">{s.description}</p>

        <div className="mt-4 flex items-center justify-between gap-2">
          <button type="button" onClick={done} className="rounded-lg px-3 py-2 text-xs font-black text-slate-500 transition-colors duration-200 hover:bg-slate-100">Skip tour</button>
          <div className="flex gap-2">
            {step > 0 ? <button type="button" onClick={() => setStep(step - 1)} className="inline-flex min-h-9 items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-black text-slate-700 transition-colors duration-200 hover:bg-slate-50">Back</button> : null}
            <button type="button" onClick={next} className="inline-flex min-h-9 items-center justify-center rounded-lg bg-emerald-700 px-5 py-2 text-xs font-black text-white shadow-lg shadow-emerald-950/10 transition-colors duration-200 hover:bg-emerald-800">
              {step < steps.current.length - 1 ? 'Next' : 'Done'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
