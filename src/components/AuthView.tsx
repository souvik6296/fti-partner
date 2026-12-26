import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  Crown,
  Factory,
  FileText,
  KeyRound,
  Landmark,
  Lock,
  Mail,
  MapPin,
  Package,
  Paperclip,
  Phone,
  ShieldCheck,
  Store,
  Truck,
  User,
  Wrench,
  X,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { partnerApi } from '../lib/api';
import { openRazorpayCheckout } from '../lib/razorpay';
import type { BusinessType, ListingTier, PartnerBusiness } from '../lib/types';
import { PlanComparisonCards } from './PlanComparisonCards';

interface AuthViewProps {
  needsBusinessSetup?: boolean;
  initialPhone?: string;
  initialName?: string;
  onSuccess: () => void;
}

const BUSINESS_TYPES: {
  value: BusinessType;
  label: string;
  hint: string;
  icon: typeof Truck;
}[] = [
  { value: 'distributor', label: 'Distributor', hint: 'Bulk stockist', icon: Truck },
  { value: 'manufacturer', label: 'Manufacturer', hint: 'OEM / Factory', icon: Factory },
  { value: 'dealer', label: 'Auth. Dealer', hint: 'Brand dealer', icon: ShieldCheck },
  { value: 'retailer', label: 'Retailer', hint: 'Hardware shop', icon: Store },
  { value: 'industrial_buyer', label: 'Supplier', hint: 'Industrial supply', icon: Wrench },
];

const WIZARD_STEPS = [
  {
    id: 'mobile',
    shortLabel: 'Mobile',
    title: 'Verify your mobile number',
    subtitle: 'Quick 6-digit OTP verification to keep your partner account secure.',
  },
  {
    id: 'business',
    shortLabel: 'Business',
    title: 'Tell us about your business',
    subtitle: 'Share your company name, role, and GSTIN so buyers can trust you.',
  },
  {
    id: 'address',
    shortLabel: 'Address',
    title: 'Where is your warehouse?',
    subtitle: 'We show your city on FTI Partner Mart so nearby buyers find you fast.',
  },
  {
    id: 'extras',
    shortLabel: 'Docs',
    title: 'Bank & documents (optional)',
    subtitle: 'Add settlement details or certificates now, or skip and update anytime.',
  },
  {
    id: 'plan',
    shortLabel: 'Plan',
    title: 'Pick your listing plan',
    subtitle: 'Start free or unlock direct buyer contacts and #1 category priority.',
  },
] as const;

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
const PIN_REGEX = /^[1-9][0-9]{5}$/;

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

function readInitialAuthParams(): {
  mode: 'register' | 'login';
  loginMethod: 'otp' | 'password';
} {
  if (typeof window === 'undefined') return { mode: 'login', loginMethod: 'otp' };
  const params = new URLSearchParams(window.location.search);
  const raw = (params.get('mode') ?? '').trim().toLowerCase();
  if (raw === 'register' || raw === 'signup') return { mode: 'register', loginMethod: 'otp' };
  if (raw === 'email' || raw === 'password') return { mode: 'login', loginMethod: 'password' };
  return { mode: 'login', loginMethod: 'otp' };
}

