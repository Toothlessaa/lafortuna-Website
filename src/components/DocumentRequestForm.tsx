import { FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchDocumentFees, isSupabaseConfigured, proofOfPaymentBucket, supabase, validIdBucket } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import { PAYMENT_METHOD_ORDER, PAYMENT_METHODS } from '../data';
import type { DocumentType, DocumentTypeRecord, PaymentMethod, Purok } from '../types';
import PaymentGuide from './PaymentGuide';
import PaymentInstructions from './PaymentInstructions';

const supportedValidIdTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'];
const supportedProofTypes = ['image/jpeg', 'image/png', 'image/webp'];

const purposeOptions: Record<string, string[]> = {
  'Barangay Clearance': ['Employment', 'School Requirement', 'Government Transaction', 'Loan Application', 'Travel Requirement', 'Other'],
  'Certificate of Residency': ['Proof of Residency', 'School Requirement', 'Employment', 'Government Transaction', 'Other'],
  'Certificate of Indigency': ['Medical Assistance', 'Educational Assistance', 'Financial Assistance', 'Burial Assistance', 'Other'],
  'Business Clearance': ['New Business Permit', 'Business Permit Renewal', 'Business Requirement', 'Other'],
  'Blotter Report': ['Incident Report', 'Complaint Record', 'Police Requirement', 'Legal Reference', 'Other'],
};

type Props = {
  initialName?: string;
  initialPurok?: string;
};

function makeInitialForm(name?: string, purok?: string) {
  return {
    full_name: name ?? '',
    address: '',
    purok: purok ?? '',
    contact_number: '',
    email: '',
    document_type: '' as DocumentType,
    purpose: '',
    other_purpose: '',
    message: '',
  };
}

// type ComplianceState = {
//   status: 'checking' | 'clear' | 'blocked' | 'not_found';
//   member: PurokMember | null;
//   penalties: number;
//   missedCount: number;
//   message: string;
// };

// type ComplianceResult = {
//   status: 'clear' | 'blocked' | 'not_found';
//   penalties: number;
//   missed_count: number;
//   message: string;
// };

