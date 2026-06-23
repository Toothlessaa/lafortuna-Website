import { useEffect, useState } from 'react';
import type { DocumentRequest, PaymentStatus, RequestStatus } from '../types';

export type TimelineKey =
  | 'submitted'
  | 'payment_pending'
  | 'payment_verified'
  | 'under_review'
  | 'approved'
  | 'ready_for_release'
  | 'released';

type Step = {
  key: TimelineKey;
  label: string;
  description: string;
  timestamp?: string | null;
  state: 'completed' | 'current' | 'upcoming' | 'skipped';
};

const STEP_DEFINITIONS: Array<{ key: TimelineKey; label: string; description: string; payment: 'always' | 'paid_only' | 'never' }> = [
  { key: 'submitted', label: 'Request Submitted', description: 'Your request was received by the barangay.', payment: 'always' },
  { key: 'payment_pending', label: 'Payment Pending', description: 'Barangay staff are checking your proof of payment.', payment: 'paid_only' },
  { key: 'payment_verified', label: 'Payment Verified', description: 'Payment confirmed. Your request is now in the queue.', payment: 'paid_only' },
  { key: 'under_review', label: 'Under Review', description: 'Barangay staff are processing your document.', payment: 'always' },
  { key: 'approved', label: 'Approved', description: 'Your document has been approved.', payment: 'always' },
  { key: 'ready_for_release', label: 'Ready for Release', description: 'Your document is ready for pickup at the barangay hall.', payment: 'always' },
  { key: 'released', label: 'Released', description: 'Your document has been picked up.', payment: 'always' },
];

function isPaidRequest(request: { payment_status: PaymentStatus; fee_amount: number | null }): boolean {
  if (request.fee_amount && request.fee_amount > 0) return true;
  if (request.payment_status === 'not_applicable') return false;
  return true;
}

function buildSteps(request: DocumentRequest, now: Date): Step[] {
  const paid = isPaidRequest(request);
  const baseSteps = STEP_DEFINITIONS.filter((step) => {
    if (step.payment === 'paid_only') return paid;
    return true;
  });

  const rejected = request.payment_status === 'rejected' || request.status === 'Rejected';

  const statusOrder: RequestStatus[] = ['Pending', 'Processing', 'Ready for Pickup', 'Released'];
  const currentStatusIndex = rejected ? -1 : statusOrder.indexOf(request.status);

  const paymentVerified = request.payment_status === 'paid';
  const paymentPending = request.payment_status === 'pending_verification' && !paymentVerified;

  return baseSteps.map((step): Step => {
    let state: Step['state'] = 'upcoming';
    let timestamp: string | null | undefined = null;

    switch (step.key) {
      case 'submitted': {
        state = 'completed';
        timestamp = request.created_at;
        break;
      }
      case 'payment_pending': {
        if (paymentVerified || (!paymentPending && currentStatusIndex >= 0)) {
          state = 'completed';
        } else if (paymentPending) {
          state = 'current';
        } else {
          state = 'upcoming';
        }
        break;
      }
      case 'payment_verified': {
        if (paymentVerified) {
          state = 'completed';
          timestamp = request.payment_verified_at ?? request.created_at;
        } else if (currentStatusIndex >= 1) {
          state = 'completed';
        } else {
          state = 'upcoming';
        }
        break;
      }
      case 'under_review': {
        if (currentStatusIndex >= 1) {
          state = 'completed';
        } else if (currentStatusIndex === 0 && !paymentPending) {
          state = 'current';
        } else {
          state = 'upcoming';
        }
        break;
      }
      case 'approved': {
        if (currentStatusIndex >= 2) {
          state = 'completed';
        } else if (currentStatusIndex === 1) {
          state = 'current';
        } else {
          state = 'upcoming';
        }
        break;
      }
      case 'ready_for_release': {
        if (currentStatusIndex >= 2) {
          state = 'completed';
        } else {
          state = 'upcoming';
        }
        break;
      }
      case 'released': {
        if (currentStatusIndex >= 3) {
          state = 'completed';
        } else {
          state = 'upcoming';
        }
        break;
      }
      default:
        state = 'upcoming';
    }

    if (rejected) {
      const rejectedKeys: TimelineKey[] = ['submitted'];
      if (request.payment_status === 'rejected') rejectedKeys.push('payment_pending', 'payment_verified');
      if (rejectedKeys.includes(step.key)) {
        state = 'completed';
      } else {
        state = 'upcoming';
      }
    }

    if (state === 'current' && !timestamp) {
      timestamp = now.toISOString();
    }

    return { key: step.key, label: step.label, description: step.description, timestamp, state };
  });
}

