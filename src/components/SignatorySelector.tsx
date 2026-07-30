import { useEffect, useState } from 'react';
import type { CertificateSignatory } from '../types';
import { supabase } from '../lib/supabaseClient';

type Props = {
  certificateTypeId: string;
  selectedSignatoryId: string;
  onChange: (signatory: CertificateSignatory) => void;
  error?: string;
};

export default function SignatorySelector({ certificateTypeId, selectedSignatoryId, onChange, error }: Props) {
  const [signatories, setSignatories] = useState<CertificateSignatory[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!supabase) return;
    setLoading(true);

    supabase
      .from('certificate_signatories')
      .select('*')
      .eq('is_active', true)
      .order('full_name', { ascending: true })
      .then(({ data, error: fetchError }) => {
        setLoading(false);
        if (fetchError) return;
        const all = (data as CertificateSignatory[]) || [];
        const filtered = all.filter(
          (s) =>
            s.allowed_certificate_types &&
            (s.allowed_certificate_types.length === 0 ||
              s.allowed_certificate_types.includes(certificateTypeId))
        );
        setSignatories(filtered);
      });
  }, [certificateTypeId]);

  const filtered = search
    ? signatories.filter(
        (s) =>
          s.full_name.toLowerCase().includes(search.toLowerCase()) ||
          s.position.toLowerCase().includes(search.toLowerCase())
      )
    : signatories;

  return (
    <div>
      <label className="mb-1.5 block text-sm font-bold text-slate-700">
        Authorized Signatory <span className="text-red-500">*</span>
      </label>

      {loading ? (
        <div className="animate-pulse rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-400">
          Loading signatories...
        </div>
      ) : (
        <>
          <input
            type="text"
            placeholder="Search signatory..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="mb-2 w-full rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
          />

          <div className="max-h-52 overflow-y-auto rounded-lg border border-slate-200">
            {filtered.length === 0 ? (
              <p className="px-4 py-3 text-sm text-slate-500">
                {search ? 'No matching signatories found.' : 'No active signatories available for this certificate type.'}
              </p>
            ) : (
              filtered.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onChange(s)}
                  className={`flex w-full items-start gap-3 px-4 py-3 text-left text-sm transition-colors duration-150 hover:bg-slate-50 ${
                    selectedSignatoryId === s.id
                      ? 'border-l-4 border-emerald-600 bg-emerald-50'
                      : 'border-l-4 border-transparent'
                  }`}
                >
                  <div className="flex-1">
                    <p className="font-bold text-slate-900">
                      {s.honorific ? `${s.honorific} ` : ''}
                      {s.full_name}
                    </p>
                    <p className="text-xs text-slate-500">{s.position}</p>
                  </div>
                  {selectedSignatoryId === s.id && (
                    <svg className="mt-1 h-5 w-5 flex-shrink-0 text-emerald-600" fill="currentColor" viewBox="0 0 20 20">
                      <path
                        fillRule="evenodd"
                        d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                        clipRule="evenodd"
                      />
                    </svg>
                  )}
                </button>
              ))
            )}
          </div>
        </>
      )}

      {error && <p className="mt-1 text-xs font-bold text-red-600">{error}</p>}
    </div>
  );
}
