import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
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
import type { BusinessType, IdentityResponse, PartnerBusiness } from '../lib/types';

interface ProfileSectionProps {
  identity: IdentityResponse;
  business: PartnerBusiness;
  onSaved: () => void;
}

const BUSINESS_TYPES: { value: BusinessType; label: string }[] = [
  { value: 'distributor', label: 'Distributor / Stockist' },
  { value: 'manufacturer', label: 'Fastener Manufacturer' },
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
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        gap: 12,
        padding: '10px 0',
        borderBottom: '1px solid #F1F5F9',
      }}
    >
      <span style={{ fontSize: 12.5, color: 'var(--fti-muted)', fontWeight: 500 }}>
        {label}
      </span>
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
  const billingAddr =
    business.addresses?.find((a) => a.label === 'billing') ??
    business.addresses?.[0];

  const [editOpen, setEditOpen] = useState(false);

  const [fullName, setFullName] = useState(identity.profile?.full_name ?? '');
  const [phone, setPhone] = useState(
    identity.profile?.phone ?? business.phone ?? '',
  );
  const [legalName, setLegalName] = useState(business.legal_name ?? '');
  const [customerType, setCustomerType] = useState<BusinessType>(
    (business.customer_type as BusinessType) || 'distributor',
  );
  const [gstin, setGstin] = useState(business.gstin ?? '');
  const [pan, setPan] = useState(business.pan ?? '');
  const [line1, setLine1] = useState(billingAddr?.line1 ?? business.line1 ?? '');
  const [city, setCity] = useState(billingAddr?.city ?? business.city ?? '');
  const [stateName, setStateName] = useState(
    billingAddr?.state ?? business.state ?? '',
  );
  const [pincode, setPincode] = useState(
    billingAddr?.pincode ?? business.pincode ?? '',
  );

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const isVerified = business.verification_status === 'verified';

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
              background: 'linear-gradient(135deg, #0B2241 0%, #1565D8 100%)',
              color: '#FFFFFF',
              display: 'grid',
              placeItems: 'center',
              fontSize: 18,
              fontWeight: 800,
              letterSpacing: '0.02em',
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
        {/* Contact & Representative Card */}
        <section className="fti-card" style={{ display: 'grid', gap: 6, alignContent: 'start' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 9,
                background: 'var(--fti-blue-light)',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <User size={16} color="var(--fti-blue)" />
            </div>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Contact &amp; Account</h3>
          </div>
          <InfoRow label="Contact Person" value={identity.profile?.full_name} />
          <InfoRow label="Mobile / WhatsApp" value={identity.profile?.phone ?? business.phone} />
          <InfoRow label="Partner Category" value={getBusinessTypeLabel(business.customer_type)} />
        </section>

        {/* Tax & Verification Card */}
        <section className="fti-card" style={{ display: 'grid', gap: 6, alignContent: 'start' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 9,
                background: isVerified ? 'var(--fti-green-bg)' : 'var(--fti-amber-bg)',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <FileText size={16} color={isVerified ? 'var(--fti-green)' : 'var(--fti-amber)'} />
            </div>
            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Tax &amp; Verification</h3>
          </div>
          <InfoRow label="GSTIN" value={business.gstin} mono />
          <InfoRow label="PAN" value={business.pan} mono />
          <InfoRow
            label="Verification Status"
            value={isVerified ? 'Verified Partner' : 'Under Process'}
          />
        </section>
      </div>

      {/* Warehouse & Billing Address Card */}
      <section className="fti-card" style={{ display: 'grid', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 9,
              background: '#F1F5F9',
              display: 'grid',
              placeItems: 'center',
            }}
          >
            <MapPin size={16} color="var(--fti-sidebar)" />
          </div>
          <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>
            Warehouse &amp; Billing Address
          </h3>
        </div>
        <div
          style={{
            background: '#F8FAFC',
            borderRadius: 12,
            padding: '12px 14px',
            fontSize: 13.5,
            fontWeight: 600,
            color: 'var(--fti-ink)',
            lineHeight: 1.5,
          }}
        >
          {displayAddress || 'No address added yet.'}
        </div>
      </section>

      {/* Account Session Card */}
      <section
        className="fti-card"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--fti-ink)' }}>
            Account Session
          </div>
          <div style={{ fontSize: 12, color: 'var(--fti-muted)' }}>
            Signed in as {identity.profile?.phone ?? business.phone ?? 'Partner'}
          </div>
        </div>
        <button
          type="button"
          onClick={() => void supabase.auth.signOut()}
          className="fti-btn fti-btn-secondary"
          style={{
            color: 'var(--fti-red)',
            borderColor: 'var(--fti-red-border)',
            padding: '8px 14px',
            fontSize: 13,
          }}
        >
          <LogOut size={14} />
          Sign Out
        </button>
      </section>

      {/* Modern Edit Profile Modal */}
      {editOpen && (
        <div
          onClick={() => setEditOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(11, 34, 65, 0.5)',
            zIndex: 50,
            display: 'grid',
            placeItems: 'center',
            padding: 16,
            overflowY: 'auto',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="fti-card"
            style={{
              width: '100%',
              maxWidth: 560,
              padding: 0,
              overflow: 'hidden',
              boxShadow: '0 24px 56px rgba(11, 34, 65, 0.28)',
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                background: 'var(--fti-sidebar)',
                color: '#FFFFFF',
                padding: '15px 20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: 16.5, fontWeight: 800 }}>
                  Edit Business Profile
                </h3>
                <div style={{ fontSize: 12, color: '#CBD5E1', marginTop: 2 }}>
                  Update contact, tax IDs, or warehouse address
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                aria-label="Close"
                style={{
                  background: 'rgba(255,255,255,0.12)',
                  border: 'none',
                  borderRadius: 8,
                  width: 32,
                  height: 32,
                  display: 'grid',
                  placeItems: 'center',
                  color: '#FFFFFF',
                  cursor: 'pointer',
                }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Form Body */}
            <form
              onSubmit={handleSave}
              style={{ padding: 20, display: 'grid', gap: 18, overflowY: 'auto' }}
            >
              {error && (
                <div
                  style={{
                    background: 'var(--fti-red-light)',
                    border: '1px solid var(--fti-red-border)',
                    color: 'var(--fti-red)',
                    padding: '10px 12px',
                    borderRadius: 10,
                    fontSize: 13,
                    fontWeight: 600,
                  }}
                >
                  {error}
                </div>
              )}

              {/* Group 1: Contact */}
              <div style={{ display: 'grid', gap: 10 }}>
                <div style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--fti-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Contact Information
                </div>
                <div className="fti-form-grid-2">
                  <div>
                    <label className="fti-label">Contact Person *</label>
                    <div style={{ position: 'relative' }}>
                      <User size={15} color="#64748B" style={{ position: 'absolute', left: 11, top: 12 }} />
                      <input
                        className="fti-input fti-input-with-icon"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="fti-label">Mobile / WhatsApp *</label>
                    <div style={{ position: 'relative' }}>
                      <Phone size={15} color="#64748B" style={{ position: 'absolute', left: 11, top: 12 }} />
                      <input
                        className="fti-input fti-input-with-icon"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Group 2: Business & Tax */}
              <div style={{ display: 'grid', gap: 10 }}>
                <div style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--fti-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Business &amp; Tax Details
                </div>
                <div className="fti-form-grid-2">
                  <div>
                    <label className="fti-label">Business Legal Name *</label>
                    <input
                      className="fti-input"
                      required
                      value={legalName}
                      onChange={(e) => setLegalName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="fti-label">Partner Category *</label>
                    <select
                      className="fti-input"
                      value={customerType}
                      onChange={(e) => setCustomerType(e.target.value as BusinessType)}
                    >
                      {BUSINESS_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="fti-label">GSTIN</label>
                    <input
                      className="fti-input"
                      placeholder="22AAAAA0000A1Z5"
                      value={gstin}
                      onChange={(e) => setGstin(e.target.value.toUpperCase())}
                    />
                  </div>
                  <div>
                    <label className="fti-label">PAN</label>
                    <input
                      className="fti-input"
                      placeholder="AAAAA0000A"
                      value={pan}
                      onChange={(e) => setPan(e.target.value.toUpperCase())}
                    />
                  </div>
                </div>
              </div>

              {/* Group 3: Address */}
              <div style={{ display: 'grid', gap: 10 }}>
                <div style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--fti-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Warehouse &amp; Billing Address
                </div>
                <div>
                  <label className="fti-label">Street / Industrial Area *</label>
                  <div style={{ position: 'relative' }}>
                    <MapPin size={15} color="#64748B" style={{ position: 'absolute', left: 11, top: 12 }} />
                    <input
                      className="fti-input fti-input-with-icon"
                      required
                      value={line1}
                      onChange={(e) => setLine1(e.target.value)}
                    />
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 10 }}>
                  <div>
                    <label className="fti-label">City *</label>
                    <input
                      className="fti-input"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="fti-label">State *</label>
                    <input
                      className="fti-input"
                      required
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="fti-label">PIN Code *</label>
                    <input
                      className="fti-input"
                      required
                      maxLength={6}
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                    />
                  </div>
                </div>
              </div>

              {/* Modal Footer Actions */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: 10,
                  paddingTop: 12,
                  borderTop: '1px solid var(--fti-line)',
                }}
              >
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  className="fti-btn fti-btn-secondary"
                >
                  Cancel
                </button>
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
