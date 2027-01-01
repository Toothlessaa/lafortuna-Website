import { dayKey, start, today } from './appointments';

export const garbageRoot = '/user/garbage';
export const garbageLinks = [
  ['garbage', 'Collection Schedule'], ['garbage/request', 'Request Pickup'], ['garbage/requests', 'My Pickup Requests'],
  ['garbage/tracker', 'Track Garbage Collector'], ['garbage/report', 'Report Missed Collection'],
  ['garbage/guide', 'Waste Segregation Guide'], ['garbage/history', 'Collection History'],
];
export const pickupTypes = ['Biodegradable', 'Recyclable', 'Residual', 'Bulky waste', 'Garden waste', 'Special waste'];
export const concerns = ['Missed collection', 'Uncollected garbage', 'Illegal dumping', 'Overflowing bins', 'Improper disposal', 'Garbage burning', 'Other sanitation concern'];
export const reportSteps = ['Submitted', 'Under review', 'Assigned to collection team', 'Action taken', 'Resolved'];
export const pickupSteps = ['Pending', 'Approved', 'Scheduled', 'Completed'];
export const specialGuidance = 'Keep batteries, electronics and bulbs separate. Ask the barangay office for a designated drop-off or special collection. Do not put them out with regular waste.';

export function shift(date: string, days: number) {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() + days);
  return dayKey(d);
}

export function collection(date: string) {
  const weekday = new Date(date).getUTCDay();
  if (weekday === 0 || weekday === 6) return '';
  return weekday % 2 ? 'Biodegradable' : 'Non-biodegradable & recyclable';
}

export function nextRun(now: number) {
  let date = today();
  while (!collection(date) || start(date, 420) <= now) date = shift(date, 1);
  return date;
}

export type Entry = {
  id: string; kind: 'pickup' | 'report'; category: string; date: string; time: string;
  area: string; address: string; landmark: string; name: string; phone: string;
  bags: number; notes: string; photos: File[]; status: string;
};

export function createGarbage() {
  const base = { name: 'Ana Cruz', phone: '09000000000', area: 'Purok 2', address: 'Sample Street', landmark: 'Waiting shed', photos: [], notes: '', time: '09:00', bags: 2 };
  const entries: Entry[] = [
    { ...base, id: 'GC-0001', kind: 'pickup', category: 'Garden waste', date: shift(today(), 2), status: 'Pending' },
    { ...base, id: 'GC-0002', kind: 'pickup', category: 'Recyclable', date: today(), status: 'Scheduled' },
    { ...base, id: 'GC-0003', kind: 'pickup', category: 'Bulky waste', date: shift(today(), -5), status: 'Completed' },
    { ...base, id: 'GC-0004', kind: 'pickup', category: 'Residual', date: shift(today(), -7), status: 'Cancelled' },
    { ...base, id: 'SR-0005', kind: 'report', category: 'Overflowing bins', date: shift(today(), -1), notes: 'Bins near the waiting shed need emptying.', status: 'Under review' },
  ];
  return { entries, reminder: false, area: '', progress: 2, condition: 'Normal' };
}

export type GarbageState = ReturnType<typeof createGarbage>;
