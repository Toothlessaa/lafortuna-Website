import type { Achievement, AchievementCategory, AgriculturalPost, Announcement, BarangayProject, DocumentType, Medicine, MedicineCategory, Official, Ordinance, PaymentMethod, Service, StockLevel, TouristSpot } from './types';

export const PAYMENT_METHODS: Record<PaymentMethod, { id: PaymentMethod; label: string; shortLabel: string; accountNumber?: string; accountName?: string; receiverName?: string; bankName?: string; qrImage?: string; instructions: string; icon: string }> = {
  gcash: {
    id: 'gcash',
    label: 'GCash Send',
    shortLabel: 'GCash',
    accountNumber: '09060230163',
    accountName: 'Barangay La Fortuna',
    instructions: 'Open GCash, tap Send, enter the number above, and send the exact fee amount. Keep your confirmation screenshot ready.',
    icon: 'M5 8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V8Zm2 1 5 3 5-3',
  },
  gcash_qr: {
    id: 'gcash_qr',
    label: 'GCash QR',
    shortLabel: 'GCash QR',
    accountName: 'Barangay La Fortuna',
    qrImage: '/assets/payment/gcash-qr.svg',
    instructions: 'Open the GCash app, tap Scan QR, then scan the QR code below. Enter the exact fee amount and keep your confirmation screenshot ready.',
    icon: 'M3 3h7v7H3V3Zm11 0h7v7h-7V3ZM3 14h7v7H3v-7Zm11 3h4v4h-4v-4Zm4-3h4v4h-4v-4Z',
  },
  palawan: {
    id: 'palawan',
    label: 'Palawan Express',
    shortLabel: 'Palawan',
    receiverName: 'Jean Robert Owen Pascua',
    instructions: 'Visit any Palawan Express branch and send the exact fee amount to the receiver name above. Keep your transaction slip ready.',
    icon: 'M3 21V8l9-5 9 5v13M9 21v-7h6v7M3 8h18',
  },
  landbank: {
    id: 'landbank',
    label: 'Landbank Transfer',
    shortLabel: 'Landbank',
    bankName: 'Landbank of the Philippines (LANDBANK)',
    accountNumber: '1234-5678-90',
    accountName: 'Barangay La Fortuna',
    instructions: 'Transfer or deposit the exact fee amount to the Landbank account below. Use any LANDBANK branch, LANDBANK iAccess, or another online banking app. Keep your transaction receipt ready.',
    icon: 'M3 21V8l9-5 9 5v13M3 8h18M7 12h10M7 16h10',
  },
};

export const PAYMENT_METHOD_ORDER: PaymentMethod[] = ['gcash', 'gcash_qr', 'palawan', 'landbank'];

export const PAID_DOCUMENT_TYPES: DocumentType[] = ['Barangay Clearance', 'Certificate of Residency', 'Business Clearance'];

export const FALLBACK_FEES: Record<string, number> = {
  'Barangay Clearance': 100,
  'Certificate of Residency': 50,
  'Business Clearance': 150,
};

export function isPaidDocument(type: DocumentType): boolean {
  return PAID_DOCUMENT_TYPES.includes(type);
}

export function getFallbackFee(type: DocumentType): number {
  return FALLBACK_FEES[type] ?? 0;
}

export const MEDICINE_CATEGORIES: MedicineCategory[] = ['Pain Relief', 'Vitamins', 'Antibiotics', 'First Aid', 'Cough & Cold', 'Other'];

export function getStockLevel(stock: number, threshold: number): StockLevel {
  if (stock <= 0) return 'out';
  if (stock <= threshold) return 'low';
  if (stock <= threshold * 2) return 'medium';
  return 'high';
}

export const stockLevelConfig: Record<StockLevel, { label: string; color: string; bg: string; ring: string }> = {
  out: { label: 'Out of stock', color: 'text-red-800', bg: 'bg-red-50', ring: 'ring-red-200' },
  low: { label: 'Low stock', color: 'text-amber-800', bg: 'bg-amber-50', ring: 'ring-amber-200' },
  medium: { label: 'In stock', color: 'text-sky-800', bg: 'bg-sky-50', ring: 'ring-sky-200' },
  high: { label: 'In stock', color: 'text-emerald-800', bg: 'bg-emerald-50', ring: 'ring-emerald-200' },
};

