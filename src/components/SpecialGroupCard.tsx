type SpecialGroupCardProps = {
  icon: React.ReactNode;
  label: string;
  count: number;
  color: 'emerald' | 'blue' | 'purple' | 'amber' | 'sky' | 'red' | 'indigo' | 'teal' | 'rose' | 'cyan' | 'orange' | 'violet';
};

const accents: Record<SpecialGroupCardProps['color'], { border: string; bg: string; text: string; iconBg: string }> = {
  emerald: { border: 'border-emerald-200', bg: 'bg-emerald-50/60', text: 'text-emerald-900', iconBg: 'bg-emerald-100 text-emerald-700' },
  blue: { border: 'border-blue-200', bg: 'bg-blue-50/60', text: 'text-blue-900', iconBg: 'bg-blue-100 text-blue-700' },
  purple: { border: 'border-purple-200', bg: 'bg-purple-50/60', text: 'text-purple-900', iconBg: 'bg-purple-100 text-purple-700' },
  amber: { border: 'border-amber-200', bg: 'bg-amber-50/60', text: 'text-amber-900', iconBg: 'bg-amber-100 text-amber-700' },
  sky: { border: 'border-sky-200', bg: 'bg-sky-50/60', text: 'text-sky-900', iconBg: 'bg-sky-100 text-sky-700' },
  red: { border: 'border-red-200', bg: 'bg-red-50/60', text: 'text-red-900', iconBg: 'bg-red-100 text-red-700' },
  indigo: { border: 'border-indigo-200', bg: 'bg-indigo-50/60', text: 'text-indigo-900', iconBg: 'bg-indigo-100 text-indigo-700' },
  teal: { border: 'border-teal-200', bg: 'bg-teal-50/60', text: 'text-teal-900', iconBg: 'bg-teal-100 text-teal-700' },
  rose: { border: 'border-rose-200', bg: 'bg-rose-50/60', text: 'text-rose-900', iconBg: 'bg-rose-100 text-rose-700' },
  cyan: { border: 'border-cyan-200', bg: 'bg-cyan-50/60', text: 'text-cyan-900', iconBg: 'bg-cyan-100 text-cyan-700' },
  orange: { border: 'border-orange-200', bg: 'bg-orange-50/60', text: 'text-orange-900', iconBg: 'bg-orange-100 text-orange-700' },
  violet: { border: 'border-violet-200', bg: 'bg-violet-50/60', text: 'text-violet-900', iconBg: 'bg-violet-100 text-violet-700' },
};

export default function SpecialGroupCard({ icon, label, count, color }: SpecialGroupCardProps) {
  const a = accents[color];
  return (
    <div className={`rounded-2xl border ${a.border} ${a.bg} p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md`}>
      <div className="flex items-center justify-between gap-3">
        <div className={`rounded-xl ${a.iconBg} p-2.5`}>{icon}</div>
        <div className="text-right">
          <p className="font-serif text-2xl font-bold ${a.text}">{count.toLocaleString()}</p>
          <p className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">{label}</p>
        </div>
      </div>
    </div>
  );
}
