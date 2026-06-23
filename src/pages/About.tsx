import SectionHeader from '../components/SectionHeader';
import { aboutGoalItems, aboutTimelineItems, pageHeroes } from '../data';

export default function About() {
  return (
    <section className="container-page py-8 sm:py-12">
      <SectionHeader eyebrow={pageHeroes.about.eyebrow} title={pageHeroes.about.title} description={pageHeroes.about.description} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <h3 className="text-xl font-black text-slate-950">Our Mission</h3>
          <p className="mt-3 leading-7 text-slate-600">Barangay La Fortuna is committed to transparent governance, responsive public service, peaceful community development, and inclusive digital access for residents.</p>
          <h3 className="mt-8 text-xl font-black text-slate-950">Our Vision</h3>
          <p className="mt-3 leading-7 text-slate-600">A progressive, safe, and united barangay where residents can access public information and essential services quickly and responsibly.</p>
        </div>
        <div className="card bg-sky-700 text-white">
          <p className="text-sm font-bold uppercase tracking-wide text-sky-100">Project Title</p>
          <p className="mt-3 font-serif text-3xl font-bold">e-Barangay La Fortuna</p>
          <p className="mt-4 text-sm leading-6 text-sky-50">Online Barangay Information and Document Request System</p>
        </div>
      </div>
      <div className="mt-8 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="card">
          <h3 className="text-xl font-black text-slate-950">Community Timeline</h3>
          <div className="mt-5 grid gap-4">
            {aboutTimelineItems.map((item) => (
              <div key={item.title} className="rounded-2xl border border-[var(--border-line)] bg-[var(--surface-subtle)] p-4">
                <p className="text-xs font-black uppercase tracking-[0.18em] text-[var(--civic-gold)]">{item.year_label}</p>
                <h4 className="mt-2 font-black text-slate-950">{item.title}</h4>
                <p className="mt-2 text-sm leading-6 text-slate-600">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
        <div className="card">
          <h3 className="text-xl font-black text-slate-950">Goals</h3>
          <ul className="mt-5 grid gap-3 text-sm leading-6 text-slate-600">
            {aboutGoalItems.map((goal) => <li key={goal} className="rounded-2xl bg-[var(--surface-subtle)] p-4 font-bold">{goal}</li>)}
          </ul>
        </div>
      </div>
    </section>
  );
}
