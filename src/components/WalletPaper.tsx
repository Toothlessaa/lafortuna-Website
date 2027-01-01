import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { dateText, status, type WalletDocument } from '../data/wallet';

export default function WalletPaper({ doc }: { doc: WalletDocument }) {
  const slip = doc.title === 'Appointment Slip';
  return <article className="wallet-paper" style={{ background: '#fff', color: '#102033', padding: '7%', overflowWrap: 'anywhere', fontSize: '1em' }}>
    <header className="flex items-center gap-4 border-b-2 border-teal-800 pb-5">
      <img src="/assets/logo.jpg" alt="" style={{ width: '13%', borderRadius: '50%' }} />
      <div><strong className="block font-serif" style={{ fontSize: '1.6em' }}>Barangay La Fortuna</strong>Resident document wallet</div>
    </header>
    <p className="my-6 border-2 border-red-800 p-2 text-center font-black" style={{ color: '#991b1b' }}>DEMO — NOT VALID FOR OFFICIAL USE</p>
    <h2 className="mb-2 text-center font-serif font-bold leading-tight" style={{ fontSize: '2em' }}>{doc.title}</h2>
    <p className="mb-8 text-center">{doc.id} · {status(doc)}</p>
    <dl className="grid gap-3" style={{ gridTemplateColumns: '30% 1fr' }}>
      <dt>Resident</dt><dd className="font-bold">{doc.holder}</dd>
      <dt>Address</dt><dd>{doc.location}, La Fortuna</dd>
      <dt>{slip ? 'Visit date' : 'Issued'}</dt><dd>{dateText(doc.issued)}</dd>
      {doc.expires && <><dt>Expires</dt><dd>{dateText(doc.expires)}</dd></>}
      <dt>{slip || doc.title === 'Official Receipt' ? 'Details' : 'Purpose'}</dt><dd>{doc.purpose}</dd>
    </dl>
    <p className="my-8">This sample illustrates a resident record in the La Fortuna portal. It does not certify identity, eligibility, payment or approval.</p>
    <footer className="flex items-end justify-between gap-3 border-t border-slate-300 pt-8 text-center" style={{ fontSize: '0.85em' }}>
      <span className="border-t border-dashed border-gray-500 pt-2">Signature placeholder</span>
      <span className="rounded-full border border-dashed border-gray-500 p-4">Seal</span>
      <span className="border border-dashed border-gray-500 p-3">QR placeholder</span>
    </footer>
  </article>;
}

// Render at a stable print width, independent of the viewer's zoom and filters.
export async function exportWalletPdf(docs: WalletDocument[]) {
  const [{ default: html2pdf }, { downloadPdf }] = await Promise.all([import('html2pdf.js'), import('../lib/pdfGenerator')]);
  const element = document.createElement('div');
  element.style.fontSize = '16px';
  const root = createRoot(element);
  try {
    flushSync(() => root.render(<>{docs.map(doc => <WalletPaper key={doc.id} doc={doc} />)}</>));
    const options = {
      margin: 0,
      pagebreak: { mode: ['css'], before: '.wallet-paper + .wallet-paper' },
      html2canvas: { scale: docs.length > 5 ? 1 : 1.5, useCORS: true },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' as const },
    };
    const blob: Blob = await html2pdf().set(options).from(element).outputPdf('blob');
    downloadPdf(blob, `La-Fortuna-demo-${docs.length === 1 ? docs[0].id : 'wallet'}.pdf`);
  } finally { root.unmount(); }
}
