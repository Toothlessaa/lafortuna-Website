import { useEffect, useRef, useState } from 'react';
import { fetchAddressSuggestions } from '../lib/addressSuggestions';
import type { AddressSuggestion } from '../lib/addressSuggestions';

type Props = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
  className?: string;
  fetchSuggestions?: (query: string) => Promise<AddressSuggestion[]>;
};

export default function AddressAutocomplete({ value, onChange, placeholder, error, className, fetchSuggestions }: Props) {
  const [focused, setFocused] = useState(false);
  const [filtered, setFiltered] = useState<AddressSuggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    setFiltered([]);
    setOpen(false);
    setActiveIndex(-1);
    const q = value.trim().toLowerCase();
    if (!focused || !q || (fetchSuggestions && q.length < 2)) return;
    let current = true;
    const timer = window.setTimeout(async () => {
      const matches = fetchSuggestions ? await fetchSuggestions(q)
        : (await fetchAddressSuggestions()).filter(s => s.label.toLowerCase().includes(q));
      if (!current) return;
      setFiltered(matches);
      setOpen(matches.length > 0);
    }, fetchSuggestions ? 250 : 0);
    return () => { current = false; window.clearTimeout(timer); };
  }, [focused, value, fetchSuggestions]);

  function select(s: AddressSuggestion) {
    setFocused(false);
    onChange(s.value);
    setOpen(false);
    setActiveIndex(-1);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!open) {
      if (e.key === 'ArrowDown' && filtered.length > 0) {
        setOpen(true);
        setActiveIndex(0);
        e.preventDefault();
      }
      return;
    }

    switch (e.key) {
      case 'ArrowDown':
        setActiveIndex((i) => Math.min(i + 1, filtered.length - 1));
        e.preventDefault();
        break;
      case 'ArrowUp':
        setActiveIndex((i) => Math.max(i - 1, 0));
        e.preventDefault();
        break;
      case 'Enter':
        if (activeIndex >= 0 && filtered[activeIndex]) {
          select(filtered[activeIndex]);
        }
        e.preventDefault();
        break;
      case 'Escape':
        setOpen(false);
        setActiveIndex(-1);
        e.preventDefault();
        break;
    }
  }

  useEffect(() => {
    if (activeIndex < 0 || !listRef.current) return;
    const item = listRef.current.children[activeIndex] as HTMLElement | undefined;
    item?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, filtered]);

  function handleBlur() {
    setFocused(false);
  }

  return (
    <div className="relative">
      <input
        ref={inputRef}
        type="text"
        className={className || ''}
        value={value}
        onChange={(e) => { setFocused(true); onChange(e.target.value); }}
        onKeyDown={handleKeyDown}
        onFocus={() => setFocused(true)}
        onBlur={handleBlur}
        placeholder={placeholder}
        autoComplete="off"
      />
      {open && filtered.length > 0 && (
        <ul
          ref={listRef}
          className="absolute left-0 right-0 z-50 bottom-full mb-1 max-h-48 overflow-auto rounded-lg border border-slate-200 bg-white shadow-lg"
        >
          {filtered.map((s, i) => (
            <li
              key={s.value}
              onMouseDown={e => e.preventDefault()}
              onClick={() => select(s)}
              className={`cursor-pointer px-3 py-2 text-sm ${
                i === activeIndex
                  ? 'bg-emerald-200 text-emerald-900'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {s.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
