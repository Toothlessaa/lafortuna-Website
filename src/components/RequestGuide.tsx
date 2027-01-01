import { useLayoutEffect, useRef, useState } from 'react';

const steps = [
  { target: 'request-page-header', title: 'Request Barangay Documents Online', description: 'Start your request here. Bring your valid ID and requirements to the office for verification.' },
  { target: 'full_name', title: 'Fill in Your Details', description: 'Enter your name, address, purok, and contact number so the barangay can process your request.' },
  { target: 'document_type', title: 'Choose a Document', description: 'Select the type of document you need and choose your purpose.' },
  { target: 'payment-section', title: 'Payment', description: 'For paid documents, choose GCash or LANDBANK and upload a clear screenshot of your payment. Walk-in requests pay cash at the office.' },
  { target: 'submit-request-btn', title: 'Submit & Track', description: 'After submitting, save your private Tracking ID. Use it on the Track page to check your request.' },
];

export default function RequestGuide({ opened }: { opened: boolean }) {
  const [step, setStep] = useState(() => opened || !localStorage.getItem('laf-request-guide-done') ? 0 : -1);
  const tip = useRef<HTMLDivElement>(null);
  const current = steps[step];
  function done() {
    localStorage.setItem('laf-request-guide-done', 'true');
    setStep(-1);
  }

  useLayoutEffect(() => {
    if (!current) return;
    const target = document.getElementById(current.target);
    const box = tip.current;
    if (!target || !box) return;
    function position() {
      const rect = target!.getBoundingClientRect();
      const above = rect.bottom + box!.offsetHeight + 24 > innerHeight;
      const top = above ? rect.top - box!.offsetHeight - 12 : rect.bottom + 12;
      box!.style.top = `${Math.max(12, Math.min(top, innerHeight - box!.offsetHeight - 12))}px`;
      box!.style.left = `${Math.max(12, Math.min(rect.left + (rect.width - box!.offsetWidth) / 2, innerWidth - box!.offsetWidth - 12))}px`;
    }
    const escape = (e: KeyboardEvent) => { if (e.key === 'Escape') done(); };
    target.classList.add('tour-highlight');
    if (step) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    position();
    window.addEventListener('scroll', position, { passive: true });
    window.addEventListener('resize', position);
    window.addEventListener('keydown', escape);
    return () => {
      target.classList.remove('tour-highlight');
      window.removeEventListener('scroll', position);
      window.removeEventListener('resize', position);
      window.removeEventListener('keydown', escape);
    };
  }, [current, step]);

  if (!current) return null;
  return <div ref={tip} role="dialog" aria-label="Request guide" className="fixed z-50 w-[360px] max-w-[calc(100vw-24px)] rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl shadow-slate-950/20">
    <style>{`.tour-highlight { outline: 3px solid #dc2626 !important; outline-offset: 3px !important; }`}</style>
    <div className="flex items-center gap-2">
      {steps.map((s, i) => <span key={s.target} className={`h-1.5 rounded-full transition-all duration-300 ${i === step ? 'w-6 bg-emerald-700' : 'w-1.5 bg-slate-300'}`} />)}
    </div>
    <h3 className="mt-3 font-serif text-lg font-bold text-slate-950">{current.title}</h3>
    <p className="mt-2 text-sm leading-6 text-slate-600">{current.description}</p>
    <div className="mt-4 flex items-center justify-between gap-2">
      <button type="button" onClick={done} className="rounded-lg px-3 py-2 text-xs font-black text-slate-500 hover:bg-slate-100">Skip tour</button>
      <div className="flex gap-2">
        {step > 0 && <button type="button" onClick={() => setStep(step-1)} className="min-h-9 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-black text-slate-700 hover:bg-slate-50">Back</button>}
        <button type="button" onClick={() => step === steps.length-1 ? done() : setStep(step+1)} className="min-h-9 rounded-lg bg-emerald-700 px-5 py-2 text-xs font-black text-white shadow-lg shadow-emerald-950/10 hover:bg-emerald-800">{step === steps.length-1 ? 'Done' : 'Next'}</button>
      </div>
    </div>
  </div>;
}
