type AgeGroupCardProps = {
  label: string;
  count: number;
  total: number;
  color: string;
};

export default function AgeGroupCard({ label, count, total, color }: AgeGroupCardProps) {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-black text-slate-700">{label}</p>
        <div className="text-right">
          <p className="font-serif text-2xl font-bold text-slate-950">{count.toLocaleString()}</p>
          <p className="text-xs font-bold text-slate-500">{pct.toFixed(1)}%</p>
        </div>
      </div>
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-all duration-500 ${color}`}
          style={{ width: `${Math.min(pct, 100)}%` }}
        />
      </div>
    </div>
  );
}
