import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import type { PieLabelRenderProps } from 'recharts';

type EmploymentChartProps = {
  employed: number;
  unemployed: number;
  students: number;
};

const COLORS = ['#059669', '#dc2626', '#2563eb'];
const RADIAN = Math.PI / 180;

function renderSliceLabel({ cx, cy, midAngle, innerRadius, outerRadius, percent }: PieLabelRenderProps) {
  const radius = Number(innerRadius) + (Number(outerRadius) - Number(innerRadius)) * 0.5;
  const x = Number(cx) + radius * Math.cos(-Number(midAngle) * RADIAN);
  const y = Number(cy) + radius * Math.sin(-Number(midAngle) * RADIAN);

  return (
    <text x={x} y={y} fill="#111827" textAnchor="middle" dominantBaseline="central" className="text-sm font-black">
      {`${((percent ?? 0) * 100).toFixed(0)}%`}
    </text>
  );
}

export default function EmploymentChart({ employed, unemployed, students }: EmploymentChartProps) {
  const data = [
    { name: 'Employed', value: employed },
    { name: 'Unemployed', value: unemployed },
    { name: 'Students', value: students },
  ].filter((d) => d.value > 0);

  if (data.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <p className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">Employment</p>
        <p className="mt-8 text-center text-sm text-slate-500">No employment data available</p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="mb-2 text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">Employment</p>
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie data={data} cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3} dataKey="value" label={renderSliceLabel} labelLine={false}>
            {data.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
          </Pie>
          <Tooltip formatter={(value) => Number(value ?? 0).toLocaleString()} />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
