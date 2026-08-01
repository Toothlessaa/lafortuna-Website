import { useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';

const APP_REPO = 'Toothlessaa/lafortuna-Website';
const APP_DEFAULT_APK_URL = `https://github.com/${APP_REPO}/releases/latest/download/app-release.apk`;

type AppRelease = {
  tag_name: string;
  published_at: string;
  assets: { name: string; size: number; browser_download_url: string }[];
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

type SummaryData = {
  population: number;
  officials: number;
  announcements: number;
  ordinances: number;
  projects: number;
  projectsCompleted: number;
  projectsOngoing: number;
  projectsUpcoming: number;
  achievements: number;
  messages: number;
  medicines: number;
  medicinesLowStock: number;
  households: number;
  purokCount: number;
  farmers: number;
  farms: number;
  pestReports: number;
  pestReportsActive: number;
  programs: number;
  programsActive: number;
};

export default function AdminOverview() {
  const [summary, setSummary] = useState<SummaryData | null>(null);
  const [loading, setLoading] = useState(true);
  const [appRelease, setAppRelease] = useState<AppRelease | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch(`https://api.github.com/repos/${APP_REPO}/releases/latest`);
        if (res.ok) {
          const data = (await res.json()) as AppRelease;
          if (data.assets?.some((a) => a.name.endsWith('.apk'))) setAppRelease(data);
        }
      } catch {
        // Keep null; the download button still works via the stable fallback URL.
      }
    })();
  }, []);

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    void (async () => {
      const { data, error } = await supabase!.rpc('get_dashboard_stats');
      if (error) console.error('Dashboard RPC error:', error);
      if (data && data[0]) {
        const d = data[0] as Record<string, number>;
        setSummary({
          population: Number(d.population),
          officials: Number(d.officials),
          announcements: Number(d.announcements),
          ordinances: Number(d.ordinances),
          projects: Number(d.projects),
          projectsCompleted: Number(d.projects_completed),
          projectsOngoing: Number(d.projects_ongoing),
          projectsUpcoming: Number(d.projects_upcoming),
          achievements: Number(d.achievements),
          messages: Number(d.messages),
          medicines: Number(d.medicines),
          medicinesLowStock: Number(d.medicines_low_stock),
          households: Number(d.households),
          purokCount: Number(d.purok_count),
          farmers: Number(d.farmers),
          farms: Number(d.farms),
          pestReports: Number(d.pest_reports),
          pestReportsActive: Number(d.pest_reports_active),
          programs: Number(d.programs),
          programsActive: Number(d.programs_active),
        });
      }
      setLoading(false);
    })();
  }, []);

  return (
    <AdminPageShell title="Dashboard">
      {loading ? (
        <LoadingSpinner label="Loading summary" variant="page" />
      ) : summary ? (
        <div className="grid gap-8">
          <section>
            <h2 className="mb-3 flex items-center gap-2 text-sm font-black uppercase tracking-[0.16em] text-slate-500">
              <span className="h-px flex-1 bg-slate-200" />
              <span>Barangay Core</span>
              <span className="h-px flex-1 bg-slate-200" />
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard icon={<PeopleIcon />} label="Population" value={summary.population.toLocaleString()} color="emerald" />
              <StatCard icon={<BadgeIcon />} label="Officials" value={summary.officials} color="blue" />
              <StatCard icon={<MegaphoneIcon />} label="Announcements" value={summary.announcements} color="purple" />
              <StatCard icon={<DocumentIcon />} label="Ordinances" value={summary.ordinances} color="amber" />
            </div>
          </section>

          <section>
            <h2 className="mb-3 flex items-center gap-2 text-sm font-black uppercase tracking-[0.16em] text-slate-500">
              <span className="h-px flex-1 bg-slate-200" />
              <span>Requests &amp; Services</span>
              <span className="h-px flex-1 bg-slate-200" />
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard icon={<ClipboardIcon />} label="Contact Messages" value={summary.messages} color="slate" />
              <StatCard icon={<FolderIcon />} label="Projects" value={summary.projects} color="indigo" sub={`${summary.projectsCompleted} completed · ${summary.projectsOngoing} ongoing`} />
              <StatCard icon={<TrophyIcon />} label="Achievements" value={summary.achievements} color="teal" />
            </div>
          </section>

          <section>
            <h2 className="mb-3 flex items-center gap-2 text-sm font-black uppercase tracking-[0.16em] text-slate-500">
              <span className="h-px flex-1 bg-slate-200" />
              <span>Inventory &amp; Community</span>
              <span className="h-px flex-1 bg-slate-200" />
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard icon={<PillIcon />} label="Medicine Items" value={summary.medicines} color="rose" sub={summary.medicinesLowStock > 0 ? `${summary.medicinesLowStock} low stock` : undefined} />
              <StatCard icon={<HomeIcon />} label="Households" value={summary.households} color="cyan" sub={`${summary.purokCount} puroks`} />
            </div>
          </section>

          <section>
            <h2 className="mb-3 flex items-center gap-2 text-sm font-black uppercase tracking-[0.16em] text-slate-500">
              <span className="h-px flex-1 bg-slate-200" />
              <span>Agriculture</span>
              <span className="h-px flex-1 bg-slate-200" />
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard icon={<FarmerIcon />} label="Farmers" value={summary.farmers} color="green" />
              <StatCard icon={<FarmIcon />} label="Farms" value={summary.farms} color="lime" />
              <StatCard icon={<BugIcon />} label="Pest Reports" value={summary.pestReports} color="orange" sub={summary.pestReportsActive > 0 ? `${summary.pestReportsActive} active` : undefined} />
              <StatCard icon={<ProgramIcon />} label="Programs" value={summary.programs} color="violet" sub={summary.programsActive > 0 ? `${summary.programsActive} active` : undefined} />
            </div>
          </section>
        </div>
      ) : null}

      <section className={summary ? 'mt-8' : ''}>
        <h2 className="mb-3 flex items-center gap-2 text-sm font-black uppercase tracking-[0.16em] text-slate-500">
          <span className="h-px flex-1 bg-slate-200" />
          <span>Mobile Admin App</span>
          <span className="h-px flex-1 bg-slate-200" />
        </h2>
        <div className="flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <div className="shrink-0 rounded-xl bg-sky-100 p-3 text-sky-800">
              <PhoneIcon />
            </div>
            <div>
              <p className="font-serif text-xl font-bold text-slate-900">La Fortuna Admin App</p>
              <p className="mt-1 max-w-md text-sm leading-6 text-slate-600">
                Download the latest APK to install or update the admin app on your Android phone.
              </p>
              <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                {appRelease ? (
                  <>
                    <span>Version: {appRelease.tag_name}</span>
                    <span>Size: {formatFileSize(appRelease.assets[0].size)}</span>
                    <span>Updated: {new Date(appRelease.published_at).toLocaleDateString()}</span>
                  </>
                ) : (
                  <span>Version: v1.0</span>
                )}
              </div>
            </div>
          </div>
          <a
            href={appRelease?.assets[0]?.browser_download_url ?? APP_DEFAULT_APK_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-sky-800 px-6 py-3.5 text-sm font-black text-white transition-colors duration-200 hover:bg-sky-900"
          >
            <DownloadIcon />
            Download APK
          </a>
        </div>
      </section>
    </AdminPageShell>
  );
}

