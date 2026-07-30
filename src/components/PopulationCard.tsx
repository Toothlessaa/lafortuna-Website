type PopulationCardProps = {
  icon: React.ReactNode;
  label: string;
  value: number;
  color: 'emerald' | 'blue' | 'purple' | 'amber' | 'sky' | 'red' | 'slate' | 'indigo' | 'teal' | 'rose' | 'cyan' | 'green' | 'lime' | 'orange' | 'violet';
  sub?: string;
};

const accents: Record<PopulationCardProps['color'], { border: string; bg: string; text: string; iconBg: string }> = {
  emerald: { border: 'border-emerald-200', bg: 'bg-emerald-50/60', text: 'text-emerald-900', iconBg: 'bg-emerald-100 text-emerald-700' },
  blue: { border: 'border-blue-200', bg: 'bg-blue-50/60', text: 'text-blue-900', iconBg: 'bg-blue-100 text-blue-700' },
  purple: { border: 'border-purple-200', bg: 'bg-purple-50/60', text: 'text-purple-900', iconBg: 'bg-purple-100 text-purple-700' },
  amber: { border: 'border-amber-200', bg: 'bg-amber-50/60', text: 'text-amber-900', iconBg: 'bg-amber-100 text-amber-700' },
  sky: { border: 'border-sky-200', bg: 'bg-sky-50/60', text: 'text-sky-900', iconBg: 'bg-sky-100 text-sky-700' },
  red: { border: 'border-red-200', bg: 'bg-red-50/60', text: 'text-red-900', iconBg: 'bg-red-100 text-red-700' },
  slate: { border: 'border-slate-200', bg: 'bg-slate-50/60', text: 'text-slate-900', iconBg: 'bg-slate-100 text-slate-700' },
  indigo: { border: 'border-indigo-200', bg: 'bg-indigo-50/60', text: 'text-indigo-900', iconBg: 'bg-indigo-100 text-indigo-700' },
  teal: { border: 'border-teal-200', bg: 'bg-teal-50/60', text: 'text-teal-900', iconBg: 'bg-teal-100 text-teal-700' },
  rose: { border: 'border-rose-200', bg: 'bg-rose-50/60', text: 'text-rose-900', iconBg: 'bg-rose-100 text-rose-700' },
  cyan: { border: 'border-cyan-200', bg: 'bg-cyan-50/60', text: 'text-cyan-900', iconBg: 'bg-cyan-100 text-cyan-700' },
  green: { border: 'border-green-200', bg: 'bg-green-50/60', text: 'text-green-900', iconBg: 'bg-green-100 text-green-700' },
  lime: { border: 'border-lime-200', bg: 'bg-lime-50/60', text: 'text-lime-900', iconBg: 'bg-lime-100 text-lime-700' },
  orange: { border: 'border-orange-200', bg: 'bg-orange-50/60', text: 'text-orange-900', iconBg: 'bg-orange-100 text-orange-700' },
  violet: { border: 'border-violet-200', bg: 'bg-violet-50/60', text: 'text-violet-900', iconBg: 'bg-violet-100 text-violet-700' },
};

export default function PopulationCard({ icon, label, value, color, sub }: PopulationCardProps) {
  const a = accents[color];
  return (
    <div className={`rounded-2xl border ${a.border} ${a.bg} p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">{label}</p>
          <p className={`mt-1 font-serif text-3xl font-bold ${a.text}`}>{value.toLocaleString()}</p>
          {sub ? <p className="mt-1 text-xs text-slate-500">{sub}</p> : null}
        </div>
        <div className={`rounded-xl ${a.iconBg} p-2.5`}>
          {icon}
        </div>
      </div>
    </div>
  );
}
