import type { CertificateField } from '../types';

export const CERTIFICATE_FIELD_CONFIGS: Record<string, CertificateField[]> = {
  BARANGAY_CLEARANCE: [
    { name: 'family_name', label: 'Family Name', type: 'text', required: true, placeholder: 'e.g. Dela Cruz' },
    { name: 'first_name', label: 'First Name', type: 'text', required: true, placeholder: 'e.g. Juan' },
    { name: 'middle_name', label: 'Middle Name', type: 'text', required: false, placeholder: 'e.g. Santos' },
    { name: 'suffix', label: 'Suffix', type: 'select', required: false, options: [
      { label: 'None', value: '' },
      { label: 'Jr.', value: 'Jr.' },
      { label: 'Sr.', value: 'Sr.' },
      { label: 'II', value: 'II' },
      { label: 'III', value: 'III' },
      { label: 'IV', value: 'IV' },
      { label: 'V', value: 'V' },
    ]},
    { name: 'requestor_address', label: 'Complete Address', type: 'text', required: true, placeholder: 'e.g. Purok 2, La Fortuna, Impasugong, Bukidnon' },
    { name: 'place_of_birth', label: 'Place of Birth', type: 'text', required: true, placeholder: 'e.g. Impasugong, Bukidnon' },
    { name: 'date_of_birth', label: 'Date of Birth', type: 'date', required: true },
    {
      name: 'civil_status', label: 'Civil Status', type: 'select', required: true,
      options: [
        { label: 'Single', value: 'Single' },
        { label: 'Married', value: 'Married' },
        { label: 'Widowed', value: 'Widowed' },
        { label: 'Separated', value: 'Separated' },
      ],
    },
    { name: 'ctc_number', label: 'CTC Number', type: 'text', required: false, placeholder: 'e.g. 12345678' },
    { name: 'ctc_issue_date', label: 'CTC Issue Date', type: 'date', required: false },
    { name: 'ctc_issue_place', label: 'CTC Issue Place', type: 'text', required: false, placeholder: 'e.g. Impasugong, Bukidnon' },
    {
      name: 'purpose', label: 'Purpose', type: 'select', required: true,
      options: [
        { label: 'Employment', value: 'Employment' },
        { label: 'Scholarship', value: 'Scholarship' },
        { label: 'Bank Loan', value: 'Bank Loan' },
        { label: 'Travel', value: 'Travel' },
        { label: 'Legal Requirement', value: 'Legal Requirement' },
        { label: 'School Requirement', value: 'School Requirement' },
        { label: 'Other', value: 'Other' },
      ],
    },
    { name: 'purpose_other', label: 'Specify Purpose', type: 'text', required: false, placeholder: 'e.g. Travel Abroad', showWhen: { field: 'purpose', value: 'Other' } },
    { name: 'document_fee', label: 'Barangay Doc Stamp', type: 'number', required: false, placeholder: 'e.g. 50.00' },
    { name: 'or_number', label: 'O.R. Number', type: 'text', required: false, placeholder: 'e.g. OR-2026-001' },
  ],

  INDIGENCY: [
    {
      name: 'requestor_prefix', label: 'Prefix / Title', type: 'select', required: false,
      options: [
        { label: 'Mr.', value: 'Mr.' },
        { label: 'Ms.', value: 'Ms.' },
        { label: 'Mrs.', value: 'Mrs.' },
      ],
    },
    { name: 'requestor_name', label: 'Requestor Name', type: 'text', required: true, placeholder: 'e.g. Juan Dela Cruz' },
    {
      name: 'civil_status', label: 'Civil Status', type: 'select', required: true,
      options: [
        { label: 'Single', value: 'Single' },
        { label: 'Married', value: 'Married' },
        { label: 'Widowed', value: 'Widowed' },
        { label: 'Separated', value: 'Separated' },
      ],
    },
    {
      name: 'citizenship', label: 'Citizenship', type: 'select', required: false,
      options: [
        { label: 'Select Citizenship', value: '' },
        { label: 'Filipino', value: 'Filipino' },
        { label: 'American', value: 'American' },
        { label: 'British', value: 'British' },
        { label: 'Canadian', value: 'Canadian' },
        { label: 'Chinese', value: 'Chinese' },
        { label: 'Japanese', value: 'Japanese' },
        { label: 'Korean', value: 'Korean' },
        { label: 'Other', value: 'Other' },
      ],
    },
    { name: 'requestor_address', label: 'Complete Address', type: 'text', required: true, placeholder: 'e.g. Purok 2, La Fortuna, Impasugong, Bukidnon' },
    {
      name: 'purpose', label: 'Purpose', type: 'select', required: true,
      options: [
        { label: 'Medical Assistance', value: 'Medical Assistance' },
        { label: 'Financial Assistance', value: 'Financial Assistance' },
        { label: 'Educational Assistance', value: 'Educational Assistance' },
        { label: 'Burial Assistance', value: 'Burial Assistance' },
        { label: 'Scholarship', value: 'Scholarship' },
        { label: 'Employment', value: 'Employment' },
        { label: 'Legal Requirement', value: 'Legal Requirement' },
        { label: 'Other', value: 'Other' },
      ],
    },
    { name: 'purpose_other', label: 'Specify Purpose', type: 'text', required: false, placeholder: 'e.g. Community Service', showWhen: { field: 'purpose', value: 'Other' } },
    { name: 'beneficiary_name', label: 'Beneficiary Name', type: 'text', required: false, placeholder: 'e.g. Maria Dela Cruz' },
    {
      name: 'beneficiary_relationship', label: 'Relationship to Beneficiary', type: 'select', required: false,
      options: [
        { label: 'Son', value: 'Son' },
        { label: 'Daughter', value: 'Daughter' },
        { label: 'Grandson', value: 'Grandson' },
        { label: 'Granddaughter', value: 'Granddaughter' },
        { label: 'Parent', value: 'Parent' },
        { label: 'Spouse', value: 'Spouse' },
        { label: 'Sibling', value: 'Sibling' },
        { label: 'Other', value: 'Other' },
      ],
    },
    {
      name: 'pronoun', label: 'Pronoun', type: 'select', required: false,
      options: [
        { label: 'His', value: 'His' },
        { label: 'Her', value: 'Her' },
        { label: 'Their', value: 'Their' },
      ],
    },
  ],

  BUSINESS_CLEARANCE: [
    { name: 'requestor_name', label: 'Requestor / Business Owner Name', type: 'text', required: true, placeholder: 'e.g. Juan Dela Cruz' },
    { name: 'ctc_number', label: 'Community Tax Certificate Number', type: 'text', required: false, placeholder: 'e.g. 12345678' },
    { name: 'ctc_issue_date', label: 'CTC Issue Date', type: 'date', required: false },
    { name: 'ctc_issue_place', label: 'CTC Issue Place', type: 'text', required: false, placeholder: 'e.g. Impasugong, Bukidnon' },
    { name: 'business_name', label: 'Business Name', type: 'text', required: true, placeholder: 'e.g. Dela Cruz Sari-Sari Store' },
    {
      name: 'business_type', label: 'Business Type', type: 'select', required: false,
      options: [
        { label: 'Sari-Sari Store', value: 'Sari-Sari Store' },
        { label: 'General Merchandise', value: 'General Merchandise' },
        { label: 'Food Stall / Eatery', value: 'Food Stall / Eatery' },
        { label: 'Service Business', value: 'Service Business' },
        { label: 'Livestock / Poultry', value: 'Livestock / Poultry' },
        { label: 'Other', value: 'Other' },
      ],
    },
    { name: 'business_type_other', label: 'Specify Business Type', type: 'text', required: false, placeholder: 'e.g. Hardware Store', showWhen: { field: 'business_type', value: 'Other' } },
    { name: 'business_activities', label: 'Business Activities', type: 'list', required: false, placeholder: 'Add activities one per line' },
    { name: 'business_address', label: 'Business Address', type: 'textarea', required: true, placeholder: 'e.g. Purok 3, La Fortuna, Impasugong, Bukidnon' },
    { name: 'valid_until', label: 'Valid Until', type: 'date', required: true },
    { name: 'signatory_secondary_position', label: 'Secondary Position', type: 'text', required: false, placeholder: 'e.g. Officer of the Day' },
    { name: 'document_fee', label: 'Barangay Doc Stamp', type: 'number', required: false, placeholder: 'e.g. 30.00' },
    { name: 'or_number', label: 'O.R. Number', type: 'text', required: false, placeholder: 'e.g. OR-2026-001' },
  ],
};

export function getDefaultFields(templateCode: string): CertificateField[] {
  return CERTIFICATE_FIELD_CONFIGS[templateCode]
    || CERTIFICATE_FIELD_CONFIGS[templateCode.toUpperCase()]
    || [];
}
