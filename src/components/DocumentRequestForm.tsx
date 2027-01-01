import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { paymentImageAccept, readPaymentImage } from '../lib/paymentImage';
import { fetchDocumentTypes, paymentProofsBucket, supabase } from '../lib/supabaseClient';
import type { DocumentTypeRecord, PaymentSettings, Purok } from '../types';

const purposeOptions: Record<string, string[]> = {
  'Barangay Clearance': ['Employment', 'School Requirement', 'Government Transaction', 'Loan Application', 'Travel Requirement', 'Other'],
  'Certificate of Residency': ['Proof of Residency', 'School Requirement', 'Employment', 'Government Transaction', 'Other'],
  'Certificate of Indigency': ['Medical Assistance', 'Educational Assistance', 'Financial Assistance', 'Burial Assistance', 'Other'],
  'Business Clearance': ['New Business Permit', 'Business Permit Renewal', 'Business Requirement', 'Other'],
  'Blotter Report': ['Incident Report', 'Complaint Record', 'Police Requirement', 'Legal Reference', 'Other'],
};

export default function DocumentRequestForm({ onWalkIn }: { onWalkIn?: () => void }) {
  const [types, setTypes] = useState<DocumentTypeRecord[]>([]);
  const [type, setType] = useState('');
  const [purpose, setPurpose] = useState('');
  const [puroks, setPuroks] = useState<Purok[]>([]);
  const [customArea, setCustomArea] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState('');
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings | null>(null);
  const [method, setMethod] = useState<'' | 'gcash' | 'landbank'>('');
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreview, setProofPreview] = useState('');
  const [proofError, setProofError] = useState('');
  const secret = useRef('');
  const selected = types.find(t => t.id === type);
  const needsOnlineProof = Boolean(selected?.is_paid && !onWalkIn);
  const onlinePaymentReady = Boolean(paymentSettings && (
    (method === 'gcash' && paymentSettings.gcash_name.trim() && paymentSettings.gcash_number.trim()) ||
    (method === 'landbank' && paymentSettings.landbank_name.trim() && paymentSettings.landbank_account.trim())
  ));
  const submitDisabled = busy || !selected || (needsOnlineProof && (!method || !proofFile || !onlinePaymentReady));

  useEffect(() => {
    void fetchDocumentTypes().then(items => {
      setTypes(items);
      if (!items.length) setError('Document services are unavailable. Please visit the barangay office.');
    });
    void supabase?.from('puroks').select('id,name').order('id').then(({ data }) => setPuroks(data ?? []));
  }, []);

  useEffect(() => {
    if (!needsOnlineProof) return;
    let current = true;
    setPaymentSettings(null);
    void supabase?.from('payment_settings').select('*').eq('id', 1).maybeSingle().then(({ data }) => {
      if (current) setPaymentSettings((data as PaymentSettings | null) ?? null);
    });
    return () => { current = false; };
  }, [needsOnlineProof]);

  useEffect(() => {
    if (!proofFile) { setProofPreview(''); return; }
    const url = URL.createObjectURL(proofFile);
    setProofPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [proofFile]);

  function clearProof() {
    setProofFile(null);
    setProofError('');
  }

  function handleTypeChange(value: string) {
    setType(value);
    setPurpose('');
    setMethod('');
    clearProof();
    setError('');
  }

  async function handleProofChange(input: HTMLInputElement) {
    clearProof();
    const file = input.files?.[0];
    if (!file) return;
    try {
      const result = await readPaymentImage(file, 10);
      if (input.isConnected && input.files?.[0] === file) setProofFile(result.file);
    } catch (err) {
      if (!input.isConnected || input.files?.[0] !== file) return;
      input.value = '';
      setProofError(err instanceof Error ? err.message : 'Cannot read the screenshot.');
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || !supabase || busy) return;
    if (needsOnlineProof) {
      if (!method) { setError('Choose GCash or LANDBANK for payment.'); return; }
      if (!onlinePaymentReady) { setError('Online payment details are unavailable. Please visit the barangay office.'); return; }
      if (!proofFile) { setError('Upload a screenshot of your payment.'); return; }
    }
    const form = new FormData(event.currentTarget);
    secret.current ||= crypto.randomUUID();
    setBusy(true);
    setError('');
    let proofPath: string | null = null;
    if (needsOnlineProof && proofFile) {
      const extension = proofFile.type === 'image/png' ? 'png' : 'jpg';
      proofPath = `pending/${crypto.randomUUID()}.${extension}`;
      const upload = await supabase.storage.from(paymentProofsBucket).upload(proofPath, proofFile, {
        contentType: proofFile.type,
        upsert: false,
      });
      if (upload.error) {
        setBusy(false);
        setError('Unable to upload the payment screenshot. Check the file and try again.');
        return;
      }
    }
    const { data, error } = await supabase.rpc('submit_request', {
      p_type: type, p_name: form.get('full_name'), p_address: form.get('address'),
      p_purok: form.get(customArea ? 'custom_area' : 'purok'), p_contact: form.get('contact_number'),
      p_purpose: purpose === 'Other' ? form.get('other_purpose') : purpose,
      p_secret: secret.current, p_walk_in: !!onWalkIn,
      p_method: needsOnlineProof ? method : null, p_proof_path: proofPath,
    });
    setBusy(false);
    if (error) {
      setError(error.message.includes('15 minutes') ? error.message : 'Unable to submit. Check your details and try again.');
      return;
    }
    setCode(`${data}.${secret.current}`);
    onWalkIn?.();
  }

  function reset() {
    secret.current = '';
    setCode(''); setType(''); setPurpose(''); setCustomArea(false); setError('');
    setMethod(''); clearProof();
  }

  if (code) return <div className="fixed inset-0 z-[80] grid place-items-center overflow-auto bg-slate-950/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="request-success-title">
    <div className="w-full max-w-lg rounded-3xl border border-emerald-200 bg-white p-6 shadow-2xl sm:p-8">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-100 text-emerald-700">
        <svg aria-hidden="true" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m5 13 4 4L19 7" /></svg>
      </div>
      <h2 id="request-success-title" className="mt-5 text-center font-serif text-2xl font-bold text-slate-950">Request Submitted</h2>
      <p className="mt-3 text-center text-sm font-bold leading-6 text-emerald-800">{onWalkIn ? 'Give the applicant their private Tracking ID.' : 'Your request was submitted successfully. Bring your valid ID and requirements to the barangay hall.'}</p>
      <div className="mt-5 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-center">
        <p className="text-xs font-black uppercase tracking-[0.2em] text-sky-800">Tracking ID</p>
        <p className="mt-3 select-all break-all rounded-xl bg-white px-3 py-4 font-mono text-sm font-black text-slate-950 ring-1 ring-sky-100">{code}</p>
        <p className="mt-3 text-sm leading-6 text-slate-700">Save or screenshot this private Tracking ID. It works for 90 days.</p>
      </div>
      {selected?.is_paid && !onWalkIn && <div className="mt-4 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900">
        <p className="font-black">Payment verification pending</p><p className="mt-1 leading-6">The barangay secretary will check your payment screenshot. Your request will be processed once the payment is verified.</p>
      </div>}
      {selected?.is_paid && onWalkIn && <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <p className="font-black">Payment at the office</p><p className="mt-1 leading-6">Pay PHP {selected.default_fee.toFixed(2)} in cash and keep your official receipt.</p>
      </div>}
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {!onWalkIn && <Link className="btn-primary" to="/track-request" state={{ code }}>Track your request status</Link>}
        <button autoFocus type="button" onClick={reset} className="btn-secondary">{onWalkIn ? 'Another walk-in' : 'Close'}</button>
      </div>
    </div>
  </div>;

  return <form className="card grid gap-5" onSubmit={submit}>
    {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p>}
    <div className="grid gap-5 md:grid-cols-2">
      <Field label="Full Name" required><input className="input" id="full_name" name="full_name" autoComplete="name" required minLength={2} maxLength={150} /></Field>
      <Field label="Contact Number" required><input className="input" id="contact_number" name="contact_number" type="tel" autoComplete="tel" required minLength={7} maxLength={25} /></Field>
      <Field label="Address" required><input className="input" id="address" name="address" autoComplete="street-address" required minLength={2} maxLength={250} /></Field>
      <div className="grid gap-2">
        <Field label="Purok or Sitio">
          <select className="input" name="purok" onChange={e => setCustomArea(e.target.value === 'other')}>
            <option value="">Select purok...</option>
            {puroks.map(p => <option key={p.id}>{p.name}</option>)}
            <option value="other">Type another purok or sitio</option>
          </select>
        </Field>
        {customArea && <input className="input" name="custom_area" aria-label="Other purok or sitio" required maxLength={100} placeholder="Type your purok, sitio, or area" />}
      </div>
      <Field label="Document Type" required>
        <select id="document_type" name="document_type" required className="input" value={type} onChange={e => handleTypeChange(e.target.value)}>
          <option value="">Choose a document</option>
          {types.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </Field>
      <Field label="Purpose" required>
        <select id="purpose" name="purpose" required value={purpose} onChange={e => setPurpose(e.target.value)} className="input">
          <option value="">Select purpose</option>
          {(purposeOptions[selected?.name ?? ''] ?? ['General', 'Other']).map(option => <option key={option}>{option}</option>)}
        </select>
      </Field>
    </div>
    {purpose === 'Other' && <Field label="Other Purpose Details" required><input className="input" name="other_purpose" required minLength={2} maxLength={500} placeholder="Type your specific purpose" /></Field>}
    <section id="payment-section" className="grid gap-1 rounded-3xl border border-sky-200 bg-sky-50/40 p-5">
      <p className="text-xs font-black uppercase tracking-[0.16em] text-[var(--civic-blue)]">Payment</p>
      <h2 className="font-serif text-2xl font-bold text-slate-950">{selected ? selected.is_paid ? `Document fee: PHP ${selected.default_fee.toFixed(2)}` : 'No payment required' : 'Document fee'}</h2>
      {needsOnlineProof ? (
        <div className="mt-3 grid gap-4">
          <p className="text-sm leading-6 text-slate-600">Choose GCash or LANDBANK bank transfer, pay PHP {selected?.default_fee.toFixed(2)}, and upload a clear screenshot of your payment. The secretary will verify it before processing your request.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-2 text-sm font-bold text-slate-800">
              <span>Payment method<span className="text-red-600"> *</span></span>
              <select className="input" required value={method} onChange={e => { setMethod(e.target.value as '' | 'gcash' | 'landbank'); clearProof(); setError(''); }}>
                <option value="">Choose payment method</option>
                <option value="gcash">GCash</option>
                <option value="landbank">LANDBANK Bank Transfer</option>
              </select>
            </label>
            <div className="rounded-2xl border border-sky-200 bg-white p-4">
              <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Amount due</p>
              <p className="mt-2 font-serif text-3xl font-bold text-slate-950">PHP {selected?.default_fee.toFixed(2)}</p>
            </div>
          </div>
          {method && onlinePaymentReady && paymentSettings && <PaymentDetails key={method} method={method} settings={paymentSettings} />}
          {method && !onlinePaymentReady && <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm font-bold text-amber-900">Online payment details are not configured yet. Please pay in cash at the barangay office.</p>}
          <label className="grid gap-2 text-sm font-bold text-slate-800">
            <span>Payment screenshot<span className="text-red-600"> *</span></span>
            <input key={`${type}-${method}`} type="file" accept={paymentImageAccept} required={needsOnlineProof} onChange={e => void handleProofChange(e.currentTarget)} className="input min-h-11 py-2 text-sm font-normal" />
            <span className="text-xs font-normal text-slate-500">PNG, JPEG, or JPG only, up to 10 MB.</span>
          </label>
          {proofError && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-bold text-red-800">{proofError}</p>}
          {proofPreview && <div className="rounded-2xl border border-slate-200 bg-white p-3">
            <p className="mb-2 text-xs font-black uppercase tracking-[0.16em] text-slate-500">Screenshot preview</p>
            <img src={proofPreview} alt="Payment screenshot preview" className="max-h-64 rounded-xl object-contain" />
          </div>}
          {paymentSettings?.notes && <p className="text-sm leading-6 text-slate-600">{paymentSettings.notes}</p>}
        </div>
      ) : (
        <p className="text-sm leading-6 text-slate-600">{selected && !selected.is_paid ? 'This document is free.' : 'Pay any applicable fee in cash at the barangay office and keep your official receipt.'}</p>
      )}
    </section>
    <button id="submit-request-btn" className="btn-primary w-full disabled:cursor-not-allowed disabled:bg-slate-400" disabled={submitDisabled}>{busy ? 'Submitting...' : onWalkIn ? 'Register walk-in' : 'Submit Request'}</button>
  </form>;
}

function PaymentDetails({ method, settings }: { method: 'gcash' | 'landbank'; settings: PaymentSettings }) {
  const gcash = method === 'gcash';
  const provider = gcash ? 'GCash' : 'LANDBANK';
  const qr = gcash ? settings.gcash_qr : settings.landbank_qr;
  return <div className="rounded-2xl border border-sky-200 bg-white p-4 text-sm leading-6 text-slate-700">
    {qr && <div className="mb-4 grid items-center gap-4 border-b pb-4 sm:grid-cols-[minmax(0,16rem)_1fr]">
      <img src={qr} alt={`${provider} receiving QR code`} className="mx-auto max-h-80 w-full object-contain" />
      <div className="grid gap-2">
        <p className="font-black text-slate-950">Pay by QR</p>
        <p>Scan this code from another screen. On this phone, download the image, then choose Scan QR and select the image from your gallery if your app supports it.</p>
        <a className="btn-secondary justify-self-start" href={qr} download={`La-Fortuna-${provider}-QR.png`}>Download QR</a>
        <p className="font-bold">Check the recipient and fee before confirming. If the details don’t match, stop and contact the office.</p>
      </div>
    </div>}
    <p className="font-black text-slate-950">{provider} transfer details</p>
    <PaymentField label="Account name" value={gcash ? settings.gcash_name : settings.landbank_name} isName />
    <PaymentField label={gcash ? 'GCash number' : 'LANDBANK account number'} value={gcash ? settings.gcash_number : settings.landbank_account} />
  </div>;
}

function PaymentField({ label, value, isName }: { label: string; value: string; isName?: boolean }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle');

  useEffect(() => {
    if (status !== 'copied') return;
    const timer = window.setTimeout(() => setStatus('idle'), 2000);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function copy() {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(isName ? value.trim() : value.replace(/[\s-]/g, ''));
      setStatus('copied');
    } catch {
      setStatus('failed');
    }
  }

  return <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
    <p>{label}: <strong className="select-all break-all">{value?.trim() || 'Not configured'}</strong></p>
    {value?.trim() && <button type="button" className="btn-secondary min-h-11 text-sm" onClick={copy}>
      <span aria-live="polite">{status === 'copied' ? 'Copied!' : isName ? 'Copy name' : 'Copy number'}</span>
    </button>}
    {status === 'failed' && <p role="alert" className="w-full text-sm text-amber-800">Couldn’t copy automatically. Select the {label.toLowerCase()} and choose Copy.</p>}
  </div>;
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return <label className="grid gap-2 text-sm font-bold text-slate-800">
    <span>{label}{required && <span className="text-red-600"> *</span>}</span>
    {children}
  </label>;
}
