import { FormEvent, useState } from 'react';
import SectionHeader from '../components/SectionHeader';
import { pestReportPhotosBucket, supabase } from '../lib/supabaseClient';

const SEVERITY_OPTIONS = ['Mild', 'Moderate', 'Severe', 'Critical'] as const;

export default function ReportPestIncident() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoFileName, setPhotoFileName] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) { setError('System is not configured yet.'); return; }
    setLoading(true);
    setError('');
    setSuccess(false);

    const fd = new FormData(event.currentTarget);
    let photo_url: string | null = null;

    if (photoFile) {
      const safeName = photoFile.name.replace(/[^a-zA-Z0-9._-]/g, '-');
      const filePath = `${Date.now()}-${safeName}`;
      const { error: upErr } = await supabase.storage.from(pestReportPhotosBucket).upload(filePath, photoFile, { upsert: false });
      if (upErr) { setError(`Photo upload failed: ${upErr.message}`); setLoading(false); return; }
      const { data: pub } = supabase.storage.from(pestReportPhotosBucket).getPublicUrl(filePath);
      photo_url = pub.publicUrl;
    }

    const payload = {
      reporter_name: String(fd.get('reporter_name')),
      contact_number: String(fd.get('contact_number') || '') || null,
      farm_location: String(fd.get('farm_location')),
      crop_affected: String(fd.get('crop_affected')),
      pest_name: String(fd.get('pest_name')),
      severity: String(fd.get('severity')),
      area_affected_hectares: fd.get('area_affected_hectares') ? Number(fd.get('area_affected_hectares')) : null,
      description: String(fd.get('description')),
      photo_url,
      status: 'Reported',
    };

    const { error: insertError } = await supabase.from('pest_reports').insert(payload);
    if (insertError) { setError(insertError.message); setLoading(false); return; }

    setSuccess(true);
    setLoading(false);
    setPhotoFile(null);
    setPhotoFileName('');
    event.currentTarget.reset();
  }

  if (success) {
    return (
      <section className="container-page py-8 sm:py-12">
        <SectionHeader eyebrow="Agriculture" title="Report Submitted" />
        <div className="mx-auto max-w-lg rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-100 text-emerald-700">
            <svg className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.4"><path d="m5 13 4 4L19 7" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </div>
          <h2 className="mt-4 font-serif text-2xl font-bold text-slate-950">Report Received</h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">Thank you for reporting this pest or disease incident. The Municipal Agriculture Office will assess and respond accordingly. You can report another incident below.</p>
          <button type="button" onClick={() => setSuccess(false)} className="btn-primary mt-6">Report Another Incident</button>
        </div>
      </section>
    );
  }

  return (
    <section className="container-page py-8 sm:py-12">
      <SectionHeader eyebrow="Agriculture" title="Report Pest or Disease" description="Report pest outbreaks, plant diseases, or crop health concerns so the Municipal Agriculture Office can respond quickly." />

      {error ? <p className="mb-6 rounded-lg bg-red-50 p-4 text-sm font-bold text-red-800">{error}</p> : null}

      <form onSubmit={handleSubmit} className="mx-auto grid max-w-2xl gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Your Name</label>
            <input name="reporter_name" required placeholder="Full name" className="input" />
          </div>
          <div className="grid gap-1">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Contact Number (optional)</label>
            <input name="contact_number" placeholder="e.g. 0917xxxxxxx" className="input" />
          </div>
        </div>

        <div className="grid gap-1">
          <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Farm Location</label>
          <input name="farm_location" required placeholder="Sitio, Purok, or landmark" className="input" />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Crop Affected</label>
            <input name="crop_affected" required placeholder="e.g. Rice, Corn, Eggplant" className="input" />
          </div>
          <div className="grid gap-1">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Pest / Disease Name</label>
            <input name="pest_name" required placeholder="e.g. Leafhopper, Blight" className="input" />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Severity</label>
            <select name="severity" required className="input">
              {SEVERITY_OPTIONS.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="grid gap-1">
            <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Area Affected (hectares, optional)</label>
            <input name="area_affected_hectares" type="number" step="0.01" min="0" placeholder="e.g. 0.5" className="input" />
          </div>
        </div>

        <div className="grid gap-1">
          <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Description</label>
          <textarea name="description" required rows={4} placeholder="Describe the infestation, symptoms, extent of damage, and any actions taken so far..." className="input" />
        </div>

        <div className="grid gap-2">
          <label className="text-xs font-black uppercase tracking-[0.16em] text-slate-500">Photo (optional)</label>
          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center transition-colors duration-200 hover:border-emerald-300 hover:bg-emerald-50">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-emerald-100 text-emerald-800">
              <svg aria-hidden="true" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" /></svg>
            </span>
            <span className="text-sm font-black text-emerald-800">{photoFileName || 'Choose a photo'}</span>
            <span className="text-xs text-slate-500">JPG, PNG, or WEBP</span>
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { const f = e.target.files?.[0] ?? null; setPhotoFile(f); setPhotoFileName(f?.name ?? ''); }} className="sr-only" />
          </label>
        </div>

        <button type="submit" disabled={loading} className="btn-primary inline-flex min-h-11 items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-60">
          {loading ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              Submitting...
            </>
          ) : (
            'Submit Report'
          )}
        </button>
      </form>
    </section>
  );
}
