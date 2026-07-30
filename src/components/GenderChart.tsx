type GenderChartProps = {
  male: number;
  female: number;
  total: number;
};

export default function GenderChart({ male, female, total }: GenderChartProps) {
  const malePct = total > 0 ? (male / total) * 100 : 0;
  const femalePct = total > 0 ? (female / total) * 100 : 0;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="mb-4 text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">Gender Distribution</p>
      <div className="grid gap-4">
        <div>
          <div className="mb-1 flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 font-bold text-sky-700">
              <span className="h-3 w-3 rounded-full bg-sky-500" />
              Male
            </span>
            <span className="font-bold text-slate-900">{male.toLocaleString()} ({malePct.toFixed(1)}%)</span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-sky-500 transition-all duration-500" style={{ width: `${malePct}%` }} />
          </div>
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 font-bold text-rose-700">
              <span className="h-3 w-3 rounded-full bg-rose-400" />
              Female
            </span>
            <span className="font-bold text-slate-900">{female.toLocaleString()} ({femalePct.toFixed(1)}%)</span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-rose-400 transition-all duration-500" style={{ width: `${femalePct}%` }} />
          </div>
        </div>
      </div>
    </div>
  );
}
