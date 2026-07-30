import type { CertificateFormData } from './certificateGenerator';
import bagongPilipinasLogo from '../assets/bagongpilipinas.png';
import impasugongLogo from '../assets/impasugonglogo.png';
import laFortunaLogo from '../assets/lafortunalogo.png';
const watermarkLogo = '/Watermark.png';

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function upper(value: unknown): string {
  return escapeHtml(value).toUpperCase();
}

function formatCertDate(value: unknown): string {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  const date = /^\d{4}-\d{2}-\d{2}$/.test(raw)
    ? new Date(`${raw}T00:00:00`)
    : new Date(raw);
  if (Number.isNaN(date.getTime())) return upper(raw);
  return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }).toUpperCase();
}

function ordinalUpper(value: unknown): string {
  return escapeHtml(value).toUpperCase();
}

const barangayHeader = `
  <div style="text-align:center; margin-bottom:8px;">
    <p style="margin:0; font-size:11px; font-family:'EB Garamond',Georgia,serif;">Republic of the Philippines</p>
    <p style="margin:0; font-size:11px; font-family:'EB Garamond',Georgia,serif;">Province of Bukidnon</p>
    <p style="margin:0; font-size:11px; font-family:'EB Garamond',Georgia,serif;">Municipality of Impasugong</p>
    <p style="margin:0; font-size:14px; font-weight:bold; font-family:'EB Garamond',Georgia,serif; margin-top:4px;">BARANGAY LA FORTUNA</p>
    <p style="margin:0; font-size:11px; font-weight:bold; font-family:'EB Garamond',Georgia,serif;">Office of the Punong Barangay</p>
  </div>
`;

const barangayFooter = `
  <div style="margin-top:20px; padding-top:8px; border-top:1px solid #ccc; text-align:center; font-size:9px; color:#555; font-family:Lato,sans-serif;">
    <p style="margin:0;">Barangay Email Address: officiallafortuna@gmail.com</p>
    <p style="margin:0;">Barangay Hotline: +63 910 424 3535</p>
  </div>
`;

