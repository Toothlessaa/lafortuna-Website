import type { Official } from '../types';
import OfficialCard from './OfficialCard';

type OfficialsHierarchyProps = {
  officials: Official[];
  preview?: boolean;
};

const captainKeywords = ['punong barangay', 'barangay captain', 'captain'];
const councilKeywords = ['kagawad', 'councilor', 'sk chairman', 'sangguniang kabataan'];

export default function OfficialsHierarchy({ officials, preview = false }: OfficialsHierarchyProps) {
  const sortedOfficials = [...officials].sort((a, b) => (a.sort_order ?? 999) - (b.sort_order ?? 999));
  const captain = sortedOfficials.find((official) => matchesPosition(official.position, captainKeywords)) ?? sortedOfficials[0];
  const remaining = sortedOfficials.filter((official) => official.id !== captain?.id);
  const council = remaining.filter((official) => matchesPosition(official.position, councilKeywords));
  const staff = remaining.filter((official) => !matchesPosition(official.position, councilKeywords));
  const visibleCouncil = preview ? council.slice(0, 2) : council;
  const visibleStaff = preview ? staff.slice(0, 2) : staff;

  return (
    <div className="grid gap-8">
      {captain ? (
        <div className="mx-auto w-full max-w-sm">
          <OfficialCard official={captain} featured />
        </div>
      ) : null}

      {visibleCouncil.length ? (
        <div>
          <HierarchyLabel label="Barangay Council" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{visibleCouncil.map((official) => <OfficialCard key={official.id} official={official} />)}</div>
        </div>
      ) : null}

      {visibleStaff.length ? (
        <div>
          <HierarchyLabel label="Appointed Staff" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{visibleStaff.map((official) => <OfficialCard key={official.id} official={official} />)}</div>
        </div>
      ) : null}
    </div>
  );
}

function HierarchyLabel({ label }: { label: string }) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <div className="h-px flex-1 bg-gradient-to-r from-transparent to-slate-200" />
      <h3 className="rounded-full border border-sky-100 bg-white/80 px-4 py-2 text-sm font-black uppercase tracking-wide text-[var(--civic-blue)] shadow-sm">{label}</h3>
      <div className="h-px flex-1 bg-gradient-to-l from-transparent to-slate-200" />
    </div>
  );
}

function matchesPosition(position: string, keywords: string[]) {
  const normalized = position.toLowerCase();
  return keywords.some((keyword) => normalized.includes(keyword));
}
