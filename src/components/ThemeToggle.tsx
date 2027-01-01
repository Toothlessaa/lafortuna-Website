import { useEffect, useState } from 'react';

type ThemeMode = 'day' | 'night';

const storageKey = 'laf-theme-mode';
const themeChangeEvent = 'laf-theme-change';

function getCurrentMode(): ThemeMode {
  return document.documentElement.dataset.theme === 'night' ? 'night' : 'day';
}

export default function ThemeToggle({ fullWidth = false, compact = false }: { fullWidth?: boolean; compact?: boolean }) {
  const [mode, setMode] = useState<ThemeMode>(() => getCurrentMode());

  useEffect(() => {
    function syncMode() {
      setMode(getCurrentMode());
    }

    syncMode();
    window.addEventListener(themeChangeEvent, syncMode);
    window.addEventListener('storage', syncMode);

    return () => {
      window.removeEventListener(themeChangeEvent, syncMode);
      window.removeEventListener('storage', syncMode);
    };
  }, []);

  function toggleMode() {
    const nextMode = mode === 'day' ? 'night' : 'day';
    localStorage.setItem(storageKey, nextMode);
    document.documentElement.dataset.theme = nextMode;
    window.dispatchEvent(new Event(themeChangeEvent));
  }

  return (
    <button
      type="button"
      onClick={toggleMode}
      className={`${fullWidth ? 'flex w-full min-h-11 px-4 py-3 text-sm' : 'inline-flex min-h-10 px-3 py-2 text-xs'} items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 font-black uppercase tracking-wide text-white transition-colors duration-200 hover:bg-white/15 focus:outline-none focus-visible:ring-4 focus-visible:ring-white/25`}
      aria-label={`Switch to ${mode === 'day' ? 'night' : 'day'} mode`}
    >
      <span className="grid h-5 w-5 place-items-center rounded-full bg-white/15">
        {mode === 'day' ? (
          <svg aria-hidden="true" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3v2m0 14v2m9-9h-2M5 12H3m15.36-6.36-1.42 1.42M7.06 16.94l-1.42 1.42m12.72 0-1.42-1.42M7.06 7.06 5.64 5.64" />
            <path d="M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z" />
          </svg>
        ) : (
          <svg aria-hidden="true" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20.8 14.1A8.5 8.5 0 0 1 9.9 3.2 8.5 8.5 0 1 0 20.8 14.1Z" />
          </svg>
        )}
      </span>
      <span className={compact ? 'hidden lg:inline' : undefined}>{fullWidth ? `Switch to ${mode === 'day' ? 'Night' : 'Day'} Mode` : mode === 'day' ? 'Day' : 'Night'}</span>
    </button>
  );
}
