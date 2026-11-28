import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  Building2,
  Edit3,
  LogOut,
  MapPin,
  Package,
  Phone,
  Search,
  Trash2,
  UserCircle2,
} from 'lucide-react';
import { supabase } from './lib/supabase';
import { partnerApi } from './lib/api';
import type { PartnerListing } from './lib/types';
import { AuthView } from './components/AuthView';
import { ListingFormSection } from './components/ListingFormSection';
import { BulkExcelUploadSection } from './components/BulkExcelUploadSection';
import { ForwardedOrdersSection } from './components/ForwardedOrdersSection';
import { ProfileSection } from './components/ProfileSection';

export function App() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'inventory' | 'orders' | 'profile'>('inventory');
  const [search, setSearch] = useState('');
  const [editingItem, setEditingItem] = useState<PartnerListing | null>(null);
  const [actionError, setActionError] = useState('');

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
        onSuccess={() => {
          void queryClient.invalidateQueries({ queryKey: ['session'] });
          void queryClient.invalidateQueries({ queryKey: ['identity'] });
        }}
      />
    );
  }

  const listings = listingsQuery.data ?? [];
  const activeListings = listings.filter((l) => l.status === 'submitted' && Number(l.quantity) > 0);
  const filteredListings = listings.filter((item) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return [
      item.material,
      item.grade,
      item.specification,
      item.fastener_details?.standard,
      item.fastener_details?.finish,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(q);
  });

  const forwardedOrders = ordersQuery.data ?? [];
  const unreadCount = forwardedOrders.filter((o) => o.status === 'sent').length;

  async function handleWithdraw(item: PartnerListing) {
    setActionError('');
    try {
      await partnerApi.transitionListing(item.id, item.version, 'withdraw');
      if (editingItem?.id === item.id) setEditingItem(null);
      void queryClient.invalidateQueries({ queryKey: ['partner-listings'] });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to remove listing.');
    }
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    queryClient.clear();
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--fti-bg)' }}>
      {/* Top FTI Midnight Header */}
      <header
        style={{
          background: 'var(--fti-sidebar)',
          color: '#FFFFFF',
          borderBottom: '3px solid var(--fti-red)',
          position: 'sticky',
          top: 0,
          zIndex: 20,
        }}
      >
        <div
          style={{
            maxWidth: 1200,
            margin: '0 auto',
            padding: '12px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <img
              src="/logo-transparent.webp"
              alt="FTI Logo"
              style={{ width: 40, height: 40, objectFit: 'contain', background: '#fff', borderRadius: 9, padding: 3 }}
            />
            <div>
              <div style={{ fontSize: 16, fontWeight: 800, letterSpacing: '-0.01em' }}>
                FTI Partner Portal
              </div>
              <div style={{ fontSize: 11.5, color: '#B8CBE4' }}>
                Fastener Supplier &amp; Stockist Network
              </div>
            </div>
          </div>

          <nav className="fti-desktop-nav" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setActiveTab('inventory')}
              className="fti-btn"
              style={{
                background: activeTab === 'inventory' ? 'var(--fti-blue)' : 'rgba(255,255,255,0.08)',
                color: '#FFFFFF',
              }}
            >
              <Package size={16} />
              My Fastener Inventory
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className="fti-btn"
              style={{
                background: activeTab === 'orders' ? 'var(--fti-blue)' : 'rgba(255,255,255,0.08)',
                color: '#FFFFFF',
              }}
            >
              <Bell size={16} />
              Orders &amp; Notifications
              {unreadCount > 0 && (
                <span
                  style={{
                    background: 'var(--fti-red)',
                    color: '#fff',
                    borderRadius: 999,
                    padding: '2px 7px',
                    fontSize: 11,
                    fontWeight: 800,
                  }}
                >
                  {unreadCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className="fti-btn"
              style={{
                background: activeTab === 'profile' ? 'var(--fti-blue)' : 'rgba(255,255,255,0.08)',
                color: '#FFFFFF',
              }}
            >
              <UserCircle2 size={16} />
              Profile
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="fti-btn"
              style={{
                background: 'transparent',
                borderColor: 'rgba(255,255,255,0.2)',
                color: '#E8F0FC',
              }}
            >
              <LogOut size={15} />
              Sign Out
            </button>
          </nav>
        </div>
      </header>

      <main className="fti-main-content" style={{ maxWidth: 1200, width: '100%', margin: '0 auto', padding: '24px 20px 48px', display: 'grid', gap: 20 }}>
        {/* 1. Minimal Business Details at Front */}
        <section
          className="fti-card"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 16,
            background: 'linear-gradient(135deg, #FFFFFF 0%, #F4F8FF 100%)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 12,
                background: 'var(--fti-bg-subtle)',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <Building2 size={24} color="var(--fti-blue)" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h1 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>{business.legal_name}</h1>
                {business.stockist_code && (
                  <span className="fti-badge fti-badge-blue">Code: {business.stockist_code}</span>
                )}
                <span className="fti-badge fti-badge-green">Active Partner</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginTop: 6, fontSize: 13, color: 'var(--fti-muted)' }}>
                {identityQuery.data?.profile?.full_name && (
                  <span>Contact: {identityQuery.data.profile.full_name}</span>
                )}
                {(business.phone || identityQuery.data?.profile?.phone) && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Phone size={13} />
                    {business.phone || identityQuery.data?.profile?.phone}
                  </span>
                )}
                {((business.city || business.addresses?.[0]?.city) ||
                  (business.state || business.addresses?.[0]?.state)) && (
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <MapPin size={13} />
                    {[
                      business.city || business.addresses?.[0]?.city,
                      business.state || business.addresses?.[0]?.state,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </span>
                )}
                {business.gstin && <span>GSTIN: {business.gstin}</span>}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ background: '#FFFFFF', border: '1px solid var(--fti-line)', borderRadius: 10, padding: '8px 14px', textAlign: 'center' }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--fti-muted)', textTransform: 'uppercase' }}>Active SKUs</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--fti-blue)' }}>{activeListings.length}</div>
            </div>
            <div
              onClick={() => setActiveTab('orders')}
              style={{
                background: unreadCount > 0 ? 'var(--fti-red-light)' : '#FFFFFF',
                border: `1px solid ${unreadCount > 0 ? 'var(--fti-red-border)' : 'var(--fti-line)'}`,
                borderRadius: 10,
                padding: '8px 14px',
                textAlign: 'center',
                cursor: 'pointer',
              }}
            >
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--fti-muted)', textTransform: 'uppercase' }}>Forwarded Orders</div>
              <div style={{ fontSize: 20, fontWeight: 800, color: unreadCount > 0 ? 'var(--fti-red)' : 'var(--fti-ink)' }}>
                {forwardedOrders.length}
              </div>
            </div>
          </div>
        </section>

        {activeTab === 'orders' ? (
          <ForwardedOrdersSection
            orders={forwardedOrders}
            loading={ordersQuery.isPending}
            onUpdated={() => {
              void queryClient.invalidateQueries({ queryKey: ['partner-forwarded-orders'] });
            }}
          />
        ) : activeTab === 'profile' && identityQuery.data ? (
          <ProfileSection
            identity={identityQuery.data}
            business={business}
            onSaved={() => {
              void queryClient.invalidateQueries({ queryKey: ['identity'] });
              void queryClient.invalidateQueries({ queryKey: ['partner-listings'] });
            }}
          />
        ) : (
          <>
            {/* 2. Main Listing of Products */}
            <section className="fti-card" style={{ display: 'grid', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Your Listed Fastener Products</h2>
                  <p style={{ margin: '3px 0 0', fontSize: 13, color: 'var(--fti-muted)' }}>
                    All active items below are visible to FTI Admin for order forwarding.
                  </p>
                </div>
                <div style={{ position: 'relative', minWidth: 240 }}>
                  <Search size={15} color="#64748B" style={{ position: 'absolute', left: 11, top: 12 }} />
                  <input
                    className="fti-input"
                    style={{ paddingLeft: 34 }}
                    placeholder="Search item, grade, size..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </div>

              {actionError && (
                <div style={{ color: 'var(--fti-red)', fontSize: 13, fontWeight: 600 }}>{actionError}</div>
              )}

              {listingsQuery.isPending ? (
                <div style={{ padding: 24, textAlign: 'center', color: 'var(--fti-muted)' }}>
                  Loading your fastener inventory...
                </div>
              ) : filteredListings.length === 0 ? (
                <div style={{ padding: 32, textAlign: 'center', background: 'var(--fti-bg)', borderRadius: 10 }}>
                  <div style={{ fontWeight: 700, marginBottom: 4 }}>No fastener listings yet</div>
                  <div style={{ fontSize: 13, color: 'var(--fti-muted)' }}>
                    Use the &ldquo;Add / Change Fastener Listing&rdquo; section below to publish your first product.
                  </div>
                </div>
              ) : (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5 }}>
                    <thead>
                      <tr style={{ background: 'var(--fti-bg)', textAlign: 'left', borderBottom: '1px solid var(--fti-line)' }}>
                        <th style={{ padding: '10px 12px' }}>Fastener Item</th>
                        <th style={{ padding: '10px 12px' }}>Specification</th>
                        <th style={{ padding: '10px 12px' }}>Grade</th>
                        <th style={{ padding: '10px 12px' }}>Available Qty</th>
                        <th style={{ padding: '10px 12px' }}>Rate (INR)</th>
                        <th style={{ padding: '10px 12px' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredListings.map((item) => (
                        <tr key={item.id} style={{ borderBottom: '1px solid var(--fti-line)' }}>
                          <td style={{ padding: '10px 12px', fontWeight: 700 }}>
                            {item.material}
                            {item.fastener_details?.thread && (
                              <span className="fti-badge fti-badge-blue" style={{ marginLeft: 8, fontSize: 10.5 }}>
                                {item.fastener_details.thread}
                              </span>
                            )}
                          </td>
                          <td style={{ padding: '10px 12px', color: 'var(--fti-muted)' }}>{item.specification}</td>
                          <td style={{ padding: '10px 12px' }}>{item.grade}</td>
                          <td style={{ padding: '10px 12px', fontWeight: 700 }}>
                            {item.quantity} {item.uom}
                          </td>
                          <td style={{ padding: '10px 12px', fontWeight: 700, color: 'var(--fti-blue)' }}>
                            ₹{item.asking_price} / {item.price_unit}
                          </td>
                          <td style={{ padding: '10px 12px' }}>
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingItem(item);
                                  document
                                    .getElementById('manage-listing-section')
                                    ?.scrollIntoView({ behavior: 'smooth' });
                                }}
                                className="fti-btn fti-btn-secondary"
                                style={{ padding: '6px 10px', fontSize: 12 }}
                              >
                                <Edit3 size={13} />
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleWithdraw(item)}
                                className="fti-btn fti-btn-secondary"
                                style={{ padding: '6px 10px', fontSize: 12, color: 'var(--fti-red)' }}
                              >
                                <Trash2 size={13} />
                                Remove
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* 3. Section to Add / Change Listings */}
            <ListingFormSection
              businessId={business.id}
              editingItem={editingItem}
              onCancelEdit={() => setEditingItem(null)}
              onSaved={() => {
                setEditingItem(null);
                void queryClient.invalidateQueries({ queryKey: ['partner-listings'] });
              }}
            />

            {/* 4. Bulk Excel Upload & Format Download */}
            <BulkExcelUploadSection
              businessId={business.id}
              onUploaded={() => {
                void queryClient.invalidateQueries({ queryKey: ['partner-listings'] });
              }}
            />
          </>
        )}
      </main>

      {/* Mobile Bottom Mini Tabs */}
      <nav aria-label="Mobile Navigation" className="fti-mobile-bottom-nav">
        <button
          type="button"
          onClick={() => setActiveTab('inventory')}
          className={`fti-mobile-tab ${activeTab === 'inventory' ? 'active' : ''}`}
        >
          <Package size={18} />
          <span>Inventory</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          className={`fti-mobile-tab ${activeTab === 'orders' ? 'active' : ''}`}
        >
          <Bell size={18} />
          <span>Orders</span>
          {unreadCount > 0 && (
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
              {unreadCount}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('profile')}
          className={`fti-mobile-tab ${activeTab === 'profile' ? 'active' : ''}`}
        >
          <UserCircle2 size={18} />
          <span>Profile</span>
        </button>
      </nav>
    </div>
  );
}

export default App;
