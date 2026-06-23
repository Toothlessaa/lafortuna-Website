import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminPageShell from '../components/AdminPageShell';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { DistributionProgram, AgriculturalAlert, PestReport } from '../types';

type DashboardData = {
  farmersCount: number;
  farmsCount: number;
  activePlantingsCount: number;
  pendingPestCount: number;
  recentPestReports: PestReport[];
  activePrograms: DistributionProgram[];
  recentAlerts: AgriculturalAlert[];
};

export default function AgricultureDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void loadDashboard();
  }, []);

  useRealtime('farmers', useCallback(() => { void loadDashboard(); }, []));
  useRealtime('farms', useCallback(() => { void loadDashboard(); }, []));
  useRealtime('planting_seasons', useCallback(() => { void loadDashboard(); }, []));
  useRealtime('pest_reports', useCallback(() => { void loadDashboard(); }, []));
  useRealtime('distribution_programs', useCallback(() => { void loadDashboard(); }, []));
  useRealtime('agricultural_alerts', useCallback(() => { void loadDashboard(); }, []));

  async function loadDashboard() {
    if (!supabase) return;
    setLoading(true);

    const [farmersCount, farmsCount, plantingsCount, pestCount, pestData, programData, alertData] = await Promise.all([
      supabase.from('farmers').select('*', { count: 'exact', head: true }),
      supabase.from('farms').select('*', { count: 'exact', head: true }),
      supabase.from('planting_seasons').select('*', { count: 'exact', head: true }).in('status', ['Planted', 'Growing']),
      supabase.from('pest_reports').select('*', { count: 'exact', head: true }).eq('status', 'Reported'),
      supabase.from('pest_reports').select('*').order('created_at', { ascending: false }).limit(5),
      supabase.from('distribution_programs').select('*').in('status', ['Upcoming', 'Ongoing']).order('start_date', { ascending: true }),
      supabase.from('agricultural_alerts').select('*').or(`expires_at.gt.${new Date().toISOString()},expires_at.is.null`).order('created_at', { ascending: false }).limit(10),
    ]);

    setData({
      farmersCount: farmersCount.count ?? 0,
      farmsCount: farmsCount.count ?? 0,
      activePlantingsCount: plantingsCount.count ?? 0,
      pendingPestCount: pestCount.count ?? 0,
      recentPestReports: (pestData.data ?? []) as PestReport[],
      activePrograms: (programData.data ?? []) as DistributionProgram[],
      recentAlerts: (alertData.data ?? []) as AgriculturalAlert[],
    });

    setLoading(false);
  }

  const severityBadge = (severity: string) => {
    switch (severity) {
      case 'Critical': return 'bg-red-50 text-red-700';
      case 'Warning': return 'bg-orange-50 text-orange-700';
      case 'Info': return 'bg-blue-50 text-blue-700';
      default: return 'bg-slate-100 text-slate-600';
    }
  };

  const pestSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'Critical': return 'bg-red-50 text-red-700';
      case 'Severe': return 'bg-orange-50 text-orange-700';
      case 'Moderate': return 'bg-amber-50 text-amber-700';
      case 'Mild': return 'bg-green-50 text-green-700';
      default: return 'bg-slate-100 text-slate-600';
    }
  };

  const programStatusBadge = (status: string) => {
    switch (status) {
      case 'Upcoming': return 'bg-blue-50 text-blue-700';
      case 'Ongoing': return 'bg-emerald-50 text-emerald-700';
      default: return 'bg-slate-100 text-slate-600';
    }
  };

  if (loading && !data) {
    return (
      <AdminPageShell title="Agriculture Dashboard">
        <LoadingSpinner label="Loading dashboard" />
      </AdminPageShell>
    );
  }

  return (
    <AdminPageShell title="Agriculture Dashboard">
      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card">
          <p className="text-sm font-bold uppercase tracking-wider text-slate-500">Total Farmers</p>
          <p className="mt-2 text-3xl font-black text-slate-900">{data?.farmersCount ?? 0}</p>
        </div>
        <div className="card">
          <p className="text-sm font-bold uppercase tracking-wider text-slate-500">Total Farms</p>
          <p className="mt-2 text-3xl font-black text-slate-900">{data?.farmsCount ?? 0}</p>
        </div>
        <div className="card">
          <p className="text-sm font-bold uppercase tracking-wider text-slate-500">Active Plantings</p>
          <p className="mt-2 text-3xl font-black text-slate-900">{data?.activePlantingsCount ?? 0}</p>
        </div>
        <div className="card">
          <p className="text-sm font-bold uppercase tracking-wider text-slate-500">Pending Pest Reports</p>
          <p className="mt-2 text-3xl font-black text-red-700">{data?.pendingPestCount ?? 0}</p>
        </div>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        {/* Recent Pest Reports */}
        <div className="card">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black">Recent Pest Reports</h2>
            <Link to="/admin/agriculture/pest-reports" className="text-sm font-bold text-emerald-700 hover:text-emerald-800">View All</Link>
          </div>
          {data?.recentPestReports.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No pest reports yet.</p>
          ) : (
            <div className="mt-4 grid gap-3">
              {data?.recentPestReports.map((report) => (
                <div key={report.id} className="rounded-lg border border-slate-200 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-bold text-slate-900">{report.pest_name}</p>
                      <p className="text-sm text-slate-600">{report.crop_affected} - {report.reporter_name}</p>
                    </div>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${pestSeverityBadge(report.severity)}`}>{report.severity}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{new Date(report.created_at).toLocaleDateString()}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Active Distribution Programs */}
        <div className="card">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black">Active Programs</h2>
            <Link to="/admin/agriculture/programs" className="text-sm font-bold text-emerald-700 hover:text-emerald-800">View All</Link>
          </div>
          {data?.activePrograms.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No active or upcoming programs.</p>
          ) : (
            <div className="mt-4 grid gap-3">
              {data?.activePrograms.map((program) => (
                <div key={program.id} className="rounded-lg border border-slate-200 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-bold text-slate-900">{program.title}</p>
                      <p className="text-sm text-slate-600">{program.program_type}</p>
                    </div>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${programStatusBadge(program.status)}`}>{program.status}</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{program.start_date?.slice(0, 10)}{program.end_date ? ` - ${program.end_date.slice(0, 10)}` : ''}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Alerts */}
        <div className="card xl:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black">Recent Alerts</h2>
            <Link to="/admin/agriculture/alerts" className="text-sm font-bold text-emerald-700 hover:text-emerald-800">View All</Link>
          </div>
          {data?.recentAlerts.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No recent alerts.</p>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {data?.recentAlerts.map((alert) => (
                <div key={alert.id} className="rounded-lg border border-slate-200 p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900">{alert.title}</p>
                      <p className="mt-1 line-clamp-2 text-sm text-slate-600">{alert.message}</p>
                    </div>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${severityBadge(alert.severity)}`}>{alert.severity}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">{alert.alert_type.replace('_', ' ')}</span>
                    <span className="text-xs text-slate-400">{new Date(alert.created_at).toLocaleDateString()}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminPageShell>
  );
}
