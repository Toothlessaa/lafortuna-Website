import html2pdf from 'html2pdf.js';

function waitForImages(clonedDoc: Document): Promise<void[]> {
  const images = clonedDoc.querySelectorAll('img');
  return Promise.all(
    Array.from(images).map((img) => {
      if (img.complete) return Promise.resolve();
      return new Promise<void>((resolve) => {
        img.onload = () => resolve();
        img.onerror = () => resolve();
      });
    })
  );
}

export async function generatePdfFromElement(
  element: HTMLElement,
  filename: string
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const opt = {
      margin: 0,
      filename,
      image: { type: 'jpeg' as const, quality: 0.98 },
      html2canvas: {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        letterRendering: true,
        onclone: (_clonedDoc: Document, clonedElement: HTMLElement) => {
          clonedElement.style.transform = 'none';
          return waitForImages(_clonedDoc) as Promise<unknown>;
        },
      },
      jsPDF: {
        unit: 'mm',
        format: 'a4',
        orientation: 'portrait' as const,
      },
      pagebreak: { mode: ['avoid-all', 'css', 'legacy'] as string[] },
    };

    html2pdf()
      .set(opt)
      .from(element)
      .outputPdf('blob')
      .then((blob: Blob) => resolve(blob))
      .catch((err: Error) => reject(err));
  });
}

export async function generatePdfBlob(element: HTMLElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const opt = {
      margin: 0,
      image: { type: 'jpeg' as const, quality: 0.98 },
      html2canvas: {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        letterRendering: true,
        onclone: (_clonedDoc: Document, clonedElement: HTMLElement) => {
          clonedElement.style.transform = 'none';
          return waitForImages(_clonedDoc) as Promise<unknown>;
        },
      },
      jsPDF: {
        unit: 'mm',
        format: 'a4',
        orientation: 'portrait' as const,
      },
      pagebreak: { mode: ['avoid-all', 'css', 'legacy'] as string[] },
    };

    html2pdf()
      .set(opt)
      .from(element)
      .outputPdf('blob')
      .then((blob: Blob) => resolve(blob))
      .catch((err: Error) => reject(err));
  });
}

export function downloadPdf(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function printHtml(htmlContent: string): void {
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    window.print();
    return;
  }

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <title>Print Certificate</title>
        <style>
          @page { size: A4; margin: 0; }
          body { margin: 0; padding: 0; }
          @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
        </style>
      </head>
      <body>
        ${htmlContent.replace(/<div class="certificate-page/g, '<div style="transform:none" class="certificate-page')}
      </body>
    </html>
  `);
  printWindow.document.close();
  printWindow.focus();
  const images = printWindow.document.querySelectorAll('img');
  let loaded = 0;
  const total = images.length;
  if (total === 0) { printWindow.print(); return; }
  images.forEach((img) => {
    if (img.complete) { loaded++; if (loaded >= total) printWindow.print(); }
    else { img.onload = () => { loaded++; if (loaded >= total) printWindow.print(); }; img.onerror = () => { loaded++; if (loaded >= total) printWindow.print(); }; }
  });
}
