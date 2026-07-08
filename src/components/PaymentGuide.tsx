import { useEffect, useState } from 'react';

export default function PaymentGuide() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem('laf-payment-guide-seen')) {
      setOpen(true);
      localStorage.setItem('laf-payment-guide-seen', 'true');
    }
  }, []);

  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left"
      >
        <div className="flex items-center gap-3">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-amber-200 text-amber-800">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 9v2m0 4h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
            </svg>
          </span>
          <span className="text-sm font-black text-amber-900">How to pay</span>
        </div>
        <svg
          className={`h-5 w-5 shrink-0 text-amber-600 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
        </svg>
      </button>
      {open ? (
        <div className="grid gap-3 px-5 pb-5">
          <div className="h-px bg-amber-200/70" />
          <div className="grid gap-4 text-sm leading-6 text-amber-900">
            <div className="flex gap-3">
              <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-amber-200 text-xs font-black text-amber-800">1</span>
              <p><span className="font-bold">Select a payment method</span> — Choose GCash, GCash QR, Palawan Express, or Landbank Transfer.</p>
            </div>
            <div className="flex gap-3">
              <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-amber-200 text-xs font-black text-amber-800">2</span>
              <p><span className="font-bold">Send the exact amount</span> — Use the account details shown for your chosen method. Double-check the amount.</p>
            </div>
            <div className="flex gap-3">
              <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-amber-200 text-xs font-black text-amber-800">3</span>
              <p><span className="font-bold">Upload your proof of payment</span> — Take a screenshot or photo of your payment receipt and upload it below.</p>
            </div>
            <div className="flex gap-3">
              <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-amber-200 text-xs font-black text-amber-800">4</span>
              <p><span className="font-bold">Wait for verification</span> — Barangay staff will verify your payment within 24 hours. Check the status on the Track page.</p>
            </div>
          </div>
          <div className="mt-1 rounded-xl border border-amber-200 bg-white p-3 text-xs leading-5 text-amber-800">
            <span className="font-black">Need help?</span> Contact the barangay hall or visit in person if you have questions about payment.
          </div>
        </div>
      ) : null}
    </div>
  );
}