function getPreviewStyles(): string {
  return `
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      .certificate-page {
        width: 210mm;
        min-height: 297mm;
        padding: 25mm 20mm 20mm 20mm;
        font-family: 'EB Garamond', Georgia, serif;
        font-size: 13px;
        line-height: 1.7;
        color: #111;
        background: #fff;
        position: relative;
      }
      .certificate-page h1 {
        font-size: 18px;
        font-weight: bold;
        text-align: center;
        margin-bottom: 6px;
        letter-spacing: 0.5px;
      }
      .certificate-page h2 {
        font-size: 15px;
        font-weight: bold;
        text-align: center;
      }
      .certificate-page .body-text { margin-top: 12px; text-indent: 40px; }
      .certificate-page .info-row { margin-top: 8px; display: flex; gap: 4px; flex-wrap: wrap; }
      .signature-area { margin-top: 30px; display: flex; justify-content: space-between; align-items: flex-end; }
      .signature-block { text-align: center; min-width: 140px; }
      .signature-line { margin-top: 35px; border-top: 1px solid #333; padding-top: 4px; font-size: 12px; }
      .stamp-area { margin-top: 12px; text-align: right; font-size: 10px; font-style: italic; }
      .watermark {
        position: absolute; top: 50%; left: 50%; transform: translate(-50%,-50%);
        font-size: 100px; opacity: 0.04; font-weight: bold; pointer-events: none;
        white-space: nowrap; color: #000;
      }
      .draft-watermark {
        position: absolute; top: 50%; left: 50%; transform: translate(-50%,-50%) rotate(-30deg);
        font-size: 60px; opacity: 0.12; font-weight: bold; pointer-events: none; color: #e00;
        border: 3px solid #e00; padding: 8px 40px; border-radius: 8px;
      }
      .bc-clearance-page {
        width: 210mm;
        height: 297mm;
        min-height: 297mm;
        padding: 14mm 18mm 18mm 18mm;
        border: 1px solid #b8b8b8;
        overflow: hidden;
        font-family: 'Times New Roman', Times, serif;
        font-size: 3.45mm;
        line-height: 1.22;
        color: #000;
      }
      .bc-clearance-page strong { font-weight: 700; }
      .bc-watermark-img {
        position: absolute;
        left: 25mm;
        top: 76mm;
        width: 154mm;
        height: 154mm;
        object-fit: contain;
        opacity: 0.6;
        mix-blend-mode: multiply;
        pointer-events: none;
      }
      .bc-header {
        display: grid;
        grid-template-columns: 48mm 1fr 37mm;
        align-items: center;
        min-height: 29mm;
      }
      .bc-left-logos {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6mm;
      }
      .bc-logo {
        object-fit: contain;
        display: block;
      }
      .bc-logo-bagong { width: 18mm; height: 18mm; }
      .bc-logo-laf { width: 18mm; height: 18mm; }
      .bc-logo-imp { width: 20mm; height: 20mm; justify-self: center; }
      .bc-heading-text {
        text-align: center;
        line-height: 1.05;
        font-size: 11pt;
      }
      .bc-heading-text p { margin: 0; }
      .bc-heading-text h2 {
        margin: 2.4mm 0 0 0;
        font-size: 3.8mm;
        font-family: 'Times New Roman', Times, serif;
        font-weight: 700;
        letter-spacing: 0.5mm;
      }
      .bc-office-title {
        margin-top: 6mm;
        text-align: center;
        width: 100%;
      }
      .bc-office-title h2 {
        margin: 0;
        font-family: 'Times New Roman', Times, serif;
        font-size: 14pt;
        font-weight: 700;
        letter-spacing: 0.8mm;
        text-transform: uppercase;
      }
      .bc-office-line {
        margin-top: 1mm;
        border-top: 1px solid #000;
        padding-top: 0.8mm;
        width: 100%;
      }
      .bc-office-line span {
        display: block;
        font-size: 8pt;
        color: #222;
        font-family: 'Times New Roman', Times, serif;
      }
      .bc-title {
        margin: 8mm 0 6mm 0 !important;
        text-align: center !important;
        font-family: 'Times New Roman', Times, serif !important;
        font-size: 22pt !important;
        font-weight: 900 !important;
        letter-spacing: 0 !important;
      }
      .bc-cert-no {
        position: absolute;
        right: 12mm;
        top: 58mm;
        font-size: 9pt;
        color: #555;
      }
      .bc-info-section {
        position: relative;
        margin: 0 8mm;
      }
      .bc-row {
        display: grid;
        grid-template-columns: 34mm 4mm minmax(0, 1fr);
        align-items: center;
        min-height: 8mm;
        column-gap: 1.5mm;
        margin-bottom: 1.5mm;
      }
      .bc-label {
        font-size: 12pt;
        font-weight: 700;
        white-space: nowrap;
        line-height: 1.15;
      }
      .bc-label.small {
        font-size: 12pt;
        font-weight: 400;
      }
      .bc-colon {
        font-size: 12pt;
        font-weight: 700;
      }
      .bc-value {
        font-size: 12pt;
        font-weight: 700;
        text-decoration: underline;
        text-underline-offset: 0.6mm;
        line-height: 1.2;
        min-width: 0;
      }
      .bc-small-row { min-height: 8mm; }
      .bc-signature-row { margin-bottom: 0; }
      .bc-name-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        column-gap: 5mm;
        align-items: end;
      }
      .bc-name-grid div {
        text-align: center;
        line-height: 1;
      }
      .bc-name-grid strong {
        display: block;
        font-family: 'Arial Black', Arial, sans-serif;
        font-size: 12pt;
        text-decoration: underline;
        text-underline-offset: 0.55mm;
        line-height: 1.1;
      }
      .bc-name-grid span {
        display: block;
        margin-top: 1mm;
        font-size: 11pt;
        font-weight: 700;
        line-height: 1;
      }
      .bc-signature-line {
        height: 4mm;
        min-width: 55mm;
        text-decoration: none;
        border-bottom: 1px solid #000;
      }
      .bc-thumb-box {
        position: absolute;
        right: 10mm;
        top: 45mm;
        width: 28mm;
        height: 24mm;
        border: 2px solid #000;
        background: rgba(255,255,255,0.15);
      }
      .bc-body {
        position: relative;
        z-index: 1;
        margin: 6mm 8mm 0 8mm;
        font-size: 12pt;
        line-height: 1.35;
      }
      .bc-to {
        margin: 0 0 4mm 0;
        font-size: 12pt;
        font-weight: 700;
      }
      .bc-indent {
        margin: 0 0 2.5mm 0;
        text-indent: 10mm;
        text-align: justify;
        font-size: 12pt;
        line-height: 1.35;
      }
      .bc-issued {
        margin-top: 4mm;
        text-align: center;
      }
      .bc-authority {
        margin-top: 3mm;
        font-size: 10pt;
      }
      .bc-approval-section {
        display: grid;
        grid-template-columns: 1fr 1fr;
        align-items: end;
        margin: 3mm 8mm 0 8mm;
        padding-bottom: 3mm;
      }
      .bc-stamp-box {
        border: 2px solid #0c2f74;
        text-align: center;
        padding: 1.4mm 2mm;
        font-size: 8pt;
        line-height: 1.15;
        background: #fff;
        width: 34mm;
      }
      .bc-stamp-box img {
        width: 5.2mm;
        height: 5.2mm;
        object-fit: contain;
        margin: 0 auto 0.6mm auto;
        display: block;
      }
      .bc-stamp-box p { margin: 0; }
      .bc-or-number {
        font-size: 7pt;
      }
      .bc-or-number span {
        display: inline-block;
        min-width: 18mm;
        border-bottom: 1px solid #000;
        font-size: 7pt;
      }
      .bc-signatory {
        text-align: center;
        padding-right: 8mm;
      }
      .bc-signatory strong {
        display: block;
        font-family: 'Bookman Old Style', 'Book Antiqua', 'Palatino Linotype', serif;
        font-size: 14pt;
        font-weight: 700;
      }
      .bc-signatory span {
        display: block;
        font-size: 11pt;
        font-style: italic;
      }
      .bc-footer {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 3mm;
        height: 6.4mm;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 7mm;
        background: #7f90ad;
        color: #fff;
        font-size: 10pt;
      }
      .bc-footer strong {
        color: #ff6f61;
        text-decoration: underline;
      }
    </style>
  `;
}

