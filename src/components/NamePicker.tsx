import { useEffect, useRef, useState } from 'react';
import { searchResidentNames } from '../lib/nameSuggestions';
import type { ResidentName } from '../lib/nameSuggestions';

type Props = {
  value: string;
  onChange: (value: string) => void;
  onSelect: (names: Record<string, string>) => void;
  placeholder?: string;
  error?: string;
  className?: string;
};

export default function NamePicker({ value, onChange, onSelect, placeholder, error, className }: Props) {
  const [focused, setFocused] = useState(false);
  const [filtered, setFiltered] = useState<ResidentName[]>([]);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    setFiltered([]);
    setOpen(false);
    setActiveIndex(-1);
    if (!focused || value.trim().length < 2) return;
    let current = true;
    const timer = window.setTimeout(async () => {
      const matches = await searchResidentNames(value);
      if (!current) return;
      setFiltered(matches);
      setOpen(matches.length > 0);
    }, 250);
    return () => { current = false; window.clearTimeout(timer); };
  }, [value, focused]);

  function select(r: ResidentName) {
    setFocused(false);
    onChange(r.last_name || '');
    onSelect({
      family_name: r.last_name || '',
      first_name: r.first_name || '',
      middle_name: r.middle_name || '',
      suffix: r.extension_name || '',
    });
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

  function formatLabel(r: ResidentName): string {
    return [r.first_name, r.middle_name, r.last_name, r.extension_name].filter(Boolean).join(' ');
  }

  return (
    <div className="relative">
      <input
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
          {filtered.map((r, i) => (
            <li
              key={r.id}
              onMouseDown={e => e.preventDefault()}
              onClick={() => select(r)}
              className={`cursor-pointer px-3 py-2 text-sm ${
                i === activeIndex
                  ? 'bg-emerald-200 text-emerald-900'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {formatLabel(r)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
