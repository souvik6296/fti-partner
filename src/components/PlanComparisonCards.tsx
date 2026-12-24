import { CheckCircle2, Crown, ShieldCheck, Sparkles, XCircle } from 'lucide-react';
import type { ListingTier, PartnerPlanConfig } from '../lib/types';

interface PlanComparisonCardsProps {
  config: PartnerPlanConfig | undefined;
  mode: 'select' | 'upgrade';
  selectedTier?: ListingTier;
  currentTier?: ListingTier;
  isPaidActive?: boolean;
  onSelectTier?: (tier: ListingTier) => void;
  onUpgradeClick?: () => void;
  busy?: boolean;
}

const DEFAULT_FREE_FEATURES = [
  'List Fasteners, Tractor Parts, Rotavator Parts, Roofing Sheets, TMT Bars & Other Industrial Parts',
  'Unlimited SKUs & Bulk Excel inventory upload',
  'Up to 3 product photos per listing',
  'Company name & city visible on FTI Partner Mart',
  'Direct phone & WhatsApp hidden on public Mart',
  'Buyer enquiries routed to FTI Sales Team',
  'Standard placement below Paid Priority suppliers',
  'Upgrade to Priority Paid plan anytime from Profile',
];

const DEFAULT_PAID_FEATURES = [
  'Everything in Free Listing plus full Mart priority',
  'Unlimited product photos per listing',
  'Direct Call & WhatsApp buttons visible to all buyers',
  'Top Priority placement in every selected category when stock is available',
  'Priority Verified Supplier badge on FTI Partner Mart cards',
  'Live buyer View & Direct Contact Click analytics per SKU',
  'Instant activation via secure Razorpay payment',
  'Simple annual renewal from your Partner Profile',
];

function formatDurationLabel(days: number): string {
  if (days >= 360 && days <= 370) return 'per year';
  if (days >= 28 && days <= 31) return 'per month';
  return `for ${days} days`;
}

