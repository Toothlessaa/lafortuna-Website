import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import AdminPageShell from '../components/AdminPageShell';
import CertificateStepWizard from '../components/CertificateStepWizard';
import CertificateFormFields from '../components/CertificateFormFields';
import CertificatePreview from '../components/CertificatePreview';
import SignatorySelector from '../components/SignatorySelector';
import TemplateCard from '../components/TemplateCard';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';
import { generateDocx, docxToBlob, uploadGeneratedFile, getGeneratedFileUrl } from '../lib/certificateGenerator';
import { renderCertificateHtml } from '../lib/certificateHtmlTemplates';
import { getFormattedDate, formatDateToISODate } from '../lib/dateFormatter';
import { generatePdfBlob } from '../lib/pdfGenerator';
import { printHtml } from '../lib/pdfGenerator';
import type { CertificateField, CertificateTemplate, CertificateType, CertificateSignatory, CertificateFormData } from '../types';
import { getDefaultFields } from '../lib/certificateFields';

type Step = 0 | 1 | 2 | 3 | 4;
type PreviewMode = 'manual' | 'actual' | 'fit-page' | 'fit-width';

const A4_WIDTH_PX = 794;
const A4_HEIGHT_PX = 1123;
const PREVIEW_PADDING_PX = 40;

export default function CertificateCreate() {
  const [searchParams] = useSearchParams();
  const requestId = searchParams.get('request');
  return <CertificateWizard key={requestId} requestId={requestId} />;
}