export default function DocumentRequestForm({ initialName, initialPurok }: Props) {
  const [form, setForm] = useState(makeInitialForm(initialName, initialPurok));
  const [purokCustom, setPurokCustom] = useState('');
  const [documentTypes, setDocumentTypes] = useState<DocumentTypeRecord[]>([]);
  const [docTypesLoading, setDocTypesLoading] = useState(true);
  const [validId, setValidId] = useState<File | null>(null);
  // const [compliance, setCompliance] = useState<ComplianceState | null>(null);
  // const complianceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [validIdName, setValidIdName] = useState('');
  const [proofOfPayment, setProofOfPayment] = useState<File | null>(null);
  const [proofName, setProofName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('landbank');
  const [feeAmount, setFeeAmount] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [trackingId, setTrackingId] = useState('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [errors, setErrors] = useState<{ contact_number?: string; email?: string }>({});
  const [purokOptions, setPurokOptions] = useState<Purok[]>([]);
  const [purokDropdownOpen, setPurokDropdownOpen] = useState(false);
  const purokDropdownRef = useRef<HTMLDivElement>(null);

  const loadDocumentTypes = useCallback(async () => {
    if (!supabase) { setDocTypesLoading(false); return; }
    const { data } = await supabase.from('document_types').select('*').order('sort_order', { ascending: true });
    const list = (data ?? []) as DocumentTypeRecord[];
    setDocumentTypes(list);
    setForm((prev) => {
      if (list.length === 0) return prev;
      if (prev.document_type && list.some((dt) => dt.name === prev.document_type)) return prev;
      return { ...prev, document_type: list[0].name };
    });
    setDocTypesLoading(false);
  }, []);

  useEffect(() => {
    void loadDocumentTypes();
    if (supabase) void supabase.from('puroks').select('*').order('id').then(({ data }) => setPurokOptions((data ?? []) as Purok[]));
  }, [loadDocumentTypes]);

  useEffect(() => {
    function closePurokDropdown(event: MouseEvent) {
      if (!purokDropdownRef.current?.contains(event.target as Node)) {
        setPurokDropdownOpen(false);
      }
    }

    document.addEventListener('mousedown', closePurokDropdown);
    return () => document.removeEventListener('mousedown', closePurokDropdown);
  }, []);

  useRealtime('document_types', loadDocumentTypes);

  const selectedDocumentType = documentTypes.find((dt) => dt.name === form.document_type);
  const requiresPayment = Boolean(selectedDocumentType?.is_paid);

  // // Compliance check — look up purok member when name + purok are filled
  // useEffect(() => {
  //   if (!supabase) return;
  //   if (!form.full_name.trim() || !form.purok.trim()) {
  //     setCompliance(null);
  //     return;
  //   }

  //   if (complianceTimer.current) clearTimeout(complianceTimer.current);
  //   complianceTimer.current = setTimeout(async () => {
  //     setNotice('');
  //     setCompliance((prev) => prev?.status === 'checking' ? prev : { status: 'checking', member: null, penalties: 0, missedCount: 0, message: '' });

  //     const { data, error: complianceError } = await supabase!
  //       .rpc('check_purok_compliance', {
  //         p_full_name: form.full_name.trim(),
  //         p_purok_name: form.purok.trim(),
  //       })
  //       .single();

  //     if (complianceError) {
  //       setCompliance(null);
  //       setNotice('Purok compliance could not be checked right now. You may still submit your request.');
  //       return;
  //     }

  //     const result = data as ComplianceResult | null;
  //     setCompliance({
  //       status: result?.status ?? 'not_found',
  //       member: null,
  //       penalties: Number(result?.penalties ?? 0),
  //       missedCount: Number(result?.missed_count ?? 0),
  //       message: result?.message ?? '',
  //     });
  //   }, 800);

  //   return () => { if (complianceTimer.current) clearTimeout(complianceTimer.current); };
  // }, [form.full_name, form.purok]);

  useEffect(() => {
    let active = true;
    void (async () => {
      const fees = await fetchDocumentFees();
      if (!active) return;
      const match = fees.find((fee) => fee.document_type === form.document_type);
      const amount = match?.is_active === false
        ? 0
        : (match?.fee_amount ?? selectedDocumentType?.default_fee ?? 0);
      setFeeAmount(amount);
    })();
    return () => {
      active = false;
    };
  }, [form.document_type, selectedDocumentType]);

  function validate(): boolean {
    const newErrors: { contact_number?: string; email?: string } = {};
    if (!/^\d+$/.test(form.contact_number)) {
      newErrors.contact_number = 'Contact number must contain only digits (0–9)';
    }
    if (form.email && !form.email.endsWith('@gmail.com')) {
      newErrors.email = 'Email must be a Gmail address (@gmail.com)';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setSuccess('');
    setTrackingId('');
    setError('');
    setNotice('');

    if (!supabase || !isSupabaseConfigured) {
      setError('Supabase is not configured yet. Add your VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY values.');
      return;
    }

    if (!validId) {
      setError('Please upload a valid ID before submitting your request.');
      return;
    }

    if (requiresPayment && feeAmount > 0 && !proofOfPayment) {
      setError('Please upload a proof of payment before submitting your request.');
      return;
    }

    if (!validate()) return;

    setLoading(true);

    try {
      const validIdType = getImageContentType(validId);
      if (!validIdType) {
        setError('Please upload a JPG, PNG, WEBP, HEIC, or HEIF image of your valid ID.');
        setLoading(false);
        return;
      }

      const safeIdName = validId.name.replace(/[^a-zA-Z0-9._-]/g, '-');
      const idPath = `${Date.now()}-${safeIdName}`;
      const { error: uploadError } = await supabase.storage.from(validIdBucket).upload(idPath, validId, { contentType: validIdType, upsert: false });
      if (uploadError) {
        throw new Error(`Valid ID upload failed: ${getRequestErrorMessage(uploadError)}`);
      }

      let proofUrl: string | null = null;
      if (requiresPayment && feeAmount > 0 && proofOfPayment) {
        const proofType = getProofContentType(proofOfPayment);
        if (!proofType) {
          throw new Error('Please upload a JPG, PNG, or WEBP image of your proof of payment.');
        }
        const safeProofName = proofOfPayment.name.replace(/[^a-zA-Z0-9._-]/g, '-');
        const proofPath = `${Date.now()}-${safeProofName}`;
        const { error: proofError } = await supabase.storage.from(proofOfPaymentBucket).upload(proofPath, proofOfPayment, { contentType: proofType, upsert: false });
        if (proofError) {
          throw new Error(`Proof of payment upload failed: ${getRequestErrorMessage(proofError)}`);
        }
        proofUrl = proofPath;
      }

      const requestId = crypto.randomUUID();
      const { error: insertError } = await supabase.from('document_requests').insert({
        id: requestId,
        full_name: form.full_name,
        address: form.address,
        contact_number: form.contact_number,
        document_type: form.document_type,
        purpose: form.purpose === 'Other' ? form.other_purpose : form.purpose,
        email: form.email || null,
        purok: form.purok || null,
        message: form.message || null,
        valid_id_url: idPath,
        status: 'Pending',
        payment_status: requiresPayment && feeAmount > 0 ? 'pending_verification' : 'not_applicable',
        payment_method: requiresPayment && feeAmount > 0 ? paymentMethod : null,
        proof_of_payment_url: proofUrl,
        fee_amount: requiresPayment && feeAmount > 0 ? feeAmount : null,
      });

      if (insertError) throw new Error(`Document request insert failed: ${getRequestErrorMessage(insertError)}`);

      setForm(makeInitialForm());
      setValidId(null);
      setValidIdName('');
      setProofOfPayment(null);
      setProofName('');
      formElement.reset();
      setTrackingId(requestId);
      localStorage.setItem('laf-last-request-id', requestId);
      localStorage.setItem('laf-last-contact-number', form.contact_number);
      setSuccess(requiresPayment && feeAmount > 0
        ? 'Your request was submitted. We will verify your payment within 24 hours.'
        : 'Your request was submitted successfully. Please wait for barangay staff to process it.');
      setShowSuccessModal(true);
    } catch (requestError) {
      const message = getRequestErrorMessage(requestError);
      setError(getFriendlyRequestError(message));
    } finally {
      setLoading(false);
    }
  }

  const methodKeys = PAYMENT_METHOD_ORDER;

  return (
    <form onSubmit={handleSubmit} className="card grid gap-5" noValidate={false}>
      {success && !showSuccessModal ? <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{success}</div> : null}
      {notice ? <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm font-bold text-amber-800">{notice}</div> : null}
      {error ? <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-800">{error}</div> : null}

      {/* {/ Purok Compliance Banner /} */}
      {/* {compliance && compliance.status !== 'checking' ? ( */}
      {/*   compliance.status === 'clear' ? ( */}
      {/*     <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4"> */}
      {/*       <div className="flex items-start gap-3"> */}
      {/*         <span className="mt-0.5 grid h-6 w-6 place-items-center rounded-full bg-emerald-200 text-emerald-800"> */}
      {/*           <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="m5 13 4 4L19 7" /></svg> */}
      {/*         </span> */}
      {/*         <div> */}
      {/*           <p className="text-sm font-black text-emerald-900">Purok Compliance Verified</p> */}
      {/*           <p className="mt-1 text-sm text-emerald-800">You are in good standing. You may proceed with your document request.</p> */}
      {/*         </div> */}
      {/*       </div> */}
      {/*     </div> */}
      {/*   ) : compliance.status === 'blocked' ? ( */}
      {/*     <div className="rounded-2xl border border-red-200 bg-red-50 p-4"> */}
      {/*       <div className="flex items-start gap-3"> */}
      {/*         <span className="mt-0.5 grid h-6 w-6 place-items-center rounded-full bg-red-200 text-red-800"> */}
      {/*           <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M6 6 18 18M18 6 6 18" /></svg> */}
      {/*         </span> */}
      {/*         <div className="min-w-0"> */}
      {/*           <p className="text-sm font-black text-red-900">Purok Clearance Required</p> */}
      {/*           <p className="mt-1 text-sm text-red-800">You have <span className="font-bold">{compliance.missedCount} missed activit{compliance.missedCount > 1 ? 'ies' : 'y'}</span> with unpaid penalties totaling <span className="font-bold">₱{compliance.penalties}</span>.</p> */}
      {/*           <pre className="mt-2 whitespace-pre-wrap text-sm text-red-700 font-bold">{compliance.message}</pre> */}
      {/*           <Link to="/check-compliance" className="mt-3 inline-flex items-center gap-1 rounded-lg bg-red-700 px-4 py-2 text-sm font-bold text-white hover:bg-red-800"> */}
      {/*             Pay Penalties at Check Compliance */}
      {/*             <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M13 7l5 5m0 0-5 5m5-5H6" /></svg> */}
      {/*           </Link> */}
      {/*         </div> */}
      {/*       </div> */}
      {/*     </div> */}
      {/*   ) : compliance.status === 'not_found' ? ( */}
      {/*     <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4"> */}
      {/*       <div className="flex items-start gap-3"> */}
      {/*         <span className="mt-0.5 grid h-6 w-6 place-items-center rounded-full bg-amber-200 text-amber-800"> */}
      {/*           <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M12 9v2m0 4h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" /></svg> */}
      {/*         </span> */}
      {/*         <div> */}
      {/*           <p className="text-sm font-black text-amber-900">Not Registered in Purok Records</p> */}
      {/*           <p className="mt-1 text-sm text-amber-800">You are not yet registered in our purok records. Please contact your purok leader to register. You may still submit your request.</p> */}
      {/*         </div> */}
      {/*       </div> */}
      {/*     </div> */}
      {/*   ) : null */}
      {/* ) : compliance?.status === 'checking' ? ( */}
      {/*   <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm font-bold text-sky-800">Checking purok compliance...</div> */}
      {/* ) : null} */}

      {showSuccessModal ? (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-slate-950/60 px-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="request-success-title">
          <div className="w-full max-w-lg rounded-3xl border border-emerald-200 bg-white p-6 shadow-2xl sm:p-8">
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-100 text-emerald-700">
              <svg aria-hidden="true" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m5 13 4 4L19 7" />
              </svg>
            </div>
            <h2 id="request-success-title" className="mt-5 text-center font-serif text-2xl font-bold text-slate-950">Request Submitted</h2>
            <p className="mt-3 text-center text-sm font-bold leading-6 text-emerald-800">{success}</p>

            <div className="mt-5 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-center">
              <p className="text-xs font-black uppercase tracking-[0.2em] text-sky-800">Tracking ID</p>
              <p className="mt-3 break-all rounded-xl bg-white px-3 py-4 font-mono text-sm font-black text-slate-950 ring-1 ring-sky-100">{trackingId}</p>
              <p className="mt-3 text-sm leading-6 text-slate-700">Save or screenshot this Tracking ID. If you forget, go to the Track page using this same phone or browser. Your Tracking ID will be filled in automatically, then tap Check Status.</p>
            </div>

            {requiresPayment && feeAmount > 0 ? (
              <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                <p className="font-black">Payment verification</p>
                <p className="mt-1 leading-6">Barangay staff will check your proof of payment and update the status. You will see updates on the Track page.</p>
              </div>
            ) : null}

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <Link className="btn-primary" to="/track-request" onClick={() => setShowSuccessModal(false)}>Track your request status</Link>
              <button type="button" onClick={() => setShowSuccessModal(false)} className="btn-secondary">Close</button>
            </div>
          </div>
        </div>
      ) : null}

      <div className="grid gap-5 md:grid-cols-2">
        <Field label="Full Name" required><input id="full_name" name="full_name" autoComplete="name" required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="input" /></Field>
        <Field label="Contact Number" required>
          <input
            id="contact_number"
            name="contact_number"
            autoComplete="tel"
            required
            type="tel"
            value={form.contact_number}
            onChange={(e) => { setForm({ ...form, contact_number: e.target.value }); if (errors.contact_number) setErrors({ ...errors, contact_number: undefined }); }}
            className={`input ${errors.contact_number ? 'border-red-500 ring-2 ring-red-500/20' : ''}`}
          />
          {errors.contact_number ? <p className="mt-1 text-xs font-bold text-red-600">{errors.contact_number}</p> : null}
        </Field>
        <Field label="Address" required><input id="address" name="address" autoComplete="street-address" required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="input" /></Field>
        <Field label="Purok or Sitio">
          <div ref={purokDropdownRef} className="relative">
            <button
              type="button"
              onClick={() => setPurokDropdownOpen((open) => !open)}
              className="input flex w-full items-center justify-between text-left"
              aria-haspopup="listbox"
              aria-expanded={purokDropdownOpen}
            >
              <span className={form.purok ? 'text-slate-950' : 'text-slate-500'}>{form.purok || 'Select purok...'}</span>
              <svg aria-hidden="true" className={`h-4 w-4 text-slate-500 transition-transform ${purokDropdownOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="m6 9 6 6 6-6" />
              </svg>
            </button>
            {purokDropdownOpen ? (
              <div className="absolute left-0 right-0 z-30 mt-2 max-h-60 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1 shadow-xl" role="listbox">
                {purokOptions.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setForm({ ...form, purok: p.name });
                      setPurokCustom('');
                      setPurokDropdownOpen(false);
                    }}
                    className={`block w-full rounded-xl px-3 py-3 text-left text-sm font-bold transition-colors hover:bg-sky-50 ${form.purok === p.name ? 'bg-sky-100 text-sky-900' : 'text-slate-800'}`}
                    role="option"
                    aria-selected={form.purok === p.name}
                  >
                    {p.name}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setPurokCustom('');
                    setForm({ ...form, purok: '' });
                    setPurokDropdownOpen(false);
                  }}
                  className="block w-full rounded-xl px-3 py-3 text-left text-sm font-black text-sky-800 transition-colors hover:bg-sky-50"
                  role="option"
                  aria-selected={!purokOptions.some((o) => o.name === form.purok)}
                >
                  Type another purok or sitio
                </button>
              </div>
            ) : null}
          </div>
          {!purokOptions.some((o) => o.name === form.purok) ? (
            <div className="mt-2">
              <input
                value={form.purok}
                onChange={(e) => setForm({ ...form, purok: e.target.value })}
                placeholder="Type your purok, sitio, or area"
                className="input py-2 text-sm"
              />
            </div>
          ) : null}
        </Field>
        <Field label="Email Address">
          <input
            id="email"
            name="email"
            autoComplete="email"
            type="email"
            value={form.email}
            onChange={(e) => { setForm({ ...form, email: e.target.value }); if (errors.email) setErrors({ ...errors, email: undefined }); }}
            className={`input ${errors.email ? 'border-red-500 ring-2 ring-red-500/20' : ''}`}
          />
          {errors.email ? <p className="mt-1 text-xs font-bold text-red-600">{errors.email}</p> : null}
        </Field>
        <Field label="Document Type" required>
          <select id="document_type" name="document_type" required value={form.document_type} onChange={(e) => setForm({ ...form, document_type: e.target.value as DocumentType, purpose: '', other_purpose: '' })} className="input">
            {docTypesLoading ? <option>Loading...</option> : documentTypes.map((dt) => <option key={dt.id} value={dt.name}>{dt.name}</option>)}
          </select>
        </Field>
      </div>

      <Field label="Purpose" required>
        <select id="purpose" name="purpose" required value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} className="input">
          <option value="">Select purpose</option>
          {(purposeOptions[form.document_type] ?? ['General', 'Other']).map((purpose) => <option key={purpose} value={purpose}>{purpose}</option>)}
        </select>
      </Field>
      {form.purpose === 'Other' ? (
        <Field label="Other Purpose Details" required>
          <input id="other_purpose" name="other_purpose" required value={form.other_purpose} onChange={(e) => setForm({ ...form, other_purpose: e.target.value })} placeholder="Type your specific purpose" className="input" />
        </Field>
      ) : null}
      <Field label="Message or Notes"><textarea id="message" name="message" rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="input" /></Field>
      <Field label="Valid ID Upload" required>
        <div className="rounded-2xl border border-dashed border-sky-300 bg-sky-50/60 p-4">
          <label className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl bg-white px-4 py-5 text-center ring-1 ring-sky-100 transition-colors duration-200 hover:bg-sky-50">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-sky-100 text-sky-800">
              <svg aria-hidden="true" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
              </svg>
            </span>
            <span className="text-base font-black text-sky-800">Choose a file from your device</span>
            <span className="text-sm font-normal text-slate-600">Upload a clear photo of your valid ID.</span>
              <input
                id="valid_id"
                name="valid_id"
                required
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  setValidId(file);
                  setValidIdName(file?.name ?? '');
                }}
                className="sr-only"
              />
          </label>
          <p className="mt-3 rounded-lg bg-white px-3 py-2 text-sm font-bold text-slate-700 ring-1 ring-slate-200">
            {validIdName ? `Selected: ${validIdName}` : 'No file selected yet'}
          </p>
        </div>
      </Field>

      {requiresPayment ? (
        <section id="payment-section" className="grid gap-4 rounded-3xl border border-sky-200 bg-sky-50/40 p-5">
          <header className="grid gap-1">
            <p className="text-xs font-black uppercase tracking-[0.16em] text-[var(--civic-blue)]">Payment</p>
            <h2 className="font-serif text-2xl font-bold text-slate-950">Pay the document fee</h2>
            <p className="text-sm text-slate-700">Choose how you want to pay the fee, then upload a screenshot or photo of your payment as proof.</p>
          </header>

          {feeAmount > 0 ? (
            <div className="rounded-2xl border border-sky-200 bg-white p-4 ring-1 ring-sky-100">
              <p className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Amount due</p>
              <p className="mt-1 font-serif text-3xl font-bold text-slate-950">PHP {feeAmount.toFixed(2)}</p>
            </div>
          ) : (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-bold text-emerald-800">
              This document is currently free of charge. You can submit without a payment.
            </div>
          )}

          {feeAmount > 0 ? <PaymentGuide /> : null}

          {feeAmount > 0 ? (
            <fieldset className="grid gap-3">
              <legend className="text-sm font-black text-slate-800">Payment method</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {methodKeys.map((key) => {
                  const config = PAYMENT_METHODS[key];
                  const isSelected = paymentMethod === key;
                  return (
                    <label
                      key={key}
                      className={`flex min-h-[88px] cursor-pointer items-start gap-3 rounded-2xl border p-4 transition-colors duration-200 ${
                        isSelected
                          ? 'border-[var(--civic-blue)] bg-sky-50 ring-2 ring-[var(--civic-blue)]'
                          : 'border-[var(--border-line)] bg-white hover:border-[var(--civic-blue)]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="payment_method"
                        value={key}
                        checked={isSelected}
                        onChange={() => setPaymentMethod(key)}
                        className="mt-1 h-4 w-4 accent-[var(--civic-blue)]"
                      />
                      <span className="grid gap-1">
                        <span className="text-sm font-black text-slate-950">{config.label}</span>
                        <span className="text-xs text-slate-600">
                          {key === 'landbank' && 'Bank transfer or online deposit'}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ) : null}

          {feeAmount > 0 ? <PaymentInstructions method={paymentMethod} amount={feeAmount} /> : null}

          {feeAmount > 0 ? (
            <Field label="Proof of Payment Upload" required>
              <div className="rounded-2xl border border-dashed border-sky-300 bg-white p-4">
                <label className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl bg-sky-50/60 px-4 py-5 text-center ring-1 ring-sky-100 transition-colors duration-200 hover:bg-sky-50">
                  <span className="grid h-11 w-11 place-items-center rounded-full bg-sky-100 text-sky-800">
                    <svg aria-hidden="true" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" />
                    </svg>
                  </span>
                  <span className="text-base font-black text-sky-800">Upload your payment receipt</span>
                  <span className="text-sm font-normal text-slate-600">Screenshot from GCash or photo of your Palawan Express slip.</span>
                  <input
                    id="proof_of_payment"
                    name="proof_of_payment"
                    required
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => {
                      const file = e.target.files?.[0] ?? null;
                      setProofOfPayment(file);
                      setProofName(file?.name ?? '');
                    }}
                    className="sr-only"
                  />
                </label>
                {proofName ? (
                  <div className="mt-3 flex items-center gap-3 rounded-lg bg-white px-3 py-2 text-sm font-bold text-slate-700 ring-1 ring-slate-200">
                    <span className="truncate">Selected: {proofName}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setProofOfPayment(null);
                        setProofName('');
                      }}
                      className="ml-auto inline-flex min-h-11 items-center rounded-lg px-3 py-2 text-xs font-black text-red-700 hover:bg-red-50"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <p className="mt-3 rounded-lg bg-white px-3 py-2 text-sm font-bold text-slate-700 ring-1 ring-slate-200">No file selected yet</p>
                )}
              </div>
            </Field>
          ) : null}
        </section>
      ) : null}

      <button id="submit-request-btn" disabled={loading} type="submit" className="btn-primary w-full disabled:cursor-not-allowed disabled:bg-slate-400">
        {loading ? 'Submitting...' : 'Submit Request'}
      </button>
    </form>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="grid gap-2 text-sm font-bold text-slate-800">
      <span>{label}{required ? <span className="text-red-600"> *</span> : null}</span>
      {children}
    </label>
  );
}

