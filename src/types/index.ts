export type RequestStatus = 'Pending' | 'Processing' | 'Ready for Pickup' | 'Released' | 'Rejected';

export type PaymentStatus = 'not_applicable' | 'pending_verification' | 'paid' | 'rejected';

export type PaymentMethod = 'gcash' | 'gcash_qr' | 'palawan' | 'landbank';

export type DocumentType = string;

export type DocumentTypeRecord = {
  id: string;
  name: string;
  is_paid: boolean;
  default_fee: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type DocumentRequest = {
  id: string;
  full_name: string;
  address: string;
  purok: string | null;
  contact_number: string;
  email: string | null;
  document_type: DocumentType;
  purpose: string;
  message: string | null;
  valid_id_url: string | null;
  status: RequestStatus;
  created_at: string;
  payment_status: PaymentStatus;
  payment_method: PaymentMethod | null;
  proof_of_payment_url: string | null;
  fee_amount: number | null;
  payment_notes: string | null;
  payment_verified_at: string | null;
  or_image_url: string | null;
};

export type DocumentFee = {
  document_type: DocumentType;
  fee_amount: number;
  is_active: boolean;
  updated_at: string;
};

export type Announcement = {
  id: string;
  title: string;
  content: string;
  image_url: string | null;
  created_at: string;
  updated_at: string | null;
};

export type Official = {
  id: string;
  full_name: string;
  position: string;
  photo_url: string | null;
  contact_number: string | null;
  sort_order: number | null;
  created_at: string;
};

export type ContactMessage = {
  id: string;
  name: string;
  email: string | null;
  contact_number: string | null;
  message: string;
  created_at: string;
};

export type Service = {
  name: DocumentType | 'Community Assistance' | 'Medicine Availability';
  description: string;
  requirements: string[];
  icon: string;
  fee?: number;
  href?: string;
};

export type TouristSpot = {
  id: string;
  name: string;
  category: string;
  description: string;
  full_description?: string;
  location: string;
  coordinates: [number, number];
  image_url: string | null;
  best_time?: string;
  visitor_notes?: string;
  directions?: string;
  nearby_landmarks?: string[];
};

export type MedicineCategory = 'Pain Relief' | 'Vitamins' | 'Antibiotics' | 'First Aid' | 'Cough & Cold' | 'Other';

export type StockLevel = 'out' | 'low' | 'medium' | 'high';

export type Medicine = {
  id: string;
  name: string;
  category: MedicineCategory;
  stock: number;
  threshold: number;
  unit: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type AchievementCategory = 'Student' | 'Athlete' | 'Volunteer' | 'Outstanding Citizen';

export type Achievement = {
  id: string;
  full_name: string;
  category: AchievementCategory;
  achievement: string;
  year: string | null;
  photo_url: string | null;
  sort_order: number | null;
  created_at: string;
};

export type Ordinance = {
  id: string;
  title: string;
  content: string;
  category: string | null;
  created_at: string;
  updated_at: string;
};

export type Farmer = {
  id: string;
  first_name: string;
  last_name: string;
  middle_name: string | null;
  contact_number: string | null;
  sitio: string;
  purok: string | null;
  valid_id_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type Farm = {
  id: string;
  farmer_id: string;
  name: string | null;
  location: string;
  area_hectares: number;
  farm_type: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type PlantingSeason = {
  id: string;
  farm_id: string;
  crop: string;
  planting_date: string;
  expected_harvest_date: string | null;
  actual_harvest_date: string | null;
  area_planted_hectares: number | null;
  status: 'Planted' | 'Growing' | 'Harvested' | 'Failed';
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type PestReport = {
  id: string;
  farm_id: string;
  reporter_name: string;
  contact_number: string | null;
  crop_affected: string;
  pest_name: string;
  severity: 'Mild' | 'Moderate' | 'Severe' | 'Critical';
  area_affected_hectares: number | null;
  description: string;
  photo_url: string | null;
  status: 'Reported' | 'Assessed' | 'Treated' | 'Resolved';
  resolution_notes: string | null;
  created_at: string;
  updated_at: string;
};

export type PlantingCalendarEntry = {
  id: string;
  crop: string;
  month_start: number;
  month_end: number;
  activity: string;
  notes: string | null;
  sort_order: number;
  created_at: string;
};

export type CropInfo = {
  id: string;
  crop: string;
  category: string;
  best_planting_season: string;
  recommended_fertilizers: string;
  common_diseases: string;
  pest_management: string;
  expected_harvest: string;
  image_url: string | null;
  created_at: string;
  updated_at: string;
};

export type DiseaseEntry = {
  id: string;
  name: string;
  affected_crops: string;
  symptoms: string;
  prevention: string;
  treatment: string;
  severity: 'Mild' | 'Moderate' | 'Severe' | 'Critical';
  image_url: string | null;
  created_at: string;
  updated_at: string;
};

export type DistributionProgram = {
  id: string;
  title: string;
  program_type: string;
  description: string;
  start_date: string;
  end_date: string | null;
  status: 'Upcoming' | 'Ongoing' | 'Completed' | 'Cancelled';
  created_at: string;
  updated_at: string;
};

export type DistributionBeneficiary = {
  id: string;
  program_id: string;
  farmer_id: string;
  quantity_received: string | null;
  date_received: string | null;
  notes: string | null;
  created_at: string;
};

export type SuccessStory = {
  id: string;
  farmer_id: string | null;
  farmer_name: string;
  story: string;
  achievements: string;
  photo_url: string | null;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
};

export type AgDocument = {
  id: string;
  title: string;
  description: string;
  category: string;
  file_url: string;
  file_size: number | null;
  download_count: number;
  created_at: string;
  updated_at: string;
};

export type AgriculturalAlert = {
  id: string;
  title: string;
  message: string;
  alert_type: 'Pest_Outbreak' | 'Weather' | 'Program' | 'General';
  severity: 'Info' | 'Warning' | 'Critical';
  is_read: boolean;
  expires_at: string | null;
  created_at: string;
};

export type AgriculturalProduct = {
  id: string;
  name: string;
  brand: string;
  category: string;
  product_type: string;
  description: string;
  target_pests: string;
  target_crops: string;
  application_method: string;
  dosage: string;
  safety_precautions: string;
  image_url: string | null;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
};

export type Purok = {
  id: number;
  name: string;
};

export type PurokMember = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  middle_name: string | null;
  full_name: string;
  purok_id: number | null;
  puroks?: Purok | null;
  contact_number: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type PurokActivity = {
  id: string;
  title: string;
  activity_type: 'meeting' | 'pahina';
  purok_id: number | null;
  puroks?: Purok | null;
  activity_date: string;
  time_start: string;
  time_end: string;
  penalty_amount: number;
  created_at: string;
};

export type PurokAttendance = {
  id: string;
  member_id: string;
  activity_id: string;
  attended: boolean;
  penalty_paid: boolean;
  proof_of_payment_url: string | null;
  payment_verified_at: string | null;
  paid_at: string | null;
  created_at: string;
};

export type PurokClearance = {
  id: string;
  member_id: string;
  clearance_number: string;
  issued_date: string;
  valid_until: string;
  status: 'active' | 'expired' | 'revoked';
  issued_by: string | null;
  created_at: string;
};

export type AgriculturalPost = {
  id: string;
  title: string;
  category: string;
  content: string;
  image_url: string | null;
  author: string | null;
  created_at: string;
  updated_at: string;
};

export type BarangayProject = {
  id: string;
  title: string;
  category: string;
  description: string;
  year: string;
  status: 'Completed' | 'Ongoing' | 'Upcoming';
  image_url: string | null;
};
