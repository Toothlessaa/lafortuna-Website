import { supabase } from './supabaseClient';

export async function generateCertificateNumber(typeCode: string): Promise<string> {
  if (!supabase) throw new Error('Supabase is not configured.');

  const { data, error } = await supabase.rpc('next_certificate_number', {
    p_type_code: typeCode,
  });

  if (error) throw new Error(`Failed to generate certificate number: ${error.message}`);
  return data as string;
}

export function getTypeCode(templateCode: string): string {
  switch (templateCode) {
    case 'BUSINESS_CLEARANCE':
      return 'BUSINESS_CLEARANCE';
    case 'INDIGENCY':
      return 'INDIGENCY';
    case 'BARANGAY_CLEARANCE':
      return 'BARANGAY_CLEARANCE';
    default:
      return templateCode;
  }
}
