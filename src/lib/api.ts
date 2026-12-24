import { supabase } from './supabase';
import type {
  BusinessType,
  ForwardedOrder,
  ForwardedOrderStatus,
  IdentityResponse,
  PartnerBusiness,
  PartnerListing,
  PartnerPlanConfig,
  PartnerPlanHistory,
  UpsertListingPayload,
} from './types';

async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(fn, args ?? {});
  if (error) {
    throw new Error(error.message || `Request failed (${fn})`);
  }
  return data as T;
}

async function invokePlanFunction<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke('partner-plans', { body });
  if (error) {
    let message = 'Unable to connect to payment service. Please try again.';
    if (error.context instanceof Response) {
      try {
        const parsed = await error.context.json();
        if (typeof parsed?.message === 'string') message = parsed.message;
      } catch {
        /* ignore parse errors */
      }
    }
    throw new Error(message);
  }
  return data as T;
}

export const partnerApi = {
  getIdentity: () => rpc<IdentityResponse>('fti_identity_me'),

  getPlanConfig: () => rpc<PartnerPlanConfig>('fti_partner_plan_config'),

  getPlanHistory: (businessId: string) =>
    rpc<PartnerPlanHistory>('fti_partner_my_plan_history', { p_business_id: businessId }),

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
    fields: UpsertListingPayload,
  ) =>
    rpc<PartnerListing>('fti_partner_upsert_listing', {
      p_id: id,
      p_business: businessId,
      p_fields: fields,
    }),

  toggleStock: (id: string, inStock: boolean) =>
    rpc<{ id: string; in_stock: boolean; version: number; updated_at: string }>(
      'fti_partner_toggle_stock',
      { p_id: id, p_in_stock: inStock },
    ),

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

  createPlanOrder: (businessId: string) =>
    invokePlanFunction<{
      order_id: string;
      amount_paise: number;
      currency: string;
      key_id: string;
      duration_days: number;
      plan_name: string;
      business_name: string;
    }>({
      action: 'create_order',
      business_id: businessId,
    }),

  verifyPlanPayment: (payload: {
    razorpay_order_id: string;
    razorpay_payment_id: string;
    razorpay_signature: string;
  }) =>
    invokePlanFunction<{
      verified: boolean;
      data: {
        listing_tier: 'paid' | 'free';
        is_paid_active: boolean;
        listing_tier_expires_at: string | null;
      };
    }>({
      action: 'verify_payment',
      ...payload,
    }),
};
