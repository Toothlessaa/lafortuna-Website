/*
import { useCallback, useEffect, useMemo, useState } from 'react';
import AdminPageShell from '../components/AdminPageShell';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import { supabase } from '../lib/supabaseClient';
import { useRealtime } from '../lib/useRealtime';

type AttendanceWithJoins = {
  id: string;
  member_id: string;
  activity_id: string;
  attended: boolean;
  penalty_paid: boolean;
  proof_of_payment_url: string | null;
  payment_verified_at: string | null;
  paid_at: string | null;
  created_at: string;
  purok_members: {
    id: string;
    full_name: string;
    purok_id: number | null;
    puroks?: { name: string } | null;
    contact_number: string | null;
  };
  purok_activities: {
    id: string;
    title: string;
    activity_type: string;
    purok: string;
    activity_date: string;
    penalty_amount: number;
  };
};

export default function PurokPayments() {
  const [records, setRecords] = useState<AttendanceWithJoins[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [payingId, setPayingId] = useState<string | null>(null);
  const [confirmPaidId, setConfirmPaidId] = useState<string | null>(null);

  useEffect(() => {
    void loadRecords();
  }, []);

  useRealtime('purok_attendance', useCallback(() => { void loadRecords(); }, []));

  async function loadRecords() {
    if (!supabase) return;
    setLoading(true);
    const { data, error: fetchError } = await supabase
      .from('purok_attendance')
      .select('*, purok_members!inner(*, puroks(name)), purok_activities!inner(*)')
      .eq('attended', false)
      .eq('penalty_paid', false)
      .order('created_at', { ascending: false });
    if (fetchError) setError(fetchError.message);
    setRecords((data ?? []) as AttendanceWithJoins[]);
    setLoading(false);
  }

  async function handleMarkPaid(record: AttendanceWithJoins) {
    if (!supabase) return;
    setPayingId(record.id);
    const now = new Date().toISOString();
    const { error: updateError } = await supabase
      .from('purok_attendance')
      .update({ penalty_paid: true, paid_at: now, payment_verified_at: now })
      .eq('id', record.id);
    setPayingId(null);
    setConfirmPaidId(null);
    if (updateError) { setError(updateError.message); return; }
    setRecords((prev) => prev.filter((r) => r.id !== record.id));
    setNotice(`Payment verified for ${record.purok_members.full_name}.`);
  }

  const filtered = useMemo(() => {
    if (!search.trim()) return records;
    const q = search.toLowerCase();
    return records.filter(
      (r) =>
        r.purok_members.full_name.toLowerCase().includes(q) ||
        (r.purok_members.puroks?.name ?? '').toLowerCase().includes(q),
    );
  }, [records, search]);

  return (
    <AdminPageShell title="Purok Payments">
      {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
      {notice ? <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">{notice}</p> : null}
      <section className="card grid gap-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-black">Unpaid Penalties</h2>
            <p className="mt-1 text-sm text-slate-600">Review proof of payment and verify penalty payments.</p>
          </div>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by member name or purok..."
            className="input w-full py-2 text-sm sm:w-72"
          />
        </div>

        {loading ? (
          <LoadingSpinner label="Loading penalties" />
        ) : filtered.length === 0 ? (
          <p className="rounded-lg bg-emerald-50 p-4 text-sm font-bold text-emerald-800">
            {records.length === 0 ? 'All penalties have been paid.' : 'No records match your search.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-black uppercase tracking-[0.1em] text-slate-500">
                  <th className="px-3 py-3">Member</th>
                  <th className="px-3 py-3">Activity</th>
                  <th className="px-3 py-3">Penalty</th>
                  <th className="px-3 py-3">Proof of Payment</th>
                  <th className="px-3 py-3">Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((record) => (
                  <tr key={record.id} className="border-b border-slate-100 transition-colors hover:bg-slate-50">
                    <td className="px-3 py-3">
                      <p className="font-bold text-slate-800">{record.purok_members.full_name}</p>
                      <p className="text-xs text-slate-500">{record.purok_members.puroks?.name ?? '—'}</p>
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-semibold text-slate-800">{record.purok_activities.title}</p>
                      <p className="text-xs text-slate-500">
                        {record.purok_activities.activity_type} &middot; {new Date(record.purok_activities.activity_date).toLocaleDateString()}
                      </p>
                    </td>
                    <td className="px-3 py-3">
                      <span className="font-bold text-slate-800">₱{record.purok_activities.penalty_amount}</span>
                    </td>
                    <td className="px-3 py-3">
                      {record.proof_of_payment_url ? (
                        <a
                          href={record.proof_of_payment_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-3 py-1.5 text-sm font-bold text-sky-700 transition-colors hover:bg-sky-100"
                        >
                          View Proof
                        </a>
                      ) : (
                        <span className="text-sm italic text-slate-400">No proof uploaded</span>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <button
                        type="button"
                        disabled={payingId === record.id}
                        onClick={() => setConfirmPaidId(record.id)}
                        className="inline-flex min-h-9 items-center justify-center rounded-lg bg-emerald-700 px-4 py-1.5 text-sm font-bold text-white transition-colors duration-200 hover:bg-emerald-800 disabled:bg-slate-400"
                      >
                        {payingId === record.id ? 'Verifying...' : 'Mark as Paid'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(confirmPaidId)}
        title="Verify Payment?"
        message={
          confirmPaidId
            ? `Mark this penalty as paid for ${records.find((r) => r.id === confirmPaidId)?.purok_members.full_name ?? 'this member'}? This action records the payment verification timestamp.`
            : ''
        }
        confirmLabel="Mark as Paid"
        onCancel={() => setConfirmPaidId(null)}
        onConfirm={() => {
          const record = records.find((r) => r.id === confirmPaidId);
          if (record) void handleMarkPaid(record);
        }}
      />
    </AdminPageShell>
  );
}
*/
