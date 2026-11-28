export type BusinessType =
  | 'distributor'
  | 'manufacturer'
  | 'dealer'
  | 'retailer'
  | 'industrial_buyer';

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
}

export interface IdentityResponse {
  profile: {
    id: string;
    full_name: string | null;
    phone: string | null;
  } | null;
  businesses: PartnerBusiness[];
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
  uom: 'kg' | 'tonne' | 'piece' | 'metre';
  quantity: string;
  rate: string;
}

export interface PartnerListing {
  id: string;
  business_id: string;
  business_name: string;
  stockist_code: string | null;
  material: string;
  grade: string;
  specification: string;
  condition: string;
  quantity: string;
  uom: 'kg' | 'tonne' | 'piece' | 'metre';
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