export function PlanComparisonCards({
  config,
  mode,
  selectedTier = 'free',
  currentTier = 'free',
  isPaidActive = false,
  onSelectTier,
  onUpgradeClick,
  busy = false,
}: PlanComparisonCardsProps) {
  const priceInr = config
    ? Math.round(config.paid_annual_price_paise / 100)
    : 4999;
  const durationDays = config?.paid_duration_days ?? 365;
  const paidName = config?.paid_plan_name || 'Priority Paid Listing';
  const freeFeatures =
    Array.isArray(config?.free_plan_features) && config.free_plan_features.length > 0
      ? config.free_plan_features
      : DEFAULT_FREE_FEATURES;
  const paidFeatures =
    Array.isArray(config?.paid_plan_features) && config.paid_plan_features.length > 0
      ? config.paid_plan_features
      : DEFAULT_PAID_FEATURES;

  const freeSelected = mode === 'select' ? selectedTier === 'free' : !isPaidActive && currentTier === 'free';
  const paidSelected = mode === 'select' ? selectedTier === 'paid' : isPaidActive;

  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
        gap: 12,
      }}
    >
      {/* FREE PLAN CARD */}
      <div
        className="fti-plan-card"
        role={mode === 'select' ? 'button' : undefined}
        tabIndex={mode === 'select' ? 0 : undefined}
        onClick={() => {
          if (mode === 'select' && onSelectTier) onSelectTier('free');
        }}
        onKeyDown={(e) => {
          if (mode === 'select' && onSelectTier && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            onSelectTier('free');
          }
        }}
        style={{
          border: `2px solid ${freeSelected ? 'var(--fti-blue)' : 'var(--fti-line)'}`,
          borderRadius: 14,
          padding: 16,
          background: freeSelected ? '#F8FBFF' : '#FFFFFF',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          cursor: mode === 'select' ? 'pointer' : 'default',
          transition: 'all 0.15s ease',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <ShieldCheck size={18} color="#475569" />
            <span style={{ fontSize: 15, fontWeight: 800, color: 'var(--fti-ink)' }}>
              Free Listing
            </span>
          </div>
          {mode === 'select' ? (
            <span
              className={freeSelected ? 'fti-badge fti-badge-blue fti-pop-in' : 'fti-badge'}
              style={{
                fontSize: 11,
                padding: '2px 8px',
                background: freeSelected ? undefined : '#F1F5F9',
                color: freeSelected ? undefined : 'var(--fti-muted)',
              }}
            >
              {freeSelected && <CheckCircle2 size={12} />}
              {freeSelected ? 'Selected' : 'Choose'}
            </span>
          ) : !isPaidActive ? (
            <span className="fti-badge fti-badge-blue" style={{ fontSize: 11, padding: '2px 8px' }}>
              Current Plan
            </span>
          ) : null}
        </div>

        <div>
          <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--fti-ink)', lineHeight: 1.1 }}>
            ₹0
            <span style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--fti-muted)', marginLeft: 5 }}>
              forever
            </span>
          </div>
          <div style={{ fontSize: 12, color: 'var(--fti-muted)', marginTop: 4 }}>
            Buyers contact FTI Sales Team for enquiries
          </div>
        </div>

        <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 7, fontSize: 12.3 }}>
          {freeFeatures.map((feat) => {
            const isHiddenNote = /hidden|below/i.test(feat);
            return (
              <li key={feat} style={{ display: 'flex', alignItems: 'flex-start', gap: 7, color: 'var(--fti-ink)', lineHeight: 1.38 }}>
                {isHiddenNote ? (
                  <XCircle size={14} color="#94A3B8" style={{ marginTop: 2, flexShrink: 0 }} />
                ) : (
                  <CheckCircle2 size={14} color="#15803D" style={{ marginTop: 2, flexShrink: 0 }} />
                )}
                <span>{feat}</span>
              </li>
            );
          })}
        </ul>
      </div>

      {/* PAID PRIORITY PLAN CARD */}
      <div
        className="fti-plan-card"
        role={mode === 'select' ? 'button' : undefined}
        tabIndex={mode === 'select' ? 0 : undefined}
        onClick={() => {
          if (mode === 'select' && onSelectTier) onSelectTier('paid');
        }}
        onKeyDown={(e) => {
          if (mode === 'select' && onSelectTier && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            onSelectTier('paid');
          }
        }}
        style={{
          position: 'relative',
          border: `2px solid ${paidSelected ? '#0B2241' : 'rgba(21, 101, 216, 0.35)'}`,
          borderRadius: 14,
          padding: 16,
          background: paidSelected
            ? 'linear-gradient(155deg, #0B2241 0%, #143B6E 100%)'
            : 'linear-gradient(155deg, #F0F6FF 0%, #FFFFFF 100%)',
          color: paidSelected ? '#FFFFFF' : 'var(--fti-ink)',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
          cursor: mode === 'select' ? 'pointer' : 'default',
          boxShadow: paidSelected
            ? '0 10px 24px rgba(11, 34, 65, 0.22)'
            : '0 4px 12px rgba(21, 101, 216, 0.08)',
          transition: 'all 0.15s ease',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <Crown size={18} color={paidSelected ? '#FCD34D' : '#D97706'} />
            <span style={{ fontSize: 15, fontWeight: 800 }}>
              {paidName}
            </span>
          </div>
          <span
            className="fti-recommended-badge"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              fontSize: 10.5,
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              padding: '3px 8px',
              borderRadius: 999,
              background: paidSelected ? '#FCD34D' : '#FEF3C7',
              color: '#78350F',
            }}
          >
            {mode === 'select' && paidSelected ? <CheckCircle2 size={11} /> : <Sparkles size={11} />}
            {mode === 'upgrade' && isPaidActive
              ? 'Active'
              : mode === 'select' && paidSelected
                ? 'Selected'
                : 'Recommended'}
          </span>
        </div>

        <div>
          <div style={{ fontSize: 26, fontWeight: 800, lineHeight: 1.1 }}>
            ₹{priceInr.toLocaleString('en-IN')}
            <span
              style={{
                fontSize: 12.5,
                fontWeight: 500,
                color: paidSelected ? '#CBD5E1' : 'var(--fti-muted)',
                marginLeft: 6,
              }}
            >
              {formatDurationLabel(durationDays)}
            </span>
          </div>
          <div
            style={{
              fontSize: 12,
              color: paidSelected ? '#CBD5E1' : 'var(--fti-muted)',
              marginTop: 4,
            }}
          >
            Direct Call &amp; WhatsApp + #1 category priority when in stock
          </div>
        </div>

        <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 7, fontSize: 12.3 }}>
          {paidFeatures.map((feat) => (
            <li
              key={feat}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 7,
                lineHeight: 1.38,
                color: paidSelected ? '#F1F5F9' : 'var(--fti-ink)',
              }}
            >
              <CheckCircle2
                size={14}
                color={paidSelected ? '#4ADE80' : '#15803D'}
                style={{ marginTop: 2, flexShrink: 0 }}
              />
              <span>{feat}</span>
            </li>
          ))}
        </ul>

        {mode === 'upgrade' && onUpgradeClick && (
          <button
            type="button"
            disabled={busy}
            onClick={onUpgradeClick}
            className="fti-btn"
            style={{
              marginTop: 'auto',
              width: '100%',
              background: isPaidActive ? 'rgba(255,255,255,0.16)' : 'var(--fti-blue)',
              color: '#FFFFFF',
              border: isPaidActive ? '1px solid rgba(255,255,255,0.3)' : 'none',
            }}
          >
            <Crown size={15} />
            {busy
              ? 'Opening Checkout...'
              : isPaidActive
                ? `Extend / Renew (₹${priceInr.toLocaleString('en-IN')})`
                : `Upgrade Now — ₹${priceInr.toLocaleString('en-IN')}`}
          </button>
        )}
      </div>
    </div>
  );
}
