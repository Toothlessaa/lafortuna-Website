import { NavLink } from 'react-router-dom';

const actions = [
  {
    to: '/request-document',
    label: 'Request',
    icon: 'M9 12h6m-6 4h6M7 4h10a2 2 0 0 1 2 2v16l-4-2-4 2-4-2-4 2V6a2 2 0 0 1 2-2Z',
  },
  {
    to: '/track-request',
    label: 'Track',
    icon: 'M12 8v4l3 3m6-3a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  },
  {
    to: '/emergency',
    label: 'Hotline',
    icon: 'M12 9v4m0 4h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z',
  },
];

export default function MobileQuickActions() {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 px-3 pb-3 md:hidden">
      <nav className="mx-auto max-w-sm rounded-[1.75rem] border border-white/70 bg-white/95 p-2 shadow-[0_16px_45px_rgba(15,23,42,0.22)] backdrop-blur-xl" aria-label="Mobile quick actions">
        <div className="grid grid-cols-3 gap-1">
          {actions.map((action) => (
            <NavLink
              key={action.to}
              to={action.to}
              className={({ isActive }) =>
                `group flex min-h-[64px] flex-col items-center justify-center gap-1 rounded-2xl px-2 text-center transition-colors duration-200 ${
                  isActive ? 'bg-sky-700 text-white shadow-sm' : 'text-slate-600 hover:bg-sky-50 hover:text-sky-800'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className={`grid h-8 w-8 place-items-center rounded-full ${isActive ? 'bg-white/15' : action.to === '/emergency' ? 'bg-red-50 text-red-700' : 'bg-sky-50 text-sky-800'}`}>
                    <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d={action.icon} />
                    </svg>
                  </span>
                  <span className="text-[11px] font-black leading-none">{action.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