export function renderBarangayClearanceHtml(
  data: CertificateFormData,
  isDraft: boolean,
  certificateNumber?: string
): string {
  const cn = isDraft ? 'DRAFT' : (certificateNumber || '');
  const familyName = upper(data.family_name);
  const firstName = upper(data.first_name);
  const middleName = upper(data.middle_name);
  const address = upper(data.requestor_address);
  const placeOfBirth = upper(data.place_of_birth);
  const birthDate = formatCertDate(data.date_of_birth);
  const civilStatus = upper(data.civil_status);
  const ctcNumber = upper(data.ctc_number);
  const ctcIssueDate = formatCertDate(data.ctc_issue_date);
  const ctcIssuePlace = upper(data.ctc_issue_place);
  const rawPurpose = String(data.purpose || '');
  const purpose = escapeHtml(rawPurpose === 'Other' && data.purpose_other ? String(data.purpose_other) : rawPurpose || 'any legal purposes');
  const issueDay = ordinalUpper(data.issue_day_ordinal);
  const issueMonth = upper(data.issue_month);
  const issueYear = escapeHtml(data.issue_year);
  const signatoryName = upper(data.signatory_name || 'ROSELOU H. TURTOSA');
  const signatoryPosition = escapeHtml(data.signatory_position || 'Punong Barangay');
  const documentFee = escapeHtml(data.document_fee || '50.00');
  const orNumber = escapeHtml(data.or_number || '');

  return `<!DOCTYPE html><html><head><meta charset="utf-8">${getPreviewStyles()}</head><body>
    <div class="certificate-page bc-clearance-page">
      ${isDraft ? '<div class="draft-watermark">DRAFT PREVIEW</div>' : ''}
      <img class="bc-watermark-img" src="${watermarkLogo}" alt="" />

      <header class="bc-header">
        <div class="bc-left-logos">
          <img class="bc-logo bc-logo-bagong" src="${bagongPilipinasLogo}" alt="Bagong Pilipinas" />
          <img class="bc-logo bc-logo-laf" src="${laFortunaLogo}" alt="La Fortuna" />
        </div>
        <div class="bc-heading-text">
          <p>Republic of the Philippines</p>
          <p>Province of Bukidnon</p>
          <p>Municipality of Impasugong</p>
          <h2>BARANGAY LA FORTUNA</h2>
        </div>
        <img class="bc-logo bc-logo-imp" src="${impasugongLogo}" alt="Impasugong" />
      </header>

      <div class="bc-office-title">
        <h2>OFFICE OF THE PUNONG BARANGAY</h2>
        <div class="bc-office-line">
          <span>On services rendered in the Barangay</span>
        </div>
      </div>

      <h1 class="bc-title">BARANGAY CLEARANCE</h1>
      ${cn ? `<p class="bc-cert-no">${escapeHtml(cn)}</p>` : ''}

      <section class="bc-info-section">
        <div class="bc-row bc-name-row">
          <div class="bc-label">NAME</div>
          <div class="bc-colon">:</div>
          <div class="bc-name-grid">
            <div><strong>${familyName}</strong><span>(Family Name)</span></div>
            <div><strong>${firstName}</strong><span>(First Name)</span></div>
            <div><strong>${middleName}</strong><span>(Middle)</span></div>
          </div>
        </div>
        <div class="bc-row"><div class="bc-label">ADDRESS</div><div class="bc-colon">:</div><div class="bc-value">${address}</div></div>
        <div class="bc-row"><div class="bc-label">PLACE OF BIRTH</div><div class="bc-colon">:</div><div class="bc-value">${placeOfBirth}</div></div>
        <div class="bc-row"><div class="bc-label">DATE OF BIRTH</div><div class="bc-colon">:</div><div class="bc-value">${birthDate}</div></div>
        <div class="bc-row"><div class="bc-label">CIVIL STATUS</div><div class="bc-colon">:</div><div class="bc-value">${civilStatus}</div></div>
        <div class="bc-row"><div class="bc-label">CTC NO</div><div class="bc-colon">:</div><div class="bc-value">${ctcNumber}</div></div>
        <div class="bc-row bc-small-row"><div class="bc-label small">Issued on:</div><div class="bc-colon">:</div><div class="bc-value">${ctcIssueDate}</div></div>
        <div class="bc-row bc-small-row"><div class="bc-label small">Issued at</div><div class="bc-colon">:</div><div class="bc-value">${ctcIssuePlace}</div></div>
        <div class="bc-row bc-signature-row"><div class="bc-label">SIGNATURE</div><div class="bc-colon">:</div><div class="bc-value bc-signature-line"></div></div>
        <div class="bc-thumb-box"></div>
      </section>

      <section class="bc-body">
        <p class="bc-to">TO WHOM IT MAY CONCERN:</p>
        <p class="bc-indent"><strong>THIS IS TO CERTIFY</strong> that the above person whose signature and right thumb mark appears below has requested clearance from this office.</p>
        <p class="bc-indent"><strong>THIS IS TO CERTIFY FURTHER</strong> that he / she <strong>has no derogatory records on file</strong> and that her/ his <strong>character &amp; moral reputation in the community are known to be good.</strong></p>
        <p class="bc-indent"><strong>THIS BARANGAY CLEARANCE</strong> is issued upon request of the above-named person for any ${purpose}.</p>
        <p class="bc-issued">Given this <strong><u>${issueDay}</u></strong> day of <strong><u>${issueMonth}</u></strong>, ${issueYear} at Barangay La Fortuna, Impasugong, Bukidnon.</p>
        <p class="bc-authority">By the authority of the Punong Barangay HON. <strong>${signatoryName}</strong></p>
      </section>

      <div class="bc-approval-section">
        <div class="bc-stamp-box">
          <img src="${laFortunaLogo}" alt="Barangay seal" />
          <p>BARANGAY DOC.<br />STAMP</p>
          <p>₱ ${documentFee}</p>
          <p class="bc-or-number">
            O.R. No. <span>${orNumber}</span>
          </p>
        </div>

        <div class="bc-signatory">
          <strong>${signatoryName}</strong>
          <span>${signatoryPosition}</span>
        </div>
      </div>

      <footer class="bc-footer">
        <span>Barangay Email address: <strong>officiallafortuna@gmail.com</strong></span>
        <span>Barangay Hotline: <strong>+63 910 424 3535</strong></span>
      </footer>
    </div>
  </body></html>`;
}

