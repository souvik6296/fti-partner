import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Clock,
  Crown,
  Edit3,
  FileText,
  LogOut,
  MapPin,
  Phone,
  Save,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { partnerApi } from '../lib/api';
import { openRazorpayCheckout } from '../lib/razorpay';
import {
  isBusinessPaidActive,
  type BusinessType,
  type IdentityResponse,
  type PartnerBusiness,
} from '../lib/types';
import { PlanComparisonCards } from './PlanComparisonCards';

interface ProfileSectionProps {
  identity: IdentityResponse;
  business: PartnerBusiness;
  onSaved: () => void;
}

const BUSINESS_TYPES: { value: BusinessType; label: string }[] = [
  { value: 'distributor', label: 'Distributor / Stockist' },
  { value: 'manufacturer', label: 'Manufacturer / OEM' },
  { value: 'dealer', label: 'Authorized Dealer' },
  { value: 'retailer', label: 'Hardware Retailer' },
  { value: 'industrial_buyer', label: 'Industrial Supplier' },
];

function getBusinessTypeLabel(type: string): string {
  return BUSINESS_TYPES.find((t) => t.value === type)?.label ?? type;
}

function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'FP';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function InfoRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string | null | undefined;
  mono?: boolean;
}) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, padding: '10px 0', borderBottom: '1px solid #F1F5F9' }}>
      <span style={{ fontSize: 12.5, color: 'var(--fti-muted)', fontWeight: 500 }}>{label}</span>
      <span
        style={{
          fontSize: 13.5,
          fontWeight: 600,
          color: value ? 'var(--fti-ink)' : 'var(--fti-subtle)',
          fontFamily: mono ? 'ui-monospace, SFMono-Regular, Menlo, monospace' : 'inherit',
          textAlign: 'right',
        }}
      >
        {value || 'Not provided'}
      </span>
    </div>
  );
}

