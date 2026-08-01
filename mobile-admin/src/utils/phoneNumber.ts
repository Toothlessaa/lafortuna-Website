export type NormalizedPhone = {
  normalized: string;
  isValid: boolean;
};

export function normalizePhilippineMobile(value: string): string {
  const digits = value.replace(/\D/g, '');
  if (digits.startsWith('639') && digits.length === 12) {
    return `+${digits}`;
  }
  if (digits.startsWith('09') && digits.length === 11) {
    return `+63${digits.slice(1)}`;
  }
  return value;
}

export function isPhilippineMobile(value: string): boolean {
  const digits = value.replace(/\D/g, '');
  if (/^(09)\d{9}$/.test(digits)) return true;
  if (/^(\+63|63)\d{10}$/.test(digits) || /^(\+63|63)\d{10}$/.test(value.replace(/\s/g, ''))) return true;
  return false;
}

export function normalizeIdentifier(value: string): string {
  if (value.includes('@')) return value.trim().toLowerCase();
  return normalizePhilippineMobile(value);
}

export function maskMobile(value: string): string {
  const normalized = normalizePhilippineMobile(value);
  const digits = normalized.replace(/\D/g, '').slice(-10);
  if (digits.length !== 10) return 'your phone number';
  return `+63 ${digits.slice(0, 1)}•• ••• •${digits.slice(-2)}`;
}
