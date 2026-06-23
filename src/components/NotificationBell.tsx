import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';

type Notification = {
  id: string;
  type: 'document_request' | 'contact_message' | 'penalty_payment' | 'new_activity';
  label: string;
  timestamp: string;
  href: string;
};

const REPEAT_INTERVAL = 300_000;

function playAlert() {
  try {
    const ctx = new AudioContext();
    const g = ctx.createGain();
    g.connect(ctx.destination);
    g.gain.value = 0.5;

    const notes = [523.25, 659.25, 783.99, 1046.5];
    const noteLen = 0.15;

    for (let cycle = 0; cycle < 3; cycle++) {
      for (let i = 0; i < notes.length; i++) {
        const osc = ctx.createOscillator();
        osc.type = 'square';
        osc.frequency.value = notes[i];
        const t = ctx.currentTime + cycle * notes.length * noteLen + i * noteLen;
        osc.start(t);
        osc.stop(t + noteLen * 0.9);
        osc.connect(g);
      }
    }
  } catch { /* ignore audio errors */ }
}

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [role, setRole] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Fetch current user's role
  useEffect(() => {
    if (!supabase) return;
    async function getRole() {
      const { data: session } = await supabase!.auth.getSession();
      if (!session?.session) return;
      const { data: admin } = await supabase!
        .from('admin_users')
        .select('role')
        .or(`user_id.eq.${session.session.user.id},email.eq.${session.session.user.email}`)
        .maybeSingle();
      if (admin) setRole(admin.role);
    }
    void getRole();
  }, []);

  const addNotification = useCallback((n: Notification) => {
    setNotifications((prev) => [n, ...prev].slice(0, 20));
    playAlert();
  }, []);

  useEffect(() => {
    if (notifications.length > 0 && !intervalRef.current) {
      intervalRef.current = setInterval(playAlert, REPEAT_INTERVAL);
    }
    if (notifications.length === 0 && intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [notifications.length]);

  useEffect(() => {
    const client = supabase;
    if (!client || !role) return;

    const channel = client.channel('admin-notifications');

    // Super admin: document requests & contact messages
    if (role === 'super_admin') {
      channel
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'document_requests' }, (p) => {
          const row = p.new as Record<string, string>;
          addNotification({ id: row.id, type: 'document_request', label: `New request: ${row.full_name ?? 'Someone'} requested ${row.document_type ?? 'a document'}`, timestamp: row.created_at ?? new Date().toISOString(), href: '/admin/dashboard' });
        })
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'contact_messages' }, (p) => {
          const row = p.new as Record<string, string>;
          addNotification({ id: row.id, type: 'contact_message', label: `New message from ${row.name ?? 'someone'}`, timestamp: row.created_at ?? new Date().toISOString(), href: '/admin/messages' });
        });
    }

    // Treasurer: penalty payment proofs uploaded
    if (role === 'treasurer') {
      channel
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'purok_attendance' }, (p) => {
          const row = p.new as Record<string, string | null>;
          if (row.proof_of_payment_url) {
            addNotification({ id: row.id ?? crypto.randomUUID(), type: 'penalty_payment', label: 'A resident submitted a penalty payment proof', timestamp: new Date().toISOString(), href: '/admin/purok/payments' });
          }
        });
    }

    // Purok leader: new activities created
    if (role === 'purok_leader') {
      channel
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'purok_activities' }, (p) => {
          const row = p.new as Record<string, string>;
          addNotification({ id: row.id, type: 'new_activity', label: `New activity: ${row.title ?? 'Untitled'}`, timestamp: row.created_at ?? new Date().toISOString(), href: '/admin/purok/attendance' });
        });
    }

    channel.subscribe();
    return () => { client.removeChannel(channel); };
  }, [addNotification, role]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [open]);

  const count = notifications.length;

  return (
    <div ref={dropdownRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="relative inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white text-slate-600 ring-1 ring-slate-200 transition-colors duration-200 hover:bg-sky-50 hover:text-sky-800"
        aria-label={`Notifications${count > 0 ? ` (${count} new)` : ''}`}
      >
        <svg aria-hidden="true" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {count > 0 ? (
          <span className="absolute -right-1 -top-1 grid min-h-[20px] min-w-[20px] place-items-center rounded-full bg-red-600 px-1 text-[10px] font-black leading-none text-white ring-2 ring-white">
            {count > 99 ? '99+' : count}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="absolute right-0 top-full z-50 mt-2 w-80 rounded-2xl border border-slate-200 bg-white shadow-xl">
          <div className="border-b border-slate-100 px-4 py-3">
            <p className="text-sm font-black text-slate-900">Notifications</p>
          </div>
          {notifications.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                </svg>
              </span>
              <p className="mt-2 text-sm text-slate-500">No new notifications</p>
            </div>
          ) : (
            <div className="max-h-80 overflow-y-auto">
              {notifications.map((n) => (
                <Link
                  key={n.id + n.type}
                  to={n.href}
                  onClick={() => setOpen(false)}
                  className={`block border-b border-slate-50 px-4 py-3 text-sm transition-colors duration-150 hover:bg-sky-50 ${
                    n.type === 'document_request' ? 'border-l-4 border-l-amber-500' : n.type === 'penalty_payment' ? 'border-l-4 border-l-purple-500' : 'border-l-4 border-l-sky-500'
                  }`}
                >
                  <p className="font-bold text-slate-900">
                    {n.type === 'document_request' ? 'Document Request' : n.type === 'penalty_payment' ? 'Penalty Payment' : n.type === 'new_activity' ? 'New Activity' : 'Contact Message'}
                  </p>
                  <p className="mt-0.5 text-slate-600 truncate">{n.label}</p>
                  <p className="mt-1 text-[10px] text-slate-400">{new Date(n.timestamp).toLocaleString()}</p>
                </Link>
              ))}
            </div>
          )}
          <div className="border-t border-slate-100 px-4 py-2 text-center">
            <button
              type="button"
              onClick={() => setNotifications([])}
              className="text-xs font-bold text-slate-500 hover:text-slate-800"
            >
              Clear all
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
