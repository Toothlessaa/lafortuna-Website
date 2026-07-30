function SkeletonLine({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse rounded bg-slate-200 ${className}`} />;
}

function SkeletonCard() {
  return (
    <div className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div className="flex-1 space-y-3">
          <SkeletonLine className="h-3 w-20" />
          <SkeletonLine className="h-8 w-28" />
          <SkeletonLine className="h-3 w-36" />
        </div>
        <SkeletonLine className="h-10 w-10 rounded-xl" />
      </div>
    </div>
  );
}

type LoadingSpinnerProps = {
  label?: string;
  variant?: 'default' | 'card' | 'card-grid' | 'page';
};

export default function LoadingSpinner({ label, variant = 'default' }: LoadingSpinnerProps) {
  if (variant === 'page') {
    return (
      <div role="status" aria-label={label ?? 'Loading'} className="grid gap-6">
        <div className="animate-pulse space-y-2">
          <SkeletonLine className="h-5 w-32" />
          <SkeletonLine className="h-4 w-64" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="animate-pulse rounded-3xl border border-slate-200 bg-white p-5">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <SkeletonLine className="h-4 w-4 rounded" />
                  <div className="space-y-2">
                    <SkeletonLine className="h-5 w-48" />
                    <SkeletonLine className="h-3 w-32" />
                  </div>
                </div>
                <div className="space-y-1 text-right">
                  <SkeletonLine className="h-3 w-16 ml-auto" />
                  <SkeletonLine className="h-3 w-24 ml-auto" />
                </div>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <SkeletonLine className="h-20 rounded-2xl" />
                <SkeletonLine className="h-20 rounded-2xl" />
              </div>
              <SkeletonLine className="mt-3 h-16 rounded-2xl" />
              <SkeletonLine className="mt-3 h-16 rounded-2xl" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'card-grid') {
    return (
      <div role="status" aria-label={label ?? 'Loading'}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      </div>
    );
  }

  if (variant === 'card') {
    return (
      <div role="status" aria-label={label ?? 'Loading'} className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)}
        {label ? <p className="text-center text-sm text-slate-500">{label}...</p> : null}
      </div>
    );
  }

  return (
    <div role="status" aria-label={label ?? 'Loading'} className="animate-pulse space-y-3 py-10">
      <SkeletonLine className="h-4 w-3/4 mx-auto" />
      <SkeletonLine className="h-4 w-1/2 mx-auto" />
      <SkeletonLine className="h-4 w-2/3 mx-auto" />
      {label ? <p className="pt-4 text-center text-sm text-slate-500">{label}...</p> : null}
    </div>
  );
}
