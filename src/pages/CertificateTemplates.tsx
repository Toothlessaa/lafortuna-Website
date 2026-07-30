import { useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';
import { getDefaultFields } from '../lib/certificateFields';
import type { CertificateTemplate, CertificateType } from '../types';

export default function CertificateTemplates() {
  const [templates, setTemplates] = useState<(CertificateTemplate & { certificate_types?: CertificateType | null })[]>([]);
  const [certTypes, setCertTypes] = useState<CertificateType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [uploading, setUploading] = useState(false);

  const [uploadTarget, setUploadTarget] = useState<CertificateTemplate | null>(null);
  const [replaceFile, setReplaceFile] = useState<File | null>(null);

  async function loadData() {
    if (!supabase) return;
    setLoading(true);
    const [tmplsRes, typesRes] = await Promise.all([
      supabase.from('certificate_templates').select('*, certificate_types(id, name, description)').order('name', { ascending: true }),
      supabase.from('certificate_types').select('*').order('sort_order', { ascending: true }),
    ]);
    if (tmplsRes.error) setError(tmplsRes.error.message);
    if (typesRes.error) setError(typesRes.error.message);
    setTemplates((tmplsRes.data as (CertificateTemplate & { certificate_types?: CertificateType | null })[]) || []);
    setCertTypes((typesRes.data as CertificateType[]) || []);
    setLoading(false);
  }

  useEffect(() => { loadData(); }, []);

  async function handleUploadTemplate(certTypeId: string, versionNotes?: string) {
    const client = supabase;
    if (!client) return;
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document';

    fileInput.onchange = async () => {
      const file = fileInput.files?.[0];
      if (!file) return;

      if (!file.name.match(/\.docx$/i) && file.type !== 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
        setError('Only .docx files are accepted.');
        return;
      }

      if (file.size > 10 * 1024 * 1024) {
        setError('File size must be under 10MB.');
        return;
      }

      setUploading(true);
      setError('');
      setNotice('');

      try {
        const certType = certTypes.find((ct) => ct.id === certTypeId);
        const folder = certType?.code?.toLowerCase() || 'other';
        const storagePath = `${folder}/${file.name.replace(/[^a-zA-Z0-9._\-]/g, '_')}`;

        const uploadResult = await client.storage
          .from('certificate-templates')
          .upload(storagePath, file, {
            upsert: false,
            contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          });

        if (uploadResult.error) {
          if (uploadResult.error.message.includes('already exists') || uploadResult.error.message.includes('Duplicate')) {
            const { data: hasRecord } = await client
              .from('certificate_templates')
              .select('id')
              .eq('storage_path', storagePath)
              .maybeSingle();

            if (!hasRecord) {
              await client.storage
                .from('certificate-templates')
                .remove([storagePath]);

              const retry = await client.storage
                .from('certificate-templates')
                .upload(storagePath, file, {
                  upsert: false,
                  contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                });

              if (retry.error) {
                setError(`Upload failed: ${retry.error.message}`);
                setUploading(false);
                return;
              }
            } else {
              setError('A template with this filename already exists. Please rename the file or replace the existing template instead.');
              setUploading(false);
              return;
            }
          } else {
            setError(`Upload failed: ${uploadResult.error.message}`);
            setUploading(false);
            return;
          }
        }

        const { data: existing } = await client
          .from('certificate_templates')
          .select('id')
          .eq('certificate_type_id', certTypeId)
          .eq('storage_path', storagePath)
          .maybeSingle();

        if (existing) {
          const { data: tmpl } = await client
            .from('certificate_templates')
            .select('version')
            .eq('id', (existing as { id: string }).id)
            .single();

          const newVersion = ((tmpl as { version: number } | null)?.version || 1) + 1;

          await client.from('certificate_template_versions').insert({
            template_id: (existing as { id: string }).id,
            version: newVersion,
            storage_path: storagePath,
            placeholders: [],
            notes: versionNotes || null,
          });

          const { error: updateErr } = await client.from('certificate_templates')
            .update({ version: newVersion, storage_path: storagePath, updated_at: new Date().toISOString() })
            .eq('id', (existing as { id: string }).id);

          if (updateErr) {
            setError(`Failed to update template: ${updateErr.message}`);
            setUploading(false);
            return;
          }

          setNotice('Template updated to version ' + newVersion + '.');
        } else {
          const safeName = file.name.replace(/\.docx$/i, '').replace(/[_-]/g, ' ').replace(/\s+/g, ' ').trim();
          const defaultFields = getDefaultFields(certType?.code || '');

          const { data: newTemplate, error: insertErr } = await client
            .from('certificate_templates')
            .insert({
              certificate_type_id: certTypeId,
              name: safeName || certType?.name || 'Template',
              template_code: certType?.code || 'other',
              storage_path: storagePath,
              version: 1,
              fields_config: defaultFields,
              placeholders: defaultFields.map((f) => f.name),
              is_active: true,
            })
            .select('id')
            .single();

          if (insertErr) {
            setError(`Failed to create template record: ${insertErr.message}`);
            setUploading(false);
            return;
          }

          if (newTemplate) {
            const { error: verErr } = await client.from('certificate_template_versions').insert({
              template_id: (newTemplate as { id: string }).id,
              version: 1,
              storage_path: storagePath,
              placeholders: [],
              notes: versionNotes || null,
            });

            if (verErr) {
              setError(`Template created but version record failed: ${verErr.message}`);
              setUploading(false);
              return;
            }
          }

          setNotice('Template uploaded successfully.');
        }

        await client.from('certificate_audit_logs').insert({
          action: 'template_uploaded',
          entity_type: 'template',
          new_values: { storage_path: storagePath },
        });

        await loadData();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Upload failed.');
      } finally {
        setUploading(false);
      }
    };

    fileInput.click();
  }

  async function handleReplaceVersion() {
    if (!supabase || !uploadTarget || !replaceFile) return;

    setUploading(true);
    setError('');
    setNotice('');

    try {
      const folder = uploadTarget.template_code.toLowerCase();
      const storagePath = `${folder}/${replaceFile.name.replace(/[^a-zA-Z0-9._\-]/g, '_')}`;

      const { error: uploadErr } = await supabase.storage
        .from('certificate-templates')
        .upload(storagePath, replaceFile, {
          upsert: true,
          contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        });

      if (uploadErr) {
        setError(`Upload failed: ${uploadErr.message}`);
        setUploading(false);
        return;
      }

      const newVersion = uploadTarget.version + 1;

      const { error: verErr } = await supabase.from('certificate_template_versions').insert({
        template_id: uploadTarget.id,
        version: newVersion,
        storage_path: storagePath,
        placeholders: uploadTarget.placeholders || [],
      });

      if (verErr) {
        setError(`Version record failed: ${verErr.message}`);
        setUploading(false);
        return;
      }

      const { error: updateErr } = await supabase.from('certificate_templates')
        .update({ version: newVersion, storage_path: storagePath, updated_at: new Date().toISOString() })
        .eq('id', uploadTarget.id);

      if (updateErr) {
        setError(`Template update failed: ${updateErr.message}`);
        setUploading(false);
        return;
      }

      await supabase.from('certificate_audit_logs').insert({
        action: 'template_replaced',
        entity_type: 'template',
        entity_id: uploadTarget.id,
        new_values: { version: newVersion, storage_path: storagePath },
      });

      setNotice(`Template replaced. New version: ${newVersion}.`);
      setUploadTarget(null);
      setReplaceFile(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Replace failed.');
    } finally {
      setUploading(false);
    }
  }

  async function toggleActive(tmpl: CertificateTemplate) {
    if (!supabase) return;
    const newState = !tmpl.is_active;
    await supabase.from('certificate_templates').update({ is_active: newState }).eq('id', tmpl.id);
    await loadData();
  }

  return (
    <AdminPageShell title="Certificate Templates">
      {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-800">{error}</div>}
      {notice && <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</div>}

      {loading ? (
        <LoadingSpinner variant="page" label="Loading templates" />
      ) : certTypes.length === 0 ? (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-10 text-center">
          <p className="text-sm font-bold text-slate-500">No certificate types configured.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {certTypes.map((ct) => {
            const typeTemplates = templates.filter((t) => t.certificate_type_id === ct.id);
            return (
              <div key={ct.id} className="card">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-serif text-lg font-bold text-slate-950">{ct.name}</h2>
                    <p className="text-xs text-slate-500">{ct.description || 'No description'}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUploadTemplate(ct.id)}
                    disabled={uploading}
                    className="btn-secondary text-xs flex items-center gap-1"
                  >
                    <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M12 4v16m8-8H4" strokeLinecap="round" strokeLinejoin="round"/></svg>
                    Upload Template
                  </button>
                </div>

                {typeTemplates.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
                    <p className="text-sm text-slate-500">No template uploaded yet. Upload a .docx template file.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {typeTemplates.map((tmpl) => (
                      <div key={tmpl.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-bold text-slate-900">{tmpl.name}</p>
                            <span className="text-[10px] font-mono text-slate-400">v{tmpl.version}</span>
                            <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              tmpl.is_active ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200' : 'bg-red-50 text-red-800 ring-1 ring-red-200'
                            }`}>
                              {tmpl.is_active ? 'Active' : 'Inactive'}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-slate-500 font-mono">{tmpl.storage_path}</p>
                          {tmpl.placeholders && tmpl.placeholders.length > 0 && (
                            <p className="mt-1 text-[10px] text-slate-400">{tmpl.placeholders.length} placeholders detected</p>
                          )}
                        </div>
                        <div className="flex gap-1.5">
                          <button type="button" onClick={() => toggleActive(tmpl)} className="rounded-lg border border-slate-200 px-2.5 py-1 text-[10px] font-bold text-slate-600 hover:bg-slate-100">
                            {tmpl.is_active ? 'Deactivate' : 'Activate'}
                          </button>
                          <button type="button" onClick={() => { setUploadTarget(tmpl); setReplaceFile(null); }} className="rounded-lg border border-slate-200 px-2.5 py-1 text-[10px] font-bold text-slate-600 hover:bg-slate-100">
                            Replace
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Replace Template Dialog */}
      {uploadTarget && (
        <div className="fixed inset-0 z-[80] grid place-items-center bg-slate-950/50 px-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h2 className="font-serif text-xl font-bold text-slate-950">Replace Template</h2>
            <p className="mt-2 text-sm text-slate-600">
              Replace <strong>{uploadTarget.name}</strong> (v{uploadTarget.version}). This will create version {uploadTarget.version + 1}.
            </p>
            <div className="mt-4">
              <input
                type="file"
                accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={(e) => setReplaceFile(e.target.files?.[0] || null)}
                className="w-full text-sm"
              />
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => { setUploadTarget(null); setReplaceFile(null); }} className="btn-secondary">Cancel</button>
              <button type="button" onClick={handleReplaceVersion} disabled={!replaceFile || uploading} className="btn-primary">
                {uploading ? 'Uploading...' : 'Replace & Upload'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminPageShell>
  );
}
