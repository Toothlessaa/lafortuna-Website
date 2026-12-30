import { useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import AgeGroupCard from '../components/AgeGroupCard';
import EmploymentChart from '../components/EmploymentChart';
import GenderChart from '../components/GenderChart';
import PopulationCard from '../components/PopulationCard';
import PopulationTable from '../components/PopulationTable';
import SpecialGroupCard from '../components/SpecialGroupCard';
import { supabase } from '../lib/supabaseClient';

type Stats = {
  total: number; male: number; female: number; senior: number;
  children: number; adult: number; unknown_age: number;
  pwd: number; solo_parent: number; voter: number;
  single: number; married: number;
  employed: number; unemployed: number; student: number;
  household_count: number;
};

type PurokRow = {
  purok: string; population: number; male: number; female: number;
  senior: number; children: number;
};

type ResidentRow = {
  id: number;
  last_name: string | null;
  first_name: string | null;
  age: number | null;
  sex: string | null;
  civil_status: string | null;
  occupation: string | null;
  category: string | null;
  purok: string | null;
  sitio: string | null;
};

type HouseholdMember = {
  id: number;
  last_name: string | null;
  first_name: string | null;
  age: number | null;
  sex: string | null;
  civil_status: string | null;
  occupation: string | null;
  category: string | null;
};

type HouseholdGroup = {
  household_id: number;
  household_code: string;
  purok: string | null;
  sitio: string | null;
  household_no: number | null;
  member_count: number;
  residents: HouseholdMember[];
};

type ViewMode = 'flat' | 'household';

const PAGE_SIZE = 50;
const HOUSEHOLD_PAGE_SIZE = 20;
const VIEW_MODE_KEY = 'population-view-mode';

export default function AdminPopulation() {
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<Stats | null>(null);
  const [purokData, setPurokData] = useState<PurokRow[]>([]);
  const [residents, setResidents] = useState<ResidentRow[]>([]);
  const [totalResidents, setTotalResidents] = useState(0);
  const [page, setPage] = useState(0);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [ageFilter, setAgeFilter] = useState('');
  const [sexFilter, setSexFilter] = useState('');
  const [civilStatusFilter, setCivilStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [sitios, setSitios] = useState<string[]>([]);
  const [activeSitio, setActiveSitio] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    try {
      return window.localStorage.getItem(VIEW_MODE_KEY) === 'household' ? 'household' : 'flat';
    } catch {
      return 'flat';
    }
  });
  const [households, setHouseholds] = useState<HouseholdGroup[]>([]);
  const [totalHouseholds, setTotalHouseholds] = useState(0);
  const [householdPage, setHouseholdPage] = useState(0);
  const [householdsLoading, setHouseholdsLoading] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set());
  const [exporting, setExporting] = useState(false);
  const [exportingHousehold, setExportingHousehold] = useState<number | null>(null);

  const loadData = useCallback(async (s: string) => {
    if (!supabase) return;
    const [statsR, purokR] = await Promise.all([
      supabase!.rpc('get_population_stats', { p_sitio: s }),
      supabase!.rpc('get_population_by_purok', { p_sitio: s }),
    ]);

    if (statsR.error || purokR.error) setLoadError('Could not load population statistics.');
    if (statsR.data && statsR.data[0]) {
      const d = statsR.data[0] as Record<string, number>;
      setStats({
        total: Number(d.total), male: Number(d.male), female: Number(d.female),
        senior: Number(d.senior), children: Number(d.children), adult: Number(d.adult),
        unknown_age: Number(d.unknown_age), pwd: Number(d.pwd),
        solo_parent: Number(d.solo_parent), voter: Number(d.voter),
        single: Number(d.single), married: Number(d.married),
        employed: Number(d.employed), unemployed: Number(d.unemployed),
        student: Number(d.student), household_count: Number(d.household_count),
      });
    }
    if (purokR.data) {
      setPurokData((purokR.data as Record<string, unknown>[]).map((r) => ({
        purok: r.purok as string, population: Number(r.population),
        male: Number(r.male), female: Number(r.female),
        senior: Number(r.senior), children: Number(r.children),
      })));
    }
  }, []);

  const fetchResidents = useCallback(async (q: string, pg: number, s: string, age: string, sex: string, civilStatus: string, category: string) => {
    if (!supabase) return;
    const { data, error } = await supabase!.rpc('search_residents', {
      p_search: q,
      p_page: pg,
      p_page_size: PAGE_SIZE,
      p_sitio: s,
      p_age_group: age,
      p_sex: sex,
      p_civil_status: civilStatus,
      p_category: category,
    });
    if (error || !data) { setLoadError('Could not load the resident directory.'); return; }
    const result = data as { total: number; data: ResidentRow[] };
    setResidents(result.data);
    setTotalResidents(result.total);
  }, []);

  const fetchHouseholds = useCallback(async (q: string, pg: number, s: string) => {
    if (!supabase) return;
    setHouseholdsLoading(true);
    const { data, error } = await supabase!.rpc('search_households_with_residents', {
      p_search: q,
      p_page: pg,
      p_page_size: HOUSEHOLD_PAGE_SIZE,
      p_sitio: s,
    });
    setHouseholdsLoading(false);
    if (error || !data) { setLoadError('Could not load the household directory.'); return; }
    const result = data as { total: number; data: HouseholdGroup[] };
    setHouseholds(result.data);
    setTotalHouseholds(result.total);
  }, []);

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    setLoading(true);
    void loadData(activeSitio).finally(() => setLoading(false));
  }, [activeSitio, loadData]);

  useEffect(() => {
    void fetchResidents(search, page, activeSitio, ageFilter, sexFilter, civilStatusFilter, categoryFilter);
  }, [fetchResidents, search, page, activeSitio, ageFilter, sexFilter, civilStatusFilter, categoryFilter]);

  useEffect(() => {
    if (viewMode !== 'household') return;
    void fetchHouseholds(search, householdPage, activeSitio);
  }, [viewMode, fetchHouseholds, search, householdPage, activeSitio]);

  const sitioPriority = ['la fortuna', 'proper', 'san juan', 'intavas'];

  useEffect(() => {
    if (!supabase) return;
    void supabase!.rpc('get_distinct_sitios').then(({ data }) => {
      if (data) {
        const raw = (data as { sitio: string }[]).map((r) => r.sitio);
        const sorted = [...raw].sort((a, b) => {
          const ia = sitioPriority.findIndex((p) => a.toLowerCase().includes(p));
          const ib = sitioPriority.findIndex((p) => b.toLowerCase().includes(p));
          if (ia !== -1 && ib !== -1) return ia - ib;
          if (ia !== -1) return -1;
          if (ib !== -1) return 1;
          return a.localeCompare(b);
        });
        setSitios(sorted);
      }
    });
  }, []);

  const handleSearch = () => {
    setPage(0);
    setHouseholdPage(0);
    setSearch(searchInput.trim());
  };

  const handleSitioClick = (s: string) => {
    setActiveSitio(s);
    setPage(0);
    setHouseholdPage(0);
    setSearch('');
    setSearchInput('');
    setAgeFilter('');
    setSexFilter('');
    setCivilStatusFilter('');
    setCategoryFilter('');
  };

  const clearDirectoryFilters = () => {
    setAgeFilter('');
    setSexFilter('');
    setCivilStatusFilter('');
    setCategoryFilter('');
    setPage(0);
  };

  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode);
    try { window.localStorage.setItem(VIEW_MODE_KEY, mode); } catch { /* ignore */ }
  };

  const toggleHousehold = (id: number) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) { next.delete(id); } else { next.add(id); }
      return next;
    });
  };

  const expandAllHouseholds = () => { setExpandedIds(new Set(households.map((h) => h.household_id))); };
  const collapseAllHouseholds = () => { setExpandedIds(new Set()); };
  const isHouseholdExpanded = (id: number) => search !== '' || expandedIds.has(id);

  const handleExportHouseholds = async () => {
    if (!supabase || exporting) return;
    setExporting(true);
    try {
      const groups: HouseholdGroup[] = [];
      for (let page = 0; ; page++) {
        const { data, error } = await supabase.rpc('search_households_with_residents', {
          p_search: search, p_page: page, p_page_size: 100, p_sitio: activeSitio,
        });
        if (error || !data || data.total !== totalHouseholds || !data.data.length) {
          setLoadError('The household directory changed or could not be exported.');
          return;
        }
        groups.push(...data.data);
        if (groups.length >= data.total) break;
      }
      const rows: Record<string, string | number>[] = [];
      for (const h of groups) {
        const base = { Household: h.household_code, Purok: h.purok ?? '', Sitio: h.sitio ?? '' };
        if (h.residents.length === 0) {
          rows.push({ ...base, Member: '', Age: '', Sex: '', 'Civil Status': '', Occupation: '', Category: '' });
          continue;
        }
        for (const r of h.residents) {
          rows.push({
            ...base,
            Member: [r.last_name, r.first_name].filter(Boolean).join(', '),
            Age: r.age ?? '',
            Sex: r.sex === 'M' ? 'Male' : r.sex === 'F' ? 'Female' : r.sex ?? '',
            'Civil Status': r.civil_status ?? '',
            Occupation: r.occupation ?? '',
            Category: r.category ?? '',
          });
        }
      }
      if (rows.length === 0) return;

      const XLSX = await import('xlsx');
      const ws = XLSX.utils.json_to_sheet(rows);
      ws['!cols'] = [{ wch: 12 }, { wch: 8 }, { wch: 16 }, { wch: 26 }, { wch: 6 }, { wch: 10 }, { wch: 14 }, { wch: 20 }, { wch: 14 }];
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'By Household');
      const sitioSlug = activeSitio ? activeSitio.toLowerCase().replace(/[^a-z0-9]+/g, '-') : 'all';
      const dateSlug = new Date().toISOString().slice(0, 10);
      XLSX.writeFile(wb, `households-${sitioSlug}-${dateSlug}.xlsx`);
    } finally {
      setExporting(false);
    }
  };

  const handleExportHousehold = async (h: HouseholdGroup) => {
    if (exportingHousehold !== null) return;
    setExportingHousehold(h.household_id);
    try {
      const XLSX = await import('xlsx');
      const rows: (string | number)[][] = [
        ['Household Code:', h.household_code],
        ['Purok:', h.purok ?? '—'],
        ['Sitio:', h.sitio ?? '—'],
        ['Total Members:', h.member_count],
        [],
        ['Member', 'Age', 'Sex', 'Civil Status', 'Occupation', 'Category'],
      ];
      if (h.residents.length === 0) {
        rows.push(['— no residents recorded —', '', '', '', '', '']);
      } else {
        for (const r of h.residents) {
          rows.push([
            [r.last_name, r.first_name].filter(Boolean).join(', '),
            r.age ?? '',
            r.sex === 'M' ? 'Male' : r.sex === 'F' ? 'Female' : r.sex ?? '',
            r.civil_status ?? '',
            r.occupation ?? '',
            r.category ?? '',
          ]);
        }
      }

      const ws = XLSX.utils.aoa_to_sheet(rows);
      ws['!cols'] = [{ wch: 26 }, { wch: 6 }, { wch: 10 }, { wch: 14 }, { wch: 20 }, { wch: 14 }];
      const wb = XLSX.utils.book_new();
      const sheetName = h.household_code.replace(/[[\]:*?/\\]/g, '-').slice(0, 31) || 'Household';
      XLSX.utils.book_append_sheet(wb, ws, sheetName);
      const codeSlug = h.household_code.replace(/[^a-zA-Z0-9]+/g, '-');
      const dateSlug = new Date().toISOString().slice(0, 10);
      XLSX.writeFile(wb, `household-${codeSlug}-${dateSlug}.xlsx`);
    } finally {
      setExportingHousehold(null);
    }
  };

  const totalPages = Math.ceil(totalResidents / PAGE_SIZE);
  const totalHouseholdPages = Math.ceil(totalHouseholds / HOUSEHOLD_PAGE_SIZE);
  const hasDirectoryFilters = ageFilter !== '' || sexFilter !== '' || civilStatusFilter !== '' || categoryFilter !== '';

  return (
    <AdminPageShell title="Population">
      {loadError && <p role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-800">
        {loadError} <button type="button" className="underline" onClick={() => window.location.reload()}>Retry</button>
      </p>}
      <div className="grid min-w-0 gap-6">
        {/* Sitio Filter Pills */}
        {sitios.length > 0 ? (
          <div className="-mb-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleSitioClick('')}
              className={`rounded-xl px-4 py-1.5 text-xs font-black uppercase tracking-wider transition-colors ${
                activeSitio === '' ? 'bg-emerald-600 text-white shadow-sm' : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              All
            </button>
            {sitios.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => handleSitioClick(s)}
                className={`rounded-xl px-4 py-1.5 text-xs font-black uppercase tracking-wider transition-colors ${
                  activeSitio === s ? 'bg-emerald-600 text-white shadow-sm' : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        ) : null}

        {/* Key Stats */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <PopulationCard icon={<UsersIcon />} label="Total Population" value={stats?.total ?? 0} color="emerald" />
          <PopulationCard icon={<HomeIcon />} label="Households" value={stats?.household_count ?? 0} color="blue" />
          <PopulationCard icon={<MaleIcon />} label="Male" value={stats?.male ?? 0} color="sky" sub={stats && stats.total > 0 ? `${((stats.male / stats.total) * 100).toFixed(1)}%` : undefined} />
          <PopulationCard icon={<FemaleIcon />} label="Female" value={stats?.female ?? 0} color="rose" sub={stats && stats.total > 0 ? `${((stats.female / stats.total) * 100).toFixed(1)}%` : undefined} />
          <PopulationCard icon={<SeniorIcon />} label="Senior Citizens" value={stats?.senior ?? 0} color="purple" />
          <PopulationCard icon={<ChildIcon />} label="Children (0–17)" value={stats?.children ?? 0} color="amber" />
        </div>

        {/* Gender + Employment charts */}
        <div className="grid min-w-0 gap-6 lg:grid-cols-2">
          <GenderChart male={stats?.male ?? 0} female={stats?.female ?? 0} total={stats?.total ?? 0} />
          <EmploymentChart employed={stats?.employed ?? 0} unemployed={stats?.unemployed ?? 0} students={stats?.student ?? 0} />
        </div>

        {/* Age Groups */}
        <div>
          <p className="mb-3 text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">Age Groups</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <AgeGroupCard label="Children (0–17)" count={stats?.children ?? 0} total={stats?.total ?? 0} color="bg-amber-500" />
            <AgeGroupCard label="Adults (18–59)" count={stats?.adult ?? 0} total={stats?.total ?? 0} color="bg-blue-500" />
            <AgeGroupCard label="Senior (60+)" count={stats?.senior ?? 0} total={stats?.total ?? 0} color="bg-purple-500" />
            {stats && stats.unknown_age > 0 ? <AgeGroupCard label="Unknown Age" count={stats.unknown_age} total={stats.total} color="bg-slate-400" /> : null}
          </div>
        </div>

        {/* Special Groups */}
        <div>
          <p className="mb-3 text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">Special Groups</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <SpecialGroupCard icon={<SeniorIcon />} label="Senior Citizens" count={stats?.senior ?? 0} color="purple" />
            <SpecialGroupCard icon={<PwdIcon />} label="PWDs" count={stats?.pwd ?? 0} color="red" />
            <SpecialGroupCard icon={<SoloIcon />} label="Solo Parents" count={stats?.solo_parent ?? 0} color="teal" />
            <SpecialGroupCard icon={<VoteIcon />} label="Registered Voters (18+)" count={stats?.voter ?? 0} color="indigo" />
          </div>
        </div>

        {/* Civil Status */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <PopulationCard icon={<RingIcon />} label="Single" value={stats?.single ?? 0} color="sky" />
          <PopulationCard icon={<RingIcon />} label="Married" value={stats?.married ?? 0} color="rose" />
          <PopulationCard icon={<PersonIcon />} label="Employed" value={stats?.employed ?? 0} color="emerald" />
          <PopulationCard icon={<PersonIcon />} label="Unemployed" value={stats?.unemployed ?? 0} color="amber" />
        </div>

        {/* Per-Purok Table */}
        <div className="min-w-0">
          <p className="mb-3 text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">Population by Purok</p>
          {purokData.length === 0 && !loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No data for this sitio.
            </div>
          ) : (
            <PopulationTable data={purokData} loading={loading} />
          )}
        </div>

        {/* Resident Directory */}
        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">
              Resident Directory
              <span className="ml-2 font-bold text-slate-900">
                {viewMode === 'flat' ? `${totalResidents.toLocaleString()} total` : `${totalHouseholds.toLocaleString()} households`}
              </span>
            </p>
            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
              <div className="flex overflow-hidden rounded-xl border border-slate-200 bg-white">
                <button
                  type="button"
                  onClick={() => { handleViewModeChange('flat'); }}
                  className={`px-3 py-2 text-xs font-black uppercase tracking-wider transition-colors ${viewMode === 'flat' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                >
                  Flat List
                </button>
                <button
                  type="button"
                  onClick={() => { handleViewModeChange('household'); }}
                  className={`px-3 py-2 text-xs font-black uppercase tracking-wider transition-colors ${viewMode === 'household' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                >
                  By Household
                </button>
              </div>
              <div className="flex w-full gap-2 sm:w-auto">
                <input
                  type="text"
                  placeholder={viewMode === 'flat' ? 'Search name, purok, category…' : 'Search name, code, purok…'}
                  value={searchInput}
                  maxLength={150}
                  onChange={(e) => { setSearchInput(e.target.value); }}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleSearch(); }}
                  className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-900 placeholder-slate-400 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 sm:w-56 sm:flex-none"
                />
                <button type="button" onClick={handleSearch} className="shrink-0 rounded-xl bg-emerald-600 px-4 text-xs font-black uppercase tracking-wider text-white transition-colors hover:bg-emerald-700">
                  Search
                </button>
              </div>
              {viewMode === 'household' ? (
                <button
                  type="button"
                  onClick={() => { void handleExportHouseholds(); }}
                  disabled={exporting || totalHouseholds === 0}
                  className="flex items-center gap-1.5 rounded-xl border border-emerald-600 px-4 py-2 text-xs font-black uppercase tracking-wider text-emerald-700 transition-colors hover:bg-emerald-50 disabled:opacity-40"
                >
                  <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path d="M12 3v12m0 0 4-4m-4 4-4-4M4 21h16" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  {exporting ? 'Exporting…' : 'Export'}
                </button>
              ) : null}
            </div>
          </div>

          {viewMode === 'flat' ? (
            <>
              <div className="mb-3 flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
                <span className="px-1 text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">Filter</span>
                <select
                  value={ageFilter}
                  onChange={(e) => { setAgeFilter(e.target.value); setPage(0); }}
                  className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-black uppercase tracking-wider text-slate-700 outline-none transition-colors hover:bg-slate-100 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/20"
                >
                  <option value="">All Ages</option>
                  <option value="children">Children (0-17)</option>
                  <option value="adult">Adults (18-59)</option>
                  <option value="senior">Senior (60+)</option>
                  <option value="unknown">Unknown Age</option>
                </select>
                <select
                  value={sexFilter}
                  onChange={(e) => { setSexFilter(e.target.value); setPage(0); }}
                  className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-black uppercase tracking-wider text-slate-700 outline-none transition-colors hover:bg-slate-100 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/20"
                >
                  <option value="">All Sex</option>
                  <option value="M">Male</option>
                  <option value="F">Female</option>
                </select>
                <select
                  value={civilStatusFilter}
                  onChange={(e) => { setCivilStatusFilter(e.target.value); setPage(0); }}
                  className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-black uppercase tracking-wider text-slate-700 outline-none transition-colors hover:bg-slate-100 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/20"
                >
                  <option value="">All Civil Status</option>
                  <option value="SINGLE">Single</option>
                  <option value="MARRIED">Married</option>
                  <option value="WIDOWED">Widowed</option>
                  <option value="SEPARATED">Separated</option>
                </select>
                <select
                  value={categoryFilter}
                  onChange={(e) => { setCategoryFilter(e.target.value); setPage(0); }}
                  className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-black uppercase tracking-wider text-slate-700 outline-none transition-colors hover:bg-slate-100 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/20"
                >
                  <option value="">All Categories</option>
                  <option value="EMPLOYED">Employed</option>
                  <option value="UNEMPLOYED">Unemployed</option>
                  <option value="STUDENT">Student</option>
                  <option value="PWD">PWD</option>
                  <option value="SOLO PARENT">Solo Parent</option>
                </select>
                {hasDirectoryFilters ? (
                  <button
                    type="button"
                    onClick={clearDirectoryFilters}
                    className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-black uppercase tracking-wider text-slate-500 transition-colors hover:bg-slate-100"
                  >
                    Clear
                  </button>
                ) : null}
              </div>
              {residents.length === 0 && !loading ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                  No residents found.
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">
                          <th className="px-2 py-3 sm:px-4">Name</th>
                          <th className="px-2 py-3 sm:px-4">Age</th>
                          <th className="px-2 py-3 sm:px-4">Sex</th>
                          <th className="hidden sm:table-cell px-2 py-3 sm:px-4">Civil Status</th>
                          <th className="hidden md:table-cell px-2 py-3 sm:px-4">Occupation</th>
                          <th className="hidden md:table-cell px-2 py-3 sm:px-4">Category</th>
                          <th className="px-2 py-3 sm:px-4">Purok</th>
                          <th className="hidden lg:table-cell px-2 py-3 sm:px-4">Sitio</th>
                        </tr>
                      </thead>
                      <tbody>
                        {residents.map((r) => (
                          <tr key={r.id} className="border-b border-slate-100 transition-colors hover:bg-slate-50">
                            <td className="px-2 py-2.5 font-bold text-slate-900 sm:px-4">{r.last_name ?? ''}, {r.first_name ?? ''}</td>
                            <td className="px-2 py-2.5 text-slate-700 sm:px-4">{r.age !== null ? r.age : '—'}</td>
                            <td className="px-2 py-2.5 text-slate-700 sm:px-4">{r.sex === 'M' ? 'Male' : r.sex === 'F' ? 'Female' : r.sex ?? '—'}</td>
                            <td className="hidden sm:table-cell px-2 py-2.5 text-slate-700 sm:px-4">{r.civil_status ?? '—'}</td>
                            <td className="hidden md:table-cell px-2 py-2.5 text-slate-700 sm:px-4">{r.occupation ?? '—'}</td>
                            <td className="hidden md:table-cell px-2 py-2.5 text-slate-700 sm:px-4">{r.category ?? '—'}</td>
                            <td className="px-2 py-2.5 text-slate-700 sm:px-4">{r.purok ?? '—'}</td>
                            <td className="hidden lg:table-cell px-2 py-2.5 text-slate-700 sm:px-4">{r.sitio ?? '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination */}
                  {totalPages > 1 ? (
                    <div className="mt-3 flex items-center justify-between">
                      <p className="text-xs text-slate-500">
                        Page {page + 1} of {totalPages}
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={page === 0}
                          onClick={() => { setPage((p) => p - 1); }}
                          className="rounded-xl border border-slate-200 px-4 py-1.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-30"
                        >
                          Previous
                        </button>
                        <button
                          type="button"
                          disabled={page >= totalPages - 1}
                          onClick={() => { setPage((p) => p + 1); }}
                          className="rounded-xl border border-slate-200 px-4 py-1.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-30"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  ) : null}
                </>
              )}
            </>
          ) : (
            <>
              {householdsLoading && households.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                  Loading households…
                </div>
              ) : households.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                  No households found.
                </div>
              ) : (
                <>
                  <div className="mb-2 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={expandAllHouseholds}
                      className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-black uppercase tracking-wider text-slate-500 transition-colors hover:bg-slate-100"
                    >
                      Expand all
                    </button>
                    <button
                      type="button"
                      onClick={collapseAllHouseholds}
                      className="rounded-full border border-slate-200 px-3 py-1.5 text-xs font-black uppercase tracking-wider text-slate-500 transition-colors hover:bg-slate-100"
                    >
                      Collapse all
                    </button>
                  </div>
                  <div className="grid gap-2">
                    {households.map((h) => {
                      const expanded = isHouseholdExpanded(h.household_id);
                      return (
                        <div key={h.household_id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                          <div
                            role="button"
                            tabIndex={0}
                            onClick={() => { toggleHousehold(h.household_id); }}
                            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleHousehold(h.household_id); } }}
                            className="flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-3 text-left transition-colors hover:bg-slate-50 sm:px-4"
                          >
                            <div className="min-w-0 flex-1">
                              <span className="text-sm font-black text-slate-900">{h.household_code}</span>
                              <p className="text-xs font-bold text-slate-500">Purok {h.purok ?? '—'} · Sitio {h.sitio ?? '—'}</p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                              <button
                                type="button"
                                title="Download household"
                                disabled={exportingHousehold === h.household_id}
                                onClick={(e) => { e.stopPropagation(); void handleExportHousehold(h); }}
                                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-40"
                              >
                                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                                  <path d="M12 3v12m0 0 4-4m-4 4-4-4M4 21h16" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                              </button>
                              <span className="rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-black uppercase tracking-wider text-emerald-700 sm:px-2.5 sm:text-[11px]">
                                {h.member_count} {h.member_count === 1 ? 'member' : 'members'}
                              </span>
                              <svg className={`h-4 w-4 text-slate-400 transition-transform ${expanded ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                                <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                              </svg>
                            </div>
                          </div>
                          {expanded ? (
                            <div className="border-t border-slate-100">
                              {h.residents.length === 0 ? (
                                <p className="px-4 py-3 text-sm text-slate-500">No residents recorded in this household.</p>
                              ) : (
                                <div className="overflow-x-auto">
                                  <table className="w-full text-left text-sm">
                                    <thead>
                                      <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">
                                        <th className="px-2 py-2.5 sm:px-4">Name</th>
                                        <th className="px-2 py-2.5 sm:px-4">Age</th>
                                        <th className="px-2 py-2.5 sm:px-4">Sex</th>
                                        <th className="hidden sm:table-cell px-2 py-2.5 sm:px-4">Civil Status</th>
                                        <th className="hidden md:table-cell px-2 py-2.5 sm:px-4">Occupation</th>
                                        <th className="hidden md:table-cell px-2 py-2.5 sm:px-4">Category</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {h.residents.map((r) => (
                                        <tr key={r.id} className="border-b border-slate-100 transition-colors last:border-0 hover:bg-slate-50">
                                          <td className="px-2 py-2.5 font-bold text-slate-900 sm:px-4">{r.last_name ?? ''}, {r.first_name ?? ''}</td>
                                          <td className="px-2 py-2.5 text-slate-700 sm:px-4">{r.age !== null ? r.age : '—'}</td>
                                          <td className="px-2 py-2.5 text-slate-700 sm:px-4">{r.sex === 'M' ? 'Male' : r.sex === 'F' ? 'Female' : r.sex ?? '—'}</td>
                                          <td className="hidden sm:table-cell px-2 py-2.5 text-slate-700 sm:px-4">{r.civil_status ?? '—'}</td>
                                          <td className="hidden md:table-cell px-2 py-2.5 text-slate-700 sm:px-4">{r.occupation ?? '—'}</td>
                                          <td className="hidden md:table-cell px-2 py-2.5 text-slate-700 sm:px-4">{r.category ?? '—'}</td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              )}
                            </div>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>

                  {/* Household pagination */}
                  {totalHouseholdPages > 1 ? (
                    <div className="mt-3 flex items-center justify-between">
                      <p className="text-xs text-slate-500">
                        Page {householdPage + 1} of {totalHouseholdPages}
                      </p>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={householdPage === 0}
                          onClick={() => { setHouseholdPage((p) => p - 1); }}
                          className="rounded-xl border border-slate-200 px-4 py-1.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-30"
                        >
                          Previous
                        </button>
                        <button
                          type="button"
                          disabled={householdPage >= totalHouseholdPages - 1}
                          onClick={() => { setHouseholdPage((p) => p + 1); }}
                          className="rounded-xl border border-slate-200 px-4 py-1.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-30"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  ) : null}
                </>
              )}
            </>
          )}
        </div>
      </div>
    </AdminPageShell>
  );
}

function UsersIcon() { return <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M12 4.354a4 4 0 1 0 0 5.292M15 21H3v-1a6 6 0 0 1 12 0v1Zm0 0h6v-1a6 6 0 0 0-9-5.197M13 7a4 4 0 1 0-8 0 4 4 0 0 0 8 0Z" strokeLinecap="round" strokeLinejoin="round"/></svg>; }
function HomeIcon() { return <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M3 12 12 3l9 9m-2 9v-7M9 21v-6a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v6" strokeLinecap="round" strokeLinejoin="round"/></svg>; }
function MaleIcon() { return <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><circle cx="10" cy="14" r="5"/><path d="M19 5 14 10m5 0V5h-5" strokeLinecap="round" strokeLinejoin="round"/></svg>; }
function FemaleIcon() { return <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="10" r="5"/><path d="M12 15v6m-3-3h6" strokeLinecap="round" strokeLinejoin="round"/></svg>; }
function SeniorIcon() { return <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 7a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0 0 3 3m-6 0 3-3" strokeLinecap="round" strokeLinejoin="round"/></svg>; }
function ChildIcon() { return <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="8" r="4"/><path d="M8 21v-5a4 4 0 0 1 8 0v5" strokeLinecap="round" strokeLinejoin="round"/></svg>; }
function PwdIcon() { return <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M12 12a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm0 0v4m-3 3h6" strokeLinecap="round" strokeLinejoin="round"/></svg>; }
function SoloIcon() { return <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 1 0-8 0 4 4 0 0 0 8 0ZM2 21v-1a6 6 0 0 1 12 0v1" strokeLinecap="round" strokeLinejoin="round"/></svg>; }
function VoteIcon() { return <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M9 12 11 14 15 10M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" strokeLinecap="round" strokeLinejoin="round"/></svg>; }
function RingIcon() { return <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 3" strokeLinecap="round" strokeLinejoin="round"/></svg>; }
function PersonIcon() { return <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm0 0 3 3m0 0 3-3m-3 3V2" strokeLinecap="round" strokeLinejoin="round"/></svg>; }
