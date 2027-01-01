import { useId, useState } from 'react';

const message = 'Please enter a valid Philippine mobile number (e.g., 09123456789).';

function nationalNumber(value: string) {
  return value.replace(/[\s-]/g, '').replace(/^(?:\+63|0)(?=9)/, '');
}

function format(number: string) {
  return [number.slice(0, 3), number.slice(3, 6), number.slice(6)].filter(Boolean).join(' ');
}

type Props = {
  label?: string;
  defaultValue?: string;
  allowEmail?: boolean;
  onChange?: (phone: string) => void;
};

export default function ResidentContact({ label = 'Mobile number', defaultValue = '', allowEmail, onChange }: Props) {
  const id = useId();
  const [emailMode, setEmailMode] = useState(allowEmail && defaultValue.includes('@'));
  const [email, setEmail] = useState(emailMode ? defaultValue : '');
  const [digits, setDigits] = useState(() => emailMode ? '' : nationalNumber(defaultValue));
  const [touched, setTouched] = useState(false);
  const valid = /^9\d{9}$/.test(digits);
  const name = allowEmail ? 'contact' : 'phone';

  return <div className="min-w-0">
    <div className="flex flex-wrap items-center justify-between gap-x-2">
      <label htmlFor={id}>{label}</label>
      {allowEmail && <button type="button" className="text-sm font-bold text-sky-700" onClick={() => setEmailMode(!emailMode)}>
        {emailMode ? 'Use mobile' : 'Use email'}
      </button>}
    </div>
    {emailMode ? <input id={id} className="input" type="email" name={name} required autoComplete="email" maxLength={120}
      value={email} onChange={e => setEmail(e.target.value)} /> : <>
      <div className="flex items-center rounded-lg border border-slate-200 bg-[var(--input-bg)] focus-within:border-[var(--civic-blue)]">
        <span className="shrink-0 border-r border-slate-200 px-3 font-bold">+63</span>
        <input id={id} type="tel" inputMode="numeric" autoComplete="tel-national" required className="input min-w-0 border-0 shadow-none"
          placeholder="912 345 6789" pattern="9[0-9]{2} [0-9]{3} [0-9]{4}" title={message}
          aria-describedby={`${id}-hint`} aria-invalid={touched && !valid} value={format(digits)}
          onBlur={() => setTouched(true)} onInvalid={() => setTouched(true)}
          onChange={e => {
            const input = e.currentTarget;
            const raw = input.value;
            const caret = input.selectionStart ?? raw.length;
            const number = nationalNumber(raw);
            if (!/^\d*$/.test(number)) {
              setTouched(true);
              return;
            }
            const phone = /^9\d{9}$/.test(number) ? `+63${number}` : '';
            setDigits(number);
            setTouched(number.length >= 10 || (number.length > 1 && !number.startsWith('9')));
            onChange?.(phone);
            if (caret < raw.length) {
              const position = format(nationalNumber(raw.slice(0, caret))).length;
              requestAnimationFrame(() => input.setSelectionRange(position, position));
            }
          }} />
      </div>
      <input type="hidden" name={name} value={valid ? `+63${digits}` : ''} />
      <p id={`${id}-hint`} aria-live="polite" className={`mt-1 text-sm ${touched && !valid ? 'text-red-700' : 'text-slate-600'}`}>
        {touched && !valid ? message : 'Enter 10 digits starting with 9.'}
      </p>
    </>}
  </div>;
}