export const fallbackMedicines: Medicine[] = [
  { id: 'med-1', name: 'Paracetamol 500mg', category: 'Pain Relief', stock: 5, threshold: 2, unit: 'boxes', notes: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'med-2', name: 'Mefenamic Acid 500mg', category: 'Pain Relief', stock: 3, threshold: 1, unit: 'boxes', notes: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'med-3', name: 'Ibuprofen 400mg', category: 'Pain Relief', stock: 3, threshold: 1, unit: 'boxes', notes: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'med-4', name: 'Multivitamins', category: 'Vitamins', stock: 8, threshold: 3, unit: 'boxes', notes: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'med-5', name: 'Vitamin B Complex', category: 'Vitamins', stock: 6, threshold: 2, unit: 'boxes', notes: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'med-6', name: 'Vitamin C 500mg', category: 'Vitamins', stock: 10, threshold: 3, unit: 'boxes', notes: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'med-7', name: 'Amoxicillin 500mg', category: 'Antibiotics', stock: 2, threshold: 1, unit: 'boxes', notes: 'Prescription required', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'med-8', name: 'Betadine Solution', category: 'First Aid', stock: 10, threshold: 3, unit: 'bottles', notes: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'med-9', name: 'Cotton Balls', category: 'First Aid', stock: 25, threshold: 5, unit: 'packs', notes: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'med-10', name: 'Carbocisteine 500mg', category: 'Cough & Cold', stock: 3, threshold: 1, unit: 'boxes', notes: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'med-11', name: 'Salbutamol Inhaler', category: 'Cough & Cold', stock: 8, threshold: 3, unit: 'units', notes: 'Prescription required', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'med-12', name: 'Loperamide 2mg', category: 'Other', stock: 2, threshold: 1, unit: 'boxes', notes: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
];

export const ACHIEVEMENT_CATEGORIES: AchievementCategory[] = ['Student', 'Athlete', 'Volunteer', 'Outstanding Citizen'];

export const fallbackAchievements: Achievement[] = [
  { id: 'ach-1', full_name: 'Maria Santos', category: 'Student', achievement: 'Valedictorian, La Fortuna National High School Class of 2025', year: '2025', photo_url: 'https://picsum.photos/seed/maria-santos/300/300', sort_order: 1, created_at: new Date().toISOString() },
  { id: 'ach-2', full_name: 'Juan Dela Cruz', category: 'Student', achievement: 'First Place, Regional Science Fair 2025', year: '2025', photo_url: 'https://picsum.photos/seed/juan-dc/300/300', sort_order: 2, created_at: new Date().toISOString() },
  { id: 'ach-3', full_name: 'Roberto Mendoza', category: 'Athlete', achievement: 'Gold Medalist, Palarong Pambansa 2025 - 100m Dash', year: '2025', photo_url: 'https://picsum.photos/seed/roberto-mendoza/300/300', sort_order: 3, created_at: new Date().toISOString() },
  { id: 'ach-4', full_name: 'Angela Reyes', category: 'Athlete', achievement: 'Champion, Barangay Basketball League 2025', year: '2025', photo_url: 'https://picsum.photos/seed/angela-reyes/300/300', sort_order: 4, created_at: new Date().toISOString() },
  { id: 'ach-5', full_name: 'Lola Carmen Garcia', category: 'Volunteer', achievement: '10 Years of Service - Barangay Feeding Program Coordinator', year: '2025', photo_url: 'https://picsum.photos/seed/carmen-garcia/300/300', sort_order: 5, created_at: new Date().toISOString() },
  { id: 'ach-6', full_name: 'Barangay Clean-Up Brigade', category: 'Volunteer', achievement: 'Most Outstanding Volunteer Group, 2025 Peace & Order Awards', year: '2025', photo_url: 'https://picsum.photos/seed/cleanup-brigade/300/300', sort_order: 6, created_at: new Date().toISOString() },
  { id: 'ach-7', full_name: 'Capt. Roberto Lim', category: 'Outstanding Citizen', achievement: 'Lifetime Achievement Award for Public Service', year: '2025', photo_url: 'https://picsum.photos/seed/roberto-lim/300/300', sort_order: 7, created_at: new Date().toISOString() },
  { id: 'ach-8', full_name: 'Dr. Maria Flores', category: 'Outstanding Citizen', achievement: 'Exemplary Service in Community Health and Medicine', year: '2024', photo_url: 'https://picsum.photos/seed/maria-flores/300/300', sort_order: 8, created_at: new Date().toISOString() },
];

export const fallbackOrdinances: Ordinance[] = [
  { id: 'ord-1', title: 'Barangay Peace and Order Ordinance', content: 'Section 1. Curfew Hours. All minors under 18 years old must be off the streets by 10:00 PM. Exceptions apply for emergencies or when accompanied by a parent or guardian.\n\nSection 2. Videoke and Sound Systems. The use of videoke machines, karaoke, and other amplified sound systems is allowed only until 10:00 PM on weekdays and 11:00 PM on weekends and holidays. Violators will be issued a warning on the first offense and fined PHP 500.00 on the second offense.', category: 'Peace and Order', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'ord-2', title: 'Barangay Clearance Requirements', content: 'Requirements for Barangay Clearance:\n\n1. Accomplished application form\n2. Valid government-issued ID\n3. Proof of residency (e.g., utility bill, cedula, or certification from the purok leader)\n4. Cedula (Community Tax Certificate) if available\n5. Payment of PHP 100.00 processing fee\n\nProcessing time: 1-2 working days. The clearance is valid for one year.', category: 'Document Requirements', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'ord-3', title: 'Certificate of Residency Requirements', content: 'Requirements for Certificate of Residency:\n\n1. Valid government-issued ID\n2. Current address details (house number, street, purok)\n3. Certification from the purok or sitio leader confirming residency\n4. Fee: PHP 50.00\n\nThe certificate confirms that the requester is a bona fide resident of Barangay La Fortuna. Processing time is 1 working day.', category: 'Document Requirements', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'ord-4', title: 'Business Clearance Requirements', content: 'Requirements for Business Clearance:\n\n1. Valid government-issued ID of the business owner\n2. Business name and details\n3. Barangay clearance (mayor\'s permit from the barangay)\n4. Proof of business location (lease contract or land title)\n5. Fee: PHP 150.00\n\nAll businesses must secure a Business Clearance before starting operations.', category: 'Document Requirements', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'ord-5', title: 'Noise Control Ordinance', content: 'Section 1. Maximum Noise Levels. Noise from any source within the barangay shall not exceed 60 decibels during daytime (6:00 AM to 10:00 PM) and 50 decibels during nighttime (10:00 PM to 6:00 AM).\n\nSection 2. Construction Hours. Construction activities are allowed only from 7:00 AM to 6:00 PM on weekdays and 8:00 AM to 5:00 PM on Saturdays. No construction is allowed on Sundays and public holidays.', category: 'Peace and Order', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'ord-6', title: 'Waste Management Ordinance', content: 'Section 1. Segregation. All households and establishments are required to segregate their waste into biodegradable, non-biodegradable, and recyclable materials.\n\nSection 2. Collection Schedule. Biodegradable waste is collected every Monday, Wednesday, and Friday at 7:00 AM. Non-biodegradable and recyclable waste is collected every Tuesday and Thursday at 7:00 AM.\n\nSection 3. Penalties. First offense: warning. Second offense: PHP 300.00 fine. Third offense: mandatory seminar attendance.\n\nSection 4. Burning of Waste. The burning of any type of waste within the barangay is strictly prohibited.', category: 'Environment', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'ord-7', title: 'Barangay Health Protocols', content: 'Section 1. Health Center Hours. The Barangay Health Center is open from 8:00 AM to 5:00 PM, Monday to Saturday. Emergency cases are accepted anytime.\n\nSection 2. Free Services. Free services for all registered residents: blood pressure monitoring, consultation with the barangay health worker, immunization for children, and distribution of basic medicines (subject to availability).\n\nSection 3. Prescription Medicines. Certain medicines require a valid prescription from a licensed physician.', category: 'Health', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
];

export const services: Service[] = [
  {
    name: 'Barangay Clearance',
    icon: 'M9 12h6m-6 4h6M7 4h10a2 2 0 0 1 2 2v16l-4-2-4 2-4-2-4 2V6a2 2 0 0 1 2-2Z',
    description: 'Official clearance for employment, school, and general transactions.',
    requirements: ['Valid ID', 'Proof of residency', 'Cedula if available'],
    fee: FALLBACK_FEES['Barangay Clearance'],
  },
  {
    name: 'Certificate of Residency',
    icon: 'M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1V10.5Z',
    description: 'Certification that the requester is a resident of Barangay La Fortuna.',
    requirements: ['Valid ID', 'Current address details', 'Purok or sitio'],
    fee: FALLBACK_FEES['Certificate of Residency'],
  },
  {
    name: 'Certificate of Indigency',
    icon: 'M12 21s-7-4.35-7-10a4 4 0 0 1 7-2.65A4 4 0 0 1 19 10c0 5.65-7 11-7 11Z',
    description: 'Document for residents who need support for medical, school, or public assistance.',
    requirements: ['Valid ID', 'Purpose of request', 'Interview if required'],
  },
  {
    name: 'Business Clearance',
    icon: 'M4 7h16v14H4V7Zm4 0V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2',
    description: 'Clearance for local businesses operating within the barangay.',
    requirements: ['Valid ID', 'Business details', 'Location of business'],
    fee: FALLBACK_FEES['Business Clearance'],
  },
  {
    name: 'Blotter Report',
    icon: 'M6 3h8l4 4v18H6V3Zm8 0v4h4',
    description: 'Assistance for filing incidents and official barangay blotter records.',
    requirements: ['Valid ID', 'Incident details', 'Contact information'],
  },
  {
    name: 'Community Assistance',
    icon: 'M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2m14-10a4 4 0 1 0 0-8m4 18v-2a4 4 0 0 0-3-3.87M7 11a4 4 0 1 1 0-8',
    description: 'Guidance for public assistance, local referrals, and barangay support programs.',
    requirements: ['Resident details', 'Description of concern', 'Supporting documents if any'],
  },
  {
    name: 'Medicine Availability',
    icon: 'M9 12h6m-6 4h6M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5Z',
    description: 'Check which medicines are currently in stock at the Barangay Health Center.',
    requirements: ['Search medicines', 'Check stock level', 'Visit health center for prescription items'],
    href: '/medicines',
  },
];

export const fallbackAnnouncements: Announcement[] = [
  {
    id: 'local-1',
    title: 'Barangay Document Requests Now Available Online',
    content: 'Residents may submit document requests through the e-Barangay La Fortuna portal.',
    image_url: null,
    created_at: new Date().toISOString(),
    updated_at: null,
  },
  {
    id: 'local-2',
    title: 'Keep Emergency Contact Numbers Accessible',
    content: 'Please save the barangay emergency hotline and report urgent concerns immediately.',
    image_url: null,
    created_at: new Date().toISOString(),
    updated_at: null,
  },
];

export const fallbackOfficials: Official[] = [
  { id: 'official-1', full_name: 'Hon. Barangay Captain', position: 'Punong Barangay', photo_url: '/assets/officials/captain.jpg', contact_number: null, sort_order: 1, created_at: new Date().toISOString() },
  { id: 'official-2', full_name: 'Barangay Kagawad', position: 'Barangay Kagawad', photo_url: null, contact_number: null, sort_order: 2, created_at: new Date().toISOString() },
  { id: 'official-3', full_name: 'Barangay Kagawad', position: 'Barangay Kagawad', photo_url: null, contact_number: null, sort_order: 3, created_at: new Date().toISOString() },
  { id: 'official-4', full_name: 'Barangay Secretary', position: 'Barangay Secretary', photo_url: null, contact_number: null, sort_order: 10, created_at: new Date().toISOString() },
  { id: 'official-5', full_name: 'Barangay Treasurer', position: 'Barangay Treasurer', photo_url: null, contact_number: null, sort_order: 11, created_at: new Date().toISOString() },
];

export const emergencyContacts = [
  { name: 'CDW', contact: '0916 182 5951', description: 'Child Development Worker hotline.' },
  { name: 'BRGY', contact: '0910 424 3535', description: 'Barangay La Fortuna hotline for urgent concerns.' },
  { name: 'MSWDO', contact: '0935 979 2388', description: 'Municipal Social Welfare and Development Office.' },
  { name: 'RHU', contact: '0955 051 4732', description: 'Rural Health Unit for health-related assistance.' },
  { name: 'PNP', contact: '0917 303 1297', description: 'Philippine National Police assistance.' },
  { name: 'BFP', contact: '0905 160 6069', description: 'Bureau of Fire Protection response hotline.' },
  { name: 'MDRRMO', contact: '0927 339 1430', description: 'Municipal Disaster Risk Reduction and Management Office.' },
  { name: 'BDRRM', contact: '0947 641 4954', description: 'Barangay Disaster Risk Reduction and Management hotline.' },
];

export const touristSpots: TouristSpot[] = [
  {
    id: 'tourism-1',
    name: 'Mt. Kitanglad',
    category: 'Mountain View',
    description: 'A highland destination with mountain scenery, cool air, and wide natural views.',
    full_description: 'Mt. Kitanglad is a featured highland tourism spot for visitors who want to experience mountain scenery and the natural character surrounding La Fortuna. It works well as a scenic stop for photos, fresh air, and quiet landscape viewing.',
    location: 'Mt. Kitanglad area',
    coordinates: [8.139839166465311, 124.91659230193882],
    image_url: '/assets/mt%20ktianglad.jpg',
    best_time: 'Early morning or late afternoon',
    visitor_notes: 'Bring water, keep the area clean, and ask residents for guidance before entering private paths.',
    directions: 'Use the mapped coordinates as the main guide and confirm local access routes before visiting.',
    nearby_landmarks: ['Highland route', 'Mountain view area'],
  },
  {
    id: 'tourism-2',
    name: 'Flower Garden',
    category: 'Flower Garden',
    description: 'A colorful local flower stop for photos, casual visits, and relaxing nature views.',
    full_description: 'Flower 2 is a visitor-friendly spot centered around colorful flowers and calm outdoor scenery. It is suited for quick photo stops, family visits, and relaxed sightseeing within the local tourism route.',
    location: 'Flower 2 tourism spot',
    coordinates: [8.202519633528883, 124.9515464611308],
    image_url: '/assets/flower%202.jpg',
    best_time: 'Morning or late afternoon for softer light',
    visitor_notes: 'Avoid stepping on planted areas and keep the flower spot clean for the next visitors.',
    directions: 'Use the mapped coordinates as the main guide and follow local visitor paths when available.',
    nearby_landmarks: ['Flower viewing area', 'Local nature route'],
  },
  {
    id: 'tourism-3',
    name: 'Roty Peaks',
    category: 'Peak View',
    description: 'A scenic peak destination for wide views, outdoor photos, and nature-focused visits.',
    full_description: 'Roty Peaks gives visitors a stronger outdoor viewpoint experience with open scenery and elevated surroundings. It is a good destination for travelers looking for a scenic nature stop connected to La Fortuna tourism.',
    location: 'Roty Peaks area',
    coordinates: [8.180218244739685, 124.93978159880263],
    image_url: '/assets/roty.jpg',
    best_time: 'Early morning for cooler weather and clearer views',
    visitor_notes: 'Wear comfortable footwear, bring water, and follow safe routes when walking near elevated areas.',
    directions: 'Use the mapped coordinates as the main guide and ask locals about the safest access route.',
    nearby_landmarks: ['Peak viewpoint', 'Outdoor trail area'],
  },
];

export const fallbackAgriculturalPosts: AgriculturalPost[] = [
  { id: 'agri-1', title: 'Organic Fertilizer Tips', category: 'Farming Tips', content: 'Organic fertilizers like compost, manure, and green manure improve soil health without harmful chemicals. Apply compost 2 weeks before planting for best results.', image_url: null, author: 'MAO Office', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'agri-2', title: 'Rice Planting Calendar', category: 'Planting Guide', content: 'For wet season planting, prepare seedlings in June and transplant by July. Dry season planting starts in December. Always check local weather advisories before planting.', image_url: null, author: 'DA La Fortuna', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'agri-3', title: 'Backyard Chicken Raising', category: 'Livestock', content: 'Start with 10-20 native chickens. Provide a secure coop, clean water, and commercial feeds supplemented with kitchen scraps. Vaccinate against Newcastle disease at 2 weeks old.', image_url: null, author: 'Livestock Officer', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'agri-4', title: 'Fish Pond Management', category: 'Fisheries', content: 'Regularly check water quality — pH should be 6.5-8.5. Stock tilapia fingerlings at 2-3 per square meter. Feed twice daily with commercial fish feed.', image_url: null, author: 'BFAR', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
  { id: 'agri-5', title: 'Government Subsidies for Farmers', category: 'Programs', content: 'The DA offers free seedlings, fertilizers, and training. Visit the MAO office at the municipal hall to register. Requirements: valid ID, proof of land ownership or tenancy.', image_url: null, author: 'MAO Office', created_at: new Date().toISOString(), updated_at: new Date().toISOString() },
];

export const barangayProjects: BarangayProject[] = [
  {
    id: 'project-1',
    title: 'Barangay Road Improvement',
    category: 'Infrastructure',
    description: 'Improved access roads to support safer travel for residents, students, and local transport.',
    year: '2025',
    status: 'Completed',
    image_url: null,
  },
  {
    id: 'project-2',
    title: 'Street Lighting Installation',
    category: 'Safety',
    description: 'Installed additional street lights in key areas to improve nighttime visibility and public safety.',
    year: '2025',
    status: 'Completed',
    image_url: null,
  },
  {
    id: 'project-3',
    title: 'Drainage Canal Clearing',
    category: 'Environment',
    description: 'Cleared drainage canals to reduce flooding risk and keep waterways clean during heavy rain.',
    year: '2024',
    status: 'Completed',
    image_url: null,
  },
  {
    id: 'project-4',
    title: 'Barangay Hall Service Area Upgrade',
    category: 'Public Service',
    description: 'Improved the service area for residents requesting barangay documents and assistance.',
    year: '2024',
    status: 'Completed',
    image_url: null,
  },
];

export const siteSettings = {
  site_name: 'Barangay La Fortuna',
  site_tagline: 'Innovation, service, and sustainable tourism for residents and visitors.',
  announcement_label: 'Latest Update',
  announcement_text: 'Online document requests and appointment booking are now part of the new La Fortuna digital service experience.',
  announcement_href: '/services',
  office_name: 'Main Office, Barangay La Fortuna',
  office_address: 'Barangay La Fortuna civic center',
  office_hours: 'Monday to Saturday, 8:00 AM to 5:00 PM',
  office_email: 'hello@lafortuna.gov.mock',
  direct_contact_number: '+63 912 345 6789',
  map_description: 'Positioned near the civic plaza with quick access to the transport corridor, market area, and visitor information points.',
};

export const pageHeroes = {
  about: {
    eyebrow: 'About La Fortuna',
    title: 'A barangay identity shaped by service, local pride, and forward-looking leadership.',
    description: 'Barangay La Fortuna is a community with a clear civic mission, a growing tourism presence, and a commitment to digital transformation that benefits both residents and visitors.',
    items: ['Responsive governance', 'Digital service access', 'Sustainable tourism development'],
  },
  services: {
    eyebrow: 'E-Services',
    title: 'A cleaner, faster resident service experience built around clear steps and better follow-up.',
    description: 'La Fortuna\'s digital service area organizes online requests, tracking, appointment guidance, and public service updates in one place.',
    items: ['Online request system', 'Complaint and feedback submission', 'Appointment booking and updates'],
  },
  tourism: {
    eyebrow: 'Tourism',
    title: 'Explore La Fortuna through mapped destinations, local guides, and community travel moments.',
    description: 'A tourism page for nature stops, civic landmarks, visitor guidance, and local stories rooted in Barangay La Fortuna.',
    items: ['Mapped destinations', 'Visitor guides', 'Community gallery'],
  },
  projects: {
    eyebrow: 'Projects & Innovations',
    title: 'A transparent project page that shows progress, purpose, and measurable community impact.',
    description: 'La Fortuna invests in infrastructure, digital systems, and public programs with a clear, modern presentation for residents.',
    items: ['Smart barangay systems', 'Infrastructure improvement', 'Community development programs'],
  },
  contact: {
    eyebrow: 'Contact & Emergency',
    title: 'A contact page designed for clarity, reassurance, and quick access in urgent situations.',
    description: 'Residents and visitors can quickly see where to go, who to contact, and how to reach the barangay hall for regular inquiries and urgent needs.',
    items: ['Office details', 'Emergency hotlines', 'Map and directions'],
  },
};

export const homeQuickLinks = [
  { title: 'Barangay Clearance', description: 'Submit a request and track status online.', href: '/request-document' },
  { title: 'Tourism Highlights', description: 'See featured destinations, events, and local travel moments.', href: '/tourism' },
  { title: 'Public Advisories', description: 'Check the latest notices and reminders.', href: '/announcements' },
  { title: 'Events Calendar', description: 'Browse community events and visitor activities.', href: '/announcements' },
  { title: 'News Feed', description: 'View the latest barangay updates and public information.', href: '/announcements' },
  { title: 'Emergency Contacts', description: 'Keep hotline numbers close and easy to reach.', href: '/emergency' },
];

export const homeTrustCards = [
  { title: 'Responsive governance', description: 'A cleaner way to communicate official notices, updates, and service information to the community.' },
  { title: 'Digital access', description: 'Residents can view services, requirements, and updates without relying on static office visits.' },
  { title: 'Tourism readiness', description: 'Destinations, events, and local highlights are presented clearly for visitors and residents.' },
];

export const communityValues = ['Service-first', 'Transparent', 'Accessible', 'Tourism-ready', 'Community-led'];

export const aboutTimelineItems = [
  { year_label: 'Today', title: 'Digital-first services', description: 'La Fortuna continues to improve access to announcements, document requests, and public information.' },
  { year_label: 'Next', title: 'Tourism and local identity', description: 'The barangay highlights local destinations, civic landmarks, and responsible visitor guidance.' },
  { year_label: 'Future', title: 'Connected community', description: 'Public service, safety information, and community updates become easier to discover and follow.' },
];

export const aboutGoalItems = [
  'Make barangay services easier to understand and access.',
  'Improve communication between residents and public servants.',
  'Support safe, responsible, and community-centered tourism.',
  'Use digital tools to make public information more transparent.',
];

export const serviceProcessSteps = [
  'Choose the service or document you need.',
  'Prepare requirements and upload a valid ID when needed.',
  'Pay the fee through GCash or Palawan Express when required, and upload the proof of payment.',
  'Submit the form and save your Tracking ID.',
  'Track updates online or visit the barangay hall when ready.',
];

export const appointmentSlots = ['Morning assistance', 'Afternoon assistance', 'Follow-up schedule', 'Document pickup window'];

export const serviceFeatureCards = [
  { title: 'Clear requirements', description: 'Service cards explain what residents should prepare before submitting a request.' },
  { title: 'Status tracking', description: 'Tracking IDs help residents check progress without repeated follow-ups.' },
  { title: 'Office guidance', description: 'Appointment windows and reminders reduce confusion before visiting the barangay hall.' },
];

export const tourismGuides = [
  { title: 'Best time to visit', detail: 'Early mornings and late afternoons offer cooler walks, better light, and a more relaxed community atmosphere.' },
  { title: 'What to explore', detail: 'Mix scenic nature stops with local markets, cultural landmarks, and barangay events for a fuller experience.' },
  { title: 'Visitor etiquette', detail: 'Support local vendors, respect community spaces, and follow posted environmental and safety reminders.' },
];

export const tourismGalleryItems = [
  { title: 'Sunrise river walk', caption: 'A calm early-morning view of the river corridor.', category: 'Nature' },
  { title: 'Festival night lights', caption: 'Community celebrations after sunset.', category: 'Culture' },
  { title: 'Community market lane', caption: 'Local products and vendor activity in one lane.', category: 'Market' },
  { title: 'Eco trail overlook', caption: 'A scenic stop with elevated views.', category: 'Nature' },
  { title: 'Barangay civic center', caption: 'The shared civic and service core of La Fortuna.', category: 'Civic' },
  { title: 'Cultural performance stage', caption: 'A venue for local music and cultural programs.', category: 'Culture' },
];

export const innovationPrograms = [
  { title: 'Smart barangay systems', detail: 'Digital workflows for requests, updates, and resident communication.' },
  { title: 'Infrastructure improvement', detail: 'Road, lighting, drainage, and public service area enhancements.' },
  { title: 'Community development programs', detail: 'Programs that support residents, safety, youth, and local participation.' },
];

export const contactFaqs = [
  { question: 'Where is the barangay office located?', answer: siteSettings.office_address },
  { question: 'When is the office open?', answer: siteSettings.office_hours },
  { question: 'How do I follow up a document request?', answer: 'Use the Track Request page with your Tracking ID and contact number.' },
  { question: 'Who should I contact in an emergency?', answer: 'Open the Emergency page and call the correct hotline for your concern.' },
];
