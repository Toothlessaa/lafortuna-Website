const steps = [
  'Select Type',
  'Enter Details',
  'Choose Signatory',
  'Review & Preview',
  'Complete',
];

type Props = {
  currentStep: number;
};

export default function CertificateStepWizard({ currentStep }: Props) {
  return (
    <div className="mb-8">
      <div className="flex items-center justify-center gap-0">
        {steps.map((label, i) => {
          const isActive = i === currentStep;
          const isDone = i < currentStep;
          const isLast = i === steps.length - 1;

          return (
            <div key={i} className="flex items-center">
              <div className="flex flex-col items-center">
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold transition-colors duration-200 ${
                    isDone
                      ? 'bg-emerald-600 text-white'
                      : isActive
                        ? 'bg-emerald-600 text-white ring-4 ring-emerald-100'
                        : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  {isDone ? (
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
                      <path d="M5 13l4 4L19 7" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : (
                    i + 1
                  )}
                </div>
                <span
                  className={`mt-1.5 text-[10px] font-bold whitespace-nowrap ${
                    isActive ? 'text-emerald-700' : isDone ? 'text-emerald-600' : 'text-slate-400'
                  }`}
                >
                  {label}
                </span>
              </div>
              {!isLast && (
                <div
                  className={`mx-1 mb-5 h-[2px] w-8 sm:w-12 lg:w-16 transition-colors duration-200 ${
                    isDone ? 'bg-emerald-600' : 'bg-slate-200'
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
