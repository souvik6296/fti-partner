import { useState } from 'react';
import {
  AlertTriangle,
  Box,
  Clock,
  Edit3,
  Eye,
  FileSpreadsheet,
  LayoutGrid,
  Layers,
  List,
  MoreVertical,
  Package,
  PhoneCall,
  Plus,
  Search,
  ToggleLeft,
  ToggleRight,
  Trash2,
  X,
} from 'lucide-react';
import { getCategoryMeta, LISTING_CATEGORIES } from '../lib/categories';
import { getListingFallbackImage, getListingPhotoUrl } from '../lib/storage';
import type { ListingCategory, PartnerListing } from '../lib/types';
import { BulkExcelUploadSection } from './BulkExcelUploadSection';

type InventoryFilter = 'all' | 'in_stock' | 'low_stock' | 'out_of_stock';
type ViewMode = 'grid' | 'list';

interface InventorySectionProps {
  businessId: string;
  listings: PartnerListing[];
  loading: boolean;
  isVerified: boolean;
  isPaidPartner: boolean;
  initialFilter?: InventoryFilter;
  initialShowBulk?: boolean;
  onAddNew: () => void;
  onEditItem: (item: PartnerListing) => void;
  onWithdrawItem: (item: PartnerListing) => Promise<void>;
  onToggleStock: (item: PartnerListing) => Promise<void>;
  onBulkUploaded: () => void;
}

const LOW_STOCK_THRESHOLD = 1000;

function getStockPercent(qty: number, inStock: boolean): number {
  if (!inStock || qty <= 0) return 0;
  return Math.min(100, Math.max(8, Math.round((qty / 5000) * 100)));
}