function getIndigencyStyles(): string {
  return `
    <style>
      @page { size: A4; margin: 0; }
      * { box-sizing: border-box; }
      html, body { margin: 0; padding: 0; width: 210mm; min-height: 297mm; background: #ffffff; }
      body { font-family: "Times New Roman", Times, serif; color: #000000; }

      .indigency-page {
        position: relative;
        width: 210mm;
        height: 297mm;
        overflow: hidden;
        padding: 14mm 25mm 17mm;
        background: #ffffff;
        border: 1px solid #b9b9b9;
      }

      .indigency-watermark {
        position: absolute;
        left: 50%;
        top: 57%;
        transform: translate(-50%, -50%);
        width: 152mm;
        height: 152mm;
        object-fit: contain;
        opacity: 0.35;
        pointer-events: none;
        z-index: 0;
      }

      .indigency-cert-no {
        position: absolute;
        top: 14mm;
        right: 25mm;
        font-size: 8pt;
        color: #666;
        z-index: 1;
      }

      .indigency-header,
      .indigency-office,
      .indigency-title,
      .indigency-body,
      .indigency-signatory,
      .indigency-note,
      .indigency-footer {
        position: relative;
        z-index: 1;
      }

      .indigency-header {
        display: grid;
        grid-template-columns: 42mm 1fr 32mm;
        align-items: center;
        min-height: 31mm;
      }

      .indigency-header-left {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 3mm;
      }

      .indigency-logo { display: block; object-fit: contain; }
      .indigency-logo-bagong { width: 19mm; height: 19mm; }
      .indigency-logo-lafortuna { width: 20mm; height: 20mm; }
      .indigency-logo-impasugong { width: 22mm; height: 22mm; justify-self: center; }

      .indigency-government { text-align: center; line-height: 1.05; }
      .indigency-government p { margin: 0; font-size: 9pt; }
      .indigency-government .municipality { margin-top: 1mm; font-size: 10pt; font-weight: 700; }
      .indigency-government .barangay { margin-top: 1mm; font-size: 11pt; font-weight: 700; letter-spacing: 0.4mm; }

      .indigency-office { margin-top: 1mm; width: 100%; text-align: center; }
      .indigency-office h2 {
        margin: 0; padding-bottom: 1mm;
        font-family: Arial, Helvetica, sans-serif;
        font-size: 13pt; line-height: 1; font-weight: 700;
        color: #777777; letter-spacing: 0.25mm;
      }
      .indigency-office-line {
        position: relative; height: 5.5mm;
        border-top: 1px solid #444444; text-align: center;
      }
      .indigency-office-line span {
        position: relative; top: 0.5mm; display: inline-block;
        padding: 0 2.5mm; background: #ffffff;
        font-size: 7pt; line-height: 1; color: #444444;
      }

      .indigency-title {
        margin: 9mm 0 9mm; text-align: center;
        font-size: 20pt; line-height: 1; font-weight: 700;
        text-transform: uppercase;
      }

      .indigency-body { margin: 0; font-size: 11pt; line-height: 1.65; }
      .indigency-to { margin: 0 0 6mm; font-size: 10.5pt; font-weight: 700; }
      .indigency-paragraph { margin: 0 0 6mm; text-align: justify; text-indent: 13mm; }
      .indigency-paragraph strong { font-weight: 700; }
      .indigency-requestor-name { font-weight: 700; text-decoration: underline; text-underline-offset: 1mm; text-transform: uppercase; }
      .indigency-purpose { font-weight: 700; text-transform: uppercase; }

      .indigency-issued { margin: 7mm 0 0; text-align: justify; text-indent: 13mm; }
      .indigency-issued strong { font-weight: 700; }
      .indigency-issued-value { text-decoration: underline; text-underline-offset: 1mm; }

      .indigency-signatory { width: 67mm; margin: 18mm auto 0; text-align: center; }
      .indigency-signatory strong { display: block; font-size: 12pt; line-height: 1.1; font-weight: 700; text-transform: uppercase; }
      .indigency-signatory span { display: block; margin-top: 1mm; font-size: 10pt; line-height: 1; }

      .indigency-note {
        position: absolute; left: 25mm; bottom: 69mm;
        font-size: 6.5pt; font-style: italic;
      }

      .indigency-footer {
        position: absolute; left: 0; right: 0; bottom: 6mm; height: 7mm;
        display: flex; align-items: center; justify-content: center;
        gap: 7mm; padding: 0 6mm;
        background: #8093b3; color: #ffffff;
        font-size: 8pt; white-space: nowrap;
      }
      .indigency-footer .email { color: #ff7777; font-weight: 700; text-decoration: underline; }
      .indigency-footer .hotline { font-weight: 700; }

      .indigency-draft {
        position: absolute; left: 50%; top: 50%; z-index: 10;
        transform: translate(-50%, -50%) rotate(-30deg);
        padding: 5mm 13mm;
        border: 2px solid rgba(210,0,0,0.18);
        color: rgba(210,0,0,0.18);
        font-family: Arial, Helvetica, sans-serif;
        font-size: 34pt; font-weight: 700;
        pointer-events: none;
      }

      @media print {
        html, body { width: 210mm; height: 297mm; background: #ffffff; }
        .indigency-page { margin: 0; border: none; page-break-inside: avoid; break-inside: avoid; }
      }
    </style>
  `;
}

