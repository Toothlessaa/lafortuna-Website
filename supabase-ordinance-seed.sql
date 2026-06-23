-- ============================================================================
-- Ordinance seed data
-- ============================================================================
-- Sample barangay ordinances for the AI Assistant.
-- Safe to re-run (uses on conflict do nothing).
-- ============================================================================

insert into public.ordinances (title, content, category) values
('Barangay Peace and Order Ordinance',
 E'Section 1. Curfew Hours. All minors under 18 years old must be off the streets by 10:00 PM. Exceptions apply for emergencies or when accompanied by a parent or guardian.\n\nSection 2. Videoke and Sound Systems. The use of videoke machines, karaoke, and other amplified sound systems is allowed only until 10:00 PM on weekdays and 11:00 PM on weekends and holidays. Violators will be issued a warning on the first offense and fined PHP 500.00 on the second offense.\n\nSection 3. Loitering. Loitering in front of establishments, street corners, and public places after 10:00 PM is prohibited. Residents found loitering may be asked to return home by barangay tanods.',
 'Peace and Order'),

('Barangay Clearance Requirements Ordinance',
 E'Requirements for Barangay Clearance:\n\n1. Accomplished application form (available at the barangay hall)\n2. Valid government-issued ID (e.g., UMID, Passport, Driver\'s License, Postal ID)\n3. Proof of residency (e.g., utility bill, cedula, or certification from the purok leader)\n4. Cedula (Community Tax Certificate) if available\n5. Payment of PHP 100.00 processing fee\n\nProcessing time: 1-2 working days. The clearance is valid for one year from the date of issue.',
 'Document Requirements'),

('Certificate of Residency Requirements Ordinance',
 E'Requirements for Certificate of Residency:\n\n1. Valid government-issued ID\n2. Current address details (house number, street, purok)\n3. Certification from the purok or sitio leader confirming residency\n4. Fee: PHP 50.00\n\nThe certificate confirms that the requester is a bona fide resident of Barangay La Fortuna. Processing time is 1 working day.',
 'Document Requirements'),

('Business Clearance Requirements Ordinance',
 E'Requirements for Business Clearance:\n\n1. Valid government-issued ID of the business owner\n2. Business name and details (nature of business, location)\n3. Barangay clearance (mayor\'s permit from the barangay)\n4. Proof of business location (lease contract or land title)\n5. Fee: PHP 150.00\n\nAll businesses operating within the barangay must secure a Business Clearance before starting operations. The clearance is subject to annual renewal.',
 'Document Requirements'),

('Noise Control Ordinance',
 E'Section 1. Maximum Noise Levels. Noise from any source within the barangay shall not exceed 60 decibels during daytime (6:00 AM to 10:00 PM) and 50 decibels during nighttime (10:00 PM to 6:00 AM).\n\nSection 2. Construction Hours. Construction activities are allowed only from 7:00 AM to 6:00 PM on weekdays and 8:00 AM to 5:00 PM on Saturdays. No construction is allowed on Sundays and public holidays unless an emergency repair permit is secured.\n\nSection 3. Special Events. Special events such as fiestas, barangay celebrations, and community programs may be exempted from noise regulations with prior approval from the Barangay Captain. A permit must be secured at least three days before the event.',
 'Peace and Order'),

('Waste Management Ordinance',
 E'Section 1. Segregation. All households and establishments are required to segregate their waste into biodegradable, non-biodegradable, and recyclable materials. Mixed waste will not be collected.\n\nSection 2. Collection Schedule. Biodegradable waste is collected every Monday, Wednesday, and Friday at 7:00 AM. Non-biodegradable and recyclable waste is collected every Tuesday and Thursday at 7:00 AM.\n\nSection 3. Penalties. First offense: warning. Second offense: PHP 300.00 fine. Third offense: PHP 500.00 fine and mandatory attendance in a barangay environmental seminar.\n\nSection 4. Burning of Waste. The burning of any type of waste within the barangay is strictly prohibited. Violators will be fined PHP 1,000.00 and reported to the local environmental office.',
 'Environment'),

('Barangay Health Protocols Ordinance',
 E'Section 1. Health Center Hours. The Barangay Health Center is open from 8:00 AM to 5:00 PM, Monday to Saturday. Emergency cases are accepted anytime.\n\nSection 2. Free Services. The following services are free for all registered residents: blood pressure monitoring, consultation with the barangay health worker, immunization for children, and distribution of basic medicines (subject to availability).\n\nSection 3. Prescription Medicines. Certain medicines, including antibiotics (e.g., Amoxicillin, Co-Amoxiclav) and inhalers (e.g., Salbutamol), require a valid prescription from a licensed physician. The health center reserves the right to refuse dispensing prescription medicines without a valid prescription.',
 'Health')
on conflict (id) do nothing;
