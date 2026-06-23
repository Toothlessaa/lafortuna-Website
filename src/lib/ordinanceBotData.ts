export type BotEntry = {
  keywords: string[];
  answer: string;
};

export const ordinanceQA: BotEntry[] = [
  {
    keywords: ['videoke', 'karaoke', 'sound', 'noise', 'music', 'amplified'],
    answer: 'Videoke and amplified sound systems are allowed only until 10:00 PM on weekdays and 11:00 PM on weekends and holidays. First offense is a warning, second offense carries a PHP 500.00 fine.',
  },
  {
    keywords: ['curfew', 'minor', 'children', 'youth', 'street', 'night'],
    answer: 'Minors under 18 years old must be off the streets by 10:00 PM. Exceptions apply for emergencies or when accompanied by a parent or guardian.',
  },
  {
    keywords: ['barangay clearance', 'requirements', 'how to get', 'apply', 'barangay clearance requirements'],
    answer: 'Requirements: 1. Accomplished application form. 2. Valid government-issued ID. 3. Proof of residency (utility bill, cedula, or purok leader certification). 4. Cedula if available. 5. PHP 100.00 processing fee. Processing time: 1-2 working days. Valid for one year.',
  },
  {
    keywords: ['certificate of residency', 'certificate of residency requirements'],
    answer: 'Requirements: 1. Valid government-issued ID. 2. Current address details (house number, street, purok). 3. Certification from purok or sitio leader confirming residency. 4. Fee: PHP 50.00. Processing time: 1 working day.',
  },
  {
    keywords: ['business clearance', 'business permit', 'business'],
    answer: 'Requirements: 1. Valid government-issued ID of the business owner. 2. Business name and details. 3. Barangay clearance. 4. Proof of business location (lease contract or land title). 5. Fee: PHP 150.00. All businesses must secure a Business Clearance before starting operations.',
  },
  {
    keywords: ['noise', 'construction', 'building', 'renovation'],
    answer: 'Construction activities are allowed only from 7:00 AM to 6:00 PM on weekdays and 8:00 AM to 5:00 PM on Saturdays. No construction is allowed on Sundays and public holidays.',
  },
  {
    keywords: ['waste', 'garbage', 'trash', 'segregation', 'recycle', 'collection'],
    answer: 'Waste must be segregated into biodegradable, non-biodegradable, and recyclable. Biodegradable waste is collected Monday, Wednesday, Friday at 7:00 AM. Non-biodegradable and recyclable are collected Tuesday and Thursday at 7:00 AM. First offense: warning. Second offense: PHP 300.00 fine. Third offense: mandatory seminar. Burning of waste is strictly prohibited.',
  },
  {
    keywords: ['burn', 'burning', 'fire', 'open burning'],
    answer: 'The burning of any type of waste within the barangay is strictly prohibited. Violators will face penalties under the Waste Management Ordinance.',
  },
  {
    keywords: ['health center', 'medical', 'clinic', 'doctor', 'checkup', 'medicine'],
    answer: 'The Barangay Health Center is open 8:00 AM to 5:00 PM, Monday to Saturday. Free services: blood pressure monitoring, consultation, immunization for children, and basic medicine distribution (subject to availability). Certain medicines require a valid prescription.',
  },
  {
    keywords: ['certificate of indigency', 'indigency', 'financial assistance', 'medical assistance'],
    answer: 'Requirements: 1. Valid ID. 2. Purpose of request. 3. Interview if required. This document certifies that the requester is a bona fide resident needing support for medical, school, or public assistance.',
  },
  {
    keywords: ['blotter', 'incident report', 'complaint', 'police report'],
    answer: 'Requirements: 1. Valid ID. 2. Incident details. 3. Contact information. The blotter report serves as an official record of incidents filed at the barangay.',
  },
  {
    keywords: ['hello', 'hi', 'hey', 'good morning', 'good afternoon', 'help'],
    answer: 'Hello! I am the Barangay La Fortuna Ordinance Assistant. Ask me about barangay clearance requirements, curfew hours, waste segregation, noise regulations, and other barangay rules and ordinances.',
  },
];

export function findOrdinanceAnswer(query: string): string {
  const q = query.toLowerCase().trim();
  for (const entry of ordinanceQA) {
    for (const kw of entry.keywords) {
      if (q.includes(kw)) return entry.answer;
    }
  }
  return "I'm not sure about that. Try asking about barangay clearance requirements, curfew hours, waste segregation, or noise regulations. You can also visit the barangay hall for more information.";
}
