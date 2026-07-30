import { useState } from 'react';
import type { PaymentMethod } from '../types';
import { PAYMENT_METHODS } from '../data';
import Icon from './Icon';

type PaymentInstructionsProps = {
  method: PaymentMethod;
  amount: number;
};

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={`Copy ${label}`}
      className="ml-auto inline-flex min-h-11 items-center gap-2 rounded-lg border border-[var(--border-line)] bg-[var(--surface-card)] px-3 py-2 text-xs font-black text-[var(--civic-blue)] transition-colors duration-200 hover:border-[var(--civic-blue)]"
    >
      <Icon path="M8 4h10a2 2 0 0 1 2 2v10M4 8h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2Z" className="h-4 w-4" />
      <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
    </button>
  );
}

function DetailRow({ label, value, copyValue, copyLabel }: { label: string; value: string; copyValue?: string; copyLabel?: string }) {
  return (
    <div className="flex items-center gap-3 rounded-lg bg-white p-3 ring-1 ring-sky-100">
      <div className="grid gap-0.5">
        <p className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">{label}</p>
        <p className="font-mono text-base font-black text-slate-950">{value}</p>
      </div>
      {copyValue ? <CopyButton value={copyValue} label={copyLabel ?? label} /> : null}
    </div>
  );
}

export default function PaymentInstructions({ method, amount }: PaymentInstructionsProps) {
  const config = PAYMENT_METHODS[method];

  if (!config) {
    return (
      <div className="grid gap-3 rounded-2xl border border-sky-200 bg-sky-50/70 p-4">
        <p className="text-sm font-black text-slate-800">Payment method no longer supported</p>
        <p className="text-xs text-slate-600">Amount due: PHP {amount.toFixed(2)}</p>
      </div>
    );
  }

  return (
    <div className="grid gap-3 rounded-2xl border border-sky-200 bg-sky-50/70 p-4">
      <div className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-full bg-sky-100 text-[var(--civic-blue)]">
          <Icon path={config.icon} className="h-5 w-5" />
        </span>
        <div>
          <p className="text-sm font-black text-[var(--civic-blue)]">Pay through {config.label}</p>
          <p className="text-xs text-slate-600">Amount due: PHP {amount.toFixed(2)}</p>
        </div>
      </div>

      {method === 'landbank' && config.accountNumber ? (
        <div className="grid gap-2">
          {config.bankName ? (
            <div className="rounded-lg bg-white p-3 ring-1 ring-sky-100">
              <p className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">Bank</p>
              <p className="font-black text-slate-950">{config.bankName}</p>
            </div>
          ) : null}
          <DetailRow label="Account number" value={config.accountNumber} copyValue={config.accountNumber} copyLabel="account number" />
          {config.accountName ? (
            <div className="rounded-lg bg-white p-3 ring-1 ring-sky-100">
              <p className="text-[11px] font-black uppercase tracking-[0.16em] text-slate-500">Account name</p>
              <p className="font-black text-slate-950">{config.accountName}</p>
            </div>
          ) : null}
        </div>
      ) : null}

      <p className="text-xs leading-5 text-slate-700">{config.instructions}</p>
    </div>
  );
}
