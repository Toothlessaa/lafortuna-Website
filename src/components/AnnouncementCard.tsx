import { useImageOrientation } from '../lib/useImageOrientation';
import type { Announcement } from '../types';

type Props = {
  announcement: Announcement;
  onSelect?: (announcement: Announcement) => void;
};

export default function AnnouncementCard({ announcement, onSelect }: Props) {
  const handleClick = () => onSelect?.(announcement);
  const { orientation } = useImageOrientation(announcement.image_url);
  const imageHeight = orientation === 'portrait' ? 'h-80' : 'h-52';
  return (
    <article
      className="card h-full cursor-pointer overflow-hidden p-0 transition-all duration-200 hover:-translate-y-1 hover:bg-white hover:shadow-2xl hover:shadow-slate-900/10"
      onClick={handleClick}
      onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && onSelect) handleClick(); }}
      tabIndex={onSelect ? 0 : undefined}
      role={onSelect ? 'button' : undefined}
      aria-label={onSelect ? `View full announcement: ${announcement.title}` : undefined}
    >
      {announcement.image_url ? <img src={announcement.image_url} alt="" className={`${imageHeight} w-full object-cover`} loading="lazy" /> : <div className="h-20 bg-[linear-gradient(135deg,#07111f,#006b6b,#006aa6)]" />}
      <div className="p-5">
        <p className="inline-flex rounded-full bg-[var(--civic-mint)] px-3 py-1 text-xs font-black uppercase tracking-wide text-[var(--civic-teal)]">{new Date(announcement.created_at).toLocaleDateString()}</p>
        <h3 className="mt-4 text-2xl font-black leading-tight text-[var(--text-heading)]">{announcement.title}</h3>
        <p className="mt-3 line-clamp-4 text-sm leading-6 text-slate-600">{announcement.content}</p>
      </div>
    </article>
  );
}
