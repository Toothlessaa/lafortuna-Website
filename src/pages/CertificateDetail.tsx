import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';
import { getGeneratedFileUrl } from '../lib/certificateGenerator';
import { renderCertificateHtml } from '../lib/certificateHtmlTemplates';
import { printHtml } from '../lib/pdfGenerator';
import type { GeneratedCertificate } from '../types';

export default function CertificateDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [cert, setCert] = useState<GeneratedCertificate | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [previewHtml, setPreviewHtml] = useState('');
  const [confirmRevoke, setConfirmRevoke] = useState(false);
  const [revokeReason, setRevokeReason] = useState('');
  const [revoking, setRevoking] = useState(false);

  useEffect(() => {
    if (!id || !supabase) return;
    loadCert();
  }, [id]);

  async function loadCert() {
    setLoading(true);
    const { data, error: fetchErr } = await supabase!
      .from('generated_certificates')
      .select('*, certificate_types(id, name, code)')
      .eq('id', id)
      .single();

    if (fetchErr || !data) { setError('Certificate not found.'); setLoading(false); return; }

    const c = data as GeneratedCertificate;
    setCert(c);

    if (c.requestor_data && c.certificate_types?.code) {
      const html = renderCertificateHtml(c.certificate_types.code, c.requestor_data as Record<string, string | string[]>, false, c.certificate_number);
      setPreviewHtml(html);
    }

    setLoading(false);
  }

  async function openFile(fileType: 'pdf' | 'docx') {
    if (!supabase || !cert) return;
    try {
      const path = fileType === 'pdf' ? cert.pdf_storage_path : cert.docx_storage_path;
      if (!path) { setError('File not available.'); return; }
      const url = await getGeneratedFileUrl('certificates-generated', path);
      window.open(url, '_blank');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to open file.');
    }
  }

  async function handleRevoke() {
    if (!supabase || !cert) return;
    setRevoking(true);
    const { error: revokeErr } = await supabase
      .from('generated_certificates')
      .update({
        status: 'revoked',
        revoked_at: new Date().toISOString(),
        revoked_by: (await supabase.auth.getSession()).data.session?.user.id,
        revocation_reason: revokeReason,
      })
      .eq('id', cert.id);

    if (revokeErr) { setError(revokeErr.message); setRevoking(false); return; }

    await supabase.from('certificate_audit_logs').insert({
      action: 'certificate_revoked',
      entity_type: 'certificate',
      entity_id: cert.id,
      new_values: { reason: revokeReason },
    });

    setConfirmRevoke(false);
    setRevokeReason('');
    setRevoking(false);
    await loadCert();
  }

  if (loading) {
    return (
      <AdminPageShell title="Certificate Details">
        <LoadingSpinner variant="page" label="Loading certificate" />
      </AdminPageShell>
    );
  }

  if (!cert) {
    return (
      <AdminPageShell title="Certificate Details">
        <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-sm font-bold text-red-800">{error || 'Certificate not found.'}</p>
        </div>
      </AdminPageShell>
    );
  }

  const statusColor =
    cert.status === 'issued' ? 'bg-emerald-50 text-emerald-800 ring-emerald-200' :
    cert.status === 'revoked' ? 'bg-red-50 text-red-800 ring-red-200' :
    'bg-slate-100 text-slate-700 ring-slate-200';

  return (
    <AdminPageShell title="Certificate Details">
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <button type="button" onClick={() => navigate(-1)} className="mb-3 text-sm font-bold text-emerald-700 hover:text-emerald-800">
              &larr; Back
            </button>
            <h2 className="font-serif text-2xl font-bold text-slate-950">{cert.certificate_types?.name || 'Certificate'}</h2>
            <p className="font-mono text-lg font-bold text-slate-600">{cert.certificate_number}</p>
          </div>
          <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ring-1 ${statusColor}`}>
            {cert.status}
          </span>
        </div>

        <div className="card grid gap-4 sm:grid-cols-2">
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-3">Certificate Info</h3>
            <dl className="space-y-2 text-sm">
              <div><dt className="font-bold text-slate-600">Number</dt><dd className="font-mono text-slate-900">{cert.certificate_number}</dd></div>
              <div><dt className="font-bold text-slate-600">Type</dt><dd className="text-slate-900">{cert.certificate_types?.name}</dd></div>
              <div><dt className="font-bold text-slate-600">Requestor</dt><dd className="text-slate-900">{cert.requestor_name}</dd></div>
              <div><dt className="font-bold text-slate-600">Purpose</dt><dd className="text-slate-900">{cert.purpose || 'N/A'}</dd></div>
              <div><dt className="font-bold text-slate-600">Issue Date</dt><dd className="text-slate-900">{new Date(cert.issue_date).toLocaleDateString()}</dd></div>
              {cert.valid_until && <div><dt className="font-bold text-slate-600">Valid Until</dt><dd className="text-slate-900">{new Date(cert.valid_until).toLocaleDateString()}</dd></div>}
              <div><dt className="font-bold text-slate-600">Signatory</dt><dd className="text-slate-900">{cert.signatory_name} — {cert.signatory_position}</dd></div>
            </dl>
          </div>
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-3">Financial Details</h3>
            <dl className="space-y-2 text-sm">
              <div><dt className="font-bold text-slate-600">Document Fee</dt><dd className="text-slate-900">{cert.document_fee ? `PHP ${cert.document_fee}` : 'N/A'}</dd></div>
              <div><dt className="font-bold text-slate-600">O.R. Number</dt><dd className="text-slate-900">{cert.or_number || 'N/A'}</dd></div>
              <div><dt className="font-bold text-slate-600">Status</dt><dd className="text-slate-900 capitalize">{cert.status}</dd></div>
              <div><dt className="font-bold text-slate-600">Created</dt><dd className="text-slate-900">{new Date(cert.created_at).toLocaleString()}</dd></div>
              {cert.revoked_at && <div><dt className="font-bold text-slate-600">Revoked</dt><dd className="text-slate-900">{new Date(cert.revoked_at).toLocaleString()}</dd></div>}
              {cert.revocation_reason && <div><dt className="font-bold text-slate-600">Revocation Reason</dt><dd className="text-red-600">{cert.revocation_reason}</dd></div>}
            </dl>
          </div>
        </div>

        {previewHtml && (
          <div className="card">
            <div
              className="overflow-auto rounded-lg border border-slate-200"
              style={{ maxHeight: '80vh' }}
              dangerouslySetInnerHTML={{ __html: previewHtml }}
            />
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => openFile('pdf')} className="btn-primary flex items-center gap-2">Download PDF</button>
          <button type="button" onClick={() => {
            if (cert?.requestor_data && cert?.certificate_types?.code) {
              printHtml(renderCertificateHtml(
                cert.certificate_types.code,
                cert.requestor_data as Record<string, string | string[]>,
                false,
                cert.certificate_number
              ));
            }
          }} className="btn-secondary flex items-center gap-2">Print</button>
          {cert.status === 'issued' && (
            <button type="button" onClick={() => setConfirmRevoke(true)} className="inline-flex min-h-11 items-center justify-center rounded-lg border border-red-200 bg-white px-5 py-3 text-sm font-bold text-red-700 hover:bg-red-50">
              Revoke Certificate
            </button>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmRevoke}
        title={`Revoke ${cert.certificate_number}`}
        message="This action cannot be undone. The certificate will be marked as revoked."
        confirmLabel="Revoke Certificate"
        onCancel={() => { setConfirmRevoke(false); setRevokeReason(''); }}
        onConfirm={handleRevoke}
      />

      {confirmRevoke && (
        <div className="fixed inset-0 z-[81] grid place-items-center bg-slate-950/50 px-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h3 className="font-serif text-lg font-bold text-slate-950">Revocation Reason</h3>
            <textarea
              className="mt-3 w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm"
              rows={3}
              placeholder="Enter reason for revocation..."
              value={revokeReason}
              onChange={(e) => setRevokeReason(e.target.value)}
            />
            <div className="mt-4 flex justify-end gap-3">
              <button type="button" onClick={() => { setConfirmRevoke(false); setRevokeReason(''); }} className="btn-secondary">Cancel</button>
              <button type="button" onClick={handleRevoke} disabled={revoking} className="inline-flex min-h-11 items-center justify-center rounded-lg bg-red-700 px-5 py-3 text-sm font-bold text-white hover:bg-red-800 disabled:opacity-50">
                {revoking ? 'Revoking...' : 'Revoke'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminPageShell>
  );
}
