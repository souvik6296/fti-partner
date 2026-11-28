import { useState } from 'react';
import {
  Building2,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { partnerApi } from '../lib/api';
import type { BusinessType } from '../lib/types';

interface AuthViewProps {
  needsBusinessSetup?: boolean;
  initialPhone?: string;
  onSuccess: () => void;
}

const BUSINESS_TYPES: { value: BusinessType; label: string }[] = [
  { value: 'distributor', label: 'Distributor / Stockist' },
  { value: 'manufacturer', label: 'Fastener Manufacturer' },
  { value: 'dealer', label: 'Authorized Dealer' },
  { value: 'retailer', label: 'Hardware Retailer' },
  { value: 'industrial_buyer', label: 'Industrial Supplier' },
];

function normalizeIndianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10 && /^[6-9]/.test(digits)) {
    return `+91${digits}`;
  }
  if (digits.length === 12 && digits.startsWith('91') && /^[6-9]/.test(digits.slice(2))) {
    return `+${digits}`;
  }
  return raw.replace(/[\s()-]/g, '');
}

export function AuthView({
  needsBusinessSetup = false,
  initialPhone = '',
  onSuccess,
}: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'signup'>(
    needsBusinessSetup ? 'signup' : 'login',
  );
  const [loginMethod, setLoginMethod] = useState<'otp' | 'password'>('otp');

  // Mobile OTP state
  const [phoneInput, setPhoneInput] = useState(initialPhone);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');

  // Optional Email/Password login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Business registration state
  const [fullName, setFullName] = useState('');
  const [legalName, setLegalName] = useState('');
  const [customerType, setCustomerType] = useState<BusinessType>('distributor');
  const [gstin, setGstin] = useState('');
  const [pan, setPan] = useState('');
  const [line1, setLine1] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pincode, setPincode] = useState('');

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfo('');
    const normalized = normalizeIndianPhone(phoneInput);
    if (!/^\+91[6-9][0-9]{9}$/.test(normalized)) {
      setError('Enter a valid 10-digit Indian mobile / WhatsApp number (e.g. 9876543210 or +919876543210).');
      return;
    }
    setBusy(true);
    try {
      const { error: otpErr } = await supabase.auth.signInWithOtp({
        phone: normalized,
        options: {
          channel: 'sms',
          shouldCreateUser: true,
        },
      });
      if (otpErr) {
        throw new Error(
          otpErr.status === 429
            ? 'Please wait before requesting another WhatsApp code.'
            : otpErr.message || 'Could not send WhatsApp verification code.',
        );
      }
      setPhoneInput(normalized);
      setOtpSent(true);
      setInfo(`6-digit verification code sent via WhatsApp to ${normalized}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send OTP.');
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfo('');
    const normalized = normalizeIndianPhone(phoneInput);
    const token = otpCode.trim();
    if (!/^\d{6}$/.test(token)) {
      setError('Enter the 6-digit verification code.');
      return;
    }
    setBusy(true);
    try {
      const { data, error: verifyErr } = await supabase.auth.verifyOtp({
        phone: normalized,
        token,
        type: 'sms',
      });
      if (verifyErr || !data.session) {
        throw new Error(
          verifyErr?.message || 'Invalid or expired code. Please request a new one.',
        );
      }
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OTP verification failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handlePasswordLogin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfo('');
    setBusy(true);
    try {
      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInErr) throw signInErr;
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setBusy(false);
    }
  }

  async function handleCompleteBusinessProfile(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfo('');
    const normalized = normalizeIndianPhone(phoneInput);
    if (!/^\+91[6-9][0-9]{9}$/.test(normalized)) {
      setError('Enter a valid 10-digit mobile number.');
      return;
    }
    setBusy(true);
    try {
      await partnerApi.registerBusiness({
        full_name: fullName.trim(),
        phone: normalized,
        legal_name: legalName.trim(),
        customer_type: customerType,
        gstin: gstin.trim() || undefined,
        pan: pan.trim() || undefined,
        line1: line1.trim(),
        city: city.trim(),
        state: stateName.trim(),
        pincode: pincode.trim(),
      });
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save business profile.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
        background: 'var(--fti-bg)',
      }}
    >
      {/* Left FTI Midnight Brand Panel */}
      <div
        style={{
          background: 'linear-gradient(155deg, #021A3B 0%, #052B60 65%, #00337C 100%)',
          color: '#FFFFFF',
          padding: '48px 40px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 32,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 32 }}>
            <img
              src="/logo-transparent.webp"
              alt="FTI Logo"
              style={{
                width: 52,
                height: 52,
                objectFit: 'contain',
                background: '#fff',
                borderRadius: 12,
                padding: 4,
              }}
            />
            <div>
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                  color: '#B8CBE4',
                  textTransform: 'uppercase',
                }}
              >
                FieldFast · FTI Network
              </div>
              <div style={{ fontSize: 22, fontWeight: 800 }}>Fastener Partner Portal</div>
            </div>
          </div>

          <h1 style={{ fontSize: 32, fontWeight: 800, lineHeight: 1.2, margin: '0 0 16px' }}>
            List your fastener inventory. Receive verified FTI orders.
          </h1>
          <p style={{ color: '#CBD9EC', fontSize: 15, lineHeight: 1.65, margin: 0, maxWidth: 460 }}>
            Join FTI&apos;s authorized fastener supplier &amp; stockist network. Verify your
            mobile number via WhatsApp OTP, publish your fastener stock, and receive forwarded
            orders directly from FTI Admin.
          </p>
        </div>

        <div style={{ display: 'grid', gap: 14 }}>
          {[
            'Quick WhatsApp mobile verification with your FTI number',
            'Instant partner onboarding with unique FTI Stockist Code',
            'Direct order & quotation forwarding from FTI Admin',
          ].map((item) => (
            <div
              key={item}
              style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#E8F0FC', fontSize: 14 }}
            >
              <ShieldCheck size={18} color="#4ADE80" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Right Form Panel */}
      <div
        style={{
          padding: '40px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div className="fti-card" style={{ width: '100%', maxWidth: 520, padding: 28 }}>
          {!needsBusinessSetup && (
            <div
              style={{
                display: 'flex',
                gap: 8,
                padding: 4,
                background: 'var(--fti-bg)',
                borderRadius: 10,
                marginBottom: 22,
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                  setInfo('');
                }}
                className="fti-btn"
                style={{
                  flex: 1,
                  background: mode === 'login' ? '#FFFFFF' : 'transparent',
                  color: mode === 'login' ? 'var(--fti-blue)' : 'var(--fti-muted)',
                  boxShadow: mode === 'login' ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
                }}
              >
                Partner Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setLoginMethod('otp');
                  setError('');
                  setInfo('');
                }}
                className="fti-btn"
                style={{
                  flex: 1,
                  background: mode === 'signup' ? '#FFFFFF' : 'transparent',
                  color: mode === 'signup' ? 'var(--fti-blue)' : 'var(--fti-muted)',
                  boxShadow: mode === 'signup' ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
                }}
              >
                New Business Signup
              </button>
            </div>
          )}

          <h2 style={{ margin: '0 0 6px', fontSize: 21, fontWeight: 800 }}>
            {needsBusinessSetup
              ? 'Complete Your Business Profile'
              : mode === 'login'
                ? 'Sign in to Partner Portal'
                : 'Verify Mobile to Register'}
          </h2>
          <p style={{ margin: '0 0 20px', fontSize: 13.5, color: 'var(--fti-muted)' }}>
            {needsBusinessSetup
              ? 'Your mobile number is verified! Enter your business and warehouse details below to start listing inventory.'
              : mode === 'login'
                ? 'Sign in with your WhatsApp mobile OTP (or your existing FTI email & password).'
                : 'Step 1: Verify your WhatsApp mobile number with a 6-digit code. Step 2: Enter your business details.'}
          </p>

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
                marginBottom: 16,
              }}
            >
              {error}
            </div>
          )}

          {info && (
            <div
              style={{
                background: 'var(--fti-green-bg)',
                border: '1px solid rgba(21,128,61,0.2)',
                color: 'var(--fti-green)',
                padding: '10px 12px',
                borderRadius: 9,
                fontSize: 13,
                fontWeight: 600,
                marginBottom: 16,
              }}
            >
              {info}
            </div>
          )}

          {needsBusinessSetup ? (
            <form onSubmit={handleCompleteBusinessProfile} style={{ display: 'grid', gap: 12 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="fti-label">Contact Person *</label>
                  <div style={{ position: 'relative' }}>
                    <User size={15} color="#64748B" style={{ position: 'absolute', left: 10, top: 12 }} />
                    <input
                      className="fti-input"
                      style={{ paddingLeft: 32 }}
                      required
                      placeholder="Full name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                    />
                  </div>
                </div>
                <div>
                  <label className="fti-label">Verified Mobile *</label>
                  <div style={{ position: 'relative' }}>
                    <Phone size={15} color="#64748B" style={{ position: 'absolute', left: 10, top: 12 }} />
                    <input
                      className="fti-input"
                      style={{ paddingLeft: 32 }}
                      required
                      placeholder="+919876543210"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 10 }}>
                <div>
                  <label className="fti-label">Business Legal Name *</label>
                  <div style={{ position: 'relative' }}>
                    <Building2 size={15} color="#64748B" style={{ position: 'absolute', left: 10, top: 12 }} />
                    <input
                      className="fti-input"
                      style={{ paddingLeft: 32 }}
                      required
                      placeholder="e.g. Apex Fasteners Pvt Ltd"
                      value={legalName}
                      onChange={(e) => setLegalName(e.target.value)}
                    />
                  </div>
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

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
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
                    placeholder="Plot / Street / Industrial Area"
                    value={line1}
                    onChange={(e) => setLine1(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 110px', gap: 10 }}>
                <div>
                  <label className="fti-label">City *</label>
                  <input
                    className="fti-input"
                    required
                    placeholder="Ludhiana"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                </div>
                <div>
                  <label className="fti-label">State *</label>
                  <input
                    className="fti-input"
                    required
                    placeholder="Punjab"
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
                    placeholder="141003"
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
                <button
                  type="button"
                  onClick={() => void supabase.auth.signOut().then(() => onSuccess())}
                  className="fti-btn fti-btn-secondary"
                >
                  Sign Out
                </button>
                <button type="submit" disabled={busy} className="fti-btn fti-btn-brand" style={{ flex: 1 }}>
                  {busy ? 'Registering Business...' : 'Create Partner Account & Continue'}
                </button>
              </div>
            </form>
          ) : loginMethod === 'password' && mode === 'login' ? (
            <form onSubmit={handlePasswordLogin} style={{ display: 'grid', gap: 14 }}>
              <div>
                <label className="fti-label">Email Address</label>
                <div style={{ position: 'relative' }}>
                  <Mail size={16} color="#64748B" style={{ position: 'absolute', left: 12, top: 12 }} />
                  <input
                    className="fti-input"
                    style={{ paddingLeft: 36 }}
                    type="email"
                    required
                    placeholder="partner@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <label className="fti-label">Password</label>
                <div style={{ position: 'relative' }}>
                  <Lock size={16} color="#64748B" style={{ position: 'absolute', left: 12, top: 12 }} />
                  <input
                    className="fti-input"
                    style={{ paddingLeft: 36 }}
                    type="password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>
              <button type="submit" disabled={busy} className="fti-btn fti-btn-primary">
                {busy ? 'Signing in...' : 'Sign In with Password'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginMethod('otp');
                  setError('');
                }}
                className="fti-btn fti-btn-secondary"
              >
                Use WhatsApp Mobile OTP Instead
              </button>
            </form>
          ) : !otpSent ? (
            <form onSubmit={handleSendOtp} style={{ display: 'grid', gap: 14 }}>
              <div>
                <label className="fti-label">Mobile / WhatsApp Number *</label>
                <div style={{ position: 'relative' }}>
                  <Phone size={16} color="#64748B" style={{ position: 'absolute', left: 12, top: 12 }} />
                  <input
                    className="fti-input"
                    style={{ paddingLeft: 36 }}
                    type="tel"
                    required
                    placeholder="+91 98765 43210"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                  />
                </div>
                <div style={{ fontSize: 12, color: 'var(--fti-muted)', marginTop: 6 }}>
                  We will send a 6-digit verification code to this number on WhatsApp.
                </div>
              </div>

              <button type="submit" disabled={busy} className="fti-btn fti-btn-primary">
                {busy ? 'Sending WhatsApp Code...' : 'Send WhatsApp Verification Code'}
              </button>

              {mode === 'login' && (
                <button
                  type="button"
                  onClick={() => {
                    setLoginMethod('password');
                    setError('');
                  }}
                  className="fti-btn fti-btn-secondary"
                >
                  Sign In with Email &amp; Password
                </button>
              )}
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} style={{ display: 'grid', gap: 14 }}>
              <div>
                <label className="fti-label">6-Digit WhatsApp Code *</label>
                <div style={{ position: 'relative' }}>
                  <KeyRound size={16} color="#64748B" style={{ position: 'absolute', left: 12, top: 12 }} />
                  <input
                    className="fti-input"
                    style={{ paddingLeft: 36, letterSpacing: '0.2em', fontWeight: 700 }}
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    placeholder="123456"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  />
                </div>
              </div>

              <button type="submit" disabled={busy} className="fti-btn fti-btn-brand">
                {busy ? 'Verifying...' : 'Verify Code & Continue'}
              </button>

              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setOtpSent(false);
                    setOtpCode('');
                    setError('');
                    setInfo('');
                  }}
                  className="fti-btn fti-btn-secondary"
                  style={{ flex: 1 }}
                >
                  Change Number
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={(e) => void handleSendOtp(e)}
                  className="fti-btn fti-btn-secondary"
                  style={{ flex: 1 }}
                >
                  Resend Code
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
