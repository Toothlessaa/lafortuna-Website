import { useEffect, useState } from 'react';
import { fetchDocumentTypes } from '../lib/supabaseClient';
import SectionHeader from '../components/SectionHeader';
import ServiceCard from '../components/ServiceCard';
import { appointmentSlots, pageHeroes, serviceFeatureCards, serviceProcessSteps, services } from '../data';

export default function Services() {
  const [fees, setFees] = useState<Map<string, number>>(new Map());
  useEffect(() => { void fetchDocumentTypes().then(rows => setFees(new Map(rows.map(row => [row.name, row.default_fee])))); }, []);
  return (
    <section className="container-page py-8 sm:py-12">
      <SectionHeader eyebrow={pageHeroes.services.eyebrow} title={pageHeroes.services.title} description={pageHeroes.services.description} />
      <div className="mb-6 rounded-2xl border border-sky-200 bg-sky-50 p-4 text-sm leading-6 text-sky-900">
        <p className="font-black">Request tracking reminder</p>
        <p className="mt-1">Save your private code when you submit. Use it on the Track page for up to 90 days. If you lose it, visit the office with your ID.</p>
      </div>
      <div className="mb-6 grid gap-4 md:grid-cols-4">
        {serviceProcessSteps.map((step, index) => <div key={step} className="card"><p className="text-xs font-black uppercase tracking-[0.16em] text-[var(--civic-blue)]">Step {index + 1}</p><p className="mt-2 text-sm font-bold leading-6 text-slate-600">{step}</p></div>)}
      </div>
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">{services.map((service) => <ServiceCard key={service.name} service={{...service,fee:fees.get(service.name)}} />)}</div>
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        <div className="card">
          <h3 className="text-xl font-black text-slate-950">Appointment Slots</h3>
          <div className="mt-4 flex flex-wrap gap-2">{appointmentSlots.map((slot) => <span key={slot} className="rounded-full bg-[var(--surface-accent)] px-4 py-2 text-sm font-black text-[var(--civic-teal)]">{slot}</span>)}</div>
        </div>
        <div className="card">
          <h3 className="text-xl font-black text-slate-950">Service Features</h3>
          <div className="mt-4 grid gap-3">{serviceFeatureCards.map((feature) => <div key={feature.title}><p className="font-black text-slate-950">{feature.title}</p><p className="text-sm leading-6 text-slate-600">{feature.description}</p></div>)}</div>
        </div>
      </div>
    </section>
  );
}
