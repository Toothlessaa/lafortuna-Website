import { FormEvent, useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import SectionHeader from '../components/SectionHeader';
import LoadingSpinner from '../components/LoadingSpinner';
import { penaltyPaymentsBucket, supabase } from '../lib/supabaseClient';
import { PAYMENT_METHODS } from '../data';
import Icon from '../components/Icon';
import type { PurokMember, PurokClearance, PurokAttendance, PurokActivity } from '../types';

type AttendanceWithActivity = PurokAttendance & { purok_activities: PurokActivity };

const GCASH = PAYMENT_METHODS['gcash'];
const PUROK_OPTIONS = ['Purok 1', 'Purok 2', 'Purok 3', 'Purok 4', 'Purok 5', 'Purok 6', 'Purok 7', 'Purok 8', 'Purok 9', 'Purok 10', 'Other'];

export default function CheckCompliance() {
  const [fullName, setFullName] = useState('');
  const [purok, setPurok] = useState('');
  const [purokCustom, setPurokCustom] = useState('');
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState('');
  const [member, setMember] = useState<PurokMember | null>(null);
  const [clearance, setClearance] = useState<PurokClearance | null>(null);
  const [attendance, setAttendance] = useState<AttendanceWithActivity[]>([]);
  const [noRecord, setNoRecord] = useState(false);
  const [payingPenalty, setPayingPenalty] = useState<string | null>(null);
  const [payingAll, setPayingAll] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [live, setLive] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const memberIdRef = useRef<string | null>(null);

  async function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setSearching(true);
    setError('');
    setMember(null);
    setClearance(null);
    setAttendance([]);
    setNoRecord(false);
    setPayingPenalty(null);
    setPayingAll(false);

    const trimmedName = fullName.trim();
    const trimmedPurok = purok.trim();
    if (!trimmedName || !trimmedPurok) {
      setError('Please enter both your full name and purok.');
      setSearching(false);
      return;
    }

    const { data: members, error: memberError } = await supabase
      .from('purok_members')
      .select('*')
      .ilike('full_name', `%${trimmedName}%`)
      .eq('purok', trimmedPurok)
      .limit(5);

    if (memberError) {
      setError(memberError.message);
      setSearching(false);
      return;
    }

    if (!members || members.length === 0) {
      setNoRecord(true);
      setSearching(false);
      return;
    }

    const found = members[0] as PurokMember;
    setMember(found);
    memberIdRef.current = found.id;
    await refreshData(found.id);
    setSearching(false);
  }

  async function refreshData(memberId: string) {
    if (!supabase) return;
    const [clearanceRes, attendanceRes] = await Promise.all([
      supabase.from('purok_clearances').select('*').eq('member_id', memberId).order('created_at', { ascending: false }).limit(1),
      supabase.from('purok_attendance').select('*, purok_activities(*)').eq('member_id', memberId).order('created_at', { ascending: false }).limit(100),
    ]);
    if (clearanceRes.error) setError(clearanceRes.error.message);
    if (attendanceRes.error) setError(attendanceRes.error.message);
    setClearance((clearanceRes.data?.[0] as PurokClearance) ?? null);
    setAttendance((attendanceRes.data ?? []) as AttendanceWithActivity[]);
  }

  // Real-time updates — refresh when treasurer marks payment or issues clearance
  useEffect(() => {
    const client = supabase;
    const mId = memberIdRef.current;
    if (!client || !mId) return;

    setLive(true);
    const channel = client
      .channel(`compliance-${mId}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'purok_attendance', filter: `member_id=eq.${mId}` }, () => {
        void refreshData(mId);
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'purok_clearances', filter: `member_id=eq.${mId}` }, () => {
        void refreshData(mId);
      })
      .subscribe();

    return () => { client.removeChannel(channel); };
  }, [member?.id]);

  const unpaidPenalties = attendance.filter((a) => !a.attended && !a.penalty_paid);
  const activeClearance = clearance?.status === 'active';
  const allPaid = member && unpaidPenalties.length === 0;

  function clearanceStatus() {
    if (!clearance) return { label: 'None', icon: 'M6 18 18 6M6 6l12 12', class: 'text-slate-500 bg-slate-100' };
    if (clearance.status === 'active') return { label: 'Active', icon: 'M5 13l4 4L19 7', class: 'text-emerald-700 bg-emerald-50' };
    return { label: clearance.status.charAt(0).toUpperCase() + clearance.status.slice(1), icon: 'M12 9v4m0 4h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z', class: 'text-red-700 bg-red-50' };
  }

  async function handlePay(attendanceIds: string[]) {
    if (!supabase || !fileRef.current?.files?.[0]) return;
    setUploading(true);
    setError('');

    const file = fileRef.current.files[0];
    const ext = file.name.split('.').pop() ?? 'jpg';
    const filePath = `proof-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`;

    const { error: uploadError } = await supabase.storage.from(penaltyPaymentsBucket).upload(filePath, file);
    if (uploadError) {
      setError(uploadError.message);
      setUploading(false);
      return;
    }

    const { data: publicUrlData } = supabase.storage.from(penaltyPaymentsBucket).getPublicUrl(filePath);
    const publicUrl = publicUrlData.publicUrl;

    const { error: updateError } = await supabase
      .from('purok_attendance')
      .update({ proof_of_payment_url: publicUrl, paid_at: new Date().toISOString() })
      .in('id', attendanceIds);

    setUploading(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }

    setAttendance((prev) =>
      prev.map((a) =>
        attendanceIds.includes(a.id)
          ? { ...a, proof_of_payment_url: publicUrl, paid_at: new Date().toISOString() }
          : a,
      ),
    );
    setPayingPenalty(null);
    setPayingAll(false);
    if (fileRef.current) fileRef.current.value = '';
  }

  return (
    <section className="container-page py-8 sm:py-12">
      <SectionHeader eyebrow="Barangay" title="Check Purok Compliance" description="Enter your full name and purok to check your compliance status, view attendance records, and settle any unpaid penalties." />

      <form onSubmit={handleSearch} className="card mb-8 grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <label className="grid gap-1 text-sm font-black uppercase tracking-[0.16em] text-slate-600">
          <span>Full Name</span>
          <input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="e.g. Juan Dela Cruz"
            className="input normal-case tracking-normal"
            required
          />
        </label>
        <label className="grid gap-1 text-sm font-black uppercase tracking-[0.16em] text-slate-600">
          <span>Purok</span>
          <select
            value={PUROK_OPTIONS.includes(purok) ? purok : 'Other'}
            onChange={(e) => {
              const val = e.target.value;
              if (val === 'Other') { setPurok(''); setPurokCustom(''); }
              else { setPurok(val); setPurokCustom(''); }
            }}
            className="input normal-case tracking-normal"
            required
          >
            <option value="">Select purok...</option>
            {PUROK_OPTIONS.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
          {!PUROK_OPTIONS.includes(purok) ? (
            <input
              value={purok}
              onChange={(e) => setPurok(e.target.value)}
              placeholder="Type your purok, sitio, or area"
              className="input mt-2 py-2 text-sm normal-case tracking-normal"
              required
            />
          ) : null}
        </label>
        <button type="submit" disabled={searching} className="btn-primary min-h-11">
          {searching ? 'Searching...' : 'Search'}
        </button>
      </form>

      {error ? <p className="mb-6 rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}

      {noRecord ? (
        <div className="card grid gap-3 py-10 text-center">
          <span className="text-4xl">🔍</span>
          <p className="text-lg font-black text-slate-950">No record found</p>
          <p className="text-sm text-slate-600">Please contact your purok leader.</p>
        </div>
      ) : null}

      {searching ? <LoadingSpinner label="Searching records" /> : null}

      {member && !searching ? (
        <div className="grid gap-6">
          <div className="flex items-start justify-between gap-4">
            <div className="card flex-1">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-black text-slate-500">Member</p>
                  <p className="mt-1 text-xl font-bold text-slate-950">{member.full_name}</p>
                  <span className="mt-1 inline-flex rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-black uppercase tracking-[0.14em] text-sky-800 ring-1 ring-sky-200">{member.purok}</span>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-[10px] font-black uppercase tracking-wide text-emerald-800">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                  Live
                </span>
              </div>
            </div>
          </div>

          <div className="card grid gap-4">
            <h3 className="flex items-center gap-2 text-lg font-black text-slate-950">
              <span aria-hidden="true">✅</span> Purok Clearance
            </h3>
            <div className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-black ${clearanceStatus().class}`}>
              <Icon path={clearanceStatus().icon} className="h-4 w-4" />
              <span>{clearanceStatus().label}</span>
            </div>
            {clearance ? (
              <div className="grid gap-1 text-sm text-slate-600">
                <p><span className="font-bold text-slate-800">Number:</span> {clearance.clearance_number}</p>
                <p><span className="font-bold text-slate-800">Issued:</span> {clearance.issued_date}</p>
                <p><span className="font-bold text-slate-800">Valid until:</span> {clearance.valid_until}</p>
              </div>
            ) : null}
          </div>

          <div className="card grid gap-4">
            <h3 className="flex items-center gap-2 text-lg font-black text-slate-950">
              <span aria-hidden="true">📋</span> Attendance Record
            </h3>
            {attendance.length === 0 ? (
              <p className="text-sm text-slate-600">No activities recorded yet.</p>
            ) : (
              <div className="grid gap-3">
                {attendance.map((a) => {
                  const activity = a.purok_activities;
                  const missed = !a.attended;
                  const unpaid = missed && !a.penalty_paid;
                  return (
                    <div key={a.id} className="rounded-xl border border-[var(--border-line)] bg-[var(--surface-subtle)] p-3">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-slate-950">{activity?.title ?? 'Unknown activity'}</p>
                          <p className="text-xs text-slate-500">{activity?.activity_date ?? ''} · {activity?.activity_type ?? ''}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          {a.attended ? (
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">Attended</span>
                          ) : (
                            <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-700 ring-1 ring-red-200">Missed</span>
                          )}
                          {missed && a.penalty_paid ? (
                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 ring-1 ring-emerald-200">Penalty Paid</span>
                          ) : null}
                          {unpaid ? (
                            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700 ring-1 ring-amber-200">Unpaid Penalty</span>
                          ) : null}
                        </div>
                      </div>
                      {unpaid && activity ? (
                        <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg bg-amber-50/60 p-2">
                          <span className="text-xs font-bold text-amber-800">Penalty: ₱{activity.penalty_amount.toFixed(2)}</span>
                          {payingPenalty !== a.id ? (
                            <button
                              type="button"
                              onClick={() => { setPayingPenalty(a.id); setPayingAll(false); }}
                              className="rounded-lg bg-[var(--civic-blue)] px-3 py-1.5 text-xs font-black text-white transition-colors duration-200 hover:bg-[var(--civic-teal)]"
                            >
                              Pay via GCash
                            </button>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {unpaidPenalties.length > 0 ? (
            <div className="card grid gap-4">
              <h3 className="flex items-center gap-2 text-lg font-black text-slate-950">
                <span aria-hidden="true">💰</span> Unpaid Penalties
              </h3>
              <div className="grid gap-2">
                {unpaidPenalties.map((a) => {
                  const activity = a.purok_activities;
                  return (
                    <div key={a.id} className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50/60 p-3 text-sm">
                      <div>
                        <p className="font-bold text-slate-950">{activity?.title ?? 'Activity'}</p>
                        <p className="text-xs text-slate-600">{activity?.activity_date ?? ''} · ₱{activity?.penalty_amount.toFixed(2) ?? '0.00'}</p>
                      </div>
                      {payingPenalty !== a.id ? (
                        <button
                          type="button"
                          onClick={() => { setPayingPenalty(a.id); setPayingAll(false); }}
                          className="rounded-lg bg-[var(--civic-blue)] px-3 py-1.5 text-xs font-black text-white transition-colors duration-200 hover:bg-[var(--civic-teal)]"
                        >
                          Pay via GCash
                        </button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
              {unpaidPenalties.length > 1 && payingPenalty === null && !payingAll ? (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => { setPayingAll(true); setPayingPenalty(null); }}
                    className="inline-flex min-h-11 items-center justify-center rounded-xl bg-emerald-700 px-5 py-2 text-sm font-black text-white transition-colors duration-200 hover:bg-emerald-800"
                  >
                    Pay All ({unpaidPenalties.length})
                  </button>
                </div>
              ) : null}

              {(payingPenalty !== null || payingAll) && unpaidPenalties.length > 0 ? (
                <div className="grid gap-4 rounded-2xl border border-sky-200 bg-sky-50/70 p-4">
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 place-items-center rounded-full bg-sky-100 text-[var(--civic-blue)]">
                      <Icon path={GCASH.icon} className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-black text-[var(--civic-blue)]">Pay through {GCASH.label}</p>
                      <p className="text-xs text-slate-600">
                        {payingAll
                          ? `Total: ₱${unpaidPenalties.reduce((sum, a) => sum + (a.purok_activities?.penalty_amount ?? 0), 0).toFixed(2)}`
                          : `Amount: ₱${unpaidPenalties.find((a) => a.id === payingPenalty)?.purok_activities?.penalty_amount.toFixed(2) ?? '0.00'}`}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-lg bg-white p-3 ring-1 ring-sky-100">
                    <p className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">GCash Number</p>
                    <p className="font-mono text-base font-black text-slate-950">{GCASH.accountNumber}</p>
                  </div>

                  <div className="rounded-lg bg-white p-3 ring-1 ring-sky-100">
                    <p className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">Account Name</p>
                    <p className="font-black text-slate-950">{GCASH.accountName}</p>
                  </div>

                  <p className="text-xs leading-5 text-slate-700">{GCASH.instructions}</p>

                  <label className="grid gap-2 text-sm font-bold text-slate-800">
                    <span>Upload Proof of Payment</span>
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/*,.pdf"
                      required
                      className="input py-2 text-sm"
                    />
                  </label>

                  <div className="flex gap-3">
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={() => {
                        const ids = payingAll
                          ? unpaidPenalties.map((a) => a.id)
                          : [payingPenalty!];
                        void handlePay(ids);
                      }}
                      className="inline-flex min-h-11 items-center justify-center rounded-xl bg-emerald-700 px-5 py-2 text-sm font-black text-white transition-colors duration-200 hover:bg-emerald-800 disabled:bg-slate-400"
                    >
                      {uploading ? 'Uploading...' : 'Submit Payment'}
                    </button>
                    <button
                      type="button"
                      onClick={() => { setPayingPenalty(null); setPayingAll(false); }}
                      className="btn-secondary"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {allPaid ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
              <p className="text-3xl" aria-hidden="true">✅</p>
              <p className="mt-3 text-xl font-black text-emerald-800">
                {activeClearance ? 'You are compliant!' : 'All Penalties Paid'}
              </p>
              <p className="mt-1 text-sm text-emerald-700">
                {activeClearance
                  ? 'All penalties are paid and your purok clearance is active.'
                  : 'All penalties have been paid. The treasurer will issue your clearance shortly.'}
              </p>
              <Link
                to={`/request-document?full_name=${encodeURIComponent(member.full_name)}&purok=${encodeURIComponent(member.purok)}`}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-6 py-3 text-sm font-black text-white transition-colors duration-200 hover:bg-emerald-800"
              >
                Proceed to Request Document
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M13 7l5 5m0 0-5 5m5-5H6" /></svg>
              </Link>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