function CertificateWizard({ requestId }: { requestId: string | null }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [requests, setRequests] = useState<{ id: string; full_name: string; purpose: string }[]>([]);
  const [search, setSearch] = useState('');
  const [requestPage, setRequestPage] = useState(0);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [requestDefaults, setRequestDefaults] = useState<CertificateFormData>({});

  const [step, setStep] = useState<Step>(0);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [certTypes, setCertTypes] = useState<CertificateType[]>([]);
  const [templates, setTemplates] = useState<(CertificateTemplate & { certificate_types?: CertificateType | null })[]>([]);
  const [selectedType, setSelectedType] = useState<CertificateType | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<(CertificateTemplate & { certificate_types?: CertificateType | null }) | null>(null);
  const [fields, setFields] = useState<CertificateField[]>([]);
  const [formData, setFormData] = useState<CertificateFormData>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [signatory, setSignatory] = useState<CertificateSignatory | null>(null);
  const [signatoryError, setSignatoryError] = useState('');

  const [previewHtml, setPreviewHtml] = useState('');
  const [generatedCertNumber, setGeneratedCertNumber] = useState('');
  const [generatedPdfUrl, setGeneratedPdfUrl] = useState('');
  const [generatedDocxUrl, setGeneratedDocxUrl] = useState('');
  const [generatedId, setGeneratedId] = useState('');

  const [confirmGenerate, setConfirmGenerate] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [previewMode, setPreviewMode] = useState<PreviewMode>('fit-page');
  const previewContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const client = supabase;
    if (requestId || !selectedType || !client) return;
    let active = true;
    setLoadingRequests(true);
    const timer = window.setTimeout(async () => {
      const query = client.from('document_requests')
        .select('id,full_name,purpose,generated_certificates!left(id)')
        .eq('type_id', selectedType.id).eq('status', 'Processing').is('generated_certificates', null)
        .order('created_at').order('id');
      if (search.trim()) query.ilike('full_name', `%${search.trim().replace(/[\\%_]/g, '\\$&')}%`);
      const result = await query.range(requestPage * 20, requestPage * 20 + 20);
      if (!active) return;
      setError(result.error?.message ?? '');
      setRequests(result.data ?? []);
      setLoadingRequests(false);
    }, 200);
    return () => { active = false; window.clearTimeout(timer); };
  }, [selectedType, requestId, search, requestPage]);

  const fitPreviewPage = useCallback(() => {
    const container = previewContainerRef.current;
    if (!container) return;
    const availableWidth = Math.max(container.clientWidth - PREVIEW_PADDING_PX, 1);
    const availableHeight = Math.max(container.clientHeight - PREVIEW_PADDING_PX, 1);
    const widthRatio = availableWidth / A4_WIDTH_PX;
    const heightRatio = availableHeight / A4_HEIGHT_PX;
    const nextZoom = Math.min(widthRatio, heightRatio, 1);
    setZoom((current) =>
      Math.abs(current - nextZoom) < 0.01 ? current : Math.max(Number(nextZoom.toFixed(2)), 0.3)
    );
    container.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, []);

  const fitPreviewWidth = useCallback(() => {
    const container = previewContainerRef.current;
    if (!container) return;
    const availableWidth = Math.max(container.clientWidth - PREVIEW_PADDING_PX, 1);
    const nextZoom = Math.min(availableWidth / A4_WIDTH_PX, 1.25);
    setZoom((current) =>
      Math.abs(current - nextZoom) < 0.01 ? current : Math.max(Number(nextZoom.toFixed(2)), 0.3)
    );
    container.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    if (step !== 3 || !previewHtml) return;
    const frame = requestAnimationFrame(() => {
      if (previewMode === 'fit-page') {
        fitPreviewPage();
      } else if (previewMode === 'fit-width') {
        fitPreviewWidth();
      }
      previewContainerRef.current?.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    });
    return () => cancelAnimationFrame(frame);
  }, [step, previewHtml, previewMode, fitPreviewPage, fitPreviewWidth]);

  useEffect(() => {
    const container = previewContainerRef.current;
    if (!container || step !== 3) return;
    if (previewMode !== 'fit-page' && previewMode !== 'fit-width') return;

    const observer = new ResizeObserver(() => {
      requestAnimationFrame(() => {
        if (previewMode === 'fit-page') {
          fitPreviewPage();
        } else if (previewMode === 'fit-width') {
          fitPreviewWidth();
        }
      });
    });

    observer.observe(container);
    return () => observer.disconnect();
  }, [step, previewMode, fitPreviewPage, fitPreviewWidth]);

  useEffect(() => {
    if (!previewHtml) return;
    const frame = requestAnimationFrame(() => {
      previewContainerRef.current?.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    });
    return () => cancelAnimationFrame(frame);
  }, [previewHtml, selectedType?.code]);

  async function loadData() {
    if (!supabase) { setLoading(false); return; }
    setLoading(true);

    const { data: types, error: typesErr } = await supabase
      .from('certificate_types')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true });

    if (typesErr) { setError(typesErr.message); setLoading(false); return; }

    const { data: tmpls, error: tmplsErr } = await supabase
      .from('certificate_templates')
      .select('*, certificate_types(id, name, description)')
      .eq('is_active', true)
      .order('name', { ascending: true });

    if (tmplsErr) { setError(tmplsErr.message); setLoading(false); return; }

    const available = (types as CertificateType[]).filter(t => !requestId || t.id === searchParams.get('kind'));
    setCertTypes(available);
    setTemplates((tmpls as (CertificateTemplate & { certificate_types?: CertificateType | null })[]) || []);

    if (!available.length) setError('Open a processing request with a supported certificate type from Document Requests.');
    else if (requestId) {
      const { data: applicant } = await supabase.from('document_requests').select('full_name,address,purpose,fee_amount')
        .eq('id', requestId).eq('type_id', available[0].id).eq('status', 'Processing').maybeSingle();
      if (!applicant) {
        setCertTypes([]);
        setError('This request is no longer in processing. Return to Document Requests.');
      } else {
        setRequestDefaults({requestor_name: applicant.full_name, requestor_address: applicant.address,
          purpose: applicant.purpose, document_fee: String(applicant.fee_amount)});
      }
    }

    setLoading(false);
  }

  function handleSelectType(type: CertificateType) {
    setSearch('');
    setRequestPage(0);
    setSelectedType(type);
    setFormData({});
    setFieldErrors({});
    setSignatory(null);
    setSignatoryError('');

    const matchingTemplates = templates.filter(
      (t) => t.certificate_type_id === type.id && t.is_active
    );

    if (matchingTemplates.length === 1) {
      handleSelectTemplate(matchingTemplates[0]);
    } else {
      setSelectedTemplate(null);
      const defaultFields = getDefaultFields(type.code);
      setFields(defaultFields);
      const defaults: CertificateFormData = {};
      defaultFields.forEach((f) => {
        defaults[f.name] = '';
      });
      setFormData({...defaults, ...requestDefaults});
    }
  }

  function handleSelectTemplate(template: (CertificateTemplate & { certificate_types?: CertificateType | null })) {
    setSelectedTemplate(template);

    const config = ((template.fields_config as CertificateField[]) || []);
    const hasConfig = config.length > 0;
    setFields(hasConfig ? config : getDefaultFields(template.template_code));

    const fieldsToUse = hasConfig ? config : getDefaultFields(template.template_code);
    const defaults: CertificateFormData = {};
    fieldsToUse.forEach((f) => {
      defaults[f.name] = '';
    });
    defaults['ctc_issue_place'] = 'La Fortuna, Impasugong, Bukidnon';
    defaults['citizenship'] = 'Filipino';
    setFormData({...defaults, ...requestDefaults});
    setFieldErrors({});
  }

  function handleFormChange(data: CertificateFormData) {
    setFormData(data);
  }

  function handleSignatoryChange(s: CertificateSignatory) {
    setSignatory(s);
    setSignatoryError('');
  }

  function validateFields(): boolean {
    const errors: Record<string, string> = {};
    fields.forEach((f) => {
      if (f.required && f.showWhen) {
        if (formData[f.showWhen.field] === f.showWhen.value) {
          if (!formData[f.name] || !String(formData[f.name]).trim()) {
            errors[f.name] = `${f.label} is required.`;
          }
        }
      } else if (f.required) {
        if (!formData[f.name] || !String(formData[f.name]).trim()) {
          errors[f.name] = `${f.label} is required.`;
        }
      }
      if (f.type === 'number' && formData[f.name] && String(formData[f.name]).trim()) {
        const num = parseFloat(String(formData[f.name]));
        if (Number.isNaN(num)) {
          errors[f.name] = `${f.label} must be a valid number.`;
        } else if (num < 0) {
          errors[f.name] = `${f.label} must not be negative.`;
        }
      }
    });
    if (formData.valid_until && formData.issue_date) {
      const validUntil = new Date(String(formData.valid_until) + 'T23:59:59');
      const issueDate = new Date(String(formData.issue_date) + 'T00:00:00');
      if (!Number.isNaN(validUntil.getTime()) && !Number.isNaN(issueDate.getTime()) && validUntil < issueDate) {
        errors.valid_until = 'Valid Until must not be earlier than Issue Date.';
      }
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  function handleNext() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (step === 0) {
      if (!selectedType) { setError('Please select a certificate type.'); return; }
      setStep(1);
    } else if (step === 1) {
      if (!validateFields()) return;
      setStep(2);
    } else if (step === 2) {
      if (!signatory) { setSignatoryError('Please select an authorized signatory.'); return; }
      setPreviewMode('fit-page');
      setStep(3);
      updatePreview();
    }
  }

  function handleBack() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (step > 0) setStep((s) => (s - 1) as Step);
  }

  function updatePreview() {
    if (!selectedType) return;
    const issueDate = formData.issue_date ? new Date(String(formData.issue_date) + 'T00:00:00') : new Date();
    const safeIssueDate = Number.isNaN(issueDate.getTime()) ? new Date() : issueDate;
    const dateFields = getFormattedDate(safeIssueDate);
    const combined = {
      ...formData,
      ...dateFields,
      issue_date: formatDateToISODate(safeIssueDate),
      signatory_name: signatory?.full_name || '',
      signatory_position: signatory?.position || '',
    };
    const html = renderCertificateHtml(selectedType.code, combined, true);
    setPreviewHtml(html);
    requestAnimationFrame(() => {
      previewContainerRef.current?.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    });
  }

  function handleZoomOut() {
    setPreviewMode('manual');
    setZoom((z) => Math.max(Number((z - 0.1).toFixed(2)), 0.3));
  }

  function handleZoomIn() {
    setPreviewMode('manual');
    setZoom((z) => Math.min(Number((z + 0.1).toFixed(2)), 1.5));
  }

  function handleActualSize() {
    setPreviewMode('actual');
    setZoom(1);
    requestAnimationFrame(() => {
      previewContainerRef.current?.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    });
  }

  async function handleGenerate() {
    setConfirmGenerate(false);
    if (!selectedType || !signatory || !supabase) return;

    if (!validateFields()) {
      setError('Please fix validation errors before generating.');
      return;
    }

    setGenerating(true);
    setError('');

    try {
      const { data: reservation, error: reserveError } = await supabase.rpc('reserve_certificate', {
        p_request: requestId, p_type: selectedType.id,
      });
      if (reserveError) throw new Error(reserveError.message);
      const certNumber: string = reservation.number;
      const issueDate = formData.issue_date ? new Date(String(formData.issue_date) + 'T00:00:00') : new Date();
      const safeIssueDate = Number.isNaN(issueDate.getTime()) ? new Date() : issueDate;
      const dateFields = getFormattedDate(safeIssueDate);
      const combined: CertificateFormData = {
        ...formData,
        ...dateFields,
        issue_date: formatDateToISODate(safeIssueDate),
        signatory_name: signatory.full_name,
        signatory_position: signatory.position,
        certificate_number: certNumber,
        document_fee: String(reservation.fee),
        or_number: reservation.receipt || '',
      };

      const year = new Date().getFullYear();
      const typeFolder = selectedType.code.toLowerCase();
      const basePath = `${year}/${typeFolder}/${certNumber}-${crypto.randomUUID()}`;

      let docxPath: string | null = null;

      if (selectedTemplate && selectedTemplate.storage_path) {
        try {
          const docxBuffer = await generateDocx(selectedTemplate.storage_path, combined);
          const docxBlob = docxToBlob(docxBuffer);
          docxPath = await uploadGeneratedFile('certificates-generated', `${basePath}.docx`, docxBlob);
        } catch {
          console.warn('DOCX generation skipped — template unavailable or failed.');
        }
      }

      const html = renderCertificateHtml(selectedType.code, combined, false, certNumber);
      const container = document.createElement('div');
      container.innerHTML = html;
      document.body.appendChild(container);
      const certElement = container.querySelector('.certificate-page') as HTMLElement;
      const pdfBlob = certElement
        ? await generatePdfBlob(certElement)
        : new Blob([], { type: 'application/pdf' });
      document.body.removeChild(container);

      const pdfPath = await uploadGeneratedFile('certificates-generated', `${basePath}.pdf`, pdfBlob);

      const verificationToken = crypto.randomUUID();

      const { data: certRecord, error: insertErr } = await supabase
        .from('generated_certificates')
        .insert({
          request_id: requestId,
          certificate_number: certNumber,
          certificate_type_id: selectedType.id,
          template_id: selectedTemplate?.id || null,
          template_version: selectedTemplate?.version || 1,
          requestor_name:
            (combined.requestor_name as string) ||
            [combined.first_name, combined.middle_name, combined.family_name]
              .filter(Boolean)
              .join(' ')
              .trim() ||
            sanitizeFileName(String(formData.requestor_name || formData.family_name || 'certificate')),
          requestor_data: combined,
          purpose: (combined.purpose as string) || null,
          issue_date: formatDateToISODate(safeIssueDate),
          valid_until: combined.valid_until ? String(combined.valid_until) : null,
          signatory_id: signatory.id,
          signatory_name: signatory.full_name,
          signatory_position: signatory.position,
          prepared_by_user_id: (await supabase.auth.getSession()).data.session?.user.id || null,
          docx_storage_path: docxPath,
          pdf_storage_path: pdfPath,
          verification_token: verificationToken,
          status: 'issued',
          document_fee: combined.document_fee ? parseFloat(String(combined.document_fee)) : null,
          or_number: String(combined.or_number || '') || null,
        })
        .select('id')
        .single();

      if (insertErr) throw new Error(`Failed to save certificate: ${insertErr.message}`);

      setFormData(combined);
      setGeneratedCertNumber(certNumber);
      const pdfUrl = await getGeneratedFileUrl('certificates-generated', pdfPath);
      const docxUrl = docxPath ? await getGeneratedFileUrl('certificates-generated', docxPath) : '';
      setGeneratedPdfUrl(pdfUrl);
      setGeneratedDocxUrl(docxUrl);
      setGeneratedId(certRecord?.id || '');
      setStep(4);
      setNotice(`Certificate ${certNumber} generated successfully.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Generation failed.');
    } finally {
      setGenerating(false);
    }
  }

  function sanitizeFileName(name: string): string {
    if (!name) return 'certificate';
    return name.toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, '-').substring(0, 50);
  }

  const previewContent = selectedType && previewHtml ? previewHtml : '';

  if (loading) {
    return (
      <AdminPageShell title="Create Certificate">
        <LoadingSpinner variant="page" label="Loading certificates" />
      </AdminPageShell>
    );
  }

  return (
    <AdminPageShell title="Create Certificate">
      <CertificateStepWizard currentStep={step} />

      {error && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-800">
          {error}
        </div>
      )}

      {notice && step === 4 && (
        <div className="mb-6 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm font-bold text-emerald-800">
          {notice}
        </div>
      )}

      {/* Step 0: Select Certificate Type */}
      {step === 0 && (
        <div className="card">
          <h2 className="font-serif text-2xl font-bold text-slate-950 mb-2">Select Certificate Type</h2>
          <p className="mb-6 text-sm text-slate-600">Choose the type of certificate you want to generate.</p>
          {certTypes.length === 0 ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-6 text-center">
              <p className="text-sm font-bold text-slate-500">No certificate types available. Please configure them first.</p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {certTypes.map((ct) => {
                const typeTemplates = templates.filter((t) => t.certificate_type_id === ct.id);
                return (
                  <TemplateCard
                    key={ct.id}
                    template={{
                      ...typeTemplates[0] || {
                        id: ct.id,
                        name: ct.name,
                        certificate_type_id: ct.id,
                        storage_path: '',
                        version: 1,
                        template_code: ct.code,
                        fields_config: [],
                        placeholders: [],
                        is_active: ct.is_active,
                        created_by: null,
                        updated_by: null,
                        created_at: ct.created_at,
                        updated_at: ct.updated_at,
                      },
                      certificate_types: { name: ct.name, description: ct.description },
                    }}
                    isSelected={selectedType?.id === ct.id}
                    onClick={() => handleSelectType(ct)}
                  />
                );
              })}
            </div>
          )}
          {!requestId && selectedType && <div className="mt-6 grid gap-3">
            <label className="grid gap-2 text-sm font-bold text-slate-800">Select a processing request
              <input type="search" maxLength={150} className="input" placeholder="Search by resident name..." value={search} onChange={e => {setSearch(e.target.value); setRequestPage(0);}} />
            </label>
            {loadingRequests ? <LoadingSpinner label="Loading requests" /> : requests.length ? (
              <ul className="divide-y rounded-xl border border-slate-200">
                {requests.slice(0,20).map(r => <li key={r.id}>
                  <Link className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm hover:bg-sky-50" to={`/admin/certificates/create?request=${r.id}&kind=${selectedType.id}`}>
                    <span><strong>{r.full_name}</strong> · {r.purpose} · {r.id.slice(0,8)}</span><span className="font-bold text-sky-800">Select</span>
                  </Link>
                </li>)}
              </ul>
            ) : <p className="text-sm text-slate-600">No matching requests in processing.</p>}
            <div className="flex items-center gap-3">
              {requestPage > 0 && <button className="btn-secondary" onClick={() => setRequestPage(requestPage - 1)}>Previous</button>}
              {requests.length > 20 && <button className="btn-secondary" onClick={() => setRequestPage(requestPage + 1)}>Next</button>}
              <Link className="font-bold text-sky-800" to="/admin/dashboard">Review requests or register a walk-in</Link>
            </div>
          </div>}
          {requestId && <div className="mt-6 flex justify-end">
            <button
              type="button"
              onClick={handleNext}
              disabled={!selectedType}
              className="btn-primary disabled:opacity-50"
            >
              Continue
            </button>
          </div>}
        </div>
      )}

      {/* Step 1: Enter Details */}
      {step === 1 && (
        <div className="card">
          <h2 className="font-serif text-2xl font-bold text-slate-950 mb-2">
            {selectedType?.name} — Requestor Information
          </h2>
            <p className="mb-6 text-sm text-slate-600">Verify the details for {String(requestDefaults.requestor_name)}. The final fee and receipt come from the office records.</p>

          <CertificateFormFields
            fields={fields.filter(field => !['document_fee', 'or_number'].includes(field.name))}
            formData={formData}
            onChange={handleFormChange}
            errors={fieldErrors}
          />

          <div className="mt-6 flex justify-between">
            <button type="button" onClick={handleBack} className="btn-secondary">
              Back
            </button>
            <button type="button" onClick={handleNext} className="btn-primary">
              Continue
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Select Signatory */}
      {step === 2 && (
        <div className="card">
          <h2 className="font-serif text-2xl font-bold text-slate-950 mb-2">Select Signatory</h2>
          <p className="mb-6 text-sm text-slate-600">Choose the authorized official who will sign this certificate.</p>

          <div className="max-w-lg">
            <SignatorySelector
              certificateTypeId={selectedType?.id || ''}
              selectedSignatoryId={signatory?.id || ''}
              onChange={handleSignatoryChange}
              error={signatoryError}
            />
          </div>

          <div className="mt-6 flex justify-between">
            <button type="button" onClick={handleBack} className="btn-secondary">
              Back
            </button>
            <button
              type="button"
              onClick={handleNext}
              disabled={!signatory}
              className="btn-primary disabled:opacity-50"
            >
              Continue
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Review & Preview */}
      {step === 3 && (
        <div className="review-preview-layout">
          <div className="space-y-4">
            <div className="card">
              <h2 className="font-serif text-xl font-bold text-slate-950 mb-3">Certificate Details</h2>
              <dl className="grid gap-x-4 gap-y-1.5 text-sm sm:grid-cols-2">
                <div><dt className="text-xs font-black uppercase tracking-wider text-slate-400">Type</dt><dd className="font-bold text-slate-900">{selectedType?.name}</dd></div>
                {selectedTemplate && <div><dt className="text-xs font-black uppercase tracking-wider text-slate-400">Template</dt><dd className="text-slate-900">{selectedTemplate.name} (v{selectedTemplate.version})</dd></div>}
                <div className="sm:col-span-2"><dt className="text-xs font-black uppercase tracking-wider text-slate-400">Signatory</dt><dd className="font-bold text-slate-900">{signatory?.honorific ? `${signatory.honorific} ` : ''}{signatory?.full_name} — {signatory?.position}</dd></div>
                {fields.map((f) => {
                  const val = formData[f.name];
                  if (!val || !String(val).trim()) return null;
                  return (
                    <div key={f.name} className={f.name === 'business_address' || f.name === 'business_activities' ? 'sm:col-span-2' : ''}>
                      <dt className="text-xs font-black uppercase tracking-wider text-slate-400">{f.label}</dt>
                      <dd className="text-slate-900">{f.name === 'business_activities' ? String(val).replace(/\n/g, ', ') : String(val)}</dd>
                    </div>
                  );
                })}
              </dl>
            </div>

            <div className="card">
              <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-2">Validation</h3>
              {Object.keys(fieldErrors).length > 0 ? (
                <div className="rounded-lg border border-red-100 bg-red-50 p-3">
                  <p className="text-xs font-bold text-red-700 mb-1">Please review these certificate details:</p>
                  <ul className="list-disc pl-4 text-xs text-red-600 space-y-0.5">
                    {Object.entries(fieldErrors).map(([key, msg]) => (<li key={key}>{msg}</li>))}
                  </ul>
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-100 bg-emerald-50 p-3">
                  <svg className="h-4 w-4 text-emerald-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
                  <span className="text-xs font-bold text-emerald-700">All certificate details are valid and ready to generate.</span>
                </div>
              )}
              {!signatory && (
                <div className="mt-2 rounded-lg border border-red-100 bg-red-50 p-3 text-xs font-bold text-red-700">No signatory selected.</div>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={handleBack} className="btn-secondary text-xs">Back</button>
              <button
                type="button"
                onClick={() => {
                  if (!validateFields()) return;
                  if (!signatory) { setSignatoryError('Please select an authorized signatory.'); return; }
                  updatePreview();
                }}
                className="btn-secondary text-xs"
              >
                Refresh Preview
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!signatory) { setSignatoryError('Please select an authorized signatory.'); return; }
                  if (!validateFields()) return;
                  setConfirmGenerate(true);
                }}
                disabled={!signatory}
                className="btn-primary text-xs disabled:opacity-50"
              >
                Generate Certificate
              </button>
            </div>
          </div>

          <div className="preview-right">
            <div className="mb-3 flex flex-wrap items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={handleZoomOut}
                disabled={zoom <= 0.3}
                aria-label="Zoom out"
                className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-40"
              >
                −
              </button>
              <span className="w-12 text-center text-xs font-bold text-slate-500">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={handleZoomIn}
                disabled={zoom >= 1.5}
                aria-label="Zoom in"
                className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-40"
              >
                +
              </button>
              <button
                type="button"
                onClick={handleActualSize}
                className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${
                  previewMode === 'actual'
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                    : 'border-slate-300 text-slate-600 hover:bg-slate-100'
                }`}
              >
                100%
              </button>
              <button
                type="button"
                onClick={() => { setPreviewMode('fit-page'); fitPreviewPage(); }}
                className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${
                  previewMode === 'fit-page'
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                    : 'border-slate-300 text-slate-600 hover:bg-slate-100'
                }`}
              >
                Fit Page
              </button>
              <button
                type="button"
                onClick={() => { setPreviewMode('fit-width'); fitPreviewWidth(); }}
                className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${
                  previewMode === 'fit-width'
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                    : 'border-slate-300 text-slate-600 hover:bg-slate-100'
                }`}
              >
                Fit Width
              </button>
            </div>
            <div
              ref={previewContainerRef}
              className="flex w-full min-w-0 justify-center overflow-auto rounded-xl border border-slate-200 bg-slate-100 p-5"
              style={{
                height: 'calc(100vh - 245px)',
                minHeight: '620px',
                maxHeight: '900px',
              }}
            >
              {previewContent ? (
                <CertificatePreview htmlContent={previewContent} zoom={zoom} />
              ) : (
                <div className="flex items-center justify-center py-16 text-sm text-slate-400">
                  Click Refresh Preview to load the certificate.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Step 4: Generated Result */}
      {step === 4 && (
        <div className="card space-y-6">
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
              <svg className="h-8 w-8 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <h2 className="font-serif text-2xl font-bold text-slate-950">Certificate Generated</h2>
            <p className="mt-1 text-sm text-slate-600">Certificate <strong>{generatedCertNumber}</strong> has been generated and saved.</p>
          </div>

          <div className="flex flex-wrap justify-center gap-3">
            {generatedPdfUrl && (
              <a href={generatedPdfUrl} target="_blank" rel="noopener noreferrer" className="btn-primary flex items-center gap-2">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Download PDF
              </a>
            )}
            {generatedPdfUrl && (
              <button type="button" onClick={() => {
                const printIssueDate = formData.issue_date ? new Date(String(formData.issue_date) + 'T00:00:00') : new Date();
                const safePrintDate = Number.isNaN(printIssueDate.getTime()) ? new Date() : printIssueDate;
                const dateFields = getFormattedDate(safePrintDate);
                const printData: CertificateFormData = {
                  ...formData,
                  ...dateFields,
                  signatory_name: signatory?.full_name || '',
                  signatory_position: signatory?.position || '',
                  certificate_number: generatedCertNumber,
                };
                const html = renderCertificateHtml(selectedType?.code || '', printData, false, generatedCertNumber);
                printHtml(html);
              }} className="btn-secondary flex items-center gap-2">
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                  <path d="M6 9V2h12v7M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2M6 14h12v8H6v-8z" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Print
              </button>
            )}
            {generatedId && (
              <button type="button" onClick={() => navigate(`/admin/certificates/${generatedId}`)} className="btn-secondary flex items-center gap-2">
                View Record
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('/admin/dashboard')}
              className="btn-secondary flex items-center gap-2"
            >
              Return to requests
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmGenerate}
        title="Generate Certificate"
        message="This will generate the final certificate with an official certificate number. This action cannot be undone. The certificate number will be consumed. Continue?"
        confirmLabel="Generate Certificate"
        onCancel={() => setConfirmGenerate(false)}
        onConfirm={handleGenerate}
      />

      {generating && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/40 backdrop-blur-sm">
          <div className="rounded-2xl bg-white px-8 py-6 shadow-2xl text-center">
            <LoadingSpinner label="Generating certificate" />
          </div>
        </div>
      )}
    </AdminPageShell>
  );
}
