import { Link } from 'react-router-dom';
import { siteSettings } from '../data';

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-slate-800 bg-[var(--brand-navy)] text-white">
      <div className="container-page grid gap-8 py-12 md:grid-cols-[1.2fr_0.8fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <img src="/assets/logo.jpg" alt="Barangay La Fortuna logo" className="h-12 w-12 rounded-full object-cover ring-2 ring-white/20" />
            <div>
              <p className="font-serif text-2xl font-bold">{siteSettings.site_name}</p>
              <p className="text-xs font-black uppercase tracking-[0.18em] text-emerald-300">Official Website</p>
            </div>
          </div>
          <p className="mt-4 max-w-md text-sm leading-7 text-slate-300">{siteSettings.site_tagline}</p>
        </div>
        <div>
          <p className="font-black uppercase tracking-[0.14em] text-slate-100">Quick Links</p>
          <div className="mt-4 grid gap-2 text-sm text-slate-300">
            <Link to="/request-document" className="transition-colors duration-200 hover:text-white">Request Document</Link>
            <Link to="/track-request" className="transition-colors duration-200 hover:text-white">Track Request</Link>
            <Link to="/announcements" className="transition-colors duration-200 hover:text-white">Announcements</Link>
            <Link to="/contact" className="transition-colors duration-200 hover:text-white">Contact Us</Link>
          </div>
        </div>
        <div>
          <p className="font-black uppercase tracking-[0.14em] text-slate-100">Office Information</p>
          <p className="mt-4 text-sm leading-7 text-slate-300">{siteSettings.office_name}<br />{siteSettings.office_hours}</p>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-sm text-slate-400">© {new Date().getFullYear()} e-Barangay La Fortuna. All rights reserved.</div>
    </footer>
  );
}