export function AuthView({
  needsBusinessSetup = false,
  initialPhone = '',
  initialName = '',
  onSuccess,
}: AuthViewProps) {
  const initialParams = readInitialAuthParams();
  const [mode, setMode] = useState<'register' | 'login'>(
    needsBusinessSetup ? 'register' : initialParams.mode,
  );
  const [loginMethod, setLoginMethod] = useState<'otp' | 'password'>(
    initialParams.loginMethod,
  );

  // Wizard step state (skip step 0 when phone is already authenticated)
  const [step, setStep] = useState<number>(needsBusinessSetup ? 1 : 0);
  const [direction, setDirection] = useState<'forward' | 'backward'>('forward');
  const [errorShakeKey, setErrorShakeKey] = useState(0);

  // Plan config for onboarding selector
  const planConfigQuery = useQuery({
    queryKey: ['partner-plan-config'],
    queryFn: () => partnerApi.getPlanConfig(),
    staleTime: 60_000,
    retry: 1,
  });

  const [selectedTier, setSelectedTier] = useState<ListingTier>('free');
  const [pendingPaidBusiness, setPendingPaidBusiness] = useState<PartnerBusiness | null>(null);

  // Mobile OTP state
  const [phoneInput, setPhoneInput] = useState(initialPhone);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [resendUntil, setResendUntil] = useState(0);
  const [nowTs, setNowTs] = useState(() => Date.now());
  const [phoneVerified, setPhoneVerified] = useState(needsBusinessSetup);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);
  useEffect(() => {
    if (!resendUntil) return;
    const timer = window.setInterval(() => setNowTs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [resendUntil]);
  const resendSeconds = Math.max(0, Math.ceil((resendUntil - nowTs) / 1000));

  // Email/Password login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Business registration state
  const [legalName, setLegalName] = useState('');
  const [fullName, setFullName] = useState(initialName);
  const [customerType, setCustomerType] = useState<BusinessType>('distributor');
  const [gstin, setGstin] = useState('');
  const [pan, setPan] = useState('');
  const [line1, setLine1] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pincode, setPincode] = useState('');

  // Optional bank & docs
  const [bankHolder, setBankHolder] = useState('');
  const [bankAccount, setBankAccount] = useState('');
  const [bankIfsc, setBankIfsc] = useState('');
  const [bankName, setBankName] = useState('');
  const docInputRef = useRef<HTMLInputElement | null>(null);
  const [documents, setDocuments] = useState<File[]>([]);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const priceInr = planConfigQuery.data
    ? Math.round(planConfigQuery.data.paid_annual_price_paise / 100)
    : 4999;

  const gstinValid = GSTIN_REGEX.test(gstin.trim());
  const panValid = pan.trim() === '' || PAN_REGEX.test(pan.trim());
  const pinValid = PIN_REGEX.test(pincode.trim());

  const startStepIndex = needsBusinessSetup ? 1 : 0;
  const visibleSteps = WIZARD_STEPS.slice(startStepIndex);
  const displayStepIndex = Math.max(0, step - startStepIndex);
  const progressPct = ((displayStepIndex + 1) / visibleSteps.length) * 100;
  const currentStepMeta = WIZARD_STEPS[step] ?? WIZARD_STEPS[1];

  function showError(msg: string) {
    setError(msg);
    setInfo('');
    setErrorShakeKey((k) => k + 1);
  }

  function goToStep(nextStep: number) {
    if (nextStep < startStepIndex || nextStep >= WIZARD_STEPS.length) return;
    setError('');
    setDirection(nextStep >= step ? 'forward' : 'backward');
    setStep(nextStep);
  }

  function handleOtpBoxChange(index: number, rawVal: string) {
    const digitsOnly = rawVal.replace(/\D/g, '');
    if (digitsOnly.length > 1) {
      const merged = digitsOnly.slice(0, 6);
      setOtpCode(merged);
      const focusIdx = Math.min(5, merged.length - 1);
      otpRefs.current[focusIdx]?.focus();
      return;
    }

    const chars = otpCode.padEnd(6, ' ').split('');
    chars[index] = digitsOnly || ' ';
    const updated = chars.join('').replace(/\s+$/g, '').trimEnd();
    setOtpCode(updated.replace(/\s/g, ''));

    if (digitsOnly && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  }

  function handleOtpKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace' && !otpCode[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  }

  async function handleSendOtp() {
    setError('');
    setInfo('');
    const normalized = normalizeIndianPhone(phoneInput);
    if (!/^\+91[6-9][0-9]{9}$/.test(normalized)) {
      showError('Enter a valid 10-digit Indian mobile number (e.g. 9876543210).');
      return;
    }
    if (resendSeconds > 0) {
      showError(`Please wait ${resendSeconds}s before requesting another code.`);
      return;
    }
    setBusy(true);
    try {
      const { error: otpErr } = await supabase.auth.signInWithOtp({
        phone: normalized,
        options: {
          channel: 'sms',
          shouldCreateUser: mode === 'register',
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
      setOtpCode('');
      setOtpSent(true);
      const sentAt = Date.now();
      setNowTs(sentAt);
      setResendUntil(sentAt + 60_000);
      setInfo(`6-digit WhatsApp verification code sent to ${normalized}.`);
      setTimeout(() => otpRefs.current[0]?.focus(), 80);
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Unable to send OTP.');
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyOtp(isLoginFlow: boolean) {
    setError('');
    setInfo('');
    const normalized = normalizeIndianPhone(phoneInput);
    const token = otpCode.replace(/\D/g, '');
    if (!/^\d{6}$/.test(token)) {
      showError('Enter the complete 6-digit verification code.');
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
        setInfo('Mobile number verified!');
        setTimeout(() => {
          setInfo('');
          goToStep(1);
        }, 480);
      }
    } catch (err) {
      showError(err instanceof Error ? err.message : 'OTP verification failed.');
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
      showError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setBusy(false);
    }
  }

  function validateStepAndAdvance() {
    if (step === 0) {
      if (!phoneVerified) {
        showError('Verify your mobile number with OTP to continue.');
        return;
      }
      goToStep(1);
      return;
    }

    if (step === 1) {
      if (legalName.trim().length < 3 || legalName.trim().length > 200) {
        showError('Enter your registered Business Legal Name (at least 3 characters).');
        return;
      }
      if (fullName.trim().length < 2 || fullName.trim().length > 120) {
        showError('Enter the Contact Person full name.');
        return;
      }
      if (!gstinValid) {
        showError('Enter a valid 15-character GSTIN (e.g. 03ABCDE1234F1Z5).');
        return;
      }
      if (!panValid) {
        showError('Enter a valid 10-character PAN (e.g. ABCDE1234F), or leave it blank.');
        return;
      }
      goToStep(2);
      return;
    }

    if (step === 2) {
      if (line1.trim().length < 5) {
        showError('Enter your Street / Industrial Area address (at least 5 characters).');
        return;
      }
      if (city.trim().length < 2 || stateName.trim().length < 2) {
        showError('Enter both City and State.');
        return;
      }
      if (!pinValid) {
        showError('Enter a valid 6-digit Indian PIN code.');
        return;
      }
      goToStep(3);
      return;
    }

    if (step === 3) {
      goToStep(4);
    }
  }

  async function handleSubmitRegistration() {
    setError('');
    setInfo('');

    const normalized = normalizeIndianPhone(phoneInput);
    if (!/^\+91[6-9][0-9]{9}$/.test(normalized)) {
      goToStep(0);
      showError('Enter a valid 10-digit mobile number.');
      return;
    }
    if (!phoneVerified) {
      goToStep(0);
      showError('Please verify your mobile number using OTP before submitting.');
      return;
    }
    if (legalName.trim().length < 3 || fullName.trim().length < 2 || !gstinValid) {
      goToStep(1);
      showError('Please double-check your business details and GSTIN.');
      return;
    }
    if (line1.trim().length < 5 || city.trim().length < 2 || stateName.trim().length < 2 || !pinValid) {
      goToStep(2);
      showError('Please complete your warehouse address and 6-digit PIN code.');
      return;
    }

    setBusy(true);
    try {
      const registered = await partnerApi.registerBusiness({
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

      if (selectedTier === 'paid') {
        setPendingPaidBusiness(registered);
        setInfo('Business registered! Complete payment below to activate Priority Paid Listing.');
      } else {
        onSuccess();
      }
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Unable to submit registration.');
    } finally {
      setBusy(false);
    }
  }

  async function handleActivatePaidPlan() {
    if (!pendingPaidBusiness) return;
    setError('');
    setInfo('');
    setBusy(true);
    try {
      const order = await partnerApi.createPlanOrder(pendingPaidBusiness.id);
      const paymentResult = await openRazorpayCheckout({
        key_id: order.key_id,
        order_id: order.order_id,
        amount_paise: order.amount_paise,
        currency: order.currency,
        plan_name: order.plan_name,
        business_name: pendingPaidBusiness.legal_name,
        prefill_name: fullName.trim(),
        prefill_phone: phoneInput.trim(),
      });
      await partnerApi.verifyPlanPayment(paymentResult);
      onSuccess();
    } catch (err) {
      showError(err instanceof Error ? err.message : 'Payment could not be completed.');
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

  const businessTypeLabel =
    BUSINESS_TYPES.find((t) => t.value === customerType)?.label ?? customerType;

  return (
    <div style={{ minHeight: '100vh', background: 'var(--fti-bg)', display: 'flex', flexDirection: 'column' }}>
      {/* Top Navy Header */}
      <header
        style={{
          background: 'var(--fti-sidebar)',
          color: '#FFFFFF',
          padding: '13px 20px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 2px 12px rgba(11, 34, 65, 0.14)',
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

      <main
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'center',
          padding: '24px 14px 44px',
        }}
      >
        {pendingPaidBusiness ? (
          /* Post-Registration Razorpay Checkout Card */
          <div
            className="fti-card fti-step-forward"
            style={{
              width: '100%',
              maxWidth: 540,
              padding: '30px 24px',
              display: 'grid',
              gap: 16,
              textAlign: 'center',
            }}
          >
            <div
              className="fti-pop-in"
              style={{
                width: 68,
                height: 68,
                borderRadius: 20,
                background: 'linear-gradient(135deg, #0B2241 0%, #1565D8 100%)',
                display: 'grid',
                placeItems: 'center',
                margin: '0 auto',
                boxShadow: '0 10px 24px rgba(21, 101, 216, 0.28)',
              }}
            >
              <Crown size={32} color="#FCD34D" />
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: 'var(--fti-ink)' }}>
                Activate Priority Paid Listing
              </h1>
              <p style={{ margin: '6px 0 0', fontSize: 13.5, color: 'var(--fti-muted)', lineHeight: 1.5 }}>
                Your business <strong>{pendingPaidBusiness.legal_name}</strong> is registered! Complete your annual plan payment to unlock direct Call &amp; WhatsApp contacts and top category priority.
              </p>
            </div>

            {error && (
              <div
                key={`paid-err-${errorShakeKey}`}
                className="fti-shake"
                style={{
                  background: 'var(--fti-red-light)',
                  border: '1px solid var(--fti-red-border)',
                  color: 'var(--fti-red)',
                  padding: '10px 12px',
                  borderRadius: 10,
                  fontSize: 13,
                  fontWeight: 600,
                  textAlign: 'left',
                }}
              >
                {error}
              </div>
            )}

            {info && (
              <div
                className="fti-pop-in"
                style={{
                  background: 'var(--fti-green-bg)',
                  color: 'var(--fti-green)',
                  padding: '10px 12px',
                  borderRadius: 10,
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                {info}
              </div>
            )}

            <div
              style={{
                background: '#F8FAFC',
                border: '1px solid var(--fti-line)',
                borderRadius: 12,
                padding: 14,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <div style={{ textAlign: 'left' }}>
                <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--fti-ink)' }}>
                  {planConfigQuery.data?.paid_plan_name || 'Priority Paid Listing'}
                </div>
                <div style={{ fontSize: 12, color: 'var(--fti-muted)' }}>
                  Valid for {planConfigQuery.data?.paid_duration_days ?? 365} days · Secured by Razorpay
                </div>
              </div>
              <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--fti-blue)' }}>
                ₹{priceInr.toLocaleString('en-IN')}
              </div>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() => void handleActivatePaidPlan()}
              className="fti-btn fti-btn-primary"
              style={{ width: '100%', padding: '13px 16px', fontSize: 15 }}
            >
              <Crown size={16} />
              {busy ? 'Opening Razorpay Checkout...' : `Pay ₹${priceInr.toLocaleString('en-IN')} & Activate Priority`}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={onSuccess}
              className="fti-btn fti-btn-secondary"
              style={{ width: '100%' }}
            >
              Skip for now — Start on Free &amp; Upgrade Later
            </button>
          </div>
        ) : mode === 'login' && !needsBusinessSetup ? (
          /* Clean Login Card */
          <div
            className="fti-card fti-step-backward"
            style={{
              width: '100%',
              maxWidth: 460,
              padding: '26px 22px',
              display: 'grid',
              gap: 16,
            }}
          >
            <div style={{ textAlign: 'center' }}>
              <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: 'var(--fti-ink)' }}>
                Partner Login
              </h1>
              <p style={{ margin: '6px 0 0', fontSize: 13, color: 'var(--fti-muted)' }}>
                Sign in to manage your FTI Partner Mart inventory &amp; plan.
              </p>
            </div>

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
                  background: 'transparent',
                  color: 'var(--fti-ink)',
                }}
              >
                Register
              </button>
              <button
                type="button"
                onClick={() => setMode('login')}
                style={{
                  border: 'none',
                  borderRadius: 9,
                  padding: '9px 12px',
                  fontSize: 14,
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: 'var(--fti-blue)',
                  color: '#FFFFFF',
                }}
              >
                Login
              </button>
            </div>

            {error && (
              <div
                key={`login-err-${errorShakeKey}`}
                className="fti-shake"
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
                Login with OTP
              </button>
              <button
                type="button"
                onClick={() => {
                  setLoginMethod('password');
                  setOtpSent(false);
                  setOtpCode('');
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
                Login with Email
              </button>
            </div>

            {loginMethod === 'otp' ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (otpSent) void handleVerifyOtp(true);
                  else void handleSendOtp();
                }}
                style={{ display: 'grid', gap: 12 }}
              >
                <div>
                  <label className="fti-label">WhatsApp Mobile Number *</label>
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
                      disabled={busy || resendSeconds > 0}
                      onClick={() => void handleSendOtp()}
                      className="fti-btn fti-btn-primary"
                      style={{ padding: '10px 14px', whiteSpace: 'nowrap' }}
                    >
                      {resendSeconds > 0 ? `Resend (${resendSeconds}s)` : otpSent ? 'Resend' : 'Send OTP'}
                    </button>
                  </div>
                </div>

                {otpSent && (
                  <div className="fti-step-forward" style={{ display: 'grid', gap: 12 }}>
                    <div>
                      <label className="fti-label">6-Digit OTP *</label>
                      <div className="fti-otp-grid">
                        {[0, 1, 2, 3, 4, 5].map((i) => (
                          <input
                            key={i}
                            ref={(el) => {
                              otpRefs.current[i] = el;
                            }}
                            className={`fti-otp-box ${otpCode[i] ? 'filled' : ''}`}
                            inputMode="numeric"
                            maxLength={6}
                            value={otpCode[i] ?? ''}
                            onChange={(e) => handleOtpBoxChange(i, e.target.value)}
                            onKeyDown={(e) => handleOtpKeyDown(i, e)}
                            aria-label={`OTP digit ${i + 1}`}
                          />
                        ))}
                      </div>
                    </div>
                    <button type="submit" disabled={busy} className="fti-btn fti-btn-primary" style={{ width: '100%' }}>
                      <KeyRound size={15} />
                      {busy ? 'Verifying...' : 'Verify & Login'}
                    </button>
                  </div>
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
          /* 5-Step Animated Partner Onboarding Wizard */
          <div
            className="fti-card"
            style={{
              width: '100%',
              maxWidth: step === 4 ? 720 : 560,
              padding: 0,
              overflow: 'hidden',
              transition: 'max-width 320ms cubic-bezier(0.22, 1, 0.36, 1)',
              boxShadow: '0 14px 38px rgba(11, 34, 65, 0.1)',
            }}
          >
            {/* Gradient Animated Banner + Stepper */}
            <div className="fti-wizard-banner">
              <div className="fti-wizard-orb fti-wizard-orb-1" />
              <div className="fti-wizard-orb fti-wizard-orb-2" />

              <div style={{ position: 'relative', zIndex: 2, display: 'grid', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      fontSize: 11,
                      fontWeight: 800,
                      letterSpacing: '0.06em',
                      textTransform: 'uppercase',
                      color: '#FCD34D',
                    }}
                  >
                    <Package size={13} />
                    Step {displayStepIndex + 1} of {visibleSteps.length} · {currentStepMeta.shortLabel}
                  </span>

                  {!needsBusinessSetup && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('login');
                        setError('');
                        setInfo('');
                      }}
                      style={{
                        background: 'rgba(255,255,255,0.14)',
                        border: '1px solid rgba(255,255,255,0.22)',
                        color: '#FFFFFF',
                        borderRadius: 999,
                        padding: '4px 12px',
                        fontSize: 11.5,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Already registered? Login
                    </button>
                  )}
                </div>

                <div className="fti-wizard-progress-track">
                  <div className="fti-wizard-progress-fill" style={{ width: `${progressPct}%` }} />
                </div>

                {/* Step Circles */}
                <div className="fti-stepper" aria-label="Onboarding steps">
                  {visibleSteps.map((s, idx) => {
                    const actualIdx = idx + startStepIndex;
                    const isDone = actualIdx < step;
                    const isActive = actualIdx === step;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        disabled={!isDone}
                        onClick={() => {
                          if (isDone) goToStep(actualIdx);
                        }}
                        className={`fti-step-item ${isActive ? 'active' : ''} ${isDone ? 'done clickable' : ''}`}
                      >
                        <span className="fti-step-node">
                          {isDone ? <Check size={14} strokeWidth={3} /> : idx + 1}
                        </span>
                        <span className="fti-step-label">{s.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Animated Step Body */}
            <div style={{ padding: '24px 22px', display: 'grid', gap: 18 }}>
              <div
                key={`header-${step}`}
                className={direction === 'forward' ? 'fti-step-forward' : 'fti-step-backward'}
              >
                <h1 style={{ margin: 0, fontSize: 21, fontWeight: 800, color: 'var(--fti-ink)' }}>
                  {currentStepMeta.title}
                </h1>
                <p style={{ margin: '5px 0 0', fontSize: 13.5, color: 'var(--fti-muted)', lineHeight: 1.48 }}>
                  {currentStepMeta.subtitle}
                </p>
              </div>

              {error && (
                <div
                  key={`err-${step}-${errorShakeKey}`}
                  className="fti-shake"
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
                  className="fti-pop-in"
                  style={{
                    background: phoneVerified && step === 0 ? 'var(--fti-green-bg)' : 'var(--fti-blue-light)',
                    border: `1px solid ${phoneVerified && step === 0 ? 'rgba(21,128,61,0.22)' : 'var(--fti-blue-border)'}`,
                    color: phoneVerified && step === 0 ? 'var(--fti-green)' : 'var(--fti-blue)',
                    padding: '10px 12px',
                    borderRadius: 10,
                    fontSize: 13,
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  {phoneVerified && step === 0 && <CheckCircle2 size={16} />}
                  <span>{info}</span>
                </div>
              )}

              {/* Step Content */}
              <div
                key={`body-${step}`}
                className={direction === 'forward' ? 'fti-step-forward' : 'fti-step-backward'}
                style={{ display: 'grid', gap: 14 }}
              >
                {/* STEP 0: VERIFY MOBILE */}
                {step === 0 && (
                  <>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                        <label className="fti-label" style={{ marginBottom: 0 }}>
                          Mobile Number <span style={{ color: 'var(--fti-red)' }}>*</span>
                        </label>
                        {phoneVerified && (
                          <span className="fti-badge fti-badge-green fti-pop-in" style={{ padding: '2px 8px', fontSize: 11 }}>
                            <CheckCircle2 size={12} /> Verified
                          </span>
                        )}
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <div style={{ position: 'relative', flex: 1 }}>
                          <Phone size={16} color="#64748B" style={{ position: 'absolute', left: 12, top: 12 }} />
                          <input
                            className="fti-input fti-input-with-icon"
                            placeholder="98765 43210"
                            value={phoneInput}
                            onChange={(e) => {
                              setPhoneInput(e.target.value);
                              setPhoneVerified(false);
                              setOtpSent(false);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                void handleSendOtp();
                              }
                            }}
                            inputMode="tel"
                          />
                        </div>
                        {!phoneVerified && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleSendOtp()}
                            className="fti-btn fti-btn-primary"
                            style={{ padding: '10px 16px', whiteSpace: 'nowrap' }}
                          >
                            {otpSent ? 'Resend' : 'Get OTP'}
                          </button>
                        )}
                      </div>
                    </div>

                    {otpSent && !phoneVerified && (
                      <div className="fti-step-forward" style={{ display: 'grid', gap: 12, paddingTop: 4 }}>
                        <div>
                          <label className="fti-label">Enter 6-Digit Verification Code</label>
                          <div className="fti-otp-grid">
                            {[0, 1, 2, 3, 4, 5].map((i) => (
                              <input
                                key={i}
                                ref={(el) => {
                                  otpRefs.current[i] = el;
                                }}
                                className={`fti-otp-box ${otpCode[i] ? 'filled' : ''}`}
                                inputMode="numeric"
                                maxLength={6}
                                value={otpCode[i] ?? ''}
                                onChange={(e) => handleOtpBoxChange(i, e.target.value)}
                                onKeyDown={(e) => handleOtpKeyDown(i, e)}
                                onKeyUp={(e) => {
                                  if (e.key === 'Enter') void handleVerifyOtp(false);
                                }}
                                aria-label={`OTP digit ${i + 1}`}
                              />
                            ))}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={busy || otpCode.replace(/\D/g, '').length < 6}
                          onClick={() => void handleVerifyOtp(false)}
                          className="fti-btn fti-btn-primary"
                          style={{ width: '100%', padding: '12px 16px' }}
                        >
                          <CheckCircle2 size={16} />
                          {busy ? 'Verifying...' : 'Verify & Continue'}
                        </button>
                      </div>
                    )}

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '12px 14px',
                        borderRadius: 12,
                        background: '#F8FAFC',
                        border: '1px solid var(--fti-line)',
                        fontSize: 12.3,
                        color: 'var(--fti-muted)',
                      }}
                    >
                      <ShieldCheck size={18} color="var(--fti-blue)" style={{ flexShrink: 0 }} />
                      <span>
                        Your number is only shown publicly on FTI Partner Mart if you choose the <strong>Priority Paid</strong> plan.
                      </span>
                    </div>
                  </>
                )}

                {/* STEP 1: BUSINESS INFO */}
                {step === 1 && (
                  <>
                    <div className="fti-form-grid-2">
                      <div>
                        <label className="fti-label">
                          Business Legal Name <span style={{ color: 'var(--fti-red)' }}>*</span>
                        </label>
                        <div style={{ position: 'relative' }}>
                          <Building2 size={16} color="#64748B" style={{ position: 'absolute', left: 12, top: 12 }} />
                          <input
                            className="fti-input fti-input-with-icon"
                            placeholder="M/s Kundan Industrial Supplies"
                            value={legalName}
                            onChange={(e) => setLegalName(e.target.value)}
                            autoFocus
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
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="fti-label">
                        Business Type <span style={{ color: 'var(--fti-red)' }}>*</span>
                      </label>
                      <div className="fti-option-grid">
                        {BUSINESS_TYPES.map((t) => {
                          const Icon = t.icon;
                          const selected = customerType === t.value;
                          return (
                            <button
                              key={t.value}
                              type="button"
                              onClick={() => setCustomerType(t.value)}
                              className={`fti-option-tile ${selected ? 'selected' : ''}`}
                            >
                              <Icon size={17} />
                              <div style={{ display: 'grid', gap: 1 }}>
                                <span style={{ fontWeight: 700, lineHeight: 1.15 }}>{t.label}</span>
                                <span style={{ fontSize: 10.5, opacity: 0.78, fontWeight: 500 }}>{t.hint}</span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="fti-form-grid-2">
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                          <label className="fti-label" style={{ marginBottom: 0 }}>
                            GSTIN <span style={{ color: 'var(--fti-red)' }}>*</span>
                          </label>
                          {gstinValid && (
                            <span className="fti-badge fti-badge-green fti-pop-in" style={{ fontSize: 10.5, padding: '1px 7px' }}>
                              <Check size={11} /> Valid
                            </span>
                          )}
                        </div>
                        <div style={{ position: 'relative' }}>
                          <FileText size={16} color="#64748B" style={{ position: 'absolute', left: 12, top: 12 }} />
                          <input
                            className="fti-input fti-input-with-icon"
                            placeholder="03ABCDE1234F1Z5"
                            value={gstin}
                            onChange={(e) => setGstin(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                            maxLength={15}
                          />
                        </div>
                      </div>

                      <div>
                        <label className="fti-label">Email Address (Optional)</label>
                        <div style={{ position: 'relative' }}>
                          <Mail size={16} color="#64748B" style={{ position: 'absolute', left: 12, top: 12 }} />
                          <input
                            className="fti-input fti-input-with-icon"
                            type="email"
                            placeholder="sales@company.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                        <label className="fti-label" style={{ marginBottom: 0 }}>PAN (Optional)</label>
                        {pan.trim() !== '' && panValid && (
                          <span className="fti-badge fti-badge-green fti-pop-in" style={{ fontSize: 10.5, padding: '1px 7px' }}>
                            <Check size={11} /> Valid
                          </span>
                        )}
                      </div>
                      <input
                        className="fti-input"
                        placeholder="ABCDE1234F"
                        value={pan}
                        onChange={(e) => setPan(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                        maxLength={10}
                      />
                    </div>
                  </>
                )}

                {/* STEP 2: WAREHOUSE ADDRESS */}
                {step === 2 && (
                  <>
                    <div>
                      <label className="fti-label">
                        Street / Industrial Area <span style={{ color: 'var(--fti-red)' }}>*</span>
                      </label>
                      <div style={{ position: 'relative' }}>
                        <MapPin size={16} color="#64748B" style={{ position: 'absolute', left: 12, top: 12 }} />
                        <input
                          className="fti-input fti-input-with-icon"
                          placeholder="Plot 42, Focal Point Phase II"
                          value={line1}
                          onChange={(e) => setLine1(e.target.value)}
                          autoFocus
                        />
                      </div>
                    </div>

                    <div className="fti-form-grid-2">
                      <div>
                        <label className="fti-label">
                          City <span style={{ color: 'var(--fti-red)' }}>*</span>
                        </label>
                        <input
                          className="fti-input"
                          placeholder="Ludhiana"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                        />
                      </div>

                      <div>
                        <label className="fti-label">
                          State <span style={{ color: 'var(--fti-red)' }}>*</span>
                        </label>
                        <input
                          className="fti-input"
                          placeholder="Punjab"
                          value={stateName}
                          onChange={(e) => setStateName(e.target.value)}
                        />
                      </div>
                    </div>

                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                        <label className="fti-label" style={{ marginBottom: 0 }}>
                          PIN Code <span style={{ color: 'var(--fti-red)' }}>*</span>
                        </label>
                        {pinValid && (
                          <span className="fti-badge fti-badge-green fti-pop-in" style={{ fontSize: 10.5, padding: '1px 7px' }}>
                            <Check size={11} /> Valid PIN
                          </span>
                        )}
                      </div>
                      <input
                        className="fti-input"
                        placeholder="141010"
                        inputMode="numeric"
                        value={pincode}
                        onChange={(e) => setPincode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        maxLength={6}
                      />
                    </div>
                  </>
                )}

                {/* STEP 3: BANK & DOCUMENTS (OPTIONAL) */}
                {step === 3 && (
                  <>
                    <div
                      style={{
                        border: '1px solid var(--fti-line)',
                        borderRadius: 14,
                        padding: 15,
                        background: '#FFFFFF',
                        display: 'grid',
                        gap: 11,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, fontWeight: 700, color: 'var(--fti-ink)' }}>
                        <Landmark size={17} color="var(--fti-blue)" />
                        Bank Account Details (for settlements)
                      </div>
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

                    <div
                      role="button"
                      tabIndex={0}
                      className="fti-upload-zone"
                      onClick={() => docInputRef.current?.click()}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          docInputRef.current?.click();
                        }
                      }}
                    >
                      <div
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 12,
                          background: 'var(--fti-blue-light)',
                          display: 'grid',
                          placeItems: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <Paperclip size={20} color="var(--fti-blue)" />
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--fti-ink)' }}>
                          Upload GST, PAN or Business Proof
                        </div>
                        <div style={{ fontSize: 11.8, color: 'var(--fti-muted)', marginTop: 2 }}>
                          Click to attach PDF, JPG or PNG files (optional)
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
                            className="fti-badge fti-badge-blue fti-pop-in"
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
                              aria-label={`Remove ${doc.name}`}
                            >
                              <X size={12} />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </>
                )}

                {/* STEP 4: CHOOSE PLAN & FINISH */}
                {step === 4 && (
                  <>
                    {/* Quick Summary Strip */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: 8,
                        background: '#F8FAFC',
                        border: '1px solid var(--fti-line)',
                        borderRadius: 12,
                        padding: '10px 14px',
                        fontSize: 12.5,
                      }}
                    >
                      <div style={{ display: 'grid', gap: 2 }}>
                        <span style={{ fontWeight: 800, color: 'var(--fti-ink)' }}>
                          {legalName || 'Your Business'} · {businessTypeLabel}
                        </span>
                        <span style={{ color: 'var(--fti-muted)' }}>
                          {[city, stateName, gstin ? `GST: ${gstin}` : ''].filter(Boolean).join(' · ')}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => goToStep(1)}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: 'var(--fti-blue)',
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: 'pointer',
                          padding: '4px 6px',
                        }}
                      >
                        Edit details
                      </button>
                    </div>

                    <PlanComparisonCards
                      config={planConfigQuery.data}
                      mode="select"
                      selectedTier={selectedTier}
                      onSelectTier={setSelectedTier}
                    />
                  </>
                )}
              </div>

              {/* Wizard Footer Actions */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                  paddingTop: 14,
                  borderTop: '1px solid var(--fti-line)',
                  flexWrap: 'wrap',
                }}
              >
                {step > startStepIndex ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => goToStep(step - 1)}
                    className="fti-btn fti-btn-secondary"
                    style={{ padding: '11px 16px' }}
                  >
                    <ArrowLeft size={15} />
                    Back
                  </button>
                ) : (
                  <div />
                )}

                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 'auto' }}>
                  {step === 3 && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => goToStep(4)}
                      className="fti-btn fti-btn-secondary"
                      style={{ padding: '11px 14px' }}
                    >
                      Skip for now
                    </button>
                  )}

                  {step === 0 && phoneVerified && (
                    <button
                      type="button"
                      onClick={() => goToStep(1)}
                      className="fti-btn fti-btn-primary"
                      style={{ padding: '11px 20px' }}
                    >
                      Continue
                      <ArrowRight size={16} />
                    </button>
                  )}

                  {(step === 1 || step === 2 || step === 3) && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={validateStepAndAdvance}
                      className="fti-btn fti-btn-primary"
                      style={{ padding: '11px 20px' }}
                    >
                      Continue
                      <ArrowRight size={16} />
                    </button>
                  )}

                  {step === 4 && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleSubmitRegistration()}
                      className="fti-btn fti-btn-primary"
                      style={{ padding: '12px 20px', fontSize: 14.5 }}
                    >
                      {selectedTier === 'paid' ? <Crown size={16} /> : <CheckCircle2 size={16} />}
                      {busy
                        ? 'Submitting...'
                        : selectedTier === 'paid'
                          ? `Register & Pay ₹${priceInr.toLocaleString('en-IN')}`
                          : 'Register Free (₹0)'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <footer
        style={{
          borderTop: '1px solid var(--fti-line)',
          background: '#FFFFFF',
          padding: '18px 16px',
          textAlign: 'center',
        }}
      >
        <div style={{ maxWidth: 680, margin: '0 auto', display: 'grid', gap: 5 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--fti-ink)' }}>
            FTI Steels Partner Portal — FieldFast Tech International (FTI)
          </div>
          <p style={{ margin: 0, fontSize: 12, color: 'var(--fti-muted)', lineHeight: 1.55 }}>
            List Fasteners, Tractor Parts, Rotavator Parts, Roofing Sheets, TMT Bars &amp; Other Industrial Parts on the FTI Partner Mart.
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
