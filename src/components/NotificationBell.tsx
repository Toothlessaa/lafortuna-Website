import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../lib/supabaseClient';

function ring(context: AudioContext) {
  const volume = context.createGain();
  volume.gain.value = 0.15;
  volume.connect(context.destination);
  const notes = [523.25, 659.25, 783.99, 1046.5];
  for (let i = 0; i < 12; i++) {
    const tone = context.createOscillator();
    tone.frequency.value = notes[i % notes.length];
    const start = context.currentTime + i * 0.15;
    tone.connect(volume);
    tone.start(start);
    tone.stop(start + 0.135);
    if (i === 11) tone.onended = () => volume.disconnect();
  }
}

export function usePendingRequests(secretaryId?: string) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!secretaryId || !supabase) return;
    const client = supabase;
    let audio: AudioContext | undefined;
    let latest: string | undefined;
    let active = true;
    let checking = false;
    function enableAudio() {
      if (!window.AudioContext) return;
      audio ??= new AudioContext();
      if (audio.state === 'suspended') void audio.resume();
    }
    async function refresh() {
      if (checking) return;
      checking = true;
      const result = await client.from('document_requests').select('id,created_at', {count:'exact'})
        .eq('status','Pending').order('created_at', {ascending:false}).order('id').limit(1);
      checking = false;
      if (!active || result.error) return;
      const newest = result.data[0]?.created_at ?? '';
      if (latest !== undefined && newest > latest && audio?.state === 'running') ring(audio);
      latest = newest;
      setCount(result.count ?? 0);
    }
    if (navigator.userActivation?.hasBeenActive) enableAudio();
    window.addEventListener('pointerdown', enableAudio);
    window.addEventListener('keydown', enableAudio);
    document.addEventListener('visibilitychange', refresh);
    void refresh();
    const timer = window.setInterval(refresh, 30000);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('pointerdown', enableAudio);
      window.removeEventListener('keydown', enableAudio);
      document.removeEventListener('visibilitychange', refresh);
      void audio?.close();
    };
  }, [secretaryId]);
  return count;
}

export default function NotificationBell({ count }: {count: number}) {
  const [open, setOpen] = useState(false);
  const dropdown = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    function close(e: MouseEvent) {
      if (!dropdown.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, [open]);
  return <div ref={dropdown} className="relative" onKeyDown={e => { if (e.key === 'Escape') setOpen(false); }}>
    <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`Notifications (${count} pending)`}
      className="relative inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white text-slate-600 ring-1 ring-slate-200 transition-colors duration-200 hover:bg-sky-50 hover:text-sky-800">
      <svg aria-hidden="true" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0" />
      </svg>
      {count > 0 && <span className="absolute -right-1 -top-1 grid min-h-[20px] min-w-[20px] place-items-center rounded-full bg-red-600 px-1 text-[10px] font-black leading-none text-white ring-2 ring-white">{count > 99 ? '99+' : count}</span>}
    </button>
    {open && <div className="absolute right-0 top-full z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white shadow-xl">
      <p className="border-b border-slate-100 px-4 py-3 text-sm font-black text-slate-900">Notifications</p>
      {count ? <Link to="/admin/dashboard" onClick={() => setOpen(false)} className="block border-l-4 border-l-amber-500 px-4 py-3 text-sm hover:bg-sky-50">
        <p className="font-bold text-slate-900">Document Requests</p>
        <p className="mt-0.5 text-slate-600">{count} pending review</p>
      </Link> : <p className="px-4 py-8 text-center text-sm text-slate-500">No new notifications</p>}
    </div>}
  </div>;
}