function formatTimestamp(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

type StatusTimelineProps = {
  request: DocumentRequest;
};

export default function StatusTimeline({ request }: StatusTimelineProps) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  const steps = buildSteps(request, now);
  const currentIndex = steps.findIndex((step) => step.state === 'current');
  const completedCount = steps.filter((step) => step.state === 'completed').length;
  const progressPercent = steps.length === 0 ? 0 : Math.min(100, Math.round((completedCount / steps.length) * 100));

  return (
    <div className="rounded-3xl border border-[var(--border-line)] bg-[var(--surface-card)] p-5 shadow-xl shadow-slate-900/[0.04]">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-black uppercase tracking-[0.16em] text-[var(--civic-blue)]">Request Timeline</p>
          <h3 className="mt-1 font-serif text-2xl font-bold text-slate-950">Status progress</h3>
        </div>
        <p className="text-sm font-bold text-slate-700" aria-live="polite">
          {completedCount} of {steps.length} steps complete
        </p>
      </header>

      <div className="mt-5" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progressPercent} aria-valuetext={`${completedCount} of ${steps.length} steps complete`}>
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-[var(--civic-blue)] transition-[width] duration-700 ease-out motion-reduce:transition-none"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-slate-600">{progressPercent}% complete</p>
      </div>

      <ol className="mt-6 grid gap-0" role="list">
        {steps.map((step, index) => (
          <TimelineStep
            key={step.key}
            step={step}
            isLast={index === steps.length - 1}
            isCurrent={index === currentIndex}
          />
        ))}
      </ol>
    </div>
  );
}

type TimelineStepProps = {
  step: Step;
  isLast: boolean;
  isCurrent: boolean;
};

function TimelineStep({ step, isLast, isCurrent }: TimelineStepProps) {
  const isCompleted = step.state === 'completed';
  const isUpcoming = step.state === 'upcoming';
  const formattedTimestamp = formatTimestamp(step.timestamp);
  const statusLabel = isCompleted ? 'Completed' : isCurrent ? 'Current step' : 'Upcoming';

  const nodeClasses = isCompleted
    ? 'bg-[var(--civic-teal)] text-white ring-4 ring-emerald-100'
    : isCurrent
    ? 'bg-[var(--civic-blue)] text-white ring-4 ring-sky-100'
    : 'bg-white text-slate-400 ring-1 ring-slate-200';

  return (
    <li className="relative grid grid-cols-[40px_1fr] gap-x-3 pb-6 last:pb-0 sm:grid-cols-[48px_1fr] sm:gap-x-4">
      <div className="relative flex flex-col items-center">
        <span
          aria-hidden="true"
          className={`relative z-10 grid h-10 w-10 place-items-center rounded-full transition-colors duration-300 motion-reduce:transition-none sm:h-12 sm:w-12 ${nodeClasses}`}
        >
          {isCompleted ? (
            <svg className="h-5 w-5 sm:h-6 sm:w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m5 13 4 4L19 7" />
            </svg>
          ) : isCurrent ? (
            <span className="relative flex h-3 w-3 items-center justify-center">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-60 motion-reduce:animate-none" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-white" />
            </span>
          ) : (
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" aria-hidden="true" />
          )}
        </span>
        {!isLast ? (
          <span
            aria-hidden="true"
            className={`absolute top-10 bottom-0 w-0.5 sm:top-12 ${
              isCompleted ? 'bg-[var(--civic-teal)]' : 'bg-slate-200'
            }`}
          />
        ) : null}
      </div>

      <div className={`pt-1.5 sm:pt-2 ${isUpcoming ? 'opacity-70' : ''}`}>
        <div className="flex flex-wrap items-center gap-2">
          <p
            className={`text-sm font-black sm:text-base ${
              isCurrent ? 'text-[var(--civic-blue)]' : isCompleted ? 'text-slate-950' : 'text-slate-500'
            }`}
          >
            {step.label}
          </p>
          <span
            className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.14em] ${
              isCompleted
                ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                : isCurrent
                ? 'bg-sky-50 text-sky-800 ring-1 ring-sky-200'
                : 'bg-slate-100 text-slate-500 ring-1 ring-slate-200'
            }`}
          >
            {statusLabel}
          </span>
        </div>
        <p className="mt-1 text-sm leading-6 text-slate-600">{step.description}</p>
        <p className="mt-1 text-xs font-bold text-slate-500">
          {formattedTimestamp ? formatTimestampLabel(isCompleted, formattedTimestamp) : isCurrent ? 'In progress' : 'Pending'}
        </p>
      </div>
    </li>
  );
}

function formatTimestampLabel(isCompleted: boolean, formatted: string) {
  return isCompleted ? `Completed on ${formatted}` : `Updated ${formatted}`;
}
