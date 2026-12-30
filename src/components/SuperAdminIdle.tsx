import { useEffect, useRef, useState } from 'react';
import { lastActivity, recordActivity } from '../lib/supabaseClient';

const timeout = 15 * 60_000;
const warning = 60_000;

export function isIdle(userId: string) {
  return Date.now() - lastActivity(userId) >= timeout;
}

export default function SuperAdminIdle({ userId, logout }: {userId: string; logout: () => void}) {
  const [seconds, setSeconds] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let timer: number;
    const events = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'];
    function check() {
      window.clearTimeout(timer);
      const remaining = lastActivity(userId) + timeout - Date.now();
      if (remaining <= 0) return logout();
      if (remaining <= warning) {
        setSeconds(Math.ceil(remaining / 1000));
        if (!dialog.current?.open) dialog.current?.showModal();
        timer = window.setTimeout(check, Math.min(1000, remaining));
      } else {
        dialog.current?.close();
        timer = window.setTimeout(check, remaining - warning);
      }
    }
    function activity() {
      const elapsed = Date.now() - lastActivity(userId);
      if (elapsed >= timeout) return check();
      if (elapsed < 1000 || dialog.current?.open || document.hidden) return;
      recordActivity(userId);
      check();
    }
    check();
    for (const event of events) window.addEventListener(event, activity, { passive: true });
    window.addEventListener('storage', check);
    window.addEventListener('pageshow', check);
    document.addEventListener('visibilitychange', check);
    return () => {
      window.clearTimeout(timer);
      for (const event of events) window.removeEventListener(event, activity);
      window.removeEventListener('storage', check);
      window.removeEventListener('pageshow', check);
      document.removeEventListener('visibilitychange', check);
    };
  }, [userId, logout]);

  return <dialog ref={dialog} onCancel={e => e.preventDefault()} aria-labelledby="idle-title" className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-6 shadow-2xl backdrop:bg-slate-950/50">
    <h2 id="idle-title" className="font-serif text-2xl font-bold text-slate-950">Still working?</h2>
    <p className="mt-3 text-sm leading-6 text-slate-600">You’ll be signed out in {seconds} seconds due to inactivity.</p>
    <div className="mt-6 flex justify-end gap-3">
      <button type="button" className="btn-secondary" onClick={logout}>Sign out</button>
      <button type="button" className="btn-primary" onClick={() => {
        if (isIdle(userId)) return logout();
        recordActivity(userId);
        dialog.current?.close();
      }}>Stay signed in</button>
    </div>
  </dialog>;
}
