export type BusinessType =
  | 'distributor'
  | 'manufacturer'
  | 'dealer'
  | 'retailer'
  | 'industrial_buyer';

export type ListingCategory =
  | 'fastener'
  | 'tractor_part'
  | 'rotavator_part'
  | 'roofing_sheet'
  | 'tmt_bar'
  | 'other';

export type ListingUom =
  | 'kg'
  | 'tonne'
  | 'piece'
  | 'metre'
  | 'set'
  | 'kit'
  | 'pair'
  | 'box'
  | 'sheet'
  | 'bundle';

export type ListingTier = 'free' | 'paid';

export interface BusinessAddress {
  label?: string;
  line1: string;
  city: string;
  state: string;
  pincode: string;
}

export interface PartnerBusiness {
  id: string;
  legal_name: string;
  stockist_code: string | null;
  verification_status: string;
  customer_type: string;
  gstin?: string | null;
  pan?: string | null;
  phone?: string | null;
  line1?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  addresses?: BusinessAddress[];
  listing_tier?: ListingTier;
  listing_tier_activated_at?: string | null;
  listing_tier_expires_at?: string | null;
  listing_tier_source?: 'free' | 'razorpay' | 'admin_manual';
  is_paid_active?: boolean;
}

export interface IdentityResponse {
  profile: {
    id: string;
    full_name: string | null;
    phone: string | null;
  } | null;
  businesses: PartnerBusiness[];
}

export interface PartnerPlanConfig {
  id: number;
  paid_plan_name: string;
  paid_annual_price_paise: number;
  paid_annual_price_inr: number;
  paid_duration_days: number;
  currency: string;
  free_plan_features: string[];
  paid_plan_features: string[];
  revision: number;
  updated_at: string;
}

export interface PartnerPlanOrder {
  id: string;
  provider: 'razorpay' | 'admin_manual';
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  amount_paise: number;
  currency: string;
  duration_days: number;
  status: 'created' | 'paid' | 'failed' | 'cancelled';
  note: string;
  paid_at: string | null;
  created_at: string;
}

export interface PartnerPlanHistory {
  business_id: string;
  listing_tier: ListingTier;
  is_paid_active: boolean;
  listing_tier_activated_at: string | null;
  listing_tier_expires_at: string | null;
  listing_tier_source: 'free' | 'razorpay' | 'admin_manual';
  days_remaining: number;
  orders: PartnerPlanOrder[];
}

export interface FastenerDetails {
  item_name: string;
  thread: 'FT' | 'HT';
  size: string;
  material: string;
  grade: string;
  stamp: string;
  finish: string;
  standard: string;
  uom: ListingUom;
  quantity: string;
  rate: string;
}

export interface ProductDetails {
  item_name?: string;
  category?: ListingCategory;
  sub_category?: string;
  brand?: string;
  compatible_brands?: string;
  compatible_models?: string;
  oem_type?: string;
  part_number?: string;
  warranty?: string;
  profile?: string;
  thickness?: string;
  width?: string;
  length?: string;
  diameter?: string;
  coating_color?: string;
  fe_grade?: string;
  isi_certified?: string;
  material?: string;
  size?: string;
  grade?: string;
  technical_specs?: string;
  moq?: string;
  lead_time?: string;
  image_url?: string;
  thread?: 'FT' | 'HT';
  stamp?: string;
  finish?: string;
  standard?: string;
  uom?: ListingUom;
  quantity?: string;
  rate?: string;
}

export interface UpsertListingPayload {
  category: ListingCategory;
  item_name: string;
  in_stock: boolean;
  uom: ListingUom;
  quantity: string;
  rate: string;
  notes?: string;
  city?: string;
  state?: string;
  pincode?: string;
  thread?: 'FT' | 'HT';
  size?: string;
  material?: string;
  grade?: string;
  stamp?: string;
  finish?: string;
  standard?: string;
  product_details?: ProductDetails;
  photo_paths?: string[];
}

export interface PartnerListing {
  id: string;
  business_id: string;
  business_name: string;
  stockist_code: string | null;
  category: ListingCategory;
  in_stock: boolean;
  material: string;
  grade: string;
  specification: string;
  condition: string;
  quantity: string;
  uom: ListingUom;
  asking_price: string;
  price_unit: string;
  city: string;
  state: string;
  pincode: string;
  notes: string;
  status: 'draft' | 'submitted' | 'rejected' | 'withdrawn' | 'sold';
  version: number;
  updated_at: string;
  fastener_details: FastenerDetails | null;
  product_details: ProductDetails | null;
  photo_paths?: string[];
  view_count: number;
  contact_click_count: number;
}

export type ForwardedOrderStatus =
  | 'sent'
  | 'viewed'
  | 'accepted'
  | 'quoted'
  | 'dispatched'
  | 'declined';

export interface ForwardedOrderLine {
  itemName?: string;
  standard?: string;
  size?: string;
  grade?: string;
  finish?: string;
  quantityPcs?: number;
  unitWeightKg?: number;
  unitPriceInr?: number;
  totalWeightKg?: number;
  miniBoxesNeeded?: number;
  masterBoxesNeeded?: number;
  lineTotalInr?: number;
}

export interface ForwardedOrderSnapshot {
  reference?: string;
  request_type?: string;
  customer?: {
    name?: string;
    company?: string;
    city?: string;
    state?: string;
  };
  lines?: ForwardedOrderLine[];
  packaging?: {
    miniBox?: { heightCm: number; widthCm: number; lengthCm: number };
    masterBox?: { heightCm: number; widthCm: number; lengthCm: number };
    totalPieces?: number;
    totalWeightKg?: number;
    totalMiniBoxes?: number;
    totalMasterBoxes?: number;
    grandTotalInr?: number;
  };
  requirement_summary?: string;
  raw_details?: Record<string, unknown>;
}

export interface ForwardedOrder {
  id: string;
  raw_request_id: string;
  business_id: string;
  business_name: string;
  stockist_code: string | null;
  reference_code: string;
  order_snapshot: ForwardedOrderSnapshot;
  admin_note: string;
  status: ForwardedOrderStatus;
  partner_response_note: string;
  created_at: string;
  updated_at: string;
}

export function isBusinessPaidActive(business: PartnerBusiness | null | undefined): boolean {
  if (!business) return false;
  if (typeof business.is_paid_active === 'boolean') return business.is_paid_active;
  if (business.listing_tier !== 'paid') return false;
  if (!business.listing_tier_expires_at) return true;
  return new Date(business.listing_tier_expires_at).getTime() > Date.now();
}
