type EmergencyContactCardProps = {
  name: string;
  contact: string;
  description: string;
};

export default function EmergencyContactCard({ name, contact, description }: EmergencyContactCardProps) {
  return (
    <article className="card border-t-4 border-t-red-700 transition-all duration-200 hover:-translate-y-1 hover:bg-white hover:shadow-2xl hover:shadow-red-950/10">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-lg font-black text-[var(--text-heading)]">{name}</h3>
        <span className="rounded-full bg-red-50 px-2.5 py-1 text-[10px] font-black uppercase tracking-wide text-red-700">Hotline</span>
      </div>
      <a href={`tel:${contact.replaceAll(' ', '')}`} className="mt-3 block text-2xl font-black tracking-tight text-red-700 transition-colors duration-200 hover:text-red-800">{contact}</a>
      <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
    </article>
  );
}
