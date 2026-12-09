import { useRef, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  KeyRound,
  Landmark,
  Lock,
  Mail,
  MapPin,
  Paperclip,
  Phone,
  Send,
  User,
  X,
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
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [loginMethod, setLoginMethod] = useState<'otp' | 'password'>('otp');

  // Mobile OTP state
  const [phoneInput, setPhoneInput] = useState(initialPhone);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [phoneVerified, setPhoneVerified] = useState(needsBusinessSetup);

  // Email/Password login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Business registration state
  const [legalName, setLegalName] = useState('');
  const [fullName, setFullName] = useState('');
  const [customerType, setCustomerType] = useState<BusinessType>('distributor');
  const [gstin, setGstin] = useState('');
  const [pan, setPan] = useState('');
  const [line1, setLine1] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pincode, setPincode] = useState('');

  // Collapsible sections
  const [addressOpen, setAddressOpen] = useState(needsBusinessSetup);
  const [bankOpen, setBankOpen] = useState(false);
  const [bankHolder, setBankHolder] = useState('');
  const [bankAccount, setBankAccount] = useState('');
  const [bankIfsc, setBankIfsc] = useState('');
  const [bankName, setBankName] = useState('');

  // Uploaded documents (UI state for GST/PAN/Business Proof)
  const docInputRef = useRef<HTMLInputElement | null>(null);
  const [documents, setDocuments] = useState<File[]>([]);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  async function handleSendOtp() {
    setError('');
    setInfo('');
    const normalized = normalizeIndianPhone(phoneInput);
    if (!/^\+91[6-9][0-9]{9}$/.test(normalized)) {
      setError('Enter a valid 10-digit Indian mobile number (e.g. 9876543210).');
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
            ? 'Please wait before requesting another verification code.'
            : otpErr.message || 'Could not send verification code.',
        );
      }
      setPhoneInput(normalized);
      setOtpSent(true);
      setInfo(`6-digit verification code sent to ${normalized}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send OTP.');
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyOtp(isLoginFlow: boolean) {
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
      setPhoneVerified(true);
      setOtpSent(false);
      if (isLoginFlow) {
        onSuccess();
      } else {
        setInfo('Mobile number verified! Complete your business details and submit for verification.');
      }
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

  async function handleSubmitRegistration(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setInfo('');

    const normalized = normalizeIndianPhone(phoneInput);
    if (!/^\+91[6-9][0-9]{9}$/.test(normalized)) {
      setError('Enter a valid 10-digit mobile number.');
      return;
    }

    if (!phoneVerified) {
      setError('Please verify your mobile number using "Get OTP" before submitting.');
      return;
    }

    if (!line1.trim() || !city.trim() || !stateName.trim() || !pincode.trim()) {
      setAddressOpen(true);
      setError('Please fill in your complete Business Address (Street, City, State, and Pincode).');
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
      setError(err instanceof Error ? err.message : 'Unable to submit registration for verification.');
    } finally {
      setBusy(false);
    }
  }

  function handleDocSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length > 0) {
      setDocuments((prev) => [...prev, ...files]);
    }
    e.target.value = '';
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--fti-bg)', display: 'flex', flexDirection: 'column' }}>
      {/* Top Navy Header */}
      <header
        style={{
          background: 'var(--fti-sidebar)',
          color: '#FFFFFF',
          padding: '14px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <img
            src="/logo-transparent.webp"
            alt="FTI Logo"
            style={{ width: 34, height: 34, objectFit: 'contain', background: '#fff', borderRadius: 8, padding: 2 }}
          />
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
            <span style={{ fontSize: 19, fontWeight: 800, letterSpacing: '-0.02em' }}>FTI</span>
            <span style={{ fontSize: 13.5, fontWeight: 500, color: '#CBD5E1' }}>Partner Portal</span>
          </div>
        </div>
      </header>

      {/* Centered Registration / Login Card */}
      <main
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'center',
          padding: '24px 16px 40px',
        }}
      >
        <div
          className="fti-card"
          style={{
            width: '100%',
            maxWidth: 460,
            padding: '24px 20px',
            display: 'grid',
            gap: 16,
          }}
        >
          <div style={{ textAlign: 'center' }}>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: 'var(--fti-ink)' }}>
              Become an FTI Partner
            </h1>
            <p style={{ margin: '6px 0 0', fontSize: 13, color: 'var(--fti-muted)', lineHeight: 1.45 }}>
              List your fastener inventory and receive business orders from FTI.
            </p>
          </div>

          {/* Register / Login Segmented Pill Toggle */}
          {!needsBusinessSetup && (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                background: '#EEF2F7',
                borderRadius: 12,
                padding: 4,
                gap: 4,
              }}
            >
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError('');
                  setInfo('');
                }}
                style={{
                  border: 'none',
                  borderRadius: 9,
                  padding: '9px 12px',
                  fontSize: 14,
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: mode === 'register' ? 'var(--fti-blue)' : 'transparent',
                  color: mode === 'register' ? '#FFFFFF' : 'var(--fti-ink)',
                  transition: 'all 0.15s ease',
                }}
              >
                Register
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError('');
                  setInfo('');
                }}
                style={{
                  border: 'none',
                  borderRadius: 9,
                  padding: '9px 12px',
                  fontSize: 14,
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: mode === 'login' ? 'var(--fti-blue)' : 'transparent',
                  color: mode === 'login' ? '#FFFFFF' : 'var(--fti-ink)',
                  transition: 'all 0.15s ease',
                }}
              >
                Login
              </button>
            </div>
          )}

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

          {info && (
            <div
              style={{
                background: 'var(--fti-blue-light)',
                border: '1px solid var(--fti-blue-border)',
                color: 'var(--fti-blue)',
                padding: '10px 12px',
                borderRadius: 10,
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              {info}
            </div>
          )}

          {mode === 'login' && !needsBusinessSetup ? (
            <div style={{ display: 'grid', gap: 14 }}>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => {
                    setLoginMethod('otp');
                    setError('');
                  }}
                  className="fti-btn"
                  style={{
                    flex: 1,
                    padding: '8px 10px',
                    fontSize: 13,
                    background: loginMethod === 'otp' ? 'var(--fti-blue-light)' : '#F8FAFC',
                    color: loginMethod === 'otp' ? 'var(--fti-blue)' : 'var(--fti-muted)',
                    borderColor: loginMethod === 'otp' ? 'var(--fti-blue-border)' : 'var(--fti-line)',
                  }}
                >
                  <Phone size={14} />
                  Mobile OTP
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLoginMethod('password');
                    setError('');
                  }}
                  className="fti-btn"
                  style={{
                    flex: 1,
                    padding: '8px 10px',
                    fontSize: 13,
                    background: loginMethod === 'password' ? 'var(--fti-blue-light)' : '#F8FAFC',
                    color: loginMethod === 'password' ? 'var(--fti-blue)' : 'var(--fti-muted)',
                    borderColor: loginMethod === 'password' ? 'var(--fti-blue-border)' : 'var(--fti-line)',
                  }}
                >
                  <Mail size={14} />
                  Email &amp; Password
                </button>
              </div>

              {loginMethod === 'otp' ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (otpSent) {
                      void handleVerifyOtp(true);
                    } else {
                      void handleSendOtp();
                    }
                  }}
                  style={{ display: 'grid', gap: 12 }}
                >
                  <div>
                    <label className="fti-label">Mobile Number *</label>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <div style={{ position: 'relative', flex: 1 }}>
                        <Phone size={16} color="#64748B" style={{ position: 'absolute', left: 12, top: 12 }} />
                        <input
                          className="fti-input fti-input-with-icon"
                          placeholder="+91 98765 43210"
                          value={phoneInput}
                          onChange={(e) => setPhoneInput(e.target.value)}
                          required
                        />
                      </div>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleSendOtp()}
                        className="fti-btn fti-btn-primary"
                        style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}
                      >
                        {otpSent ? 'Resend' : 'Get OTP'}
                      </button>
                    </div>
                  </div>

                  {otpSent && (
                    <div>
                      <label className="fti-label">6-Digit OTP *</label>
                      <div style={{ position: 'relative' }}>
                        <KeyRound size={16} color="#64748B" style={{ position: 'absolute', left: 12, top: 12 }} />
                        <input
                          className="fti-input fti-input-with-icon"
                          placeholder="Enter 6-digit OTP"
                          value={otpCode}
                          onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          inputMode="numeric"
                          maxLength={6}
                          required
                        />
                      </div>
                    </div>
                  )}

                  {otpSent && (
                    <button type="submit" disabled={busy} className="fti-btn fti-btn-primary" style={{ width: '100%' }}>
                      {busy ? 'Verifying...' : 'Verify & Login'}
                    </button>
                  )}
                </form>
              ) : (
                <form onSubmit={(e) => void handlePasswordLogin(e)} style={{ display: 'grid', gap: 12 }}>
                  <div>
                    <label className="fti-label">Email Address *</label>
                    <div style={{ position: 'relative' }}>
                      <Mail size={16} color="#64748B" style={{ position: 'absolute', left: 12, top: 12 }} />
                      <input
                        className="fti-input fti-input-with-icon"
                        type="email"
                        placeholder="partner@company.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="fti-label">Password *</label>
                    <div style={{ position: 'relative' }}>
                      <Lock size={16} color="#64748B" style={{ position: 'absolute', left: 12, top: 12 }} />
                      <input
                        className="fti-input fti-input-with-icon"
                        type="password"
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                      />
                    </div>
                  </div>
                  <button type="submit" disabled={busy} className="fti-btn fti-btn-primary" style={{ width: '100%' }}>
                    {busy ? 'Signing in...' : 'Sign In'}
                  </button>
                </form>
              )}
            </div>
          ) : (
            <form onSubmit={(e) => void handleSubmitRegistration(e)} style={{ display: 'grid', gap: 12 }}>
              <div>
                <label className="fti-label">
                  Business Name <span style={{ color: 'var(--fti-red)' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <Building2 size={16} color="#64748B" style={{ position: 'absolute', left: 12, top: 12 }} />
                  <input
                    className="fti-input fti-input-with-icon"
                    placeholder="M/s Kundan Industrial Supplies"
                    value={legalName}
                    onChange={(e) => setLegalName(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="fti-label">
                  Contact Person <span style={{ color: 'var(--fti-red)' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <User size={16} color="#64748B" style={{ position: 'absolute', left: 12, top: 12 }} />
                  <input
                    className="fti-input fti-input-with-icon"
                    placeholder="Rajesh Kumar"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 }}>
                  <label className="fti-label" style={{ marginBottom: 0 }}>
                    Mobile Number <span style={{ color: 'var(--fti-red)' }}>*</span>
                  </label>
                  {phoneVerified && (
                    <span className="fti-badge fti-badge-green" style={{ padding: '2px 8px', fontSize: 11 }}>
                      <CheckCircle2 size={12} /> Verified
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <div style={{ position: 'relative', flex: 1 }}>
                    <Phone size={16} color="#64748B" style={{ position: 'absolute', left: 12, top: 12 }} />
                    <input
                      className="fti-input fti-input-with-icon"
                      placeholder="+91 98765 43210"
                      value={phoneInput}
                      onChange={(e) => {
                        setPhoneInput(e.target.value);
                        if (!needsBusinessSetup) setPhoneVerified(false);
                      }}
                      disabled={needsBusinessSetup}
                      required
                    />
                  </div>
                  {!phoneVerified && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleSendOtp()}
                      className="fti-btn fti-btn-primary"
                      style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}
                    >
                      {otpSent ? 'Resend' : 'Get OTP'}
                    </button>
                  )}
                </div>

                {otpSent && !phoneVerified && (
                  <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                    <input
                      className="fti-input"
                      placeholder="Enter 6-digit OTP"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      inputMode="numeric"
                      maxLength={6}
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleVerifyOtp(false)}
                      className="fti-btn fti-btn-primary"
                      style={{ whiteSpace: 'nowrap' }}
                    >
                      Verify OTP
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="fti-label">Email Address</label>
                <div style={{ position: 'relative' }}>
                  <Mail size={16} color="#64748B" style={{ position: 'absolute', left: 12, top: 12 }} />
                  <input
                    className="fti-input fti-input-with-icon"
                    type="email"
                    placeholder="rajesh@kundansteel.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="fti-label">
                  GSTIN <span style={{ color: 'var(--fti-red)' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <FileText size={16} color="#64748B" style={{ position: 'absolute', left: 12, top: 12 }} />
                  <input
                    className="fti-input fti-input-with-icon"
                    placeholder="03ABCDE1234F1Z5"
                    value={gstin}
                    onChange={(e) => setGstin(e.target.value.toUpperCase())}
                    maxLength={15}
                    required
                  />
                </div>
              </div>

              {/* Collapsible Business Address */}
              <div style={{ border: '1px solid var(--fti-line)', borderRadius: 10, overflow: 'hidden', background: '#FFFFFF' }}>
                <button
                  type="button"
                  onClick={() => setAddressOpen((o) => !o)}
                  style={{
                    width: '100%',
                    padding: '11px 12px',
                    background: 'transparent',
                    border: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    color: 'var(--fti-ink)',
                    fontSize: 13.5,
                    fontWeight: 600,
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <MapPin size={16} color="#64748B" />
                    Business Address <span style={{ color: 'var(--fti-red)' }}>*</span>
                  </span>
                  {addressOpen ? <ChevronUp size={16} color="#64748B" /> : <ChevronDown size={16} color="#64748B" />}
                </button>
                {addressOpen && (
                  <div style={{ padding: '0 12px 12px', display: 'grid', gap: 10, borderTop: '1px solid var(--fti-line)', paddingTop: 10 }}>
                    <div>
                      <label className="fti-label">Business Type</label>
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
                      <label className="fti-label">Street / Industrial Area *</label>
                      <input
                        className="fti-input"
                        placeholder="Plot 42, Focal Point Phase II"
                        value={line1}
                        onChange={(e) => setLine1(e.target.value)}
                      />
                    </div>
                    <div className="fti-form-grid-2">
                      <div>
                        <label className="fti-label">City *</label>
                        <input
                          className="fti-input"
                          placeholder="Ludhiana"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="fti-label">State *</label>
                        <input
                          className="fti-input"
                          placeholder="Punjab"
                          value={stateName}
                          onChange={(e) => setStateName(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="fti-form-grid-2">
                      <div>
                        <label className="fti-label">Pincode *</label>
                        <input
                          className="fti-input"
                          placeholder="141010"
                          value={pincode}
                          onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          maxLength={6}
                        />
                      </div>
                      <div>
                        <label className="fti-label">PAN (Optional)</label>
                        <input
                          className="fti-input"
                          placeholder="ABCDE1234F"
                          value={pan}
                          onChange={(e) => setPan(e.target.value.toUpperCase())}
                          maxLength={10}
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Collapsible Bank Details */}
              <div style={{ border: '1px solid var(--fti-line)', borderRadius: 10, overflow: 'hidden', background: '#FFFFFF' }}>
                <button
                  type="button"
                  onClick={() => setBankOpen((o) => !o)}
                  style={{
                    width: '100%',
                    padding: '11px 12px',
                    background: 'transparent',
                    border: 'none',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    cursor: 'pointer',
                    color: 'var(--fti-ink)',
                    fontSize: 13.5,
                    fontWeight: 600,
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Landmark size={16} color="#64748B" />
                    Bank Details (for settlement)
                  </span>
                  {bankOpen ? <ChevronUp size={16} color="#64748B" /> : <ChevronDown size={16} color="#64748B" />}
                </button>
                {bankOpen && (
                  <div style={{ padding: '10px 12px 12px', display: 'grid', gap: 10, borderTop: '1px solid var(--fti-line)' }}>
                    <div>
                      <label className="fti-label">Account Holder Name</label>
                      <input
                        className="fti-input"
                        placeholder="M/s Kundan Industrial Supplies"
                        value={bankHolder}
                        onChange={(e) => setBankHolder(e.target.value)}
                      />
                    </div>
                    <div className="fti-form-grid-2">
                      <div>
                        <label className="fti-label">Account Number</label>
                        <input
                          className="fti-input"
                          placeholder="123456789012"
                          value={bankAccount}
                          onChange={(e) => setBankAccount(e.target.value)}
                        />
                      </div>
                      <div>
                        <label className="fti-label">IFSC Code</label>
                        <input
                          className="fti-input"
                          placeholder="HDFC0001234"
                          value={bankIfsc}
                          onChange={(e) => setBankIfsc(e.target.value.toUpperCase())}
                        />
                      </div>
                    </div>
                    <div>
                      <label className="fti-label">Bank Name</label>
                      <input
                        className="fti-input"
                        placeholder="HDFC Bank"
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Upload Documents */}
              <div
                onClick={() => docInputRef.current?.click()}
                style={{
                  border: '1px dashed #CBD5E1',
                  borderRadius: 10,
                  padding: '12px 14px',
                  background: '#F8FAFC',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  cursor: 'pointer',
                }}
              >
                <Paperclip size={18} color="#64748B" />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--fti-ink)' }}>
                    Upload Documents <span style={{ color: 'var(--fti-red)' }}>*</span>
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--fti-muted)', marginTop: 2 }}>
                    GST Certificate, PAN, Business Proof (PDF/JPG)
                  </div>
                </div>
                <input
                  ref={docInputRef}
                  type="file"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png"
                  onChange={handleDocSelect}
                  style={{ display: 'none' }}
                />
              </div>

              {documents.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {documents.map((doc, idx) => (
                    <span
                      key={`${doc.name}-${idx}`}
                      className="fti-badge fti-badge-blue"
                      style={{ gap: 6 }}
                    >
                      {doc.name}
                      <button
                        type="button"
                        onClick={() => setDocuments((prev) => prev.filter((_, i) => i !== idx))}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          padding: 0,
                          cursor: 'pointer',
                          color: 'inherit',
                          display: 'inline-flex',
                        }}
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="fti-btn fti-btn-primary"
                style={{ width: '100%', padding: '12px 16px', fontSize: 15, marginTop: 4 }}
              >
                <Send size={16} />
                {busy ? 'Submitting...' : 'Submit for Verification'}
              </button>
            </form>
          )}
        </div>
      </main>

      {/* Semantic SEO Footer for FTI Steels */}
      <footer
        style={{
          borderTop: '1px solid var(--fti-line)',
          background: '#FFFFFF',
          padding: '20px 16px',
          textAlign: 'center',
        }}
      >
        <div style={{ maxWidth: 680, margin: '0 auto', display: 'grid', gap: 6 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--fti-ink)' }}>
            FTI Steels Partner Portal — FieldFast Tech International (FTI)
          </div>
          <p style={{ margin: 0, fontSize: 12, color: 'var(--fti-muted)', lineHeight: 1.55 }}>
            Partner with FTI Steels to supply Mild Steel, Carbon Steel, Alloy Steel, and Stainless Steel
            (SS 304 / SS 316) fasteners including Hex Bolts, Hex Nuts, Allen Screws, Washers, and
            Threaded Rods across India.
          </p>
          <div style={{ fontSize: 12, color: 'var(--fti-muted)' }}>
            Official supplier &amp; stockist portal of{' '}
            <a
              href="https://ftisteels.com/"
              style={{ color: 'var(--fti-blue)', fontWeight: 700, textDecoration: 'underline' }}
            >
              FieldFast Tech International (FTI Steels) — ftisteels.com
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
