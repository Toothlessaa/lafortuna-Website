type TemplateCardData = {
  name: string;
  version: number;
  is_active: boolean;
  certificate_types?: { name: string; description: string | null } | null;
};

type Props = {
  template: TemplateCardData;
  isSelected: boolean;
  onClick: () => void;
};

export default function TemplateCard({ template, isSelected, onClick }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full rounded-2xl border p-5 text-left transition-all duration-200 ${
        isSelected
          ? 'border-emerald-600 bg-emerald-50 shadow-md ring-2 ring-emerald-200'
          : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm'
      }`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`flex h-10 w-10 items-center justify-center rounded-xl ${
            isSelected ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-500'
          }`}
        >
          <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
            <path
              d="M9 12h6m-6 4h6M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-slate-900">{template.name}</p>
          <p className="mt-0.5 text-xs text-slate-500">
            {template.certificate_types?.description || template.name}
          </p>
          <p className="mt-1.5 flex items-center gap-2 text-[10px] text-slate-400">
            <span>v{template.version}</span>
            <span className={template.is_active ? 'text-emerald-600' : 'text-red-500'}>
              {template.is_active ? 'Active' : 'Inactive'}
            </span>
          </p>
        </div>
        {isSelected && (
          <svg className="mt-1 h-6 w-6 flex-shrink-0 text-emerald-600" fill="currentColor" viewBox="0 0 20 20">
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
              clipRule="evenodd"
            />
          </svg>
        )}
      </div>
    </button>
  );
}