function getFriendlyRequestError(message: string) {
  const lowerMessage = message.toLowerCase();

  if (lowerMessage.includes('valid id upload failed') && (lowerMessage.includes('401') || lowerMessage.includes('unauthorized') || lowerMessage.includes('not authorized'))) {
    return 'Valid ID upload is not allowed yet. Run supabase-storage-setup.sql in Supabase SQL Editor, then try again.';
  }

  if (lowerMessage.includes('document request insert failed') && (lowerMessage.includes('401') || lowerMessage.includes('unauthorized') || lowerMessage.includes('not authorized'))) {
    return 'Public document request submission is not allowed yet. Run supabase-rls-policies.sql in Supabase SQL Editor, then try again.';
  }

  if (lowerMessage.includes('valid id upload failed') && lowerMessage.includes('row-level security')) {
    return 'Valid ID upload is blocked by Supabase Storage policies. Run supabase-storage-setup.sql in Supabase SQL Editor.';
  }

  if (lowerMessage.includes('document request insert failed') && lowerMessage.includes('row-level security')) {
    return 'Request could not be submitted because Supabase Row Level Security is blocking public document requests. Run supabase-rls-policies.sql in Supabase SQL Editor.';
  }

  if (lowerMessage.includes('proof of payment upload failed') && lowerMessage.includes('row-level security')) {
    return 'Proof of payment upload is blocked. Run supabase-storage-setup.sql in Supabase SQL Editor to add the proof-of-payments bucket.';
  }

  if (message.toLowerCase().includes('mime type') || message.toLowerCase().includes('not allowed')) {
    return 'Please upload a JPG, PNG, or WEBP image for your proof of payment.';
  }

  if (message.toLowerCase().includes('row-level security')) {
    return 'Request could not be submitted because Supabase Row Level Security is blocking public document requests. Run supabase-rls-policies.sql in Supabase SQL Editor.';
  }

  if (message.toLowerCase().includes('relation') && message.toLowerCase().includes('document_requests')) {
    return 'The document_requests table does not exist yet. Run supabase-schema.sql in Supabase SQL Editor.';
  }

  return message;
}

function getRequestErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;

  if (error && typeof error === 'object') {
    const details = error as Record<string, unknown>;
    const parts = [details.message, details.error, details.statusCode, details.status, details.code]
      .filter((part) => part !== undefined && part !== null && part !== '')
      .map(String);

    if (parts.length) return parts.join(' ');
  }

  return 'Something went wrong while submitting your request.';
}

function getImageContentType(file: File) {
  if (file.type === 'image/jpg') return 'image/jpeg';
  if (supportedValidIdTypes.includes(file.type)) return file.type;

  const extension = file.name.split('.').pop()?.toLowerCase();

  if (extension === 'jpg' || extension === 'jpeg') return 'image/jpeg';
  if (extension === 'png') return 'image/png';
  if (extension === 'webp') return 'image/webp';
  if (extension === 'heic') return 'image/heic';
  if (extension === 'heif') return 'image/heif';

  return '';
}

function getProofContentType(file: File) {
  if (file.type === 'image/jpg') return 'image/jpeg';
  if (supportedProofTypes.includes(file.type)) return file.type;

  const extension = file.name.split('.').pop()?.toLowerCase();

  if (extension === 'jpg' || extension === 'jpeg') return 'image/jpeg';
  if (extension === 'png') return 'image/png';
  if (extension === 'webp') return 'image/webp';

  return '';
}
