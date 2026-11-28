import { supabase } from './supabase';
import type {
  BusinessType,
  FastenerDetails,
  ForwardedOrder,
  ForwardedOrderStatus,
  IdentityResponse,
  PartnerBusiness,
  PartnerListing,
} from './types';

async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args ?? {});
  if (error) {
    throw new Error(error.message || `Request failed (${fn})`);
  }
  return data as T;
}

export const partnerApi = {
  getIdentity: () => rpc<IdentityResponse>('fti_identity_me'),

  registerBusiness: (payload: {
    full_name: string;
    phone: string;
    legal_name: string;
    customer_type: BusinessType;
    gstin?: string;
    pan?: string;
    line1: string;
    city: string;
    state: string;
    pincode: string;
  }) => rpc<PartnerBusiness>('fti_partner_register_business', { p_payload: payload }),

  myListings: () => rpc<PartnerListing[]>('fti_partner_my_listings'),

  upsertListing: (
    id: string | null,
    businessId: string,
    fields: FastenerDetails & { notes?: string },
  ) =>
    rpc<PartnerListing>('fti_partner_upsert_listing', {
      p_id: id,
      p_business: businessId,
      p_fields: fields,
    }),

  transitionListing: (
    id: string,
    version: number,
    action: 'withdraw' | 'sold' | 'submit',
    note = '',
  ) =>
    rpc<null>('fti_stock_transition', {
      p_id: id,
      p_version: version,
      p_action: action,
      p_note: note,
    }),

  forwardedOrders: (status: string = 'all') =>
    rpc<ForwardedOrder[]>('fti_partner_forwarded_orders', { p_status: status }),

  respondForwardedOrder: (
    id: string,
    status: Exclude<ForwardedOrderStatus, 'sent'>,
    note: string,
  ) =>
    rpc<{ id: string; status: ForwardedOrderStatus; partner_response_note: string }>(
      'fti_partner_respond_forwarded_order',
      {
        p_id: id,
        p_status: status,
        p_note: note,
      },
    ),
};