export function renderIndigencyHtml(
  data: CertificateFormData,
  isDraft: boolean,
  certificateNumber?: string
): string {
  const cn = isDraft ? 'DRAFT' : (certificateNumber || '');
  const prefix = escapeHtml(String(data.requestor_prefix || 'MS.'));
  const requestorName = upper(String(data.requestor_name || ''));
  const citizenship = escapeHtml(String(data.citizenship || 'Filipino'));
  const civilStatus = escapeHtml(String(data.civil_status || ''));
  const completeAddress = upper(String(data.requestor_address || ''));

  const pronoun = String(data.pronoun || 'His');
  const pronounPossessive = pronoun === 'His' ? 'his' : pronoun === 'Her' ? 'her' : 'their';

  const rawPurpose = String(data.purpose || '');
  const purpose = upper(rawPurpose === 'Other' && data.purpose_other ? String(data.purpose_other) : rawPurpose);
  const beneficiaryRelationship = escapeHtml(String(data.beneficiary_relationship || ''));
  const beneficiaryName = escapeHtml(String(data.beneficiary_name || ''));

  const issueDay = escapeHtml(String(data.issue_day_ordinal || ''));
  const issueMonth = upper(String(data.issue_month || ''));
  const issueYear = escapeHtml(String(data.issue_year || ''));

  const signatoryName = upper(String(data.signatory_name || 'ROSELOU H. TURTOSA'));
  const signatoryPosition = escapeHtml(String(data.signatory_position || 'Punong Barangay'));

  const hasBeneficiary = Boolean(beneficiaryName || beneficiaryRelationship);
  const beneficiarySentence = hasBeneficiary
    ? `for ${pronounPossessive} ${beneficiaryRelationship} ${beneficiaryName}.`
    : '.';

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /><title>Certificate of Indigency</title>${getIndigencyStyles()}</head><body>
    <main class="indigency-page">
      ${isDraft ? '<div class="indigency-draft">DRAFT PREVIEW</div>' : ''}
      ${cn ? `<div class="indigency-cert-no">${escapeHtml(cn)}</div>` : ''}

      <img class="indigency-watermark" src="${watermarkLogo}" alt="" />

      <header class="indigency-header">
        <div class="indigency-header-left">
          <img class="indigency-logo indigency-logo-bagong" src="${bagongPilipinasLogo}" alt="Bagong Pilipinas" />
          <img class="indigency-logo indigency-logo-lafortuna" src="${laFortunaLogo}" alt="La Fortuna" />
        </div>
        <div class="indigency-government">
          <p>Republic of the Philippines</p>
          <p>Province of Bukidnon</p>
          <p class="municipality">MUNICIPALITY OF IMPASUGONG</p>
          <p class="barangay">BARANGAY LA FORTUNA</p>
        </div>
        <img class="indigency-logo indigency-logo-impasugong" src="${impasugongLogo}" alt="Impasugong" />
      </header>

      <section class="indigency-office">
        <h2>OFFICE OF THE PUNONG BARANGAY</h2>
        <div class="indigency-office-line">
          <span>On services rendered in the Barangay</span>
        </div>
      </section>

      <h1 class="indigency-title">CERTIFICATE OF INDIGENCY</h1>

      <section class="indigency-body">
        <p class="indigency-to">TO WHOM IT MAY CONCERN:</p>
        <p class="indigency-paragraph">
          <strong>THIS IS TO CERTIFY</strong> that
          <span class="indigency-requestor-name">${prefix} ${requestorName}</span>
          ${citizenship}, legal age, ${civilStatus}, a resident of ${completeAddress}.
        </p>
        <p class="indigency-paragraph">
          <strong>THIS CERTIFIES FURTHER</strong> that ${pronounPossessive} family is found Indigent after the assessment made by this office regarding their family's annual earnings.
        </p>
        <p class="indigency-paragraph">
          <strong>THIS CERTIFICATION</strong> is being issued upon verbal request of the above-named person for
          <span class="indigency-purpose">${purpose}</span>
          ${beneficiarySentence}
        </p>
        <p class="indigency-issued">
          <strong>ISSUED</strong> this
          <strong class="indigency-issued-value">${issueDay}</strong> day of
          <strong class="indigency-issued-value">${issueMonth} ${issueYear}</strong>,
          at Barangay La Fortuna, Impasugong, Bukidnon.
        </p>
      </section>

      <section class="indigency-signatory">
        <strong>${signatoryName}</strong>
        <span>${signatoryPosition}</span>
      </section>

      <p class="indigency-note">Not Valid Without Seal</p>

      <footer class="indigency-footer">
        <span>Barangay Email address: <span class="email">officiallafortuna@gmail.com</span></span>
        <span>Barangay Hotline: <span class="hotline">+63 910 424 3535</span></span>
      </footer>
    </main>
  </body></html>`;
}

function getBusinessClearanceStyles(): string {
  return `
    <style>
      @page { size: A4; margin: 0; }
      * { box-sizing: border-box; }
      html, body { width: 210mm; height: 297mm; margin: 0; padding: 0; background: #ffffff; }
      body { font-family: "Times New Roman", Times, serif; color: #000000; }

      .business-page {
        position: relative; width: 210mm; height: 297mm; overflow: hidden;
        padding: 12mm 28mm 18mm; background: #ffffff; border: 1px solid #b9b9b9;
      }

      .business-watermark {
        position: absolute; left: 50%; top: 55%; transform: translate(-50%, -50%);
        width: 150mm; height: 150mm; object-fit: contain;
        opacity: 0.35; pointer-events: none; z-index: 0;
      }

      .business-cert-no {
        position: absolute; top: 12mm; right: 28mm;
        font-size: 8pt; color: #666; z-index: 1;
      }

      .business-draft {
        position: absolute; left: 50%; top: 50%; z-index: 10;
        transform: translate(-50%, -50%) rotate(-30deg);
        padding: 5mm 13mm;
        border: 2px solid rgba(210,0,0,0.18);
        color: rgba(210,0,0,0.18);
        font-family: Arial, Helvetica, sans-serif;
        font-size: 34pt; font-weight: 700; pointer-events: none;
      }

      .business-header,
      .business-office,
      .business-title,
      .business-content,
      .business-signatory,
      .business-stamp,
      .business-footer { position: relative; z-index: 1; }

      .business-header {
        display: grid; grid-template-columns: 43mm 1fr 31mm;
        align-items: center; min-height: 31mm;
      }
      .business-header-left { display: flex; align-items: center; justify-content: center; gap: 3mm; }
      .business-logo { display: block; object-fit: contain; }
      .business-logo-impasugong { width: 20mm; height: 20mm; }
      .business-logo-lafortuna { width: 20mm; height: 20mm; }
      .business-logo-bagong { width: 21mm; height: 21mm; justify-self: center; }

      .business-government { text-align: center; line-height: 1.05; }
      .business-government p { margin: 0; font-size: 8.5pt; }
      .business-government .municipality { margin-top: 1mm; font-size: 9.5pt; font-weight: 700; }
      .business-government .barangay { margin-top: 1mm; font-size: 11pt; font-weight: 700; letter-spacing: 0.35mm; }

      .business-office { margin-top: 1mm; width: 100%; text-align: center; }
      .business-office h2 {
        margin: 0; padding-bottom: 1mm;
        font-family: Arial, Helvetica, sans-serif; font-size: 13pt; line-height: 1; font-weight: 700;
        letter-spacing: 0.25mm; color: #777777;
      }
      .business-office-line { position: relative; height: 5.2mm; border-top: 1px solid #444444; text-align: center; }
      .business-office-line span {
        position: relative; top: 0.5mm; display: inline-block; padding: 0 2.5mm;
        background: #ffffff; font-size: 7pt; line-height: 1; color: #444444;
      }

      .business-title {
        margin: 6mm 0 3mm; text-align: center;
        font-size: 20pt; line-height: 1; font-weight: 900; text-transform: uppercase;
      }
      .business-granted { margin: 0 0 4mm; text-align: center; font-size: 13pt; font-weight: 700; }
      .business-requestor {
        width: 126mm; margin: 0 auto 5mm; padding-bottom: 1mm;
        border-bottom: 1.5px solid #000000; text-align: center;
        font-size: 18pt; line-height: 1; font-weight: 900; text-transform: uppercase;
      }

      .business-content { font-size: 11pt; line-height: 1.5; }
      .business-paragraph { margin: 0 0 2mm; text-align: center; }
      .business-underline {
        display: inline-block; min-width: 18mm; padding: 0 1mm;
        border-bottom: 1px solid #000000; font-weight: 700;
      }
      .business-name {
        margin: 7mm 0 3mm; text-align: center;
        font-size: 20pt; line-height: 1.1; font-weight: 900; text-transform: uppercase;
      }
      .business-activities { min-height: 20mm; margin: 0 0 4mm 2mm; padding: 0; list-style: none; font-size: 12pt; line-height: 1.15; font-weight: 700; }
      .business-activities li { margin: 0; }
      .business-activities li::before { content: "-"; margin-right: 1mm; }
      .business-address { margin: 1mm 0 5mm; text-align: center; font-size: 11pt; }
      .business-validity { margin: 0; text-align: center; font-size: 12pt; line-height: 1.25; font-weight: 700; text-transform: uppercase; }
      .business-validity-value { text-decoration: underline; text-underline-offset: 1mm; }
      .business-ordinance { margin: 0 0 5mm; text-align: left; font-size: 11pt; }
      .business-issued { margin: 0; text-indent: 14mm; text-align: justify; font-size: 11pt; line-height: 1.55; }
      .business-issued strong { font-weight: 700; }
      .business-issued-value { text-decoration: underline; text-underline-offset: 1mm; }

      .business-signatory { width: 68mm; margin: 13mm auto 0; text-align: center; }
      .business-signatory strong { display: block; font-size: 12pt; line-height: 1.1; font-weight: 700; text-transform: uppercase; }
      .business-signatory span { display: block; margin-top: 0.5mm; font-size: 10pt; line-height: 1.05; font-style: italic; }

      .business-stamp {
        position: absolute; left: 31mm; bottom: 34mm; width: 42mm; height: 30mm;
        border: 2px solid #0d3379; padding: 1.5mm; text-align: center;
        background: #ffffff; font-size: 8pt; line-height: 1.05;
      }
      .business-stamp img { display: block; width: 6mm; height: 6mm; margin: 0 auto 1mm; object-fit: contain; }
      .business-stamp p { margin: 0.3mm 0; }
      .business-or-number { display: flex; align-items: flex-end; gap: 1mm; margin-top: 1mm; white-space: nowrap; }
      .business-or-number span { display: inline-block; flex: 1; min-width: 18mm; min-height: 3mm; border-bottom: 1px solid #000000; overflow: hidden; font-size: 7pt; }

      .business-footer {
        position: absolute; left: 0; right: 0; bottom: 7mm; height: 7mm;
        display: flex; align-items: center; justify-content: center; gap: 7mm;
        padding: 0 5mm; background: #8093b3; color: #ffffff; font-size: 8pt; white-space: nowrap;
      }
      .business-footer .email { color: #ff7777; font-weight: 700; text-decoration: underline; }
      .business-footer .hotline { font-weight: 700; }

      @media print {
        html, body { width: 210mm; height: 297mm; background: #ffffff; }
        .business-page { margin: 0; border: none; page-break-inside: avoid; break-inside: avoid; }
      }
    </style>
  `;
}

export function renderBusinessClearanceHtml(
  data: CertificateFormData,
  isDraft: boolean,
  certificateNumber?: string
): string {
  const cn = isDraft ? 'DRAFT' : (certificateNumber || '');
  const requestorName = upper(String(data.requestor_name || ''));
  const ctcNumber = escapeHtml(String(data.ctc_number || ''));
  const ctcIssueDate = formatCertDate(data.ctc_issue_date);
  const ctcIssuePlace = escapeHtml(String(data.ctc_issue_place || ''));

  const businessType = String(data.business_type || '');
  const businessTypeOther = String(data.business_type_other || '');
  const effectiveType = businessType === 'Other' ? businessTypeOther : businessType;
  const businessName = upper(String(data.business_name || effectiveType || ''));
  const businessAddress = escapeHtml(String(data.business_address || ''));

  const validUntil = formatCertDate(data.valid_until);

  const issueDay = escapeHtml(String(data.issue_day_ordinal || ''));
  const issueMonth = upper(String(data.issue_month || ''));
  const issueYear = escapeHtml(String(data.issue_year || ''));

  const signatoryName = upper(String(data.signatory_name || 'NARCISA D. IGLORIA'));
  const signatoryPosition = escapeHtml(String(data.signatory_position || 'Sangguniang Barangay'));
  const secondaryPosition = escapeHtml(String(data.signatory_secondary_position || ''));

  const documentFee = escapeHtml(String(data.document_fee || '30.00'));
  const orNumber = escapeHtml(String(data.or_number || ''));

  const rawActivities = Array.isArray(data.business_activities)
    ? data.business_activities
    : String(data.business_activities || '').split('\n');
  const activities = rawActivities.map((a) => String(a).trim()).filter(Boolean);

  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /><title>Business Clearance</title>${getBusinessClearanceStyles()}</head><body>
    <main class="business-page">
      ${isDraft ? '<div class="business-draft">DRAFT PREVIEW</div>' : ''}
      ${cn ? `<div class="business-cert-no">${escapeHtml(cn)}</div>` : ''}

      <img class="business-watermark" src="${watermarkLogo}" alt="" />

      <header class="business-header">
        <div class="business-header-left">
          <img class="business-logo business-logo-impasugong" src="${impasugongLogo}" alt="Impasugong" />
          <img class="business-logo business-logo-lafortuna" src="${laFortunaLogo}" alt="La Fortuna" />
        </div>
        <div class="business-government">
          <p>Republic of the Philippines</p>
          <p>Province of Bukidnon</p>
          <p class="municipality">MUNICIPALITY OF IMPASUGONG</p>
          <p class="barangay">BARANGAY LA FORTUNA</p>
        </div>
        <img class="business-logo business-logo-bagong" src="${bagongPilipinasLogo}" alt="Bagong Pilipinas" />
      </header>

      <section class="business-office">
        <h2>OFFICE OF THE PUNONG BARANGAY</h2>
        <div class="business-office-line">
          <span>On services rendered in the Barangay</span>
        </div>
      </section>

      <h1 class="business-title">BUSINESS CLEARANCE</h1>
      <p class="business-granted">IS HEREBY GRANTED TO</p>
      <div class="business-requestor">${requestorName}</div>

      <section class="business-content">
        <p class="business-paragraph">Resident of La Fortuna, Impasugong, Bukidnon with Community</p>
        <p class="business-paragraph">
          Tax Certificate No. <span class="business-underline">${ctcNumber}</span>
          issued on <span class="business-underline">${ctcIssueDate}</span>
          at <span class="business-underline">${ctcIssuePlace}</span>
        </p>
        <p class="business-paragraph">with business to engage/operate.</p>
        <h2 class="business-name">${businessName}</h2>
        ${activities.length > 0 ? `<ul class="business-activities">${activities.map((a) => `<li>${escapeHtml(a)}</li>`).join('')}</ul>` : ''}
        <p class="business-address">At ${businessAddress}.</p>
        <p class="business-validity">
          THIS CLEARANCE IS VALID UNTIL <span class="business-validity-value">${validUntil}</span>.
        </p>
        <p class="business-ordinance">Pursuant to Barangay Tax Ordinance.</p>
        <p class="business-issued">
          <strong>ISSUED</strong> this
          <strong class="business-issued-value">${issueDay}</strong> day of
          <strong class="business-issued-value">${issueMonth}, ${issueYear}</strong>
          at Barangay La Fortuna, Impasugong, Bukidnon.
        </p>
      </section>

      <section class="business-signatory">
        <strong>${signatoryName}</strong>
        <span>${signatoryPosition}</span>
        ${secondaryPosition ? `<span>${secondaryPosition}</span>` : ''}
      </section>

      <aside class="business-stamp">
        <img src="${laFortunaLogo}" alt="Barangay seal" />
        <p>BARANGAY DOC.<br />STAMP</p>
        <p>₱ ${documentFee}</p>
        <p class="business-or-number">O.R. No. <span>${orNumber}</span></p>
      </aside>

      <footer class="business-footer">
        <span>Barangay Email address: <span class="email">officiallafortuna@gmail.com</span></span>
        <span>Barangay Hotline: <span class="hotline">+63 910 424 3535</span></span>
      </footer>
    </main>
  </body></html>`;
}

export function renderCertificateHtml(
  typeCode: string,
  data: CertificateFormData,
  isDraft: boolean,
  certificateNumber?: string
): string {
  switch (typeCode) {
    case 'BARANGAY_CLEARANCE':
      return renderBarangayClearanceHtml(data, isDraft, certificateNumber);
    case 'INDIGENCY':
      return renderIndigencyHtml(data, isDraft, certificateNumber);
    case 'BUSINESS_CLEARANCE':
      return renderBusinessClearanceHtml(data, isDraft, certificateNumber);
    default:
      return '';
  }
}