export function ProfileSection({
  identity,
  business,
  onSaved,
}: ProfileSectionProps) {
  const queryClient = useQueryClient();
  const billingAddr =
    business.addresses?.find((a) => a.label === 'billing') ??
    business.addresses?.[0];

  const planConfigQuery = useQuery({
    queryKey: ['partner-plan-config'],
    queryFn: () => partnerApi.getPlanConfig(),
    staleTime: 60_000,
  });

  const planHistoryQuery = useQuery({
    queryKey: ['partner-plan-history', business.id],
    queryFn: () => partnerApi.getPlanHistory(business.id),
    retry: 1,
  });

  const [editOpen, setEditOpen] = useState(false);
  const [upgrading, setUpgrading] = useState(false);
  const [planError, setPlanError] = useState('');
  const [planSuccess, setPlanSuccess] = useState('');

  const [fullName, setFullName] = useState(identity.profile?.full_name ?? '');
  const [phone, setPhone] = useState(identity.profile?.phone ?? business.phone ?? '');
  const [legalName, setLegalName] = useState(business.legal_name ?? '');
  const [customerType, setCustomerType] = useState<BusinessType>(
    (business.customer_type as BusinessType) || 'distributor',
  );
  const [gstin, setGstin] = useState(business.gstin ?? '');
  const [pan, setPan] = useState(business.pan ?? '');
  const [line1, setLine1] = useState(billingAddr?.line1 ?? business.line1 ?? '');
  const [city, setCity] = useState(billingAddr?.city ?? business.city ?? '');
  const [stateName, setStateName] = useState(billingAddr?.state ?? business.state ?? '');
  const [pincode, setPincode] = useState(billingAddr?.pincode ?? business.pincode ?? '');

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const isVerified = business.verification_status === 'verified';
  const planHistory = planHistoryQuery.data;
  const isPaidActive = planHistory
    ? planHistory.is_paid_active
    : isBusinessPaidActive(business);
  const currentTier = planHistory?.listing_tier ?? business.listing_tier ?? 'free';
  const expiresAt = planHistory?.listing_tier_expires_at ?? business.listing_tier_expires_at;
  const activatedAt = planHistory?.listing_tier_activated_at ?? business.listing_tier_activated_at;
  const source = planHistory?.listing_tier_source ?? business.listing_tier_source ?? 'free';
  const daysRemaining = planHistory?.days_remaining ?? 0;

  function resetFormFromProps() {
    const addr =
      business.addresses?.find((a) => a.label === 'billing') ??
      business.addresses?.[0];
    setFullName(identity.profile?.full_name ?? '');
    setPhone(identity.profile?.phone ?? business.phone ?? '');
    setLegalName(business.legal_name ?? '');
    setCustomerType((business.customer_type as BusinessType) || 'distributor');
    setGstin(business.gstin ?? '');
    setPan(business.pan ?? '');
    setLine1(addr?.line1 ?? business.line1 ?? '');
    setCity(addr?.city ?? business.city ?? '');
    setStateName(addr?.state ?? business.state ?? '');
    setPincode(addr?.pincode ?? business.pincode ?? '');
  }

  useEffect(() => {
    resetFormFromProps();
  }, [identity, business]);

  async function handleUpgradePlan() {
    setPlanError('');
    setPlanSuccess('');
    setUpgrading(true);
    try {
      const order = await partnerApi.createPlanOrder(business.id);
      const paymentResult = await openRazorpayCheckout({
        key_id: order.key_id,
        order_id: order.order_id,
        amount_paise: order.amount_paise,
        currency: order.currency,
        plan_name: order.plan_name,
        business_name: business.legal_name,
        prefill_name: identity.profile?.full_name ?? '',
        prefill_phone: identity.profile?.phone ?? business.phone ?? '',
      });
      await partnerApi.verifyPlanPayment(paymentResult);
      setPlanSuccess('Priority Paid Listing is now active! Your direct contact & #1 priority are live on FTI Partner Mart.');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['partner-plan-history'] }),
        queryClient.invalidateQueries({ queryKey: ['identity'] }),
      ]);
      onSaved();
    } catch (err) {
      setPlanError(err instanceof Error ? err.message : 'Unable to complete upgrade.');
    } finally {
      setUpgrading(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      await partnerApi.registerBusiness({
        full_name: fullName.trim(),
        phone: phone.trim(),
        legal_name: legalName.trim(),
        customer_type: customerType,
        gstin: gstin.trim() || undefined,
        pan: pan.trim() || undefined,
        line1: line1.trim(),
        city: city.trim(),
        state: stateName.trim(),
        pincode: pincode.trim(),
      });
      setSuccess('Business profile updated successfully.');
      setEditOpen(false);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setBusy(false);
    }
  }

  const displayAddress = [
    billingAddr?.line1 ?? business.line1,
    billingAddr?.city ?? business.city,
    billingAddr?.state ?? business.state,
    billingAddr?.pincode ?? business.pincode,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {/* Top Partner Identity Header Card */}
      <section
        className="fti-card"
        style={{
          padding: 20,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 16,
          background: 'linear-gradient(135deg, #FFFFFF 0%, #F8FAFC 100%)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 14,
              background: isPaidActive
                ? 'linear-gradient(135deg, #0B2241 0%, #D97706 100%)'
                : 'linear-gradient(135deg, #0B2241 0%, #1565D8 100%)',
              color: '#FFFFFF',
              display: 'grid',
              placeItems: 'center',
              fontSize: 18,
              fontWeight: 800,
              flexShrink: 0,
            }}
          >
            {getInitials(business.legal_name)}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800, color: 'var(--fti-ink)' }}>
                {business.legal_name}
              </h2>
              <span className={isVerified ? 'fti-badge fti-badge-green' : 'fti-badge fti-badge-amber'}>
                {isVerified ? <ShieldCheck size={13} /> : <Clock size={13} />}
                {isVerified ? 'Verified Partner' : 'Under Process'}
              </span>
              {isPaidActive ? (
                <span className="fti-badge" style={{ background: '#FEF3C7', color: '#92400E', border: '1px solid rgba(217,119,6,0.35)' }}>
                  <Crown size={13} />
                  Priority Paid
                </span>
              ) : (
                <span className="fti-badge" style={{ background: '#F1F5F9', color: '#475569' }}>
                  Free Listing
                </span>
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', marginTop: 6 }}>
              <span style={{ fontSize: 12.5, color: 'var(--fti-muted)', fontWeight: 600 }}>
                {getBusinessTypeLabel(business.customer_type)}
              </span>
              {business.stockist_code && (
                <>
                  <span style={{ color: '#CBD5E1' }}>•</span>
                  <span className="fti-badge fti-badge-blue" style={{ padding: '2px 8px', fontSize: 11.5 }}>
                    ID: {business.stockist_code}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            resetFormFromProps();
            setError('');
            setSuccess('');
            setEditOpen(true);
          }}
          className="fti-btn fti-btn-secondary"
          style={{ padding: '9px 14px', fontSize: 13 }}
        >
          <Edit3 size={14} />
          Edit Profile
        </button>
      </section>

      {/* Listing Plan & Tier Section */}
      <section className="fti-card" style={{ display: 'grid', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 11,
                background: isPaidActive ? '#FEF3C7' : 'var(--fti-blue-light)',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <Crown size={20} color={isPaidActive ? '#B45309' : 'var(--fti-blue)'} />
            </div>
            <div>
              <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 800, color: 'var(--fti-ink)' }}>
                Your Listing Plan &amp; Tier
              </h3>
              <div style={{ fontSize: 12.5, color: 'var(--fti-muted)' }}>
                {isPaidActive
                  ? `${planConfigQuery.data?.paid_plan_name || 'Priority Paid Listing'} · Active (${daysRemaining} day${daysRemaining === 1 ? '' : 's'} remaining)`
                  : currentTier === 'paid'
                    ? 'Your Paid Listing plan has expired — currently displaying as Free Listing'
                    : 'Currently on Free Listing — upgrade anytime for direct buyer contacts & #1 priority'}
              </div>
            </div>
          </div>

          <span
            className={isPaidActive ? 'fti-badge' : 'fti-badge fti-badge-blue'}
            style={
              isPaidActive
                ? { background: '#FEF3C7', color: '#92400E', padding: '5px 12px' }
                : { padding: '5px 12px' }
            }
          >
            {isPaidActive ? 'PAID PRIORITY ACTIVE' : 'FREE TIER'}
          </span>
        </div>

        {/* Tier Metadata Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: 10,
            background: '#F8FAFC',
            borderRadius: 12,
            padding: 14,
            border: '1px solid var(--fti-line)',
          }}
        >
          <div>
            <div style={{ fontSize: 11, color: 'var(--fti-muted)', fontWeight: 600 }}>Current Tier</div>
            <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--fti-ink)', marginTop: 2 }}>
              {isPaidActive ? 'Priority Paid' : 'Free Listing'}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: 'var(--fti-muted)', fontWeight: 600 }}>Activated On</div>
            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--fti-ink)', marginTop: 2 }}>
              {formatDate(activatedAt)}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: 'var(--fti-muted)', fontWeight: 600 }}>Valid Until</div>
            <div style={{ fontSize: 14, fontWeight: 700, color: isPaidActive ? 'var(--fti-green)' : 'var(--fti-ink)', marginTop: 2 }}>
              {isPaidActive ? formatDate(expiresAt) : 'No expiry (Free)'}
            </div>
          </div>
          <div>
            <div style={{ fontSize: 11, color: 'var(--fti-muted)', fontWeight: 600 }}>Activation Source</div>
            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--fti-ink)', marginTop: 2, textTransform: 'capitalize' }}>
              {source === 'razorpay' ? 'Online (Razorpay)' : source === 'admin_manual' ? 'Admin Activated' : 'Standard Free'}
            </div>
          </div>
        </div>

        {planError && (
          <div style={{ background: 'var(--fti-red-light)', border: '1px solid var(--fti-red-border)', color: 'var(--fti-red)', padding: '10px 12px', borderRadius: 10, fontSize: 13, fontWeight: 600 }}>
            {planError}
          </div>
        )}
        {planSuccess && (
          <div style={{ background: 'var(--fti-green-bg)', color: 'var(--fti-green)', padding: '10px 12px', borderRadius: 10, fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 8 }}>
            <CheckCircle2 size={16} />
            <span>{planSuccess}</span>
          </div>
        )}

        <PlanComparisonCards
          config={planConfigQuery.data}
          mode="upgrade"
          currentTier={currentTier}
          isPaidActive={isPaidActive}
          busy={upgrading}
          onUpgradeClick={() => void handleUpgradePlan()}
        />

        {/* Payment History */}
        {planHistory && planHistory.orders.length > 0 && (
          <div style={{ display: 'grid', gap: 8, paddingTop: 6 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--fti-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Plan Payment &amp; Activation History
            </div>
            <div style={{ border: '1px solid var(--fti-line)', borderRadius: 10, overflow: 'hidden' }}>
              {planHistory.orders.slice(0, 6).map((ord, idx) => (
                <div
                  key={ord.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '10px 14px',
                    borderBottom: idx < Math.min(planHistory.orders.length, 6) - 1 ? '1px solid #F1F5F9' : 'none',
                    fontSize: 12.5,
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, color: 'var(--fti-ink)' }}>
                      {ord.provider === 'razorpay' ? 'Online Payment (Razorpay)' : 'Admin Tier Update'}
                      {ord.duration_days > 0 ? ` · ${ord.duration_days} days` : ''}
                    </div>
                    <div style={{ fontSize: 11.5, color: 'var(--fti-muted)' }}>
                      {formatDate(ord.paid_at || ord.created_at)}
                      {ord.razorpay_payment_id ? ` · ${ord.razorpay_payment_id}` : ''}
                      {ord.note ? ` · ${ord.note}` : ''}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontWeight: 800, color: 'var(--fti-ink)' }}>
                      {ord.amount_paise > 0
                        ? `₹${Math.round(ord.amount_paise / 100).toLocaleString('en-IN')}`
                        : '—'}
                    </span>
                    <span
                      className={
                        ord.status === 'paid'
                          ? 'fti-badge fti-badge-green'
                          : ord.status === 'created'
                            ? 'fti-badge fti-badge-amber'
                            : 'fti-badge fti-badge-red'
                      }
                      style={{ fontSize: 11, padding: '2px 8px', textTransform: 'uppercase' }}
                    >
                      {ord.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {success && (
        <div
          style={{
            background: 'var(--fti-green-bg)',
            border: '1px solid rgba(21,128,61,0.2)',
            color: 'var(--fti-green)',
            padding: '10px 14px',
            borderRadius: 12,
            fontSize: 13,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <CheckCircle2 size={16} />
          <span>{success}</span>
        </div>
      )}

      <div className="fti-form-grid-2">
        <section className="fti-card" style={{ display: 'grid', gap: 6, alignContent: 'start' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <div style={{ width: 32, height: 32, borderRadius: 9, background: 'var(--fti-blue-light)', display: 'grid', placeItems: 'center' }}>
              <User size={16} color="var(--fti-blue)" />
            </div>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Contact &amp; Account</h3>
          </div>
          <InfoRow label="Contact Person" value={identity.profile?.full_name} />
          <InfoRow label="Mobile / WhatsApp" value={identity.profile?.phone ?? business.phone} />
          <InfoRow label="Partner Category" value={getBusinessTypeLabel(business.customer_type)} />
        </section>

        <section className="fti-card" style={{ display: 'grid', gap: 6, alignContent: 'start' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <div style={{ width: 32, height: 32, borderRadius: 9, background: isVerified ? 'var(--fti-green-bg)' : 'var(--fti-amber-bg)', display: 'grid', placeItems: 'center' }}>
              <FileText size={16} color={isVerified ? 'var(--fti-green)' : 'var(--fti-amber)'} />
            </div>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Tax &amp; Verification</h3>
          </div>
          <InfoRow label="GSTIN" value={business.gstin} mono />
          <InfoRow label="PAN" value={business.pan} mono />
          <InfoRow label="Verification Status" value={isVerified ? 'Verified Partner' : 'Under Process'} />
        </section>
      </div>

      <section className="fti-card" style={{ display: 'grid', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 32, height: 32, borderRadius: 9, background: '#F1F5F9', display: 'grid', placeItems: 'center' }}>
            <MapPin size={16} color="var(--fti-sidebar)" />
          </div>
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Warehouse &amp; Billing Address</h3>
        </div>
        <div style={{ background: '#F8FAFC', borderRadius: 12, padding: '12px 14px', fontSize: 13.5, fontWeight: 600, color: 'var(--fti-ink)', lineHeight: 1.5 }}>
          {displayAddress || 'No address added yet.'}
        </div>
      </section>

      <section className="fti-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--fti-ink)' }}>Account Session</div>
          <div style={{ fontSize: 12, color: 'var(--fti-muted)' }}>
            Signed in as {identity.profile?.phone ?? business.phone ?? 'Partner'}
          </div>
        </div>
        <button
          type="button"
          onClick={() => void supabase.auth.signOut()}
          className="fti-btn fti-btn-secondary"
          style={{ color: 'var(--fti-red)', borderColor: 'var(--fti-red-border)', padding: '8px 14px', fontSize: 13 }}
        >
          <LogOut size={14} />
          Sign Out
        </button>
      </section>

      {editOpen && (
        <div
          onClick={() => setEditOpen(false)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(11, 34, 65, 0.5)', zIndex: 50, display: 'grid', placeItems: 'center', padding: 16, overflowY: 'auto' }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="fti-card"
            style={{ width: '100%', maxWidth: 560, padding: 0, overflow: 'hidden', boxShadow: '0 24px 56px rgba(11, 34, 65, 0.28)', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}
          >
            <div style={{ background: 'var(--fti-sidebar)', color: '#FFFFFF', padding: '15px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 800 }}>Edit Business Profile</h3>
                <div style={{ fontSize: 12, color: '#CBD5E1', marginTop: 2 }}>Update contact, tax IDs, or warehouse address</div>
              </div>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                aria-label="Close"
                style={{ background: 'rgba(255,255,255,0.12)', border: 'none', borderRadius: 8, width: 32, height: 32, display: 'grid', placeItems: 'center', color: '#FFFFFF', cursor: 'pointer' }}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={(e) => void handleSave(e)} style={{ padding: 20, display: 'grid', gap: 18, overflowY: 'auto' }}>
              {error && (
                <div style={{ background: 'var(--fti-red-light)', border: '1px solid var(--fti-red-border)', color: 'var(--fti-red)', padding: '10px 12px', borderRadius: 10, fontSize: 13, fontWeight: 600 }}>
                  {error}
                </div>
              )}

              <div className="fti-form-grid-2">
                <div>
                  <label className="fti-label">Contact Person *</label>
                  <div style={{ position: 'relative' }}>
                    <User size={15} color="#64748B" style={{ position: 'absolute', left: 11, top: 12 }} />
                    <input className="fti-input fti-input-with-icon" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
                  </div>
                </div>
                <div>
                  <label className="fti-label">Mobile / WhatsApp *</label>
                  <div style={{ position: 'relative' }}>
                    <Phone size={15} color="#64748B" style={{ position: 'absolute', left: 11, top: 12 }} />
                    <input className="fti-input fti-input-with-icon" required value={phone} onChange={(e) => setPhone(e.target.value)} />
                  </div>
                </div>
              </div>

              <div className="fti-form-grid-2">
                <div>
                  <label className="fti-label">Business Legal Name *</label>
                  <input className="fti-input" required value={legalName} onChange={(e) => setLegalName(e.target.value)} />
                </div>
                <div>
                  <label className="fti-label">Partner Category *</label>
                  <select className="fti-input" value={customerType} onChange={(e) => setCustomerType(e.target.value as BusinessType)}>
                    {BUSINESS_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="fti-label">GSTIN</label>
                  <input className="fti-input" value={gstin} onChange={(e) => setGstin(e.target.value.toUpperCase())} />
                </div>
                <div>
                  <label className="fti-label">PAN</label>
                  <input className="fti-input" value={pan} onChange={(e) => setPan(e.target.value.toUpperCase())} />
                </div>
              </div>

              <div>
                <label className="fti-label">Street / Industrial Area *</label>
                <input className="fti-input" required value={line1} onChange={(e) => setLine1(e.target.value)} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 10 }}>
                <div>
                  <label className="fti-label">City *</label>
                  <input className="fti-input" required value={city} onChange={(e) => setCity(e.target.value)} />
                </div>
                <div>
                  <label className="fti-label">State *</label>
                  <input className="fti-input" required value={stateName} onChange={(e) => setStateName(e.target.value)} />
                </div>
                <div>
                  <label className="fti-label">PIN Code *</label>
                  <input className="fti-input" required maxLength={6} value={pincode} onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))} />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, paddingTop: 12, borderTop: '1px solid var(--fti-line)' }}>
                <button type="button" onClick={() => setEditOpen(false)} className="fti-btn fti-btn-secondary">Cancel</button>
                <button type="submit" disabled={busy} className="fti-btn fti-btn-primary">
                  <Save size={15} />
                  {busy ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
