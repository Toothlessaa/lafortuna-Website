import { useCallback, useEffect, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';
import type { PurokActivity, PurokAttendance, PurokMember } from '../types';

export default function PurokAttendance() {
  const [activities, setActivities] = useState<PurokActivity[]>([]);
  const [selectedActivityId, setSelectedActivityId] = useState('');
  const [purok, setPurok] = useState('');
  const [isLeader, setIsLeader] = useState(false);
  const [members, setMembers] = useState<PurokMember[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<PurokAttendance[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!supabase) return;
    async function init() {
      const { data: session } = await supabase!.auth.getSession();
      if (!session.session) return;
      const userEmail = session.session.user.email ?? '';
      const { data: admin } = await supabase!
        .from('admin_users')
        .select('role, purok')
        .or(`user_id.eq.${session.session.user.id},email.eq.${userEmail}`)
        .maybeSingle();
      if (admin?.role === 'purok_leader' && admin.purok) {
        setPurok(admin.purok);
        setIsLeader(true);
      }
      await loadActivities(admin?.purok || undefined);
    }
    void init();
  }, []);

  useRealtime('purok_activities', useCallback(() => { void loadActivities(); }, []));
  useRealtime('purok_members', useCallback(() => { if (purok) void loadMembers(); }, [purok]));
  useRealtime('purok_attendance', useCallback(() => { if (selectedActivityId) void loadAttendance(); }, [selectedActivityId]));

  async function loadActivities(purokFilter?: string) {
    if (!supabase) return;
    let query = supabase.from('purok_activities').select('*').order('activity_date', { ascending: false });
    if (purokFilter) query = query.eq('purok', purokFilter);
    const { data, error: fetchError } = await query;
    if (fetchError) setError(fetchError.message);
    setActivities((data ?? []) as PurokActivity[]);
  }

  async function loadMembers() {
    if (!supabase || !purok.trim()) return;
    setLoading(true);
    const { data, error: fetchError } = await supabase
      .from('purok_members')
      .select('*')
      .eq('purok', purok.trim())
      .eq('is_active', true)
      .order('full_name');
    if (fetchError) setError(fetchError.message);
    setMembers((data ?? []) as PurokMember[]);
    setLoading(false);
  }

  async function loadAttendance() {
    if (!supabase || !selectedActivityId) return;
    const { data, error: fetchError } = await supabase
      .from('purok_attendance')
      .select('*')
      .eq('activity_id', selectedActivityId);
    if (fetchError) setError(fetchError.message);
    setAttendanceRecords((data ?? []) as PurokAttendance[]);
  }

  useEffect(() => {
    if (purok.trim()) void loadMembers();
  }, [purok]);

  useEffect(() => {
    if (selectedActivityId) void loadAttendance();
  }, [selectedActivityId]);

  function getAttendance(memberId: string): PurokAttendance | undefined {
    return attendanceRecords.find((r) => r.member_id === memberId);
  }

  async function setAttendance(memberId: string, attended: boolean) {
    if (!supabase || !selectedActivityId) return;
    setSaving(memberId);
    const existing = getAttendance(memberId);

    if (existing) {
      const { error: updateError } = await supabase
        .from('purok_attendance')
        .update({ attended })
        .eq('id', existing.id);
      if (updateError) { setError(updateError.message); setSaving(null); return; }
      setAttendanceRecords((prev) => prev.map((r) => r.id === existing.id ? { ...r, attended } : r));
    } else {
      const { error: insertError } = await supabase
        .from('purok_attendance')
        .insert({ member_id: memberId, activity_id: selectedActivityId, attended });
      if (insertError) { setError(insertError.message); setSaving(null); return; }
      await loadAttendance();
    }

    setSaving(null);
  }

  const attendedCount = members.filter((m) => getAttendance(m.id)?.attended).length;
  const missedCount = members.filter((m) => {
    const rec = getAttendance(m.id);
    return rec && !rec.attended;
  }).length;
  const noRecordCount = members.length - attendedCount - missedCount;
  const signedCount = noRecordCount > 0 ? 0 : attendedCount;

  const selectedActivity = activities.find((a) => a.id === selectedActivityId);
  const showSheet = selectedActivityId && purok.trim() && !loading;

  function getAttendanceStatus(activity: PurokActivity): { label: string; color: string; canEdit: boolean } {
    const now = new Date();
    const startTime = activity.time_start || '08:00';
    const endTime = activity.time_end || '11:00';

    const activityStart = new Date(`${activity.activity_date}T${startTime}`);
    const activityEnd = new Date(`${activity.activity_date}T${endTime}`);

    // Handle overnight activities (end time is before start time = crosses midnight)
    if (endTime < startTime) {
      activityEnd.setDate(activityEnd.getDate() + 1);
    }

    if (now < activityStart) {
      const mins = Math.ceil((activityStart.getTime() - now.getTime()) / 60000);
      if (mins >= 60) {
        const hours = Math.floor(mins / 60);
        return { label: `Opens in ${hours}h ${mins % 60}m`, color: 'bg-amber-100 text-amber-800', canEdit: false };
      }
      return { label: `Opens in ${mins} min`, color: 'bg-amber-100 text-amber-800', canEdit: false };
    }
    if (now > activityEnd) {
      return { label: 'Closed', color: 'bg-red-100 text-red-800', canEdit: false };
    }
    return { label: 'Open — Mark attendance', color: 'bg-emerald-100 text-emerald-800', canEdit: true };
  }

  const attendanceStatus = selectedActivity ? getAttendanceStatus(selectedActivity) : null;

  return (
    <AdminPageShell title="Purok Attendance">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}

      <section className="card grid gap-6">
        <div>
          <h2 className="text-xl font-black">Attendance Sheet</h2>
          <p className="mt-1 text-sm text-slate-600">
            {isLeader
              ? `You are marking attendance for ${purok}. Select an activity below to load the attendance sheet.`
              : 'Select an activity and purok to load the attendance sheet.'}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1 text-xs font-black uppercase tracking-[0.16em] text-slate-500">
            <span>Activity</span>
            <select
              value={selectedActivityId}
              onChange={(e) => setSelectedActivityId(e.target.value)}
              className="input py-2 text-sm normal-case tracking-normal"
            >
              <option value="">-- Select activity --</option>
              {activities.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title} — {new Date(a.activity_date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                </option>
              ))}
            </select>
          </label>

          <label className="grid gap-1 text-xs font-black uppercase tracking-[0.16em] text-slate-500">
            <span>Purok {isLeader ? <span className="text-emerald-600">(auto)</span> : null}</span>
            <input
              type="text"
              value={purok}
              onChange={(e) => setPurok(e.target.value)}
              placeholder="e.g. Purok 1"
              className="input py-2 text-sm normal-case tracking-normal"
              disabled={isLeader}
              list={isLeader ? undefined : 'purok-list'}
            />
            {isLeader ? null : (
              <datalist id="purok-list">
                {[...new Set(activities.map((a) => a.purok).filter(Boolean))].map((p) => (
                  <option key={p} value={p} />
                ))}
              </datalist>
            )}
          </label>
        </div>

        {loading && selectedActivityId && purok.trim() ? (
          <LoadingSpinner label="Loading attendance sheet" />
        ) : !showSheet ? (
          <p className="rounded-lg bg-amber-50 p-4 text-sm font-bold text-amber-800">
            {!selectedActivityId && !purok.trim()
              ? 'Select an activity and enter a purok to view the attendance sheet.'
              : !selectedActivityId ? 'Select an activity.' : !purok.trim() ? 'Enter a purok.' : ''}
          </p>
        ) : members.length === 0 ? (
          <p className="rounded-lg bg-amber-50 p-4 text-sm font-bold text-amber-800">
            No active members found in {purok.trim()}.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            {/* Sheet Header */}
            {selectedActivity && attendanceStatus ? (
              <div className="border-b border-slate-200 bg-slate-50 p-4 sm:p-5">
                <div className="grid gap-2 sm:flex sm:items-center sm:justify-between">
                  <div>
                    <p className="text-lg font-black text-slate-900">{selectedActivity.title}</p>
                    <p className="text-sm text-slate-600">
                      {selectedActivity.activity_type === 'meeting' ? 'Meeting' : 'Clean-Up Drive'} — {new Date(selectedActivity.activity_date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                    </p>
                    <p className="text-xs text-slate-500">Attendance: {selectedActivity.time_start?.slice(0, 5)} — {selectedActivity.time_end?.slice(0, 5)}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-sm">
                    <span className={`rounded-full px-3 py-1 font-bold ${attendanceStatus.color}`}>{attendanceStatus.label}</span>
                    <span className="rounded-full bg-sky-100 px-3 py-1 font-bold text-sky-800">{selectedActivity.purok}</span>
                    <span className="rounded-full bg-amber-100 px-3 py-1 font-bold text-amber-800">Penalty: ₱{selectedActivity.penalty_amount}</span>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-3 text-center text-xs font-bold">
                  <div className="rounded-lg bg-emerald-100 p-2 text-emerald-800">
                    <p className="text-lg font-black">{attendedCount}</p>
                    <p>Present</p>
                  </div>
                  <div className="rounded-lg bg-red-100 p-2 text-red-800">
                    <p className="text-lg font-black">{missedCount}</p>
                    <p>Absent</p>
                  </div>
                  <div className="rounded-lg bg-slate-100 p-2 text-slate-800">
                    <p className="text-lg font-black">{members.length}</p>
                    <p>Total Members</p>
                  </div>
                </div>
              </div>
            ) : null}

            {/* Attendance Table */}
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-100 text-xs font-black uppercase tracking-[0.1em] text-slate-600">
                  <th className="w-12 px-4 py-3 text-center">#</th>
                  <th className="px-4 py-3">Member Name</th>
                  <th className="hidden px-4 py-3 sm:table-cell">Contact</th>
                  <th className="px-4 py-3 text-center">Attendance</th>
                  <th className="px-4 py-3 text-center">Penalty</th>
                  <th className="w-24 px-4 py-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {members.map((member, index) => {
                  const record = getAttendance(member.id);
                  const isAttended = record?.attended ?? false;
                  const isSaving = saving === member.id;
                  const hasRecord = Boolean(record);
                  const penaltyDue = hasRecord && !isAttended && !record?.penalty_paid;

                  return (
                    <tr key={member.id} className={`transition-colors duration-150 hover:bg-sky-50/50 ${isAttended ? 'bg-emerald-50/30' : ''}`}>
                      <td className="px-4 py-3 text-center font-mono text-xs text-slate-400">{index + 1}</td>
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">{member.full_name}</p>
                      </td>
                      <td className="hidden px-4 py-3 text-slate-600 sm:table-cell">
                        {member.contact_number || <span className="text-slate-300">—</span>}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {hasRecord ? (
                          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                            isAttended ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                          }`}>
                            <span className={`h-2 w-2 rounded-full ${isAttended ? 'bg-emerald-500' : 'bg-red-500'}`} />
                            {isAttended ? 'Present' : 'Absent'}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">Not marked</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {penaltyDue ? (
                          <span className="inline-flex rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
                            ₱{selectedActivity?.penalty_amount ?? 50}
                          </span>
                        ) : hasRecord && !isAttended && record?.penalty_paid ? (
                          <span className="inline-flex rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">Paid</span>
                        ) : (
                          <span className="text-xs text-slate-300">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {isSaving ? (
                            <span className="inline-flex h-8 w-16 items-center justify-center">
                              <span className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
                            </span>
                          ) : !attendanceStatus?.canEdit ? (
                            <span className="inline-flex h-8 items-center rounded-lg bg-slate-100 px-3 text-xs font-bold text-slate-400">
                              Locked
                            </span>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => setAttendance(member.id, true)}
                                className={`inline-flex min-h-8 items-center justify-center rounded-lg px-3 py-1.5 text-xs font-bold transition-all duration-150 ${
                                  isAttended
                                    ? 'bg-emerald-600 text-white ring-2 ring-emerald-300'
                                    : 'bg-white text-slate-600 ring-1 ring-slate-300 hover:bg-emerald-50 hover:text-emerald-700 hover:ring-emerald-300'
                                }`}
                              >
                                Present
                              </button>
                              <button
                                type="button"
                                onClick={() => setAttendance(member.id, false)}
                                className={`inline-flex min-h-8 items-center justify-center rounded-lg px-3 py-1.5 text-xs font-bold transition-all duration-150 ${
                                  hasRecord && !isAttended
                                    ? 'bg-red-600 text-white ring-2 ring-red-300'
                                    : 'bg-white text-slate-600 ring-1 ring-slate-300 hover:bg-red-50 hover:text-red-700 hover:ring-red-300'
                                }`}
                              >
                                Absent
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Sheet Footer */}
            <div className="border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p>
                  Prepared by: <span className="font-bold text-slate-800">{isLeader ? `${purok} Leader` : 'Admin'}</span>
                </p>
                <p>
                  Date: <span className="font-bold text-slate-800">{new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                </p>
              </div>
            </div>
          </div>
        )}
      </section>
    </AdminPageShell>
  );
}
