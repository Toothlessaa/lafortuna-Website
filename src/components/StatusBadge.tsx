import type { PaymentStatus, RequestStatus } from '../types';

const requestClasses: Record<RequestStatus, string> = {
  Pending: 'bg-amber-50 text-amber-800 ring-amber-200',
  Processing: 'bg-sky-50 text-sky-800 ring-sky-200',
  'Ready for Pickup': 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  Released: 'bg-slate-100 text-slate-800 ring-slate-200',
  Rejected: 'bg-red-50 text-red-800 ring-red-200',
};

const paymentClasses: Record<PaymentStatus, string> = {
  not_applicable: 'bg-slate-100 text-slate-700 ring-slate-200',
  pending_verification: 'bg-amber-50 text-amber-800 ring-amber-200',
  paid: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  rejected: 'bg-red-50 text-red-800 ring-red-200',
};

const paymentLabels: Record<PaymentStatus, string> = {
  not_applicable: 'Free',
  pending_verification: 'Pending verification',
  paid: 'Paid',
  rejected: 'Rejected',
};

type RequestBadgeProps = { kind?: 'request'; status: RequestStatus };
type PaymentBadgeProps = { kind: 'payment'; status: PaymentStatus };
type Props = RequestBadgeProps | PaymentBadgeProps;

export default function StatusBadge(props: Props) {
  if (props.kind === 'payment') {
    const label = paymentLabels[props.status];
    return <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ring-1 ${paymentClasses[props.status]}`}>{label}</span>;
  }
  return <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ring-1 ${requestClasses[props.status]}`}>{props.status}</span>;
}
