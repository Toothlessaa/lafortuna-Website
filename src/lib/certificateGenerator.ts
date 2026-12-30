import Docxtemplater from 'docxtemplater';
import PizZip from 'pizzip';
import { supabase } from './supabaseClient';

export interface CertificateFormData {
  [key: string]: string | string[];
}

export async function loadTemplateDocx(storagePath: string): Promise<ArrayBuffer> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { data, error } = await supabase.storage
    .from('certificate-templates')
    .download(storagePath);

  if (error || !data) throw new Error(`Failed to load template: ${error?.message || 'unknown error'}`);
  return data.arrayBuffer();
}

function formatBusinessActivities(activities: string | string[]): string {
  if (!activities) return '';
  const list = Array.isArray(activities) ? activities : activities.split('\n').filter(Boolean);
  if (list.length === 0) return '';
  return list.map((a) => a.trim()).filter(Boolean).join('\n');
}

export async function generateDocx(
  storagePath: string,
  formData: CertificateFormData
): Promise<Uint8Array> {
  const templateBuffer = await loadTemplateDocx(storagePath);
  const zip = new PizZip(templateBuffer);

  const doc = new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true,
    delimiters: { start: '{{', end: '}}' },
  });

  const data: Record<string, unknown> = { ...formData };

  if ('business_activities' in data) {
    data.business_activities = formatBusinessActivities(
      data.business_activities as string | string[]
    );
  }

  doc.render(data);

  return doc.getZip().generate({ type: 'uint8array' });
}

export function docxToBlob(docxBuffer: Uint8Array): Blob {
  return new Blob([docxBuffer as BlobPart], {
    type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
}

export async function uploadGeneratedFile(
  bucket: string,
  path: string,
  blob: Blob
): Promise<string> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const filePath = path.replace(/[^a-zA-Z0-9_\-\/\.]/g, '_');
  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(filePath, blob, { upsert: false, contentType: blob.type });

  if (error) throw new Error(`Failed to upload file: ${error.message}`);
  return data.path;
}

export async function getGeneratedFileUrl(bucket: string, filePath: string): Promise<string> {
  if (!supabase) throw new Error('Supabase is not configured.');

  if (bucket !== 'certificates-generated' || !/^[\w./-]+\.(pdf|docx)$/i.test(filePath) ||
      filePath.split('/').some(part => !part || part === '.' || part === '..')) {
    throw new Error('Invalid certificate file path.');
  }

  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(filePath, 60);

  if (error || !data) throw new Error(`Failed to get file URL: ${error?.message || 'unknown error'}`);
  return data.signedUrl;
}