type StatCardProps = {
  icon: React.ReactNode;
  label: string;
  value: number | string;
  color: 'emerald' | 'blue' | 'purple' | 'amber' | 'sky' | 'red' | 'slate' | 'indigo' | 'teal' | 'rose' | 'cyan' | 'green' | 'lime' | 'orange' | 'violet';
  sub?: string;
};

const cardAccents: Record<StatCardProps['color'], { border: string; bg: string; text: string; iconBg: string }> = {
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

function StatCard({ icon, label, value, color, sub }: StatCardProps) {
  const a = cardAccents[color];
  return (
    <div className={`rounded-2xl border ${a.border} ${a.bg} p-5 shadow-sm`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">{label}</p>
          <p className={`mt-1 font-serif text-3xl font-bold ${a.text}`}>{value}</p>
          {sub ? <p className="mt-1 text-xs text-slate-500">{sub}</p> : null}
        </div>
        <div className={`rounded-xl ${a.iconBg} p-2.5`}>
          {icon}
        </div>
      </div>
    </div>
  );
}

function PeopleIcon() {
  return <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm12 10v6m-3-3h6" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
function BadgeIcon() {
  return <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
function MegaphoneIcon() {
  return <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6"><path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7Z" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
function DocumentIcon() {
  return <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6"><path d="M9 12h6m-6 4h6M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
function ClipboardIcon() {
  return <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2M9 5h6" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
function FolderIcon() {
  return <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6"><path d="M3 7v10a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-6l-2-2H5a2 2 0 0 0-2 2Z" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
function TrophyIcon() {
  return <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6"><path d="M6 9V3h12v6m-8 0h4M4 21h16M8 21V9m8 12V9" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
function PillIcon() {
  return <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6"><path d="M19 14V6a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-2M12 4v10m-3-3h6" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
function HomeIcon() {
  return <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6"><path d="M3 12 12 3l9 9m-2 9v-7M9 21v-6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v6" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
function FarmerIcon() {
  return <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6"><path d="M20 7V3.5M20 7h-3m3 0h3M4 4v16h16v-6M4 4h12v6H8l-4-6Zm0 16 4-6h12" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
function FarmIcon() {
  return <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6"><path d="M3 21h18M3 10h18M5 6l7-3 7 3M4 10v11m16-11v11M8 14v.01M12 14v.01M16 14v.01M8 18v.01M12 18v.01M16 18v.01" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
function BugIcon() {
  return <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6"><path d="M12 7V3m0 4a5 5 0 0 1 5 5v3a5 5 0 0 1-5 5 5 5 0 0 1-5-5v-3a5 5 0 0 1 5-5Zm-8 5h3m10 0h3m-9 5h6" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
function ProgramIcon() {
  return <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2M9 5h6m-3 4v6m-3-3h6" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
function PhoneIcon() {
  return <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6"><rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M11 18.5h2" strokeLinecap="round"/></svg>;
}
function DownloadIcon() {
  return <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.2"><path d="M12 4v12m0 0 5-5m-5 5-5-5M4 20h16" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
