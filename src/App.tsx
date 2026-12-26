import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  Box,
  CheckCircle2,
  Clock,
  Crown,
  Eye,
  FileSpreadsheet,
  Home,
  LogOut,
  Package,
  PhoneCall,
  Plus,
  ShoppingCart,
  User,
} from 'lucide-react';
import { supabase } from './lib/supabase';
import { partnerApi } from './lib/api';
import { isBusinessPaidActive, type PartnerListing } from './lib/types';
import { AuthView } from './components/AuthView';
import { ListingFormSection } from './components/ListingFormSection';
import { InventorySection } from './components/InventorySection';
import { ForwardedOrdersSection } from './components/ForwardedOrdersSection';
import { ProfileSection } from './components/ProfileSection';

type ActiveTab = 'dashboard' | 'inventory' | 'orders' | 'profile';
type InventoryFilter = 'all' | 'in_stock' | 'low_stock';

const LOW_STOCK_THRESHOLD = 1000;

export function App() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [inventoryFilter, setInventoryFilter] = useState<InventoryFilter>('all');
  const [showAddForm, setShowAddForm] = useState(false);
  const [showBulkUpload, setShowBulkUpload] = useState(false);
  const [editingItem, setEditingItem] = useState<PartnerListing | null>(null);

  const sessionQuery = useQuery({
    queryKey: ['session'],
    queryFn: async () => {
      const { data } = await supabase.auth.getSession();
      return data.session;
    },
  });

  const session = sessionQuery.data;

  const identityQuery = useQuery({
    queryKey: ['identity', session?.user.id],
    queryFn: () => partnerApi.getIdentity(),
    enabled: !!session,
    retry: false,
  });

  const business =
    identityQuery.data?.businesses.find((b) => b.verification_status === 'verified') ??
    identityQuery.data?.businesses[0] ??
    null;

  const isVerified = business?.verification_status === 'verified';
  const isPaidPartner = isBusinessPaidActive(business);

  const listingsQuery = useQuery({
    queryKey: ['partner-listings', session?.user.id],
    queryFn: () => partnerApi.myListings(),
    enabled: !!session && !!business,
  });

  const ordersQuery = useQuery({
    queryKey: ['partner-forwarded-orders', session?.user.id],
    queryFn: () => partnerApi.forwardedOrders('all'),
    enabled: !!session && !!business,
    refetchInterval: 30_000,
  });

  if (sessionQuery.isPending) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: 'var(--fti-muted)' }}>
        Loading FTI Partner Portal...
      </div>
    );
  }

  if (!session) {
    return (
      <AuthView
        onSuccess={() => {
          void queryClient.invalidateQueries({ queryKey: ['session'] });
        }}
      />
    );
  }

  if (identityQuery.isPending) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: 'var(--fti-muted)' }}>
        Loading business profile...
      </div>
    );
  }

  if (identityQuery.isError) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, background: 'var(--fti-bg)' }}>
        <div className="fti-card" style={{ maxWidth: 460, width: '100%', display: 'grid', gap: 12 }}>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: 'var(--fti-red)' }}>
            Unable to load account profile
          </h2>
          <p style={{ margin: 0, fontSize: 13.5, color: 'var(--fti-muted)' }}>
            {identityQuery.error instanceof Error
              ? identityQuery.error.message
              : 'An error occurred while loading your business profile.'}
          </p>
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              type="button"
              onClick={() => void identityQuery.refetch()}
              className="fti-btn fti-btn-primary"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={() => void supabase.auth.signOut().then(() => queryClient.clear())}
              className="fti-btn fti-btn-secondary"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!business) {
    const verifiedPhone = session.user.phone
      ? `+${session.user.phone.replace(/^\+/, '')}`
      : '';
    return (
      <AuthView
        needsBusinessSetup
        initialPhone={verifiedPhone}
        initialName={identityQuery.data?.profile?.full_name || ''}
        onSuccess={() => {
          void queryClient.invalidateQueries({ queryKey: ['session'] });
          void queryClient.invalidateQueries({ queryKey: ['identity'] });
        }}
      />
    );
  }

  const listings = listingsQuery.data ?? [];
  const lowStockListings = listings.filter((l) => l.in_stock !== false && Number(l.quantity) < LOW_STOCK_THRESHOLD);
  const totalMartViews = listings.reduce((sum, l) => sum + (Number(l.view_count) || 0), 0);
  const totalContactClicks = listings.reduce((sum, l) => sum + (Number(l.contact_click_count) || 0), 0);

  const forwardedOrders = ordersQuery.data ?? [];
  const pendingOrdersCount = forwardedOrders.filter(
    (o) => o.status === 'sent' || o.status === 'viewed',
  ).length;

  const defaultLocation = [
    business.city || business.addresses?.[0]?.city,
    business.state || business.addresses?.[0]?.state,
  ]
    .filter(Boolean)
    .join(', ');

  async function handleWithdraw(item: PartnerListing) {
    await partnerApi.transitionListing(item.id, item.version, 'withdraw');
    if (editingItem?.id === item.id) {
      setEditingItem(null);
      setShowAddForm(false);
    }
    void queryClient.invalidateQueries({ queryKey: ['partner-listings'] });
  }

  async function handleToggleStock(item: PartnerListing) {
    await partnerApi.toggleStock(item.id, !(item.in_stock !== false));
    void queryClient.invalidateQueries({ queryKey: ['partner-listings'] });
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    queryClient.clear();
  }

  function openAddInventory() {
    if (!isVerified) return;
    setEditingItem(null);
    setShowBulkUpload(false);
    setShowAddForm(true);
    setActiveTab('inventory');
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--fti-bg)' }}>
      {/* Top Navy Header */}
      <header
        style={{
          background: 'var(--fti-sidebar)',
          color: '#FFFFFF',
          position: 'sticky',
          top: 0,
          zIndex: 20,
          boxShadow: '0 2px 10px rgba(11, 34, 65, 0.16)',
        }}
      >
        <div
          style={{
            maxWidth: 1080,
            margin: '0 auto',
            padding: '12px 18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <div
            onClick={() => {
              setActiveTab('dashboard');
              setShowAddForm(false);
            }}
            style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}
          >
            <img
              src="/logo-transparent.webp"
              alt="FTI Logo"
              style={{ width: 34, height: 34, objectFit: 'contain', background: '#fff', borderRadius: 8, padding: 2 }}
            />
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
              <span style={{ fontSize: 18, fontWeight: 800, letterSpacing: '-0.02em' }}>FTI</span>
              <span style={{ fontSize: 13, fontWeight: 500, color: '#CBD5E1' }}>Partner Portal</span>
            </div>
          </div>

          {/* Desktop Navigation */}
          <nav className="fti-desktop-nav" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {(
              [
                { id: 'dashboard', label: 'Dashboard', icon: Home },
                { id: 'inventory', label: 'Inventory', icon: Box },
                { id: 'orders', label: 'Orders', icon: ShoppingCart, badge: pendingOrdersCount },
                { id: 'profile', label: 'Profile', icon: User },
              ] as const
            ).map((nav) => {
              const Icon = nav.icon;
              const isActive = activeTab === nav.id;
              return (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(nav.id);
                    if (nav.id !== 'inventory') setShowAddForm(false);
                  }}
                  className="fti-btn"
                  style={{
                    padding: '8px 13px',
                    fontSize: 13,
                    background: isActive ? 'var(--fti-blue)' : 'rgba(255,255,255,0.08)',
                    color: '#FFFFFF',
                  }}
                >
                  <Icon size={15} />
                  {nav.label}
                  {'badge' in nav && nav.badge > 0 && (
                    <span
                      style={{
                        background: 'var(--fti-red)',
                        color: '#fff',
                        borderRadius: 999,
                        padding: '1px 6px',
                        fontSize: 11,
                        fontWeight: 800,
                      }}
                    >
                      {nav.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Notification Bell + Sign Out */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              aria-label="Order Notifications"
              style={{
                position: 'relative',
                background: 'rgba(255,255,255,0.1)',
                border: 'none',
                borderRadius: 9,
                width: 36,
                height: 36,
                display: 'grid',
                placeItems: 'center',
                color: '#FFFFFF',
                cursor: 'pointer',
              }}
            >
              <Bell size={18} />
              {pendingOrdersCount > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: 4,
                    right: 5,
                    width: 8,
                    height: 8,
                    borderRadius: '50%',
                    background: '#EF4444',
                  }}
                />
              )}
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="fti-btn"
              style={{
                padding: '7px 12px',
                fontSize: 12.5,
                background: 'transparent',
                borderColor: 'rgba(255,255,255,0.22)',
                color: '#E2E8F0',
              }}
            >
              <LogOut size={14} />
              <span className="fti-desktop-nav">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main
        className="fti-main-content"
        style={{
          maxWidth: 1080,
          width: '100%',
          margin: '0 auto',
          padding: '20px 18px 48px',
          display: 'grid',
          gap: 16,
        }}
      >
        {activeTab === 'dashboard' && (
          <>
            {/* Welcome + Status Pill */}
            <section
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 10,
              }}
            >
              <div>
                <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: 'var(--fti-ink)' }}>
                  Welcome, {business.legal_name}
                </h1>
                <div style={{ fontSize: 12.5, color: 'var(--fti-muted)', marginTop: 2 }}>
                  Partner ID: {business.stockist_code || 'Pending Assignment'}
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                {isPaidPartner ? (
                  <button
                    type="button"
                    onClick={() => setActiveTab('profile')}
                    className="fti-badge"
                    style={{
                      background: '#FEF3C7',
                      color: '#92400E',
                      border: '1px solid rgba(217,119,6,0.35)',
                      padding: '6px 12px',
                      fontSize: 12.5,
                      cursor: 'pointer',
                    }}
                  >
                    <Crown size={14} />
                    Priority Paid Partner
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveTab('profile')}
                    className="fti-badge fti-badge-blue"
                    style={{ padding: '6px 12px', fontSize: 12.5, cursor: 'pointer' }}
                  >
                    <Crown size={13} />
                    Free Plan · Upgrade
                  </button>
                )}

                {isVerified ? (
                  <span className="fti-badge fti-badge-green" style={{ padding: '6px 12px', fontSize: 12.5 }}>
                    <CheckCircle2 size={14} />
                    Verified Partner
                  </span>
                ) : (
                  <span className="fti-badge fti-badge-amber" style={{ padding: '6px 12px', fontSize: 12.5 }}>
                    <Clock size={14} />
                    Under Process
                  </span>
                )}
              </div>
            </section>

            {/* Navy Hero Banner */}
            <section
              style={{
                background: 'linear-gradient(135deg, #0B2241 0%, #143B6E 100%)',
                color: '#FFFFFF',
                borderRadius: 16,
                padding: '20px 22px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 16,
                boxShadow: '0 6px 20px rgba(11, 34, 65, 0.16)',
              }}
            >
              <div style={{ maxWidth: 460 }}>
                <div style={{ fontSize: 19, fontWeight: 800, lineHeight: 1.3 }}>
                  List Multi-Category Stock. Reach Buyers on FTI Mart.
                </div>
                <div style={{ fontSize: 13, color: '#CBD5E1', marginTop: 6 }}>
                  {isPaidPartner
                    ? 'Priority Paid active — your direct Call & WhatsApp appear at the top of every in-stock category.'
                    : isVerified
                      ? 'List Fasteners, Tractor Parts, Rotavator Parts, Roofing Sheets, TMT Bars & Other Parts. Upgrade anytime for direct buyer contact & #1 priority.'
                      : 'Your verification is currently under process. Inventory tools will unlock once approved.'}
                </div>
                {isVerified && (
                  <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={openAddInventory}
                      className="fti-btn fti-btn-primary"
                      style={{ padding: '8px 14px', fontSize: 13 }}
                    >
                      <Plus size={15} />
                      Add Product
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddForm(false);
                        setShowBulkUpload(true);
                        setActiveTab('inventory');
                      }}
                      className="fti-btn"
                      style={{
                        padding: '8px 14px',
                        fontSize: 13,
                        background: 'rgba(255,255,255,0.14)',
                        color: '#FFFFFF',
                      }}
                    >
                      <FileSpreadsheet size={15} />
                      Bulk Excel Upload
                    </button>
                    {!isPaidPartner && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('profile')}
                        className="fti-btn"
                        style={{
                          padding: '8px 14px',
                          fontSize: 13,
                          background: '#FCD34D',
                          color: '#78350F',
                        }}
                      >
                        <Crown size={15} />
                        Upgrade to Priority
                      </button>
                    )}
                  </div>
                )}
              </div>
              <div
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 16,
                  background: 'rgba(255,255,255,0.1)',
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                <Package size={32} color="#93C5FD" />
              </div>
            </section>

            {/* Under Process Banner when NOT verified */}
            {!isVerified && (
              <section
                className="fti-card"
                style={{
                  background: 'var(--fti-amber-bg)',
                  borderColor: 'rgba(180, 83, 9, 0.25)',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 12,
                }}
              >
                <Clock size={20} color="var(--fti-amber)" style={{ marginTop: 2, flexShrink: 0 }} />
                <div>
                  <div style={{ fontSize: 14.5, fontWeight: 800, color: 'var(--fti-amber)' }}>
                    Partner Verification Under Process
                  </div>
                  <div style={{ fontSize: 13, color: '#78350F', marginTop: 4, lineHeight: 1.45 }}>
                    Thank you for submitting your business details and documents. Our FTI verification team is reviewing your application. Once your status becomes <strong>Verified Partner</strong>, all options to add inventory and upload stock will open up here.
                  </div>
                </div>
              </section>
            )}

            {/* 4 Stat Cards */}
            <section className="fti-stat-grid">
              <div className="fti-card" style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 12 }}>
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 10,
                    background: 'var(--fti-blue-light)',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Box size={20} color="var(--fti-blue)" />
                </div>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--fti-muted)' }}>Total SKUs</div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--fti-ink)' }}>{listings.length}</div>
                </div>
              </div>

              <div className="fti-card" style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 12 }}>
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 10,
                    background: 'var(--fti-green-bg)',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Eye size={20} color="var(--fti-green)" />
                </div>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--fti-muted)' }}>Mart Views</div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--fti-ink)' }}>
                    {totalMartViews.toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              <div className="fti-card" style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 12 }}>
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 10,
                    background: isPaidPartner ? '#FEF3C7' : '#F1F5F9',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <PhoneCall size={20} color={isPaidPartner ? '#B45309' : '#64748B'} />
                </div>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--fti-muted)' }}>
                    {isPaidPartner ? 'Contact Clicks' : 'Direct Contact'}
                  </div>
                  <div style={{ fontSize: isPaidPartner ? 20 : 13.5, fontWeight: 800, color: isPaidPartner ? 'var(--fti-ink)' : 'var(--fti-muted)' }}>
                    {isPaidPartner ? totalContactClicks.toLocaleString('en-IN') : 'Paid Plan'}
                  </div>
                </div>
              </div>

              <div
                onClick={() => setActiveTab('orders')}
                className="fti-card"
                style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer' }}
              >
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 10,
                    background: 'var(--fti-blue-light)',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <ShoppingCart size={20} color="var(--fti-blue)" />
                </div>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--fti-muted)' }}>Pending Orders</div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--fti-ink)' }}>
                    {pendingOrdersCount}
                  </div>
                </div>
              </div>
            </section>

            {/* Stock Alerts + Recent Activity */}
            <div className="fti-form-grid-2">
              <section className="fti-card" style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>Stock Alerts</h2>
                  <button
                    type="button"
                    onClick={() => {
                      setInventoryFilter('low_stock');
                      setActiveTab('inventory');
                    }}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--fti-blue)',
                      fontSize: 12.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    View All
                  </button>
                </div>

                {lowStockListings.length === 0 ? (
                  <div style={{ fontSize: 13, color: 'var(--fti-muted)', padding: '10px 0' }}>
                    {listings.length === 0
                      ? 'No stock alerts yet.'
                      : 'All listed SKUs are well stocked.'}
                  </div>
                ) : (
                  <div style={{ display: 'grid', gap: 10 }}>
                    {lowStockListings.slice(0, 3).map((item) => (
                      <div
                        key={item.id}
                        style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13 }}
                      >
                        <span
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            background: Number(item.quantity) <= 200 ? 'var(--fti-red)' : '#F59E0B',
                            flexShrink: 0,
                          }}
                        />
                        <span style={{ color: 'var(--fti-ink)', fontWeight: 600 }}>
                          {item.material} — Low stock ({item.quantity} {item.uom} left)
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="fti-card" style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h2 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>Recent Activity</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    style={{
                      background: 'transparent',
                      border: 'none',
                      color: 'var(--fti-blue)',
                      fontSize: 12.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    View All
                  </button>
                </div>

                <div style={{ display: 'grid', gap: 10, fontSize: 13 }}>
                  {forwardedOrders.slice(0, 2).map((ord) => (
                    <div
                      key={ord.id}
                      style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                        <ShoppingCart size={14} color="var(--fti-blue)" />
                        Order request #{ord.reference_code}
                      </span>
                      <span style={{ fontSize: 11.5, color: 'var(--fti-muted)' }}>
                        {new Date(ord.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                      </span>
                    </div>
                  ))}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
                      {isVerified ? (
                        <CheckCircle2 size={14} color="var(--fti-green)" />
                      ) : (
                        <Clock size={14} color="var(--fti-amber)" />
                      )}
                      {isVerified ? 'Profile verified by FTI' : 'Verification submitted — Under Process'}
                    </span>
                  </div>
                </div>
              </section>
            </div>
          </>
        )}

        {activeTab === 'inventory' && (
          <>
            {isVerified && showAddForm ? (
              <ListingFormSection
                businessId={business.id}
                isPaidPartner={isPaidPartner}
                defaultLocation={defaultLocation}
                editingItem={editingItem}
                onCancelEdit={() => {
                  setEditingItem(null);
                  setShowAddForm(false);
                }}
                onSaved={() => {
                  setEditingItem(null);
                  setShowAddForm(false);
                  void queryClient.invalidateQueries({ queryKey: ['partner-listings'] });
                }}
                onOpenUpgrade={() => {
                  setShowAddForm(false);
                  setActiveTab('profile');
                }}
              />
            ) : (
              <InventorySection
                businessId={business.id}
                listings={listings}
                loading={listingsQuery.isPending}
                isVerified={isVerified}
                isPaidPartner={isPaidPartner}
                initialFilter={inventoryFilter}
                initialShowBulk={showBulkUpload}
                onAddNew={openAddInventory}
                onEditItem={(item) => {
                  setEditingItem(item);
                  setShowAddForm(true);
                }}
                onWithdrawItem={handleWithdraw}
                onToggleStock={handleToggleStock}
                onBulkUploaded={() => {
                  void queryClient.invalidateQueries({ queryKey: ['partner-listings'] });
                }}
              />
            )}
          </>
        )}

        {activeTab === 'orders' && (
          <ForwardedOrdersSection
            orders={forwardedOrders}
            loading={ordersQuery.isPending}
            isVerified={isVerified}
            onUpdated={() => {
              void queryClient.invalidateQueries({ queryKey: ['partner-forwarded-orders'] });
            }}
          />
        )}

        {activeTab === 'profile' && identityQuery.data && (
          <ProfileSection
            identity={identityQuery.data}
            business={business}
            onSaved={() => {
              void queryClient.invalidateQueries({ queryKey: ['identity'] });
              void queryClient.invalidateQueries({ queryKey: ['partner-listings'] });
            }}
          />
        )}
      </main>

      {/* Mobile 4-Tab Bottom Navigation */}
      <nav aria-label="Mobile Navigation" className="fti-mobile-bottom-nav">
        <button
          type="button"
          onClick={() => {
            setActiveTab('dashboard');
            setShowAddForm(false);
          }}
          className={`fti-mobile-tab ${activeTab === 'dashboard' ? 'active' : ''}`}
        >
          <Home size={19} />
          <span>Dashboard</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('inventory')}
          className={`fti-mobile-tab ${activeTab === 'inventory' ? 'active' : ''}`}
        >
          <Box size={19} />
          <span>Inventory</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab('orders');
            setShowAddForm(false);
          }}
          className={`fti-mobile-tab ${activeTab === 'orders' ? 'active' : ''}`}
        >
          <ShoppingCart size={19} />
          <span>Orders</span>
          {pendingOrdersCount > 0 && (
            <span
              style={{
                position: 'absolute',
                top: 3,
                right: '24%',
                background: 'var(--fti-red)',
                color: '#fff',
                borderRadius: 999,
                padding: '1px 5px',
                fontSize: 10,
                fontWeight: 800,
              }}
            >
              {pendingOrdersCount}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => {
            setActiveTab('profile');
            setShowAddForm(false);
          }}
          className={`fti-mobile-tab ${activeTab === 'profile' ? 'active' : ''}`}
        >
          <User size={19} />
          <span>Profile</span>
        </button>
      </nav>
    </div>
  );
}

export default App;
