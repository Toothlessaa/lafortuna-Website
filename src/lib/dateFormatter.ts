const ORDINALS: Record<number, string> = {
  1: '1st', 2: '2nd', 3: '3rd', 21: '21st', 22: '22nd', 23: '23rd', 31: '31st',
};

const MONTHS = [
  '', 'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function getOrdinal(day: number): string {
  if (ORDINALS[day]) return ORDINALS[day];
  const lastDigit = day % 10;
  if (lastDigit === 1) return `${day}st`;
  if (lastDigit === 2) return `${day}nd`;
  if (lastDigit === 3) return `${day}rd`;
  return `${day}th`;
}

export function getMonthName(month: number): string {
  return MONTHS[month] || '';
}

export function getFormattedDate(date: Date): {
  issue_day: string;
  issue_day_ordinal: string;
  issue_month: string;
  issue_year: string;
  formatted_issue_date: string;
} {
  const day = date.getDate();
  const month = date.getMonth() + 1;
  const year = date.getFullYear();

  return {
    issue_day: String(day),
    issue_day_ordinal: getOrdinal(day),
    issue_month: getMonthName(month),
    issue_year: String(year),
    formatted_issue_date: `${getOrdinal(day)} day of ${getMonthName(month)} ${year}`,
  };
}

export function formatDateToISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
