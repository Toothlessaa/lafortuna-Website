export const offices = [
  ['Barangay Captain', 'Consultations, concerns and official meetings'],
  ['Barangay Secretary', 'Certificates, clearances and records'],
  ['Barangay Treasurer', 'Payments and financial concerns'],
  ['Barangay Kagawad', 'Community concerns and assistance'],
  ['Barangay Health Center', 'Health consultations and medical assistance'],
  ['Agriculture Office', 'Farming assistance and agricultural programs'],
  ['Barangay Justice (Lupon)', 'Mediation and dispute settlement'],
  ['SK Office', 'Youth programs and assistance'],
];

export const statuses = ['Pending', 'Approved', 'Rescheduled', 'Completed', 'Rejected', 'Cancelled', 'Missed'] as const;
export type Appointment = {
  id: string; status: typeof statuses[number]; office: string; date: string; time: number;
  name: string; email: string; phone: string; location: string; purpose: string; notes: string; attachment?: File;
};

// Calendar keys are Philippine civil dates. Slots are minutes after midnight.
export const today = () => new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
export const dayKey = (date: Date) => date.toISOString().slice(0, 10);
export const displayDate = (date: string) => new Date(date).toLocaleDateString('en-PH', {
  weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
});
export const clock = (time: number) => `${Math.floor(time / 60) % 12 || 12}:${time % 60 ? '30' : '00'} ${time < 720 ? 'AM' : 'PM'}`;
export const schedule = (a: Appointment) => `${displayDate(a.date)} · ${clock(a.time)} – ${clock(a.time + 30)}`;
export const start = (date: string, time: number) => Date.parse(`${date}T00:00:00+08:00`) + time * 60000;
export const active = (a: Appointment) => ['Pending', 'Approved', 'Rescheduled'].includes(a.status) && start(a.date, a.time) > Date.now();
export const upcoming = (appointments: Appointment[]) => appointments.filter(active).sort((a, b) => start(a.date, a.time) - start(b.date, b.time));
export const times = Array.from({ length: 18 }, (_, i) => 480 + i * 30).filter(t => t < 720 || t >= 780);

export function availability(office: string, date: string, time: number, appointments: Appointment[]) {
  const day = new Date(date);
  if (!date || !day.getUTCDay() || !times.includes(time) || start(date, time) <= Date.now()) return 'Closed';
  if (appointments.some(a => active(a) && a.date === date && a.time === time)) return 'Already booked';
  // Stable sample capacity for each office, date and half-hour.
  const capacity = (day.getUTCDate() + offices.findIndex(([name]) => name === office) + time / 30) % 5;
  return capacity === 0 ? 'Full' : `${capacity} left`;
}
export const canBook = (label: string) => label.endsWith(' left');

export function createAppointments(): Appointment[] {
  return statuses.map((status, i) => {
    const day = new Date(today());
    const direction = i < 3 ? 1 : -1;
    day.setUTCDate(day.getUTCDate() + direction * (i * 3 + 2));
    if (!day.getUTCDay()) day.setUTCDate(day.getUTCDate() + direction);
    const date = dayKey(day);
    const [office, purpose] = offices[i];
    return {
      id: `APT-${date.slice(0, 4)}-${String(i + 1).padStart(4, '0')}`, status, date, office, purpose,
      time: times.find(t => canBook(availability(office, date, t, []))) ?? 540,
      name: 'Ana Cruz', email: 'ana@example.com', location: 'Purok 2', phone: '09000000000', notes: '',
    };
  });
}
