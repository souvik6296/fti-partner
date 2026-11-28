import { useEffect, useState } from 'react';
import { Building2, CheckCircle2, LogOut, MapPin, Phone, Save, ShieldCheck, User } from 'lucide-react';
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

export function ProfileSection({
  identity,
  business,
  onSaved,
}: ProfileSectionProps) {
  const billingAddr =
    business.addresses?.find((a) => a.label === 'billing') ??
    business.addresses?.[0];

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

  useEffect(() => {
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
      setSuccess('Business profile and contact details updated successfully.');
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="fti-card" style={{ display: 'grid', gap: 18 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          borderBottom: '1px solid var(--fti-line)',
          paddingBottom: 14,
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Building2 size={20} color="var(--fti-blue)" />
            Partner Business Profile
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: 13.5, color: 'var(--fti-muted)' }}>
            View and update your contact person, business registration, tax IDs, and warehouse address.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {business.stockist_code && (
            <span className="fti-badge fti-badge-blue">
              Stockist Code: {business.stockist_code}
            </span>
          )}
          <span className="fti-badge fti-badge-green">
            <ShieldCheck size={14} />
            {business.verification_status.toUpperCase()}
          </span>
        </div>
      </div>

      {error && (
        <div
          style={{
            background: 'var(--fti-red-light)',
            border: '1px solid var(--fti-red-border)',
            color: 'var(--fti-red)',
            padding: '10px 12px',
            borderRadius: 9,
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {error}
        </div>
      )}

      {success && (
        <div
          style={{
            background: 'var(--fti-green-bg)',
            border: '1px solid rgba(21,128,61,0.2)',
            color: 'var(--fti-green)',
            padding: '10px 12px',
            borderRadius: 9,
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

      <form onSubmit={handleSave} style={{ display: 'grid', gap: 14 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
          <div>
            <label className="fti-label">Contact Person *</label>
            <div style={{ position: 'relative' }}>
              <User size={15} color="#64748B" style={{ position: 'absolute', left: 10, top: 12 }} />
              <input
                className="fti-input"
                style={{ paddingLeft: 32 }}
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="fti-label">Mobile / WhatsApp Number *</label>
            <div style={{ position: 'relative' }}>
              <Phone size={15} color="#64748B" style={{ position: 'absolute', left: 10, top: 12 }} />
              <input
                className="fti-input"
                style={{ paddingLeft: 32 }}
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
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
            <label className="fti-label">Business Type *</label>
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
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
          <div>
            <label className="fti-label">GSTIN (Optional)</label>
            <input
              className="fti-input"
              placeholder="22AAAAA0000A1Z5"
              value={gstin}
              onChange={(e) => setGstin(e.target.value.toUpperCase())}
            />
          </div>

          <div>
            <label className="fti-label">PAN (Optional)</label>
            <input
              className="fti-input"
              placeholder="AAAAA0000A"
              value={pan}
              onChange={(e) => setPan(e.target.value.toUpperCase())}
            />
          </div>
        </div>

        <div>
          <label className="fti-label">Warehouse / Billing Address *</label>
          <div style={{ position: 'relative' }}>
            <MapPin size={15} color="#64748B" style={{ position: 'absolute', left: 10, top: 12 }} />
            <input
              className="fti-input"
              style={{ paddingLeft: 32 }}
              required
              value={line1}
              onChange={(e) => setLine1(e.target.value)}
            />
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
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

        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, paddingTop: 6 }}>
          <button
            type="button"
            onClick={() => void supabase.auth.signOut()}
            className="fti-btn fti-btn-secondary"
            style={{ color: 'var(--fti-red)' }}
          >
            <LogOut size={15} />
            Sign Out
          </button>
          <button type="submit" disabled={busy} className="fti-btn fti-btn-primary">
            <Save size={16} />
            {busy ? 'Saving Changes...' : 'Save Profile Changes'}
          </button>
        </div>
      </form>
    </section>
  );
}
