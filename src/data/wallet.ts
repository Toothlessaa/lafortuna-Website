import { services } from '../data';
import { dayKey, schedule, today, type Appointment } from './appointments';

export type Holder = { name: string; location: string; email: string };
export type WalletDocument = {
  id: string; title: string; holder: string; location: string; purpose: string;
  issued: string; expires?: string; archived?: boolean; released?: boolean; appointmentStatus?: Appointment['status'];
};
export type WalletRequest = {
  id: string; title: string; resident: Holder; purpose: string; copies: number;
  attachments: string[]; stage: number; renewal?: string; documentId?: string;
};
export type Wallet = {
  documents: WalletDocument[]; requests: WalletRequest[]; favorites: string[];
  history: { document: WalletDocument; timestamp: number }[];
};
export const walletRoot = '/user/wallet';
export const stages = ['Submitted', 'Under review', 'Approved', 'Payment verified', 'Document preparation', 'Ready for download'];
export const types = ['Barangay Clearance', 'Certificate of Residency', 'Certificate of Indigency', 'Barangay Business Clearance', 'Certificate of Good Moral Character', 'Certificate of Low Income', 'Barangay ID'];
export const fee = (title: string) => services.find(service => service.name === (title === types[3] ? 'Business Clearance' : title))?.fee ?? 0;
export const dateText = (value: string) => new Date(value).toLocaleDateString('en-PH', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
export const localDate = (timestamp: number) => dayKey(new Date(timestamp + 8 * 3600000));

export function relativeDay(offset: number) {
  const date = new Date(today());
  date.setUTCDate(date.getUTCDate() + offset);
  return dayKey(date);
}

export function status(doc: WalletDocument) {
  if (doc.archived) return 'Archived';
  if (doc.appointmentStatus) return doc.appointmentStatus;
  if (doc.expires && doc.expires < today()) return 'Expired';
  if (doc.expires && doc.expires <= relativeDay(30)) return 'Expiring soon';
  return doc.released ? 'Ready for download' : 'Valid';
}

export function appointmentSlips(appointments: Appointment[]): WalletDocument[] {
  return appointments.map(a => ({
    id: a.id, title: 'Appointment Slip', holder: a.name, location: a.location,
    purpose: `${a.office} · ${schedule(a)} (PHT) · ${a.status}. ${a.purpose}`,
    issued: a.date, appointmentStatus: a.status, archived: ['Completed', 'Cancelled', 'Missed', 'Rejected'].includes(a.status) || a.date < today(),
  }));
}

export function createWallet(): Wallet {
  const resident = { name: 'Ana Cruz', location: 'Purok 2', email: 'ana@example.com' };
  const purposes = ['Employment', 'School enrollment', 'Medical assistance', 'Local business permit', 'Scholarship application', 'Financial assistance', 'Resident identification', 'Barangay clearance fee · ₱100'];
  const documents = [...types, 'Official Receipt'].map((title, i) => ({
    id: `DEMO-${String(i + 1).padStart(4, '0')}`, title, holder: resident.name, location: resident.location,
    purpose: purposes[i], issued: relativeDay(-[162, 10, 169, 220, 15, 40, 60, 162][i]),
    expires: i === 7 ? undefined : relativeDay([18, 170, 11, -40, 165, 140, 120][i]),
  }));
  return { documents, favorites: [documents[0].id], history: [], requests: [
    { id: 'REQ-0001', resident, title: types[1], copies: 1, purpose: 'Proof of address', attachments: [], stage: 4 },
    { id: 'REQ-0002', resident, title: types[4], copies: 1, purpose: 'Employment', attachments: [], stage: 1 },
  ] };
}
