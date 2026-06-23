import { useEffect, useState } from 'react';
import SectionHeader from '../components/SectionHeader';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';
import type { PlantingCalendarEntry } from '../types';

const fallbackCalendar: PlantingCalendarEntry[] = [
  { id: 'cal-1', crop: 'Rice', month_start: 5, month_end: 6, activity: 'Land Preparation', notes: null, sort_order: 1, created_at: '' },
  { id: 'cal-2', crop: 'Rice', month_start: 6, month_end: 7, activity: 'Planting / Transplanting', notes: null, sort_order: 2, created_at: '' },
  { id: 'cal-3', crop: 'Rice', month_start: 9, month_end: 10, activity: 'Harvesting', notes: null, sort_order: 3, created_at: '' },
  { id: 'cal-4', crop: 'Corn', month_start: 4, month_end: 5, activity: 'Land Preparation', notes: null, sort_order: 1, created_at: '' },
  { id: 'cal-5', crop: 'Corn', month_start: 5, month_end: 6, activity: 'Planting', notes: null, sort_order: 2, created_at: '' },
  { id: 'cal-6', crop: 'Corn', month_start: 8, month_end: 9, activity: 'Harvesting', notes: null, sort_order: 3, created_at: '' },
  { id: 'cal-7', crop: 'Vegetables', month_start: 9, month_end: 10, activity: 'Land Preparation & Planting', notes: null, sort_order: 1, created_at: '' },
  { id: 'cal-8', crop: 'Vegetables', month_start: 11, month_end: 12, activity: 'Harvesting', notes: null, sort_order: 2, created_at: '' },
];

const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const activityColors: Record<string, string> = {
  'Land Preparation': 'border-l-amber-500',
  'Land Preparation & Planting': 'border-l-amber-500',
  'Planting / Transplanting': 'border-l-green-500',
  'Planting': 'border-l-green-500',
  'Harvesting': 'border-l-emerald-500',
  'Maintenance': 'border-l-blue-500',
};

const activityBadgeColors: Record<string, string> = {
  'Land Preparation': 'bg-amber-50 text-amber-700',
  'Land Preparation & Planting': 'bg-amber-50 text-amber-700',
  'Planting / Transplanting': 'bg-green-50 text-green-700',
  'Planting': 'bg-green-50 text-green-700',
  'Harvesting': 'bg-emerald-50 text-emerald-700',
  'Maintenance': 'bg-blue-50 text-blue-700',
};

export default function PlantingCalendar() {
  const [entries, setEntries] = useState<PlantingCalendarEntry[]>(fallbackCalendar);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [error, setError] = useState('');
  const [viewMonth, setViewMonth] = useState(new Date().getMonth());

  useEffect(() => {
    if (!supabase) return;
    async function load() {
      const { data, error: fetchError } = await supabase!.from('planting_calendar').select('*').order('sort_order', { ascending: true });
      if (fetchError) setError(fetchError.message);
      if (data?.length) setEntries(data as PlantingCalendarEntry[]);
      setLoading(false);
    }
    void load();
  }, []);

  const currentMonth = new Date().getMonth();

  const activeEntries = entries.filter((e) => viewMonth + 1 >= e.month_start && viewMonth + 1 <= e.month_end);

  const crops = [...new Set(activeEntries.map((e) => e.crop))];

  return (
    <section>
      <div className="bg-gradient-to-br from-emerald-800 via-emerald-700 to-green-600 py-16 text-white sm:py-24">
        <div className="container-page">
          <SectionHeader eyebrow="Agriculture" title="Planting Calendar" />
        </div>
      </div>

      <div className="container-page py-8 sm:py-12">
        {error ? <p className="mb-5 rounded-lg bg-amber-50 p-4 text-sm font-bold text-amber-800">Showing sample data. Supabase error: {error}</p> : null}

        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMonth((prev) => (prev === 0 ? 11 : prev - 1))}
              className="rounded-full p-2 text-slate-600 hover:bg-slate-100"
              aria-label="Previous month"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="M15 18 9 12l6-6" /></svg>
            </button>
            <h3 className="min-w-[10rem] text-center text-xl font-black text-slate-950">{monthNames[viewMonth]} {viewMonth === currentMonth ? <span className="text-xs font-bold text-emerald-600">(Current)</span> : null}</h3>
            <button
              type="button"
              onClick={() => setViewMonth((prev) => (prev === 11 ? 0 : prev + 1))}
              className="rounded-full p-2 text-slate-600 hover:bg-slate-100"
              aria-label="Next month"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path d="m9 18 6-6-6-6" /></svg>
            </button>
          </div>
          <div className="flex flex-wrap gap-3 text-xs font-bold">
            <span className="flex items-center gap-1"><span className="h-3 w-1 rounded-full bg-amber-500" /> Land Prep</span>
            <span className="flex items-center gap-1"><span className="h-3 w-1 rounded-full bg-green-500" /> Planting</span>
            <span className="flex items-center gap-1"><span className="h-3 w-1 rounded-full bg-emerald-500" /> Harvesting</span>
            <span className="flex items-center gap-1"><span className="h-3 w-1 rounded-full bg-blue-500" /> Maintenance</span>
          </div>
        </div>

        {loading ? <LoadingSpinner label="Loading planting calendar" /> : activeEntries.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-slate-200 p-16 text-center">
            <p className="text-lg font-black text-slate-950">No activities this month</p>
            <p className="mt-2 text-sm text-slate-600">No planting calendar entries found for {monthNames[viewMonth]}.</p>
          </div>
        ) : (
          <div className="grid gap-6">
            {crops.map((crop) => (
              <div key={crop}>
                <h4 className="mb-3 font-serif text-xl font-bold text-slate-950">{crop}</h4>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {activeEntries
                    .filter((e) => e.crop === crop)
                    .map((entry) => (
                      <div
                        key={entry.id}
                        className={`card border-l-4 ${activityColors[entry.activity] ?? 'border-l-slate-300'} transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl`}
                      >
                        <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-wide ${activityBadgeColors[entry.activity] ?? 'bg-slate-100 text-slate-600'}`}>
                          {entry.activity}
                        </span>
                        <p className="mt-2 text-sm text-slate-600">
                          {monthNames[entry.month_start - 1]} - {monthNames[entry.month_end - 1]}
                        </p>
                        {entry.notes ? <p className="mt-1 text-sm text-slate-500">{entry.notes}</p> : null}
                      </div>
                    ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
