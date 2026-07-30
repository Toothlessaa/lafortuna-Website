import { useState, useMemo } from 'react';

type SortKey = 'purok' | 'population' | 'male' | 'female' | 'senior' | 'children';

type PurokRow = {
  purok: string;
  population: number;
  male: number;
  female: number;
  senior: number;
  children: number;
};

type PopulationTableProps = {
  data: PurokRow[];
  loading: boolean;
};

export default function PopulationTable({ data, loading }: PopulationTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>('purok');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const handleSort = (key: SortKey) => {
    if (key === sortKey) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortKey(key); setSortDir('asc'); }
  };

  const sorted = useMemo(() => {
    const arr = [...data];
    arr.sort((a, b) => {
      const va = a[sortKey];
      const vb = b[sortKey];
      const cmp = typeof va === 'string' ? va.localeCompare(vb as string) : (va as number) - (vb as number);
      return sortDir === 'asc' ? cmp : -cmp;
    });
    return arr;
  }, [data, sortKey, sortDir]);

  const SortIcon = ({ k }: { k: SortKey }) => {
    if (k !== sortKey) return <span className="ml-1 text-slate-300">↕</span>;
    return <span className="ml-1 text-slate-700">{sortDir === 'asc' ? '↑' : '↓'}</span>;
  };

  if (loading) {
    return (
      <div className="animate-pulse space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-6 rounded bg-slate-200" />
        ))}
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <p className="text-sm text-slate-500">No population data by purok available.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">
            <th className="cursor-pointer px-2 py-3 sm:px-4" onClick={() => handleSort('purok')}>Purok <SortIcon k="purok" /></th>
            <th className="cursor-pointer px-2 py-3 text-right sm:px-4" onClick={() => handleSort('population')}>Population <SortIcon k="population" /></th>
            <th className="cursor-pointer px-2 py-3 text-right sm:px-4" onClick={() => handleSort('male')}>Male <SortIcon k="male" /></th>
            <th className="cursor-pointer px-2 py-3 text-right sm:px-4" onClick={() => handleSort('female')}>Female <SortIcon k="female" /></th>
            <th className="cursor-pointer px-2 py-3 text-right sm:px-4" onClick={() => handleSort('senior')}>Senior <SortIcon k="senior" /></th>
            <th className="cursor-pointer px-2 py-3 text-right sm:px-4" onClick={() => handleSort('children')}>Children <SortIcon k="children" /></th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((row) => (
            <tr key={row.purok} className="border-b border-slate-100 transition-colors hover:bg-slate-50">
              <td className="px-2 py-3 font-bold text-slate-900 sm:px-4">{row.purok}</td>
              <td className="px-2 py-3 text-right font-bold text-slate-900 sm:px-4">{row.population.toLocaleString()}</td>
              <td className="px-2 py-3 text-right text-slate-700 sm:px-4">{row.male.toLocaleString()}</td>
              <td className="px-2 py-3 text-right text-slate-700 sm:px-4">{row.female.toLocaleString()}</td>
              <td className="px-2 py-3 text-right text-slate-700 sm:px-4">{row.senior.toLocaleString()}</td>
              <td className="px-2 py-3 text-right text-slate-700 sm:px-4">{row.children.toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
