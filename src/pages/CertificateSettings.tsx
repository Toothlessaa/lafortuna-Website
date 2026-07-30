import { useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';
import type { CertificateSequence } from '../types';

export default function CertificateSettings() {
  const [sequences, setSequences] = useState<CertificateSequence[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => { loadSequences(); }, []);

  async function loadSequences() {
    if (!supabase) return;
    setLoading(true);
    const { data, error: fetchErr } = await supabase
      .from('certificate_sequences')
      .select('*')
      .order('year', { ascending: false })
      .order('certificate_type_code', { ascending: true });

    if (fetchErr) setError(fetchErr.message);
    setSequences((data as CertificateSequence[]) || []);
    setLoading(false);
  }

  const formatCode = (code: string) => {
    switch (code) {
      case 'BUSINESS_CLEARANCE': return 'Business Clearance';
      case 'INDIGENCY': return 'Certificate of Indigency';
      case 'BARANGAY_CLEARANCE': return 'Barangay Clearance';
      default: return code;
    }
  };

  return (
    <AdminPageShell title="Certificate Settings">
      {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-800">{error}</div>}
      {notice && <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</div>}

      <div className="card mb-6">
        <h2 className="font-serif text-xl font-bold text-slate-950 mb-2">Certificate Numbering</h2>
        <p className="text-sm text-slate-600 mb-4">
          Certificate numbers are generated server-side with annual reset.
          Format: <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-mono">LAF-XXX-YYYY-NNNNNN</code>
        </p>

        <div className="rounded-lg border border-emerald-100 bg-emerald-50 p-4 text-sm">
          <p className="font-bold text-emerald-800">Numbering resets annually (January 1st).</p>
          <p className="mt-1 text-xs text-emerald-700">Each certificate type starts from 000001 at the beginning of each year.</p>
        </div>
      </div>

      <div className="card">
        <h2 className="font-serif text-xl font-bold text-slate-950 mb-4">Current Sequence Status</h2>
        {loading ? (
          <LoadingSpinner />
        ) : sequences.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-6 text-center">
            <p className="text-sm text-slate-500">No certificates have been generated yet. Sequences will appear here after the first certificate is issued.</p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-xs font-black uppercase tracking-wider text-slate-500">Certificate Type</th>
                  <th className="px-4 py-3 text-xs font-black uppercase tracking-wider text-slate-500">Year</th>
                  <th className="px-4 py-3 text-xs font-black uppercase tracking-wider text-slate-500">Last Number</th>
                  <th className="px-4 py-3 text-xs font-black uppercase tracking-wider text-slate-500">Next Number</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sequences.map((seq) => {
                  const prefix = seq.certificate_type_code === 'BUSINESS_CLEARANCE' ? 'LAF-BUS'
                    : seq.certificate_type_code === 'INDIGENCY' ? 'LAF-IND'
                    : seq.certificate_type_code === 'BARANGAY_CLEARANCE' ? 'LAF-BRG'
                    : 'LAF-CRT';
                  return (
                    <tr key={seq.id}>
                      <td className="px-4 py-3 font-bold text-slate-900">{formatCode(seq.certificate_type_code)}</td>
                      <td className="px-4 py-3 text-slate-600">{seq.year}</td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-900">{prefix}-{seq.year}-{String(seq.last_sequence).padStart(6, '0')}</td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-500">{prefix}-{seq.year}-{String(seq.last_sequence + 1).padStart(6, '0')}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card mt-6">
        <h2 className="font-serif text-xl font-bold text-slate-950 mb-2">QR Verification</h2>
        <p className="text-sm text-slate-600 mb-4">
          QR verification is planned for a future update. Each certificate is assigned a unique verification token for future public verification.
        </p>
        <div className="rounded-lg border border-amber-100 bg-amber-50 p-4 text-sm">
          <p className="font-bold text-amber-800">Coming Soon</p>
          <p className="mt-1 text-xs text-amber-700">
            A public verification page will allow citizens to verify certificates using their certificate number or QR code.
            The verification page will only show: certificate status, number, type, issue date, issuing barangay, and partially masked requestor name.
          </p>
        </div>
      </div>
    </AdminPageShell>
  );
}
