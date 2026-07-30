export type RequestStatus = 'Pending' | 'Processing' | 'Ready for Pickup' | 'Released' | 'Rejected';

export type PaymentStatus = 'not_applicable' | 'pending_verification' | 'paid' | 'rejected';

export type Announcement = {
  id: string;
  title: string;
  content: string;
  image_url: string | null;
  created_at: string;
  updated_at: string | null;
};

export type Achievement = {
  id: string;
  full_name: string;
  category: string;
  achievement: string;
  year: string | null;
  photo_url: string | null;
  sort_order: number;
  created_at: string;
};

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
  document_type: string;
  purpose: string;
  message: string | null;
  valid_id_url: string | null;
  status: RequestStatus;
  created_at: string;
  payment_status: PaymentStatus;
  payment_method: string | null;
  proof_of_payment_url: string | null;
  fee_amount: number | null;
  payment_notes: string | null;
  or_issued: boolean;
  or_image_url: string | null;
};

export type ContactMessage = {
  id: string;
  name: string;
  email: string | null;
  contact_number: string | null;
  message: string;
  created_at: string;
};

export type Household = {
  id: number;
  household_code: string;
  sitio: string;
  purok: string;
  household_no: number;
  barangay: string | null;
  municipality: string | null;
  province: string | null;
  created_at: string;
};

export type Resident = {
  id: number;
  household_id: number;
  last_name: string | null;
  first_name: string | null;
  middle_name: string | null;
  extension_name: string | null;
  place_of_birth: string | null;
  date_of_birth: string | null;
  age: number | null;
  sex: string | null;
  civil_status: string | null;
  citizenship: string | null;
  occupation: string | null;
  category: string | null;
  created_at: string;
  households?: Pick<Household, 'household_code' | 'purok' | 'sitio'> | null;
};

export type AdminUser = {
  id: string;
  role: string;
  purok_id: number | null;
};
