import { dayKey, today } from './appointments';

export const root = '/user/lost-found';
export const lostFoundLinks = [
  ['lost-found', 'Browse Items'], ['lost-found/lost', 'Report Lost Item'], ['lost-found/found', 'Report Found Item'],
  ['lost-found/reports', 'My Reports'], ['lost-found/claims', 'My Claims'], ['lost-found/matches', 'Possible Matches'],
  ['lost-found/resolved', 'Resolved Items'],
];
export const categories = ['Electronics', 'Personal Belongings', 'Identification Cards', 'Documents', 'Keys', 'Jewelry', 'Clothing', 'Pets', 'Vehicles', 'Money', 'Others'];
export const custodyOptions = ['With the finder', 'Barangay Hall', 'Barangay Tanod', 'Other designated office'];
export type ClaimStatus = 'Pending' | 'Under review' | 'Approved' | 'Ready for pickup' | 'Returned' | 'Rejected' | 'Withdrawn';
export type Claim = {
  id: string; name: string; contact: string; description: string; marks: string; proof?: File;
  notes: string; pickup: string; status: ClaimStatus; mine: boolean;
};
export type Report = {
  id: string; kind: 'Lost' | 'Found'; title: string; category: string; description: string; color: string; brand: string;
  area: string; landmark: string; date: string; time: string; photos: (File | string)[]; contact: string; privateDetails: string;
  reward: number; custody: string; condition: string; meeting: string; mine: boolean; saved: boolean;
  claims: Claim[]; resolution?: 'Closed' | 'Recovered' | 'Returned'; resolvedOn?: string;
};
export type Resident = { name: string; email: string; location: string };
export const pending = (claim: Claim) => ['Pending', 'Under review'].includes(claim.status);
export const approved = (claim: Claim) => ['Approved', 'Ready for pickup'].includes(claim.status);
export const openClaim = (claim: Claim) => pending(claim) || approved(claim);

export function resolveReport(report: Report, resolution: Report['resolution']): Report {
  return { ...report, resolution, resolvedOn: today(), claims: report.claims.map(claim => {
    if (!openClaim(claim)) return claim;
    return { ...claim, status: resolution === 'Returned' && approved(claim) ? 'Returned' : 'Rejected' };
  }) };
}

export function possibleMatches(reports: Report[]) {
  const active = reports.filter(r => !r.resolution && !r.claims.some(approved));
  const words = (value: string) => value.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 2 && !['the','and','with','near','was','found','lost'].includes(w));
  const overlap = (a: string, b: string) => words(a).some(word => words(b).includes(word));
  return active.filter(r => r.mine).flatMap(own => active.flatMap(other => {
    if (other.mine || own.kind === other.kind || own.category !== other.category) return [];
    const reasons = ['Same category'];
    if (overlap(own.title, other.title)) reasons.push('Similar name');
    if (own.color && own.color.toLowerCase() === other.color.toLowerCase()) reasons.push('Same color');
    if (overlap(own.brand, other.brand)) reasons.push('Similar brand');
    if (overlap(own.description, other.description)) reasons.push('Shared description keywords');
    if (own.area.toLowerCase() === other.area.toLowerCase()) reasons.push('Same area');
    if (Math.abs(Date.parse(own.date) - Date.parse(other.date)) <= 7 * 86400000) reasons.push('Within a week');
    return reasons.length >= 3 ? [{ own, other, reasons }] : [];
  })).sort((a, b) => b.reasons.length - a.reasons.length);
}

function daysAgo(days: number) {
  return dayKey(new Date(Date.parse(today()) - days * 86400000));
}

export function createReports(): Report[] {
  const sample = (id: number, kind: Report['kind'], title: string, category: string, color: string, area: string, description: string, photo: string, extra: Partial<Report> = {}): Report => ({
    id: `LF-000${id}`, kind, title, category, color, area, description, date: daysAgo(id), time: '09:30',
    photos: [`https://images.unsplash.com/photo-${photo}?auto=format&fit=crop&w=720&q=80`],
    contact: 'resident@example.com', landmark: 'Waiting shed', brand: '', privateDetails: '', reward: 0,
    custody: custodyOptions[1], meeting: 'Barangay Hall', condition: 'Good', mine: false, saved: false, claims: [], ...extra,
  });
  return [
    sample(1, 'Found', 'Black wallet', 'Personal Belongings', 'Black', 'Purok 2', 'Small folding wallet found beside the benches.', '1627123424574-724758594e93'),
    sample(2, 'Lost', 'Black leather wallet', 'Personal Belongings', 'Black', 'Purok 2', 'Folding wallet with a worn edge.', '1627123424574-724758594e93', { mine: true, reward: 200 }),
    sample(3, 'Found', 'Wireless headphones', 'Electronics', 'Black', 'Purok 1', 'Over-ear headphones in a soft case.', '1505740420928-5e560c06d30e', {
      mine: true, privateDetails: 'Blue initials on the inner band.', claims: [{ id: 'C-001', name: 'Jo Reyes', contact: 'jo@example.com', description: 'Foldable headphones', marks: 'Blue initials JR on the inside', notes: '', pickup: today(), status: 'Pending', mine: false }],
    }),
    sample(4, 'Lost', 'Golden retriever', 'Pets', 'Gold', 'Purok 3', 'Friendly dog wearing a collar. Please share sightings.', '1552053831-71594a27632d', { saved: true }),
    sample(5, 'Found', 'Silver watch', 'Jewelry', 'Silver', 'Purok 4', 'Analog watch with a metal strap.', '1523275335684-37898b6baf30', {
      claims: [{ id: 'C-002', name: 'Ana Cruz', contact: 'ana@example.com', description: 'Silver wristwatch', marks: 'Small scratch near the clasp', notes: '', pickup: today(), status: 'Under review', mine: true }],
    }),
    sample(6, 'Found', 'City bicycle', 'Vehicles', 'Blue', 'Purok 1', 'Bicycle left beside the court.', '1485965120184-e220f721d03e', { resolution: 'Returned', resolvedOn: daysAgo(1) }),
  ];
}