export function InventorySection({
  businessId,
  listings,
  loading,
  isVerified,
  isPaidPartner,
  initialFilter = 'all',
  initialShowBulk = false,
  onAddNew,
  onEditItem,
  onWithdrawItem,
  onToggleStock,
  onBulkUploaded,
}: InventorySectionProps) {
  const [filter, setFilter] = useState<InventoryFilter>(initialFilter);
  const [categoryFilter, setCategoryFilter] = useState<'all' | ListingCategory>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [search, setSearch] = useState('');
  const [showBulk, setShowBulk] = useState(initialShowBulk);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<PartnerListing | null>(null);
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const inStockCount = listings.filter((l) => l.in_stock !== false && Number(l.quantity) >= LOW_STOCK_THRESHOLD).length;
  const lowStockCount = listings.filter((l) => l.in_stock !== false && Number(l.quantity) < LOW_STOCK_THRESHOLD).length;
  const outOfStockCount = listings.filter((l) => l.in_stock === false || Number(l.quantity) <= 0).length;
  const totalUnits = listings.reduce((sum, l) => sum + (Number(l.quantity) || 0), 0);

  const categoryCounts = listings.reduce<Record<string, number>>((acc, item) => {
    const cat = item.category || 'fastener';
    acc[cat] = (acc[cat] ?? 0) + 1;
    return acc;
  }, {});

  const filtered = listings
    .filter((item) => {
      if (categoryFilter === 'all') return true;
      return (item.category || 'fastener') === categoryFilter;
    })
    .filter((item) => {
      const available = item.in_stock !== false && Number(item.quantity) > 0;
      if (filter === 'in_stock') return available && Number(item.quantity) >= LOW_STOCK_THRESHOLD;
      if (filter === 'low_stock') return available && Number(item.quantity) < LOW_STOCK_THRESHOLD;
      if (filter === 'out_of_stock') return !available;
      return true;
    })
    .filter((item) => {
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return [
        item.material,
        item.grade,
        item.specification,
        item.category,
        item.fastener_details?.item_name,
        item.fastener_details?.standard,
        item.product_details?.brand,
        item.product_details?.compatible_brands,
        item.product_details?.part_number,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });

  async function handleRemove(item: PartnerListing) {
    setActionError('');
    setBusyId(item.id);
    setOpenMenuId(null);
    try {
      await onWithdrawItem(item);
      if (selectedItem?.id === item.id) setSelectedItem(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to remove listing.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleToggle(item: PartnerListing) {
    setActionError('');
    setBusyId(item.id);
    try {
      await onToggleStock(item);
      if (selectedItem?.id === item.id) {
        setSelectedItem({ ...item, in_stock: !(item.in_stock !== false) });
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update stock status.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div style={{ display: 'grid', gap: 16 }}>
      {/* Top Header Card */}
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
          <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800, color: 'var(--fti-ink)' }}>
            Partner Mart Inventory
          </h2>
          <p style={{ margin: '3px 0 0', fontSize: 12.5, color: 'var(--fti-muted)' }}>
            Manage Fasteners, Tractor Parts, Rotavator Parts, Roofing Sheet, TMT Bar &amp; Other Parts
          </p>
        </div>

        {isVerified && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setShowBulk((v) => !v)}
              className="fti-btn fti-btn-secondary"
              style={{ padding: '9px 13px', fontSize: 13 }}
            >
              <FileSpreadsheet size={15} />
              {showBulk ? 'Close Bulk Import' : 'Bulk Import'}
            </button>
            <button
              type="button"
              onClick={onAddNew}
              className="fti-btn fti-btn-primary"
              style={{ padding: '9px 15px', fontSize: 13 }}
            >
              <Plus size={15} />
              Add Product
            </button>
          </div>
        )}
      </section>

      {!isVerified && (
        <section
          className="fti-card"
          style={{
            background: 'var(--fti-amber-bg)',
            borderColor: 'rgba(180, 83, 9, 0.25)',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '14px 16px',
          }}
        >
          <Clock size={18} color="var(--fti-amber)" style={{ flexShrink: 0 }} />
          <div style={{ fontSize: 13, color: '#78350F', lineHeight: 1.45 }}>
            Your partner verification is <strong>Under Process</strong>. Options to add, edit, or bulk-upload inventory will open up once verified.
          </div>
        </section>
      )}

      {/* Summary Strip */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
          gap: 12,
        }}
      >
        <div className="fti-card" style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--fti-blue-light)', display: 'grid', placeItems: 'center' }}>
            <Box size={18} color="var(--fti-blue)" />
          </div>
          <div>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--fti-muted)' }}>Total SKUs</div>
            <div style={{ fontSize: 19, fontWeight: 800, color: 'var(--fti-ink)' }}>{listings.length}</div>
          </div>
        </div>
        <div className="fti-card" style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--fti-green-bg)', display: 'grid', placeItems: 'center' }}>
            <Layers size={18} color="var(--fti-green)" />
          </div>
          <div>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--fti-muted)' }}>Total Units Listed</div>
            <div style={{ fontSize: 19, fontWeight: 800, color: 'var(--fti-ink)' }}>{totalUnits.toLocaleString('en-IN')}</div>
          </div>
        </div>
        <div className="fti-card" style={{ padding: 14, display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--fti-orange-bg)', display: 'grid', placeItems: 'center' }}>
            <AlertTriangle size={18} color="var(--fti-orange)" />
          </div>
          <div>
            <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--fti-muted)' }}>Low / Out of Stock</div>
            <div style={{ fontSize: 19, fontWeight: 800, color: lowStockCount + outOfStockCount > 0 ? 'var(--fti-orange)' : 'var(--fti-ink)' }}>
              {lowStockCount + outOfStockCount}
            </div>
          </div>
        </div>
      </section>

      {isVerified && showBulk && (
        <BulkExcelUploadSection businessId={businessId} onUploaded={onBulkUploaded} />
      )}

      {/* Category Filter Strip */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
        <button
          type="button"
          onClick={() => setCategoryFilter('all')}
          className="fti-btn"
          style={{
            padding: '6px 12px',
            fontSize: 12.5,
            borderRadius: 999,
            background: categoryFilter === 'all' ? 'var(--fti-sidebar)' : '#FFFFFF',
            color: categoryFilter === 'all' ? '#FFFFFF' : 'var(--fti-ink)',
            borderColor: categoryFilter === 'all' ? 'var(--fti-sidebar)' : 'var(--fti-line)',
          }}
        >
          All Categories ({listings.length})
        </button>
        {LISTING_CATEGORIES.map((cat) => {
          const active = categoryFilter === cat.id;
          const count = categoryCounts[cat.id] ?? 0;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className="fti-btn"
              style={{
                padding: '6px 12px',
                fontSize: 12.5,
                borderRadius: 999,
                background: active ? cat.accentColor : '#FFFFFF',
                color: active ? '#FFFFFF' : 'var(--fti-ink)',
                borderColor: active ? cat.accentColor : 'var(--fti-line)',
              }}
            >
              {cat.shortLabel} ({count})
            </button>
          );
        })}
      </div>

      {/* Filter, Search & View Toggle Toolbar */}
      <section
        className="fti-card"
        style={{
          padding: '12px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            flexWrap: 'wrap',
            background: '#EEF2F7',
            borderRadius: 10,
            padding: 3,
            gap: 3,
          }}
        >
          {(
            [
              { id: 'all', label: `All (${listings.length})` },
              { id: 'in_stock', label: `In Stock (${inStockCount})` },
              { id: 'low_stock', label: `Low (${lowStockCount})` },
              { id: 'out_of_stock', label: `Out (${outOfStockCount})` },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                style={{
                  border: 'none',
                  borderRadius: 8,
                  padding: '6px 11px',
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: active ? '#FFFFFF' : 'transparent',
                  color: active ? 'var(--fti-blue)' : 'var(--fti-muted)',
                  boxShadow: active ? '0 1px 3px rgba(15, 35, 66, 0.08)' : 'none',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: '1 1 240px', justifyContent: 'flex-end' }}>
          <div style={{ position: 'relative', flex: '1 1 200px', maxWidth: 280 }}>
            <Search size={15} color="#64748B" style={{ position: 'absolute', left: 11, top: 10 }} />
            <input
              className="fti-input"
              style={{ paddingLeft: 34, paddingRight: search ? 30 : 12, paddingTop: 7, paddingBottom: 7, fontSize: 13 }}
              placeholder="Search SKU, brand, model..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                style={{ position: 'absolute', right: 8, top: 8, background: 'transparent', border: 'none', padding: 2, cursor: 'pointer', color: 'var(--fti-muted)' }}
              >
                <X size={14} />
              </button>
            )}
          </div>

          <div style={{ display: 'inline-flex', background: '#EEF2F7', borderRadius: 9, padding: 3, gap: 2 }}>
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Card grid view"
              style={{
                border: 'none',
                borderRadius: 7,
                width: 30,
                height: 28,
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
                background: viewMode === 'grid' ? '#FFFFFF' : 'transparent',
                color: viewMode === 'grid' ? 'var(--fti-blue)' : 'var(--fti-muted)',
              }}
            >
              <LayoutGrid size={15} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="Compact list view"
              style={{
                border: 'none',
                borderRadius: 7,
                width: 30,
                height: 28,
                display: 'grid',
                placeItems: 'center',
                cursor: 'pointer',
                background: viewMode === 'list' ? '#FFFFFF' : 'transparent',
                color: viewMode === 'list' ? 'var(--fti-blue)' : 'var(--fti-muted)',
              }}
            >
              <List size={15} />
            </button>
          </div>
        </div>
      </section>

      {actionError && (
        <div style={{ background: 'var(--fti-red-light)', color: 'var(--fti-red)', padding: '10px 14px', borderRadius: 10, fontSize: 13, fontWeight: 600 }}>
          {actionError}
        </div>
      )}

      {loading ? (
        <div className="fti-card" style={{ padding: 40, textAlign: 'center', color: 'var(--fti-muted)', fontSize: 13.5 }}>
          Loading your inventory...
        </div>
      ) : filtered.length === 0 ? (
        <div className="fti-card" style={{ padding: '48px 20px', textAlign: 'center' }}>
          <div style={{ width: 48, height: 48, borderRadius: 12, background: '#F1F5F9', display: 'grid', placeItems: 'center', margin: '0 auto 12px' }}>
            <Package size={22} color="var(--fti-subtle)" />
          </div>
          <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--fti-ink)', marginBottom: 4 }}>
            No products found
          </div>
          <div style={{ fontSize: 13, color: 'var(--fti-muted)', maxWidth: 340, margin: '0 auto' }}>
            {search || categoryFilter !== 'all'
              ? 'Try clearing filters or switching category tabs.'
              : isVerified
                ? 'Click "Add Product" above to list your first SKU on FTI Partner Mart.'
                : 'Inventory items will appear here once your account is verified.'}
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(295px, 1fr))', gap: 14 }}>
          {filtered.map((item) => {
            const qtyNum = Number(item.quantity) || 0;
            const inStock = item.in_stock !== false && qtyNum > 0;
            const isLow = inStock && qtyNum < LOW_STOCK_THRESHOLD;
            const fd = item.fastener_details;
            const catMeta = getCategoryMeta(item.category);
            const stockPct = getStockPercent(qtyNum, inStock);
            const photos = Array.isArray(item.photo_paths) ? item.photo_paths : [];
            const fallback = getListingFallbackImage(item);
            const coverSrc =
              photos.length > 0 ? getListingPhotoUrl(photos[0]) : fallback.src;
            const showContain = photos.length === 0 && fallback.fit === 'contain';

            return (
              <div
                key={item.id}
                onClick={() => {
                  setOpenMenuId(null);
                  setSelectedItem(item);
                }}
                className="fti-card"
                style={{
                  padding: 0,
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  cursor: 'pointer',
                  opacity: inStock ? 1 : 0.85,
                }}
              >
                <div
                  style={{
                    position: 'relative',
                    height: 156,
                    background: showContain ? '#F8FAFC' : '#F1F5F9',
                    padding: showContain ? 10 : 0,
                    borderBottom: showContain ? '1px solid #EEF2F7' : 'none',
                    overflow: 'hidden',
                  }}
                >
                  <img
                    src={coverSrc}
                    alt={fd?.item_name || item.material}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: showContain ? 'contain' : 'cover',
                      display: 'block',
                    }}
                  />
                  <span
                    style={{
                      position: 'absolute',
                      bottom: 8,
                      right: 8,
                      background: 'rgba(11,34,65,0.74)',
                      color: '#FFFFFF',
                      fontSize: 10.5,
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: 999,
                    }}
                  >
                    {photos.length > 0 ? `${photos.length} photo${photos.length === 1 ? '' : 's'}` : 'Stock photo'}
                  </span>
                </div>
                <div style={{ padding: '14px 16px 12px', display: 'grid', gap: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        letterSpacing: '0.03em',
                        color: catMeta.accentColor,
                        background: catMeta.accentBg,
                        padding: '3px 8px',
                        borderRadius: 6,
                      }}
                    >
                      {catMeta.shortLabel}
                    </span>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <span
                        className={
                          !inStock
                            ? 'fti-badge fti-badge-red'
                            : isLow
                              ? 'fti-badge fti-badge-orange'
                              : 'fti-badge fti-badge-green'
                        }
                        style={{ fontSize: 11, padding: '3px 8px' }}
                      >
                        {!inStock ? 'Out of Stock' : isLow ? 'Low Stock' : 'In Stock'}
                      </span>

                      {isVerified && (
                        <div style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            aria-label="Item actions"
                            disabled={busyId === item.id}
                            onClick={() => setOpenMenuId((cur) => (cur === item.id ? null : item.id))}
                            style={{ background: 'transparent', border: 'none', borderRadius: 6, width: 26, height: 26, display: 'grid', placeItems: 'center', cursor: 'pointer', color: 'var(--fti-muted)' }}
                          >
                            <MoreVertical size={15} />
                          </button>

                          {openMenuId === item.id && (
                            <div
                              style={{
                                position: 'absolute',
                                right: 0,
                                top: 30,
                                zIndex: 25,
                                background: '#FFFFFF',
                                border: '1px solid var(--fti-line)',
                                borderRadius: 10,
                                boxShadow: '0 8px 24px rgba(15, 35, 66, 0.14)',
                                minWidth: 146,
                                padding: 4,
                                display: 'grid',
                                gap: 2,
                              }}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  onEditItem(item);
                                }}
                                style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', border: 'none', borderRadius: 7, background: 'transparent', color: 'var(--fti-ink)', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', textAlign: 'left' }}
                              >
                                <Edit3 size={13} color="var(--fti-blue)" />
                                Edit Product
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleRemove(item)}
                                style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', border: 'none', borderRadius: 7, background: 'transparent', color: 'var(--fti-red)', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', textAlign: 'left' }}
                              >
                                <Trash2 size={13} />
                                Remove
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: 15.5, fontWeight: 800, color: 'var(--fti-ink)' }}>
                      {fd?.item_name || item.material}
                    </div>
                    <div style={{ fontSize: 12.2, color: 'var(--fti-muted)', marginTop: 2 }}>
                      {item.specification || 'Standard Spec'}
                    </div>
                  </div>

                  {/* Mart Analytics Row */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, fontSize: 11.5, color: 'var(--fti-muted)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Eye size={13} />
                        {item.view_count ?? 0} views
                      </span>
                      {isPaidPartner && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--fti-green)', fontWeight: 600 }}>
                          <PhoneCall size={12} />
                          {item.contact_click_count ?? 0} clicks
                        </span>
                      )}
                    </div>

                    {isVerified && (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleToggle(item);
                        }}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          border: '1px solid var(--fti-line)',
                          background: '#FFFFFF',
                          borderRadius: 999,
                          padding: '3px 8px',
                          fontSize: 11,
                          fontWeight: 700,
                          color: inStock ? 'var(--fti-green)' : 'var(--fti-red)',
                          cursor: 'pointer',
                        }}
                        title="Toggle stock availability on FTI Partner Mart"
                      >
                        {inStock ? <ToggleRight size={14} /> : <ToggleLeft size={14} />}
                        {inStock ? 'In Stock' : 'Mark In Stock'}
                      </button>
                    )}
                  </div>
                </div>

                {/* Card Bottom Metrics */}
                <div
                  style={{
                    background: '#F8FAFC',
                    borderTop: '1px solid #F1F5F9',
                    padding: '12px 16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 11, color: 'var(--fti-muted)', fontWeight: 600 }}>Available Qty</div>
                    <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--fti-ink)', marginTop: 1 }}>
                      {qtyNum.toLocaleString('en-IN')} {item.uom}
                    </div>
                    <div style={{ height: 4, width: '100%', maxWidth: 110, background: '#E2E8F0', borderRadius: 999, overflow: 'hidden', marginTop: 5 }}>
                      <div style={{ height: '100%', width: `${stockPct}%`, background: !inStock ? '#DC2626' : isLow ? '#F97316' : '#16A34A', borderRadius: 999 }} />
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 11, color: 'var(--fti-muted)', fontWeight: 600 }}>Selling Rate</div>
                    <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--fti-blue)', marginTop: 1 }}>
                      ₹{Number(item.asking_price).toLocaleString('en-IN')}
                      <span style={{ fontSize: 11.5, fontWeight: 500, color: 'var(--fti-muted)' }}>
                        /{item.price_unit || item.uom}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <section className="fti-card" style={{ padding: 0, overflow: 'hidden' }}>
          {filtered.map((item, idx) => {
            const qtyNum = Number(item.quantity) || 0;
            const inStock = item.in_stock !== false && qtyNum > 0;
            const isLow = inStock && qtyNum < LOW_STOCK_THRESHOLD;
            const catMeta = getCategoryMeta(item.category);

            return (
              <div
                key={item.id}
                onClick={() => setSelectedItem(item)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  padding: '13px 16px',
                  borderBottom: idx < filtered.length - 1 ? '1px solid #F1F5F9' : 'none',
                  cursor: 'pointer',
                  background: '#FFFFFF',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0, flex: '1 1 220px' }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: catMeta.accentBg, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                    <Box size={16} color={catMeta.accentColor} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--fti-ink)' }}>{item.material}</div>
                    <div style={{ fontSize: 12, color: 'var(--fti-muted)' }}>
                      {catMeta.shortLabel} · {item.specification || 'Standard Spec'}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexShrink: 0 }}>
                  <div style={{ fontSize: 12, color: 'var(--fti-muted)', display: 'flex', gap: 8 }}>
                    <span>{item.view_count ?? 0} views</span>
                    {isPaidPartner && <span>{item.contact_click_count ?? 0} clicks</span>}
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--fti-ink)' }}>
                      {qtyNum.toLocaleString('en-IN')} {item.uom}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--fti-blue)', fontWeight: 700 }}>
                      ₹{Number(item.asking_price).toLocaleString('en-IN')}/{item.price_unit || item.uom}
                    </div>
                  </div>
                  <span className={!inStock ? 'fti-badge fti-badge-red' : isLow ? 'fti-badge fti-badge-orange' : 'fti-badge fti-badge-green'}>
                    {!inStock ? 'Out' : isLow ? 'Low' : 'In Stock'}
                  </span>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Item Specification Modal */}
      {selectedItem && (
        <div
          onClick={() => setSelectedItem(null)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(11, 34, 65, 0.45)', zIndex: 50, display: 'grid', placeItems: 'center', padding: 16 }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="fti-card"
            style={{ width: '100%', maxWidth: 480, padding: 0, overflow: 'hidden', boxShadow: '0 20px 50px rgba(11, 34, 65, 0.25)' }}
          >
            <div style={{ background: 'var(--fti-sidebar)', color: '#FFFFFF', padding: '14px 18px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 800 }}>{selectedItem.material}</div>
                <div style={{ fontSize: 12, color: '#CBD5E1', marginTop: 2 }}>
                  {getCategoryMeta(selectedItem.category).label} · {selectedItem.specification}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Close"
                style={{ background: 'rgba(255,255,255,0.12)', border: 'none', borderRadius: 8, width: 30, height: 30, display: 'grid', placeItems: 'center', color: '#FFFFFF', cursor: 'pointer' }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: 18, display: 'grid', gap: 8, fontSize: 13 }}>
              {Array.isArray(selectedItem.photo_paths) && selectedItem.photo_paths.length > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(84px, 1fr))', gap: 6, marginBottom: 6 }}>
                  {selectedItem.photo_paths.map((p, idx) => (
                    <img
                      key={p}
                      src={getListingPhotoUrl(p)}
                      alt={`${selectedItem.material} ${idx + 1}`}
                      style={{ width: '100%', height: 64, objectFit: 'cover', borderRadius: 8, border: '1px solid var(--fti-line)' }}
                    />
                  ))}
                </div>
              )}
              {[
                ['Category', getCategoryMeta(selectedItem.category).label],
                ['Availability', selectedItem.in_stock !== false ? 'In Stock (Eligible for priority)' : 'Out of Stock'],
                ['Grade / Type', selectedItem.grade || 'Standard'],
                ['Quantity', `${Number(selectedItem.quantity).toLocaleString('en-IN')} ${selectedItem.uom}`],
                ['Selling Rate', `₹${Number(selectedItem.asking_price).toLocaleString('en-IN')} / ${selectedItem.price_unit || selectedItem.uom}`],
                ['Mart Performance', `${selectedItem.view_count ?? 0} buyer views · ${selectedItem.contact_click_count ?? 0} contact clicks`],
                ['Location', [selectedItem.city, selectedItem.state].filter(Boolean).join(', ') || 'Partner Warehouse'],
              ].map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '7px 0', borderBottom: '1px solid #F1F5F9' }}>
                  <span style={{ color: 'var(--fti-muted)', fontWeight: 500 }}>{k}</span>
                  <span style={{ color: 'var(--fti-ink)', fontWeight: 700, textAlign: 'right' }}>{v}</span>
                </div>
              ))}

              {selectedItem.notes && (
                <div style={{ background: '#F8FAFC', borderRadius: 10, padding: '10px 12px', marginTop: 4 }}>
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--fti-muted)', marginBottom: 3 }}>Notes</div>
                  <div style={{ fontSize: 12.5, color: 'var(--fti-ink)' }}>{selectedItem.notes}</div>
                </div>
              )}

              {isVerified && (
                <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    disabled={busyId === selectedItem.id}
                    onClick={() => void handleToggle(selectedItem)}
                    className="fti-btn fti-btn-secondary"
                    style={{ flex: 1 }}
                  >
                    {selectedItem.in_stock !== false ? 'Mark Out of Stock' : 'Mark In Stock'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleRemove(selectedItem)}
                    className="fti-btn fti-btn-secondary"
                    style={{ color: 'var(--fti-red)', borderColor: 'var(--fti-red-border)' }}
                  >
                    <Trash2 size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const item = selectedItem;
                      setSelectedItem(null);
                      onEditItem(item);
                    }}
                    className="fti-btn fti-btn-primary"
                    style={{ flex: 1 }}
                  >
                    <Edit3 size={14} />
                    Edit
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
