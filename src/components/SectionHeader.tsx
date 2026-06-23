type SectionHeaderProps = {
  eyebrow?: string;
  title: string;
  description?: string;
};

export default function SectionHeader({ eyebrow, title, description }: SectionHeaderProps) {
  return (
    <div className="mb-8 max-w-3xl sm:mb-10">
      {eyebrow ? <p className="text-sm font-black uppercase tracking-[0.22em] text-[var(--civic-teal)]">{eyebrow}</p> : null}
      <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight text-[var(--text-heading)] sm:text-5xl">{title}</h2>
      {description ? <p className="mt-4 text-base leading-8 text-slate-600">{description}</p> : null}
    </div>
  );
}
