import { FormEvent, useEffect, useState } from 'react';
import SectionHeader from '../components/SectionHeader';
import { contactFaqs, pageHeroes, siteSettings } from '../data';
import { supabase } from '../lib/supabaseClient';

const COOLDOWN_SECONDS = 60;
const STORAGE_KEY = 'laf-contact-cooldown';

function getRemainingCooldown(): number {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return 0;
    const endsAt = Number(stored);
    if (!Number.isFinite(endsAt)) return 0;
    return Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
  } catch {
    return 0;
  }
}

function setCooldownEnd() {
  try {
    localStorage.setItem(STORAGE_KEY, String(Date.now() + COOLDOWN_SECONDS * 1000));
  } catch { /* ignore */ }
}

export default function Contact() {
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [cooldown, setCooldown] = useState(getRemainingCooldown);

  const [error, setError] = useState('');

  useEffect(() => {
    setCooldown(getRemainingCooldown());
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setInterval(() => setCooldown(getRemainingCooldown()), 1000);
    return () => clearInterval(id);
  }, [cooldown]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(false);
    setError('');

    if (cooldown > 0) return;

    const formData = new FormData(event.currentTarget);

    if (String(formData.get('website') || '')) {
      setError('Bot detected. Message rejected.');
      return;
    }

    if (!supabase) {
      setError('Supabase is not configured yet.');
      return;
    }

    setLoading(true);
    const { error: insertError } = await supabase.from('contact_messages').insert({
      name: String(formData.get('name')),
      email: String(formData.get('email') || '') || null,
      contact_number: String(formData.get('contact_number') || '') || null,
      message: String(formData.get('message')),
    });
    setLoading(false);

    if (insertError) {
      setError(insertError.message);
      return;
    }

    setSubmitted(true);
    setCooldownEnd();
    setCooldown(COOLDOWN_SECONDS);
  }

  return (
    <section className="container-page py-8 sm:py-12">
      <SectionHeader eyebrow={pageHeroes.contact.eyebrow} title={pageHeroes.contact.title} description={pageHeroes.contact.description} />
      <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="card">
          <h3 className="text-xl font-black text-slate-950">{siteSettings.office_name}</h3>
          <p className="mt-3 text-slate-600">{siteSettings.office_address}</p>
          <p className="mt-2 text-slate-600">Office Hours: {siteSettings.office_hours}</p>
          <p className="mt-2 text-slate-600">Hotline: {siteSettings.direct_contact_number}</p>
          <p className="mt-2 text-slate-600">Email: {siteSettings.office_email}</p>
          <p className="mt-4 text-sm leading-6 text-slate-600">{siteSettings.map_description}</p>
        </div>
        {submitted ? (
          <div className="card flex flex-col items-center justify-center gap-4 py-16 text-center">
            <span className="grid h-16 w-16 place-items-center rounded-full bg-emerald-100 text-emerald-700">
              <svg aria-hidden="true" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="m5 13 4 4L19 7" />
              </svg>
            </span>
            <h3 className="font-serif text-2xl font-bold text-slate-950">Message Sent</h3>
            <p className="max-w-sm text-sm leading-6 text-slate-600">Thank you for reaching out. Barangay staff will review your message and respond as soon as possible.</p>
            {cooldown > 0 ? (
              <p className="text-sm text-slate-500">You can send another message in {cooldown} second{cooldown !== 1 ? 's' : ''}.</p>
            ) : (
              <button type="button" onClick={() => setSubmitted(false)} className="btn-secondary">Send Another Message</button>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="card grid gap-5">
            {error ? <p className="rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}
            <div aria-hidden="true" className="absolute -left-[9999px] opacity-0">
              <input name="website" type="text" tabIndex={-1} autoComplete="off" />
            </div>
            <input name="name" required placeholder="Full Name" className="input" />
            <div className="grid gap-5 md:grid-cols-2">
              <input name="email" type="email" placeholder="Email Address" className="input" />
              <input name="contact_number" placeholder="Contact Number" className="input" />
            </div>
            <textarea name="message" required rows={5} placeholder="Message" className="input" />
            <button type="submit" disabled={loading || cooldown > 0} className="btn-primary disabled:bg-slate-400">
              {loading ? 'Sending...' : cooldown > 0 ? `Wait ${cooldown}s` : 'Send Message'}
            </button>
          </form>
        )}
      </div>
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {contactFaqs.map((faq) => <article key={faq.question} className="card"><h3 className="font-black text-slate-950">{faq.question}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{faq.answer}</p></article>)}
      </div>
    </section>
  );
}
